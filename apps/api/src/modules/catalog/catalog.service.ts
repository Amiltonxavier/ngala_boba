import { Injectable, Inject } from "@nestjs/common";
import { CreateServiceInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";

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
      where: { isActive: true },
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
  }) {
    const services = await this.prisma.service.findMany({
      where: {
        isActive: true,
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
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        provider: { select: { id: true, displayName: true, isVerified: true, slug: true } },
        addons: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return services.map(({ priceKz, travelFeeKz, ...service }) => ({
      ...service,
      priceKz: Number(priceKz),
      travelFeeKz: Number(travelFeeKz),
      addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
    }));
  }

  async getService(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
      include: {
        category: true,
        provider: { include: { categories: { include: { category: true } } } },
        addons: true,
      },
    });
    if (!service) throw Errors.notFound("Serviço");
    return {
      ...service,
      priceKz: Number(service.priceKz),
      travelFeeKz: Number(service.travelFeeKz),
      addons: service.addons.map((addon) => ({ ...addon, priceKz: Number(addon.priceKz) })),
    };
  }

  async createService(userId: string, input: CreateServiceInput) {
    const provider = await this.prisma.provider.findUnique({ where: { userId } });
    if (!provider) throw new Error("O utilizador ainda não tem um perfil de profissional.");
    const service = await this.prisma.service.create({
      data: {
        providerId: provider.id,
        categoryId: input.categoryId,
        name: input.name,
        description: input.description,
        priceKz: input.priceKz,
        durationMinutes: input.durationMinutes,
        modalities: input.modalities,
        travelFeeKz: input.travelFeeKz,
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
    return { ...service, priceKz: Number(service.priceKz), travelFeeKz: Number(service.travelFeeKz) };
  }

  async updateService(userId: string, id: string, input: Partial<CreateServiceInput>) {
    const service = await this.prisma.service.findUnique({ where: { id } });
    if (!service) throw Errors.notFound("Serviço");
    const provider = await this.prisma.provider.findUniqueOrThrow({ where: { userId } });
    if (service.providerId !== provider.id) throw Errors.forbidden();

    const updated = await this.prisma.service.update({
      where: { id },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.description ? { description: input.description } : {}),
        ...(input.priceKz !== undefined ? { priceKz: input.priceKz } : {}),
        ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
        ...(input.modalities ? { modalities: input.modalities } : {}),
        ...(input.travelFeeKz !== undefined ? { travelFeeKz: input.travelFeeKz } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      include: { addons: true },
    });
    return { ...updated, priceKz: Number(updated.priceKz), travelFeeKz: Number(updated.travelFeeKz) };
  }

  slugify(value: string): string {
    return slugify(value);
  }
}
