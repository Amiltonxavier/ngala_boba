import { describe, expect, it, vi } from "vitest";
import { BookingsService } from "../src/modules/bookings/bookings.service";
import { AvailabilityService } from "../src/modules/availability/availability.service";
import { NotificationsService } from "../src/modules/notifications/notifications.service";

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
    ...overrides,
  };
}

function serviceRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "service-1",
    providerId: "provider-1",
    organizationId: null,
    name: "Tranças box braids",
    description: "Tranças com finalização.",
    priceKz: 18000,
    durationMinutes: 60,
    modalities: ["salon"],
    isActive: true,
    addons: [],
    provider: providerRow(),
    ...overrides,
  };
}

function bookingRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "booking-1",
    reference: "NB-TESTE",
    customerId: "customer-1",
    providerId: "provider-1",
    serviceId: "service-1",
    status: "confirmed",
    startsAt: new Date("2027-12-02T08:00:00.000Z"),
    endsAt: new Date("2027-12-02T09:00:00.000Z"),
    modality: "salon",
    servicePriceKz: 18000,
    addonTotalKz: 0,
    travelKz: 0,
    commissionKz: 0,
    platformFeeKz: 0,
    totalKz: 18000,
    providerPayoutKz: 18000,
    createdAt: new Date("2026-11-20T10:00:00.000Z"),
    ...overrides,
  };
}

const customer = {
  id: "customer-1",
  email: "cliente@exemplo.ao",
  fullName: "Joana Silva",
  role: "customer",
  isVerified: true,
};

const admin = {
  id: "admin-1",
  email: "admin@ngalaboba.ao",
  fullName: "Administração",
  role: "admin",
  isVerified: true,
};

const input = {
  serviceId: "service-1",
  date: "2027-12-02",
  startTime: "10:00",
  modality: "salon" as const,
  addonIds: [],
};

function buildPrisma() {
  const prisma = {
    service: { findUnique: vi.fn<() => Promise<unknown>>(async () => serviceRow()) },
    provider: {
      findUnique: vi.fn<() => Promise<unknown>>(async () => providerRow()),
      findUniqueOrThrow: vi.fn<() => Promise<unknown>>(async () => providerRow()),
    },
    schedule: { findMany: vi.fn<() => Promise<unknown>>(async () => [{ startTime: "09:00", endTime: "17:00" }]) },
    scheduleException: { findUnique: vi.fn<() => Promise<unknown>>(async () => null) },
    timeBlock: { findMany: vi.fn<() => Promise<unknown>>(async () => []) },
    booking: {
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      updateMany: vi.fn<() => Promise<unknown>>(async () => ({ count: 0 })),
      findUnique: vi.fn<() => Promise<unknown>>(async () => bookingRow()),
      findFirst: vi.fn<(args: { where: Record<string, unknown> }) => Promise<unknown>>(async () => null),
      count: vi.fn(async () => 0),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ ...bookingRow(), ...data })),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "booking-new",
        createdAt: new Date("2026-11-20T10:00:00.000Z"),
        ...data,
      })),
    },
    bookingStatusHistory: {
      createMany: vi.fn(async () => ({ count: 0 })),
      create: vi.fn(async () => ({ id: "history-1" })),
    },
    outboxEvent: {
      createMany: vi.fn(async () => ({ count: 0 })),
      create: vi.fn(async () => ({ id: "event-1" })),
    },
    notification: { create: vi.fn(async () => ({ id: "notification-1" })) },
    auditLog: { create: vi.fn(async () => ({ id: "audit-1" })) },
    geoLocation: { findFirst: vi.fn<() => Promise<unknown>>(async () => null) },
    proposal: { update: vi.fn(async () => ({ id: "proposal-1" })), updateMany: vi.fn(async () => ({ count: 1 })) },
    serviceRequest: { update: vi.fn(async () => ({ id: "request-1" })) },
  };

  return {
    ...prisma,
    $transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback(prisma)),
  };
}

function buildService() {
  const prisma = buildPrisma();
  return {
    service: new BookingsService(prisma as never, new NotificationsService(prisma as never)),
    prisma,
  };
}

describe("BookingsService direct booking availability", () => {
  it("creates the booking only inside the weekly window and stores the hold", async () => {
    const { service, prisma } = buildService();

    const created = await service.create(customer, input);

    expect(prisma.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          providerId: "provider-1",
          status: "pending",
          holdExpiresAt: expect.any(Date),
        }),
      }),
    );
    expect(created).toMatchObject({ id: "booking-new", status: "pending", date: "2027-12-02", startTime: "10:00" });
  });

  it("expires stale holds and ignores unrelated pending holds in the conflict filter", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findMany.mockResolvedValue([{ id: "booking-expired" }]);

    await service.create(customer, input);

    expect(prisma.booking.updateMany).toHaveBeenCalledWith({
      where: { id: "booking-expired", status: "pending" },
      data: { status: "expired", holdExpiresAt: null },
    });
    const where = prisma.booking.findFirst.mock.calls[0]?.[0]?.where;
    expect(where).toMatchObject({
      providerId: "provider-1",
      startsAt: { lt: new Date("2027-12-02T10:00:00.000Z") },
      endsAt: { gt: new Date("2027-12-02T09:00:00.000Z") },
    });
    expect(where).not.toHaveProperty("holdExpiresAt");
    expect(where.OR).toEqual([
      { status: { in: ["confirmed", "in_progress"] } },
      { status: "pending", holdExpiresAt: { gt: expect.any(Date) } },
    ]);
  });

  it("rejects a slot outside the professional schedule with 409", async () => {
    const { service, prisma } = buildService();
    prisma.schedule.findMany.mockResolvedValue([{ startTime: "09:00", endTime: "12:00" }]);

    await expect(service.create(customer, { ...input, startTime: "16:00" })).rejects.toMatchObject({
      code: "BOOKING_OUTSIDE_SCHEDULE",
      status: 409,
    });
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it("rejects a non-working day with 409", async () => {
    const { service, prisma } = buildService();
    prisma.scheduleException.findUnique.mockResolvedValue({ isWorking: false });

    await expect(service.create(customer, input)).rejects.toMatchObject({ code: "BOOKING_DAY_OFF", status: 409 });
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it("rejects a blocked interval with 409", async () => {
    const { service, prisma } = buildService();
    prisma.timeBlock.findMany.mockResolvedValue([{ id: "block-1" }]);

    await expect(service.create(customer, input)).rejects.toMatchObject({
      code: "BOOKING_TIME_BLOCKED",
      status: 409,
    });
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it("rejects a professional that is not approved", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow({ isVerified: false }));

    await expect(service.create(customer, input)).rejects.toMatchObject({
      code: "PROVIDER_NOT_BOOKABLE",
      status: 409,
    });
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it("still rejects a concurrent booking for the same interval", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findFirst.mockResolvedValue({ id: "concurrent" });

    await expect(service.create(customer, input)).rejects.toMatchObject({
      code: "BOOKING_SLOT_UNAVAILABLE",
      status: 409,
    });
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });
});

describe("BookingsService reschedule availability", () => {
  it("revalidates the window and excludes the booking itself from the conflict", async () => {
    const { service, prisma } = buildService();

    const updated = await service.reschedule(customer, "booking-1", "2027-12-02", "10:00");

    expect(prisma.booking.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: { not: "booking-1" }, providerId: "provider-1" }),
      }),
    );
    expect(prisma.booking.update).toHaveBeenCalledWith({
      where: { id: "booking-1" },
      data: { startsAt: new Date("2027-12-02T09:00:00.000Z"), endsAt: new Date("2027-12-02T10:00:00.000Z") },
    });
    expect(updated).toMatchObject({ startTime: "10:00", endTime: "11:00" });
  });

  it("rejects rescheduling outside the window", async () => {
    const { service, prisma } = buildService();
    prisma.schedule.findMany.mockResolvedValue([{ startTime: "09:00", endTime: "12:00" }]);

    await expect(service.reschedule(customer, "booking-1", "2027-12-02", "16:00")).rejects.toMatchObject({
      code: "BOOKING_OUTSIDE_SCHEDULE",
      status: 409,
    });
    expect(prisma.booking.update).not.toHaveBeenCalled();
  });
});

describe("BookingsService accepted proposal availability", () => {
  const proposal = {
    id: "proposal-1",
    requestId: "request-1",
    providerId: "provider-1",
    priceKz: 20000,
    travelKz: 0,
    startTime: "10:00",
    request: {
      customerId: "customer-1",
      title: "Tranças para evento",
      desiredDate: new Date("2027-12-02T00:00:00.000Z"),
      modality: "salon",
      city: "Luanda",
      neighborhood: "Talatona",
    },
  };

  it("creates the booking and closes the request and remaining proposals", async () => {
    const { service, prisma } = buildService();

    const created = await service.createFromProposal(proposal, "customer-1");

    expect(prisma.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          providerId: "provider-1",
          status: "confirmed",
          startsAt: new Date("2027-12-02T09:00:00.000Z"),
          endsAt: new Date("2027-12-02T10:00:00.000Z"),
        }),
      }),
    );
    expect(prisma.proposal.updateMany).toHaveBeenCalledWith({
      where: { id: "proposal-1", status: "pending" },
      data: { status: "accepted" },
    });
    expect(prisma.proposal.update).toHaveBeenCalledWith({
      where: { id: "proposal-1" },
      data: { bookingId: "booking-new" },
    });
    expect(prisma.serviceRequest.update).toHaveBeenCalledWith({
      where: { id: "request-1" },
      data: { status: "closed" },
    });
    expect(created).toMatchObject({ id: "booking-new", status: "confirmed" });
  });

  it("uses the proposal duration for the booking window", async () => {
    const { service, prisma } = buildService();

    await service.createFromProposal({ ...proposal, durationMinutes: 90 }, "customer-1");

    expect(prisma.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          startsAt: new Date("2027-12-02T09:00:00.000Z"),
          endsAt: new Date("2027-12-02T10:30:00.000Z"),
        }),
      }),
    );
  });

  it("refuses a proposal claimed by another acceptance", async () => {
    const { service, prisma } = buildService();
    prisma.proposal.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.createFromProposal(proposal, "customer-1")).rejects.toMatchObject({
      code: "PROPOSAL_CLOSED",
      status: 409,
    });
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it("rejects a request outside the service area with 422", async () => {
    const { service, prisma } = buildService();
    prisma.provider.findUnique.mockResolvedValue(providerRow({ serviceRadiusKm: 5 }));
    prisma.geoLocation.findFirst.mockResolvedValue({ latitude: -8.85, longitude: 13.39 });

    await expect(
      service.createFromProposal(
        { ...proposal, request: { ...proposal.request, neighborhood: "Cacuaco" } },
        "customer-1",
      ),
    ).rejects.toMatchObject({ code: "BOOKING_OUTSIDE_SERVICE_AREA", status: 422 });
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it("rejects a proposal slot outside the professional schedule", async () => {
    const { service, prisma } = buildService();
    prisma.schedule.findMany.mockResolvedValue([{ startTime: "09:00", endTime: "11:00" }]);

    await expect(
      service.createFromProposal({ ...proposal, startTime: "15:00" }, "customer-1"),
    ).rejects.toMatchObject({ code: "BOOKING_OUTSIDE_SCHEDULE", status: 409 });
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });
});

const providerActor = {
  id: "user-provider",
  email: "ana@exemplo.ao",
  fullName: "Ana Manuel",
  role: "provider",
  isVerified: true,
};

describe("BookingsService lifecycle", () => {
  it("lets the owning professional confirm a pending booking and notifies the customer", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "pending" }));

    const updated = await service.confirm("booking-1", providerActor);

    expect(prisma.booking.update).toHaveBeenCalledWith({
      where: { id: "booking-1" },
      data: { status: "confirmed", holdExpiresAt: null },
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "customer-1",
        type: "booking_confirmed",
        data: { bookingId: "booking-1" },
      }),
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "user-provider",
        action: "booking.confirmed",
        entityType: "booking",
        entityId: "booking-1",
      }),
    });
    expect(updated).toMatchObject({ status: "confirmed" });
  });

  it("does not let the customer confirm their own booking", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "pending" }));

    await expect(service.confirm("booking-1", customer)).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  it("revalidates availability before confirming and keeps 409 on conflict", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "pending" }));
    prisma.booking.findFirst.mockResolvedValue({ id: "other-booking" });

    await expect(service.confirm("booking-1", providerActor)).rejects.toMatchObject({
      code: "BOOKING_SLOT_UNAVAILABLE",
      status: 409,
    });
    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  it("rejects confirmation of a booking that is no longer pending", async () => {
    const { service, prisma } = buildService();

    await expect(service.confirm("booking-1", providerActor)).rejects.toMatchObject({
      code: "BOOKING_NOT_PENDING",
      status: 409,
    });
  });

  it("rejects a pending booking, records the reason and notifies the customer", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "pending" }));

    const updated = await service.reject("booking-1", providerActor, "Agenda cheia nesse dia.");

    expect(prisma.booking.update).toHaveBeenCalledWith({
      where: { id: "booking-1" },
      data: { status: "cancelled", cancelledAt: expect.any(Date) },
    });
    expect(prisma.bookingStatusHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        fromStatus: "pending",
        toStatus: "cancelled",
        note: "Agenda cheia nesse dia.",
      }),
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ type: "booking_rejected", userId: "customer-1" }),
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "booking.rejected",
        metadata: expect.objectContaining({ reason: "Agenda cheia nesse dia." }),
      }),
    });
    expect(updated).toMatchObject({ status: "cancelled" });
  });

  it("does not let the customer reject their own booking", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "pending" }));

    await expect(service.reject("booking-1", customer)).rejects.toMatchObject({ status: 403 });
    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  it("rejects a booking that is not pending", async () => {
    const { service } = buildService();

    await expect(service.reject("booking-1", providerActor)).rejects.toMatchObject({
      code: "BOOKING_NOT_PENDING",
      status: 409,
    });
  });

  it("does not complete a pending booking and completes a confirmed one", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "pending" }));

    await expect(service.complete(providerActor, "booking-1")).rejects.toMatchObject({
      code: "BOOKING_NOT_COMPLETABLE",
      status: 409,
    });
    expect(prisma.booking.update).not.toHaveBeenCalled();

    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "confirmed" }));
    await expect(service.complete(providerActor, "booking-1")).resolves.toMatchObject({
      status: "awaiting_confirmation",
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ type: "booking_awaiting_confirmation" }),
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "booking.awaiting_confirmation", entityId: "booking-1" }),
    });

    // Customer confirms reception → completed.
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "awaiting_confirmation" }));
    await expect(service.confirmCompletion(customer, "booking-1")).resolves.toMatchObject({
      status: "completed",
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ type: "booking_completed" }),
    });
  });

  it("only cancels pending or confirmed bookings and records history", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "in_progress" }));

    await expect(service.cancel(customer, "booking-1")).rejects.toMatchObject({
      code: "BOOKING_NOT_CANCELLABLE",
      status: 409,
    });

    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "pending" }));
    await expect(service.cancel(customer, "booking-1", "Imprevisto.")).resolves.toMatchObject({
      status: "cancelled",
    });
    expect(prisma.bookingStatusHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ fromStatus: "pending", toStatus: "cancelled", note: "Imprevisto." }),
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: "booking_cancelled",
        userId: "user-provider",
        dedupeKey: "booking_cancelled:booking-1:user-provider",
      }),
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "customer-1",
        action: "booking.cancelled",
        metadata: expect.objectContaining({ reason: "Imprevisto." }),
      }),
    });
  });

  it("reschedules a proposal booking using its recorded duration", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(
      bookingRow({
        serviceId: null,
        status: "confirmed",
        startsAt: new Date("2027-12-02T08:00:00.000Z"),
        endsAt: new Date("2027-12-02T09:30:00.000Z"),
      }),
    );

    await service.reschedule(customer, "booking-1", "2027-12-02", "10:00");

    expect(prisma.booking.update).toHaveBeenCalledWith({
      where: { id: "booking-1" },
      data: {
        startsAt: new Date("2027-12-02T09:00:00.000Z"),
        endsAt: new Date("2027-12-02T10:30:00.000Z"),
      },
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: "booking_rescheduled",
        userId: "user-provider",
        dedupeKey: expect.stringContaining("booking_rescheduled:booking-1:"),
      }),
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "booking.rescheduled",
        metadata: { fromStartsAt: "2027-12-02T08:00:00.000Z", toStartsAt: "2027-12-02T09:00:00.000Z" },
      }),
    });
  });

  it("filters upcoming and history lists with stable ordering", async () => {
    const { service, prisma } = buildService();

    await service.list(customer, { view: "upcoming" }, { limit: 20 });
    expect(prisma.booking.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { customerId: "customer-1", status: { in: ["pending", "confirmed", "in_progress", "awaiting_confirmation"] } },
        orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      }),
    );

    await service.list(customer, { view: "history" }, { limit: 20 });
    expect(prisma.booking.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { customerId: "customer-1", status: { in: ["completed", "cancelled", "expired", "disputed", "no_show"] } },
        orderBy: [{ startsAt: "desc" }, { id: "desc" }],
      }),
    );

    await service.list(customer, { status: "completed", view: "upcoming" }, { limit: 20 });
    expect(prisma.booking.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: { customerId: "customer-1", status: "completed" } }),
    );
  });

  it("filters a single Luanda day for the agenda and names the customer", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findMany.mockResolvedValue([
      {
        ...bookingRow(),
        service: { name: "Tranças box braids" },
        provider: { displayName: "Ana Manuel" },
        customer: { fullName: "Joana Silva" },
      },
    ]);

    const page = await service.list(customer, { date: "2027-12-02" }, { limit: 20 });

    expect(prisma.booking.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          customerId: "customer-1",
          startsAt: {
            gte: new Date("2027-12-01T23:00:00.000Z"),
            lt: new Date("2027-12-02T23:00:00.000Z"),
          },
        },
        orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      }),
    );
    expect(page.items[0]).toMatchObject({ customerName: "Joana Silva", serviceName: "Tranças box braids" });
  });

  it("includes payment, review and history in the booking detail", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue({
      ...bookingRow(),
      service: { name: "Tranças box braids", description: "Tranças com finalização." },
      provider: {
        displayName: "Ana Manuel",
        city: "Luanda",
        neighborhood: "Talatona",
        latitude: "-8.860000",
        longitude: "13.160000",
        user: { fullName: "Ana Manuel" },
      },
      customer: { fullName: "Joana Silva" },
      items: [{ id: "item-1", name: "Tranças", priceKz: 18000, durationMinutes: 60, isAddon: false }],
      history: [{ id: "history-1", toStatus: "confirmed" }],
      review: { id: "review-1", rating: 5, comment: "Excelente." },
      payment: { id: "payment-1", method: "cash", status: "paid", amountKz: 18000, reference: "PAY-1" },
    });

    const detail = await service.get(customer, "booking-1");

    expect(detail).toMatchObject({
      serviceId: "service-1",
      providerId: "provider-1",
      customerName: "Joana Silva",
      payment: { method: "cash", status: "paid", amountKz: 18000 },
      review: { id: "review-1", rating: 5 },
      history: [{ id: "history-1", toStatus: "confirmed" }],
      location: {
        label: "Ana Manuel",
        city: "Luanda",
        neighborhood: "Talatona",
        latitude: -8.86,
        longitude: 13.16,
      },
      contacts: null,
    });
  });

  it("exposes customer and provider contacts only to an admin", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue({
      ...bookingRow(),
      service: { name: "Tranças box braids", description: "Tranças com finalização." },
      provider: {
        displayName: "Ana Manuel",
        user: { fullName: "Ana Manuel", email: "ana@exemplo.ao", phone: "+244923000000" },
      },
      customer: { fullName: "Joana Silva", email: "cliente@exemplo.ao", phone: "+244912000000" },
      items: [],
      history: [],
      review: null,
      payment: null,
    });

    const detail = await service.get(admin, "booking-1");

    expect(detail.contacts).toEqual({
      customer: { name: "Joana Silva", email: "cliente@exemplo.ao", phone: "+244912000000" },
      provider: {
        name: "Ana Manuel",
        contactName: "Ana Manuel",
        email: "ana@exemplo.ao",
        phone: "+244923000000",
      },
    });
  });
});

describe("AvailabilityService slots with expired holds", () => {
  it("expires stale holds and excludes them from the slots of the day", async () => {
    const prisma = {
      service: { findUnique: vi.fn<() => Promise<unknown>>(async () => serviceRow()) },
      provider: { findUnique: vi.fn<() => Promise<unknown>>(async () => providerRow()) },
      schedule: { findMany: vi.fn<() => Promise<unknown>>(async () => [{ startTime: "09:00", endTime: "11:00" }]) },
      scheduleException: { findUnique: vi.fn<() => Promise<unknown>>(async () => null) },
      booking: {
        findMany: vi
          .fn<(args?: { where: Record<string, unknown> }) => Promise<unknown>>()
          .mockResolvedValueOnce([{ id: "booking-expired" }])
          .mockResolvedValueOnce([]),
        updateMany: vi.fn(async () => ({ count: 1 })),
      },
      bookingStatusHistory: { createMany: vi.fn(async () => ({ count: 1 })) },
      outboxEvent: { createMany: vi.fn(async () => ({ count: 1 })) },
      timeBlock: { findMany: vi.fn<() => Promise<unknown>>(async () => []) },
    };
    const availability = new AvailabilityService(prisma as never);

    const slots = await availability.getSlots("provider-1", "service-1", "2027-12-02");

    expect(prisma.booking.updateMany).toHaveBeenCalledWith({
      where: { id: "booking-expired", status: "pending" },
      data: { status: "expired", holdExpiresAt: null },
    });
    const readWhere = prisma.booking.findMany.mock.calls[1]?.[0]?.where ?? {};
    expect(readWhere).toMatchObject({
      providerId: "provider-1",
      startsAt: { lt: expect.any(Date) },
      endsAt: { gt: expect.any(Date) },
    });
    expect(readWhere.OR).toEqual([
      { status: { in: ["confirmed", "in_progress"] } },
      { status: "pending", holdExpiresAt: { gt: expect.any(Date) } },
    ]);
    expect(slots).toEqual([
      { start: "09:00", end: "10:00", available: true },
      { start: "10:00", end: "11:00", available: true },
    ]);
  });

  it("does not expose slots for an inactive service", async () => {
    const prisma = {
      service: { findUnique: vi.fn<() => Promise<unknown>>(async () => serviceRow({ isActive: false })) },
      booking: { findMany: vi.fn(async () => []), updateMany: vi.fn(async () => ({ count: 0 })) },
      provider: { findUnique: vi.fn<() => Promise<unknown>>(async () => providerRow()) },
      schedule: { findMany: vi.fn(async () => []) },
      scheduleException: { findUnique: vi.fn(async () => null) },
      timeBlock: { findMany: vi.fn(async () => []) },
      bookingStatusHistory: { createMany: vi.fn(async () => ({ count: 0 })) },
      outboxEvent: { createMany: vi.fn(async () => ({ count: 0 })) },
    };
    const availability = new AvailabilityService(prisma as never);

    await expect(availability.getSlots("provider-1", "service-1", "2027-12-02")).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });
});
