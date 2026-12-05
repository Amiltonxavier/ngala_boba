/**
 * Geometry for the static service-location map. The map is a fixed viewport of
 * OpenStreetMap-derived CARTO tiles centred on the agreed location: no gestures,
 * no tracking and no live position updates. The OSM tile server rejects app
 * requests with 403; CARTO's basemap allows this read-only use with attribution.
 */

export const MAP_TILE_SIZE = 256;
export const MAP_ZOOM = 15;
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
