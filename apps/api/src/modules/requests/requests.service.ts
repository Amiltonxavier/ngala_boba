import { Injectable, Inject } from "@nestjs/common";
import { CreateProposalInput, CreateServiceRequestInput } from "@ngala/contracts";
import { distanceKm } from "@ngala/shared";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { AuthUser } from "../../common/auth.guard";
import { findPage, PaginationQuery } from "../../common/pagination";
import { BookingsService } from "../bookings/bookings.service";

@Injectable()
export class RequestsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(BookingsService) private readonly bookings: BookingsService,
  ) {}

  async create(user: AuthUser, input: CreateServiceRequestInput) {
    const request = await this.prisma.serviceRequest.create({
      data: { ...input, desiredDate: new Date(input.desiredDate), customerId: user.id },
    });
    await this.match(request.id, input.categoryId);
    return this.get(user, request.id);
  }

  /** Deterministic score: category + proximity + modality + reputation. No IA. */
  private async match(requestId: string, categoryId: string) {
    const providers = await this.prisma.provider.findMany({
      where: { isVerified: true, categories: { some: { categoryId } }, user: { isVerified: true } },
      include: { reviews: { select: { rating: true } } },
    });
    const candidates = providers
      .map((provider) => {
        const km = distanceKm(
          -8.839,
          13.236,
          Number(provider.latitude),
          Number(provider.longitude),
        );
        if (km > provider.serviceRadiusKm) return null;
        const rating = provider.reviews.length
          ? provider.reviews.reduce((sum, review) => sum + review.rating, 0) / provider.reviews.length
          : 3;
        return {
          providerId: provider.id,
          score: Math.round(40 + 30 * (1 - km / provider.serviceRadiusKm) + 20 * (rating / 5) + 10),
        };
      })
      .filter((candidate): candidate is { providerId: string; score: number } => candidate !== null)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);

    if (candidates.length === 0) return;
    await this.prisma.$transaction(
      candidates.map((candidate) =>
        this.prisma.matchCandidate.upsert({
          where: { requestId_providerId: { requestId, providerId: candidate.providerId } },
          create: { requestId, ...candidate },
          update: { score: candidate.score },
        }),
      ),
    );
  }

  async listMine(user: AuthUser, pagination: PaginationQuery) {
    return findPage(
      pagination,
      (args) =>
        this.prisma.serviceRequest.findMany({
          where: { customerId: user.id },
          include: { category: { select: { name: true } }, _count: { select: { proposals: true } } },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.serviceRequest.count({ where: { customerId: user.id } }),
    );
  }

  async listForProvider(user: AuthUser, pagination: PaginationQuery) {
    const provider = await this.prisma.provider.findUnique({ where: { userId: user.id } });
    const providerId = provider?.id ?? "00000000-0000-0000-0000-000000000000";
    return findPage(
      pagination,
      (args) =>
        this.prisma.matchCandidate.findMany({
          where: { providerId, request: { status: "open" } },
          include: {
            request: { include: { category: { select: { name: true } } } },
          },
          orderBy: [{ score: "desc" }, { id: "asc" }],
          ...args,
        }),
      () => this.prisma.matchCandidate.count({ where: { providerId, request: { status: "open" } } }),
    );
  }

  async get(user: AuthUser, id: string) {
    const request = await this.prisma.serviceRequest.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        customer: { select: { fullName: true } },
        proposals: {
          include: {
            provider: {
              select: {
                id: true,
                displayName: true,
                isVerified: true,
                reviews: { select: { rating: true } },
              },
            },
          },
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

    return {
      ...request,
      desiredDate: request.desiredDate.toISOString().slice(0, 10),
      proposals: isOwner || user.role === "admin" ? request.proposals : [],
      proposalCount: request.proposals.length,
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
        data: { ...input, travelKz: 0, requestId, providerId: provider.id },
      });
      await tx.notification.create({
        data: {
          userId: request.customerId,
          type: "proposal_received",
          title: "Nova proposta",
          body: `${provider.displayName} enviou uma proposta para ${request.title}.`,
          data: { proposalId: created.id, requestId },
          deliveries: { create: [{ channel: "database" }] },
        },
      });
      return created;
    });
    return { ...proposal, priceKz: Number(proposal.priceKz), travelKz: Number(proposal.travelKz) };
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
    if (proposal.status !== "pending") throw Errors.proposalClosed();
    if (proposal.validUntil < new Date()) throw Errors.proposalExpired();

    return this.bookings.createFromProposal(
      {
        id: proposal.id,
        requestId: proposal.requestId,
        providerId: proposal.providerId,
        priceKz: proposal.priceKz,
        travelKz: proposal.travelKz,
        startTime: proposal.startTime,
        request: proposal.request,
      },
      user.id,
    );
  }

  async rejectProposal(user: AuthUser, proposalId: string) {
    const proposal = await this.prisma.proposal.findUnique({
      where: { id: proposalId },
      include: { request: true },
    });
    if (!proposal) throw Errors.notFound("Proposta");
    if (proposal.request.customerId !== user.id) throw Errors.forbidden();
    if (proposal.status !== "pending") throw Errors.proposalClosed();
    return this.prisma.proposal.update({ where: { id: proposalId }, data: { status: "rejected" } });
  }
}
