import type { ProviderVerification } from "../../services/types";

export type OnboardingStage = "needs-profile" | "needs-document" | "pending" | "rejected" | "approved";

/** Most recent verification wins; the API lists them newest-first. */
export function latestVerification(
  verifications: ProviderVerification[] | undefined,
): ProviderVerification | null {
  return verifications && verifications.length > 0 ? verifications[0] : null;
}

/**
 * What the professional can do next. `providerIsVerified` is the admin's
 * identity approval; `hasProvider` distinguishes a missing profile from a
 * profile that still needs its first document.
 */
export function onboardingStage(
  providerIsVerified: boolean,
  hasProvider: boolean,
  verifications: ProviderVerification[] | undefined,
): OnboardingStage {
  if (providerIsVerified) return "approved";
  const latest = latestVerification(verifications);
  if (latest?.status === "approved") return "approved";
  if (latest) return latest.status === "rejected" ? "rejected" : "pending";
  return hasProvider ? "needs-document" : "needs-profile";
}

export function verificationStatusLabel(status: ProviderVerification["status"]): string {
  if (status === "approved") return "Verificado";
  if (status === "rejected") return "Rejeitado";
  return "Em análise";
}

export function documentTypeLabel(type: ProviderVerification["documentType"]): string {
  if (type === "passport") return "Passaporte";
  if (type === "professional_license") return "Licença profissional";
  return "Bilhete de Identidade";
}
