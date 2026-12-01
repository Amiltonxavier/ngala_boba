import { describe, expect, it, vi } from "vitest";
import { IdentityService } from "../src/modules/identity/identity.service";

const baseUser = {
  id: "user-1",
  email: "ana@exemplo.ao",
  fullName: "Ana Manuel",
  phone: "+244923000111",
  role: "customer",
  isVerified: true,
  createdAt: new Date("2026-11-20T10:00:00.000Z"),
  updatedAt: new Date("2026-11-20T10:00:00.000Z"),
  provider: null,
};

function buildPrisma(profile: Record<string, unknown> | null) {
  const prisma = {
    user: {
      findUniqueOrThrow: vi.fn(),
      update: vi.fn(async () => undefined),
    },
    userProfile: { upsert: vi.fn(async () => undefined) },
    auditLog: { create: vi.fn(async () => undefined) },
    $transaction: vi.fn(),
  };
  prisma.$transaction.mockImplementation(async (callback: (tx: typeof prisma) => unknown) =>
    callback(prisma),
  );
  prisma.user.findUniqueOrThrow.mockResolvedValue({ ...baseUser, profile });
  return prisma;
}

function buildService(prisma: ReturnType<typeof buildPrisma>) {
  return new IdentityService(prisma as never, { sendOtp: vi.fn() } as never);
}

const storedProfile = {
  userId: "user-1",
  avatarUrl: null,
  city: "Luanda",
  neighborhood: "Talatona",
  locationConsentAt: new Date("2026-11-25T09:00:00.000Z"),
  locationSource: "device",
  locationRevokedAt: null,
  updatedAt: new Date("2026-11-25T09:00:00.000Z"),
};

describe("privacy of profile changes", () => {
  it("audits a phone change without storing the full number", async () => {
    const prisma = buildPrisma(null);
    const service = buildService(prisma);

    await service.updateProfile("user-1", { phone: "+244924000222" });

    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "user-1",
        action: "profile.phone_changed",
        entityType: "user",
        entityId: "user-1",
        metadata: { from: "+244***11", to: "+244***22" },
      },
    });
  });

  it("records the consent date and source when a location is saved", async () => {
    const prisma = buildPrisma(null);
    const service = buildService(prisma);

    await service.updateProfile("user-1", {
      city: "Luanda",
      neighborhood: "Talatona",
      locationSource: "device",
    });

    expect(prisma.userProfile.upsert).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      create: {
        userId: "user-1",
        city: "Luanda",
        neighborhood: "Talatona",
        locationConsentAt: expect.any(Date),
        locationSource: "device",
        locationRevokedAt: null,
      },
      update: {
        city: "Luanda",
        neighborhood: "Talatona",
        locationConsentAt: expect.any(Date),
        locationSource: "device",
        locationRevokedAt: null,
      },
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "user-1",
        action: "location.updated",
        entityType: "user_profile",
        entityId: "user-1",
        metadata: { city: "Luanda", neighborhood: "Talatona", source: "device" },
      },
    });
  });

  it("revoking the consent clears the saved location and audits it", async () => {
    const prisma = buildPrisma(storedProfile);
    const service = buildService(prisma);

    await service.updateProfile("user-1", { city: null, neighborhood: null });

    expect(prisma.userProfile.upsert).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      create: {
        userId: "user-1",
        city: null,
        neighborhood: null,
        locationConsentAt: null,
        locationSource: null,
        locationRevokedAt: expect.any(Date),
      },
      update: {
        city: null,
        neighborhood: null,
        locationConsentAt: null,
        locationSource: null,
        locationRevokedAt: expect.any(Date),
      },
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "user-1",
        action: "location.revoked",
        entityType: "user_profile",
        entityId: "user-1",
        metadata: { source: "device" },
      },
    });
  });

  it("does not write audit rows for a no-op profile update", async () => {
    const prisma = buildPrisma(storedProfile);
    const service = buildService(prisma);

    await service.updateProfile("user-1", { fullName: "Ana Manuel" });

    expect(prisma.auditLog.create).not.toHaveBeenCalled();
    expect(prisma.userProfile.upsert).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      create: { userId: "user-1" },
      update: {},
    });
  });
});
