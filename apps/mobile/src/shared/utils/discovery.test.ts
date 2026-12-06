import { describe, expect, it } from "vitest";
import type { GeographyLocation } from "../../services/types";
import {
  activeFilterCount,
  areaCoordinates,
  filtersForLocation,
  emptyDiscoveryFilters,
  hasRadius,
  providerFiltersFor,
  providerZonePoints,
  sortProvidersByDistance,
} from "./discovery";

const places: GeographyLocation[] = [
  { id: "1", name: "Luanda", type: "province", parentId: null, latitude: "-8.839", longitude: "13.236" },
  { id: "2", name: "Talatona", type: "municipality", parentId: "1", latitude: -8.86, longitude: 13.16 },
  { id: "3", name: "Belas", type: "municipality", parentId: "1", latitude: null, longitude: null },
];

describe("providerFiltersFor", () => {
  it("omits empty filters", () => {
    expect(providerFiltersFor(emptyDiscoveryFilters)).toEqual({});
  });

  it("keeps text, category and area filters", () => {
    expect(
      providerFiltersFor({ ...emptyDiscoveryFilters, q: " tranças ", categoryId: "cat-1", city: "Luanda", neighborhood: "Talatona" }),
    ).toEqual({ q: "tranças", categoryId: "cat-1", city: "Luanda", neighborhood: "Talatona" });
  });

  it("only sends the radius with coordinates", () => {
    expect(providerFiltersFor({ ...emptyDiscoveryFilters, radiusKm: 10 })).toEqual({});
    expect(
      providerFiltersFor({ ...emptyDiscoveryFilters, radiusKm: 10, latitude: -8.86, longitude: 13.16 }),
    ).toEqual({ radiusKm: 10, latitude: -8.86, longitude: 13.16 });
  });
});

describe("hasRadius", () => {
  it("requires a radius and finite coordinates", () => {
    expect(hasRadius({ ...emptyDiscoveryFilters, radiusKm: 10 })).toBe(false);
    expect(hasRadius({ ...emptyDiscoveryFilters, radiusKm: 10, latitude: Number.NaN, longitude: 13.16 })).toBe(false);
    expect(hasRadius({ ...emptyDiscoveryFilters, radiusKm: 10, latitude: -8.86, longitude: 13.16 })).toBe(true);
  });
});

describe("activeFilterCount", () => {
  it("counts category, area and radius but not the search text", () => {
    expect(activeFilterCount(emptyDiscoveryFilters)).toBe(0);
    expect(
      activeFilterCount({ ...emptyDiscoveryFilters, q: "unhas", categoryId: "c", city: "Luanda", neighborhood: "Talatona", radiusKm: 25 }),
    ).toBe(4);
  });
});

describe("filtersForLocation", () => {
  it("moves the active filters to the new area and clears stale radius coordinates", () => {
    expect(
      filtersForLocation(
        { ...emptyDiscoveryFilters, q: "tranças", categoryId: "c", radiusKm: 25, latitude: -8.8, longitude: 13.2 },
        "Luanda",
        "Talatona",
      ),
    ).toMatchObject({
      q: "tranças",
      categoryId: "c",
      city: "Luanda",
      neighborhood: "Talatona",
      radiusKm: null,
      latitude: null,
      longitude: null,
    });
  });
});

describe("areaCoordinates", () => {
  it("prefers the neighbourhood and coerces decimal strings", () => {
    expect(areaCoordinates(places, "Luanda", "Talatona")).toEqual({ latitude: -8.86, longitude: 13.16 });
  });

  it("falls back to the city", () => {
    expect(areaCoordinates(places, "Luanda", "Zona desconhecida")).toEqual({ latitude: -8.839, longitude: 13.236 });
  });

  it("returns null when no place with coordinates matches", () => {
    expect(areaCoordinates(places, "Belas", "Belas")).toBeNull();
    expect(areaCoordinates(undefined, "Luanda", "Talatona")).toBeNull();
    expect(areaCoordinates(places, "", "")).toBeNull();
  });
});

describe("providerZonePoints", () => {
  const providers = [
    { id: "p1", city: "Luanda", neighborhood: "Talatona" },
    { id: "p2", city: "Luanda", neighborhood: "talatona" },
    { id: "p3", city: "Luanda", neighborhood: "Belas" },
  ];

  it("groups providers by zone with known coordinates and counts them", () => {
    expect(providerZonePoints(providers, places)).toEqual([
      expect.objectContaining({ label: "Talatona, Luanda", count: 2, providerIds: ["p1", "p2"] }),
      expect.objectContaining({ label: "Belas, Luanda", count: 1, latitude: -8.839, longitude: 13.236 }),
    ]);
  });

  it("drops providers whose zone has no known coordinates", () => {
    expect(providerZonePoints(providers, [])).toEqual([]);
  });
});

describe("sortProvidersByDistance", () => {
  it("orders nearest first and keeps unknown distances last", () => {
    const sorted = sortProvidersByDistance([
      { id: "unknown", distanceFromUserKm: null },
      { id: "far", distanceFromUserKm: 8.4 },
      { id: "near", distanceFromUserKm: 1.2 },
    ]);
    expect(sorted.map((provider) => provider.id)).toEqual(["near", "far", "unknown"]);
  });
});
