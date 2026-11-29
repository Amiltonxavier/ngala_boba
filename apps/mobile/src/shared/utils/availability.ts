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
