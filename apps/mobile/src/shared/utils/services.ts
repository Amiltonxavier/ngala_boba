import type { ProviderService } from "../../services/types";

export function formatKz(value: number): string {
  return `${Math.round(value).toLocaleString("pt-AO").replace(/\u00a0/g, " ")} Kz`;
}

/** Minutes as the compact label used in service lists ("45 min", "2 h", "2 h 30 min"). */
export function durationLabel(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function serviceStatusLabel(isActive: boolean | undefined): string {
  return isActive === false ? "Pausado" : "Activo";
}

export function serviceMetaLine(service: Pick<ProviderService, "priceKz" | "durationMinutes" | "isActive">): string {
  return `${formatKz(service.priceKz)} · ${durationLabel(service.durationMinutes)} · ${serviceStatusLabel(service.isActive)}`;
}

/** Digits-only amount input ("18.000" → 18000); returns null when there is no number. */
export function parseAmountInput(value: string): number | null {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  return Number(digits);
}

/** Minutes input; returns null when missing or not a positive whole number. */
export function parseMinutesInput(value: string): number | null {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  const minutes = Number(digits);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : null;
}
