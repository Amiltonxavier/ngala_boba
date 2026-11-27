import { describe, expect, it, vi } from "vitest";
import { NotificationsService } from "../src/modules/notifications/notifications.service";
import { Prisma } from "../src/generated/prisma/client";

function buildPrisma() {
  return {
    notification: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "notification-1",
        isRead: false,
        createdAt: new Date("2026-11-27T10:00:00.000Z"),
        ...data,
      })),
      findMany: vi.fn(async () => [
        {
          id: "notification-1",
          userId: "user-1",
          type: "booking_confirmed",
          title: "Reserva confirmada",
          body: "A tua reserva foi confirmada.",
        },
      ]),
      count: vi.fn(async () => 1),
      updateMany: vi.fn(async () => ({ count: 1 })),
    },
  };
}

describe("NotificationsService.notify", () => {
  it("creates one database notification with the dedupe key and payload", async () => {
    const prisma = buildPrisma();
    const service = new NotificationsService(prisma as never);

    const created = await service.notify(prisma as never, {
      userId: "customer-1",
      actorId: "provider-1",
      type: "booking_confirmed",
      title: "Reserva confirmada",
      body: "A tua reserva foi confirmada.",
      data: { bookingId: "booking-1" },
      dedupeKey: "booking_confirmed:booking-1:customer-1",
    });

    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: {
        userId: "customer-1",
        dedupeKey: "booking_confirmed:booking-1:customer-1",
        type: "booking_confirmed",
        title: "Reserva confirmada",
        body: "A tua reserva foi confirmada.",
        data: { bookingId: "booking-1" },
        deliveries: { create: [{ channel: "database" }] },
      },
    });
    expect(created).toMatchObject({ id: "notification-1", userId: "customer-1" });
  });

  it("never notifies the actor about its own action", async () => {
    const prisma = buildPrisma();
    const service = new NotificationsService(prisma as never);

    const created = await service.notify(prisma as never, {
      userId: "customer-1",
      actorId: "customer-1",
      type: "booking_cancelled",
      title: "Reserva cancelada",
      body: "A tua reserva foi cancelada.",
    });

    expect(created).toBeNull();
    expect(prisma.notification.create).not.toHaveBeenCalled();
  });

  it("silently ignores a repeated dedupe key", async () => {
    const prisma = buildPrisma();
    prisma.notification.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "7.10.1",
      }),
    );
    const service = new NotificationsService(prisma as never);

    const created = await service.notify(prisma as never, {
      userId: "customer-1",
      type: "payment_confirmed",
      title: "Pagamento confirmado",
      body: "O pagamento foi confirmado.",
      dedupeKey: "payment_paid:payment-1:customer-1",
    });

    expect(created).toBeNull();
  });

  it("propagates unrelated creation failures", async () => {
    const prisma = buildPrisma();
    prisma.notification.create.mockRejectedValue(new Error("database down"));
    const service = new NotificationsService(prisma as never);

    await expect(
      service.notify(prisma as never, {
        userId: "customer-1",
        type: "booking_confirmed",
        title: "Reserva confirmada",
        body: "A tua reserva foi confirmada.",
        dedupeKey: "booking_confirmed:booking-1:customer-1",
      }),
    ).rejects.toThrow("database down");
  });
});

describe("NotificationsService listing and read ownership", () => {
  it("only reads notifications of the authenticated user", async () => {
    const prisma = buildPrisma();
    const service = new NotificationsService(prisma as never);

    const page = await service.list("user-1", { limit: 20 });

    expect(prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user-1" } }),
    );
    expect(prisma.notification.count).toHaveBeenCalledWith({ where: { userId: "user-1" } });
    expect(page.items).toHaveLength(1);
  });

  it("marks only the user's own notification as read", async () => {
    const prisma = buildPrisma();
    const service = new NotificationsService(prisma as never);

    await service.markRead("user-1", "notification-1");
    expect(prisma.notification.updateMany).toHaveBeenCalledWith({
      where: { id: "notification-1", userId: "user-1" },
      data: { isRead: true },
    });

    prisma.notification.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.markRead("user-2", "notification-1")).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("counts unread notifications only for the user", async () => {
    const prisma = buildPrisma();
    const service = new NotificationsService(prisma as never);

    await expect(service.unreadCount("user-1")).resolves.toBe(1);
    expect(prisma.notification.count).toHaveBeenCalledWith({
      where: { userId: "user-1", isRead: false },
    });
  });
});
