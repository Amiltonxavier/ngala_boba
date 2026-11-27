import { describe, expect, it, vi } from "vitest";
import { PaymentsService } from "../src/modules/payments/payments.service";
import { NotificationsService } from "../src/modules/notifications/notifications.service";

function bookingRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "booking-1",
    customerId: "customer-1",
    providerId: "provider-1",
    status: "confirmed",
    totalKz: 18000,
    startsAt: new Date("2026-12-02T08:00:00.000Z"),
    ...overrides,
  };
}

function paymentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "payment-1",
    bookingId: "booking-1",
    method: "cash",
    status: "pending",
    amountKz: 18000,
    reference: "PAG-TESTE",
    paidAt: null,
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

const providerActor = {
  id: "user-provider",
  email: "ana@exemplo.ao",
  fullName: "Ana Manuel",
  role: "provider",
  isVerified: true,
};

const otherProvider = { ...providerActor, id: "user-outro", email: "outro@exemplo.ao" };

const adminActor = {
  id: "user-admin",
  email: "admin@exemplo.ao",
  fullName: "Admin",
  role: "admin",
  isVerified: true,
};

const input = { bookingId: "booking-1", method: "cash" as const, amountKz: 18000 };

function buildPrisma() {
  const prisma = {
    booking: { findUnique: vi.fn<() => Promise<unknown>>(async () => bookingRow()) },
    payment: {
      findUnique: vi.fn<() => Promise<unknown>>(async () => null),
      findUniqueOrThrow: vi.fn<() => Promise<unknown>>(async () => paymentRow()),
      create: vi.fn<(args: { data: Record<string, unknown> }) => Promise<unknown>>(async ({ data }) => ({
        id: "payment-new",
        createdAt: new Date("2026-11-20T10:00:00.000Z"),
        paidAt: null,
        ...data,
      })),
      updateMany: vi.fn<(args: unknown) => Promise<{ count: number }>>(async () => ({ count: 1 })),
      update: vi.fn(async () => paymentRow()),
    },
    provider: {
      findUnique: vi.fn<() => Promise<unknown>>(async () => ({ userId: "user-provider" })),
    },
    outboxEvent: { create: vi.fn(async () => ({ id: "event-1" })) },
    notification: { create: vi.fn(async () => ({ id: "notification-1" })) },
    auditLog: { create: vi.fn(async () => ({ id: "audit-1" })) },
  };

  return {
    ...prisma,
    $transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback(prisma)),
  };
}

function buildService() {
  const prisma = buildPrisma();
  return {
    service: new PaymentsService(prisma as never, new NotificationsService(prisma as never)),
    prisma,
  };
}

describe("PaymentsService operational registration", () => {
  it("records a pending payment with the agreed amount and never confirms the booking", async () => {
    const { service, prisma } = buildService();

    const created = await service.create(customer, input);

    expect(prisma.payment.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        bookingId: "booking-1",
        method: "cash",
        amountKz: 18000,
        status: "pending",
      }),
    });
    expect(prisma.booking).not.toHaveProperty("update");
    expect(prisma.notification.create).not.toHaveBeenCalled();
    expect(created).toMatchObject({
      id: "payment-new",
      bookingId: "booking-1",
      status: "pending",
      amountKz: 18000,
      paidAt: null,
    });
  });

  it("rejects a second payment for the same booking with 409", async () => {
    const { service, prisma } = buildService();
    prisma.payment.findUnique.mockResolvedValue(paymentRow());

    await expect(service.create(customer, input)).rejects.toMatchObject({
      code: "PAYMENT_ALREADY_EXISTS",
      status: 409,
    });
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it("rejects a customer of another booking with 403", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ customerId: "outro-cliente" }));

    await expect(service.create(customer, input)).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it("rejects a value that differs from the agreed booking total", async () => {
    const { service, prisma } = buildService();

    await expect(service.create(customer, { ...input, amountKz: 15000 })).rejects.toMatchObject({
      code: "PAYMENT_AMOUNT_MISMATCH",
      status: 400,
    });
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it("rejects a cancelled or expired booking", async () => {
    const { service, prisma } = buildService();
    prisma.booking.findUnique.mockResolvedValue(bookingRow({ status: "cancelled" }));

    await expect(service.create(customer, input)).rejects.toMatchObject({
      code: "PAYMENT_BOOKING_CLOSED",
      status: 409,
    });
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });
});

describe("PaymentsService operational confirmation", () => {
  it("lets the owning professional confirm a pending payment and notifies the customer", async () => {
    const { service, prisma } = buildService();
    prisma.payment.findUnique.mockResolvedValue({ ...paymentRow(), booking: bookingRow() });
    prisma.payment.findUniqueOrThrow.mockResolvedValue(paymentRow({ status: "paid", paidAt: new Date() }));

    const confirmed = await service.confirm("payment-1", providerActor);

    expect(prisma.payment.updateMany).toHaveBeenCalledWith({
      where: { id: "payment-1", status: "pending" },
      data: { status: "paid", paidAt: expect.any(Date) },
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "customer-1",
        type: "payment_confirmed",
        data: { bookingId: "booking-1", paymentId: "payment-1" },
      }),
    });
    expect(prisma.outboxEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ eventType: "payment.confirmed" }),
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: "user-provider",
        action: "payment.confirmed",
        entityType: "payment",
        entityId: "payment-1",
        metadata: expect.objectContaining({ bookingId: "booking-1", amountKz: 18000 }),
      }),
    });
    expect(confirmed).toMatchObject({ status: "paid", amountKz: 18000 });
  });

  it("lets an admin confirm and forbids another provider", async () => {
    const { service, prisma } = buildService();
    prisma.payment.findUnique.mockResolvedValue({ ...paymentRow(), booking: bookingRow() });
    prisma.payment.findUniqueOrThrow.mockResolvedValue(paymentRow({ status: "paid", paidAt: new Date() }));

    await expect(service.confirm("payment-1", adminActor)).resolves.toMatchObject({ status: "paid" });

    await expect(service.confirm("payment-1", otherProvider)).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
    expect(prisma.payment.updateMany).toHaveBeenCalledTimes(1);
  });

  it("refuses a payment that is no longer pending", async () => {
    const { service, prisma } = buildService();
    prisma.payment.findUnique.mockResolvedValue({
      ...paymentRow({ status: "paid" }),
      booking: bookingRow(),
    });

    await expect(service.confirm("payment-1", providerActor)).rejects.toMatchObject({
      code: "PAYMENT_NOT_PENDING",
      status: 409,
    });
    expect(prisma.payment.updateMany).not.toHaveBeenCalled();
  });

  it("records an operational failure with the reason and notifies the customer", async () => {
    const { service, prisma } = buildService();
    prisma.payment.findUnique.mockResolvedValue({ ...paymentRow(), booking: bookingRow() });
    prisma.payment.findUniqueOrThrow.mockResolvedValue(paymentRow({ status: "failed" }));

    const failed = await service.fail("payment-1", providerActor, "Cliente não pagou no local.");

    expect(prisma.payment.updateMany).toHaveBeenCalledWith({
      where: { id: "payment-1", status: "pending" },
      data: { status: "failed", paidAt: null },
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: "payment_failed",
        body: expect.stringContaining("Cliente não pagou no local."),
      }),
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "payment.failed", entityId: "payment-1" }),
    });
    expect(failed).toMatchObject({ status: "failed" });
  });

  it("returns 404 for an unknown payment", async () => {
    const { service, prisma } = buildService();
    prisma.payment.findUnique.mockResolvedValue(null);

    await expect(service.confirm("payment-1", providerActor)).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });
});
