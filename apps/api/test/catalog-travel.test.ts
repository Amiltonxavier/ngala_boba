import { describe, expect, it, vi } from "vitest";
import { CatalogService } from "../src/modules/catalog/catalog.service";
import { PricingService } from "../src/modules/pricing/pricing.service";

function buildPrisma(overrides: Record<string, unknown> = {}) {
  return {
    provider: {
      findUnique: vi.fn(async () => ({ id: "provider-1" })),
    },
    service: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "service-1",
        travelFeeKz: 0,
        ...data,
        addons: [],
      })),
      findUnique: vi.fn(async () => ({ id: "service-1", providerId: "provider-1" })),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
        id: "service-1",
        travelFeeKz: 0,
        ...data,
        addons: [],
      })),
      findFirst: vi.fn(),
      findMany: vi.fn(async () => []),
      count: vi.fn(async () => 0),
    },
    servicePriceHistory: {
      create: vi.fn(async (args: unknown) => args),
    },
    $queryRaw: vi.fn(async () => []),
    ...overrides,
  };
}

const base = {
  categoryId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  name: "Tranças box braids",
  description: "Tranças feitas no estabelecimento.",
  priceKz: 15000,
  durationMinutes: 120,
  modalities: ["salon" as const],
  photos: [],
  addons: [],
  isActive: true,
};

describe("CatalogService T81 create/update homeSurchargePercent", () => {
  it("persiste homeSurchargePercent ao criar servico", async () => {
    const prisma = buildPrisma();
    const service = new CatalogService(prisma as never);
    const created = await service.createService("user-1", {
      ...base,
      serviceMode: "DOMICILE",
      homeSurchargePercent: 15,
    });
    expect(prisma.service.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ homeSurchargePercent: 15, serviceMode: "DOMICILE" }) }),
    );
    expect(prisma.servicePriceHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          serviceId: "service-1",
          basePriceKz: 15000,
          homeSurchargePercent: 15,
          serviceMode: "DOMICILE",
          changedBy: "user-1",
        }),
      }),
    );
    expect(created).toMatchObject({ homeSurchargePercent: 15 });
  });

  it("usa 0 por defeito quando homeSurchargePercent nao e indicado", async () => {
    const prisma = buildPrisma();
    const service = new CatalogService(prisma as never);
    await service.createService("user-1", { ...base, serviceMode: "ESTABLISHMENT" });
    expect(prisma.service.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ homeSurchargePercent: 0 }) }),
    );
  });

  it("persiste homeSurchargePercent ao actualizar servico", async () => {
    const prisma = buildPrisma();
    const service = new CatalogService(prisma as never);
    await service.updateService("user-1", "service-1", { homeSurchargePercent: 20, priceKz: 16000 });
    expect(prisma.service.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ homeSurchargePercent: 20, priceKz: 16000 }),
      }),
    );
    expect(prisma.servicePriceHistory.create).toHaveBeenCalled();
  });

  it("nao cria historico quando servicePriceHistory ausente", async () => {
    const prisma = buildPrisma();
    delete (prisma as { servicePriceHistory?: unknown }).servicePriceHistory;
    const service = new CatalogService(prisma as never);
    await expect(service.createService("user-1", { ...base, serviceMode: "ESTABLISHMENT" })).resolves.toBeDefined();
  });
});

describe("CatalogService T81 quoteService", () => {
  it("delega no PricingService e normaliza modalidade ESTABELECIMENTO", async () => {
    const composition = {
      modality: "ESTABLISHMENT",
      preco_base: 15000,
      acrescimo_domicilio_percent: 0,
      acrescimo_domicilio_valor: 0,
      distancia_km: null,
      taxa_deslocacao: 0,
      escalao_aplicado: null,
      preco_total: 15000,
      moeda: "AOA",
    };
    const pricing = { calculatePrice: vi.fn(async () => composition) } as unknown as PricingService;
    const prisma = buildPrisma();
    prisma.service.findFirst = vi.fn(async () => ({
      id: "service-1",
      priceKz: 15000,
      homeSurchargePercent: 10,
      serviceMode: "ESTABLISHMENT",
      provider: {
        travelConfig: null,
      },
    }));
    const service = new CatalogService(prisma as never, pricing);
    const result = await service.quoteService("service-1", {
      modality: "ESTABELECIMENTO",
      latitude: 1,
      longitude: 2,
    });
    expect(result).toEqual(composition);
    expect(pricing.calculatePrice).toHaveBeenCalledWith(
      expect.objectContaining({
        service: { priceKz: 15000, homeSurchargePercent: 10, serviceMode: "ESTABLISHMENT" },
        modality: "ESTABLISHMENT",
        clientLatitude: 1,
        clientLongitude: 2,
      }),
    );
  });

  it("lanca quando servico inexistente", async () => {
    const prisma = buildPrisma();
    prisma.service.findFirst = vi.fn(async () => null);
    const service = new CatalogService(prisma as never, new PricingService({} as never));
    await expect(service.quoteService("service-1", { modality: "DOMICILE" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("lanca quando PricingService ausente", async () => {
    const prisma = buildPrisma();
    prisma.service.findFirst = vi.fn(async () => ({
      id: "service-1",
      priceKz: 15000,
      homeSurchargePercent: 0,
      serviceMode: "ESTABLISHMENT",
      provider: { travelConfig: null },
    }));
    const service = new CatalogService(prisma as never);
    await expect(service.quoteService("service-1", { modality: "ESTABLISHMENT" })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("CatalogService T81 serializeService travel pricing", () => {
  function travelConfig() {
    return {
      providerId: "provider-1",
      baseLatitude: 0,
      baseLongitude: 0,
      maxRadiusKm: 15,
      minValueKz: null,
      distanceFactor: 1.3,
      tiers: [
        { distanceUpToKm: 3, feeKz: 500 },
        { distanceUpToKm: 8, feeKz: 1500 },
        { distanceUpToKm: 15, feeKz: 3000 },
      ],
    };
  }

  it("calcula preco com surcharge e taxa quando lat/lng e modo nao-estabelecimento", async () => {
    const prisma = buildPrisma();
    const row = {
      id: "service-1",
      name: "Corte",
      description: "desc",
      priceKz: 500,
      travelFeeKz: 0,
      modalities: ["salon"],
      createdAt: new Date("2026-11-26T10:00:00.000Z"),
      homeSurchargePercent: 10,
      serviceMode: "DOMICILE",
      category: { id: "cat-1", name: "Cabeleireiro", slug: "cabeleireiro" },
      addons: [],
      provider: {
        id: "provider-1",
        displayName: "Ana",
        isVerified: true,
        slug: "ana",
        photoUrl: null,
        city: "Luanda",
        neighborhood: "Talatona",
        latitude: 0,
        longitude: 0,
        portfolio: [],
        travelConfig: {
          providerId: "provider-1",
          baseLatitude: 0,
          baseLongitude: 0,
          maxRadiusKm: 15,
          minValueKz: null,
          distanceFactor: 1.3,
          tiers: [
            { distanceUpToKm: 3, feeKz: 500 },
            { distanceUpToKm: 8, feeKz: 1500 },
            { distanceUpToKm: 15, feeKz: 3000 },
          ],
        },
      },
    };
    prisma.service.findMany = vi.fn(async () => [row]);
    prisma.service.count = vi.fn(async () => 1);
    const service = new CatalogService(prisma as never);
    const page = await service.listServices({ latitude: 0, longitude: 0.01 }, { limit: 20 });
    const item = page.items[0] as { priceKz: number; travelFeeKz: number; homeSurchargePercent: number };
    // straight distance ~1.11km *1.3 = 1.44 -> tier 3 fee 500; surcharge 50
    expect(item.travelFeeKz).toBe(500);
    expect(item.priceKz).toBe(500 + 50 + 500);
    expect(item.homeSurchargePercent).toBe(10);
  });

  it("mantem preco base quando modo estabelecimento", async () => {
    const prisma = buildPrisma();
    const row = {
      id: "service-2",
      name: "Corte",
      description: "desc",
      priceKz: 500,
      travelFeeKz: 0,
      modalities: ["salon"],
      createdAt: new Date("2026-11-26T10:00:00.000Z"),
      homeSurchargePercent: 0,
      serviceMode: "ESTABLISHMENT",
      category: { id: "cat-1", name: "Cabeleireiro", slug: "cabeleireiro" },
      addons: [],
      provider: {
        id: "provider-1",
        displayName: "Ana",
        isVerified: true,
        slug: "ana",
        photoUrl: null,
        city: "Luanda",
        neighborhood: "Talatona",
        latitude: 0,
        longitude: 0,
        portfolio: [],
        travelConfig: travelConfig(),
      },
    };
    prisma.service.findMany = vi.fn(async () => [row]);
    prisma.service.count = vi.fn(async () => 1);
    const service = new CatalogService(prisma as never);
    const page = await service.listServices({ latitude: 0, longitude: 0.01 }, { limit: 20 });
    const item = page.items[0] as { priceKz: number; travelFeeKz: number };
    expect(item.priceKz).toBe(500);
    expect(item.travelFeeKz).toBe(0);
  });

  it("filtra por serviceMode", async () => {
    const prisma = buildPrisma();
    prisma.service.findMany = vi.fn(async () => []);
    prisma.service.count = vi.fn(async () => 0);
    const service = new CatalogService(prisma as never);
    await service.listServices({ serviceMode: "DOMICILE" }, { limit: 20 });
    expect(prisma.service.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ serviceMode: "DOMICILE" }),
      }),
    );
  });

  it("exclui taxa quando cliente fora do raio", async () => {
    const prisma = buildPrisma();
    const row = {
      id: "service-3",
      name: "Corte",
      description: "desc",
      priceKz: 500,
      travelFeeKz: 0,
      modalities: ["salon"],
      createdAt: new Date("2026-11-26T10:00:00.000Z"),
      homeSurchargePercent: 10,
      serviceMode: "BOTH",
      category: { id: "cat-1", name: "Cabeleireiro", slug: "cabeleireiro" },
      addons: [],
      provider: {
        id: "provider-1",
        displayName: "Ana",
        isVerified: true,
        slug: "ana",
        photoUrl: null,
        city: "Luanda",
        neighborhood: "Talatona",
        latitude: 0,
        longitude: 0,
        portfolio: [],
        travelConfig: {
          providerId: "provider-1",
          baseLatitude: 0,
          baseLongitude: 0,
          maxRadiusKm: 1,
          minValueKz: null,
          distanceFactor: 1.3,
          tiers: [{ distanceUpToKm: 1, feeKz: 500 }],
        },
      },
    };
    prisma.service.findMany = vi.fn(async () => [row]);
    prisma.service.count = vi.fn(async () => 1);
    const service = new CatalogService(prisma as never);
    const page = await service.listServices({ latitude: 0, longitude: 10 }, { limit: 20 });
    const item = page.items[0] as { priceKz: number; travelFeeKz: number };
    expect(item.travelFeeKz).toBe(0);
    expect(item.priceKz).toBe(500);
  });
});

describe("CatalogService T81 getService", () => {
  it("devolve homeSurchargePercent", async () => {
    const prisma = buildPrisma();
    prisma.service.findFirst = vi.fn(async () => ({
      id: "service-1",
      priceKz: 500,
      homeSurchargePercent: 12,
      addons: [],
      provider: { travelConfig: null },
      category: { id: "cat-1", name: "C", slug: "c" },
    }));
    const service = new CatalogService(prisma as never);
    const result = await service.getService("service-1");
    expect(result).toMatchObject({ homeSurchargePercent: 12, travelFeeKz: 0 });
  });
});
