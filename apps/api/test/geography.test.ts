import { describe, expect, it, vi } from "vitest";
import { GeographyService } from "../src/modules/geography/geography.service";

function build(places: Array<Record<string, unknown>>) {
  const prisma = {
    geoLocation: {
      findMany: vi.fn(async () => places),
    },
  };
  return new GeographyService(prisma as never);
}

describe("GeographyService.reverse", () => {
  it("returns the closest municipality as neighbourhood and the province as city", async () => {
    const service = build([
      { id: "province", name: "Luanda", type: "province", latitude: -8.839, longitude: 13.236, parent: null },
      { id: "talatona", name: "Talatona", type: "municipality", latitude: -8.86, longitude: 13.16, parent: null },
      { id: "viana", name: "Viana", type: "municipality", latitude: -8.91, longitude: 13.31, parent: null },
    ]);

    await expect(service.reverse(-8.861, 13.159)).resolves.toEqual({
      city: "Luanda",
      neighborhood: "Talatona",
      distanceKm: expect.any(Number),
    });
  });

  it("prefers a neighbourhood parent name for the city", async () => {
    const service = build([
      { id: "belas", name: "Belas", type: "municipality", latitude: -8.89, longitude: 13.12, parent: null },
      { id: "kilamba", name: "Kilamba", type: "neighborhood", latitude: -8.99, longitude: 13.27, parent: { name: "Belas" } },
    ]);

    await expect(service.reverse(-8.99, 13.27)).resolves.toMatchObject({
      city: "Belas",
      neighborhood: "Kilamba",
    });
  });

  it("returns a not-found error when geography has no coordinates", async () => {
    const service = build([]);
    await expect(service.reverse(-8.8, 13.2)).rejects.toMatchObject({
      code: "GEOGRAPHY_UNAVAILABLE",
      status: 404,
    });
  });
});
