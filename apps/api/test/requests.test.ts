import { describe, expect, it, vi } from "vitest";
import { RequestsService } from "../src/modules/requests/requests.service";
import {
  decodeDateIdCursor,
  encodeDateIdCursor,
} from "../src/common/pagination";
import { NotificationsService } from "../src/modules/notifications/notifications.service";

const customer = {
  id: "customer-1",
  email: "cliente@exemplo.ao",
  fullName: "Joana Silva",
  role: "customer",
  isVerified: true,
};

const providerActor = {
  id: "user-provider",
  email: "ana@exemplo.ao",
  fullName: "Ana Manuel",
  role: "provider",
  isVerified: true,
};

function providerRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "provider-1",
    userId: "user-provider",
    displayName: "Ana Manuel",
    city: "Luanda",
    neighborhood: "Talatona",
    latitude: -8.86,
    longitude: 13.16,
    serviceRadiusKm: 25,
    modalities: ["salon"],
    isVerified: true,
    user: { isVerified: true },
    locations: [{ label: "Talatona", latitude: -8.86, longitude: 13.16 }],
    reviews: [],
    ...overrides,
  };
}

function requestRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "request-1",
    customerId: "customer-1",
    categoryId: "category-1",
    title: "Tranças para evento",
    description: "Preciso de tranças box braids para um evento.",
    modality: "salon",
    desiredDate: new Date("2026-12-05T00:00:00.000Z"),
    city: "Luanda",
    neighborhood: "Talatona",
    status: "open",
    createdAt: new Date("2026-11-27T09:00:00.000Z"),
    category: { id: "category-1", name: "Cabeleireiro, penteados e tranças", slug: "cabeleireiro" },
    customer: { fullName: "Joana Silva" },
    proposals: [],
    ...overrides,
  };
}

function proposalRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "proposal-1",
    requestId: "request-1",
    providerId: "provider-1",
    bookingId: null,
    priceKz: 20000,
    travelKz: 0,
    message: "Faço no sábado de manhã.",
    validUntil: new Date("2026-12-01T10:00:00.000Z"),
    startTime: "10:00",
    durationMinutes: 60,
    status: "pending",
    createdAt: new Date("2026-11-27T10:00:00.000Z"),
    ...overrides,
  };
}

function buildPrisma() {
  const prisma = {
    serviceRequest: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => requestRow(data)),
      findUnique: vi.fn(async () => requestRow()),
      findMany: vi.fn(async () => []),
      count: vi.fn(async () => 0),
    },
    provider: {
      findUnique: vi.fn<() => Promise<unknown>>(async () => null),
      findMany: vi.fn<() => Promise<unknown[]>>(async () => [providerRow()]),
    },
    geoLocation: {
      findFirst: vi.fn<() => Promise<unknown>>(async () => ({ latitude: -8.9, longitude: 13.18 })),
    },
    schedule: {
      findMany: vi.fn<(args: { where: { providerId: string } }) => Promise<unknown[]>>(
        async () => [{ startTime: "09:00", endTime: "17:00" }],
      ),
    },
    scheduleException: {
      findUnique: vi.fn<(args: unknown) => Promise<unknown>>(async () => null),
    },
    timeBlock: { findMany: vi.fn(async () => []) },
    matchCandidate: {
      upsert: vi.fn(async ({ create }: { create: Record<string, unknown> }) => create),
      findUnique: vi.fn<() => Promise<unknown>>(async () => null),
      findMany: vi.fn(async () => []),
      count: vi.fn(async () => 0),
    },
    proposal: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => proposalRow(data)),
      findFirst: vi.fn<() => Promise<unknown>>(async () => null),
      findUnique: vi.fn<() => Promise<unknown>>(async () => proposalRow()),
      findMany: vi.fn<() => Promise<unknown[]>>(async () => [proposalRow()]),
      count: vi.fn(async () => 1),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => proposalRow(data)),
      updateMany: vi.fn(async () => ({ count: 1 })),
    },
    notification: { create: vi.fn(async () => ({ id: "notification-1" })) },
  };

  return {
    ...prisma,
    $transaction: vi.fn(async (arg: unknown) =>
      Array.isArray(arg) ? Promise.all(arg) : (arg as (tx: unknown) => Promise<unknown>)(prisma),
    ),
  };
}

function buildService() {
  const prisma = buildPrisma();
  const bookings = { createFromProposal: vi.fn(async () => ({ id: "booking-1", status: "confirmed" })) };
  const files = { assertRequestImage: vi.fn(async () => ({ id: "file-1" })) };
  return {
    service: new RequestsService(
      prisma as never,
      bookings as never,
      new NotificationsService(prisma as never),
      files as never,
    ),
    prisma,
    bookings,
    files,
  };
}

describe("RequestsService matching", () => {
  it("registers only professionals that cover the request zone and work on the desired date", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findMany.mockResolvedValue([
      providerRow(),
      providerRow({ id: "provider-2", neighborhood: "Cacuaco", locations: [] }),
      providerRow({ id: "provider-3" }),
    ]);
    prisma.scheduleException.findUnique.mockImplementation(async (args: unknown) => {
      const where = (args as { where: { providerId_date: { providerId: string } } }).where;
      return where.providerId_date.providerId === "provider-3" ? { isWorking: false } : null;
    });
    prisma.geoLocation.findFirst.mockResolvedValue(null);

    await service.create(customer, {
      categoryId: "category-1",
      title: "Tranças para evento",
      description: "Preciso de tranças box braids para um evento.",
      modality: "salon",
      serviceMode: "ESTABLISHMENT",
      desiredDate: "2026-12-05",
      city: "Luanda",
      neighborhood: "Talatona",
    });

    expect(prisma.provider.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isVerified: true,
          modalities: { has: "salon" },
          categories: { some: { categoryId: "category-1" } },
        }),
      }),
    );
    expect(prisma.matchCandidate.upsert).toHaveBeenCalledTimes(1);
    expect(prisma.matchCandidate.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ providerId: "provider-1", requestId: "request-1" }),
      }),
    );
    expect(prisma.notification.create).toHaveBeenCalledTimes(1);
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-provider",
        type: "request_published",
        data: { requestId: "request-1" },
        dedupeKey: "request_published:request-1:user-provider",
      }),
    });
  });

  it("accepts a professional outside the listed neighbourhood but inside the service radius", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findMany.mockResolvedValue([
      providerRow({ neighborhood: "Maianga", locations: [], latitude: -8.9, longitude: 13.18 }),
    ]);
    prisma.geoLocation.findFirst.mockResolvedValue({ latitude: -8.9, longitude: 13.18 });

    await service.create(customer, {
      categoryId: "category-1",
      title: "Tranças para evento",
      description: "Preciso de tranças box braids para um evento.",
      modality: "salon",
      serviceMode: "ESTABLISHMENT",
      desiredDate: "2026-12-05",
      city: "Luanda",
      neighborhood: "Talatona",
    });

    expect(prisma.matchCandidate.upsert).toHaveBeenCalledTimes(1);
  });
});

describe("RequestsService detail", () => {
  it("shows the zone centroid as the agreed location, never exact coordinates", async () => {
    const { service, prisma } = buildService();
    prisma.geoLocation.findFirst.mockResolvedValue({ latitude: -8.9, longitude: 13.18 });

    const detail = await service.get(customer, "request-1");

    expect(detail).toMatchObject({
      location: {
        city: "Luanda",
        neighborhood: "Talatona",
        latitude: -8.9,
        longitude: 13.18,
      },
    });
  });

  it("keeps the map available as text when the zone has no coordinates", async () => {
    const { service, prisma } = buildService();
    prisma.geoLocation.findFirst.mockResolvedValue(null);

    const detail = await service.get(customer, "request-1");

    expect(detail).toMatchObject({
      location: { city: "Luanda", neighborhood: "Talatona", latitude: null, longitude: null },
    });
  });
});

describe("RequestsService proposals", () => {
  it("refuses a proposal when the professional is not a match candidate", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow());

    await expect(
      service.createProposal(providerActor, "request-1", {
        priceKz: 20000,
        message: "Faço no sábado.",
        validUntil: new Date(Date.now() + 86_400_000).toISOString(),
        durationMinutes: 60,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(prisma.proposal.create).not.toHaveBeenCalled();
  });

  it("stores the proposal duration and notifies the customer", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow());
    prisma.matchCandidate.findUnique.mockResolvedValue({ requestId: "request-1", providerId: "provider-1" });

    const created = await service.createProposal(providerActor, "request-1", {
      priceKz: 20000,
      message: "Faço no sábado.",
      validUntil: new Date(Date.now() + 86_400_000).toISOString(),
      durationMinutes: 90,
    });

    expect(prisma.proposal.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ durationMinutes: 90, requestId: "request-1", providerId: "provider-1" }),
    });
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: "customer-1", type: "proposal_received" }),
      }),
    );
    expect(created).toMatchObject({ id: "proposal-1", priceKz: 20000 });
  });

  it("expires stale proposals and paginates the sent list", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow());
    prisma.proposal.findMany.mockResolvedValue([
      proposalRow({ id: "proposal-a", createdAt: new Date("2026-11-27T11:00:00.000Z") }),
      proposalRow({ id: "proposal-b", createdAt: new Date("2026-11-27T10:00:00.000Z") }),
    ]);
    prisma.proposal.count.mockResolvedValue(2);

    const page = await service.listProposals(providerActor, { limit: 1 });

    expect(prisma.proposal.updateMany).toHaveBeenCalledWith({
      where: { providerId: "provider-1", status: "pending", validUntil: { lt: expect.any(Date) } },
      data: { status: "expired" },
    });
    expect(page.items).toHaveLength(1);
    expect(page.meta.total).toBe(2);
    expect(decodeDateIdCursor(page.meta.nextCursor!)).toEqual({
      createdAt: new Date("2026-11-27T11:00:00.000Z"),
      id: "proposal-a",
    });
    expect(page.items[0]).toMatchObject({ priceKz: 20000 });
  });

  it("continues after the encoded createdAt+id boundary", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow());
    prisma.proposal.findMany.mockResolvedValue([]);
    prisma.proposal.count.mockResolvedValue(0);

    await service.listProposals(providerActor, {
      limit: 1,
      cursor: encodeDateIdCursor(new Date("2026-11-27T11:00:00.000Z"), "proposal-a"),
    });

    expect(prisma.proposal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 2,
        where: expect.objectContaining({
          AND: expect.arrayContaining([
            { providerId: "provider-1" },
            expect.objectContaining({ OR: expect.any(Array) }),
          ]),
        }),
      }),
    );
  });

  it("shows every proposal to the request owner and only its own to a professional", async () => {
    const { service, prisma } = buildService();
    prisma.serviceRequest.findUnique.mockResolvedValue(requestRow());

    await service.listRequestProposals(customer, "request-1", { limit: 20 });
    expect(prisma.proposal.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { requestId: "request-1" } }),
    );

    prisma.provider.findUnique.mockResolvedValue(providerRow());
    await service.listRequestProposals(providerActor, "request-1", { limit: 20 });
    expect(prisma.proposal.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { requestId: "request-1", providerId: "provider-1" } }),
    );
  });

  it("refuses another customer access to the proposals of a request", async () => {
    const { service, prisma } = buildService();
    prisma.serviceRequest.findUnique.mockResolvedValue(requestRow());

    await expect(
      service.listRequestProposals({ ...customer, id: "customer-2" }, "request-1", { limit: 20 }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });

  it("marks an expired proposal and refuses late acceptance", async () => {
    const { service, prisma, bookings } = buildService();
    prisma.proposal.findUnique.mockResolvedValue(
      proposalRow({ request: requestRow(), validUntil: new Date(Date.now() - 60_000) }),
    );

    await expect(service.acceptProposal(customer, "proposal-1")).rejects.toMatchObject({
      code: "PROPOSAL_EXPIRED",
      status: 409,
    });
    expect(prisma.proposal.update).toHaveBeenCalledWith({
      where: { id: "proposal-1" },
      data: { status: "expired" },
    });
    expect(bookings.createFromProposal).not.toHaveBeenCalled();
  });

  it("refuses acceptance of an already closed proposal", async () => {
    const { service, prisma, bookings } = buildService();
    prisma.proposal.findUnique.mockResolvedValue(
      proposalRow({
        status: "closed",
        validUntil: new Date(Date.now() + 86_400_000),
        request: requestRow(),
      }),
    );

    await expect(service.acceptProposal(customer, "proposal-1")).rejects.toMatchObject({
      code: "PROPOSAL_CLOSED",
      status: 409,
    });
    expect(bookings.createFromProposal).not.toHaveBeenCalled();
  });

  it("passes the agreed price, duration and request to the booking creation", async () => {
    const { service, prisma, bookings } = buildService();
    prisma.proposal.findUnique.mockResolvedValue(
      proposalRow({
        validUntil: new Date(Date.now() + 86_400_000),
        durationMinutes: 75,
        request: requestRow(),
      }),
    );

    const result = await service.acceptProposal(customer, "proposal-1");

    expect(bookings.createFromProposal).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "proposal-1",
        providerId: "provider-1",
        priceKz: 20000,
        durationMinutes: 75,
        request: expect.objectContaining({ customerId: "customer-1" }),
      }),
      "customer-1",
    );
    expect(result).toMatchObject({ id: "booking-1", status: "confirmed" });
  });

  it("persists a rejection so the professional can consult it", async () => {
    const { service, prisma } = buildService();
    prisma.proposal.findUnique.mockResolvedValue(
      proposalRow({
        validUntil: new Date(Date.now() + 86_400_000),
        request: requestRow(),
        provider: { userId: "user-provider" },
      }),
    );

    const rejected = await service.rejectProposal(customer, "proposal-1");

    expect(prisma.proposal.update).toHaveBeenCalledWith({
      where: { id: "proposal-1" },
      data: { status: "rejected" },
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: "proposal_rejected",
        userId: "user-provider",
        dedupeKey: "proposal_rejected:proposal-1:user-provider",
      }),
    });
    expect(rejected).toMatchObject({ id: "proposal-1", status: "rejected" });
  });
});

describe("RequestsService listMine", () => {
  it("filters the customer list by request status", async () => {
    const { service, prisma } = buildService();

    await service.listMine(customer as never, { limit: 20, status: "closed" });

    expect(prisma.serviceRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { customerId: "customer-1", status: "closed" } }),
    );
    expect(prisma.serviceRequest.count).toHaveBeenCalledWith({
      where: { customerId: "customer-1", status: "closed" },
    });
  });

  it("lists every customer request when no status is given", async () => {
    const { service, prisma } = buildService();

    await service.listMine(customer as never, { limit: 20 });

    expect(prisma.serviceRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { customerId: "customer-1" } }),
    );
  });
});
