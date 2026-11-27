import { Injectable, Inject } from "@nestjs/common";
import { CreatePaymentInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { AuthUser } from "../../common/auth.guard";
import { withIdempotency } from "../../common/idempotency";
import { luandaClock, luandaDate } from "../../common/booking-availability";
import { Prisma } from "../../generated/prisma/client";
import { NotificationsService } from "../notifications/notifications.service";

type PaymentBooking = { id: string; customerId: string; providerId: string | null } | null;

/**
 * The MVP only records the agreed payment and its operational confirmation.
 * No gateway is called, no PIN is collected and the booking lifecycle is never
 * changed from here.
 */
@Injectable()
export class PaymentsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  create(user: AuthUser, input: CreatePaymentInput, key?: string) {
    return withIdempotency(this.prisma, key, user.id, "create-payment", input, async () => {
      const booking = await this.prisma.booking.findUnique({ where: { id: input.bookingId } });
      if (!booking) throw Errors.notFound("Reserva");
      if (booking.customerId !== user.id) throw Errors.forbidden();
      if (booking.status === "cancelled" || booking.status === "expired") {
        throw Errors.paymentBookingClosed();
      }
      if (Number(booking.totalKz) !== input.amountKz) throw Errors.paymentAmountMismatch();
      if (await this.prisma.payment.findUnique({ where: { bookingId: booking.id } })) {
        throw Errors.paymentAlreadyExists();
      }

      const payment = await this.prisma.$transaction(async (tx) => {
        let created;
        try {
          created = await tx.payment.create({
            data: {
              bookingId: booking.id,
              method: input.method,
              amountKz: input.amountKz,
              status: "pending",
              reference: `PAG-${Date.now().toString(36).toUpperCase().slice(-8)}`,
            },
          });
        } catch (error) {
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            throw Errors.paymentAlreadyExists();
          }
          throw error;
        }
        await tx.outboxEvent.create({
          data: {
            aggregateType: "payment",
            aggregateId: created.id,
            eventType: "payment.recorded",
            payload: { bookingId: booking.id, paymentId: created.id, method: input.method },
          },
        });
        return created;
      });

      return this.serialize(payment);
    });
  }

  /** Operational confirmation by the professional who owns the booking (or an admin). */
  async confirm(paymentId: string, actor: AuthUser) {
    return this.settle(paymentId, actor, "paid", "Pagamento confirmado", "O pagamento da tua reserva foi confirmado.");
  }

  /** Operationally records that the payment failed; the booking is left untouched. */
  async fail(paymentId: string, actor: AuthUser, reason?: string) {
    return this.settle(
      paymentId,
      actor,
      "failed",
      "Pagamento não confirmado",
      reason ?? "O pagamento da tua reserva não foi confirmado.",
    );
  }

  private async settle(
    paymentId: string,
    actor: AuthUser,
    status: "paid" | "failed",
    title: string,
    body: string,
  ) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { booking: { select: { id: true, customerId: true, providerId: true, startsAt: true } } },
    });
    if (!payment) throw Errors.notFound("Pagamento");
    if (!(await this.canManage(actor, payment.booking))) throw Errors.forbidden();
    if (payment.status !== "pending") throw Errors.paymentNotPending();

    const updated = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.payment.updateMany({
        where: { id: payment.id, status: "pending" },
        data: { status, paidAt: status === "paid" ? new Date() : null },
      });
      if (claimed.count === 0) throw Errors.paymentNotPending();

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: status === "paid" ? "payment.confirmed" : "payment.failed",
          entityType: "payment",
          entityId: payment.id,
          metadata: {
            bookingId: payment.bookingId,
            method: payment.method,
            amountKz: Number(payment.amountKz),
            status,
          },
        },
      });
      await tx.outboxEvent.create({
        data: {
          aggregateType: "payment",
          aggregateId: payment.id,
          eventType: status === "paid" ? "payment.confirmed" : "payment.failed",
          payload: { bookingId: payment.bookingId, paymentId: payment.id, status },
        },
      });
      await this.notifications.notify(tx, {
        userId: payment.booking.customerId,
        actorId: actor.id,
        type: status === "paid" ? "payment_confirmed" : "payment_failed",
        title,
        body: `${body} Reserva de ${luandaDate(payment.booking.startsAt)} às ${luandaClock(payment.booking.startsAt)}.`,
        data: { bookingId: payment.bookingId, paymentId: payment.id },
        dedupeKey: `payment_${status}:${payment.id}:${payment.booking.customerId}`,
      });
      return tx.payment.findUniqueOrThrow({ where: { id: payment.id } });
    });

    return this.serialize(updated);
  }

  private async canManage(user: AuthUser, booking: PaymentBooking): Promise<boolean> {
    if (!booking) return false;
    if (user.role === "admin") return true;
    if (!booking.providerId) return false;
    const provider = await this.prisma.provider.findUnique({
      where: { id: booking.providerId },
      select: { userId: true },
    });
    return provider?.userId === user.id;
  }

  private serialize(payment: {
    id: string;
    bookingId: string;
    method: string;
    status: string;
    amountKz: unknown;
    reference: string;
    paidAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: payment.id,
      bookingId: payment.bookingId,
      method: payment.method,
      status: payment.status,
      amountKz: Number(payment.amountKz),
      reference: payment.reference,
      paidAt: payment.paidAt?.toISOString() ?? null,
      createdAt: payment.createdAt.toISOString(),
    };
  }
}
