import { describe, expect, it, vi } from "vitest";
import { BookingsService } from "../src/modules/bookings/bookings.service";
import { NotificationsService } from "../src/modules/notifications/notifications.service";
import {
  bookingRow,
  buildPrisma,
  providerActor,
  customerActor,
} from "./factories";

function buildService(overrides: Record<string, unknown> = {}) {
  const prisma = buildPrisma(overrides);
  return {
    service: new BookingsService(prisma as never, new NotificationsService(prisma as never)),
    prisma,
  };
}

describe("BookingsService start()", () => {
  it("rejects starting when another service is in progress (BOOKING_PROVIDER_BUSY)", async () => {
    const { service, prisma } = buildService();
    const now = Date.now();
    prisma.booking.findUnique.mockResolvedValue(
      bookingRow({ status: "confirmed", startsAt: new Date(now - 5 * 60_000), endsAt: new Date(now + 55 * 60_000) }),
    );
    prisma.booking.findFirst.mockResolvedValue({ id: "other-in-progress" });

    await expect(service.start(providerActor() as never, "booking-1")).rejects.toMatchObject({
      code: "BOOKING_PROVIDER_BUSY",
      status: 409,
    });
    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  it("rejects starting too early (BOOKING_START_TOO_EARLY)", async () => {
    const { service, prisma } = buildService();
    const now = Date.now();
    prisma.booking.findUnique.mockResolvedValue(
      bookingRow({ status: "confirmed", startsAt: new Date(now + 60 * 60_000), endsAt: new Date(now + 120 * 60_000) }),
    );

    await expect(service.start(providerActor() as never, "booking-1")).rejects.toMatchObject({
      code: "BOOKING_START_TOO_EARLY",
      status: 409,
    });
    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  it("starts a confirmed booking within the time window", async () => {
    const { service, prisma } = buildService();
    const now = Date.now();
    prisma.booking.findUnique.mockResolvedValue(
      bookingRow({ status: "confirmed", startsAt: new Date(now - 2 * 60_000), endsAt: new Date(now + 58 * 60_000) }),
    );
    prisma.booking.findFirst.mockResolvedValue(null);

    const updated = await service.start(providerActor() as never, "booking-1");
    expect(prisma.booking.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "in_progress" }) }),
    );
    expect(updated).toMatchObject({ status: "in_progress" });
  });
});

describe("BookingsService complete() persists completedAt", () => {
  it("records completedAt when moving to awaiting_confirmation", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "confirmed" }));

    const updated = await service.complete(providerActor() as never, "booking-1");
    expect(prisma.booking.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "awaiting_confirmation", completedAt: expect.any(Date) }),
      }),
    );
    expect(updated).toMatchObject({ status: "awaiting_confirmation", completedAt: expect.any(String) });
  });

  it("keeps the original completedAt on confirmCompletion", async () => {
    const fixed = new Date("2027-12-02T09:30:00.000Z");
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "awaiting_confirmation", completedAt: fixed }));

    await service.confirmCompletion(customerActor() as never, "booking-1");
    expect(prisma.booking.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "completed", completedAt: fixed }),
      }),
    );
  });
});
