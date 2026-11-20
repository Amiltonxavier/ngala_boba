import { Injectable, Inject } from "@nestjs/common";
import { CreatePaymentInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { AuthUser } from "../../common/auth.guard";
import { BookingsService } from "../bookings/bookings.service";
import { withIdempotency } from "../../common/idempotency";

@Injectable()
export class PaymentsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(BookingsService) private readonly bookings: BookingsService,
  ) {}

  create(user: AuthUser, input: CreatePaymentInput, key?: string) {
    return withIdempotency(this.prisma, key, user.id, "create-payment", input, async () => {
      const booking = await this.prisma.booking.findUnique({ where: { id: input.bookingId } });
      if (!booking) throw Errors.notFound("Reserva");
      if (booking.customerId !== user.id) throw Errors.forbidden();
      if (booking.status !== "pending") throw new Error("Esta reserva já foi paga ou cancelada.");
      if (await this.prisma.payment.findUnique({ where: { bookingId: booking.id } })) {
        throw new Error("Já existe um pagamento para esta reserva.");
      }
      if (input.method === "multicaixa_express" && !input.phone) {
        throw new Error("É necessário o número associado ao Multicaixa Express.");
      }

      const isPaid = input.method === "multicaixa_express";
      await this.prisma.$transaction(async (tx) => {
        await tx.payment.create({
          data: {
            bookingId: booking.id,
            method: input.method,
            amountKz: booking.totalKz,
            status: isPaid ? "paid" : "pending",
            reference: `PAG-${Date.now().toString(36).toUpperCase().slice(-8)}`,
            paidAt: isPaid ? new Date() : null,
          },
        });
        await tx.paymentMethod.create({
          data: { userId: user.id, type: input.method, isDefault: true },
        });
        await tx.outboxEvent.create({
          data: {
            aggregateType: "payment",
            aggregateId: booking.id,
            eventType: "payment.recorded",
            payload: { bookingId: booking.id, method: input.method, status: isPaid ? "paid" : "pending" },
          },
        });
      });

      await this.bookings.confirm(booking.id, user);

      const provider = booking.providerId
        ? await this.prisma.provider.findUnique({ where: { id: booking.providerId } })
        : null;
      if (provider) {
        await this.prisma.notification.create({
          data: {
            userId: provider.userId,
            type: "payment_received",
            title: isPaid ? "Pagamento recebido" : "Reserva confirmada",
            body: isPaid
              ? "O pagamento da reserva foi confirmado."
              : "O cliente pagará em dinheiro no momento do serviço.",
            data: { bookingId: booking.id },
            deliveries: { create: [{ channel: "database" }] },
          },
        });
      }

      return {
        bookingId: booking.id,
        method: input.method,
        status: isPaid ? "paid" : "pending",
        amountKz: Number(booking.totalKz),
      };
    });
  }

  async providerFinance(userId: string) {
    const provider = await this.prisma.provider.findUnique({ where: { userId } });
    if (!provider) throw Errors.notFound("Profissional");
    const records = await this.prisma.commissionRecord.findMany({
      where: { booking: { providerId: provider.id } },
      include: { booking: { select: { reference: true, startsAt: true, totalKz: true } } },
      orderBy: { createdAt: "desc" },
    });
    return records.map((record) => ({
      id: record.id,
      reference: record.booking.reference,
      date: record.booking.startsAt,
      bookingTotalKz: Number(record.booking.totalKz),
      rate: Number(record.rate),
      commissionKz: Number(record.amountKz),
      providerPayoutKz: Number(record.providerPayoutKz),
      status: record.status,
    }));
  }
}
