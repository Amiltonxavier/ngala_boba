import { Injectable, Inject } from "@nestjs/common";
import { CreateProposalInput, CreateServiceRequestInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { AuthUser } from "../../common/auth.guard";
import {
  DateIdCursor,
  DateIdPaginationQuery,
  dateIdCursorWhere,
  decodeDateIdCursor,
  encodeDateIdCursor,
  findPage,
  isUuid,
  PaginationQuery,
} from "../../common/pagination";
import {
  findAreaCoordinates,
  isAvailableOnDate,
  isCoveredByProvider,
  providerDistanceToAreaKm,
} from "../../common/booking-availability";
import { BookingsService } from "../bookings/bookings.service";
import { NotificationsService } from "../notifications/notifications.service";
import { FilesService } from "../files/files.service";

const proposalInclude = {
  provider: {
    select: {
      id: true,
      displayName: true,
      isVerified: true,
      photoUrl: true,
      reviews: { select: { rating: true } },
    },
  },
} as const;

type ProposalRow = {
  priceKz: unknown;
  travelKz: unknown;
  [key: string]: unknown;
};

function serializeProposal<T extends ProposalRow>(proposal: T) {
  return { ...proposal, priceKz: Number(proposal.priceKz), travelKz: Number(proposal.travelKz) };
}

const requestImagesInclude = {
  images: {
    orderBy: { position: "asc" as const },
    include: { file: { select: { id: true, url: true } } },
  },
};

/** Flattens the join table into the public `{ id, url }` list. */
function serializeRequest<T extends { images?: Array<{ id: string; file: { url: string } }> }>(request: T) {
  const { images = [], ...rest } = request;
  return { ...rest, images: images.map((image) => ({ id: image.id, url: image.file.url })) };
}

@Injectable()
export class RequestsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(BookingsService) private readonly bookings: BookingsService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
    @Inject(FilesService) private readonly files: FilesService,
  ) {}

  async create(user: AuthUser, input: CreateServiceRequestInput) {
    const { imageUrls = [], ...requestInput } = input;
    if (new Set(imageUrls).size !== imageUrls.length) {
      throw Errors.validation("A mesma imagem não pode ser anexada duas vezes.", [
        { field: "imageUrls", message: "Remove as imagens repetidas." },
      ]);
    }
    const imageFiles = [];
    for (const url of imageUrls) {
      imageFiles.push(await this.files.assertRequestImage(user.id, url));
    }

    const request = await this.prisma.serviceRequest.create({
      data: {
        ...requestInput,
        desiredDate: new Date(requestInput.desiredDate),
        customerId: user.id,
        ...(imageFiles.length
          ? {
              images: {
                create: imageFiles.map((file, position) => ({ fileId: file.id, position })),
              },
            }
          : {}),
      },
    });
    await this.match(request, user);
    return this.get(user, request.id);
  }

  /**
   * Deterministic score: service area + reputation. A professional is a
   * candidate only when it is approved, offers the request category, covers the
   * client city/neighbourhood through its address or a `ProviderLocation`, and
   * works on the desired date. No fixed Luanda coordinates and no IA.
   */
  private async match(
    request: {
      id: string;
      title: string;
      categoryId: string;
      city: string;
      neighborhood: string;
      desiredDate: Date;
    },
    customer: AuthUser,
  ) {
    const date = request.desiredDate.toISOString().slice(0, 10);
    const [area, providers] = await Promise.all([
      findAreaCoordinates(this.prisma, request.neighborhood),
      this.prisma.provider.findMany({
        where: {
          isVerified: true,
          user: { isVerified: true },
          modalities: { has: "salon" },
          categories: { some: { categoryId: request.categoryId } },
        },
        include: {
          locations: true,
          reviews: { select: { rating: true } },
        },
      }),
    ]);

    const candidates: { providerId: string; score: number }[] = [];
    for (const provider of providers) {
      if (!isCoveredByProvider(provider, request, area, { requireEvidence: true })) continue;
      if (!(await isAvailableOnDate(this.prisma, provider.id, date))) continue;

      const km = area ? providerDistanceToAreaKm(provider, area) : 0;
      const proximity =
        provider.serviceRadiusKm > 0
          ? Math.max(0, 1 - km / provider.serviceRadiusKm)
          : 0;
      const rating = provider.reviews.length
        ? provider.reviews.reduce((sum, review) => sum + review.rating, 0) / provider.reviews.length
        : 3;
      candidates.push({
        providerId: provider.id,
        score: Math.round(40 + 30 * proximity + 20 * (rating / 5) + 10),
      });
    }

    const selected = candidates
      .sort((a, b) => b.score - a.score || a.providerId.localeCompare(b.providerId))
      .slice(0, 20);
    if (selected.length === 0) return;

    const usersByProvider = new Map(providers.map((provider) => [provider.id, provider.userId]));
    await this.prisma.$transaction(async (tx) => {
      for (const candidate of selected) {
        await tx.matchCandidate.upsert({
          where: { requestId_providerId: { requestId: request.id, providerId: candidate.providerId } },
          create: { requestId: request.id, ...candidate },
          update: { score: candidate.score },
        });
        const userId = usersByProvider.get(candidate.providerId);
        if (!userId) continue;
        await this.notifications.notify(tx, {
          userId,
          actorId: customer.id,
          type: "request_published",
          title: "Novo pedido",
          body: `${customer.fullName} publicou ${request.title} em ${request.neighborhood}.`,
          data: { requestId: request.id },
          dedupeKey: `request_published:${request.id}:${userId}`,
        });
      }
    });
  }

  /** Lazily expires open requests whose desired date is more than 7 days in the past. */
  private async expireRequests(filter: { customerId?: string; providerId?: string } = {}) {
    const repo = (this.prisma as { serviceRequest?: { updateMany?: unknown; findMany?: unknown } }).serviceRequest;
    if (!repo || typeof repo.updateMany !== "function") return;
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const where = {
      status: "open",
      desiredDate: { lt: cutoff },
      ...(filter.customerId ? { customerId: filter.customerId } : {}),
    };
    const expired =
      typeof repo.findMany === "function"
        ? await (repo.findMany as (args: unknown) => Promise<Array<{ id: string; customerId: string; title: string }>>)({
            where,
            select: { id: true, customerId: true, title: true },
          })
        : [];
    await (repo.updateMany as (args: unknown) => Promise<unknown>)({ where, data: { status: "expired" } });
    // Expire pending proposals of those requests and notify customers (best-effort).
    for (const request of expired) {
      await this.prisma.proposal.updateMany({ where: { requestId: request.id, status: "pending" }, data: { status: "expired" } });
      await this.notifications.notify(this.prisma as never, {
        userId: request.customerId,
        type: "request_expired",
        title: "Pedido expirado",
        body: `O teu pedido "${request.title}" expirou por falta de aceite.`,
        data: { requestId: request.id },
        dedupeKey: `request_expired:${request.id}:${request.customerId}`,
      });
    }
  }

  async listMine(user: AuthUser, query: PaginationQuery & { status?: "open" | "closed" }) {
    await this.expireRequests({ customerId: user.id });
    const where = { customerId: user.id, ...(query.status ? { status: query.status } : {}) };
    const page = await findPage(
      query,
      (args) =>
        this.prisma.serviceRequest.findMany({
          where,
          include: {
            category: { select: { name: true } },
            _count: { select: { proposals: true } },
            ...requestImagesInclude,
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.serviceRequest.count({ where }),
    );
    return { items: page.items.map(serializeRequest), meta: page.meta };
  }

  async listForProvider(user: AuthUser, pagination: PaginationQuery) {
    await this.expireRequests();
    const provider = await this.prisma.provider.findUnique({ where: { userId: user.id } });
    const providerId = provider?.id ?? "00000000-0000-0000-0000-000000000000";
    const page = await findPage(
      pagination,
      (args) =>
        this.prisma.matchCandidate.findMany({
          where: { providerId, request: { status: "open" } },
          include: {
            request: {
              include: {
                category: { select: { name: true } },
                ...requestImagesInclude,
              },
            },
          },
          orderBy: [{ score: "desc" }, { id: "asc" }],
          ...args,
        }),
      () => this.prisma.matchCandidate.count({ where: { providerId, request: { status: "open" } } }),
    );
    return {
      items: page.items.map((item) => ({ ...item, request: serializeRequest(item.request) })),
      meta: page.meta,
    };
  }

  /** Lazily closes proposals whose validity elapsed, like the booking holds. */
  private async expireProposals(filter: { providerId?: string; requestId?: string }) {
    await this.prisma.proposal.updateMany({
      where: { ...filter, status: "pending", validUntil: { lt: new Date() } },
      data: { status: "expired" },
    });
  }

  async get(user: AuthUser, id: string) {
    await this.expireRequests();
    await this.expireProposals({ requestId: id });
    const request = await this.prisma.serviceRequest.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        customer: { select: { fullName: true } },
        ...requestImagesInclude,
        proposals: {
          include: proposalInclude,
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!request) throw Errors.notFound("Pedido");
    const provider = await this.prisma.provider.findUnique({ where: { userId: user.id } });
    const isOwner = request.customerId === user.id;
    const candidate = provider
      ? await this.prisma.matchCandidate.findUnique({
          where: { requestId_providerId: { requestId: id, providerId: provider.id } },
        })
      : null;
    if (!isOwner && !candidate && user.role !== "admin") throw Errors.forbidden();
    // Zone centroid only: the client's exact position is never part of a request.
    const area = await findAreaCoordinates(this.prisma, request.neighborhood);
    const latitude = area ? Number(area.latitude) : Number.NaN;
    const longitude = area ? Number(area.longitude) : Number.NaN;

    return serializeRequest({
      ...request,
      desiredDate: request.desiredDate.toISOString().slice(0, 10),
      location: {
        city: request.city,
        neighborhood: request.neighborhood,
        latitude: Number.isFinite(latitude) ? latitude : null,
        longitude: Number.isFinite(longitude) ? longitude : null,
      },
      proposals:
        isOwner || user.role === "admin"
          ? request.proposals.map((proposal) => serializeProposal(proposal))
          : [],
      proposalCount: request.proposals.length,
    });
  }

  /**
   * Resolves an opaque compound cursor, keeping old UUID cursors working by
   * looking up the row's `createdAt` instead of relying on Prisma's cursor.
   */
  private async resolveProposalCursor(cursor?: string): Promise<DateIdCursor | null> {
    if (!cursor) return null;
    const decoded = decodeDateIdCursor(cursor);
    if (decoded) return decoded;
    if (!isUuid(cursor)) throw Errors.invalidCursor();
    const legacy = await this.prisma.proposal.findUnique({
      where: { id: cursor },
      select: { id: true, createdAt: true },
    });
    if (!legacy) throw Errors.invalidCursor();
    return legacy;
  }

  /** Proposals sent by the authenticated professional, with their current state. */
  async listProposals(user: AuthUser, pagination: DateIdPaginationQuery) {
    const provider = await this.prisma.provider.findUnique({ where: { userId: user.id } });
    if (!provider) throw Errors.forbidden();
    await this.expireProposals({ providerId: provider.id });

    const where = { providerId: provider.id };
    const cursor = await this.resolveProposalCursor(pagination.cursor);
    const rows = await this.prisma.proposal.findMany({
      where: cursor ? { AND: [where, dateIdCursorWhere(cursor)] } : where,
      include: {
        request: {
          select: {
            id: true,
            title: true,
            status: true,
            desiredDate: true,
            city: true,
            neighborhood: true,
            categoryId: true,
          },
        },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: pagination.limit + 1,
    });
    const total = await this.prisma.proposal.count({ where });
    const hasMore = rows.length > pagination.limit;
    const items = hasMore ? rows.slice(0, pagination.limit) : rows;
    const last = items[items.length - 1];
    return {
      items: items.map((proposal) => serializeProposal(proposal)),
      meta: {
        nextCursor: hasMore && last ? encodeDateIdCursor(last.createdAt, last.id) : null,
        total,
      },
    };
  }

  /**
   * Proposals of one request: the owning customer and admins see every proposal;
   * a professional sees only its own, and any other user is refused.
   */
  async listRequestProposals(user: AuthUser, requestId: string, pagination: DateIdPaginationQuery) {
    const request = await this.prisma.serviceRequest.findUnique({
      where: { id: requestId },
      select: { id: true, customerId: true },
    });
    if (!request) throw Errors.notFound("Pedido");

    const isOwner = request.customerId === user.id;
    const isAdmin = user.role === "admin";
    let providerId: string | undefined;
    if (!isOwner && !isAdmin) {
      const provider = await this.prisma.provider.findUnique({ where: { userId: user.id } });
      if (!provider) throw Errors.forbidden();
      providerId = provider.id;
    }
    await this.expireProposals({ requestId });

    const where = { requestId, ...(providerId ? { providerId } : {}) };
    const cursor = await this.resolveProposalCursor(pagination.cursor);
    const rows = await this.prisma.proposal.findMany({
      where: cursor ? { AND: [where, dateIdCursorWhere(cursor)] } : where,
      include: proposalInclude,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: pagination.limit + 1,
    });
    const total = await this.prisma.proposal.count({ where });
    const hasMore = rows.length > pagination.limit;
    const items = hasMore ? rows.slice(0, pagination.limit) : rows;
    const last = items[items.length - 1];
    return {
      items: items.map((proposal) => serializeProposal(proposal)),
      meta: {
        nextCursor: hasMore && last ? encodeDateIdCursor(last.createdAt, last.id) : null,
        total,
      },
    };
  }

  async createProposal(user: AuthUser, requestId: string, input: CreateProposalInput) {
    const provider = await this.prisma.provider.findUnique({ where: { userId: user.id } });
    if (!provider) throw Errors.forbidden();
    const request = await this.prisma.serviceRequest.findUnique({ where: { id: requestId } });
    if (!request || request.status !== "open") throw Errors.notFound("Pedido aberto");
    const candidate = await this.prisma.matchCandidate.findUnique({
      where: { requestId_providerId: { requestId, providerId: provider.id } },
    });
    if (!candidate) throw Errors.forbidden();
    if (new Date(input.validUntil) <= new Date()) throw Errors.invalidProposalValidity();
    const existing = await this.prisma.proposal.findFirst({ where: { requestId, providerId: provider.id } });
    if (existing) throw Errors.proposalAlreadySubmitted();

    const proposal = await this.prisma.$transaction(async (tx) => {
      const created = await tx.proposal.create({
        data: {
          priceKz: input.priceKz,
          message: input.message,
          validUntil: new Date(input.validUntil),
          startTime: input.startTime,
          durationMinutes: input.durationMinutes ?? 60,
          travelKz: 0,
          requestId,
          providerId: provider.id,
        },
      });
      await this.notifications.notify(tx, {
        userId: request.customerId,
        actorId: user.id,
        type: "proposal_received",
        title: "Nova proposta",
        body: `${provider.displayName} enviou uma proposta para ${request.title}.`,
        data: { proposalId: created.id, requestId },
        dedupeKey: `proposal_received:${created.id}:${request.customerId}`,
      });
      return created;
    });
    return serializeProposal(proposal);
  }

  async acceptProposal(user: AuthUser, proposalId: string) {
    const proposal = await this.prisma.proposal.findUnique({
      where: { id: proposalId },
      include: {
        request: true,
        provider: { select: { displayName: true } },
      },
    });
    if (!proposal) throw Errors.notFound("Proposta");
    if (proposal.request.customerId !== user.id) throw Errors.forbidden();
    if (proposal.status === "pending" && proposal.validUntil < new Date()) {
      await this.prisma.proposal.update({ where: { id: proposalId }, data: { status: "expired" } });
      throw Errors.proposalExpired();
    }
    if (proposal.status !== "pending") throw Errors.proposalClosed();
    if (proposal.request.status !== "open") throw Errors.proposalClosed();

    return this.bookings.createFromProposal(
      {
        id: proposal.id,
        requestId: proposal.requestId,
        providerId: proposal.providerId,
        priceKz: proposal.priceKz,
        travelKz: proposal.travelKz,
        startTime: proposal.startTime,
        durationMinutes: proposal.durationMinutes,
        request: proposal.request,
      },
      user.id,
    );
  }

  async close(user: AuthUser, id: string) {
    const request = await this.prisma.serviceRequest.findUnique({ where: { id } });
    if (!request) throw Errors.notFound("Pedido");
    if (request.customerId !== user.id && user.role !== "admin") throw Errors.forbidden();
    if (request.status !== "open") throw Errors.proposalClosed();
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.serviceRequest.update({ where: { id }, data: { status: "closed" }, include: requestImagesInclude });
      await tx.proposal.updateMany({ where: { requestId: id, status: "pending" }, data: { status: "closed" } });
      return result;
    });
    return serializeRequest(updated);
  }

  async rejectProposal(user: AuthUser, proposalId: string) {
    const proposal = await this.prisma.proposal.findUnique({
      where: { id: proposalId },
      include: { request: true, provider: { select: { userId: true } } },
    });
    if (!proposal) throw Errors.notFound("Proposta");
    if (proposal.request.customerId !== user.id) throw Errors.forbidden();
    if (proposal.status === "pending" && proposal.validUntil < new Date()) {
      await this.prisma.proposal.update({ where: { id: proposalId }, data: { status: "expired" } });
      throw Errors.proposalExpired();
    }
    if (proposal.status !== "pending") throw Errors.proposalClosed();
    const rejected = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.proposal.update({
        where: { id: proposalId },
        data: { status: "rejected" },
      });
      await this.notifications.notify(tx, {
        userId: proposal.provider.userId,
        actorId: user.id,
        type: "proposal_rejected",
        title: "Proposta não escolhida",
        body: `A tua proposta para ${proposal.request.title} não foi escolhida.`,
        data: { proposalId, requestId: proposal.requestId },
        dedupeKey: `proposal_rejected:${proposalId}:${proposal.provider.userId}`,
      });
      return updated;
    });
    return serializeProposal(rejected);
  }
}
