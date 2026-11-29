import { describe, expect, it } from "vitest";
import type { AvailabilitySlot } from "@ngala/contracts";
import { availableSlotStarts } from "./slots";

const slots: AvailabilitySlot[] = [
  { start: "09:00", end: "10:00", available: true },
  { start: "10:00", end: "11:00", available: false },
  { start: "11:00", end: "12:00", available: true },
];

describe("availableSlotStarts", () => {
  it("keeps only slots flagged as available", () => {
    expect(availableSlotStarts(slots)).toEqual(["09:00", "11:00"]);
  });

  it("keeps the API ordering", () => {
    expect(availableSlotStarts([...slots].reverse())).toEqual(["11:00", "09:00"]);
  });

  it("accepts an undefined or empty response", () => {
    expect(availableSlotStarts(undefined)).toEqual([]);
    expect(availableSlotStarts([])).toEqual([]);
  });
});
