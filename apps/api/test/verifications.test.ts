import { describe, expect, it, vi } from "vitest";
import { AdminService, reviewVerificationSchema } from "../src/modules/admin/admin.service";
import { ProvidersService } from "../src/modules/providers/providers.service";
import { NotificationsService } from "../src/modules/notifications/notifications.service";

function buildPrisma() {
  const prisma = {
    provider: {
      findUnique: vi.fn(),
      update: vi.fn(async () => undefined),
    },
    providerVerification: {
      findFirst: vi.fn<() => Promise<unknown>>(async () => null),
      findUnique: vi.fn<() => Promise<unknown>>(),
      findMany: vi.fn<() => Promise<unknown>>(async () => []),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "verification-1",
        reviewedAt: null,
        rejectionReason: null,
        createdAt: new Date("2026-11-26T10:00:00.000Z"),
        ...data,
      })),
      update: vi.fn(async () => undefined),
    },
    auditLog: { create: vi.fn(async () => undefined) },
    notification: { create: vi.fn(async () => undefined) },
    $transaction: vi.fn(),
  };
  prisma.$transaction.mockImplementation(async (callback: (tx: typeof prisma) => unknown) => callback(prisma));
  return prisma;
}

function buildProviders() {
  const prisma = buildPrisma();
  const files = { assertOwnedUrl: vi.fn(async () => ({ id: "file-1" })) };
  const service = new ProvidersService(prisma as never, files as never);
  const provider = { id: "provider-1", userId: "user-owner" };
  return { service, prisma, files, provider };
}

const document = { documentType: "id" as const, documentUrl: "http://localhost:3000/uploads/files/2026/11/doc.png" };

describe("ProvidersService verifications", () => {
  it("creates a pending verification for the provider owner", async () => {
    const { service, prisma, files, provider } = buildProviders();
    prisma.provider.findUnique.mockResolvedValue(provider);

    const result = await service.submitVerification("user-owner", provider.id, document);

    expect(files.assertOwnedUrl).toHaveBeenCalledWith("user-owner", document.documentUrl);
    expect(prisma.providerVerification.create).toHaveBeenCalledWith({
      data: {
        providerId: provider.id,
        documentType: "id",
        documentUrl: document.documentUrl,
        status: "pending",
      },
    });
    expect(result).toMatchObject({ id: "verification-1", status: "pending", rejectionReason: null });
  });

  it("rejects a different owner with 403", async () => {
    const { service, prisma, provider } = buildProviders();
    prisma.provider.findUnique.mockResolvedValue(provider);

    await expect(service.submitVerification("user-other", provider.id, document)).rejects.toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    });
    expect(prisma.providerVerification.create).not.toHaveBeenCalled();
  });

  it("rejects a second pending verification with 409", async () => {
    const { service, prisma, provider } = buildProviders();
    prisma.provider.findUnique.mockResolvedValue(provider);
    prisma.providerVerification.findFirst.mockResolvedValue({ id: "existing" });

    await expect(service.submitVerification("user-owner", provider.id, document)).rejects.toMatchObject({
      code: "VERIFICATION_ALREADY_PENDING",
      status: 409,
    });
    expect(prisma.providerVerification.create).not.toHaveBeenCalled();
  });

  it("rejects a document uploaded by another user", async () => {
    const { service, prisma, files, provider } = buildProviders();
    prisma.provider.findUnique.mockResolvedValue(provider);
    files.assertOwnedUrl.mockRejectedValue(
      Object.assign(new Error("not owned"), { code: "FILE_NOT_OWNED", status: 403 }),
    );

    await expect(service.submitVerification("user-owner", provider.id, document)).rejects.toMatchObject({
      code: "FILE_NOT_OWNED",
    });
    expect(prisma.providerVerification.create).not.toHaveBeenCalled();
  });

  it("lists the provider history including the rejection reason", async () => {
    const { service, prisma, provider } = buildProviders();
    prisma.provider.findUnique.mockResolvedValue(provider);
    prisma.providerVerification.findMany.mockResolvedValue([
      {
        id: "verification-2",
        providerId: provider.id,
        documentType: "passport",
        documentUrl: "http://localhost:3000/uploads/files/2026/11/doc2.png",
        status: "rejected",
        rejectionReason: "Documento ilegível.",
        reviewedAt: new Date("2026-11-26T12:00:00.000Z"),
        createdAt: new Date("2026-11-26T11:00:00.000Z"),
      },
    ]);

    await expect(service.listVerifications("user-owner", provider.id)).resolves.toEqual([
      expect.objectContaining({ status: "rejected", rejectionReason: "Documento ilegível." }),
    ]);
    await expect(service.listVerifications("user-other", provider.id)).rejects.toMatchObject({ status: 403 });
  });
});

describe("AdminService verification review", () => {
  function build(verificationStatus = "pending") {
    const prisma = buildPrisma();
    const service = new AdminService(prisma as never, new NotificationsService(prisma as never));
    prisma.providerVerification.findUnique.mockResolvedValue({
      id: "verification-1",
      providerId: "provider-1",
      status: verificationStatus,
      provider: { id: "provider-1", userId: "user-owner" },
    });
    const actor = { id: "admin-1", email: "admin@ngalaboba.ao", fullName: "Admin", role: "admin", isVerified: true };
    return { service, prisma, actor };
  }

  it("approves the provider, audits and notifies it", async () => {
    const { service, prisma, actor } = build();

    const result = await service.reviewVerification(actor, "verification-1", "approved");

    expect(prisma.providerVerification.update).toHaveBeenCalledWith({
      where: { id: "verification-1" },
      data: expect.objectContaining({ status: "approved", reviewedBy: "admin-1", rejectionReason: null }),
    });
    expect(prisma.provider.update).toHaveBeenCalledWith({
      where: { id: "provider-1" },
      data: { isVerified: true },
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "verification.approved", entityId: "verification-1" }),
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-owner",
        type: "verification_approved",
        deliveries: { create: [{ channel: "database" }] },
      }),
    });
    expect(result).toEqual({ id: "verification-1", status: "approved", rejectionReason: null });
  });

  it("rejects with a reason, keeps the provider hidden and notifies it", async () => {
    const { service, prisma, actor } = build();

    const result = await service.reviewVerification(actor, "verification-1", "rejected", "Documento ilegível.");

    expect(prisma.providerVerification.update).toHaveBeenCalledWith({
      where: { id: "verification-1" },
      data: expect.objectContaining({ status: "rejected", rejectionReason: "Documento ilegível." }),
    });
    expect(prisma.provider.update).toHaveBeenCalledWith({
      where: { id: "provider-1" },
      data: { isVerified: false },
    });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: "verification_rejected",
        body: expect.stringContaining("Documento ilegível."),
      }),
    });
    expect(result).toMatchObject({ status: "rejected", rejectionReason: "Documento ilegível." });
  });

  it("does not review a process twice", async () => {
    const { service, prisma, actor } = build("approved");

    await expect(service.reviewVerification(actor, "verification-1", "rejected", "motivo")).rejects.toMatchObject({
      code: "VERIFICATION_ALREADY_REVIEWED",
      status: 409,
    });
    expect(prisma.providerVerification.update).not.toHaveBeenCalled();
  });

  it("requires a reason when rejecting", () => {
    expect(reviewVerificationSchema.safeParse({ status: "rejected" }).success).toBe(false);
    expect(reviewVerificationSchema.safeParse({ status: "rejected", note: "  " }).success).toBe(false);
    expect(reviewVerificationSchema.safeParse({ status: "rejected", note: "Ilegível" }).success).toBe(true);
    expect(reviewVerificationSchema.safeParse({ status: "approved" }).success).toBe(true);
  });
});
