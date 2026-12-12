import { Injectable, Inject, Logger, OnModuleDestroy, OnModuleInit, Optional } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { NotificationsService } from "../notifications/notifications.service";
import { EmailService } from "../../common/email.service";
import { luandaClock, luandaDate } from "../../common/booking-availability";

interface ReminderRecipient {
  userId: string;
  email: string;
  fullName: string;
}

interface BookingForReminder {
  id: string;
  reference: string;
  status: string;
  startsAt: Date;
  createdAt: Date;
  customer: { id: string; email: string; fullName: string } | null;
  provider: { userId: string; user: { id: string; email: string; fullName: string } | null } | null;
  service: { name: string } | null;
}

interface Milestone {
  key: string;
  minutes: number;
  label: string;
}

const LONG_LEAD_MILESTONES: Milestone[] = [
  { key: "1day", minutes: 24 * 60, label: "1 dia" },
];

const SHORT_LEAD_MILESTONES: Milestone[] = [
  { key: "1h", minutes: 60, label: "1 hora" },
  { key: "30min", minutes: 30, label: "30 minutos" },
  { key: "15min", minutes: 15, label: "15 minutos" },
];

const LEAD_THRESHOLD_MINUTES = 24 * 60;
const ACTIVE_STATUSES = ["pending", "confirmed"];

@Injectable()
export class BookingRemindersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger("BookingReminders");
  private timer: NodeJS.Timeout | null = null;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
    @Inject(EmailService) private readonly email: EmailService,
    @Optional() private readonly options?: { intervalMs?: number; enabled?: boolean },
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV === "test") return;
    if (this.options?.enabled === false) return;
    if (process.env.BOOKING_REMINDERS_ENABLED === "false") return;
    const intervalMs = this.options?.intervalMs ?? Number(process.env.BOOKING_REMINDERS_INTERVAL_MS ?? 60_000);
    this.timer = setInterval(() => {
      this.runOnce().catch((error) => {
        const reason = error instanceof Error ? error.message : String(error);
        this.logger.error(`Falha ao processar lembretes de reserva: ${reason}`);
      });
    }, Math.max(1_000, intervalMs));
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async runOnce(now: Date = new Date()): Promise<{ processed: number; sent: number }> {
    await this.autoCompleteAwaiting(now);
    const bookings = (await this.prisma.booking.findMany({
      where: {
        status: { in: ACTIVE_STATUSES },
        startsAt: { gt: now },
      },
      include: {
        customer: { select: { id: true, email: true, fullName: true } },
        provider: { include: { user: { select: { id: true, email: true, fullName: true } } } },
        service: { select: { name: true } },
      },
    })) as unknown as BookingForReminder[];

    let sent = 0;
    for (const booking of bookings) {
      const minutesUntil = (booking.startsAt.getTime() - now.getTime()) / 60_000;
      const leadMinutes = (booking.startsAt.getTime() - booking.createdAt.getTime()) / 60_000;
      const milestones = leadMinutes >= LEAD_THRESHOLD_MINUTES ? LONG_LEAD_MILESTONES : SHORT_LEAD_MILESTONES;

      const recipients: ReminderRecipient[] = [];
      if (booking.customer) {
        recipients.push({ userId: booking.customer.id, email: booking.customer.email, fullName: booking.customer.fullName });
      }
      if (booking.provider?.user) {
        recipients.push({
          userId: booking.provider.user.id,
          email: booking.provider.user.email,
          fullName: booking.provider.user.fullName,
        });
      }

      for (const milestone of milestones) {
        if (minutesUntil > milestone.minutes) continue;

        for (const recipient of recipients) {
          const created = await this.notifications.notify(this.prisma as never, {
            userId: recipient.userId,
            type: "booking_reminder",
            title: "Lembrete de reserva",
            body: `A reserva ${booking.reference} (${booking.service?.name ?? "serviço"}) está marcada para ${luandaDate(booking.startsAt)} às ${luandaClock(booking.startsAt)}. Faltam cerca de ${milestone.label}.`,
            data: { bookingId: booking.id, milestone: milestone.key },
            dedupeKey: `booking_reminder:${milestone.key}:${booking.id}:${recipient.userId}`,
          });

          if (created) {
            sent += 1;
            if (this.email.isConfigured()) {
              try {
                await this.email.send({
                  to: recipient.email,
                  subject: `Lembrete: reserva ${booking.reference}`,
                  text: `Olá ${recipient.fullName},\n\nA tua reserva ${booking.reference} (${booking.service?.name ?? "serviço"}) está marcada para ${luandaDate(booking.startsAt)} às ${luandaClock(booking.startsAt)}.\nFaltam cerca de ${milestone.label}.\n`,
                  html: `<p>Olá ${recipient.fullName},</p><p>A tua reserva <strong>${booking.reference}</strong> (${booking.service?.name ?? "serviço"}) está marcada para ${luandaDate(booking.startsAt)} às ${luandaClock(booking.startsAt)}.</p><p>Faltam cerca de ${milestone.label}.</p>`,
                });
              } catch (error) {
                const reason = error instanceof Error ? error.message : String(error);
                this.logger.warn(`Falha ao enviar e-mail de lembrete para ${recipient.email}: ${reason}`);
              }
            }
          }
        }
      }
    }

    return { processed: bookings.length, sent };
  }

  /** Auto-complete bookings that have been awaiting confirmation for more than 24h. */
  private async autoCompleteAwaiting(now: Date): Promise<void> {
    const bookingRepo = (this.prisma as { booking?: { findMany?: unknown; update?: unknown } }).booking;
    if (!bookingRepo || typeof bookingRepo.findMany !== "function" || typeof bookingRepo.update !== "function") {
      return;
    }
    const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    let pending: Array<{ id: string; customerId: string; providerId: string | null; reference: string }> = [];
    try {
      pending = (await (bookingRepo.findMany as (args: unknown) => Promise<unknown>)({
        where: { status: "awaiting_confirmation", updatedAt: { lt: cutoff } },
        select: { id: true, customerId: true, providerId: true, reference: true },
      })) as Array<{ id: string; customerId: string; providerId: string | null; reference: string }>;
    } catch {
      return;
    }
    for (const booking of pending) {
      const tx = this.prisma as unknown as {
        booking: { update: (args: unknown) => Promise<unknown> };
        bookingStatusHistory: { create: (args: unknown) => Promise<unknown> };
        auditLog: { create: (args: unknown) => Promise<unknown> };
      };
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: "completed", completedAt: now },
      });
      await tx.bookingStatusHistory.create({
        data: { bookingId: booking.id, fromStatus: "awaiting_confirmation", toStatus: "completed", note: "Auto-concluído após 24h sem contestação." },
      });
      await tx.auditLog.create({
        data: {
          actorId: null,
          action: "booking.auto_completed",
          entityType: "booking",
          entityId: booking.id,
          metadata: { fromStatus: "awaiting_confirmation", toStatus: "completed" },
        },
      });
      await this.notifications.notify(this.prisma as never, {
        userId: booking.customerId,
        type: "booking_completed",
        title: "Serviço concluído",
        body: "O serviço foi concluído automaticamente após 24 horas sem contestação.",
        data: { bookingId: booking.id },
        dedupeKey: `booking_auto_completed:${booking.id}:${booking.customerId}`,
      });
    }
  }
}
