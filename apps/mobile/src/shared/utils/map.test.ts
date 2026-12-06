import { describe, expect, it } from "vitest";
import {
  MAP_HEIGHT,
  MAP_TILE_SIZE,
  MAP_WIDTH,
  bearingDegrees,
  distanceKmBetween,
  externalMapUrl,
  formatDistanceKm,
  locationDescription,
  clampMapZoom,
  isWithinRadiusKm,
  mapCenter,
  mapTiles,
  sortByDistanceKm,
  toCoordinates,
  viewportOffset,
} from "./map";

const talatona = { latitude: -8.86, longitude: 13.16 };

describe("toCoordinates", () => {
  it("accepts numbers and Prisma Decimal strings", () => {
    expect(toCoordinates(-8.86, "13.16")).toEqual({ latitude: -8.86, longitude: 13.16 });
  });

  it("rejects missing, non-numeric and out-of-range values", () => {
    expect(toCoordinates(null, 13.16)).toBeNull();
    expect(toCoordinates(undefined, undefined)).toBeNull();
    expect(toCoordinates(Number.NaN, 13.16)).toBeNull();
    expect(toCoordinates("not-a-number", 13.16)).toBeNull();
    expect(toCoordinates(91, 13.16)).toBeNull();
    expect(toCoordinates(-8.86, 181)).toBeNull();
  });
});

describe("mapTiles", () => {
  it("centres the agreed point in the fixed viewport", () => {
    const tiles = mapTiles(talatona);

    expect(tiles.length).toBeGreaterThan(1);
    expect(
      tiles.every((tile) =>
        tile.url.startsWith("https://a.basemaps.cartocdn.com/rastertiles/voyager/15/"),
      ),
    ).toBe(true);
    const centre = { left: MAP_WIDTH / 2, top: MAP_HEIGHT / 2 };
    const covering = tiles.find(
      (tile) =>
        tile.left <= centre.left &&
        centre.left < tile.left + MAP_TILE_SIZE &&
        tile.top <= centre.top &&
        centre.top < tile.top + MAP_TILE_SIZE,
    );
    expect(covering).toBeDefined();
  });

  it("covers the whole viewport with unique tiles", () => {
    const tiles = mapTiles(talatona);
    const keys = new Set(tiles.map((tile) => tile.key));

    expect(keys.size).toBe(tiles.length);
    for (let x = 8; x < MAP_WIDTH; x += 40) {
      for (let y = 8; y < MAP_HEIGHT; y += 40) {
        expect(
          tiles.some(
            (tile) =>
              tile.left <= x &&
              x < tile.left + MAP_TILE_SIZE &&
              tile.top <= y &&
              y < tile.top + MAP_TILE_SIZE,
          ),
        ).toBe(true);
      }
    }
  });
});

describe("externalMapUrl", () => {
  it("opens the same point on the public map", () => {
    expect(externalMapUrl(talatona)).toBe(
      "https://www.openstreetmap.org/?mlat=-8.86000&mlon=13.16000#map=16/-8.86000/13.16000",
    );
  });
});

describe("locationDescription", () => {
  it("joins establishment and zone", () => {
    expect(
      locationDescription({ label: "Ana Manuel", neighborhood: "Talatona", city: "Luanda" }),
    ).toBe("Ana Manuel · Talatona, Luanda");
  });

  it("falls back to the zone or label", () => {
    expect(locationDescription({ label: null, neighborhood: "Talatona", city: "Luanda" })).toBe(
      "Talatona, Luanda",
    );
    expect(locationDescription({ label: "Ana Manuel", neighborhood: "", city: "" })).toBe(
      "Ana Manuel",
    );
    expect(locationDescription(null)).toBe("");
  });
});

describe("live map geometry", () => {
  const service = { latitude: -8.9154, longitude: 13.1839 };

  it("returns zero offset for the centre and moves the service marker when the centre changes", () => {
    const centred = viewportOffset(service, service);
    expect(centred.left).toBeCloseTo(MAP_WIDTH / 2, 5);
    expect(centred.top).toBeCloseTo(MAP_HEIGHT / 2, 5);

    const moved = viewportOffset({ latitude: -8.91, longitude: 13.18 }, service);
    expect(moved.left).toBeGreaterThan(MAP_WIDTH / 2);
    expect(moved.top).toBeGreaterThan(MAP_HEIGHT / 2);
  });

  it("computes distance and bearing between the current position and the service", () => {
    const near = { latitude: -8.9154, longitude: 13.184 };
    expect(distanceKmBetween(near, service)).toBeLessThan(0.1);
    expect(distanceKmBetween(near, service)).toBeGreaterThan(0);
    expect(bearingDegrees({ latitude: -8.92, longitude: 13.1839 }, service)).toBeCloseTo(0, 0);
  });

  it("recentres on the live position while following and falls back to the service", () => {
    const current = { latitude: -8.92, longitude: 13.19 };
    expect(mapCenter({ following: true, current, service })).toEqual(current);
    expect(mapCenter({ following: false, current, service })).toEqual(service);
    expect(mapCenter({ following: true, current: null, service })).toEqual(service);
    expect(mapCenter({ following: true, current: null, service: null })).toBeNull();
  });

  it("formats the distance for the map legend", () => {
    expect(formatDistanceKm(0.42)).toBe("420 m");
    expect(formatDistanceKm(2.5)).toBe("2,5 km");
    expect(formatDistanceKm(null)).toBe("");
  });
});

describe("map exploration helpers", () => {
  const talatona = { latitude: -8.86, longitude: 13.16 };
  const kilamba = { latitude: -8.999, longitude: 13.268 };

  it("clamps zoom to the supported range", () => {
    expect(clampMapZoom(9)).toBe(11);
    expect(clampMapZoom(15)).toBe(15);
    expect(clampMapZoom(22)).toBe(18);
    expect(clampMapZoom(Number.NaN)).toBe(15);
  });

  it("keeps only points inside the selected radius and treats null as everyone", () => {
    expect(isWithinRadiusKm(talatona, talatona, 1)).toBe(true);
    expect(isWithinRadiusKm(talatona, kilamba, 5)).toBe(false);
    expect(isWithinRadiusKm(talatona, kilamba, 50)).toBe(true);
    expect(isWithinRadiusKm(talatona, kilamba, null)).toBe(true);
  });

  it("sorts map results by distance", () => {
    const points = [
      { id: "far", ...kilamba },
      { id: "near", ...talatona },
    ];
    expect(sortByDistanceKm(talatona, points).map((point) => point.id)).toEqual(["near", "far"]);
  });
});
