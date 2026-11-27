import { describe, expect, it, vi } from "vitest";
import { AdminService } from "../src/modules/admin/admin.service";
import { SupportService } from "../src/modules/support/support.service";
import { NotificationsService } from "../src/modules/notifications/notifications.service";

const admin = {
  id: "admin-1",
  email: "admin@ngalaboba.ao",
  fullName: "Admin",
  role: "admin",
  isVerified: true,
};

const customer = {
  id: "customer-1",
  email: "cliente@exemplo.ao",
  fullName: "Joana Silva",
  role: "customer",
  isVerified: true,
};

function requestRow() {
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
    category: { id: "category-1", name: "Cabeleireiro", slug: "cabeleireiro" },
    customer: { fullName: "Joana Silva", email: "cliente@exemplo.ao" },
    _count: { proposals: 2 },
  };
}

function buildAdmin() {
  const prisma = {
    serviceRequest: {
      findMany: vi.fn<(args: { where?: unknown }) => Promise<unknown>>(async () => [requestRow()]),
      count: vi.fn(async () => 1),
    },
    category: {
      findUnique: vi.fn<() => Promise<unknown>>(async () => ({ id: "category-1", isActive: true })),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "category-1",
        name: "Cabeleireiro",
        slug: "cabeleireiro",
        parentId: null,
        icon: null,
        isActive: true,
        ...data,
      })),
      updateMany: vi.fn(async () => ({ count: 2 })),
    },
    service: {
      findUnique: vi.fn<() => Promise<unknown>>(async () => ({
        id: "service-1",
        name: "Tranças box braids",
        isActive: true,
      })),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "service-1",
        name: "Tranças box braids",
        priceKz: 18000,
        durationMinutes: 120,
        ...data,
      })),
    },
    auditLog: { create: vi.fn(async () => ({ id: "audit-1" })) },
    notification: { create: vi.fn(async () => ({ id: "notification-1" })) },
    booking: {
      groupBy: vi.fn(async () => [
        { status: "confirmed", _count: { _all: 2 } },
        { status: "completed", _count: { _all: 1 } },
      ]),
      count: vi.fn<(args?: { where?: { status?: string } }) => Promise<number>>(
        async (args) => (args?.where?.status === "completed" ? 1 : 3),
      ),
      aggregate: vi.fn(async () => ({ _sum: { totalKz: 36000 } })),
    },
    payment: { aggregate: vi.fn(async () => ({ _sum: { amountKz: 18000 } })) },
    provider: { count: vi.fn(async () => 3) },
    providerVerification: { count: vi.fn(async () => 1) },
    proposal: { count: vi.fn(async () => 4) },
  };

  return {
    ...prisma,
    $transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback(prisma)),
  };
}

describe("AdminService T13 operations", () => {
  it("lists requests with pagination, ISO date and proposal count", async () => {
    const prisma = buildAdmin();
    const service = new AdminService(prisma as never, new NotificationsService(prisma as never));

    const page = await service.requests({ status: "open" }, { limit: 20 });

    expect(prisma.serviceRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: "open" },
        include: expect.objectContaining({
          category: { select: { id: true, name: true, slug: true } },
          _count: { select: { proposals: true } },
        }),
      }),
    );
    expect(page.items[0]).toMatchObject({
      id: "request-1",
      desiredDate: "2026-12-05",
      proposalCount: 2,
    });
    expect(page.items[0]).not.toHaveProperty("_count");
    expect(page.meta).toEqual({ nextCursor: null, total: 1 });
  });

  it("updates a category, cascades deactivation to its children and writes an audit entry", async () => {
    const prisma = buildAdmin();
    const service = new AdminService(prisma as never, new NotificationsService(prisma as never));

    const updated = await service.updateCategory(admin, "category-1", {
      isActive: false,
      name: "Cabeleireiro e tranças",
    });

    expect(prisma.category.update).toHaveBeenCalledWith({
      where: { id: "category-1" },
      data: { isActive: false, name: "Cabeleireiro e tranças" },
    });
    expect(prisma.category.updateMany).toHaveBeenCalledWith({
      where: { parentId: "category-1" },
      data: { isActive: false },
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "admin-1",
        action: "category.updated",
        entityType: "category",
        entityId: "category-1",
        metadata: expect.objectContaining({ affectedChildren: 2 }),
      }),
    });
    expect(updated).toMatchObject({ id: "category-1", isActive: false });
  });

  it("moderates a service and audits the new state", async () => {
    const prisma = buildAdmin();
    const service = new AdminService(prisma as never, new NotificationsService(prisma as never));

    const updated = await service.moderateService(admin, "service-1", false);

    expect(prisma.service.update).toHaveBeenCalledWith({
      where: { id: "service-1" },
      data: { isActive: false },
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "service.moderated",
        entityType: "service",
        metadata: { name: "Tranças box braids", from: true, to: false },
      }),
    });
    expect(updated).toMatchObject({ id: "service-1", isActive: false, priceKz: 18000 });
  });

  it("returns an operations report with numeric agreed and paid values", async () => {
    const prisma = buildAdmin();
    const service = new AdminService(prisma as never, new NotificationsService(prisma as never));

    const report = await service.operationsReport();

    expect(prisma.booking.aggregate).toHaveBeenCalledWith({
      _sum: { totalKz: true },
      where: { status: { notIn: ["cancelled", "expired"] } },
    });
    expect(prisma.payment.aggregate).toHaveBeenCalledWith({
      _sum: { amountKz: true },
      where: { status: "paid" },
    });
    expect(report).toEqual({
      bookingsByStatus: [
        { status: "completed", count: 1 },
        { status: "confirmed", count: 2 },
      ],
      completedBookings: 1,
      agreedValueKz: 36000,
      paidValueKz: 18000,
      providers: { approved: 3, pendingVerification: 1 },
      requests: { total: 1, open: 1 },
      proposals: { total: 4, accepted: 4 },
    });
  });

  it("returns 404 for an unknown category or service", async () => {
    const prisma = buildAdmin();
    prisma.category.findUnique.mockResolvedValue(null);
    prisma.service.findUnique.mockResolvedValue(null);
    const service = new AdminService(prisma as never, new NotificationsService(prisma as never));

    await expect(service.updateCategory(admin, "category-1", { isActive: false })).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
    await expect(service.moderateService(admin, "service-1", false)).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });
});

describe("SupportService tickets", () => {
  function buildSupport() {
    const prisma = {
      supportTicket: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
          id: "ticket-1",
          createdAt: new Date("2026-11-27T10:00:00.000Z"),
          ...data,
        })),
        findMany: vi.fn<(args: { where?: unknown }) => Promise<unknown>>(async () => [
          {
            id: "ticket-1",
            subject: "Reserva não confirmada",
            description: "A reserva continua pendente.",
            status: "open",
            user: { fullName: "Joana Silva", email: "cliente@exemplo.ao" },
          },
        ]),
        count: vi.fn(async () => 1),
        findUnique: vi.fn<() => Promise<unknown>>(async () => ({ id: "ticket-1", status: "open" })),
        update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
          id: "ticket-1",
          subject: "Reserva não confirmada",
          status: "open",
          ...data,
        })),
      },
      auditLog: { create: vi.fn(async () => ({ id: "audit-1" })) },
    };
    return {
      ...prisma,
      $transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback(prisma)),
    };
  }

  it("creates an authenticated ticket in the open state", async () => {
    const prisma = buildSupport();
    const service = new SupportService(prisma as never);

    const ticket = await service.create(customer, {
      subject: "Reserva não confirmada",
      description: "A reserva continua pendente há dois dias.",
    });

    expect(prisma.supportTicket.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "customer-1",
        status: "open",
        subject: "Reserva não confirmada",
      }),
      select: { id: true, subject: true, description: true, status: true, createdAt: true },
    });
    expect(ticket).toMatchObject({ id: "ticket-1", status: "open", userId: "customer-1" });
  });

  it("lists tickets filtered by status with pagination", async () => {
    const prisma = buildSupport();
    const service = new SupportService(prisma as never);

    const page = await service.list("open", { limit: 20 });

    expect(prisma.supportTicket.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: "open" } }),
    );
    expect(page.items).toHaveLength(1);
    expect(page.meta).toEqual({ nextCursor: null, total: 1 });
  });

  it("resolves a ticket with a note, timestamp and audit entry", async () => {
    const prisma = buildSupport();
    const service = new SupportService(prisma as never);

    const updated = await service.update(admin, "ticket-1", {
      status: "resolved",
      note: "Contactámos o profissional e a reserva foi confirmada.",
    });

    expect(prisma.supportTicket.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ticket-1" },
        data: {
          status: "resolved",
          resolutionNote: "Contactámos o profissional e a reserva foi confirmada.",
          resolvedAt: expect.any(Date),
        },
      }),
    );
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "admin-1",
        action: "ticket.resolved",
        entityType: "support_ticket",
        entityId: "ticket-1",
        metadata: expect.objectContaining({ from: "open", to: "resolved" }),
      }),
    });
    expect(updated).toMatchObject({
      status: "resolved",
      resolutionNote: "Contactámos o profissional e a reserva foi confirmada.",
    });
  });

  it("returns 404 for an unknown ticket", async () => {
    const prisma = buildSupport();
    prisma.supportTicket.findUnique.mockResolvedValue(null);
    const service = new SupportService(prisma as never);

    await expect(service.get("ticket-1")).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
    await expect(
      service.update(admin, "ticket-1", { status: "in_review" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });
});
