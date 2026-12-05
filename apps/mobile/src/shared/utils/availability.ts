import type { ScheduleException, TimeBlock } from "../../services/types";

export const DAY_LABELS = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

export const DAY_SHORT_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

/**
 * Selectable slots need this lead time: a time already within 30 minutes counts
 * as passed, so a client never submits a slot the API would refuse.
 */
export const BOOKING_LEAD_MINUTES = 30;

/** Current calendar date in Africa/Luanda (`YYYY-MM-DD`). */
export function luandaDateOf(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda" }).format(now);
}

/** Current clock in Africa/Luanda (`HH:mm`, 24h). */
export function luandaClockOf(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Luanda",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
}

/** A date strictly before today in Luanda is no longer selectable. */
export function dateHasPassed(date: string, now: Date = new Date()): boolean {
  return date.trim() < luandaDateOf(now);
}

/**
 * True when the date/time is before "now" plus the lead margin. Future dates
 * are always selectable; only today's clock is compared.
 */
export function slotHasPassed(
  date: string,
  time: string,
  now: Date = new Date(),
  marginMinutes: number = BOOKING_LEAD_MINUTES,
): boolean {
  const day = date.trim();
  const today = luandaDateOf(now);
  if (day < today) return true;
  if (day > today) return false;
  const [hours, minutes] = time.trim().split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return true;
  const slotMinutes = (hours ?? 0) * 60 + (minutes ?? 0);
  const [nowHours, nowMinutes] = luandaClockOf(now).split(":").map(Number);
  const nowTotal = (nowHours ?? 0) * 60 + (nowMinutes ?? 0) + marginMinutes;
  return slotMinutes < nowTotal;
}

/** Removes already-passed starts while keeping the API ordering. */
export function filterSelectableSlots(
  date: string,
  starts: string[],
  now: Date = new Date(),
  marginMinutes: number = BOOKING_LEAD_MINUTES,
): string[] {
  return starts.filter((start) => !slotHasPassed(date, start, now, marginMinutes));
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function timeIsValid(value: string): boolean {
  return TIME_PATTERN.test(value.trim());
}

/** `end` must be later than `start`; both use 24h "HH:mm". */
export function timeRangeIsValid(start: string, end: string): boolean {
  return timeIsValid(start) && timeIsValid(end) && end.trim() > start.trim();
}

export function dateIsValid(value: string): boolean {
  const date = value.trim();
  if (!DATE_PATTERN.test(date)) return false;
  const parsed = new Date(`${date}T12:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

/** Angola keeps WAT (UTC+1) all year; the API contract expects UTC ISO strings. */
export function luandaIso(date: string, time: string): string {
  return new Date(`${date.trim()}T${time.trim()}:00+01:00`).toISOString();
}

const shifted = (iso: string) => new Date(new Date(iso).getTime() + 60 * 60 * 1000);

export function luandaDate(iso: string): string {
  return shifted(iso).toISOString().slice(0, 10);
}

export function luandaClock(iso: string): string {
  return shifted(iso).toISOString().slice(11, 16);
}

export function formatDateLabel(date: string): string {
  const [year, month, day] = date.split("-");
  return day && month && year ? `${day}/${month}/${year}` : date;
}

export function scheduleLabel(dayOfWeek: number, startTime: string, endTime: string): string {
  return `${DAY_LABELS[dayOfWeek] ?? "Dia"} · ${startTime}–${endTime}`;
}

export function exceptionLabel(exception: ScheduleException): string {
  const date = formatDateLabel(exception.date.slice(0, 10));
  if (!exception.isWorking) return `${date} · Dia não útil`;
  return `${date} · Horário especial ${exception.startTime ?? ""}–${exception.endTime ?? ""}`.trim();
}

export function blockLabel(block: TimeBlock): string {
  const date = formatDateLabel(luandaDate(block.startsAt));
  const start = luandaClock(block.startsAt);
  const end = luandaClock(block.endsAt);
  const fullDay = start === "00:00" && end === "23:59";
  return fullDay ? `${date} · Todo o dia` : `${date} · ${start}–${end}`;
}
