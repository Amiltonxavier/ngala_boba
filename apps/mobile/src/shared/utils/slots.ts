import type { AvailabilitySlot } from "@ngala/contracts";

/**
 * The slots endpoint returns `{ start, end, available }` objects. Only slots
 * explicitly marked as available may become a selectable time.
 */
export function availableSlotStarts(slots: AvailabilitySlot[] | undefined): string[] {
  return (slots ?? []).filter((slot) => slot.available === true).map((slot) => slot.start);
}
