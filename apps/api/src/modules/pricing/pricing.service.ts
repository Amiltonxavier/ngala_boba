import { Injectable, Inject } from "@nestjs/common";
import { distanceKm } from "@ngala/shared";
import { TravelConfigInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { Prisma } from "../../generated/prisma/client";
import { Errors } from "../../common/errors";

export type ServiceMode = "ESTABLISHMENT" | "DOMICILE" | "BOTH";

export interface TravelTier {
  distanceUpToKm: number;
  feeKz: number;
}

export interface TravelConfig {
  providerId: string;
  baseLatitude: number;
  baseLongitude: number;
  maxRadiusKm: number;
  minValueKz: number | null;
  distanceFactor: number;
  tiers: TravelTier[];
}

export interface PriceComposition {
  modality: "ESTABLISHMENT" | "DOMICILE";
  preco_base: number;
  acrescimo_domicilio_percent: number;
  acrescimo_domicilio_valor: number;
  distancia_km: number | null;
  taxa_deslocacao: number;
  escalao_aplicado: number | null;
  preco_total: number;
  moeda: string;
}

export interface DistanceProvider {
  distanceKm(fromLatitude: number, fromLongitude: number, toLatitude: number, toLongitude: number): number;
}

export class HaversineDistanceProvider implements DistanceProvider {
  distanceKm(fromLatitude: number, fromLongitude: number, toLatitude: number, toLongitude: number): number {
    return distanceKm(fromLatitude, fromLongitude, toLatitude, toLongitude);
  }
}

@Injectable()
export class PricingService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async getTravelConfig(providerId: string): Promise<TravelConfig | null> {
    const config = await this.prisma.providerTravelConfig.findUnique({
      where: { providerId },
      include: { tiers: { orderBy: { distanceUpToKm: "asc" } } },
    });
    if (!config) return null;
    return {
      providerId: config.providerId,
      baseLatitude: Number(config.baseLatitude),
      baseLongitude: Number(config.baseLongitude),
      maxRadiusKm: config.maxRadiusKm,
      minValueKz: config.minValueKz === null ? null : Number(config.minValueKz),
      distanceFactor: Number(config.distanceFactor),
      tiers: config.tiers.map((tier) => ({
        distanceUpToKm: tier.distanceUpToKm,
        feeKz: Number(tier.feeKz),
      })),
    };
  }

  suggestedTiers() {
    return [
      { distanceUpToKm: 3, feeKz: 500 },
      { distanceUpToKm: 8, feeKz: 1500 },
      { distanceUpToKm: 15, feeKz: 3000 },
    ];
  }

  validateTravelConfig(input: TravelConfigInput): void {
    if (input.baseLatitude < -90 || input.baseLatitude > 90) throw Errors.invalidTravelConfig("Latitude base inválida.");
    if (input.baseLongitude < -180 || input.baseLongitude > 180) throw Errors.invalidTravelConfig("Longitude base inválida.");
    if (!Number.isInteger(input.maxRadiusKm) || input.maxRadiusKm <= 0) throw Errors.invalidTravelConfig("Raio máximo inválido.");
    if (input.minValueKz !== null && input.minValueKz !== undefined && input.minValueKz < 0) throw Errors.invalidTravelConfig("Valor mínimo inválido.");
    if (input.distanceFactor <= 0) throw Errors.invalidTravelConfig("Fator de distância inválido.");
    if (!Array.isArray(input.tiers) || input.tiers.length === 0) throw Errors.invalidTravelConfig("Indica pelo menos um escalão.");

    const seen = new Set<number>();
    let previousFee = -1;
    let previousLimit = 0;
    const sorted = [...input.tiers].sort((a, b) => a.distanceUpToKm - b.distanceUpToKm);
    for (const tier of sorted) {
      if (!Number.isInteger(tier.distanceUpToKm) || tier.distanceUpToKm <= 0) throw Errors.invalidTravelConfig("Distância do escalão inválida.");
      if (seen.has(tier.distanceUpToKm)) throw Errors.invalidTravelConfig("Escalões sobrepostos.");
      seen.add(tier.distanceUpToKm);
      if (tier.feeKz < 0) throw Errors.invalidTravelConfig("Taxa negativa.");
      if (tier.feeKz < previousFee) throw Errors.invalidTravelConfig("Taxa decrescente.");
      if (tier.distanceUpToKm <= previousLimit && previousLimit !== 0) throw Errors.invalidTravelConfig("Escalões sobrepostos.");
      previousFee = tier.feeKz;
      previousLimit = tier.distanceUpToKm;
    }
    if (sorted[sorted.length - 1].distanceUpToKm < input.maxRadiusKm) {
      throw Errors.invalidTravelConfig("O maior escalão tem de cobrir o raio máximo.");
    }
  }

  async upsertTravelConfig(providerId: string, input: TravelConfigInput): Promise<TravelConfig> {
    this.validateTravelConfig(input);
    const provider = await this.prisma.provider.findUnique({ where: { id: providerId } });
    if (!provider) throw Errors.notFound("Profissional");

    const config = await this.prisma.$transaction(async (tx) => {
      await tx.providerTravelConfig.upsert({
        where: { providerId },
        create: {
          providerId,
          baseLatitude: input.baseLatitude,
          baseLongitude: input.baseLongitude,
          maxRadiusKm: input.maxRadiusKm,
          minValueKz: input.minValueKz ?? null,
          distanceFactor: input.distanceFactor,
        },
        update: {
          baseLatitude: input.baseLatitude,
          baseLongitude: input.baseLongitude,
          maxRadiusKm: input.maxRadiusKm,
          minValueKz: input.minValueKz ?? null,
          distanceFactor: input.distanceFactor,
        },
      });
      await tx.providerTravelTier.deleteMany({ where: { providerId } });
      await tx.providerTravelTier.createMany({
        data: input.tiers.map((tier) => ({
          providerId,
          distanceUpToKm: tier.distanceUpToKm,
          feeKz: tier.feeKz,
        })),
      });
      return tx.providerTravelConfig.findUniqueOrThrow({
        where: { providerId },
        include: { tiers: { orderBy: { distanceUpToKm: "asc" } } },
      });
    });

    return {
      providerId: config.providerId,
      baseLatitude: Number(config.baseLatitude),
      baseLongitude: Number(config.baseLongitude),
      maxRadiusKm: config.maxRadiusKm,
      minValueKz: config.minValueKz === null ? null : Number(config.minValueKz),
      distanceFactor: Number(config.distanceFactor),
      tiers: config.tiers.map((tier) => ({ distanceUpToKm: tier.distanceUpToKm, feeKz: Number(tier.feeKz) })),
    };
  }

  async calculatePrice(params: {
    service: { priceKz: number | string; homeSurchargePercent: number | string; serviceMode: string };
    modality: "ESTABLISHMENT" | "DOMICILE";
    travelConfig: TravelConfig | null;
    clientLatitude?: number;
    clientLongitude?: number;
    distanceProvider?: DistanceProvider;
  }): Promise<PriceComposition> {
    const base = Number(params.service.priceKz);
    if (!Number.isFinite(base) || base <= 0) throw Errors.invalidPrice();
    const mode = params.service.serviceMode as ServiceMode;
    const surchargePercent = Number(params.service.homeSurchargePercent);

    if (surchargePercent < 0 || surchargePercent > 100 || !Number.isFinite(surchargePercent)) {
      throw Errors.invalidPercentage();
    }

    const supports = (m: "ESTABLISHMENT" | "DOMICILE") => {
      if (mode === "BOTH") return true;
      if (mode === "ESTABLISHMENT") return m === "ESTABLISHMENT";
      if (mode === "DOMICILE") return m === "DOMICILE";
      return false;
    };

    if (!supports(params.modality)) throw Errors.modalityUnavailable();

    if (params.modality === "ESTABLISHMENT") {
      return {
        modality: "ESTABLISHMENT",
        preco_base: base,
        acrescimo_domicilio_percent: 0,
        acrescimo_domicilio_valor: 0,
        distancia_km: null,
        taxa_deslocacao: 0,
        escalao_aplicado: null,
        preco_total: base,
        moeda: "AOA",
      };
    }

    // DOMICILE
    const config = params.travelConfig;
    if (!config) throw Errors.invalidTravelConfig("Configuração de deslocação em falta.");

    const provider = params.distanceProvider ?? new HaversineDistanceProvider();

    let distanceKmValue: number | null = null;
    let taxa = 0;
    let escalao: number | null = null;

    const sortedTiers = [...config.tiers].sort((a, b) => a.distanceUpToKm - b.distanceUpToKm);

    if (params.clientLatitude !== undefined && params.clientLongitude !== undefined) {
      const straight = provider.distanceKm(config.baseLatitude, config.baseLongitude, params.clientLatitude, params.clientLongitude);
      const real = straight * config.distanceFactor;
      distanceKmValue = Number(real.toFixed(2));
      if (distanceKmValue > config.maxRadiusKm) throw Errors.outOfRadius();
      const tier = sortedTiers.find((t) => distanceKmValue! <= t.distanceUpToKm);
      if (!tier) throw Errors.outOfRadius();
      taxa = tier.feeKz;
      escalao = tier.distanceUpToKm;
    } else {
      // no location: use lowest tier for "a partir de"
      if (sortedTiers.length > 0) {
        taxa = sortedTiers[0].feeKz;
        escalao = sortedTiers[0].distanceUpToKm;
      }
    }

    const surchargeValue = Math.round((base * surchargePercent) / 100);
    const total = base + surchargeValue + taxa;
    if (config.minValueKz !== null && total < config.minValueKz) throw Errors.belowMinimum();

    return {
      modality: "DOMICILE",
      preco_base: base,
      acrescimo_domicilio_percent: surchargePercent,
      acrescimo_domicilio_valor: surchargeValue,
      distancia_km: distanceKmValue,
      taxa_deslocacao: taxa,
      escalao_aplicado: escalao,
      preco_total: total,
      moeda: "AOA",
    };
  }
}
