import { describe, expect, it, vi } from "vitest";
import { AvailabilityService } from "../src/modules/availability/availability.service";

function buildPrisma() {
  return {
    provider: { findUnique: vi.fn<() => Promise<unknown>>() },
    schedule: {
      findFirst: vi.fn<() => Promise<unknown>>(async () => null),
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: "schedule-new", ...data })),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: "schedule-1", ...data })),
      deleteMany: vi.fn(async () => ({ count: 1 })),
    },
    scheduleException: {
      findFirst: vi.fn<() => Promise<unknown>>(async () => null),
      findUnique: vi.fn<() => Promise<unknown>>(async () => null),
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      upsert: vi.fn(async ({ create }: { create: Record<string, unknown> }) => ({ id: "exception-1", ...create })),
      deleteMany: vi.fn(async () => ({ count: 1 })),
    },
    timeBlock: {
      findFirst: vi.fn<() => Promise<unknown>>(async () => null),
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: "block-1", ...data })),
      deleteMany: vi.fn(async () => ({ count: 1 })),
    },
    booking: {
      findUnique: vi.fn<() => Promise<unknown>>(async () => null),
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
    },
    service: { findUnique: vi.fn<() => Promise<unknown>>(async () => null) },
  };
}

function buildService() {
  const prisma = buildPrisma();
  const service = new AvailabilityService(prisma as never);
  return { service, prisma };
}

const owner = { id: "provider-1", userId: "user-owner" };
const other = { id: "provider-2", userId: "user-other" };

describe("AvailabilityService weekly schedules", () => {
  it("creates a valid schedule for the owner", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);

    const created = await service.createSchedule("user-owner", owner.id, {
      dayOfWeek: 1,
      startTime: "09:00",
      endTime: "18:00",
    });

    expect(prisma.schedule.create).toHaveBeenCalledWith({
      data: { providerId: "provider-1", dayOfWeek: 1, startTime: "09:00", endTime: "18:00" },
    });
    expect(created).toMatchObject({ id: "schedule-new" });
  });

  it("rejects an end time before the start time", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);

    await expect(
      service.createSchedule("user-owner", owner.id, { dayOfWeek: 1, startTime: "18:00", endTime: "09:00" }),
    ).rejects.toMatchObject({ code: "INVALID_SCHEDULE", status: 400 });
    expect(prisma.schedule.create).not.toHaveBeenCalled();
  });

  it("rejects a schedule that overlaps an existing one", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);
    prisma.schedule.findMany.mockResolvedValue([{ startTime: "10:00", endTime: "14:00" }]);

    await expect(
      service.createSchedule("user-owner", owner.id, { dayOfWeek: 1, startTime: "13:00", endTime: "16:00" }),
    ).rejects.toMatchObject({ code: "SCHEDULE_OVERLAP", status: 409 });
    expect(prisma.schedule.create).not.toHaveBeenCalled();
  });

  it("rejects a duplicate start time with 409", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);
    prisma.schedule.findFirst.mockResolvedValue({ id: "existing" });

    await expect(
      service.createSchedule("user-owner", owner.id, { dayOfWeek: 1, startTime: "09:00", endTime: "18:00" }),
    ).rejects.toMatchObject({ code: "SCHEDULE_ALREADY_EXISTS", status: 409 });
  });

  it("rejects writes from a different professional", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);

    await expect(
      service.createSchedule("user-other", owner.id, { dayOfWeek: 1, startTime: "09:00", endTime: "18:00" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    expect(prisma.schedule.create).not.toHaveBeenCalled();
  });

  it("updates a schedule and excludes itself from the overlap check", async () => {
    const { service, prisma } = buildService();
    prisma.schedule.findFirst
      .mockResolvedValueOnce({
        id: "schedule-1",
        providerId: "provider-1",
        dayOfWeek: 2,
        startTime: "09:00",
        endTime: "12:00",
      })
      .mockResolvedValueOnce(null);
    prisma.provider.findUnique.mockResolvedValue(owner);

    await service.updateSchedule("user-owner", "schedule-1", { endTime: "13:00" });

    expect(prisma.schedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ id: { not: "schedule-1" } }) }),
    );
    expect(prisma.schedule.update).toHaveBeenCalledWith({
      where: { id: "schedule-1" },
      data: { dayOfWeek: 2, startTime: "09:00", endTime: "13:00" },
    });
  });

  it("removes a schedule only for its owner", async () => {
    const { service, prisma } = buildService();
    prisma.schedule.findFirst.mockResolvedValue({ id: "schedule-1", providerId: "provider-1" });
    prisma.provider.findUnique.mockResolvedValue(owner);

    await expect(service.removeSchedule("user-owner", "schedule-1")).resolves.toEqual({
      id: "schedule-1",
      deleted: true,
    });

    await expect(service.removeSchedule("user-other", "schedule-1")).rejects.toMatchObject({ status: 403 });
  });

  it("allows the owner and admin to read schedules but not another professional", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);

    await expect(service.listSchedules("user-owner", "provider", owner.id)).resolves.toEqual([]);
    await expect(service.listSchedules("user-admin", "admin", owner.id)).resolves.toEqual([]);
    await expect(service.listSchedules("user-other", "provider", owner.id)).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
  });
});

describe("AvailabilityService exceptions", () => {
  it("marks a date as non-working without times", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);

    await service.setException("user-owner", owner.id, { date: "2026-12-25", isWorking: false });

    expect(prisma.scheduleException.upsert).toHaveBeenCalledWith({
      where: { providerId_date: { providerId: "provider-1", date: new Date("2026-12-25T00:00:00.000Z") } },
      create: {
        providerId: "provider-1",
        date: new Date("2026-12-25T00:00:00.000Z"),
        isWorking: false,
        startTime: null,
        endTime: null,
      },
      update: { isWorking: false, startTime: null, endTime: null },
    });
  });

  it("requires both times for a working exception", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);

    await expect(
      service.setException("user-owner", owner.id, { date: "2026-12-24", isWorking: true, startTime: "09:00" }),
    ).rejects.toMatchObject({ code: "INVALID_SCHEDULE_EXCEPTION", status: 400 });
    expect(prisma.scheduleException.upsert).not.toHaveBeenCalled();
  });

  it("rejects times on a non-working day", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);

    await expect(
      service.setException("user-owner", owner.id, {
        date: "2026-12-25",
        isWorking: false,
        startTime: "09:00",
        endTime: "12:00",
      }),
    ).rejects.toMatchObject({ code: "INVALID_SCHEDULE_EXCEPTION", status: 400 });
  });

  it("removes an exception only for its owner", async () => {
    const { service, prisma } = buildService();
    prisma.scheduleException.findFirst.mockResolvedValue({ id: "exception-1", providerId: "provider-1" });
    prisma.provider.findUnique.mockResolvedValueOnce(owner).mockResolvedValueOnce(other);

    await expect(service.removeException("user-owner", "exception-1")).resolves.toEqual({
      id: "exception-1",
      deleted: true,
    });
    await expect(service.removeException("user-stranger", "exception-1")).rejects.toMatchObject({ status: 403 });
  });
});

describe("AvailabilityService time blocks", () => {
  it("creates a block for the owner", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);

    await service.createBlock("user-owner", owner.id, {
      startsAt: "2026-12-01T09:00:00.000Z",
      endsAt: "2026-12-01T11:00:00.000Z",
      reason: "Consulta médica",
    });

    expect(prisma.timeBlock.create).toHaveBeenCalledWith({
      data: {
        providerId: "provider-1",
        startsAt: new Date("2026-12-01T09:00:00.000Z"),
        endsAt: new Date("2026-12-01T11:00:00.000Z"),
        reason: "Consulta médica",
      },
    });
  });

  it("rejects a block that ends before it starts", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);

    await expect(
      service.createBlock("user-owner", owner.id, {
        startsAt: "2026-12-01T11:00:00.000Z",
        endsAt: "2026-12-01T09:00:00.000Z",
      }),
    ).rejects.toMatchObject({ code: "INVALID_TIME_BLOCK", status: 400 });
    expect(prisma.timeBlock.create).not.toHaveBeenCalled();
  });

  it("rejects a block from another professional", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(owner);

    await expect(
      service.createBlock("user-other", owner.id, {
        startsAt: "2026-12-01T09:00:00.000Z",
        endsAt: "2026-12-01T11:00:00.000Z",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });

  it("removes a block only for its owner", async () => {
    const { service, prisma } = buildService();
    prisma.timeBlock.findFirst.mockResolvedValue({ id: "block-1", providerId: "provider-1" });
    prisma.provider.findUnique.mockResolvedValueOnce(owner).mockResolvedValueOnce(other);

    await expect(service.removeBlock("user-owner", "block-1")).resolves.toEqual({ id: "block-1", deleted: true });
    await expect(service.removeBlock("user-stranger", "block-1")).rejects.toMatchObject({ status: 403 });
  });
});

describe("AvailabilityService booking slots", () => {
  const booking = {
    id: "booking-1",
    customerId: "user-customer",
    providerId: "provider-1",
    startsAt: new Date("2026-12-01T07:00:00.000Z"),
    endsAt: new Date("2026-12-01T08:30:00.000Z"),
    provider: { userId: "user-owner" },
  };
  const verifiedProvider = {
    id: "provider-1",
    isVerified: true,
    modalities: ["salon"],
    user: { isVerified: true },
  };

  it("uses the booking duration and excludes the booking itself", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(booking);
    prisma.schedule.findMany.mockResolvedValue([{ startTime: "09:00", endTime: "12:00" }]);
    prisma.provider.findUnique.mockResolvedValue(verifiedProvider);

    const slots = await service.getSlotsForBooking("user-customer", "customer", "booking-1", "2027-12-01");

    expect(slots.map((slot) => slot.start)).toEqual(["09:00", "10:30"]);
    expect(prisma.booking.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ id: { not: "booking-1" } }) }),
    );
  });

  it("allows the professional who owns the booking", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(booking);
    prisma.schedule.findMany.mockResolvedValue([{ startTime: "09:00", endTime: "12:00" }]);
    prisma.provider.findUnique.mockResolvedValue(verifiedProvider);

    await expect(
      service.getSlotsForBooking("user-owner", "provider", "booking-1", "2027-12-01"),
    ).resolves.toHaveLength(2);
  });

  it("rejects another user's booking", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(booking);

    await expect(
      service.getSlotsForBooking("user-stranger", "customer", "booking-1", "2027-12-01"),
    ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });

  it("rejects a booking without a professional", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue({ ...booking, providerId: null, provider: null });

    await expect(
      service.getSlotsForBooking("user-customer", "customer", "booking-1", "2027-12-01"),
    ).rejects.toMatchObject({ code: "BOOKING_NOT_RESCHEDULABLE", status: 409 });
  });

  it("does not list today's already-passed starts", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-12T13:00:00.000Z")); // 14:00 in Luanda
    try {
      const { service, prisma } = buildService();
      prisma.service.findUnique.mockResolvedValue({
        id: "service-1",
        providerId: "provider-1",
        organizationId: null,
        isActive: true,
        modalities: ["salon"],
        durationMinutes: 60,
      });
      prisma.schedule.findMany.mockResolvedValue([{ startTime: "09:00", endTime: "18:00" }]);
      prisma.provider.findUnique.mockResolvedValue(verifiedProvider);

      const slots = await service.getSlots("provider-1", "service-1", "2026-05-12");

      expect(slots.map((slot) => slot.start)).not.toContain("12:00");
      expect(slots.map((slot) => slot.start)).toContain("15:00");
    } finally {
      vi.useRealTimers();
    }
  });
});
