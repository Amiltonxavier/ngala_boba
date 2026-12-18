import { describe, expect, it } from "vitest";
import { categoryIconName, locationLabel, nearbyMeta, providerDistanceKm } from "./home";
import type { ProviderSummary } from "../../services/types";

const provider = (overrides: Partial<ProviderSummary> = {}): ProviderSummary => ({
  id: "p1",
  displayName: "Marta Cabelos",
  bio: "",
  city: "Luanda",
  neighborhood: "Talatona",
  isVerified: true,
  photoUrl: null,
  rating: 4.6,
  reviewCount: 12,
  minPriceKz: 5000,
  distanceFromUserKm: null,
  categories: [{ category: { id: "c1", name: "Cabelo" } }],
  services: [],
  portfolio: [],
  locations: [],
  ...overrides,
});

describe("home helpers", () => {
  it("maps catalogue icons to bundled design icons", () => {
    expect(categoryIconName("scissors")).toBe("scissors");
    expect(categoryIconName("sparkles")).toBe("sparkles");
    expect(categoryIconName("nail")).toBe("hand");
    expect(categoryIconName(" Scissors ")).toBe("scissors");
    expect(categoryIconName(null)).toBe("grid");
    expect(categoryIconName("unknown")).toBe("grid");
  });

  it("labels the saved location without repeating separators", () => {
    expect(locationLabel("Luanda", "Talatona")).toBe("Talatona, Luanda");
    expect(locationLabel("Luanda", "")).toBe("Luanda");
    expect(locationLabel(null, "  ")).toBe("");
    expect(locationLabel(undefined, undefined)).toBe("");
  });

  it("only accepts a finite API distance", () => {
    expect(providerDistanceKm({ distanceFromUserKm: 2.5 })).toBe(2.5);
    expect(providerDistanceKm({ distanceFromUserKm: null })).toBeNull();
    expect(providerDistanceKm({ distanceFromUserKm: Number.NaN })).toBeNull();
    expect(providerDistanceKm({})).toBeNull();
  });

  it("shows distance when known and the public zone otherwise", () => {
    expect(nearbyMeta(provider({ distanceFromUserKm: 0.4 }))).toBe("Cabelo · 400 m");
    expect(nearbyMeta(provider({ distanceFromUserKm: 2 }))).toBe("Cabelo · 2 km");
    expect(nearbyMeta(provider())).toBe("Cabelo · Talatona, Luanda");
  });
});
