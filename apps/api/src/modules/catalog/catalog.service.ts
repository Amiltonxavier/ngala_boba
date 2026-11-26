import { Injectable, Inject } from "@nestjs/common";
import { CreateServiceInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { findPage, PaginationQuery } from "../../common/pagination";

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
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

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

  async listServices(query: {
    q?: string;
    categoryId?: string;
    providerId?: string;
    modality?: string;
  }, pagination: PaginationQuery) {
    const where = {
      isActive: true,
      providerId: { not: null },
      organizationId: null,
      modalities: { has: "salon" },
      provider: { isVerified: true, user: { isVerified: true } },
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.providerId ? { providerId: query.providerId } : {}),
      ...(query.modality ? { modalities: { has: query.modality } } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: "insensitive" as const } },
              { description: { contains: query.q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };
    const page = await findPage(
      pagination,
      (args) =>
        this.prisma.service.findMany({
          where,
          include: {
            category: { select: { id: true, name: true, slug: true } },
            provider: { select: { id: true, displayName: true, isVerified: true, slug: true } },
            addons: true,
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...args,
        }),
      () => this.prisma.service.count({ where }),
    );

    return {
      ...page,
      items: page.items.map(({ priceKz, travelFeeKz: _travelFeeKz, ...service }) => ({
        ...service,
        modalities: ["salon"],
        priceKz: Number(priceKz),
        travelFeeKz: 0,
        addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
      })),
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
        provider: { isVerified: true, user: { isVerified: true } },
      },
      include: {
        category: true,
        provider: { include: { categories: { include: { category: true } } } },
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
        durationMinutes: input.durationMinutes,
        modalities: input.modalities,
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
    return { ...service, modalities: ["salon"], priceKz: Number(service.priceKz), travelFeeKz: 0 };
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
        ...(input.priceKz !== undefined ? { priceKz: input.priceKz } : {}),
        ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
        ...(input.modalities ? { modalities: input.modalities } : {}),
        travelFeeKz: 0,
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      include: { addons: true },
    });
    return { ...updated, modalities: ["salon"], priceKz: Number(updated.priceKz), travelFeeKz: 0 };
  }

  slugify(value: string): string {
    return slugify(value);
  }
}
