import { Injectable, Inject } from "@nestjs/common";
import { z } from "zod";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { AuthUser } from "../../common/auth.guard";

export const updateRoleSchema = z.object({ role: z.enum(["customer", "provider", "organization_admin", "admin"]) });
export const reviewVerificationSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  note: z.string().max(500).optional(),
});
export const updateTicketSchema = z.object({ status: z.enum(["open", "in_progress", "resolved", "closed"]) });

@Injectable()
export class AdminService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async overview() {
    const [users, providers, bookings, requests, revenue, reviews] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.provider.count(),
      this.prisma.booking.count(),
      this.prisma.serviceRequest.count(),
      this.prisma.commissionRecord.aggregate({ _sum: { amountKz: true } }),
      this.prisma.review.aggregate({ _avg: { rating: true } }),
    ]);
    return {
      users,
      providers,
      bookings,
      requests,
      commissionKz: Number(revenue._sum.amountKz ?? 0),
      averageRating: Number((reviews._avg.rating ?? 0).toFixed(1)),
      verifiedProviders: await this.prisma.provider.count({ where: { isVerified: true } }),
    };
  }

  users() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isVerified: true,
        createdAt: true,
        provider: { select: { id: true, displayName: true, isVerified: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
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

  pendingVerifications() {
    return this.prisma.providerVerification.findMany({
      where: { status: "pending" },
      include: { provider: { select: { id: true, displayName: true, user: { select: { email: true } } } } },
      orderBy: { createdAt: "asc" },
    });
  }

  async reviewVerification(actor: AuthUser, id: string, status: string, note?: string) {
    const verification = await this.prisma.providerVerification.findUnique({ where: { id } });
    if (!verification) throw Errors.notFound("Verificação");
    await this.prisma.$transaction(async (tx) => {
      await tx.providerVerification.update({
        where: { id },
        data: { status, reviewedBy: actor.id, reviewedAt: new Date() },
      });
      if (status === "approved") {
        await tx.provider.update({ where: { id: verification.providerId }, data: { isVerified: true } });
      }
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: `verification.${status}`,
          entityType: "provider_verification",
          entityId: id,
          metadata: note ? { note } : undefined,
        },
      });
    });
    return { id, status };
  }

  bookings() {
    return this.prisma.booking.findMany({
      include: {
        customer: { select: { fullName: true, email: true } },
        provider: { select: { displayName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }

  audit(limit = 100) {
    return this.prisma.auditLog.findMany({
      include: { actor: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  supportTickets() {
    return this.prisma.supportTicket.findMany({
      include: { user: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }

  updateTicket(id: string, status: string) {
    return this.prisma.supportTicket.update({ where: { id }, data: { status } });
  }

  async commissions() {
    const records = await this.prisma.commissionRecord.findMany({
      include: { booking: { select: { reference: true, startsAt: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return records.map((record) => ({
      ...record,
      rate: Number(record.rate),
      amountKz: Number(record.amountKz),
      providerPayoutKz: Number(record.providerPayoutKz),
    }));
  }
}
