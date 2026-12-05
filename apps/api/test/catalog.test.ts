import { describe, expect, it, vi } from "vitest";
import { CatalogService } from "../src/modules/catalog/catalog.service";
import { ProvidersService } from "../src/modules/providers/providers.service";
import { ReviewsService } from "../src/modules/reviews/reviews.service";
import { NotificationsService } from "../src/modules/notifications/notifications.service";

function providerRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "provider-1",
    displayName: "Ana Manuel",
    bio: "Tranças em Luanda.",
    city: "Luanda",
    neighborhood: "Talatona",
    latitude: -8.91,
    longitude: 13.18,
    photoUrl: "http://localhost:3000/uploads/files/2026/11/ana.png",
    isVerified: true,
    categories: [],
    portfolio: [{ id: "portfolio-1", imageUrl: "http://localhost:3000/uploads/files/2026/11/work.png", caption: "Tranças" }],
    locations: [{ id: "location-1", label: "Talatona" }],
    services: [
      {
        id: "service-1",
        name: "Tranças box braids",
        priceKz: 18000,
        travelFeeKz: 0,
        modalities: ["salon"],
        addons: [{ id: "addon-1", priceKz: 2000 }],
      },
    ],
    reviews: [{ rating: 5 }, { rating: 4 }],
    _count: { reviews: 2 },
    ...overrides,
  };
}

function buildProviders() {
  const prisma = {
    provider: {
      findUnique: vi.fn<() => Promise<unknown>>(),
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      count: vi.fn(async () => 0),
    },
    $queryRaw: vi.fn<() => Promise<unknown>>(async () => []),
  };
  return {
    service: new ProvidersService(prisma as never, { assertOwnedUrl: vi.fn() } as never),
    prisma,
  };
}

describe("ProvidersService public search", () => {
  it("filters by city, neighbourhood, category and text with pagination", async () => {
    const { service, prisma } = buildProviders();
    prisma.provider.findMany.mockResolvedValue([providerRow()]);
    prisma.provider.count.mockResolvedValue(1);

    const page = await service.list(
      { q: "tranças", categoryId: "category-1", city: "Luanda", neighborhood: "Talatona" },
      { limit: 20 },
    );

    expect(prisma.provider.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isVerified: true,
          user: { isVerified: true },
          city: { equals: "Luanda", mode: "insensitive" },
          neighborhood: { equals: "Talatona", mode: "insensitive" },
          categories: { some: { categoryId: "category-1" } },
        }),
      }),
    );
    expect(page.items[0]).toMatchObject({
      photoUrl: "http://localhost:3000/uploads/files/2026/11/ana.png",
      portfolio: [expect.objectContaining({ id: "portfolio-1" })],
      minPriceKz: 18000,
      rating: 4.5,
      reviewCount: 2,
    });
    expect(page.meta).toEqual({ nextCursor: null, total: 1 });
  });

  it("filters by radius in SQL, paginates with keyset and reorders the fetched rows", async () => {
    const { service, prisma } = buildProviders();
    prisma.$queryRaw
      .mockResolvedValueOnce([
        { id: "provider-near", distance: 0.1 },
        { id: "provider-mid", distance: 30 },
      ])
      .mockResolvedValueOnce([{ count: 2 }])
      .mockResolvedValueOnce([{ distance: 0.1 }])
      .mockResolvedValueOnce([{ id: "provider-mid", distance: 30 }])
      .mockResolvedValueOnce([{ count: 2 }]);
    prisma.provider.findMany.mockResolvedValue([
      providerRow({ id: "provider-mid", displayName: "Médio", latitude: 0, longitude: 0.5 }),
      providerRow({ id: "provider-near", displayName: "Perto", latitude: 0, longitude: 0.01 }),
    ]);

    const first = await service.list({ latitude: 0, longitude: 0, radiusKm: 60 }, { limit: 1 });

    expect(first.items.map((provider) => provider.id)).toEqual(["provider-near"]);
    expect(first.meta).toMatchObject({ total: 2, nextCursor: "provider-near" });
    expect(first.items[0]).not.toHaveProperty("latitude");

    const second = await service.list(
      { latitude: 0, longitude: 0, radiusKm: 60 },
      { limit: 1, cursor: first.meta.nextCursor! },
    );
    expect(second.items.map((provider) => provider.id)).toEqual(["provider-mid"]);
    expect(second.meta).toMatchObject({ total: 2, nextCursor: null });
  });

  it("rejects an unknown radius cursor", async () => {
    const { service, prisma } = buildProviders();
    prisma.$queryRaw.mockResolvedValueOnce([]);

    await expect(
      service.list({ latitude: 0, longitude: 0, radiusKm: 10 }, { limit: 1, cursor: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", status: 400 });
  });
});

function serviceRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "service-1",
    name: "Tranças box braids",
    description: "Tranças com finalização.",
    priceKz: 18000,
    travelFeeKz: 0,
    modalities: ["salon"],
    createdAt: new Date("2026-11-26T10:00:00.000Z"),
    category: { id: "category-1", name: "Cabeleireiro", slug: "cabeleireiro" },
    addons: [{ id: "addon-1", priceKz: 2000 }],
    provider: {
      id: "provider-1",
      displayName: "Ana Manuel",
      isVerified: true,
      slug: "ana-manuel",
      photoUrl: "http://localhost:3000/uploads/files/2026/11/ana.png",
      city: "Luanda",
      neighborhood: "Talatona",
      latitude: 0,
      longitude: 0.01,
      portfolio: [{ id: "portfolio-1", imageUrl: "http://localhost:3000/uploads/files/2026/11/work.png", caption: "Tranças" }],
    },
    ...overrides,
  };
}

function buildCatalog() {
  const prisma = {
    service: {
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      count: vi.fn(async () => 0),
    },
    $queryRaw: vi.fn<() => Promise<unknown>>(async () => []),
  };
  return { service: new CatalogService(prisma as never), prisma };
}

describe("CatalogService public services", () => {
  it("filters by the provider city/neighbourhood and exposes photo and portfolio", async () => {
    const { service, prisma } = buildCatalog();
    prisma.service.findMany.mockResolvedValue([serviceRow()]);
    prisma.service.count.mockResolvedValue(1);

    const page = await service.listServices({ city: "Luanda", neighborhood: "Talatona" }, { limit: 20 });

    expect(prisma.service.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          provider: expect.objectContaining({
            isVerified: true,
            city: { equals: "Luanda", mode: "insensitive" },
            neighborhood: { equals: "Talatona", mode: "insensitive" },
          }),
        }),
      }),
    );
    expect(page.items[0]).toMatchObject({
      priceKz: 18000,
      provider: {
        photoUrl: "http://localhost:3000/uploads/files/2026/11/ana.png",
        portfolio: [expect.objectContaining({ id: "portfolio-1" })],
      },
    });
    expect(page.items[0]?.provider).not.toHaveProperty("latitude");
    expect(page.meta).toEqual({ nextCursor: null, total: 1 });
  });

  it("applies the radius filter in SQL and reorders the fetched services", async () => {
    const { service, prisma } = buildCatalog();
    prisma.$queryRaw
      .mockResolvedValueOnce([{ id: "service-1", distance: 0.1 }])
      .mockResolvedValueOnce([{ count: 1 }]);
    prisma.service.findMany.mockResolvedValue([serviceRow()]);

    const page = await service.listServices({ latitude: 0, longitude: 0, radiusKm: 10 }, { limit: 20 });

    expect(page.items.map((item) => item.id)).toEqual(["service-1"]);
    expect(page.meta).toEqual({ nextCursor: null, total: 1 });
  });
});

describe("ReviewsService public list", () => {
  it("paginates reviews and includes the customer name", async () => {
    const prisma = {
      review: {
        findMany: vi.fn(async () => [
          {
            id: "review-1",
            rating: 5,
            comment: "Excelente.",
            createdAt: new Date("2026-11-26T10:00:00.000Z"),
            customer: { fullName: "Cliente Exemplo" },
          },
        ]),
        count: vi.fn(async () => 1),
      },
    };
    const service = new ReviewsService(prisma as never, new NotificationsService(prisma as never));

    const page = await service.listForProvider("provider-1", { limit: 20 });

    expect(prisma.review.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { providerId: "provider-1" },
        include: { customer: { select: { fullName: true } } },
      }),
    );
    expect(page.items[0]).toMatchObject({ customer: { fullName: "Cliente Exemplo" } });
    expect(page.meta).toEqual({ nextCursor: null, total: 1 });
  });
});

describe("CatalogService service mode", () => {
  function buildServiceModeCatalog() {
    const prisma = {
      provider: { findUnique: vi.fn(async () => ({ id: "provider-1" })) },
      service: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
          id: "service-1",
          travelFeeKz: 0,
          ...data,
          addons: [],
        })),
        findUnique: vi.fn(async () => ({ id: "service-1", providerId: "provider-1" })),
        update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
          id: "service-1",
          travelFeeKz: 0,
          ...data,
          addons: [],
        })),
      },
    };
    return { service: new CatalogService(prisma as never), prisma };
  }

  const base = {
    categoryId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    name: "Tranças box braids",
    description: "Tranças feitas no estabelecimento.",
    priceKz: 15000,
    durationMinutes: 120,
    modalities: ["salon" as const],
    photos: [],
    addons: [],
    isActive: true,
  };

  it("persists the mode when creating a service", async () => {
    const { service, prisma } = buildServiceModeCatalog();
    const created = await service.createService("user-1", { ...base, serviceMode: "DOMICILE" });

    expect(prisma.service.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ serviceMode: "DOMICILE" }) }),
    );
    expect(created).toMatchObject({ serviceMode: "DOMICILE" });
  });

  it("updates the mode of an existing service", async () => {
    const { service, prisma } = buildServiceModeCatalog();
    await service.updateService("user-1", "service-1", { serviceMode: "BOTH" });

    expect(prisma.service.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ serviceMode: "BOTH" }) }),
    );
  });
});
