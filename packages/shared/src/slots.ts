export interface BookedInterval {
  start: string;
  end: string;
}

export interface Slot extends BookedInterval {
  available: boolean;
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
