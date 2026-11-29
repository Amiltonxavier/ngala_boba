import type { NotificationItem } from "../../services/types";

export interface NotificationDestination {
  screen: "C26" | "C23";
  params: Record<string, string>;
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/**
 * The API puts the aggregate identifier in `data`; booking and payment events
 * point at the booking screen, proposal events at the request proposals screen.
 */
export function notificationDestination(
  notification: Pick<NotificationItem, "data">,
): NotificationDestination | null {
  const bookingId = notification.data?.bookingId;
  if (bookingId) return { screen: "C26", params: { bookingId } };

  const requestId = notification.data?.requestId;
  if (requestId) return { screen: "C23", params: { requestId } };

  return null;
}

export interface ProfessionalNotificationDestination {
  screen: "P15" | "P11" | "P04";
  params?: Record<string, string>;
}

/** The professional reaches the same aggregates from the professional area. */
export function professionalNotificationDestination(
  notification: Pick<NotificationItem, "data">,
): ProfessionalNotificationDestination | null {
  const bookingId = notification.data?.bookingId;
  if (bookingId) return { screen: "P15", params: { id: bookingId } };

  const requestId = notification.data?.requestId;
  if (requestId) return { screen: "P11", params: { id: requestId } };

  const { verificationId, providerId } = notification.data ?? {};
  if (verificationId || providerId) return { screen: "P04" };

  return null;
}

export function isSameDay(iso: string, now: Date): boolean {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export function notificationGroupLabel(iso: string, now = new Date()): "HOJE" | "ANTERIORES" {
  return isSameDay(iso, now) ? "HOJE" : "ANTERIORES";
}

export function notificationTimestamp(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "Agora";
  if (minutes < 60) return `Há ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Há ${hours} h`;
  if (hours < 48) return "Ontem";

  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function unreadCountLabel(count: number): string {
  if (count === 0) return "Tudo lido";
  if (count === 1) return "1 não lida";
  return `${count} não lidas`;
}
