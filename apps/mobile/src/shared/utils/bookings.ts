import type { BookingStatus } from "@ngala/contracts";
import { DAY_LABELS, DAY_SHORT_LABELS, formatDateLabel, luandaDate } from "./availability";

const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: "Aguarda confirmação",
  confirmed: "Confirmada",
  in_progress: "Em curso",
  completed: "Concluída",
  cancelled: "Cancelada",
  expired: "Expirada",
};

export function bookingStatusLabel(status: BookingStatus | string): string {
  return STATUS_LABELS[status as BookingStatus] ?? status;
}

/** Cancelling and rescheduling are only valid while the booking is open. */
export function canChangeBooking(status: BookingStatus | string): boolean {
  return status === "pending" || status === "confirmed";
}

/** The MVP records one payment per booking while it is not cancelled/expired. */
export function canRegisterPayment(status: BookingStatus | string, hasPayment: boolean): boolean {
  return !hasPayment && status !== "cancelled" && status !== "expired";
}

/** A service can be reviewed once it is completed and has no review yet. */
export function canReviewBooking(status: BookingStatus | string, hasReview: boolean): boolean {
  return status === "completed" && !hasReview;
}

export function paymentMethodLabel(method: string): string {
  if (method === "cash") return "Dinheiro";
  if (method === "multicaixa_express") return "Multicaixa Express";
  return method;
}

export function paymentStatusLabel(status: string): string {
  if (status === "pending") return "Pendente de confirmação";
  if (status === "paid") return "Pago";
  if (status === "failed") return "Falhou";
  if (status === "cancelled") return "Cancelado";
  if (status === "refunded") return "Reembolsado";
  return status;
}

export function bookingModalityLabel(modality: string): string {
  return modality === "salon" ? "No estabelecimento" : modality;
}

export interface AgendaDay {
  /** Luanda calendar date, `YYYY-MM-DD`. */
  date: string;
  /** Compact chip label, e.g. `Qui 28`. */
  label: string;
  /** Readable heading, e.g. `Quinta-feira, 28/11/2026`. */
  fullLabel: string;
  isToday: boolean;
}

/** The professional agenda shows a short run of Luanda days, starting today. */
export function agendaDays(count = 3, now: Date = new Date()): AgendaDay[] {
  const today = luandaDate(now.toISOString());
  const base = new Date(`${today}T12:00:00.000Z`);
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(base.getTime() + index * 86_400_000);
    const date = day.toISOString().slice(0, 10);
    return {
      date,
      label: `${DAY_SHORT_LABELS[day.getUTCDay()]} ${day.getUTCDate()}`,
      fullLabel: `${DAY_LABELS[day.getUTCDay()]}, ${formatDateLabel(date)}`,
      isToday: index === 0,
    };
  });
}

/** Duration between two `HH:mm` clock values; `0` when the range is malformed. */
export function bookingDurationMinutes(startTime: string, endTime: string): number {
  const toMinutes = (value: string): number | null => {
    const [hours, minutes] = value.split(":").map(Number);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
    return hours * 60 + minutes;
  };
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  return start !== null && end !== null && end > start ? end - start : 0;
}
