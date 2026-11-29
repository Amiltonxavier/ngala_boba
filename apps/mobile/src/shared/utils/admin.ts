import type { AdminTicket, AdminUser, AdminVerification } from "../../services/types";

const ROLE_LABELS: Record<AdminUser["role"], string> = {
  customer: "Cliente",
  provider: "Profissional",
  admin: "Administração",
};

export function adminRoleLabel(role: string): string {
  return ROLE_LABELS[role as AdminUser["role"]] ?? role;
}

/** Verification of the account (email/OTP), not the professional approval. */
export function accountStatusLabel(isVerified: boolean): string {
  return isVerified ? "Conta verificada" : "Conta por verificar";
}

export function providerProfileStatusLabel(isVerified: boolean): string {
  return isVerified ? "Perfil aprovado" : "Perfil por aprovar";
}

/** One-line description used in the admin user lists. */
export function adminUserMetaLine(user: Pick<AdminUser, "role" | "isVerified" | "provider">): string {
  const parts = [adminRoleLabel(user.role), accountStatusLabel(user.isVerified)];
  if (user.provider) parts.push(providerProfileStatusLabel(user.provider.isVerified));
  return parts.join(" · ");
}

const DOCUMENT_LABELS: Record<AdminVerification["documentType"], string> = {
  id: "Bilhete de Identidade",
  passport: "Passaporte",
  professional_license: "Licença profissional",
};

export function documentTypeLabel(documentType: string): string {
  return DOCUMENT_LABELS[documentType as AdminVerification["documentType"]] ?? documentType;
}

export function verificationStatusLabel(status: string): string {
  if (status === "pending") return "Em análise";
  if (status === "approved") return "Aprovada";
  if (status === "rejected") return "Rejeitada";
  return status;
}

export function pendingVerificationsLabel(count: number): string {
  if (count === 0) return "Sem processos pendentes";
  if (count === 1) return "1 perfil aguarda análise";
  return `${count} perfis aguardam análise`;
}

/** Only a pending process can be approved or rejected; the API enforces the same rule. */
export function canReviewVerification(status: string | null | undefined): boolean {
  return status === "pending";
}

const TICKET_LABELS: Record<AdminTicket["status"], string> = {
  open: "Aberta",
  in_review: "Em revisão",
  resolved: "Resolvida",
  rejected: "Rejeitada",
};

export function ticketStatusLabel(status: string): string {
  return TICKET_LABELS[status as AdminTicket["status"]] ?? status;
}

/** Resolving or rejecting a ticket requires the moderation note. */
export function ticketNeedsNote(status: string): boolean {
  return status === "resolved" || status === "rejected";
}

/** URL-safe slug generated from a category name (accents removed). */
export function categorySlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}
