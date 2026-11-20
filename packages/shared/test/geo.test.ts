import { describe, expect, it } from "vitest";
import { distanceKm, isWithinRadius } from "../src/geo";

describe("distanceKm", () => {
  it("returns zero for the same point", () => {
    expect(distanceKm(-8.84, 13.23, -8.84, 13.23)).toBe(0);
  });

  it("approximates the distance between Talatona and central Luanda", () => {
    const km = distanceKm(-8.86, 13.16, -8.81, 13.23);
    expect(km).toBeGreaterThan(7);
    expect(km).toBeLessThan(12);
  });
});

describe("isWithinRadius", () => {
  it("includes a provider inside the radius and excludes one outside", () => {
    expect(isWithinRadius(-8.84, 13.23, -8.845, 13.235, 5)).toBe(true);
    expect(isWithinRadius(-8.84, 13.23, -8.9, 13.3, 5)).toBe(false);
  });
});
