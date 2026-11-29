import { describe, expect, it } from "vitest";
import {
  durationLabel,
  formatKz,
  parseAmountInput,
  parseMinutesInput,
  serviceMetaLine,
  serviceStatusLabel,
} from "./services";

describe("formatKz", () => {
  it("uses the Angolan thousands separator and the Kz suffix", () => {
    expect(formatKz(18000)).toBe("18 000 Kz");
    expect(formatKz(0)).toBe("0 Kz");
  });
});

describe("durationLabel", () => {
  it("reads minutes, whole hours and mixed durations", () => {
    expect(durationLabel(45)).toBe("45 min");
    expect(durationLabel(120)).toBe("2 h");
    expect(durationLabel(150)).toBe("2 h 30 min");
  });

  it("clamps negatives to zero", () => {
    expect(durationLabel(-10)).toBe("0 min");
  });
});

describe("serviceStatusLabel and serviceMetaLine", () => {
  it("labels the pause state", () => {
    expect(serviceStatusLabel(true)).toBe("Activo");
    expect(serviceStatusLabel(undefined)).toBe("Activo");
    expect(serviceStatusLabel(false)).toBe("Pausado");
  });

  it("joins price, duration and status", () => {
    expect(serviceMetaLine({ priceKz: 8000, durationMinutes: 60, isActive: false })).toBe(
      "8 000 Kz · 1 h · Pausado",
    );
  });
});

describe("input parsing", () => {
  it("accepts amounts with spaces or thousands dots", () => {
    expect(parseAmountInput("18.000")).toBe(18000);
    expect(parseAmountInput("18 000")).toBe(18000);
    expect(parseAmountInput("")).toBeNull();
    expect(parseAmountInput("abc")).toBeNull();
  });

  it("accepts positive minutes and rejects the rest", () => {
    expect(parseMinutesInput("150")).toBe(150);
    expect(parseMinutesInput("0")).toBeNull();
    expect(parseMinutesInput("")).toBeNull();
  });
});
