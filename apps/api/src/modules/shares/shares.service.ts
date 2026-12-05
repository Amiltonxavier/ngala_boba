import { createHash, randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { CreateShareLinkInput, ShareKind } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { AuthUser } from "../../common/auth.guard";
import { Errors } from "../../common/errors";
import { env } from "../../config/env";
import type { PublicShareView } from "./share-page";

const TTL_DAYS: Record<ShareKind, number> = { provider: 30, request: 14 };
const MAX_ACTIVE_LINKS_PER_TARGET = 5;
const MAX_LINKS_PER_DAY = 20;

export type PublicShareResult =
  | { status: "ok"; share: PublicShareView }
  | { status: "not_found" }
  | { status: "unavailable" };

function hashShareToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function shareBaseUrl(): string {
  return env.PUBLIC_SHARE_BASE_URL.replace(/\/$/, "");
}

@Injectable()
export class SharesService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async create(user: AuthUser, input: CreateShareLinkInput) {
    await this.authorizeTarget(user, input.kind, input.targetId);

    const created = await this.prisma.$transaction(async (tx) => {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const recentCount = await tx.shareLink.count({
        where: { ownerId: user.id, createdAt: { gte: since } },
      });
      if (recentCount >= MAX_LINKS_PER_DAY) throw Errors.shareLimitReached();

      // Keep at most five active links per target: revoke the oldest ones first.
      const active = await tx.shareLink.findMany({
        where: {
          ownerId: user.id,
          kind: input.kind,
          targetId: input.targetId,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true },
      });
      const excess = active.slice(0, Math.max(0, active.length - MAX_ACTIVE_LINKS_PER_TARGET + 1));
      if (excess.length) {
        await tx.shareLink.updateMany({
          where: { id: { in: excess.map((link) => link.id) } },
          data: { revokedAt: new Date() },
        });
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action: "share_link.revoked",
            entityType: "share_link",
            entityId: excess[0].id,
            metadata: { kind: input.kind, targetId: input.targetId, automatic: true, count: excess.length },
          },
        });
      }

      const token = randomBytes(24).toString("base64url");
      const expiresAt = new Date(Date.now() + TTL_DAYS[input.kind] * 24 * 60 * 60 * 1000);
      const link = await tx.shareLink.create({
        data: {
          ownerId: user.id,
          kind: input.kind,
          targetId: input.targetId,
          tokenHash: hashShareToken(token),
          expiresAt,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "share_link.created",
          entityType: "share_link",
          entityId: link.id,
          metadata: { kind: input.kind, targetId: input.targetId },
        },
      });
      return { link, token };
    });

    return {
      id: created.link.id,
      kind: created.link.kind as ShareKind,
      targetId: created.link.targetId,
      url: `${shareBaseUrl()}/s/${created.token}`,
      expiresAt: created.link.expiresAt,
      createdAt: created.link.createdAt,
    };
  }

  async list(user: AuthUser, kind: ShareKind, targetId: string) {
    await this.authorizeTarget(user, kind, targetId);
    const links = await this.prisma.shareLink.findMany({
      where: {
        ownerId: user.id,
        kind,
        targetId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, kind: true, targetId: true, expiresAt: true, createdAt: true },
    });
    return links.map((link) => ({ ...link, kind: link.kind as ShareKind }));
  }

  async revoke(user: AuthUser, id: string) {
    const link = await this.prisma.shareLink.findUnique({ where: { id } });
    if (!link) throw Errors.notFound("Link de partilha");
    if (link.ownerId !== user.id) throw Errors.forbidden();
    if (link.revokedAt) return { id: link.id, revokedAt: link.revokedAt };

    const revokedAt = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.shareLink.update({ where: { id }, data: { revokedAt } });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "share_link.revoked",
          entityType: "share_link",
          entityId: id,
          metadata: { kind: link.kind, targetId: link.targetId },
        },
      });
    });
    return { id, revokedAt };
  }

  /**
   * Resolves an opaque token to the public view. Revoked and expired links are
   * deliberately indistinguishable from a target that stopped being public.
   */
  async resolvePublic(token: string): Promise<PublicShareResult> {
    const link = await this.prisma.shareLink.findUnique({
      where: { tokenHash: hashShareToken(token) },
    });
    if (!link) return { status: "not_found" };
    if (link.revokedAt || link.expiresAt <= new Date()) return { status: "unavailable" };

    if (link.kind === "provider") {
      const provider = await this.prisma.provider.findUnique({
        where: { id: link.targetId },
        include: {
          user: { select: { isVerified: true } },
          categories: { include: { category: { select: { name: true } } } },
          services: {
            where: {
              isActive: true,
              organizationId: null,
              category: { isActive: true },
            },
            orderBy: { name: "asc" },
            select: { name: true, priceKz: true, durationMinutes: true },
          },
          reviews: { select: { rating: true } },
        },
      });
      if (!provider || !provider.isVerified || !provider.user.isVerified) {
        return { status: "unavailable" };
      }
      const rating = provider.reviews.length
        ? Number(
            (provider.reviews.reduce((sum, review) => sum + review.rating, 0) / provider.reviews.length).toFixed(1),
          )
        : null;

      return {
        status: "ok",
        share: {
          kind: "provider",
          expiresAt: link.expiresAt,
          appUrl: `ngalaboba://client/c11?providerId=${encodeURIComponent(provider.id)}`,
          provider: {
            displayName: provider.displayName,
            photoUrl: provider.photoUrl,
            bio: provider.bio,
            city: provider.city,
            neighborhood: provider.neighborhood,
            rating,
            reviewCount: provider.reviews.length,
            categories: provider.categories.map((item) => item.category.name),
            services: provider.services.map((service) => ({
              name: service.name,
              priceKz: Number(service.priceKz),
              durationMinutes: service.durationMinutes,
            })),
          },
        },
      };
    }

    const request = await this.prisma.serviceRequest.findUnique({
      where: { id: link.targetId },
      include: { category: { select: { name: true } } },
    });
    if (!request) return { status: "unavailable" };

    return {
      status: "ok",
      share: {
        kind: "request",
        expiresAt: link.expiresAt,
        appUrl: `ngalaboba://client/c23?requestId=${encodeURIComponent(request.id)}`,
        request: {
          title: request.title,
          description: request.description,
          desiredDate: request.desiredDate.toISOString().slice(0, 10),
          city: request.city,
          neighborhood: request.neighborhood,
          categoryName: request.category.name,
          photoUrl: request.photoUrl,
        },
      },
    };
  }

  /**
   * A verified provider profile is public: any authenticated account may share
   * it. Requests stay restricted to their owner. Listing/revoking links is
   * still scoped to `ownerId` in the queries below, so sharing another
   * provider never exposes that provider's links.
   */
  private async authorizeTarget(user: AuthUser, kind: ShareKind, targetId: string) {
    if (kind === "provider") {
      const provider = await this.prisma.provider.findUnique({
        where: { id: targetId },
        include: { user: { select: { isVerified: true } } },
      });
      if (!provider) throw Errors.notFound("Profissional");
      if (!provider.isVerified || !provider.user.isVerified) {
        throw Errors.shareTargetUnavailable();
      }
      return;
    }

    const request = await this.prisma.serviceRequest.findUnique({
      where: { id: targetId },
      select: { customerId: true },
    });
    if (!request) throw Errors.notFound("Pedido");
    if (request.customerId !== user.id) throw Errors.forbidden();
  }
}
