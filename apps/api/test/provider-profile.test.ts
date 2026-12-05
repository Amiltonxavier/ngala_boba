import { describe, expect, it, vi } from "vitest";
import { ProvidersService } from "../src/modules/providers/providers.service";

function buildPrisma() {
  return {
    provider: {
      findUnique: vi.fn<() => Promise<unknown>>(),
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      count: vi.fn(async () => 0),
      update: vi.fn(async () => undefined),
    },
    providerPortfolio: {
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      count: vi.fn(async () => 0),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "portfolio-new",
        ...data,
      })),
      findFirst: vi.fn<() => Promise<unknown>>(async () => null),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "portfolio-1",
        ...data,
      })),
      deleteMany: vi.fn(async () => ({ count: 1 })),
    },
    providerLocation: {
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      count: vi.fn(async () => 0),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "location-new",
        ...data,
      })),
      findFirst: vi.fn<() => Promise<unknown>>(async () => null),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "location-1",
        ...data,
      })),
      deleteMany: vi.fn(async () => ({ count: 1 })),
    },
    auditLog: { create: vi.fn(async () => undefined) },
  };
}

function buildService() {
  const prisma = buildPrisma();
  const files = { assertOwnedUrl: vi.fn(async () => ({ id: "file-1" })) };
  const service = new ProvidersService(prisma as never, files as never);
  return { service, prisma, files };
}

const portfolioItem = {
  id: "portfolio-1",
  providerId: "provider-1",
  imageUrl: "http://localhost:3000/uploads/files/2026/11/work.png",
  caption: "Tranças longas",
  createdAt: new Date("2026-11-26T10:00:00.000Z"),
};

const location = {
  id: "location-1",
  providerId: "provider-1",
  label: "Talatona",
  latitude: -8.91,
  longitude: 13.18,
};

function providerRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "provider-1",
    userId: "user-owner",
    displayName: "Ana Tranças",
    bio: "Especialista em tranças.",
    city: "Luanda",
    neighborhood: "Talatona",
    latitude: -8.91,
    longitude: 13.18,
    serviceRadiusKm: 25,
    modalities: ["salon"],
    photoUrl: "http://localhost:3000/uploads/files/2026/11/ana.png",
    isVerified: true,
    user: { isVerified: true, phone: "+244923000111" },
    categories: [],
    services: [],
    reviews: [],
    portfolio: [portfolioItem],
    locations: [location],
    _count: { reviews: 0 },
    ...overrides,
  };
}

describe("ProvidersService public profile", () => {
  it("returns the real photo and portfolio in the provider list", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findMany.mockResolvedValue([providerRow()]);
    prisma.provider.count.mockResolvedValue(1);

    const page = await service.list({}, { limit: 20 });

    expect(page.items[0]).toMatchObject({
      photoUrl: "http://localhost:3000/uploads/files/2026/11/ana.png",
      portfolio: [portfolioItem],
      locations: [{ id: location.id, label: location.label }],
    });
    expect(page.items[0]).not.toHaveProperty("latitude");
    expect(page.items[0]).not.toHaveProperty("longitude");
    expect(page.items[0]?.locations[0]).not.toHaveProperty("latitude");
    expect(page.items[0]?.locations[0]).not.toHaveProperty("longitude");
  });

  it("returns the real photo and portfolio in the provider detail", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow());

    const detail = await service.getById("provider-1");
    expect(detail).toMatchObject({
      photoUrl: "http://localhost:3000/uploads/files/2026/11/ana.png",
      portfolio: [portfolioItem],
      locations: [{ id: location.id, label: location.label }],
    });
    expect(detail).not.toHaveProperty("latitude");
    expect(detail).not.toHaveProperty("longitude");
    expect(detail.locations[0]).not.toHaveProperty("latitude");
    expect(detail.locations[0]).not.toHaveProperty("longitude");
  });

  it("keeps an unapproved professional invisible in the public detail", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow({ isVerified: false }));

    await expect(service.getById("provider-1")).rejects.toMatchObject({ status: 404 });
  });

  it("exposes the contact phone only to an authenticated viewer", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow());

    const anonymous = await service.getById("provider-1");
    const authenticated = await service.getById("provider-1", false, "viewer-1");

    expect(anonymous).not.toHaveProperty("contactPhone");
    expect(authenticated).toMatchObject({ contactPhone: "+244923000111" });
  });

  it("never exposes the contact phone in the public list", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findMany.mockResolvedValue([providerRow()]);
    prisma.provider.count.mockResolvedValue(1);

    const page = await service.list({}, { limit: 20 });

    expect(page.items[0]).not.toHaveProperty("contactPhone");
  });

  it("audits a contact reveal with the provider id and channel but not the number", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow());

    await service.revealContact("viewer-1", "provider-1", "whatsapp");

    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "viewer-1",
        action: "provider.contact_revealed",
        entityType: "provider",
        entityId: "provider-1",
        metadata: { providerId: "provider-1", channel: "whatsapp" },
      },
    });
    expect(JSON.stringify(prisma.auditLog.create.mock.calls)).not.toContain("+244923000111");
  });
});

describe("ProvidersService profile photo", () => {
  it("validates the upload ownership and persists photoUrl", async () => {
    const { service, prisma, files } = buildService();
    prisma.provider.findUnique
      .mockResolvedValueOnce({ id: "provider-1", userId: "user-owner" })
      .mockResolvedValueOnce(providerRow());

    await service.update("user-owner", "provider", "provider-1", {
      photoUrl: "http://localhost:3000/uploads/files/2026/11/new.png",
    });

    expect(files.assertOwnedUrl).toHaveBeenCalledWith(
      "user-owner",
      "http://localhost:3000/uploads/files/2026/11/new.png",
    );
    expect(prisma.provider.update).toHaveBeenCalledWith({
      where: { id: "provider-1" },
      data: { photoUrl: "http://localhost:3000/uploads/files/2026/11/new.png" },
    });
  });

  it("rejects a photo uploaded by another user", async () => {
    const { service, prisma, files } = buildService();
    prisma.provider.findUnique.mockResolvedValue({ id: "provider-1", userId: "user-owner" });
    files.assertOwnedUrl.mockRejectedValue(
      Object.assign(new Error("not owned"), { code: "FILE_NOT_OWNED", status: 403 }),
    );

    await expect(
      service.update("user-owner", "provider", "provider-1", {
        photoUrl: "http://localhost:3000/uploads/files/2026/11/other.png",
      }),
    ).rejects.toMatchObject({ code: "FILE_NOT_OWNED" });
    expect(prisma.provider.update).not.toHaveBeenCalled();
  });
});

describe("ProvidersService portfolio", () => {
  it("adds an item owned by the provider", async () => {
    const { service, prisma, files } = buildService();
    prisma.provider.findUnique.mockResolvedValue({ id: "provider-1", userId: "user-owner" });

    const item = await service.addPortfolioItem("user-owner", "provider-1", {
      imageUrl: portfolioItem.imageUrl,
      caption: portfolioItem.caption,
    });

    expect(files.assertOwnedUrl).toHaveBeenCalledWith("user-owner", portfolioItem.imageUrl);
    expect(prisma.providerPortfolio.create).toHaveBeenCalledWith({
      data: {
        providerId: "provider-1",
        imageUrl: portfolioItem.imageUrl,
        caption: portfolioItem.caption,
      },
    });
    expect(item).toMatchObject({ id: "portfolio-new" });
  });

  it("rejects writes from a different user with 403", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue({ id: "provider-1", userId: "user-owner" });

    await expect(
      service.addPortfolioItem("user-other", "provider-1", {
        imageUrl: portfolioItem.imageUrl,
        caption: portfolioItem.caption,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    await expect(
      service.removePortfolioItem("user-other", "provider-1", portfolioItem.id),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(prisma.providerPortfolio.create).not.toHaveBeenCalled();
    expect(prisma.providerPortfolio.deleteMany).not.toHaveBeenCalled();
  });

  it("lists the portfolio with pagination metadata", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow());
    prisma.providerPortfolio.findMany.mockResolvedValue([portfolioItem]);
    prisma.providerPortfolio.count.mockResolvedValue(1);

    await expect(service.listPortfolio("provider-1", { limit: 20 })).resolves.toEqual({
      items: [portfolioItem],
      meta: { nextCursor: null, total: 1 },
    });
  });

  it("removes an item that belongs to the provider and 404s when missing", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue({ id: "provider-1", userId: "user-owner" });

    await expect(service.removePortfolioItem("user-owner", "provider-1", "portfolio-1")).resolves.toEqual({
      id: "portfolio-1",
      deleted: true,
    });

    prisma.providerPortfolio.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.removePortfolioItem("user-owner", "provider-1", "portfolio-1")).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("ProvidersService locations", () => {
  it("adds a location for the provider owner", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue({ id: "provider-1", userId: "user-owner" });

    await service.addLocation("user-owner", "provider-1", {
      label: "Talatona",
      latitude: -8.91,
      longitude: 13.18,
    });

    expect(prisma.providerLocation.create).toHaveBeenCalledWith({
      data: { providerId: "provider-1", label: "Talatona", latitude: -8.91, longitude: 13.18 },
    });
  });

  it("rejects a location write from a different user", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue({ id: "provider-1", userId: "user-owner" });

    await expect(
      service.addLocation("user-other", "provider-1", { label: "Maianga", latitude: -8.9, longitude: 13.2 }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(prisma.providerLocation.create).not.toHaveBeenCalled();
  });

  it("lists locations publicly only for an approved provider", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow({ isVerified: false }));

    await expect(service.listLocations("provider-1", { limit: 20 })).rejects.toMatchObject({ status: 404 });
    expect(prisma.providerLocation.findMany).not.toHaveBeenCalled();
  });

  it("removes a location and 404s when it does not belong to the provider", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue({ id: "provider-1", userId: "user-owner" });

    await expect(service.removeLocation("user-owner", "provider-1", "location-1")).resolves.toEqual({
      id: "location-1",
      deleted: true,
    });

    prisma.providerLocation.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.removeLocation("user-owner", "provider-1", "location-1")).rejects.toMatchObject({
      status: 404,
    });
  });
});
