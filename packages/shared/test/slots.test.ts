import { describe, expect, it } from "vitest";
import { filterPastSlots, generateSlots, intervalsOverlap, startIsInPast } from "../src/slots";

describe("intervalsOverlap", () => {
  it("treats touching half-open intervals as free", () => {
    expect(intervalsOverlap("10:00", "12:00", "12:00", "14:00")).toBe(false);
  });

  it("detects an overlapping interval", () => {
    expect(intervalsOverlap("10:00", "12:00", "11:30", "13:00")).toBe(true);
  });
});

describe("generateSlots", () => {
  it("derives 30 minute slots from an availability window and removes booked ones", () => {
    const slots = generateSlots({
      windowStart: "09:00",
      windowEnd: "11:00",
      durationMinutes: 30,
      booked: [{ start: "09:30", end: "10:00" }],
    });

    expect(slots).toEqual([
      { start: "09:00", end: "09:30", available: true },
      { start: "09:30", end: "10:00", available: false },
      { start: "10:00", end: "10:30", available: true },
      { start: "10:30", end: "11:00", available: true },
    ]);
  });

  it("does not emit a slot that ends after the window", () => {
    const slots = generateSlots({
      windowStart: "09:00",
      windowEnd: "10:15",
      durationMinutes: 30,
      booked: [],
    });

    expect(slots).toEqual([
      { start: "09:00", end: "09:30", available: true },
      { start: "09:30", end: "10:00", available: true },
    ]);
  });
});

describe("past slots", () => {
  const at14h = new Date("2026-05-12T13:00:00.000Z");

  it("disables 12:00 and keeps 15:00 at 14:00 in Luanda", () => {
    expect(startIsInPast("2026-05-12", "12:00", at14h)).toBe(true);
    expect(startIsInPast("2026-05-12", "14:20", at14h)).toBe(true);
    expect(startIsInPast("2026-05-12", "15:00", at14h)).toBe(false);
  });

  it("rejects yesterday and keeps future dates untouched", () => {
    expect(startIsInPast("2026-05-11", "10:00", at14h)).toBe(true);
    expect(startIsInPast("2026-05-13", "08:00", at14h)).toBe(false);
  });

  it("filters a generated slot list for today", () => {
    const slots = [
      { start: "11:00", end: "12:00", available: true },
      { start: "15:00", end: "16:00", available: true },
    ];
    expect(filterPastSlots(slots, "2026-05-12", at14h).map((slot) => slot.start)).toEqual(["15:00"]);
  });
});
