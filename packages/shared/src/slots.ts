export interface BookedInterval {
  start: string;
  end: string;
}

export interface Slot extends BookedInterval {
  available: boolean;
}

/** A time already within this lead counts as passed for today. */
export const BOOKING_LEAD_MINUTES = 30;

/** Minutes after scheduled start during which the provider may start the service. */
export const BOOKING_START_TOLERANCE_MINUTES = 10;

/** Current Luanda date (`YYYY-MM-DD`) and clock (`HH:mm`) without a TZ library. */
export function luandaDayAndClock(now: Date = new Date()): { date: string; clock: string } {
  const shifted = new Date(now.getTime() + 60 * 60 * 1000);
  return {
    date: shifted.toISOString().slice(0, 10),
    clock: shifted.toISOString().slice(11, 16),
  };
}

function clockToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

/** True when a slot on `date` starts before now plus the lead margin. */
export function startIsInPast(
  date: string,
  start: string,
  now: Date = new Date(),
  marginMinutes: number = BOOKING_LEAD_MINUTES,
): boolean {
  const today = luandaDayAndClock(now);
  if (date < today.date) return true;
  if (date > today.date) return false;
  return clockToMinutes(start) < clockToMinutes(today.clock) + marginMinutes;
}

/** Drops the already-passed starts of today; future dates are untouched. */
export function filterPastSlots<T extends { start: string }>(
  slots: T[],
  date: string,
  now: Date = new Date(),
  marginMinutes: number = BOOKING_LEAD_MINUTES,
): T[] {
  return slots.filter((slot) => !startIsInPast(date, slot.start, now, marginMinutes));
}

function toMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

function toClock(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return `${String(hours).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function intervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  return toMinutes(startA) < toMinutes(endB) && toMinutes(startB) < toMinutes(endA);
}

export function generateSlots(input: {
  windowStart: string;
  windowEnd: string;
  durationMinutes: number;
  booked: BookedInterval[];
}): Slot[] {
  const slots: Slot[] = [];
  const end = toMinutes(input.windowEnd);

  for (
    let start = toMinutes(input.windowStart);
    start + input.durationMinutes <= end;
    start += input.durationMinutes
  ) {
    const slotEnd = start + input.durationMinutes;
    const available = !input.booked.some((booking) =>
      intervalsOverlap(toClock(start), toClock(slotEnd), booking.start, booking.end),
    );
    slots.push({ start: toClock(start), end: toClock(slotEnd), available });
  }

  return slots;
}
