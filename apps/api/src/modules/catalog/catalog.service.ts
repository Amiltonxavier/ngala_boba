import { Injectable, Inject } from "@nestjs/common";
import { CreateServiceInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Prisma } from "../../generated/prisma/client";
import { Errors } from "../../common/errors";
import { distanceKm } from "@ngala/shared";
import { PricingService } from "../pricing/pricing.service";
import { likePattern, providerDistanceSql } from "../../common/geo";
import { findPage, PaginationQuery } from "../../common/pagination";

const serviceListInclude = {
  category: { select: { id: true, name: true, slug: true } },
  provider: {
    select: {
      id: true,
      displayName: true,
      isVerified: true,
      slug: true,
      photoUrl: true,
      city: true,
      neighborhood: true,
      latitude: true,
      longitude: true,
      travelConfig: { include: { tiers: { orderBy: { distanceUpToKm: "asc" } } } },
      portfolio: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 4 },
    },
  },
  addons: true,
} satisfies Prisma.ServiceInclude;

type ServiceListRow = Prisma.ServiceGetPayload<{ include: typeof serviceListInclude }>;

type ServiceFilters = {
  q?: string;
  serviceMode?: string;
  categoryId?: string;
  providerId?: string;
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
export class CatalogService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PricingService) private readonly pricing?: PricingService,
  ) {}

  listCategories() {
    return this.prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { name: "asc" },
      include: { _count: { select: { services: true } } },
    });
  }

  createCategory(input: { name: string; slug: string; parentId?: string; icon?: string }) {
    return this.prisma.category.create({
      data: {
        name: input.name,
        slug: input.slug,
        parentId: input.parentId,
        icon: input.icon,
      },
    });
  }

  async listServices(query: ServiceFilters, pagination: PaginationQuery) {
    const where = {
      isActive: true,
      providerId: { not: null },
      organizationId: null,
      modalities: { has: "salon" },
      category: { isActive: true },
      provider: {
        isVerified: true,
        user: { isVerified: true },
        ...(query.city ? { city: { equals: query.city, mode: "insensitive" as const } } : {}),
        ...(query.neighborhood
          ? { neighborhood: { equals: query.neighborhood, mode: "insensitive" as const } }
          : {}),
      },
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.providerId ? { providerId: query.providerId } : {}),
      ...(query.modality ? { modalities: { has: query.modality } } : {}),
      ...(query.serviceMode ? { serviceMode: query.serviceMode } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: "insensitive" as const } },
              { description: { contains: query.q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };
    const orderBy = [{ createdAt: "desc" as const }, { id: "desc" as const }];
    const radiusFilter =
      query.radiusKm !== undefined && query.latitude !== undefined && query.longitude !== undefined;

    if (radiusFilter) {
      return this.listServicesByRadius(query, pagination);
    }

    const page = await findPage(
      pagination,
      (args) =>
        this.prisma.service.findMany({
          where,
          include: serviceListInclude,
          orderBy,
          ...args,
        }),
      () => this.prisma.service.count({ where }),
    );

    return { items: page.items.map((service) => this.serializeService(service, query)), meta: page.meta };
  }

  /** Radius search runs entirely in SQL: distance filter, keyset pagination and count. */
  private async listServicesByRadius(query: ServiceFilters, pagination: PaginationQuery) {
    const conditions: Prisma.Sql[] = [
      Prisma.sql`s."isActive" = true`,
      Prisma.sql`s."providerId" IS NOT NULL`,
      Prisma.sql`s."organizationId" IS NULL`,
      Prisma.sql`'salon' = ANY(s.modalities)`,
      Prisma.sql`EXISTS (SELECT 1 FROM "Category" c WHERE c.id = s."categoryId" AND c."isActive" = true)`,
      Prisma.sql`p."isVerified" = true`,
      Prisma.sql`u."isVerified" = true`,
    ];
    if (query.modality) conditions.push(Prisma.sql`${query.modality} = ANY(s.modalities)`);
    if (query.serviceMode) conditions.push(Prisma.sql`s."serviceMode" = ${query.serviceMode}`);
    if (query.city) conditions.push(Prisma.sql`p.city ILIKE ${query.city}`);
    if (query.neighborhood) conditions.push(Prisma.sql`p.neighborhood ILIKE ${query.neighborhood}`);
    if (query.categoryId) conditions.push(Prisma.sql`s."categoryId" = ${query.categoryId}::uuid`);
    if (query.providerId) conditions.push(Prisma.sql`s."providerId" = ${query.providerId}::uuid`);
    if (query.q) {
      const pattern = likePattern(query.q);
      conditions.push(Prisma.sql`(s.name ILIKE ${pattern} OR s.description ILIKE ${pattern})`);
    }

    const distance = providerDistanceSql(query.latitude!, query.longitude!);
    const candidates = Prisma.sql`(
      SELECT s.id, ${distance} AS distance
      FROM "Service" s
      JOIN "Provider" p ON p.id = s."providerId"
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
    const services = await this.prisma.service.findMany({
      where: { id: { in: ids } },
      include: serviceListInclude,
    });
    const byId = new Map(services.map((service) => [service.id, service]));

    return {
      items: ids
        .map((id) => byId.get(id))
        .filter((service): service is ServiceListRow => service !== undefined)
        .map((service) => this.serializeService(service, query)),
      meta: {
        nextCursor: hasMore ? ids[ids.length - 1] : null,
        total: Number(totalRows[0]?.count ?? 0),
      },
    };
  }

  private serializeService(service: ServiceListRow, query?: ServiceFilters) {
    const { priceKz, travelFeeKz: _travelFeeKz, provider: providerRow, ...rest } = service;
    const { latitude: _latitude, longitude: _longitude, travelConfig: providerTravelConfig, ...publicProvider } = providerRow!;
    let resolvedPrice = Number(priceKz);
    let travelFeeKz = 0;
    if (
      service.serviceMode !== "ESTABLISHMENT" &&
      query?.latitude !== undefined &&
      query?.longitude !== undefined &&
      providerTravelConfig
    ) {
      const straight = distanceKm(
        Number(providerTravelConfig.baseLatitude),
        Number(providerTravelConfig.baseLongitude),
        query.latitude,
        query.longitude,
      );
      const real = straight * Number(providerTravelConfig.distanceFactor);
      const dist = Number(real.toFixed(2));
      if (dist <= providerTravelConfig.maxRadiusKm) {
        const tier = [...providerTravelConfig.tiers]
          .sort((a, b) => a.distanceUpToKm - b.distanceUpToKm)
          .find((t) => dist <= t.distanceUpToKm);
        if (tier) {
          travelFeeKz = Number(tier.feeKz);
          const surcharge = Math.round((Number(priceKz) * Number(service.homeSurchargePercent)) / 100);
          resolvedPrice = Number(priceKz) + surcharge + travelFeeKz;
        }
      }
    }
    return {
      ...rest,
      provider: publicProvider,
      modalities: ["salon"],
      priceKz: resolvedPrice,
      travelFeeKz,
      homeSurchargePercent: Number(service.homeSurchargePercent),
      addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
    };
  }

  async getService(id: string) {
    const service = await this.prisma.service.findFirst({
      where: {
        id,
        isActive: true,
        providerId: { not: null },
        organizationId: null,
        modalities: { has: "salon" },
        category: { isActive: true },
        provider: { isVerified: true, user: { isVerified: true } },
      },
      include: {
        category: true,
        provider: {
          include: {
            categories: { include: { category: true } },
            portfolio: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 4 },
            travelConfig: { include: { tiers: { orderBy: { distanceUpToKm: "asc" } } } },
          },
        },
        addons: true,
      },
    });
    if (!service) throw Errors.notFound("Serviço");
    const publicProvider = service.provider!;
    return {
      ...service,
      modalities: ["salon"],
      provider: publicProvider,
      priceKz: Number(service.priceKz),
      travelFeeKz: 0,
      homeSurchargePercent: Number(service.homeSurchargePercent),
      addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
    };
  }

  async createService(userId: string, input: CreateServiceInput) {
    const provider = await this.prisma.provider.findUnique({ where: { userId } });
    if (!provider) throw Errors.providerProfileRequired();
    const service = await this.prisma.service.create({
      data: {
        providerId: provider.id,
        categoryId: input.categoryId,
        name: input.name,
        description: input.description,
        priceKz: input.priceKz,
        homeSurchargePercent: input.homeSurchargePercent ?? 0,
        durationMinutes: input.durationMinutes,
        modalities: input.modalities,
        serviceMode: input.serviceMode,
        photos: input.photos,
        travelFeeKz: 0,
        isActive: input.isActive,
        addons: {
          create: input.addons.map((addon) => ({
            name: addon.name,
            priceKz: addon.priceKz,
            durationMinutes: addon.durationMinutes,
          })),
        },
      },
      include: { addons: true },
    });
    await this.prisma.servicePriceHistory?.create({
      data: {
        serviceId: service.id,
        basePriceKz: input.priceKz,
        homeSurchargePercent: input.homeSurchargePercent ?? 0,
        serviceMode: input.serviceMode,
        changedBy: userId,
      },
    });
    return {
      ...service,
      modalities: ["salon"],
      priceKz: Number(service.priceKz),
      homeSurchargePercent: Number(service.homeSurchargePercent),
      travelFeeKz: 0,
      addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
    };
  }

  async updateService(userId: string, id: string, input: Partial<CreateServiceInput>) {
    const service = await this.prisma.service.findUnique({ where: { id } });
    if (!service) throw Errors.notFound("Serviço");
    const provider = await this.prisma.provider.findUnique({ where: { userId } });
    if (!provider) throw Errors.providerProfileRequired();
    if (service.providerId !== provider.id) throw Errors.forbidden();

    const updated = await this.prisma.service.update({
      where: { id },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.description ? { description: input.description } : {}),
        ...(input.categoryId ? { categoryId: input.categoryId } : {}),
        ...(input.priceKz !== undefined ? { priceKz: input.priceKz } : {}),
        ...(input.homeSurchargePercent !== undefined ? { homeSurchargePercent: input.homeSurchargePercent } : {}),
        ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
        ...(input.modalities ? { modalities: input.modalities } : {}),
        ...(input.serviceMode ? { serviceMode: input.serviceMode } : {}),
        ...(input.photos ? { photos: input.photos } : {}),
        travelFeeKz: 0,
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.addons
          ? {
              addons: {
                deleteMany: {},
                create: input.addons.map((addon) => ({
                  name: addon.name,
                  priceKz: addon.priceKz,
                  durationMinutes: addon.durationMinutes,
                })),
              },
            }
          : {}),
      },
      include: { addons: true },
    });
    await this.prisma.servicePriceHistory?.create({
      data: {
        serviceId: updated.id,
        basePriceKz: Number(updated.priceKz),
        homeSurchargePercent: Number(updated.homeSurchargePercent),
        serviceMode: updated.serviceMode,
        changedBy: userId,
      },
    });
    return {
      ...updated,
      modalities: ["salon"],
      priceKz: Number(updated.priceKz),
      homeSurchargePercent: Number(updated.homeSurchargePercent),
      travelFeeKz: 0,
      addons: updated.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
    };
  }

  async quoteService(id: string, input: { modality: string; latitude?: number; longitude?: number }) {
    const service = await this.prisma.service.findFirst({
      where: { id, isActive: true },
      include: { provider: { include: { travelConfig: { include: { tiers: { orderBy: { distanceUpToKm: "asc" } } } } } } },
    });
    if (!service || !service.provider) throw Errors.notFound("Serviço");

    const modality = input.modality === "ESTABELECIMENTO" || input.modality === "ESTABLISHMENT"
      ? "ESTABLISHMENT"
      : "DOMICILE";

    const travelConfig = service.provider.travelConfig
      ? {
          providerId: service.provider.travelConfig.providerId,
          baseLatitude: Number(service.provider.travelConfig.baseLatitude),
          baseLongitude: Number(service.provider.travelConfig.baseLongitude),
          maxRadiusKm: service.provider.travelConfig.maxRadiusKm,
          minValueKz: service.provider.travelConfig.minValueKz === null ? null : Number(service.provider.travelConfig.minValueKz),
          distanceFactor: Number(service.provider.travelConfig.distanceFactor),
          tiers: service.provider.travelConfig.tiers.map((t) => ({ distanceUpToKm: t.distanceUpToKm, feeKz: Number(t.feeKz) })),
        }
      : null;

    if (!this.pricing) throw Errors.validation("Serviço de preços indisponível.");
    return this.pricing.calculatePrice({
      service: { priceKz: Number(service.priceKz), homeSurchargePercent: Number(service.homeSurchargePercent), serviceMode: service.serviceMode },
      modality,
      travelConfig,
      clientLatitude: input.latitude,
      clientLongitude: input.longitude,
    });
  }

  slugify(value: string): string {
    return slugify(value);
  }
}
