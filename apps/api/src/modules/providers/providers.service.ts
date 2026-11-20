import { Injectable, Inject } from "@nestjs/common";
import { distanceKm } from "@ngala/shared";
import { CreateProviderInput, submitVerificationSchema } from "@ngala/contracts";
import { z } from "zod";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { CatalogService } from "../catalog/catalog.service";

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
    @Inject(CatalogService) private readonly catalog: CatalogService,
  ) {}

  async list(query: {
    q?: string;
    categoryId?: string;
    modality?: string;
    latitude?: number;
    longitude?: number;
    radiusKm?: number;
  }) {
    const providers = await this.prisma.provider.findMany({
      where: {
        ...(query.categoryId ? { categories: { some: { categoryId: query.categoryId } } } : {}),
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
      },
      include: {
        categories: { include: { category: true } },
        services: { where: { isActive: true }, include: { addons: true } },
        portfolio: true,
        _count: { select: { reviews: true } },
        reviews: { select: { rating: true } },
      },
      take: 200,
    });

    return providers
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
        const { reviews, ...rest } = provider;
        return {
          ...rest,
          latitude: latitude,
          longitude: longitude,
          distanceFromUserKm,
          rating,
          reviewCount: provider._count.reviews,
          services: rest.services.map((service) => ({
            ...service,
            priceKz: Number(service.priceKz),
            travelFeeKz: Number(service.travelFeeKz),
            addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
          })),
        };
      })
      .filter((provider) => {
        if (provider.distanceFromUserKm === null || query.radiusKm === undefined) return true;
        return provider.distanceFromUserKm <= query.radiusKm;
      })
      .sort((a, b) => (a.distanceFromUserKm ?? 0) - (b.distanceFromUserKm ?? 0));
  }

  async getById(id: string) {
    const provider = await this.prisma.provider.findUnique({
      where: { id },
      include: {
        user: { select: { fullName: true, phone: true } },
        categories: { include: { category: true } },
        services: { where: { isActive: true }, include: { addons: true } },
        portfolio: true,
        locations: true,
        reviews: { orderBy: { createdAt: "desc" }, take: 20, include: { customer: { select: { fullName: true } } } },
      },
    });
    if (!provider) throw Errors.notFound("Profissional");

    const rating = provider.reviews.length
      ? Number(
          (provider.reviews.reduce((sum, review) => sum + review.rating, 0) / provider.reviews.length).toFixed(1),
        )
      : null;

    return {
      ...provider,
      latitude: Number(provider.latitude),
      longitude: Number(provider.longitude),
      rating,
      reviewCount: provider.reviews.length,
      locations: provider.locations.map((location) => ({
        ...location,
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
      })),
      services: provider.services.map((service) => ({
        ...service,
        priceKz: Number(service.priceKz),
        travelFeeKz: Number(service.travelFeeKz),
        addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
      })),
    };
  }

  async create(userId: string, input: CreateProviderInput) {
    const existing = await this.prisma.provider.findUnique({ where: { userId } });
    if (existing) throw new Error("Este utilizador já tem um perfil de profissional.");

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
        photoUrl: input.photoUrl,
        categories: {
          create: input.categoryIds.map((categoryId) => ({ categoryId })),
        },
        locations: {
          create: [{ label: input.neighborhood, latitude: input.latitude, longitude: input.longitude }],
        },
      },
    });
    await this.prisma.user.update({ where: { id: userId }, data: { role: "provider" } });
    return this.getById(provider.id);
  }

  async update(userId: string, id: string, input: Partial<CreateProviderInput>) {
    const provider = await this.prisma.provider.findUniqueOrThrow({ where: { id } });
    if (provider.userId !== userId) throw Errors.forbidden();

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
        ...(input.photoUrl ? { photoUrl: input.photoUrl } : {}),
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
    return this.getById(id);
  }

  addPortfolio(userId: string, providerId: string, imageUrl: string, caption: string) {
    return this.assertOwner(userId, providerId).then(() =>
      this.prisma.providerPortfolio.create({ data: { providerId, imageUrl, caption } }),
    );
  }

  submitVerification(
    userId: string,
    providerId: string,
    input: z.infer<typeof submitVerificationSchema>,
  ) {
    return this.assertOwner(userId, providerId).then(() =>
      this.prisma.providerVerification.create({
        data: { providerId, documentType: input.documentType, documentUrl: input.documentUrl },
      }),
    );
  }

  private async assertOwner(userId: string, providerId: string): Promise<void> {
    const provider = await this.prisma.provider.findUniqueOrThrow({ where: { id: providerId } });
    if (provider.userId !== userId) throw Errors.forbidden();
  }
}
