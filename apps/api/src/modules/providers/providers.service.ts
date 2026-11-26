import { Injectable, Inject } from "@nestjs/common";
import { distanceKm } from "@ngala/shared";
import {
  CreateProviderInput,
  ProviderLocationInput,
  ProviderLocationUpdateInput,
  ProviderPortfolioInput,
  ProviderPortfolioUpdateInput,
  submitVerificationSchema,
} from "@ngala/contracts";
import { z } from "zod";
import { PrismaService } from "../../prisma/prisma.service";
import { FilesService } from "../files/files.service";
import { Errors } from "../../common/errors";
import { findPage, PaginationQuery } from "../../common/pagination";

type SubmitVerificationInput = z.infer<typeof submitVerificationSchema>;

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

@Injectable()
export class ProvidersService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(FilesService) private readonly files: FilesService,
  ) {}

  async list(query: {
    q?: string;
    categoryId?: string;
    modality?: string;
    latitude?: number;
    longitude?: number;
    radiusKm?: number;
  }, pagination: PaginationQuery) {
    const where = {
      ...(query.categoryId ? { categories: { some: { categoryId: query.categoryId } } } : {}),
      modalities: { has: "salon" },
      isVerified: true,
      user: { isVerified: true },
      ...(query.modality ? { modalities: { has: query.modality } } : {}),
      ...(query.q
        ? {
            OR: [
              { displayName: { contains: query.q, mode: "insensitive" as const } },
              { bio: { contains: query.q, mode: "insensitive" as const } },
              { services: { some: { name: { contains: query.q, mode: "insensitive" as const } } } },
            ],
          }
        : {}),
    };
    const page = await findPage(
      pagination,
      (args) =>
        this.prisma.provider.findMany({
          where,
          include: {
            categories: { include: { category: true } },
            portfolio: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 4 },
            locations: { orderBy: [{ label: "asc" }, { id: "asc" }] },
            services: { where: { isActive: true, modalities: { has: "salon" }, organizationId: null }, include: { addons: true } },
            _count: { select: { reviews: true } },
            reviews: { select: { rating: true } },
          },
          orderBy: [{ displayName: "asc" }, { id: "asc" }],
          ...args,
        }),
      () => this.prisma.provider.count({ where }),
    );

    const providers = page.items
      .map((provider) => {
        const latitude = Number(provider.latitude);
        const longitude = Number(provider.longitude);
        const distanceFromUserKm =
          query.latitude !== undefined && query.longitude !== undefined
            ? Number(distanceKm(query.latitude, query.longitude, latitude, longitude).toFixed(2))
            : null;
        const rating = provider.reviews.length
          ? Number(
              (
                provider.reviews.reduce((sum, review) => sum + review.rating, 0) / provider.reviews.length
              ).toFixed(1),
            )
          : null;
        const { reviews, latitude: _latitude, longitude: _longitude, ...rest } = provider;
        return {
          ...rest,
          photoUrl: provider.photoUrl,
          portfolio: provider.portfolio,
          locations: provider.locations,
          distanceFromUserKm,
          rating,
          reviewCount: provider._count.reviews,
          services: rest.services.map((service) => ({
            ...service,
            modalities: ["salon"],
            priceKz: Number(service.priceKz),
            travelFeeKz: 0,
            addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
          })),
        };
      })
      .filter((provider) => {
        if (provider.distanceFromUserKm === null || query.radiusKm === undefined) return true;
        return provider.distanceFromUserKm <= query.radiusKm;
      })
      .sort((a, b) => (a.distanceFromUserKm ?? 0) - (b.distanceFromUserKm ?? 0));

    return { items: providers, meta: page.meta };
  }

  async getById(id: string, includeUnverified = false) {
    const provider = await this.prisma.provider.findUnique({
      where: { id },
      include: {
        user: { select: { isVerified: true } },
        categories: { include: { category: true } },
        portfolio: { orderBy: [{ createdAt: "desc" }, { id: "desc" }] },
        locations: { orderBy: [{ label: "asc" }, { id: "asc" }] },
        services: { where: { isActive: true, modalities: { has: "salon" }, organizationId: null }, include: { addons: true } },
        reviews: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });
    if (!provider || (!includeUnverified && (!provider.isVerified || !provider.user.isVerified))) throw Errors.notFound("Profissional");

    const rating = provider.reviews.length
      ? Number(
          (provider.reviews.reduce((sum, review) => sum + review.rating, 0) / provider.reviews.length).toFixed(1),
        )
      : null;

    return {
      ...(({ user: _user, ...safeProvider }) => safeProvider)(provider),
      rating,
      reviewCount: provider.reviews.length,
      services: provider.services.map((service) => ({
        ...service,
        modalities: ["salon"],
        priceKz: Number(service.priceKz),
        travelFeeKz: 0,
        addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
      })),
    };
  }

  async create(userId: string, input: CreateProviderInput) {
    const existing = await this.prisma.provider.findUnique({ where: { userId } });
    if (existing) throw Errors.providerProfileExists();

    if (input.photoUrl) await this.files.assertOwnedUrl(userId, input.photoUrl);

    const suffix = userId.slice(0, 8);
    const slug = `${slugify(input.displayName)}-${suffix}`;
    const provider = await this.prisma.provider.create({
      data: {
        userId,
        displayName: input.displayName,
        slug,
        bio: input.bio,
        city: input.city,
        neighborhood: input.neighborhood,
        latitude: input.latitude,
        longitude: input.longitude,
        serviceRadiusKm: input.serviceRadiusKm,
        modalities: input.modalities,
        ...(input.photoUrl ? { photoUrl: input.photoUrl } : {}),
        categories: {
          create: input.categoryIds.map((categoryId) => ({ categoryId })),
        },
        locations: {
          create: [{ label: input.neighborhood, latitude: input.latitude, longitude: input.longitude }],
        },
      },
    });
    await this.prisma.user.update({ where: { id: userId }, data: { role: "provider" } });
    return this.getById(provider.id, true);
  }

  async submitVerification(userId: string, providerId: string, input: SubmitVerificationInput) {
    const provider = await this.requireOwnedProvider(userId, providerId);

    await this.files.assertOwnedUrl(provider.userId, input.documentUrl);

    const pending = await this.prisma.providerVerification.findFirst({
      where: { providerId, status: "pending" },
    });
    if (pending) throw Errors.verificationPending();

    const verification = await this.prisma.providerVerification.create({
      data: {
        providerId,
        documentType: input.documentType,
        documentUrl: input.documentUrl,
        status: "pending",
      },
    });
    return this.serializeVerification(verification);
  }

  async listVerifications(userId: string, providerId: string) {
    await this.requireOwnedProvider(userId, providerId);

    const verifications = await this.prisma.providerVerification.findMany({
      where: { providerId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return verifications.map((verification) => this.serializeVerification(verification));
  }

  private serializeVerification(verification: {
    id: string;
    providerId: string;
    documentType: string;
    documentUrl: string;
    status: string;
    rejectionReason: string | null;
    reviewedAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: verification.id,
      providerId: verification.providerId,
      documentType: verification.documentType,
      documentUrl: verification.documentUrl,
      status: verification.status,
      rejectionReason: verification.rejectionReason,
      reviewedAt: verification.reviewedAt,
      createdAt: verification.createdAt,
    };
  }

  async update(userId: string, role: string, id: string, input: Partial<CreateProviderInput>) {
    const provider = await this.prisma.provider.findUnique({ where: { id } });
    if (!provider) throw Errors.notFound("Profissional");
    if (role !== "admin" && provider.userId !== userId) throw Errors.forbidden();
    if (input.photoUrl) await this.files.assertOwnedUrl(provider.userId, input.photoUrl);

    await this.prisma.provider.update({
      where: { id },
      data: {
        ...(input.displayName ? { displayName: input.displayName } : {}),
        ...(input.bio ? { bio: input.bio } : {}),
        ...(input.city ? { city: input.city } : {}),
        ...(input.neighborhood ? { neighborhood: input.neighborhood } : {}),
        ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
        ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
        ...(input.serviceRadiusKm !== undefined ? { serviceRadiusKm: input.serviceRadiusKm } : {}),
        ...(input.modalities ? { modalities: input.modalities } : {}),
        ...(input.photoUrl !== undefined ? { photoUrl: input.photoUrl } : {}),
        ...(input.categoryIds
          ? {
              categories: {
                deleteMany: {},
                create: input.categoryIds.map((categoryId) => ({ categoryId })),
              },
            }
          : {}),
      },
    });
    return this.getById(id, true);
  }

  async listPortfolio(providerId: string, pagination: PaginationQuery) {
    await this.getPublicProvider(providerId);
    return findPage(
      pagination,
      (args) =>
        this.prisma.providerPortfolio.findMany({
          where: { providerId },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.providerPortfolio.count({ where: { providerId } }),
    );
  }

  async addPortfolioItem(userId: string, providerId: string, input: ProviderPortfolioInput) {
    const provider = await this.requireOwnedProvider(userId, providerId);
    await this.files.assertOwnedUrl(provider.userId, input.imageUrl);

    return this.prisma.providerPortfolio.create({
      data: { providerId, imageUrl: input.imageUrl, caption: input.caption },
    });
  }

  async updatePortfolioItem(
    userId: string,
    providerId: string,
    itemId: string,
    input: ProviderPortfolioUpdateInput,
  ) {
    const provider = await this.requireOwnedProvider(userId, providerId);
    const item = await this.prisma.providerPortfolio.findFirst({ where: { id: itemId, providerId } });
    if (!item) throw Errors.notFound("Item do portefólio");
    if (input.imageUrl) await this.files.assertOwnedUrl(provider.userId, input.imageUrl);

    return this.prisma.providerPortfolio.update({
      where: { id: item.id },
      data: {
        ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
        ...(input.caption !== undefined ? { caption: input.caption } : {}),
      },
    });
  }

  async removePortfolioItem(userId: string, providerId: string, itemId: string) {
    await this.requireOwnedProvider(userId, providerId);
    const { count } = await this.prisma.providerPortfolio.deleteMany({ where: { id: itemId, providerId } });
    if (count === 0) throw Errors.notFound("Item do portefólio");
    return { id: itemId, deleted: true };
  }

  async listLocations(providerId: string, pagination: PaginationQuery) {
    await this.getPublicProvider(providerId);
    return findPage(
      pagination,
      (args) =>
        this.prisma.providerLocation.findMany({
          where: { providerId },
          orderBy: [{ label: "asc" }, { id: "asc" }],
          ...args,
        }),
      () => this.prisma.providerLocation.count({ where: { providerId } }),
    );
  }

  async addLocation(userId: string, providerId: string, input: ProviderLocationInput) {
    await this.requireOwnedProvider(userId, providerId);
    return this.prisma.providerLocation.create({
      data: { providerId, label: input.label, latitude: input.latitude, longitude: input.longitude },
    });
  }

  async updateLocation(
    userId: string,
    providerId: string,
    locationId: string,
    input: ProviderLocationUpdateInput,
  ) {
    await this.requireOwnedProvider(userId, providerId);
    const location = await this.prisma.providerLocation.findFirst({ where: { id: locationId, providerId } });
    if (!location) throw Errors.notFound("Zona de atendimento");

    return this.prisma.providerLocation.update({
      where: { id: location.id },
      data: {
        ...(input.label !== undefined ? { label: input.label } : {}),
        ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
        ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
      },
    });
  }

  async removeLocation(userId: string, providerId: string, locationId: string) {
    await this.requireOwnedProvider(userId, providerId);
    const { count } = await this.prisma.providerLocation.deleteMany({ where: { id: locationId, providerId } });
    if (count === 0) throw Errors.notFound("Zona de atendimento");
    return { id: locationId, deleted: true };
  }

  private async requireOwnedProvider(userId: string, providerId: string) {
    const provider = await this.prisma.provider.findUnique({ where: { id: providerId } });
    if (!provider) throw Errors.notFound("Profissional");
    if (provider.userId !== userId) throw Errors.forbidden();
    return provider;
  }

  private async getPublicProvider(providerId: string) {
    const provider = await this.prisma.provider.findUnique({
      where: { id: providerId },
      include: { user: { select: { isVerified: true } } },
    });
    if (!provider || !provider.isVerified || !provider.user.isVerified) {
      throw Errors.notFound("Profissional");
    }
    return provider;
  }
}
