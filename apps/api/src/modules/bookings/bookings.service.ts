import { Injectable, Inject } from "@nestjs/common";
import {
  BOOKING_LEAD_MINUTES,
  BOOKING_START_TOLERANCE_MINUTES,
  calculateQuote,
  combineLuandaDateTime,
} from "@ngala/shared";
import { CreateBookingInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { env } from "../../config/env";
import { Errors } from "../../common/errors";
import { withIdempotency } from "../../common/idempotency";
import { AuthUser } from "../../common/auth.guard";
import { findPage, PaginationQuery } from "../../common/pagination";
import { NotificationsService } from "../notifications/notifications.service";
import {
  assertBookingAvailability,
  assertServiceArea,
  expirePendingHolds,
  luandaClock,
  luandaDate,
} from "../../common/booking-availability";
import { getProviderPerformance } from "../../common/booking-metrics";

@Injectable()
export class BookingsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  async create(user: AuthUser, input: CreateBookingInput, key?: string) {
    return withIdempotency(this.prisma, key, user.id, "create-booking", input, async () => {
      const service = await this.prisma.service.findUnique({
        where: { id: input.serviceId },
        include: { addons: true, provider: true },
      });
      if (!service || !service.isActive) throw Errors.notFound("Serviço");
      if (!service.providerId || service.organizationId) throw Errors.notFound("Serviço");
      if (!service.modalities.includes(input.modality)) {
        throw Errors.serviceModalityUnavailable();
      }
      if (service.providerId && input.providerId && input.providerId !== service.providerId) {
        throw Errors.validation("O profissional não corresponde ao serviço seleccionado.");
      }

      const addons = service.addons.filter((addon) => input.addonIds.includes(addon.id));
      const durationMinutes =
        service.durationMinutes + addons.reduce((sum, addon) => sum + addon.durationMinutes, 0);
      const startsAt = combineLuandaDateTime(input.date, input.startTime);
      const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
      if (startsAt.getTime() <= Date.now() + BOOKING_LEAD_MINUTES * 60_000) throw Errors.timeInPast();

      const providerId = service.providerId;
      if (!providerId) throw Errors.notFound("Profissional");

      if (input.modality !== "salon") throw Errors.validation("O MVP permite reservas apenas no estabelecimento.");
      const commissionRate = 0;
      const travelKz = 0;
      const quote = calculateQuote({
        servicePriceKz: Number(service.priceKz),
        travelKz,
        addonPricesKz: addons.map((addon) => Number(addon.priceKz)),
        commissionRate,
        platformFeeKz: 0,
      });

      const booking = await this.prisma.$transaction(async (tx) => {
        await expirePendingHolds(tx);
        const currentService = await tx.service.findUnique({
          where: { id: service.id },
          select: { isActive: true, modalities: true, providerId: true },
        });
        if (
          !currentService ||
          !currentService.isActive ||
          currentService.providerId !== providerId ||
          !currentService.modalities.includes("salon")
        ) {
          throw Errors.notFound("Serviço");
        }
        await assertBookingAvailability(tx, { providerId, startsAt, endsAt });

        const created = await tx.booking.create({
          data: {
            reference: `NB-${Date.now().toString(36).toUpperCase().slice(-8)}`,
            customerId: user.id,
            providerId,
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
            platformFeeKz: 0,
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
            history: { create: [{ toStatus: "pending", note: "Reserva criada; aguarda confirmação do profissional." }] },
          },
        });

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
          await this.notifications.notify(tx, {
            userId: provider.userId,
            actorId: user.id,
            type: "booking_created",
            title: "Nova reserva",
            body: `${user.fullName} reservou ${service.name}.`,
            data: { bookingId: created.id },
            dedupeKey: `booking_created:${created.id}:${provider.userId}`,
          });
        }
        return created;
      });

      return this.serialize(booking);
    });
  }

  /** Only the professional who owns the booking (or an admin) may confirm it after revalidation. */
  async confirm(bookingId: string, actor: AuthUser) {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw Errors.notFound("Reserva");
    if (actor.role !== "admin" && !(await this.isProviderOwner(actor, booking))) throw Errors.forbidden();
    if (booking.status !== "pending") throw Errors.bookingNotPending();
    if (!booking.providerId) throw Errors.bookingNotPending();

    const providerId = booking.providerId;
    const updated = await this.prisma.$transaction(async (tx) => {
      await expirePendingHolds(tx);
      const current = await tx.booking.findUnique({ where: { id: booking.id }, select: { status: true } });
      if (!current || current.status !== "pending") throw Errors.bookingNotPending();
      await assertBookingAvailability(tx, {
        providerId,
        startsAt: booking.startsAt,
        endsAt: booking.endsAt,
        excludeBookingId: booking.id,
      });

      const result = await tx.booking.update({
        where: { id: booking.id },
        data: { status: "confirmed", holdExpiresAt: null },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: booking.id, fromStatus: "pending", toStatus: "confirmed" },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "booking.confirmed",
          entityType: "booking",
          entityId: booking.id,
          metadata: { fromStatus: "pending", toStatus: "confirmed" },
        },
      });
      await tx.outboxEvent.create({
        data: {
          aggregateType: "booking",
          aggregateId: booking.id,
          eventType: "booking.confirmed",
          payload: { bookingId: booking.id },
        },
      });
      await this.notifications.notify(tx, {
        userId: booking.customerId,
        actorId: actor.id,
        type: "booking_confirmed",
        title: "Reserva confirmada",
        body: `A tua reserva foi confirmada para ${luandaDate(booking.startsAt)} às ${luandaClock(booking.startsAt)}.`,
        data: { bookingId: booking.id },
        dedupeKey: `booking_confirmed:${booking.id}:${booking.customerId}`,
      });
      return result;
    });
    return this.serialize(updated);
  }

  /** Rejecting a pending booking cancels it with a reason and notifies the customer. */
  async reject(bookingId: string, actor: AuthUser, reason?: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw Errors.notFound("Reserva");
    if (actor.role !== "admin" && !(await this.isProviderOwner(actor, booking))) throw Errors.forbidden();
    if (booking.status !== "pending") throw Errors.bookingNotPending();

    const note = reason ?? "Reserva rejeitada pelo profissional.";
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id: booking.id },
        data: { status: "cancelled", cancelledAt: new Date() },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: booking.id, fromStatus: "pending", toStatus: "cancelled", note },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "booking.rejected",
          entityType: "booking",
          entityId: booking.id,
          metadata: { fromStatus: "pending", toStatus: "cancelled", reason: note },
        },
      });
      await tx.outboxEvent.create({
        data: {
          aggregateType: "booking",
          aggregateId: booking.id,
          eventType: "booking.rejected",
          payload: { bookingId: booking.id, reason: note },
        },
      });
      await this.notifications.notify(tx, {
        userId: booking.customerId,
        actorId: actor.id,
        type: "booking_rejected",
        title: "Reserva não aceite",
        body: `O profissional não aceitou a reserva de ${luandaDate(booking.startsAt)}. ${note}`,
        data: { bookingId: booking.id },
        dedupeKey: `booking_rejected:${booking.id}:${booking.customerId}`,
      });
      return result;
    });
    return this.serialize(updated);
  }

  async list(
    user: AuthUser,
    filters: { status?: string; view?: "upcoming" | "history"; date?: string },
    pagination: PaginationQuery,
  ) {
    await expirePendingHolds(this.prisma);
    const provider = user.role === "provider"
      ? await this.prisma.provider.findUnique({ where: { userId: user.id }, select: { id: true } })
      : null;
    // A `date` filter addresses the professional agenda: one Luanda day, oldest first.
    const dayStart = filters.date ? combineLuandaDateTime(filters.date, "00:00") : null;
    const where = {
      ...(user.role === "admin" ? {} : user.role === "provider"
        ? { providerId: provider?.id ?? "00000000-0000-0000-0000-000000000000" }
        : { customerId: user.id }),
      ...(filters.status
        ? { status: filters.status }
        : filters.view === "upcoming"
          ? { status: { in: ["pending", "confirmed", "in_progress", "awaiting_confirmation"] } }
          : filters.view === "history"
            ? { status: { in: ["completed", "cancelled", "expired", "disputed", "no_show"] } }
            : {}),
      ...(dayStart
        ? { startsAt: { gte: dayStart, lt: new Date(dayStart.getTime() + 24 * 3_600_000) } }
        : {}),
    };
    const orderBy =
      filters.view === "upcoming" || (filters.date && filters.view !== "history")
        ? [{ startsAt: "asc" as const }, { id: "asc" as const }]
        : [{ startsAt: "desc" as const }, { id: "desc" as const }];
    const page = await findPage(
      pagination,
      (args) =>
        this.prisma.booking.findMany({
          where,
          include: {
            service: { select: { name: true } },
            provider: { select: { displayName: true } },
            customer: { select: { fullName: true } },
          },
          orderBy,
          ...args,
        }),
      () => this.prisma.booking.count({ where }),
    );
    return {
      ...page,
      items: page.items.map((booking) => ({
        ...this.serialize(booking),
        serviceName: booking.service?.name ?? "Serviço sob demanda",
        providerName: booking.provider?.displayName ?? "Estabelecimento",
        customerName: booking.customer?.fullName ?? "Cliente",
        freeCancellationAt: this.freeCancellationAt(booking.startsAt),
      })),
    };
  }

  /** Provider performance over real, recorded executions (one booking = one execution). */
  async performance(user: AuthUser) {
    const provider = await this.prisma.provider.findUnique({ where: { userId: user.id }, select: { id: true } });
    if (!provider) throw Errors.notFound("Profissional");
    return getProviderPerformance(this.prisma, provider.id);
  }

  async get(user: AuthUser, id: string) {
    await expirePendingHolds(this.prisma);
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        service: { select: { name: true, description: true } },
        provider: {
          select: {
            displayName: true,
            city: true,
            neighborhood: true,
            latitude: true,
            longitude: true,
            user: { select: { fullName: true, email: true, phone: true } },
          },
        },
        customer: { select: { fullName: true, email: true, phone: true } },
        items: true,
        payment: true,
        history: { orderBy: { createdAt: "desc" } },
        review: true,
      },
    });
    if (!booking) throw Errors.notFound("Reserva");
    if (!(await this.canManage(actorFor(user), booking))) throw Errors.forbidden();

    return {
      ...this.serialize(booking),
      serviceId: booking.serviceId,
      providerId: booking.providerId,
      serviceName: booking.service?.name ?? "Serviço sob demanda",
      description: booking.service?.description ?? "",
      providerName: booking.provider?.displayName ?? "Estabelecimento",
      customerName: booking.customer?.fullName ?? "Cliente",
      payment: booking.payment ? { ...booking.payment, amountKz: Number(booking.payment.amountKz) } : null,
      review: booking.review,
      items: booking.items.map((item) => ({ ...item, priceKz: Number(item.priceKz) })),
      history: booking.history,
      // The agreed location is the professional's establishment. Coordinates are
      // only exposed on the detail, visible to the booking parties and the admin.
      location: providerMapLocation(booking.provider),
      // Contact details are operational data for the admin only; the customer and
      // the professional keep the existing booking representation.
      contacts:
        user.role === "admin"
          ? {
              customer: {
                name: booking.customer?.fullName ?? "Cliente",
                email: booking.customer?.email ?? null,
                phone: booking.customer?.phone ?? null,
              },
              provider: booking.provider
                ? {
                    name: booking.provider.displayName,
                    contactName: booking.provider.user.fullName,
                    email: booking.provider.user.email ?? null,
                    phone: booking.provider.user.phone ?? null,
                  }
                : null,
            }
          : null,
    };
  }

  async cancel(user: AuthUser, id: string, reason?: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw Errors.notFound("Reserva");
    if (!(await this.canManage(actorFor(user), booking))) throw Errors.forbidden();
    if (!["pending", "confirmed"].includes(booking.status)) {
      throw Errors.bookingNotCancellable();
    }
    if (!reason || !reason.trim()) {
      throw Errors.validation("O motivo do cancelamento é obrigatório.");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id },
        data: { status: "cancelled", cancelledAt: new Date() },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: id, fromStatus: booking.status, toStatus: "cancelled", note: reason },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "booking.cancelled",
          entityType: "booking",
          entityId: id,
          metadata: { fromStatus: booking.status, toStatus: "cancelled", reason: reason ?? null },
        },
      });
      await tx.outboxEvent.create({
        data: { aggregateType: "booking", aggregateId: id, eventType: "booking.cancelled", payload: { bookingId: id } },
      });
      let recipientId = booking.customerId;
      let body = "A tua reserva foi cancelada.";
      if (user.id === booking.customerId) {
        const provider = booking.providerId
          ? await tx.provider.findUnique({ where: { id: booking.providerId }, select: { userId: true } })
          : null;
        recipientId = provider?.userId ?? "";
        body = "O cliente cancelou a reserva.";
      }
      if (recipientId) {
        await this.notifications.notify(tx, {
          userId: recipientId,
          actorId: user.id,
          type: "booking_cancelled",
          title: "Reserva cancelada",
          body,
          data: { bookingId: id },
          dedupeKey: `booking_cancelled:${id}:${recipientId}`,
        });
      }
      return result;
    });
    return this.serialize(updated);
  }

  async reschedule(user: AuthUser, id: string, date: string, startTime: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw Errors.notFound("Reserva");
    if (!(await this.canManage(actorFor(user), booking))) throw Errors.forbidden();
    if (!["pending", "confirmed"].includes(booking.status)) {
      throw Errors.bookingNotReschedulable();
    }

    if (!booking.providerId) throw Errors.bookingNotReschedulable();
    const providerId = booking.providerId;
    const startsAt = combineLuandaDateTime(date, startTime);
    const endsAt = new Date(startsAt.getTime() + (booking.endsAt.getTime() - booking.startsAt.getTime()));
    if (startsAt.getTime() <= Date.now() + BOOKING_LEAD_MINUTES * 60_000) throw Errors.timeInPast();

    const updated = await this.prisma.$transaction(async (tx) => {
      await expirePendingHolds(tx);
      await assertBookingAvailability(tx, {
        providerId,
        startsAt,
        endsAt,
        excludeBookingId: id,
      });
      const result = await tx.booking.update({ where: { id }, data: { startsAt, endsAt } });
      await tx.bookingStatusHistory.create({
        data: {
          bookingId: id,
          fromStatus: booking.status,
          toStatus: booking.status,
          note: `Reagendamento para ${luandaDate(startsAt)} às ${luandaClock(startsAt)}.`,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "booking.rescheduled",
          entityType: "booking",
          entityId: id,
          metadata: {
            fromStartsAt: booking.startsAt.toISOString(),
            toStartsAt: startsAt.toISOString(),
          },
        },
      });
      await tx.outboxEvent.create({
        data: {
          aggregateType: "booking",
          aggregateId: id,
          eventType: "booking.rescheduled",
          payload: { bookingId: id, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() },
        },
      });
      let recipientId = booking.customerId;
      let body = `A tua reserva foi reagendada para ${luandaDate(startsAt)} às ${luandaClock(startsAt)}.`;
      if (user.id === booking.customerId) {
        const provider = booking.providerId
          ? await tx.provider.findUnique({ where: { id: booking.providerId }, select: { userId: true } })
          : null;
        recipientId = provider?.userId ?? "";
        body = `O cliente reagendou a reserva para ${luandaDate(startsAt)} às ${luandaClock(startsAt)}.`;
      }
      if (recipientId) {
        await this.notifications.notify(tx, {
          userId: recipientId,
          actorId: user.id,
          type: "booking_rescheduled",
          title: "Reserva reagendada",
          body,
          data: { bookingId: id },
          dedupeKey: `booking_rescheduled:${id}:${startsAt.toISOString()}:${recipientId}`,
        });
      }
      return result;
    });
    return this.serialize(updated);
  }

  async start(user: AuthUser, id: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw Errors.notFound("Reserva");
    if (!(await this.canManage(user, booking)) || (user.role !== "provider" && user.role !== "admin")) {
      throw Errors.forbidden();
    }
    if (booking.status !== "confirmed") {
      throw Errors.bookingNotCompletable();
    }
    // Validação temporal baseada no relógio do servidor (não confiar no dispositivo).
    const now = Date.now();
    const startsAt = booking.startsAt.getTime();
    const toleranceMs = BOOKING_START_TOLERANCE_MINUTES * 60 * 1000;
    if (now < startsAt) {
      throw Errors.bookingStartTooEarly();
    }
    if (now > startsAt + toleranceMs) {
      throw Errors.bookingStartTooLate();
    }
    const startedAt = new Date();
    const estimatedDurationMinutes = Math.max(1, Math.round((booking.endsAt.getTime() - booking.startsAt.getTime()) / 60_000));
    const updated = await this.prisma.$transaction(async (tx) => {
      if (booking.providerId) {
        if (typeof (tx as { $queryRaw?: unknown }).$queryRaw === "function") {
          await (tx as { $queryRaw: (...args: unknown[]) => Promise<unknown> }).$queryRaw`SELECT 1 FROM "Provider" WHERE id = ${booking.providerId}::uuid FOR UPDATE`;
        }
        const active = await tx.booking.findFirst({
          where: { providerId: booking.providerId, status: "in_progress", id: { not: booking.id } },
          select: { id: true },
        });
        if (active) throw Errors.bookingProviderBusy();
      }
      const result = await tx.booking.update({
        where: { id },
        data: { status: "in_progress", startedAt, estimatedDurationMinutes },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: id, fromStatus: booking.status, toStatus: "in_progress" },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "booking.started",
          entityType: "booking",
          entityId: id,
          metadata: { fromStatus: booking.status, toStatus: "in_progress", startedAt: startedAt.toISOString() },
        },
      });
      await tx.outboxEvent.create({
        data: { aggregateType: "booking", aggregateId: id, eventType: "booking.started", payload: { bookingId: id, startedAt: startedAt.toISOString() } },
      });
      await this.notifications.notify(tx, {
        userId: booking.customerId,
        actorId: user.id,
        type: "booking_started",
        title: "Serviço iniciado",
        body: "O profissional iniciou o serviço.",
        data: { bookingId: id },
        dedupeKey: `booking_started:${id}:${booking.customerId}`,
      });
      return result;
    });
    return this.serialize(updated);
  }

  async complete(user: AuthUser, id: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw Errors.notFound("Reserva");
    if (!(await this.canManage(user, booking)) || (user.role !== "provider" && user.role !== "admin")) {
      throw Errors.forbidden();
    }
    if (booking.status !== "confirmed" && booking.status !== "in_progress") {
      throw Errors.bookingNotCompletable();
    }
    const completedAt = new Date();
    const startedAt = booking.startedAt ?? (booking.status === "in_progress" ? booking.updatedAt : null);
    const estimatedDurationMinutes =
      booking.estimatedDurationMinutes ?? Math.max(1, Math.round((booking.endsAt.getTime() - booking.startsAt.getTime()) / 60_000));
    const actualDurationMinutes = startedAt
      ? Math.max(1, Math.round((completedAt.getTime() - startedAt.getTime()) / 60_000))
      : null;
    const durationDeltaMinutes =
      actualDurationMinutes != null ? actualDurationMinutes - estimatedDurationMinutes : null;
    const executionResult =
      durationDeltaMinutes == null ? null : durationDeltaMinutes > 0 ? "overdue" : "within_time";
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id },
                  data: {
          status: "awaiting_confirmation",
          startedAt: startedAt ?? undefined,
          completedAt: new Date(),
          estimatedDurationMinutes,
          actualDurationMinutes,
          durationDeltaMinutes,
          executionResult,
        },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: id, fromStatus: booking.status, toStatus: "awaiting_confirmation" },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "booking.awaiting_confirmation",
          entityType: "booking",
          entityId: id,
          metadata: {
            fromStatus: booking.status,
            toStatus: "awaiting_confirmation",
            startedAt: startedAt?.toISOString() ?? null,
            estimatedDurationMinutes,
            actualDurationMinutes,
            durationDeltaMinutes,
            executionResult,
          },
        },
      });
      await this.notifications.notify(tx, {
        userId: booking.customerId,
        actorId: user.id,
        type: "booking_awaiting_confirmation",
        title: "Confirma a conclusão do serviço",
        body: "O profissional marcou o serviço como concluído. Confirma ou contesta dentro de 24 horas.",
        data: { bookingId: id },
        dedupeKey: `booking_awaiting_confirmation:${id}:${booking.customerId}`,
      });
      return result;
    });
    return this.serialize(updated);
  }

  /** Customer confirms reception of the service → completed, unlocking review. */
  async confirmCompletion(user: AuthUser, id: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw Errors.notFound("Reserva");
    if (user.id !== booking.customerId && user.role !== "admin") throw Errors.forbidden();
    if (booking.status !== "awaiting_confirmation") throw Errors.bookingNotCompletable();
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id },
        data: { status: "completed", completedAt: booking.completedAt ?? new Date() },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: id, fromStatus: "awaiting_confirmation", toStatus: "completed" },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "booking.completed",
          entityType: "booking",
          entityId: id,
          metadata: { fromStatus: "awaiting_confirmation", toStatus: "completed" },
        },
      });
      await this.notifications.notify(tx, {
        userId: booking.providerId ? (await tx.provider.findUnique({ where: { id: booking.providerId }, select: { userId: true } }))?.userId ?? "" : "",
        actorId: user.id,
        type: "booking_completed",
        title: "Serviço confirmado",
        body: "O cliente confirmou a conclusão do serviço.",
        data: { bookingId: id },
        dedupeKey: `booking_completed:${id}:${booking.customerId}`,
      });
      return result;
    });
    return this.serialize(updated);
  }

  /** Customer contests the completion → disputed, opens a support ticket. */
  async disputeCompletion(user: AuthUser, id: string, reason?: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw Errors.notFound("Reserva");
    if (user.id !== booking.customerId && user.role !== "admin") throw Errors.forbidden();
    if (booking.status !== "awaiting_confirmation") throw Errors.bookingNotCompletable();
    const note = reason ?? "Cliente contestou a conclusão do serviço.";
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id },
        data: { status: "disputed" },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: id, fromStatus: "awaiting_confirmation", toStatus: "disputed", note },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "booking.disputed",
          entityType: "booking",
          entityId: id,
          metadata: { fromStatus: "awaiting_confirmation", toStatus: "disputed", reason: note },
        },
      });
      await tx.supportTicket.create({
        data: {
          userId: user.id,
          subject: `Contestação de reserva ${booking.reference}`,
          description: note,
          status: "open",
        },
      });
      const providerUserId = booking.providerId
        ? (await tx.provider.findUnique({ where: { id: booking.providerId }, select: { userId: true } }))?.userId
        : null;
      if (providerUserId) {
        await this.notifications.notify(tx, {
          userId: providerUserId,
          actorId: user.id,
          type: "booking_disputed",
          title: "Conclusão contestada",
          body: `O cliente contestou a conclusão da reserva ${booking.reference}.`,
          data: { bookingId: id },
          dedupeKey: `booking_disputed:${id}:${providerUserId}`,
        });
      }
      return result;
    });
    return this.serialize(updated);
  }

  /** Marks a booking as no-show (client did not attend) and opens a support ticket. */
  async markNoShow(user: AuthUser, id: string, reason?: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw Errors.notFound("Reserva");
    if (!(await this.canManage(user, booking)) || (user.role !== "provider" && user.role !== "admin")) {
      throw Errors.forbidden();
    }
    if (!["confirmed", "in_progress", "awaiting_confirmation"].includes(booking.status)) {
      throw Errors.bookingNotCancellable();
    }
    const note = reason ?? "Cliente não compareceu.";
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id },
        data: { status: "no_show" },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: id, fromStatus: booking.status, toStatus: "no_show", note },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "booking.no_show",
          entityType: "booking",
          entityId: id,
          metadata: { fromStatus: booking.status, toStatus: "no_show", reason: note },
        },
      });
      await tx.supportTicket.create({
        data: {
          userId: booking.customerId,
          subject: `No-show na reserva ${booking.reference}`,
          description: note,
          status: "open",
        },
      });
      await this.notifications.notify(tx, {
        userId: booking.customerId,
        actorId: user.id,
        type: "booking_no_show",
        title: "No-show registado",
        body: `Foi registado um não-comparecimento na reserva ${booking.reference}.`,
        data: { bookingId: id },
        dedupeKey: `booking_no_show:${id}:${booking.customerId}`,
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
      durationMinutes?: number;
      request: {
        customerId: string;
        title: string;
        desiredDate: Date;
        modality: string;
        city: string;
        neighborhood: string;
      };
    },
    customerId: string,
  ) {
    if (proposal.request.modality !== "salon") {
      throw Errors.validation("O MVP permite reservas apenas no estabelecimento.");
    }
    const commissionRate = 0;
    const quote = calculateQuote({
      servicePriceKz: Number(proposal.priceKz),
      travelKz: 0,
      addonPricesKz: [],
      commissionRate,
      platformFeeKz: 0,
    });

    const durationMinutes = proposal.durationMinutes ?? 60;
    if (!Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 480) {
      throw Errors.validation("A duração da proposta tem de estar entre 15 e 480 minutos.");
    }
    const startsAt = proposal.startTime
      ? combineLuandaDateTime(
          new Date(proposal.request.desiredDate.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10),
          proposal.startTime,
        )
      : combineLuandaDateTime(
          new Date(proposal.request.desiredDate.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10),
          "09:00",
        );
    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
    if (startsAt.getTime() <= Date.now() + BOOKING_LEAD_MINUTES * 60_000) throw Errors.timeInPast();

    return this.prisma.$transaction(async (tx) => {
      await expirePendingHolds(tx);
      // Claim the proposal inside the transaction so two concurrent acceptances
      // cannot both create a booking for the same request.
      const claimed = await tx.proposal.updateMany({
        where: { id: proposal.id, status: "pending" },
        data: { status: "accepted" },
      });
      if (claimed.count === 0) throw Errors.proposalClosed();
      const provider = await assertBookingAvailability(tx, {
        providerId: proposal.providerId,
        startsAt,
        endsAt,
      });
      await assertServiceArea(tx, provider, proposal.request);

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
          travelKz: 0,
          commissionRate,
          commissionKz: quote.commissionKz,
          platformFeeKz: 0,
          totalKz: quote.totalKz,
          providerPayoutKz: quote.providerPayoutKz,
          items: {
            create: [
              {
                name: proposal.request.title,
                priceKz: Number(proposal.priceKz),
                durationMinutes,
              },
            ],
          },
          history: { create: [{ toStatus: "confirmed", note: "Proposta aceite." }] },
        },
      });

      await tx.proposal.update({ where: { id: proposal.id }, data: { bookingId: created.id } });
      await tx.serviceRequest.update({ where: { id: proposal.requestId }, data: { status: "closed" } });
      await tx.proposal.updateMany({
        where: { requestId: proposal.requestId, id: { not: proposal.id }, status: "pending" },
        data: { status: "closed" },
      });
      await tx.auditLog.create({
        data: {
          actorId: customerId,
          action: "booking.created_from_proposal",
          entityType: "booking",
          entityId: created.id,
          metadata: { proposalId: proposal.id, requestId: proposal.requestId },
        },
      });
      await tx.outboxEvent.create({
        data: {
          aggregateType: "booking",
          aggregateId: created.id,
          eventType: "proposal.accepted",
          payload: { bookingId: created.id, proposalId: proposal.id },
        },
      });
      await this.notifications.notify(tx, {
        userId: provider.userId,
        actorId: customerId,
        type: "proposal_accepted",
        title: "Proposta aceite",
        body: `${proposal.request.title} foi contratado.`,
        data: { bookingId: created.id },
        dedupeKey: `proposal_accepted:${created.id}:${provider.userId}`,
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
    startedAt?: Date | null;
    completedAt?: Date | null;
    estimatedDurationMinutes?: number | null;
    actualDurationMinutes?: number | null;
    durationDeltaMinutes?: number | null;
    executionResult?: string | null;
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
    const estimatedDurationMinutes =
      booking.estimatedDurationMinutes ??
      Math.max(1, Math.round((booking.endsAt.getTime() - booking.startsAt.getTime()) / 60_000));
    return {
      id: booking.id,
      reference: booking.reference,
      status: booking.status,
      date: luandaDate(booking.startsAt),
      startTime: luandaClock(booking.startsAt),
      endTime: luandaClock(booking.endsAt),
      startsAt: booking.startsAt.toISOString(),
      endsAt: booking.endsAt.toISOString(),
      startedAt: booking.startedAt ? booking.startedAt.toISOString() : null,
      completedAt: booking.completedAt ? booking.completedAt.toISOString() : null,
      estimatedDurationMinutes,
      actualDurationMinutes: booking.actualDurationMinutes ?? null,
      durationDeltaMinutes: booking.durationDeltaMinutes ?? null,
      executionResult: booking.executionResult ?? null,
      modality: booking.modality,
      quote: {
        servicePriceKz: Number(booking.servicePriceKz),
        addonTotalKz: Number(booking.addonTotalKz),
        totalKz: Number(booking.totalKz),
      },
      freeCancellationAt: this.freeCancellationAt(booking.startsAt),
      serverNow: new Date().toISOString(),
      createdAt: booking.createdAt.toISOString(),
    };
  }

  private freeCancellationAt(startsAt: Date): string {
    return new Date(startsAt.getTime() - env.CANCEL_HOURS * 3_600_000).toISOString();
  }

  private async canManage(user: AuthUser, booking: { customerId: string; providerId: string | null }): Promise<boolean> {
    if (user.role === "admin" || user.id === booking.customerId) return true;
    return this.isProviderOwner(user, booking);
  }

  private async isProviderOwner(
    user: AuthUser,
    booking: { providerId: string | null },
  ): Promise<boolean> {
    if (!booking.providerId) return false;
    const provider = await this.prisma.provider.findUnique({
      where: { id: booking.providerId },
      select: { userId: true },
    });
    return provider?.userId === user.id;
  }
}

function actorFor(user: AuthUser): AuthUser {
  return user;
}

/** Establishment of the professional, shaped for the static location map. */
function providerMapLocation(
  provider: {
    displayName: string;
    city?: string | null;
    neighborhood?: string | null;
    latitude?: unknown;
    longitude?: unknown;
  } | null,
) {
  if (!provider) return null;
  const latitude = Number(provider.latitude);
  const longitude = Number(provider.longitude);
  return {
    label: provider.displayName,
    city: provider.city ?? null,
    neighborhood: provider.neighborhood ?? null,
    latitude: Number.isFinite(latitude) ? latitude : null,
    longitude: Number.isFinite(longitude) ? longitude : null,
  };
}
