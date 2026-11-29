import { Injectable, Inject } from "@nestjs/common";
import { z } from "zod";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { AuthUser } from "../../common/auth.guard";
import { CreateCategoryInput, UpdateCategoryInput } from "@ngala/contracts";
import { NotificationsService } from "../notifications/notifications.service";
import { findPage, PaginationQuery } from "../../common/pagination";

export const moderateServiceSchema = z.object({ isActive: z.boolean() }).strict();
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
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
  ) {}

  async overview() {
    const [users, providers, bookings, requests, reviews, pendingVerifications] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.provider.count(),
      this.prisma.booking.count(),
      this.prisma.serviceRequest.count(),
      this.prisma.review.aggregate({ _avg: { rating: true } }),
      this.prisma.providerVerification.count({ where: { status: "pending" } }),
    ]);
    return {
      users,
      providers,
      bookings,
      requests,
      averageRating: Number((reviews._avg.rating ?? 0).toFixed(1)),
      verifiedProviders: await this.prisma.provider.count({ where: { isVerified: true } }),
      pendingVerifications,
    };
  }

  users(filters: { q?: string; role?: string }, pagination: PaginationQuery) {
    const where = {
      ...(filters.role ? { role: filters.role } : {}),
      ...(filters.q
        ? {
            OR: [
              { fullName: { contains: filters.q, mode: "insensitive" as const } },
              { email: { contains: filters.q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };
    return findPage(
      pagination,
      (args) =>
        this.prisma.user.findMany({
          where,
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
      () => this.prisma.user.count({ where }),
    );
  }

  async verification(id: string) {
    const verification = await this.prisma.providerVerification.findUnique({
      where: { id },
      include: {
        provider: {
          select: { id: true, displayName: true, user: { select: { email: true, fullName: true } } },
        },
      },
    });
    if (!verification) throw Errors.notFound("Verificação");
    const { provider, ...rest } = verification;
    return {
      ...rest,
      provider: { id: provider.id, displayName: provider.displayName, email: provider.user.email, fullName: provider.user.fullName },
    };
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
    ).then((page) => ({
      items: page.items.map(({ provider, ...verification }) => ({
        ...verification,
        provider: { id: provider.id, displayName: provider.displayName, email: provider.user.email },
      })),
      meta: page.meta,
    }));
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
      await this.notifications.notify(tx, {
        userId: verification.provider.userId,
        actorId: actor.id,
        type: status === "approved" ? "verification_approved" : "verification_rejected",
        title: status === "approved" ? "Verificação aprovada" : "Verificação rejeitada",
        body:
          status === "approved"
            ? "O teu perfil profissional foi verificado e já aparece nas pesquisas."
            : `O teu processo de verificação foi rejeitado: ${rejectionReason}`,
        data: { verificationId: id, providerId: verification.providerId },
        dedupeKey: `verification_${status}:${id}:${verification.provider.userId}`,
      });
    });
    return { id, status, rejectionReason };
  }

  categories(pagination: PaginationQuery) {
    return findPage(
      pagination,
      (args) =>
        this.prisma.category.findMany({
          include: { _count: { select: { services: true } } },
          orderBy: [{ name: "asc" }, { id: "asc" }],
          ...args,
        }),
      () => this.prisma.category.count(),
    );
  }

  async createCategory(actor: AuthUser, input: CreateCategoryInput) {
    return this.prisma.$transaction(async (tx) => {
      const category = await tx.category.create({
        data: {
          name: input.name,
          slug: input.slug,
          parentId: input.parentId,
          icon: input.icon,
          isActive: input.isActive ?? true,
        },
        include: { _count: { select: { services: true } } },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "category.created",
          entityType: "category",
          entityId: category.id,
          metadata: { name: category.name, slug: category.slug, isActive: category.isActive },
        },
      });
      return category;
    });
  }

  services(
    filters: { q?: string; categoryId?: string; status?: "active" | "inactive" | "all" },
    pagination: PaginationQuery,
  ) {
    const where = {
      ...(filters.status === "active" ? { isActive: true } : {}),
      ...(filters.status === "inactive" ? { isActive: false } : {}),
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.q
        ? {
            OR: [
              { name: { contains: filters.q, mode: "insensitive" as const } },
              { provider: { displayName: { contains: filters.q, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };
    return findPage(
      pagination,
      (args) =>
        this.prisma.service.findMany({
          where,
          include: {
            category: { select: { id: true, name: true } },
            provider: { select: { id: true, displayName: true } },
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.service.count({ where }),
    );
  }

  requests(filters: { status?: string }, pagination: PaginationQuery) {
    const where = filters.status ? { status: filters.status } : {};
    return findPage(
      pagination,
      (args) =>
        this.prisma.serviceRequest.findMany({
          where,
          include: {
            category: { select: { id: true, name: true, slug: true } },
            customer: { select: { fullName: true, email: true } },
            _count: { select: { proposals: true } },
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.serviceRequest.count({ where }),
    ).then((page) => ({
      items: page.items.map(({ _count, ...request }) => ({
        ...request,
        desiredDate: request.desiredDate.toISOString().slice(0, 10),
        proposalCount: _count.proposals,
      })),
      meta: page.meta,
    }));
  }

  async updateCategory(actor: AuthUser, id: string, input: UpdateCategoryInput) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw Errors.notFound("Categoria");

    const data = {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    };

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.category.update({ where: { id }, data });
      let affectedChildren = 0;
      if (input.isActive !== undefined) {
        const children = await tx.category.updateMany({
          where: { parentId: id },
          data: { isActive: input.isActive },
        });
        affectedChildren = children.count;
      }
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "category.updated",
          entityType: "category",
          entityId: id,
          metadata: {
            changes: input,
            isActive: { from: category.isActive, to: updated.isActive },
            affectedChildren,
          },
        },
      });
      return updated;
    });
  }

  async moderateService(actor: AuthUser, id: string, isActive: boolean) {
    const service = await this.prisma.service.findUnique({
      where: { id },
      select: { id: true, name: true, isActive: true },
    });
    if (!service) throw Errors.notFound("Serviço");

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.service.update({ where: { id }, data: { isActive } });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "service.moderated",
          entityType: "service",
          entityId: id,
          metadata: { name: service.name, from: service.isActive, to: isActive },
        },
      });
      return result;
    });
    return {
      id: updated.id,
      name: updated.name,
      isActive: updated.isActive,
      priceKz: Number(updated.priceKz),
      durationMinutes: updated.durationMinutes,
    };
  }

  async operationsReport() {
    const [bookingsByStatus, completedBookings, agreedValue, paidValue, approvedProviders, pendingVerifications, requests, openRequests, proposals, acceptedProposals] =
      await Promise.all([
        this.prisma.booking.groupBy({ by: ["status"], _count: { _all: true } }),
        this.prisma.booking.count({ where: { status: "completed" } }),
        this.prisma.booking.aggregate({
          _sum: { totalKz: true },
          where: { status: { notIn: ["cancelled", "expired"] } },
        }),
        this.prisma.payment.aggregate({ _sum: { amountKz: true }, where: { status: "paid" } }),
        this.prisma.provider.count({ where: { isVerified: true } }),
        this.prisma.providerVerification.count({ where: { status: "pending" } }),
        this.prisma.serviceRequest.count(),
        this.prisma.serviceRequest.count({ where: { status: "open" } }),
        this.prisma.proposal.count(),
        this.prisma.proposal.count({ where: { status: "accepted" } }),
      ]);

    return {
      bookingsByStatus: bookingsByStatus
        .map((row) => ({ status: row.status, count: row._count._all }))
        .sort((a, b) => a.status.localeCompare(b.status)),
      completedBookings,
      agreedValueKz: Number(agreedValue._sum.totalKz ?? 0),
      paidValueKz: Number(paidValue._sum.amountKz ?? 0),
      providers: { approved: approvedProviders, pendingVerification: pendingVerifications },
      requests: { total: requests, open: openRequests },
      proposals: { total: proposals, accepted: acceptedProposals },
    };
  }

  bookings(filters: { status?: string }, pagination: PaginationQuery) {
    const where = filters.status ? { status: filters.status } : {};
    return findPage(
      pagination,
      (args) =>
        this.prisma.booking.findMany({
          where,
          include: {
            customer: { select: { fullName: true, email: true } },
            provider: { select: { displayName: true } },
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.booking.count({ where }),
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
