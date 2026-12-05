import type { ServiceMode } from "@ngala/contracts";

export const SERVICE_MODE_OPTIONS: Array<{ value: ServiceMode; label: string }> = [
  { value: "ESTABLISHMENT", label: "No estabelecimento" },
  { value: "DOMICILE", label: "Ao domicílio" },
  { value: "BOTH", label: "Ambos" },
];

/** Short label used in segmented selectors. */
export function serviceModeShortLabel(mode: ServiceMode): string {
  return SERVICE_MODE_OPTIONS.find((option) => option.value === mode)?.label ?? "No estabelecimento";
}

/** Full sentence used in details: "No estabelecimento", "Ao domicílio" or "No estabelecimento ou ao domicílio". */
export function serviceModeLabel(mode: string | null | undefined): string {
  switch (mode) {
    case "DOMICILE":
      return "Ao domicílio";
    case "BOTH":
      return "No estabelecimento ou ao domicílio";
    default:
      return "No estabelecimento";
  }
}

/** Maps a legacy or unknown value to a safe selectable mode (defaults to ESTABLISHMENT). */
export function normalizeServiceMode(mode: string | null | undefined): ServiceMode {
  return mode === "DOMICILE" || mode === "BOTH" ? mode : "ESTABLISHMENT";
}
