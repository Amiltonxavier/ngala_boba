import { describe, expect, it } from "vitest";
import { createServiceSchema, travelConfigSchema, travelTierSchema } from "../src";

describe("travelTierSchema (T81)", () => {
  it("aceita escalao valido", () => {
    expect(travelTierSchema.safeParse({ distanceUpToKm: 3, feeKz: 500 }).success).toBe(true);
  });

  it("rejeita distancia nao positiva", () => {
    expect(travelTierSchema.safeParse({ distanceUpToKm: 0, feeKz: 500 }).success).toBe(false);
    expect(travelTierSchema.safeParse({ distanceUpToKm: -1, feeKz: 500 }).success).toBe(false);
  });

  it("rejeita taxa negativa", () => {
    expect(travelTierSchema.safeParse({ distanceUpToKm: 3, feeKz: -1 }).success).toBe(false);
  });

  it("rejeita distancia nao inteira", () => {
    expect(travelTierSchema.safeParse({ distanceUpToKm: 3.5, feeKz: 500 }).success).toBe(false);
  });
});

describe("travelConfigSchema (T81)", () => {
  const base = {
    baseLatitude: -8.9,
    baseLongitude: 13.2,
    maxRadiusKm: 15,
    distanceFactor: 1.3,
    tiers: [{ distanceUpToKm: 15, feeKz: 3000 }],
  };

  it("aceita config valida com minValueKz null", () => {
    expect(travelConfigSchema.safeParse({ ...base, minValueKz: null }).success).toBe(true);
  });

  it("aceita config sem minValueKz (opcional)", () => {
    expect(travelConfigSchema.safeParse(base).success).toBe(true);
  });

  it("rejeita latitude fora do intervalo", () => {
    expect(travelConfigSchema.safeParse({ ...base, baseLatitude: 200 }).success).toBe(false);
  });

  it("rejeita longitude fora do intervalo", () => {
    expect(travelConfigSchema.safeParse({ ...base, baseLongitude: 200 }).success).toBe(false);
  });

  it("rejeita raio nao positivo", () => {
    expect(travelConfigSchema.safeParse({ ...base, maxRadiusKm: 0 }).success).toBe(false);
  });

  it("rejeita raio acima de 500", () => {
    expect(travelConfigSchema.safeParse({ ...base, maxRadiusKm: 501 }).success).toBe(false);
  });

  it("rejeita fator de distancia > 10", () => {
    expect(travelConfigSchema.safeParse({ ...base, distanceFactor: 11 }).success).toBe(false);
  });

  it("rejeita fator de distancia <= 0", () => {
    expect(travelConfigSchema.safeParse({ ...base, distanceFactor: 0 }).success).toBe(false);
  });

  it("rejeita lista de escaloes vazia", () => {
    expect(travelConfigSchema.safeParse({ ...base, tiers: [] }).success).toBe(false);
  });

  it("rejeita campos extra (strict)", () => {
    expect(travelConfigSchema.safeParse({ ...base, foo: "bar" }).success).toBe(false);
  });

  it("aplica default 1.3 ao distanceFactor", () => {
    const { distanceFactor, ...rest } = base;
    const parsed = travelConfigSchema.safeParse(rest);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.distanceFactor).toBe(1.3);
  });

  it("rejeita minValueKz negativo", () => {
    expect(travelConfigSchema.safeParse({ ...base, minValueKz: -1 }).success).toBe(false);
  });
});

describe("createServiceSchema homeSurchargePercent (T81)", () => {
  const baseService = {
    categoryId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    name: "Tranças box braids",
    description: "Tranças feitas no estabelecimento.",
    priceKz: 15000,
    durationMinutes: 120,
    modalities: ["salon"],
  };

  it("aceita homeSurchargePercent opcional", () => {
    expect(createServiceSchema.safeParse(baseService).success).toBe(true);
  });

  it("aceita homeSurchargePercent entre 0 e 100", () => {
    expect(createServiceSchema.safeParse({ ...baseService, homeSurchargePercent: 0 }).success).toBe(true);
    expect(createServiceSchema.safeParse({ ...baseService, homeSurchargePercent: 100 }).success).toBe(true);
  });

  it("rejeita homeSurchargePercent fora do intervalo", () => {
    expect(createServiceSchema.safeParse({ ...baseService, homeSurchargePercent: -1 }).success).toBe(false);
    expect(createServiceSchema.safeParse({ ...baseService, homeSurchargePercent: 101 }).success).toBe(false);
  });

  it("rejeita homeSurchargePercent nao inteiro", () => {
    expect(createServiceSchema.safeParse({ ...baseService, homeSurchargePercent: 10.5 }).success).toBe(false);
  });
});
