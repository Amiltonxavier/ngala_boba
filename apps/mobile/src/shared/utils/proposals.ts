import type { ProposalStatus } from "../../services/types";
import { luandaIso } from "./availability";

const STATUS_LABELS: Record<ProposalStatus, string> = {
  pending: "Pendente",
  accepted: "Aceite",
  rejected: "Recusada",
  expired: "Expirada",
  closed: "Fechada",
};

export function proposalStatusLabel(status: ProposalStatus | string): string {
  return STATUS_LABELS[status as ProposalStatus] ?? status;
}

/** Only a pending proposal of an open request can become a booking. */
export function canAcceptProposal(
  proposalStatus: ProposalStatus | string,
  requestStatus: "open" | "closed" | string,
): boolean {
  return proposalStatus === "pending" && requestStatus === "open";
}

export function proposalScheduleLabel(proposal: { startTime: string | null; durationMinutes: number }): string {
  return proposal.startTime
    ? `${proposal.startTime} · ${proposal.durationMinutes} min`
    : `Horário a combinar · ${proposal.durationMinutes} min`;
}

export function proposalValidityLabel(validUntil: string): string {
  return validUntil.slice(0, 10);
}

/** End of the chosen day in Luanda, as the UTC instant the API validates. */
export function proposalValidUntil(date: string): string {
  return luandaIso(date, "23:59");
}

export function proposalStatusMessage(status: ProposalStatus | string): string {
  switch (status) {
    case "pending":
      return "A aguardar resposta da cliente.";
    case "accepted":
      return "Proposta aceite. A reserva fica confirmada.";
    case "rejected":
      return "A cliente escolheu outra proposta.";
    case "expired":
      return "A validade terminou antes de uma resposta.";
    case "closed":
      return "O pedido foi encerrado e já não aceita propostas.";
    default:
      return "Estado da proposta actualizado.";
  }
}

export function averageRating(reviews: Array<{ rating: number }>): number | null {
  if (reviews.length === 0) return null;
  return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
}
