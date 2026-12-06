/**
 * Geometry for the static service-location map. The map is a fixed viewport of
 * OpenStreetMap-derived CARTO tiles centred on the agreed location: no gestures,
 * no tracking and no live position updates. The OSM tile server rejects app
 * requests with 403; CARTO's basemap allows this read-only use with attribution.
 */

export const MAP_TILE_SIZE = 256;
export const MAP_ZOOM = 15;
export const MIN_MAP_ZOOM = 11;
export const MAX_MAP_ZOOM = 18;
export const MAP_WIDTH = 320;
export const MAP_HEIGHT = 200;

/** Web Mercator accepts latitudes up to this limit (the poles are infinite). */
const MAX_LATITUDE = 85.05112878;
const TILE_BASE_URL = "https://a.basemaps.cartocdn.com/rastertiles/voyager";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface MapTile {
  key: string;
  url: string;
  left: number;
  top: number;
}

export interface MapLocation {
  label?: string | null;
  city?: string | null;
  neighborhood?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

function finite(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Reads Prisma `Decimal` strings and rejects values outside the map range. */
export function toCoordinates(
  latitude: number | string | null | undefined,
  longitude: number | string | null | undefined,
): Coordinates | null {
  const parsedLatitude = finite(latitude);
  const parsedLongitude = finite(longitude);
  if (parsedLatitude === null || parsedLongitude === null) return null;
  if (parsedLatitude < -MAX_LATITUDE || parsedLatitude > MAX_LATITUDE) return null;
  if (parsedLongitude < -180 || parsedLongitude > 180) return null;
  return { latitude: parsedLatitude, longitude: parsedLongitude };
}

function worldPixel({ latitude, longitude }: Coordinates, zoom: number) {
  const scale = MAP_TILE_SIZE * 2 ** zoom;
  const radians = (latitude * Math.PI) / 180;
  const sinLatitude = Math.sin(radians);
  return {
    x: ((longitude + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sinLatitude) / (1 - sinLatitude)) / (4 * Math.PI)) * scale,
  };
}

/**
 * Tiles that cover the fixed viewport, positioned so the requested coordinates
 * fall exactly in the centre of the map.
 */
export function mapTiles(
  coordinates: Coordinates,
  width = MAP_WIDTH,
  height = MAP_HEIGHT,
  zoom = MAP_ZOOM,
): MapTile[] {
  const centre = worldPixel(coordinates, zoom);
  const left = centre.x - width / 2;
  const top = centre.y - height / 2;
  const lastIndex = 2 ** zoom - 1;
  const firstTileX = Math.floor(left / MAP_TILE_SIZE);
  const lastTileX = Math.floor((left + width - 1) / MAP_TILE_SIZE);
  const firstTileY = Math.floor(top / MAP_TILE_SIZE);
  const lastTileY = Math.floor((top + height - 1) / MAP_TILE_SIZE);
  const tiles: MapTile[] = [];

  for (let tileY = firstTileY; tileY <= lastTileY; tileY += 1) {
    for (let tileX = firstTileX; tileX <= lastTileX; tileX += 1) {
      if (tileX < 0 || tileX > lastIndex || tileY < 0 || tileY > lastIndex) continue;
      tiles.push({
        key: `${zoom}/${tileX}/${tileY}`,
        url: `${TILE_BASE_URL}/${zoom}/${tileX}/${tileY}.png`,
        left: tileX * MAP_TILE_SIZE - left,
        top: tileY * MAP_TILE_SIZE - top,
      });
    }
  }

  return tiles;
}

/**
 * Pixel position of `point` inside a viewport centred on `centre`. The centre
 * itself lands exactly on the midpoint, so the service marker can be placed
 * relative to the user while the map follows the live position.
 */
export function viewportOffset(
  centre: Coordinates,
  point: Coordinates,
  width = MAP_WIDTH,
  height = MAP_HEIGHT,
  zoom = MAP_ZOOM,
): { left: number; top: number } {
  const from = worldPixel(centre, zoom);
  const to = worldPixel(point, zoom);
  return {
    left: width / 2 + (to.x - from.x),
    top: height / 2 + (to.y - from.y),
  };
}

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Great-circle distance in kilometres. */
export function distanceKmBetween(from: Coordinates, to: Coordinates): number {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Initial bearing from `from` to `to`, in degrees clockwise from north. */ export function bearingDegrees(
  from: Coordinates,
  to: Coordinates,
): number {
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/**
 * Centre of the live viewport: the current position while following, the
 * service otherwise. Falls back to whichever point exists.
 */
export function mapCenter(input: {
  following: boolean;
  current: Coordinates | null;
  service: Coordinates | null;
}): Coordinates | null {
  if (input.following && input.current) return input.current;
  return input.service ?? input.current;
}

/** Compact distance for the legend: metres below one kilometre, then km. */
export function formatDistanceKm(distanceKm: number | null): string {
  if (distanceKm === null || !Number.isFinite(distanceKm)) return "";
  if (distanceKm < 1) return `${Math.round(distanceKm * 1000)} m`;
  return `${distanceKm.toLocaleString("pt-AO", { maximumFractionDigits: 1 })} km`;
}

/** Keeps the zoom inside the supported tile range (11–18). */
export function clampMapZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return MAP_ZOOM;
  return Math.min(MAX_MAP_ZOOM, Math.max(MIN_MAP_ZOOM, Math.round(zoom)));
}

/** Radius filter helper; `null`/absent radius keeps every point. */
export function isWithinRadiusKm(
  from: Coordinates,
  point: Coordinates,
  radiusKm: number | null | undefined,
): boolean {
  if (radiusKm === null || radiusKm === undefined || !Number.isFinite(radiusKm)) return true;
  return distanceKmBetween(from, point) <= radiusKm;
}

/** Orders map/list results by distance from a reference point. */
export function sortByDistanceKm<T extends Coordinates>(from: Coordinates, points: T[]): T[] {
  return [...points].sort((a, b) => distanceKmBetween(from, a) - distanceKmBetween(from, b));
}

/** Public map page used when the tiles cannot be shown, opened in the browser. */
export function externalMapUrl({ latitude, longitude }: Coordinates): string {
  const lat = latitude.toFixed(5);
  const lon = longitude.toFixed(5);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`;
}

/** Human-readable line shown under the map: zone first, then establishment. */
export function locationDescription(location: MapLocation | null | undefined): string {
  if (!location) return "";
  const zone = [location.neighborhood, location.city]
    .map((part) => (part ?? "").trim())
    .filter(Boolean)
    .join(", ");
  const label = (location.label ?? "").trim();
  if (label && zone) return `${label} · ${zone}`;
  return label || zone;
}
