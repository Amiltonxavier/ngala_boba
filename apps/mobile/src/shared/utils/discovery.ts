import type { GeographyLocation, ProviderFilters } from "../../services/types";

/** Filters the MVP discovery flow can apply to `GET /providers`. */
export type DiscoveryFilters = {
  q: string;
  categoryId: string;
  city: string;
  neighborhood: string;
  radiusKm: number | null;
  latitude: number | null;
  longitude: number | null;
  serviceMode: "" | "ESTABLISHMENT" | "DOMICILE" | "BOTH";
};

/** Keeps the active search but moves it to a newly saved location. */
export function filtersForLocation(
  filters: DiscoveryFilters,
  city: string,
  neighborhood: string,
): DiscoveryFilters {
  return {
    ...filters,
    city,
    neighborhood,
    radiusKm: null,
    latitude: null,
    longitude: null,
  };
}

export const emptyDiscoveryFilters: DiscoveryFilters = {
  q: "",
  categoryId: "",
  city: "",
  neighborhood: "",
  radiusKm: null,
  latitude: null,
  longitude: null,
  serviceMode: "",
};

/** Drops empty values so the API only receives active filters. */
export function providerFiltersFor(filters: DiscoveryFilters): ProviderFilters {
  return {
    ...(filters.q.trim() ? { q: filters.q.trim() } : {}),
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.city.trim() ? { city: filters.city.trim() } : {}),
    ...(filters.neighborhood.trim() ? { neighborhood: filters.neighborhood.trim() } : {}),
    ...(hasRadius(filters) ? { radiusKm: filters.radiusKm!, latitude: filters.latitude!, longitude: filters.longitude! } : {}),
  };
}

/** Radius only has meaning when the area coordinates are known. */
export function hasRadius(filters: DiscoveryFilters): boolean {
  return (
    filters.radiusKm !== null &&
    filters.latitude !== null &&
    filters.longitude !== null &&
    Number.isFinite(filters.latitude) &&
    Number.isFinite(filters.longitude)
  );
}

/** Number of active filters shown next to the C10 filter entry. */
export function activeFilterCount(filters: DiscoveryFilters): number {
  let count = 0;
  if (filters.categoryId) count += 1;
  if (filters.city.trim()) count += 1;
  if (filters.neighborhood.trim()) count += 1;
  if (filters.radiusKm !== null) count += 1;
  if (filters.serviceMode) count += 1;
  return count;
}

const coordinate = (value: number | string | null | undefined): number | null => {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/**
 * Coordinates for the filtered area, preferring the neighbourhood over the
 * wider city. Geography without coordinates cannot support a radius filter.
 */
export function areaCoordinates(
  places: GeographyLocation[] | undefined,
  city: string,
  neighborhood: string,
): { latitude: number; longitude: number } | null {
  const wanted = [neighborhood.trim().toLowerCase(), city.trim().toLowerCase()].filter(Boolean);
  for (const name of wanted) {
    const match = (places ?? []).find((place) => place.name.trim().toLowerCase() === name);
    if (!match) continue;
    const latitude = coordinate(match.latitude);
    const longitude = coordinate(match.longitude);
    if (latitude !== null && longitude !== null) return { latitude, longitude };
  }
  return null;
}

export interface ProviderZonePoint {
  key: string;
  label: string;
  latitude: number;
  longitude: number;
  count: number;
  providerIds: string[];
}

/**
 * Groups discovery results by their public zone. Exact provider coordinates
 * stay private; the map only receives the known centroid of each neighbourhood
 * (or city when the neighbourhood has no coordinates).
 */
export function providerZonePoints(
  providers: Array<{ id: string; city: string; neighborhood: string }>,
  places: GeographyLocation[] | undefined,
): ProviderZonePoint[] {
  const points = new Map<string, ProviderZonePoint>();
  for (const provider of providers) {
    const coordinates = areaCoordinates(places, provider.city, provider.neighborhood);
    if (!coordinates) continue;
    const key = `${provider.city.trim().toLowerCase()}|${provider.neighborhood.trim().toLowerCase()}`;
    const label = [provider.neighborhood, provider.city].map((part) => part.trim()).filter(Boolean).join(", ");
    const existing = points.get(key);
    if (existing) {
      existing.count += 1;
      existing.providerIds.push(provider.id);
    } else {
      points.set(key, {
        key,
        label,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        count: 1,
        providerIds: [provider.id],
      });
    }
  }
  return [...points.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** Nearest first; providers without a computed distance keep their API order at the end. */
export function sortProvidersByDistance<T extends { distanceFromUserKm?: number | null }>(providers: T[]): T[] {
  return [...providers].sort((a, b) => {
    const left = a.distanceFromUserKm;
    const right = b.distanceFromUserKm;
    if (left === null || left === undefined) return right === null || right === undefined ? 0 : 1;
    if (right === null || right === undefined) return -1;
    return left - right;
  });
}
