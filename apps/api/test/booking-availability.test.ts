import { describe, expect, it, vi } from "vitest";
import {
  assertBookingAvailability,
  assertServiceArea,
  expirePendingHolds,
  findBookingConflict,
} from "../src/common/booking-availability";

function providerRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "provider-1",
    userId: "user-provider",
    city: "Luanda",
    neighborhood: "Talatona",
    latitude: -8.86,
    longitude: 13.16,
    serviceRadiusKm: 25,
    modalities: ["salon"],
    isVerified: true,
    user: { isVerified: true },
    locations: [{ label: "Talatona", latitude: -8.86, longitude: 13.16 }],
    ...overrides,
  };
}

function buildDb(overrides: Record<string, unknown> = {}) {
  return {
    provider: { findUnique: vi.fn<() => Promise<unknown>>(async () => providerRow()) },
    schedule: {
      findMany: vi.fn<() => Promise<unknown>>(async () => [{ startTime: "09:00", endTime: "17:00" }]),
    },
    scheduleException: { findUnique: vi.fn<() => Promise<unknown>>(async () => null) },
    timeBlock: { findMany: vi.fn<() => Promise<unknown>>(async () => []) },
    booking: {
      findFirst: vi.fn<(args: { where: Record<string, unknown> }) => Promise<unknown>>(async () => null),
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      updateMany: vi.fn(async () => ({ count: 0 })),
    },
    bookingStatusHistory: { createMany: vi.fn(async () => ({ count: 0 })) },
    outboxEvent: { createMany: vi.fn(async () => ({ count: 0 })) },
    geoLocation: { findFirst: vi.fn<() => Promise<unknown>>(async () => null) },
    ...overrides,
  };
}

// Wednesday 2 December 2026, 10:00–11:00 in Luanda (UTC+1).
const startsAt = new Date("2026-12-02T09:00:00.000Z");
const endsAt = new Date("2026-12-02T10:00:00.000Z");

describe("expirePendingHolds", () => {
  it("marks only pending bookings whose hold expired and records history", async () => {
    const db = buildDb();
    db.booking.findMany.mockResolvedValue([{ id: "booking-old" }]);
    db.booking.updateMany.mockResolvedValue({ count: 1 });

    await expect(expirePendingHolds(db as never, new Date("2026-12-02T10:00:00.000Z"))).resolves.toBe(1);

    expect(db.booking.findMany).toHaveBeenCalledWith({
      where: { status: "pending", holdExpiresAt: { not: null, lte: new Date("2026-12-02T10:00:00.000Z") } },
      select: { id: true },
    });
    expect(db.booking.updateMany).toHaveBeenCalledWith({
      where: { id: "booking-old", status: "pending" },
      data: { status: "expired", holdExpiresAt: null },
    });
    expect(db.bookingStatusHistory.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          bookingId: "booking-old",
          fromStatus: "pending",
          toStatus: "expired",
        }),
      ],
    });
    expect(db.outboxEvent.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ eventType: "booking.expired", aggregateId: "booking-old" })],
    });
  });

  it("does nothing when there are no stale holds", async () => {
    const db = buildDb();

    await expect(expirePendingHolds(db as never)).resolves.toBe(0);
    expect(db.booking.updateMany).not.toHaveBeenCalled();
  });
});

describe("booking conflict query", () => {
  it("only treats pending holds as blocking while they overlap and are alive", async () => {
    const db = buildDb();

    await findBookingConflict(db as never, {
      providerId: "provider-1",
      startsAt,
      endsAt,
      excludeBookingId: "booking-1",
      now: new Date("2026-12-02T08:00:00.000Z"),
    });

    const where = db.booking.findFirst.mock.calls[0]?.[0]?.where;
    expect(where).toMatchObject({
      providerId: "provider-1",
      id: { not: "booking-1" },
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt },
    });
    // This is the T08 regression: a hold must never block hours it does not cover.
    expect(where).not.toHaveProperty("holdExpiresAt");
    expect(where.OR).toEqual([
      { status: { in: ["confirmed", "in_progress"] } },
      { status: "pending", holdExpiresAt: { gt: new Date("2026-12-02T08:00:00.000Z") } },
    ]);
  });
});

describe("assertBookingAvailability", () => {
  it("accepts a slot inside the weekly window", async () => {
    const db = buildDb();

    await expect(
      assertBookingAvailability(db as never, { providerId: "provider-1", startsAt, endsAt }),
    ).resolves.toMatchObject({ id: "provider-1" });
  });

  it("rejects a slot outside the weekly window with 409", async () => {
    const db = buildDb();
    db.schedule.findMany.mockResolvedValue([{ startTime: "09:00", endTime: "12:00" }]);

    await expect(
      assertBookingAvailability(db as never, {
        providerId: "provider-1",
        startsAt: new Date("2026-12-02T15:00:00.000Z"),
        endsAt: new Date("2026-12-02T16:00:00.000Z"),
      }),
    ).rejects.toMatchObject({ code: "BOOKING_OUTSIDE_SCHEDULE", status: 409 });
  });

  it("rejects a non-working exception even when the weekly window matches", async () => {
    const db = buildDb();
    db.scheduleException.findUnique.mockResolvedValue({ isWorking: false });

    await expect(
      assertBookingAvailability(db as never, { providerId: "provider-1", startsAt, endsAt }),
    ).rejects.toMatchObject({ code: "BOOKING_DAY_OFF", status: 409 });
  });

  it("rejects a slot covered by a time block", async () => {
    const db = buildDb();
    db.timeBlock.findMany.mockResolvedValue([{ id: "block-1" }]);

    await expect(
      assertBookingAvailability(db as never, { providerId: "provider-1", startsAt, endsAt }),
    ).rejects.toMatchObject({ code: "BOOKING_TIME_BLOCKED", status: 409 });
  });

  it("rejects an unapproved professional before looking at the schedule", async () => {
    const db = buildDb();
    db.provider.findUnique.mockResolvedValue(providerRow({ isVerified: false }));

    await expect(
      assertBookingAvailability(db as never, { providerId: "provider-1", startsAt, endsAt }),
    ).rejects.toMatchObject({ code: "PROVIDER_NOT_BOOKABLE", status: 409 });
    expect(db.schedule.findMany).not.toHaveBeenCalled();
  });

  it("rejects an overlapping active booking with 409", async () => {
    const db = buildDb();
    db.booking.findFirst.mockResolvedValue({ id: "other-booking" });

    await expect(
      assertBookingAvailability(db as never, { providerId: "provider-1", startsAt, endsAt }),
    ).rejects.toMatchObject({ code: "BOOKING_SLOT_UNAVAILABLE", status: 409 });
  });
});

describe("assertServiceArea", () => {
  const provider = providerRow({
    serviceRadiusKm: 5,
    locations: [{ label: "Talatona", latitude: -8.86, longitude: 13.16 }],
  });

  it("accepts a neighbourhood covered by a provider zone", async () => {
    const db = buildDb();

    await expect(
      assertServiceArea(db as never, provider, { city: "Luanda", neighborhood: "Talatona" }),
    ).resolves.toBeUndefined();
    expect(db.geoLocation.findFirst).not.toHaveBeenCalled();
  });

  it("rejects a neighbourhood beyond the service radius with 422", async () => {
    const db = buildDb();
    db.geoLocation.findFirst.mockResolvedValue({ latitude: -8.85, longitude: 13.39 });

    await expect(
      assertServiceArea(db as never, provider, { city: "Luanda", neighborhood: "Cacuaco" }),
    ).rejects.toMatchObject({ code: "BOOKING_OUTSIDE_SERVICE_AREA", status: 422 });
  });

  it("rejects another city with 422", async () => {
    const db = buildDb();

    await expect(
      assertServiceArea(db as never, provider, { city: "Benguela", neighborhood: "Centro" }),
    ).rejects.toMatchObject({ code: "BOOKING_OUTSIDE_SERVICE_AREA", status: 422 });
  });
});
