import { describe, expect, it } from "vitest";
import { generateSlots, intervalsOverlap } from "../src/slots";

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
