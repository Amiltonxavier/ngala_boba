import { describe, expect, it } from "vitest";
import {
  MAP_HEIGHT,
  MAP_TILE_SIZE,
  MAP_WIDTH,
  externalMapUrl,
  locationDescription,
  mapTiles,
  toCoordinates,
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
