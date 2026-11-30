import { Injectable, Inject } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";

type Place = {
  id: string;
  name: string;
  type: string;
  latitude: unknown;
  longitude: unknown;
  parent: { name: string } | null;
};

function distanceKm(latitude: number, longitude: number, placeLatitude: number, placeLongitude: number) {
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const deltaLatitude = toRadians(placeLatitude - latitude);
  const deltaLongitude = toRadians(placeLongitude - longitude);
  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(toRadians(latitude)) *
      Math.cos(toRadians(placeLatitude)) *
      Math.sin(deltaLongitude / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

@Injectable()
export class GeographyService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  list(type?: string, parentId?: string) {
    return this.prisma.geoLocation.findMany({
      where: {
        ...(type ? { type } : {}),
        ...(parentId ? { parentId } : {}),
      },
      orderBy: { name: "asc" },
    });
  }

  get(id: string) {
    return this.prisma.geoLocation.findUnique({ where: { id }, include: { children: true } });
  }

  /**
   * Turns device coordinates into the closest known municipality/neighbourhood.
   * The static MVP geography has no street-level reverse geocoding, so this is
   * deliberately a nearest-area lookup and never stores the exact coordinates.
   */
  async reverse(latitude: number, longitude: number) {
    const places = (await this.prisma.geoLocation.findMany({
      where: { latitude: { not: null }, longitude: { not: null } },
      select: {
        id: true,
        name: true,
        type: true,
        latitude: true,
        longitude: true,
        parent: { select: { name: true } },
      },
    })) as Place[];

    const ranked = places
      .map((place) => {
        const placeLatitude = Number(place.latitude);
        const placeLongitude = Number(place.longitude);
        return {
          ...place,
          distanceKm: distanceKm(latitude, longitude, placeLatitude, placeLongitude),
        };
      })
      .filter((place) => Number.isFinite(place.distanceKm))
      .sort((left, right) => left.distanceKm - right.distanceKm);

    if (ranked.length === 0) throw Errors.geographyUnavailable();

    const area =
      ranked.find((place) => place.type === "neighborhood" || place.type === "municipality") ??
      ranked[0]!;
    const city =
      area.parent?.name ??
      ranked.find((place) => place.type === "province" || place.type === "city")?.name ??
      area.name;

    return {
      city,
      neighborhood: area.name,
      distanceKm: Number(area.distanceKm.toFixed(1)),
    };
  }
}
