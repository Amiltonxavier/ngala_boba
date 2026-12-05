import { describe, expect, it, vi } from "vitest";
import { SharesService } from "../src/modules/shares/shares.service";
import type { AuthUser } from "../src/common/auth.guard";

const customer: AuthUser = {
  id: "customer-1",
  email: "cliente@exemplo.ao",
  fullName: "Cliente",
  role: "customer",
  isVerified: true,
} as AuthUser;

const verifiedProvider = {
  id: "provider-1",
  userId: "provider-owner",
  isVerified: true,
  user: { isVerified: true },
};

function buildPrisma() {
  const prisma = {
    shareLink: {
      count: vi.fn(async () => 0),
      findMany: vi.fn<() => Promise<unknown[]>>(async () => []),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "link-1",
        createdAt: new Date("2026-12-05T10:00:00.000Z"),
        ...data,
      })),
      updateMany: vi.fn(async () => ({ count: 0 })),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "link-1",
        ...data,
      })),
      findUnique: vi.fn<() => Promise<unknown>>(async () => null),
    },
    auditLog: { create: vi.fn(async () => undefined) },
    provider: { findUnique: vi.fn<() => Promise<unknown>>(async () => verifiedProvider) },
    serviceRequest: { findUnique: vi.fn<() => Promise<unknown>>(async () => null) },
    $transaction: vi.fn(),
  };
  prisma.$transaction.mockImplementation(async (callback: (tx: typeof prisma) => unknown) =>
    callback(prisma),
  );
  return prisma;
}

function buildService(prisma: ReturnType<typeof buildPrisma>) {
  return new SharesService(prisma as never);
}

describe("share links authorization", () => {
  it("lets an authenticated customer share another owner's verified provider", async () => {
    const prisma = buildPrisma();
    const service = buildService(prisma);

    const result = await service.create(customer, { kind: "provider", targetId: "provider-1" });

    expect(result.url).toContain("/s/");
    expect(prisma.shareLink.create).toHaveBeenCalledOnce();
    expect(prisma.shareLink.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ ownerId: "customer-1", kind: "provider", targetId: "provider-1" }),
      }),
    );
  });

  it("refuses to share another customer's request", async () => {
    const prisma = buildPrisma();
    prisma.serviceRequest.findUnique.mockResolvedValue({ customerId: "someone-else" });
    const service = buildService(prisma);

    await expect(service.create(customer, { kind: "request", targetId: "request-1" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    expect(prisma.shareLink.create).not.toHaveBeenCalled();
  });

  it("returns a specific error for a provider that is not public instead of a generic 403", async () => {
    const prisma = buildPrisma();
    prisma.provider.findUnique.mockResolvedValue({
      ...verifiedProvider,
      user: { isVerified: false },
    });
    const service = buildService(prisma);

    await expect(service.create(customer, { kind: "provider", targetId: "provider-1" })).rejects.toMatchObject({
      code: "SHARE_TARGET_UNAVAILABLE",
    });
  });

  it("lets a provider share its own profile", async () => {
    const prisma = buildPrisma();
    const service = buildService(prisma);

    await expect(
      service.create(
        { ...customer, id: "provider-owner", role: "provider" },
        { kind: "provider", targetId: "provider-1" },
      ),
    ).resolves.toMatchObject({ kind: "provider" });
  });
});

describe("share link limits", () => {
  it("revokes the oldest active link when the target already has five", async () => {
    const prisma = buildPrisma();
    prisma.shareLink.findMany.mockResolvedValue([
      { id: "old-1" },
      { id: "old-2" },
      { id: "old-3" },
      { id: "old-4" },
      { id: "old-5" },
    ]);
    const service = buildService(prisma);

    await service.create(customer, { kind: "provider", targetId: "provider-1" });

    expect(prisma.shareLink.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["old-1"] } },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it("blocks a user that already created twenty links today", async () => {
    const prisma = buildPrisma();
    prisma.shareLink.count.mockResolvedValue(20);
    const service = buildService(prisma);

    await expect(service.create(customer, { kind: "provider", targetId: "provider-1" })).rejects.toMatchObject({
      code: "SHARE_LINK_LIMIT_REACHED",
    });
    expect(prisma.shareLink.create).not.toHaveBeenCalled();
  });

  it("lists only the links owned by the authenticated user", async () => {
    const prisma = buildPrisma();
    const service = buildService(prisma);

    await service.list(customer, "provider", "provider-1");

    expect(prisma.shareLink.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ ownerId: "customer-1" }),
      }),
    );
  });
});

describe("public share privacy", () => {
  it("does not expose phone, e-mail or exact coordinates on the public provider view", async () => {
    const prisma = buildPrisma();
    prisma.shareLink.findUnique.mockResolvedValue({
      id: "link-1",
      kind: "provider",
      targetId: "provider-1",
      revokedAt: null,
      expiresAt: new Date("2026-12-30T10:00:00.000Z"),
    });
    prisma.provider.findUnique.mockResolvedValue({
      ...verifiedProvider,
      displayName: "Ana Manuel",
      photoUrl: null,
      bio: "Tranças",
      city: "Luanda",
      neighborhood: "Talatona",
      latitude: -8.91,
      longitude: 13.18,
      phone: "+244923000111",
      email: "ana@exemplo.ao",
      categories: [{ category: { name: "Cabeleireiro" } }],
      services: [{ name: "Box braids", priceKz: 18000, durationMinutes: 120 }],
      reviews: [{ rating: 5 }],
    });
    const service = buildService(prisma);

    const result = await service.resolvePublic("token");
    expect(result.status).toBe("ok");
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain("+244");
    expect(serialized).not.toContain("@exemplo.ao");
    expect(serialized).not.toContain("latitude");
    expect(serialized).not.toContain("-8.91");
  });
});
