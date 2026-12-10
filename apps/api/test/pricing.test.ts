import { describe, expect, it, vi } from "vitest";
import { PricingService, HaversineDistanceProvider } from "../src/modules/pricing/pricing.service";
import { Errors } from "../src/common/errors";

const baseConfig = {
  providerId: "provider-1",
  baseLatitude: 0,
  baseLongitude: 0,
  maxRadiusKm: 15,
  minValueKz: null as number | null,
  distanceFactor: 1.3,
  tiers: [
    { distanceUpToKm: 3, feeKz: 500 },
    { distanceUpToKm: 8, feeKz: 1500 },
    { distanceUpToKm: 15, feeKz: 3000 },
  ],
};

const baseService = { priceKz: 500, homeSurchargePercent: 0, serviceMode: "BOTH" };

describe("PricingService.calculatePrice", () => {
  const service = new PricingService({} as never);

  it("caso 1: modalidade estabelecimento devolve preco base sem taxas", async () => {
    const result = await service.calculatePrice({
      service: baseService,
      modality: "ESTABLISHMENT",
      travelConfig: null,
    });
    expect(result).toMatchObject({
      modality: "ESTABLISHMENT",
      preco_base: 500,
      preco_total: 500,
      taxa_deslocacao: 0,
      acrescimo_domicilio_valor: 0,
      distancia_km: null,
      escalao_aplicado: null,
      moeda: "AOA",
    });
  });

  it("caso 2: domicilio sem localizacao usa o menor escalao (a partir de)", async () => {
    const result = await service.calculatePrice({
      service: baseService,
      modality: "DOMICILE",
      travelConfig: baseConfig,
    });
    expect(result.preco_total).toBe(500 + 500);
    expect(result.taxa_deslocacao).toBe(500);
    expect(result.escalao_aplicado).toBe(3);
    expect(result.distancia_km).toBeNull();
  });

  it("caso 3: domicilio com localizacao dentro do raio aplica surcharge e escalao", async () => {
    const distanceProvider = { distanceKm: () => 5 } as never;
    const result = await service.calculatePrice({
      service: { priceKz: 500, homeSurchargePercent: 10, serviceMode: "BOTH" },
      modality: "DOMICILE",
      travelConfig: baseConfig,
      clientLatitude: 1,
      clientLongitude: 1,
      distanceProvider,
    });
    expect(result.distancia_km).toBe(6.5);
    expect(result.acrescimo_domicilio_percent).toBe(10);
    expect(result.acrescimo_domicilio_valor).toBe(50);
    expect(result.taxa_deslocacao).toBe(1500);
    expect(result.escalao_aplicado).toBe(8);
    expect(result.preco_total).toBe(500 + 50 + 1500);
  });

  it("caso 4: cliente fora do raio lanca FORA_DO_RAIO", async () => {
    const distanceProvider = { distanceKm: () => 100 } as never;
    await expect(
      service.calculatePrice({
        service: baseService,
        modality: "DOMICILE",
        travelConfig: baseConfig,
        clientLatitude: 1,
        clientLongitude: 1,
        distanceProvider,
      }),
    ).rejects.toMatchObject({ code: "FORA_DO_RAIO" });
  });

  it("caso 5: total abaixo do minimo lanca ABAIXO_DO_MINIMO", async () => {
    const config = { ...baseConfig, minValueKz: 10000 };
    await expect(
      service.calculatePrice({
        service: baseService,
        modality: "DOMICILE",
        travelConfig: config,
      }),
    ).rejects.toMatchObject({ code: "ABAIXO_DO_MINIMO" });
  });

  it("caso 6: modalidade nao suportada lanca MODALIDADE_INDISPONIVEL", async () => {
    const svc = { priceKz: 500, homeSurchargePercent: 0, serviceMode: "ESTABLISHMENT" };
    await expect(
      service.calculatePrice({
        service: svc,
        modality: "DOMICILE",
        travelConfig: baseConfig,
      }),
    ).rejects.toMatchObject({ code: "MODALIDADE_INDISPONIVEL" });
  });

  it("caso 7: preco base invalido lanca PRECO_INVALIDO", async () => {
    const svc = { priceKz: 0, homeSurchargePercent: 0, serviceMode: "BOTH" };
    await expect(
      service.calculatePrice({
        service: svc,
        modality: "ESTABLISHMENT",
        travelConfig: null,
      }),
    ).rejects.toMatchObject({ code: "PRECO_INVALIDO" });
  });

  it("caso 8: percentagem invalida lanca PERCENTAGEM_INVALIDA", async () => {
    const svc = { priceKz: 500, homeSurchargePercent: 150, serviceMode: "BOTH" };
    await expect(
      service.calculatePrice({
        service: svc,
        modality: "ESTABLISHMENT",
        travelConfig: null,
      }),
    ).rejects.toMatchObject({ code: "PERCENTAGEM_INVALIDA" });
  });

  it("caso 9: domicilio sem config de deslocacao lanca CONFIG_DESLOCACAO_INVALIDA", async () => {
    await expect(
      service.calculatePrice({
        service: baseService,
        modality: "DOMICILE",
        travelConfig: null,
      }),
    ).rejects.toMatchObject({ code: "CONFIG_DESLOCACAO_INVALIDA" });
  });

  it("caso 10: escalao nao encontrado dentro do raio lanca FORA_DO_RAIO", async () => {
    const config = {
      ...baseConfig,
      tiers: [{ distanceUpToKm: 1, feeKz: 500 }],
      maxRadiusKm: 15,
    };
    const distanceProvider = { distanceKm: () => 5 } as never;
    await expect(
      service.calculatePrice({
        service: baseService,
        modality: "DOMICILE",
        travelConfig: config,
        clientLatitude: 1,
        clientLongitude: 1,
        distanceProvider,
      }),
    ).rejects.toMatchObject({ code: "FORA_DO_RAIO" });
  });

  it("caso 11: BOTH permite ambas as modalidades", async () => {
    const svc = { priceKz: 500, homeSurchargePercent: 0, serviceMode: "BOTH" };
    const r1 = await service.calculatePrice({ service: svc, modality: "ESTABLISHMENT", travelConfig: null });
    const r2 = await service.calculatePrice({ service: svc, modality: "DOMICILE", travelConfig: baseConfig });
    expect(r1.modality).toBe("ESTABLISHMENT");
    expect(r2.modality).toBe("DOMICILE");
  });

  it("caso 12: DOMICILE como serviceMode rejeita ESTABLISHMENT", async () => {
    const svc = { priceKz: 500, homeSurchargePercent: 0, serviceMode: "DOMICILE" };
    await expect(
      service.calculatePrice({ service: svc, modality: "ESTABLISHMENT", travelConfig: baseConfig }),
    ).rejects.toMatchObject({ code: "MODALIDADE_INDISPONIVEL" });
  });
});

describe("PricingService.validateTravelConfig", () => {
  const service = new PricingService({} as never);

  const validInput = {
    baseLatitude: -8.9,
    baseLongitude: 13.2,
    maxRadiusKm: 15,
    minValueKz: 2000,
    distanceFactor: 1.3,
    tiers: [
      { distanceUpToKm: 3, feeKz: 500 },
      { distanceUpToKm: 8, feeKz: 1500 },
      { distanceUpToKm: 15, feeKz: 3000 },
    ],
  };

  it("aceita configuracao valida", () => {
    expect(() => service.validateTravelConfig(validInput as never)).not.toThrow();
  });

  it("rejeita latitude invalida", () => {
    expect(() => service.validateTravelConfig({ ...validInput, baseLatitude: 200 } as never)).toThrow();
    try {
      service.validateTravelConfig({ ...validInput, baseLatitude: 200 } as never);
    } catch (e) {
      expect((e as { code: string }).code).toBe("CONFIG_DESLOCACAO_INVALIDA");
    }
  });

  it("rejeita longitude invalida", () => {
    expect(() => service.validateTravelConfig({ ...validInput, baseLongitude: 200 } as never)).toThrow();
  });

  it("rejeita raio nao inteiro ou <=0", () => {
    expect(() => service.validateTravelConfig({ ...validInput, maxRadiusKm: 0 } as never)).toThrow();
    expect(() => service.validateTravelConfig({ ...validInput, maxRadiusKm: 1.5 } as never)).toThrow();
  });

  it("rejeita valor minimo negativo", () => {
    expect(() => service.validateTravelConfig({ ...validInput, minValueKz: -1 } as never)).toThrow();
  });

  it("aceita valor minimo null", () => {
    expect(() => service.validateTravelConfig({ ...validInput, minValueKz: null } as never)).not.toThrow();
  });

  it("rejeita fator de distancia <=0", () => {
    expect(() => service.validateTravelConfig({ ...validInput, distanceFactor: 0 } as never)).toThrow();
  });

  it("rejeita lista de escaloes vazia", () => {
    expect(() => service.validateTravelConfig({ ...validInput, tiers: [] } as never)).toThrow();
  });

  it("rejeita distancia de escalao invalida", () => {
    expect(() =>
      service.validateTravelConfig({ ...validInput, tiers: [{ distanceUpToKm: 0, feeKz: 100 }] } as never),
    ).toThrow();
    expect(() =>
      service.validateTravelConfig({ ...validInput, tiers: [{ distanceUpToKm: 1.5, feeKz: 100 }] } as never),
    ).toThrow();
  });

  it("rejeita escaloes duplicados", () => {
    expect(() =>
      service.validateTravelConfig({
        ...validInput,
        tiers: [
          { distanceUpToKm: 3, feeKz: 500 },
          { distanceUpToKm: 3, feeKz: 1000 },
        ],
      } as never),
    ).toThrow();
  });

  it("rejeita taxa negativa", () => {
    expect(() =>
      service.validateTravelConfig({
        ...validInput,
        tiers: [{ distanceUpToKm: 3, feeKz: -1 }],
      } as never),
    ).toThrow();
  });

  it("rejeita taxa decrescente", () => {
    expect(() =>
      service.validateTravelConfig({
        ...validInput,
        tiers: [
          { distanceUpToKm: 3, feeKz: 1500 },
          { distanceUpToKm: 8, feeKz: 500 },
        ],
      } as never),
    ).toThrow();
  });

  it("rejeita escaloes sobrepostos", () => {
    expect(() =>
      service.validateTravelConfig({
        ...validInput,
        tiers: [
          { distanceUpToKm: 5, feeKz: 500 },
          { distanceUpToKm: 3, feeKz: 1000 },
        ],
      } as never),
    ).toThrow();
  });

  it("rejeita maior escalao menor que raio maximo", () => {
    expect(() =>
      service.validateTravelConfig({
        ...validInput,
        maxRadiusKm: 20,
        tiers: [{ distanceUpToKm: 15, feeKz: 3000 }],
      } as never),
    ).toThrow();
  });
});

describe("PricingService.suggestedTiers / getTravelConfig / upsert", () => {
  it("suggestedTiers devolve os tres escaloes sugeridos", () => {
    const service = new PricingService({} as never);
    expect(service.suggestedTiers()).toEqual([
      { distanceUpToKm: 3, feeKz: 500 },
      { distanceUpToKm: 8, feeKz: 1500 },
      { distanceUpToKm: 15, feeKz: 3000 },
    ]);
  });

  it("getTravelConfig devolve null quando nao existe", async () => {
    const prisma = {
      providerTravelConfig: {
        findUnique: vi.fn(async () => null),
      },
    };
    const service = new PricingService(prisma as never);
    expect(await service.getTravelConfig("provider-1")).toBeNull();
  });

  it("getTravelConfig mapeia a config persistida", async () => {
    const prisma = {
      providerTravelConfig: {
        findUnique: vi.fn(async () => ({
          providerId: "provider-1",
          baseLatitude: 1.5,
          baseLongitude: 2.5,
          maxRadiusKm: 10,
          minValueKz: 3000,
          distanceFactor: 1.2,
          tiers: [
            { distanceUpToKm: 5, feeKz: 1000 },
            { distanceUpToKm: 10, feeKz: 2500 },
          ],
        })),
      },
    };
    const service = new PricingService(prisma as never);
    const config = await service.getTravelConfig("provider-1");
    expect(config).toEqual({
      providerId: "provider-1",
      baseLatitude: 1.5,
      baseLongitude: 2.5,
      maxRadiusKm: 10,
      minValueKz: 3000,
      distanceFactor: 1.2,
      tiers: [
        { distanceUpToKm: 5, feeKz: 1000 },
        { distanceUpToKm: 10, feeKz: 2500 },
      ],
    });
  });

  it("upsertTravelConfig valida antes de persistir", async () => {
    const prisma = {
      provider: { findUnique: vi.fn() },
      $transaction: vi.fn(),
    };
    const service = new PricingService(prisma as never);
    await expect(
      service.upsertTravelConfig("provider-1", {
        baseLatitude: 0,
        baseLongitude: 0,
        maxRadiusKm: 1,
        distanceFactor: 1,
        tiers: [],
      } as never),
    ).rejects.toMatchObject({ code: "CONFIG_DESLOCACAO_INVALIDA" });
    expect(prisma.provider.findUnique).not.toHaveBeenCalled();
  });

  it("upsertTravelConfig rejeita profissional inexistente", async () => {
    const prisma = {
      provider: { findUnique: vi.fn(async () => null) },
      $transaction: vi.fn(),
    };
    const service = new PricingService(prisma as never);
    const input = {
      baseLatitude: 0,
      baseLongitude: 0,
      maxRadiusKm: 3,
      distanceFactor: 1.3,
      tiers: [{ distanceUpToKm: 3, feeKz: 500 }],
    };
    await expect(service.upsertTravelConfig("provider-1", input as never)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("upsertTravelConfig persiste e devolve a config", async () => {
    const tx = {
      providerTravelConfig: {
        upsert: vi.fn(async () => ({})),
        findUniqueOrThrow: vi.fn(async () => ({
          providerId: "provider-1",
          baseLatitude: 0,
          baseLongitude: 0,
          maxRadiusKm: 3,
          minValueKz: null,
          distanceFactor: 1.3,
          tiers: [{ distanceUpToKm: 3, feeKz: 500 }],
        })),
      },
      providerTravelTier: {
        deleteMany: vi.fn(async () => ({})),
        createMany: vi.fn(async () => ({})),
      },
    };
    const prisma = {
      provider: { findUnique: vi.fn(async () => ({ id: "provider-1" })) },
      $transaction: vi.fn(async (cb: (tx: unknown) => unknown) => cb(tx)),
    };
    const service = new PricingService(prisma as never);
    const input = {
      baseLatitude: 0,
      baseLongitude: 0,
      maxRadiusKm: 3,
      minValueKz: null,
      distanceFactor: 1.3,
      tiers: [{ distanceUpToKm: 3, feeKz: 500 }],
    };
    const config = await service.upsertTravelConfig("provider-1", input as never);
    expect(config).toMatchObject({ providerId: "provider-1", maxRadiusKm: 3 });
    expect(tx.providerTravelTier.deleteMany).toHaveBeenCalled();
    expect(tx.providerTravelTier.createMany).toHaveBeenCalled();
  });
});

describe("HaversineDistanceProvider", () => {
  it("devolve 0 para pontos identicos", () => {
    const provider = new HaversineDistanceProvider();
    expect(provider.distanceKm(0, 0, 0, 0)).toBe(0);
  });

  it("calcula distancia positiva entre dois pontos", () => {
    const provider = new HaversineDistanceProvider();
    const d = provider.distanceKm(0, 0, 0, 1);
    expect(d).toBeGreaterThan(100);
    expect(d).toBeLessThan(120);
  });
});
