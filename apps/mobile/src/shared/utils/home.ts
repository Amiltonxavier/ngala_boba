import type { DesignIconName } from "../constants/design/icons";
import type { ProviderSummary } from "../../services/types";
import { formatDistanceKm } from "./map";

/** Category icons come from the catalogue; unknown names fall back to the grid glyph. */
const CATEGORY_ICONS: Record<string, DesignIconName> = {
  scissors: "scissors",
  barbearia: "scissors",
  hair: "scissors",
  cabelo: "scissors",
  nail: "hand",
  unhas: "hand",
  sparkles: "sparkles",
  maquilhagem: "sparkles",
  wig: "user",
  perucas: "user",
};

/** Maps a catalogue icon name to a bundled design icon. */
export function categoryIconName(icon: string | null | undefined): DesignIconName {
  const key = icon?.trim().toLowerCase() ?? "";
  return CATEGORY_ICONS[key] ?? "grid";
}

/** Header label: “Bairro, Cidade”, keeping only the parts that exist. */
export function locationLabel(
  city: string | null | undefined,
  neighborhood: string | null | undefined,
): string {
  return [neighborhood, city]
    .map((part) => part?.trim() ?? "")
    .filter(Boolean)
    .join(", ");
}

/** Distance is shown only when the API computed it from a known area. */
export function providerDistanceKm(provider: {
  distanceFromUserKm?: number | null;
}): number | null {
  const distance = provider.distanceFromUserKm;
  return typeof distance === "number" && Number.isFinite(distance) ? distance : null;
}

/** Second line of a nearby card: distance when known, otherwise the public zone. */
export function nearbyMeta(provider: ProviderSummary): string {
  const categories = provider.categories.map((entry) => entry.category.name).join(" · ");
  const distance = providerDistanceKm(provider);
  const where = [provider.neighborhood, provider.city]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
  const place = distance === null ? where : formatDistanceKm(distance);
  return [categories, place].filter(Boolean).join(" · ");
}
