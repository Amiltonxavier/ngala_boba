import { Injectable, Inject } from "@nestjs/common";
import { z } from "zod";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { AuthUser } from "../../common/auth.guard";
import { findPage, PaginationQuery } from "../../common/pagination";

export const updateRoleSchema = z.object({ role: z.enum(["customer", "provider", "admin"]) }).strict();
export const reviewVerificationSchema = z
  .object({
    status: z.enum(["approved", "rejected"]),
    note: z.string().trim().min(3).max(500).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.status === "rejected" && !value.note) {
      ctx.addIssue({
        code: "custom",
        path: ["note"],
        message: "Indica o motivo da rejeição.",
      });
    }
  });

@Injectable()
export class AdminService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async overview() {
    const [users, providers, bookings, requests, reviews] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.provider.count(),
      this.prisma.booking.count(),
      this.prisma.serviceRequest.count(),
      this.prisma.review.aggregate({ _avg: { rating: true } }),
    ]);
    return {
      users,
      providers,
      bookings,
      requests,
      averageRating: Number((reviews._avg.rating ?? 0).toFixed(1)),
      verifiedProviders: await this.prisma.provider.count({ where: { isVerified: true } }),
    };
  }

  users(pagination: PaginationQuery) {
    return findPage(
      pagination,
      (args) =>
        this.prisma.user.findMany({
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            isVerified: true,
            createdAt: true,
            provider: { select: { id: true, displayName: true, isVerified: true } },
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.user.count(),
    );
  }

  async updateRole(actor: AuthUser, userId: string, role: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw Errors.notFound("Utilizador");
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.user.update({ where: { id: userId }, data: { role } });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "user.role_changed",
          entityType: "user",
          entityId: userId,
          metadata: { from: user.role, to: role },
        },
      });
      return result;
    });
    return { id: updated.id, role: updated.role };
  }

  pendingVerifications(pagination: PaginationQuery) {
    return findPage(
      pagination,
      (args) =>
        this.prisma.providerVerification.findMany({
          where: { status: "pending" },
          include: { provider: { select: { id: true, displayName: true, user: { select: { email: true } } } } },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          ...args,
        }),
      () => this.prisma.providerVerification.count({ where: { status: "pending" } }),
    );
  }

  async reviewVerification(actor: AuthUser, id: string, status: string, note?: string) {
    const verification = await this.prisma.providerVerification.findUnique({
      where: { id },
      include: { provider: { select: { id: true, userId: true } } },
    });
    if (!verification) throw Errors.notFound("Verificação");
    if (verification.status !== "pending") throw Errors.verificationAlreadyReviewed();

    const rejectionReason = status === "rejected" ? note!.trim() : null;
    await this.prisma.$transaction(async (tx) => {
      await tx.providerVerification.update({
        where: { id },
        data: {
          status,
          reviewedBy: actor.id,
          reviewedAt: new Date(),
          rejectionReason,
        },
      });
      await tx.provider.update({
        where: { id: verification.providerId },
        data: { isVerified: status === "approved" },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: `verification.${status}`,
          entityType: "provider_verification",
          entityId: id,
          metadata: { providerId: verification.providerId, note: rejectionReason },
        },
      });
      await tx.notification.create({
        data: {
          userId: verification.provider.userId,
          type: status === "approved" ? "verification_approved" : "verification_rejected",
          title: status === "approved" ? "Verificação aprovada" : "Verificação rejeitada",
          body:
            status === "approved"
              ? "O teu perfil profissional foi verificado e já aparece nas pesquisas."
              : `O teu processo de verificação foi rejeitado: ${rejectionReason}`,
          data: { verificationId: id, providerId: verification.providerId },
          deliveries: { create: [{ channel: "database" }] },
        },
      });
    });
    return { id, status, rejectionReason };
  }

  bookings(pagination: PaginationQuery) {
    return findPage(
      pagination,
      (args) =>
        this.prisma.booking.findMany({
          include: {
            customer: { select: { fullName: true, email: true } },
            provider: { select: { displayName: true } },
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.booking.count(),
    );
  }

  audit(pagination: PaginationQuery) {
    return findPage(
      pagination,
      (args) =>
        this.prisma.auditLog.findMany({
          include: { actor: { select: { fullName: true, email: true } } },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.auditLog.count(),
    );
  }

}
