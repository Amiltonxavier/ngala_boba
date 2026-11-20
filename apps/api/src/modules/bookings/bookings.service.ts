import { Injectable, Inject } from "@nestjs/common";
import { calculateQuote, combineLuandaDateTime } from "@ngala/shared";
import { CreateBookingInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { env } from "../../config/env";
import { Errors } from "../../common/errors";
import { withIdempotency } from "../../common/idempotency";
import { AuthUser } from "../../common/auth.guard";

const ACTIVE_STATUSES = ["pending", "confirmed", "in_progress"];

function clock(value: Date): string {
  const luanda = new Date(value.getTime() + 60 * 60 * 1000);
  return `${String(luanda.getUTCHours()).padStart(2, "0")}:${String(luanda.getUTCMinutes()).padStart(2, "0")}`;
}

function luandaDate(value: Date): string {
  return new Date(value.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10);
}

@Injectable()
export class BookingsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async create(user: AuthUser, input: CreateBookingInput, key?: string) {
    return withIdempotency(this.prisma, key, user.id, "create-booking", input, async () => {
      const service = await this.prisma.service.findUnique({
        where: { id: input.serviceId },
        include: { addons: true, provider: true, organization: true },
      });
      if (!service || !service.isActive) throw Errors.notFound("Serviço");
      if (!service.modalities.includes(input.modality)) {
        throw new Error("Este serviço não está disponível na modalidade escolhida.");
      }

      const addons = service.addons.filter((addon) => input.addonIds.includes(addon.id));
      const durationMinutes =
        service.durationMinutes + addons.reduce((sum, addon) => sum + addon.durationMinutes, 0);
      const startsAt = combineLuandaDateTime(input.date, input.startTime);
      const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
      if (startsAt <= new Date()) throw new Error("Não é possível reservar um horário no passado.");

      const providerId = input.providerId ?? service.providerId ?? null;
      if (!providerId && !input.organizationId) throw Errors.notFound("Profissional");

      const rule = await this.prisma.commissionRule.findFirst({
        where: { isActive: true },
        orderBy: { effectiveFrom: "desc" },
      });
      const commissionRate = Number(rule?.rate ?? env.COMMISSION_RATE);
      const platformFeeKz = Number(rule?.platformFeeKz ?? env.PLATFORM_FEE_KZ);
      const travelKz = input.modality === "salon" ? 0 : Number(service.travelFeeKz);
      const quote = calculateQuote({
        servicePriceKz: Number(service.priceKz),
        travelKz,
        addonPricesKz: addons.map((addon) => Number(addon.priceKz)),
        commissionRate,
        platformFeeKz,
      });

      const booking = await this.prisma.$transaction(async (tx) => {
        const conflict = await tx.booking.findFirst({
          where: {
            providerId: providerId ?? "00000000-0000-0000-0000-000000000000",
            status: { in: ACTIVE_STATUSES },
            AND: [
              { startsAt: { lt: endsAt } },
              { OR: [{ endsAt: { gt: startsAt } }, { holdExpiresAt: { gt: new Date() } }] },
            ],
          },
        });
        if (conflict) throw Errors.slotUnavailable();

        const created = await tx.booking.create({
          data: {
            reference: `NB-${Date.now().toString(36).toUpperCase().slice(-8)}`,
            customerId: user.id,
            providerId,
            organizationId: input.organizationId,
            serviceId: service.id,
            status: "pending",
            startsAt,
            endsAt,
            modality: input.modality,
            servicePriceKz: Number(service.priceKz),
            addonTotalKz: quote.serviceSubtotalKz - Number(service.priceKz),
            travelKz: quote.travelKz,
            commissionRate,
            commissionKz: quote.commissionKz,
            platformFeeKz: quote.platformFeeKz,
            totalKz: quote.totalKz,
            providerPayoutKz: quote.providerPayoutKz,
            idempotencyKey: key,
            holdExpiresAt: new Date(Date.now() + 15 * 60_000),
            items: {
              create: [
                {
                  name: service.name,
                  priceKz: Number(service.priceKz),
                  durationMinutes: service.durationMinutes,
                },
                ...addons.map((addon) => ({
                  name: addon.name,
                  priceKz: Number(addon.priceKz),
                  durationMinutes: addon.durationMinutes,
                  isAddon: true,
                })),
              ],
            },
            history: { create: [{ toStatus: "pending", note: "Reserva criada; aguarda pagamento." }] },
          },
        });

        if (rule) {
          await tx.commissionRecord.create({
            data: {
              bookingId: created.id,
              ruleId: rule.id,
              rate: commissionRate,
              amountKz: quote.commissionKz,
              providerPayoutKz: quote.providerPayoutKz,
              status: "accrued",
            },
          });
        }

        await tx.outboxEvent.create({
          data: {
            aggregateType: "booking",
            aggregateId: created.id,
            eventType: "booking.created",
            payload: { bookingId: created.id, customerId: user.id, providerId },
          },
        });

        if (providerId) {
          const provider = await tx.provider.findUniqueOrThrow({ where: { id: providerId } });
          await tx.notification.create({
            data: {
              userId: provider.userId,
              type: "booking_created",
              title: "Nova reserva",
              body: `${user.fullName} reservou ${service.name}.`,
              data: { bookingId: created.id },
              deliveries: { create: [{ channel: "database" }] },
            },
          });
        }
        return created;
      });

      return this.serialize(booking);
    });
  }

  async confirm(bookingId: string, actor: AuthUser) {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw Errors.notFound("Reserva");
    if (!(await this.canManage(actor, booking))) throw Errors.forbidden();
    if (booking.status !== "pending") throw new Error("Esta reserva já não está pendente.");

    const conflict = await this.prisma.booking.findFirst({
      where: {
        id: { not: booking.id },
        providerId: booking.providerId,
        status: { in: ["confirmed", "in_progress"] },
        startsAt: { lt: booking.endsAt },
        endsAt: { gt: booking.startsAt },
      },
    });
    if (conflict) throw Errors.duplicateBooking();

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id: booking.id },
        data: { status: "confirmed", holdExpiresAt: null },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: booking.id, fromStatus: "pending", toStatus: "confirmed" },
      });
      await tx.outboxEvent.create({
        data: {
          aggregateType: "booking",
          aggregateId: booking.id,
          eventType: "booking.confirmed",
          payload: { bookingId: booking.id },
        },
      });
      return result;
    });
    return this.serialize(updated);
  }

  async list(user: AuthUser, status?: string) {
    const bookings = await this.prisma.booking.findMany({
      where: {
        ...(user.role === "admin" ? {} : { customerId: user.id }),
        ...(status ? { status } : {}),
      },
      include: { service: { select: { name: true } }, provider: { select: { displayName: true } } },
      orderBy: { startsAt: "desc" },
      take: 100,
    });
    const paymentIds = bookings.map((booking) => booking.id);
    const payments = await this.prisma.payment.findMany({ where: { bookingId: { in: paymentIds } } });
    const paymentByBooking = new Map(payments.map((payment) => [payment.bookingId, payment.status]));

    return bookings.map((booking) => ({
      ...this.serialize(booking),
      serviceName: booking.service?.name ?? "Serviço sob demanda",
      providerName: booking.provider?.displayName ?? "Estabelecimento",
      paymentStatus: paymentByBooking.get(booking.id) ?? "pending",
      freeCancellationAt: this.freeCancellationAt(booking.startsAt),
    }));
  }

  async get(user: AuthUser, id: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        service: { select: { name: true, description: true } },
        provider: { select: { displayName: true, user: { select: { fullName: true } } } },
        items: true,
        history: { orderBy: { createdAt: "desc" } },
        payment: true,
        review: true,
      },
    });
    if (!booking) throw Errors.notFound("Reserva");
    if (!(await this.canManage(actorFor(user), booking))) throw Errors.forbidden();

    return {
      ...this.serialize(booking),
      serviceName: booking.service?.name ?? "Serviço sob demanda",
      description: booking.service?.description ?? "",
      providerName: booking.provider?.displayName ?? "Estabelecimento",
      payment: booking.payment
        ? { ...booking.payment, amountKz: Number(booking.payment.amountKz) }
        : null,
      review: booking.review,
      items: booking.items.map((item) => ({ ...item, priceKz: Number(item.priceKz) })),
      history: booking.history,
    };
  }

  async cancel(user: AuthUser, id: string, reason?: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw Errors.notFound("Reserva");
    if (!(await this.canManage(actorFor(user), booking))) throw Errors.forbidden();
    if (["cancelled", "completed", "expired"].includes(booking.status)) {
      throw new Error("Esta reserva não pode ser cancelada.");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id },
        data: { status: "cancelled", cancelledAt: new Date() },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: id, fromStatus: booking.status, toStatus: "cancelled", note: reason },
      });
      await tx.outboxEvent.create({
        data: { aggregateType: "booking", aggregateId: id, eventType: "booking.cancelled", payload: { bookingId: id } },
      });
      await tx.notification.create({
        data: {
          userId: booking.customerId,
          type: "booking_cancelled",
          title: "Reserva cancelada",
          body: "A tua reserva foi cancelada.",
          data: { bookingId: id },
          deliveries: { create: [{ channel: "database" }] },
        },
      });
      return result;
    });
    return this.serialize(updated);
  }

  async reschedule(user: AuthUser, id: string, date: string, startTime: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw Errors.notFound("Reserva");
    if (!(await this.canManage(actorFor(user), booking))) throw Errors.forbidden();
    if (!["pending", "confirmed"].includes(booking.status)) {
      throw new Error("Esta reserva não pode ser reagendada.");
    }

    const startsAt = combineLuandaDateTime(date, startTime);
    const endsAt = new Date(startsAt.getTime() + (booking.endsAt.getTime() - booking.startsAt.getTime()));
    if (startsAt <= new Date()) throw new Error("Não é possível reagendar para o passado.");

    const conflict = await this.prisma.booking.findFirst({
      where: {
        id: { not: id },
        providerId: booking.providerId,
        status: { in: ACTIVE_STATUSES },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
    });
    if (conflict) throw Errors.slotUnavailable();

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({ where: { id }, data: { startsAt, endsAt } });
      await tx.bookingStatusHistory.create({
        data: { bookingId: id, fromStatus: booking.status, toStatus: booking.status, note: "Reagendamento." },
      });
      return result;
    });
    return this.serialize(updated);
  }

  async complete(id: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw Errors.notFound("Reserva");
    if (booking.status !== "confirmed" && booking.status !== "in_progress") {
      throw new Error("A reserva ainda não pode ser concluída.");
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id },
        data: { status: "completed", completedAt: new Date() },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: id, fromStatus: booking.status, toStatus: "completed" },
      });
      await tx.notification.create({
        data: {
          userId: booking.customerId,
          type: "booking_completed",
          title: "Serviço concluído",
          body: "Já podes avaliar o teu serviço.",
          data: { bookingId: id },
          deliveries: { create: [{ channel: "database" }] },
        },
      });
      return result;
    });
    return this.serialize(updated);
  }

  /** Converts an accepted proposal into a booking, reusing the same price snapshot rules. */
  async createFromProposal(
    proposal: {
      id: string;
      requestId: string;
      providerId: string;
      priceKz: unknown;
      travelKz: unknown;
      startTime: string | null;
      request: { customerId: string; title: string; desiredDate: Date; modality: string };
    },
    customerId: string,
  ) {
    const provider = await this.prisma.provider.findUniqueOrThrow({ where: { id: proposal.providerId } });
    const rule = await this.prisma.commissionRule.findFirst({
      where: { isActive: true },
      orderBy: { effectiveFrom: "desc" },
    });
    const commissionRate = Number(rule?.rate ?? env.COMMISSION_RATE);
    const platformFeeKz = Number(rule?.platformFeeKz ?? env.PLATFORM_FEE_KZ);
    const quote = calculateQuote({
      servicePriceKz: Number(proposal.priceKz),
      travelKz: Number(proposal.travelKz),
      addonPricesKz: [],
      commissionRate,
      platformFeeKz,
    });

    const startsAt = proposal.startTime
      ? combineLuandaDateTime(
          new Date(proposal.request.desiredDate.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10),
          proposal.startTime,
        )
      : combineLuandaDateTime(
          new Date(proposal.request.desiredDate.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10),
          "09:00",
        );
    const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);

    return this.prisma.$transaction(async (tx) => {
      const conflict = await tx.booking.findFirst({
        where: {
          providerId: provider.id,
          status: { in: ACTIVE_STATUSES },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
      });
      if (conflict) throw Errors.duplicateBooking();

      const created = await tx.booking.create({
        data: {
          reference: `NB-${Date.now().toString(36).toUpperCase().slice(-8)}`,
          customerId,
          providerId: provider.id,
          serviceId: null,
          status: "confirmed",
          startsAt,
          endsAt,
          modality: proposal.request.modality,
          servicePriceKz: Number(proposal.priceKz),
          addonTotalKz: 0,
          travelKz: quote.travelKz,
          commissionRate,
          commissionKz: quote.commissionKz,
          platformFeeKz: quote.platformFeeKz,
          totalKz: quote.totalKz,
          providerPayoutKz: quote.providerPayoutKz,
          items: {
            create: [{ name: proposal.request.title, priceKz: Number(proposal.priceKz), durationMinutes: 60 }],
          },
          history: { create: [{ toStatus: "confirmed", note: "Proposta aceite." }] },
        },
      });

      await tx.proposal.update({ where: { id: proposal.id }, data: { bookingId: created.id, status: "accepted" } });
      await tx.serviceRequest.update({ where: { id: proposal.requestId }, data: { status: "closed" } });
      await tx.proposal.updateMany({
        where: { requestId: proposal.requestId, id: { not: proposal.id }, status: "pending" },
        data: { status: "closed" },
      });
      await tx.outboxEvent.create({
        data: {
          aggregateType: "booking",
          aggregateId: created.id,
          eventType: "proposal.accepted",
          payload: { bookingId: created.id, proposalId: proposal.id },
        },
      });
      await tx.notification.create({
        data: {
          userId: provider.userId,
          type: "proposal_accepted",
          title: "Proposta aceite",
          body: `${proposal.request.title} foi contratado.`,
          data: { bookingId: created.id },
          deliveries: { create: [{ channel: "database" }] },
        },
      });

      return this.serialize(created);
    });
  }

  serialize(booking: {
    id: string;
    reference: string;
    status: string;
    startsAt: Date;
    endsAt: Date;
    modality: string;
    servicePriceKz: unknown;
    addonTotalKz: unknown;
    travelKz: unknown;
    commissionKz: unknown;
    platformFeeKz: unknown;
    totalKz: unknown;
    providerPayoutKz: unknown;
    createdAt: Date;
  }) {
    return {
      id: booking.id,
      reference: booking.reference,
      status: booking.status,
      date: luandaDate(booking.startsAt),
      startTime: clock(booking.startsAt),
      endTime: clock(booking.endsAt),
      startsAt: booking.startsAt.toISOString(),
      endsAt: booking.endsAt.toISOString(),
      modality: booking.modality,
      quote: {
        servicePriceKz: Number(booking.servicePriceKz),
        addonTotalKz: Number(booking.addonTotalKz),
        travelKz: Number(booking.travelKz),
        commissionKz: Number(booking.commissionKz),
        platformFeeKz: Number(booking.platformFeeKz),
        totalKz: Number(booking.totalKz),
        providerPayoutKz: Number(booking.providerPayoutKz),
      },
      freeCancellationAt: this.freeCancellationAt(booking.startsAt),
      createdAt: booking.createdAt.toISOString(),
    };
  }

  private freeCancellationAt(startsAt: Date): string {
    return new Date(startsAt.getTime() - env.CANCEL_HOURS * 3_600_000).toISOString();
  }

  private async canManage(user: AuthUser, booking: { customerId: string; providerId: string | null }): Promise<boolean> {
    if (user.role === "admin" || user.id === booking.customerId) return true;
    if (!booking.providerId) return false;
    const provider = await this.prisma.provider.findUnique({ where: { id: booking.providerId } });
    return provider?.userId === user.id;
  }
}

function actorFor(user: AuthUser): AuthUser {
  return user;
}
