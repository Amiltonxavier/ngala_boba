import { describe, expect, it } from "vitest";
import {
  BOOKING_LEAD_MINUTES,
  dateHasPassed,
  filterSelectableSlots,
  luandaClockOf,
  luandaDateOf,
  slotHasPassed,
} from "./availability";

// 2026-05-12T13:00:00Z is 14:00 in Luanda (UTC+1).
const at14h = new Date("2026-05-12T13:00:00.000Z");

describe("Luanda clock", () => {
  it("formats the current date and time in Africa/Luanda", () => {
    expect(luandaDateOf(at14h)).toBe("2026-05-12");
    expect(luandaClockOf(at14h)).toBe("14:00");
  });
});

describe("past dates and times", () => {
  it("rejects yesterday and accepts today/tomorrow", () => {
    expect(dateHasPassed("2026-05-11", at14h)).toBe(true);
    expect(dateHasPassed("2026-05-12", at14h)).toBe(false);
    expect(dateHasPassed("2026-05-13", at14h)).toBe(false);
  });

  it("disables 12:00 and enables 15:00 at 14:00 with the documented margin", () => {
    expect(BOOKING_LEAD_MINUTES).toBe(30);
    expect(slotHasPassed("2026-05-12", "12:00", at14h)).toBe(true);
    expect(slotHasPassed("2026-05-12", "14:20", at14h)).toBe(true);
    expect(slotHasPassed("2026-05-12", "14:30", at14h)).toBe(false);
    expect(slotHasPassed("2026-05-12", "15:00", at14h)).toBe(false);
  });

  it("does not filter times on future dates", () => {
    expect(slotHasPassed("2026-05-13", "08:00", at14h)).toBe(false);
    expect(slotHasPassed("2026-05-12", "09:00", at14h)).toBe(true);
  });

  it("filters a slot list, keeping the remaining order", () => {
    expect(
      filterSelectableSlots("2026-05-12", ["11:00", "12:00", "15:00", "16:00"], at14h),
    ).toEqual(["15:00", "16:00"]);
    expect(filterSelectableSlots("2026-05-13", ["11:00", "12:00"], at14h)).toEqual([
      "11:00",
      "12:00",
    ]);
  });
});
