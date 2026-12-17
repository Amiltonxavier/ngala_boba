import { randomUUID } from "node:crypto";
import { vi } from "vitest";

/** Reusable row builders for unit tests. Keep them aligned with the Prisma schema. */

export function customerActor(overrides: Record<string, unknown> = {}) {
  return {
    id: "customer-1",
    email: "cliente@exemplo.ao",
    fullName: "Joana Silva",
    role: "customer",
    isVerified: true,
    ...overrides,
  };
}

export function providerActor(overrides: Record<string, unknown> = {}) {
  return {
    id: "user-provider",
    email: "ana@exemplo.ao",
    fullName: "Ana Manuel",
    role: "provider",
    isVerified: true,
    ...overrides,
  };
}

export function adminActor(overrides: Record<string, unknown> = {}) {
  return {
    id: "admin-1",
    email: "admin@ngalaboba.ao",
    fullName: "Administração",
    role: "admin",
    isVerified: true,
    ...overrides,
  };
}

export function providerRow(overrides: Record<string, unknown> = {}) {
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

export function serviceRow(overrides: Record<string, unknown> = {}) {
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

export function bookingRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "booking-1",
    reference: "NB-TESTE",
    customerId: "customer-1",
    providerId: "provider-1",
    serviceId: "service-1",
    status: "confirmed",
    startsAt: new Date("2027-12-02T08:00:00.000Z"),
    endsAt: new Date("2027-12-02T09:00:00.000Z"),
    startedAt: null,
    completedAt: null,
    estimatedDurationMinutes: 60,
    actualDurationMinutes: null,
    durationDeltaMinutes: null,
    executionResult: null,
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

export function buildPrisma(overrides: Record<string, unknown> = {}) {
  const prisma: Record<string, unknown> = {
    service: { findUnique: vi.fn(async () => serviceRow()) },
    provider: {
      findUnique: vi.fn(async () => providerRow()),
      findUniqueOrThrow: vi.fn(async () => providerRow()),
    },
    schedule: { findMany: vi.fn(async () => [{ startTime: "09:00", endTime: "17:00" }]) },
    scheduleException: { findUnique: vi.fn(async () => null) },
    timeBlock: { findMany: vi.fn(async () => []) },
    booking: {
      findMany: vi.fn(async () => []),
      updateMany: vi.fn(async () => ({ count: 0 })),
      findUnique: vi.fn(async () => bookingRow()),
      findFirst: vi.fn(async () => null),
      count: vi.fn(async () => 0),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ ...bookingRow(), ...data })),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: "booking-new", createdAt: new Date("2026-11-20T10:00:00.000Z"), ...data })),
    },
    bookingStatusHistory: { createMany: vi.fn(async () => ({ count: 0 })), create: vi.fn(async () => ({ id: "history-1" })) },
    outboxEvent: { createMany: vi.fn(async () => ({ count: 0 })), create: vi.fn(async () => ({ id: "event-1" })) },
    notification: { create: vi.fn(async () => ({ id: "notification-1" })) },
    auditLog: { create: vi.fn(async () => ({ id: "audit-1" })) },
    geoLocation: { findFirst: vi.fn(async () => null) },
    proposal: { update: vi.fn(async () => ({ id: "proposal-1" })), updateMany: vi.fn(async () => ({ count: 1 })) },
    serviceRequest: { update: vi.fn(async () => ({ id: "request-1" })) },
    ...overrides,
  };
  return {
    ...prisma,
    $transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback(prisma)),
  } as any;
}
