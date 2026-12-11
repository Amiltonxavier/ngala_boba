import { Injectable, Inject } from "@nestjs/common";
import { distanceKm } from "@ngala/shared";
import {
  CreateProviderInput,
  ProviderLocationInput,
  ProviderLocationUpdateInput,
  ProviderPortfolioInput,
  ProviderPortfolioUpdateInput,
  ProviderContactChannel,
  submitVerificationSchema,
} from "@ngala/contracts";
import { z } from "zod";
import { PrismaService } from "../../prisma/prisma.service";
import { Prisma } from "../../generated/prisma/client";
import { FilesService } from "../files/files.service";
import { Errors } from "../../common/errors";
import { likePattern, providerDistanceSql } from "../../common/geo";
import { findPage, PaginationQuery } from "../../common/pagination";

type SubmitVerificationInput = z.infer<typeof submitVerificationSchema>;

const providerListInclude = {
  categories: { include: { category: true } },
  portfolio: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 4 },
  locations: { orderBy: [{ label: "asc" }, { id: "asc" }] },
  services: {
    where: {
      isActive: true,
      modalities: { has: "salon" },
      organizationId: null,
      category: { isActive: true },
    },
    include: { addons: true },
  },
  _count: { select: { reviews: true } },
  reviews: { select: { rating: true } },
} satisfies Prisma.ProviderInclude;

type ProviderListRow = Prisma.ProviderGetPayload<{ include: typeof providerListInclude }>;

type ProviderFilters = {
  q?: string;
  categoryId?: string;
  modality?: string;
  city?: string;
  neighborhood?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
};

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

  async list(query: ProviderFilters, pagination: PaginationQuery) {
    const where = {
      ...(query.categoryId ? { categories: { some: { categoryId: query.categoryId } } } : {}),
      modalities: { has: "salon" },
      isVerified: true,
      user: { isVerified: true },
      ...(query.modality ? { modalities: { has: query.modality } } : {}),
      ...(query.city ? { city: { equals: query.city, mode: "insensitive" as const } } : {}),
      ...(query.neighborhood
        ? { neighborhood: { equals: query.neighborhood, mode: "insensitive" as const } }
        : {}),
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
    const orderBy = [{ displayName: "asc" as const }, { id: "asc" as const }];
    const radiusFilter =
      query.radiusKm !== undefined && query.latitude !== undefined && query.longitude !== undefined;

    if (radiusFilter) {
      return this.listByRadius(query, pagination);
    }

    const page = await findPage(
      pagination,
      (args) =>
        this.prisma.provider.findMany({
          where,
          include: providerListInclude,
          orderBy,
          ...args,
        }),
      () => this.prisma.provider.count({ where }),
    );

    return {
      items: page.items
        .map((provider) => this.serializeProvider(provider, query))
        .sort((a, b) => (a.distanceFromUserKm ?? 0) - (b.distanceFromUserKm ?? 0)),
      meta: page.meta,
    };
  }

  /** Radius search runs entirely in SQL: distance filter, keyset pagination and count. */
  private async listByRadius(query: ProviderFilters, pagination: PaginationQuery) {
    const conditions: Prisma.Sql[] = [
      Prisma.sql`p."isVerified" = true`,
      Prisma.sql`u."isVerified" = true`,
      Prisma.sql`'salon' = ANY(p.modalities)`,
    ];
    if (query.modality) conditions.push(Prisma.sql`${query.modality} = ANY(p.modalities)`);
    if (query.city) conditions.push(Prisma.sql`p.city ILIKE ${query.city}`);
    if (query.neighborhood) conditions.push(Prisma.sql`p.neighborhood ILIKE ${query.neighborhood}`);
    if (query.categoryId) {
      conditions.push(
        Prisma.sql`EXISTS (SELECT 1 FROM "ProviderCategory" pc WHERE pc."providerId" = p.id AND pc."categoryId" = ${query.categoryId}::uuid)`,
      );
    }
    if (query.q) {
      const pattern = likePattern(query.q);
      conditions.push(
        Prisma.sql`(p."displayName" ILIKE ${pattern} OR p.bio ILIKE ${pattern} OR EXISTS (SELECT 1 FROM "Service" s WHERE s."providerId" = p.id AND s.name ILIKE ${pattern}))`,
      );
    }

    const distance = providerDistanceSql(query.latitude!, query.longitude!);
    const candidates = Prisma.sql`(
      SELECT p.id, ${distance} AS distance
      FROM "Provider" p
      JOIN "User" u ON u.id = p."userId"
      WHERE ${Prisma.join(conditions, " AND ")}
    )`;

    let cursorDistance: number | null = null;
    if (pagination.cursor) {
      const cursorRows = await this.prisma.$queryRaw<{ distance: number }[]>(Prisma.sql`
        SELECT c.distance FROM ${candidates} c WHERE c.id = ${pagination.cursor}::uuid
      `);
      if (cursorRows.length === 0) throw Errors.invalidCursor();
      cursorDistance = Number(cursorRows[0].distance);
    }

    const radius = Prisma.sql`c.distance <= ${query.radiusKm!}`;
    const [rows, totalRows] = await Promise.all([
      this.prisma.$queryRaw<{ id: string; distance: number }[]>(Prisma.sql`
        SELECT c.id, c.distance FROM ${candidates} c
        WHERE ${radius}${cursorDistance !== null
          ? Prisma.sql` AND (c.distance, c.id) > (${cursorDistance}::double precision, ${pagination.cursor}::uuid)`
          : Prisma.empty}
        ORDER BY c.distance ASC, c.id ASC
        LIMIT ${pagination.limit + 1}
      `),
      this.prisma.$queryRaw<{ count: number }[]>(Prisma.sql`
        SELECT COUNT(*)::int AS count FROM ${candidates} c WHERE ${radius}
      `),
    ]);

    const hasMore = rows.length > pagination.limit;
    const pageRows = hasMore ? rows.slice(0, pagination.limit) : rows;
    const ids = pageRows.map((row) => row.id);
    const providers = await this.prisma.provider.findMany({
      where: { id: { in: ids } },
      include: providerListInclude,
    });
    const byId = new Map(providers.map((provider) => [provider.id, provider]));

    return {
      items: ids
        .map((id) => byId.get(id))
        .filter((provider): provider is ProviderListRow => provider !== undefined)
        .map((provider) => this.serializeProvider(provider, query)),
      meta: {
        nextCursor: hasMore ? ids[ids.length - 1] : null,
        total: Number(totalRows[0]?.count ?? 0),
      },
    };
  }

  private serializeProvider(provider: ProviderListRow, query: ProviderFilters) {
    const latitude = Number(provider.latitude);
    const longitude = Number(provider.longitude);
    const distanceFromUserKm =
      query.latitude !== undefined && query.longitude !== undefined
        ? Number(distanceKm(query.latitude, query.longitude, latitude, longitude).toFixed(2))
        : null;
    const rating = provider.reviews.length
      ? Number(
          (provider.reviews.reduce((sum, review) => sum + review.rating, 0) / provider.reviews.length).toFixed(1),
        )
      : null;
    const { reviews, latitude: _latitude, longitude: _longitude, ...rest } = provider;
    const services = rest.services.map((service) => ({
      ...service,
      modalities: ["salon"],
      priceKz: Number(service.priceKz),
      travelFeeKz: 0,
      addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
    }));

    return {
      ...rest,
      photoUrl: provider.photoUrl,
      portfolio: provider.portfolio,
      // Only labels are public; exact coordinates are served to the owner/admin.
      locations: provider.locations.map(({ id, label }) => ({ id, label })),
      distanceFromUserKm,
      rating,
      reviewCount: provider._count.reviews,
      minPriceKz: services.length ? Math.min(...services.map((service) => service.priceKz)) : null,
      services,
    };
  }

  async getById(id: string, includeUnverified = false, viewerId?: string) {
    const provider = await this.prisma.provider.findUnique({
      where: { id },
      include: {
        user: { select: { isVerified: true, phone: true } },
        categories: { include: { category: true } },
        portfolio: { orderBy: [{ createdAt: "desc" }, { id: "desc" }] },
        locations: { orderBy: [{ label: "asc" }, { id: "asc" }] },
        schedules: { where: { isActive: true }, orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] },
        services: {
          where: {
            isActive: true,
            modalities: { has: "salon" },
            organizationId: null,
            category: { isActive: true },
          },
          include: { addons: true },
        },
        reviews: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });
    if (!provider || (!includeUnverified && (!provider.isVerified || !provider.user.isVerified))) throw Errors.notFound("Profissional");

    const rating = provider.reviews.length
      ? Number(
          (provider.reviews.reduce((sum, review) => sum + review.rating, 0) / provider.reviews.length).toFixed(1),
        )
      : null;

    // The public profile exposes the agreed zone and address text, never exact
    // coordinates: those stay in `GET /providers/:id/locations` for the owner/admin.
    // The contact phone is only attached for authenticated viewers.
    const {
      user,
      latitude: _latitude,
      longitude: _longitude,
      locations,
      ...safeProvider
    } = provider;
    return {
      ...safeProvider,
      ...(viewerId && user.phone ? { contactPhone: user.phone } : {}),
      locations: locations.map(({ id, label }) => ({ id, label })),
      rating,
      reviewCount: provider.reviews.length,
      minPriceKz: provider.services.length
        ? Math.min(...provider.services.map((service) => Number(service.priceKz)))
        : null,
      services: provider.services.map((service) => ({
        ...service,
        modalities: ["salon"],
        priceKz: Number(service.priceKz),
        travelFeeKz: 0,
        addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
      })),
    };
  }

  async revealContact(viewerId: string, providerId: string, channel: ProviderContactChannel) {
    const provider = await this.prisma.provider.findUnique({
      where: { id: providerId },
      select: { id: true, isVerified: true, user: { select: { isVerified: true } } },
    });
    if (!provider || !provider.isVerified || !provider.user.isVerified) {
      throw Errors.notFound("Profissional");
    }
    await this.prisma.auditLog.create({
      data: {
        actorId: viewerId,
        action: "provider.contact_revealed",
        entityType: "provider",
        entityId: providerId,
        metadata: { providerId, channel },
      },
    });
    return { ok: true };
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

  /** Owner/admin view of the catalogue, including paused services. */
  async listServices(userId: string, role: string, providerId: string) {
    const provider = await this.prisma.provider.findUnique({ where: { id: providerId } });
    if (!provider) throw Errors.notFound("Profissional");
    if (role !== "admin" && provider.userId !== userId) throw Errors.forbidden();

    const services = await this.prisma.service.findMany({
      where: { providerId, organizationId: null },
      include: { addons: true, category: { select: { id: true, name: true, slug: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    return services.map((service) => ({
      ...service,
      modalities: ["salon"],
      priceKz: Number(service.priceKz),
      travelFeeKz: 0,
      addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
    }));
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

  async getProviderIdByUserId(userId: string): Promise<string> {
    const provider = await this.prisma.provider.findUnique({ where: { userId } });
    if (!provider) throw Errors.providerProfileRequired();
    return provider.id;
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
