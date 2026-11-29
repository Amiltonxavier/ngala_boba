import { describe, expect, it } from "vitest";
import {
  averageRating,
  canAcceptProposal,
  proposalScheduleLabel,
  proposalStatusLabel,
  proposalStatusMessage,
  proposalValidityLabel,
  proposalValidUntil,
} from "./proposals";

describe("proposalStatusLabel", () => {
  it("translates every proposal status", () => {
    expect(proposalStatusLabel("pending")).toBe("Pendente");
    expect(proposalStatusLabel("accepted")).toBe("Aceite");
    expect(proposalStatusLabel("rejected")).toBe("Recusada");
    expect(proposalStatusLabel("expired")).toBe("Expirada");
    expect(proposalStatusLabel("closed")).toBe("Fechada");
  });
});

describe("canAcceptProposal", () => {
  it("requires a pending proposal on an open request", () => {
    expect(canAcceptProposal("pending", "open")).toBe(true);
    expect(canAcceptProposal("pending", "closed")).toBe(false);
    expect(canAcceptProposal("expired", "open")).toBe(false);
    expect(canAcceptProposal("accepted", "open")).toBe(false);
    expect(canAcceptProposal("closed", "closed")).toBe(false);
  });
});

describe("proposalScheduleLabel", () => {
  it("shows the proposed time and duration", () => {
    expect(proposalScheduleLabel({ startTime: "10:00", durationMinutes: 90 })).toBe("10:00 · 90 min");
  });

  it("marks proposals without a time", () => {
    expect(proposalScheduleLabel({ startTime: null, durationMinutes: 60 })).toBe("Horário a combinar · 60 min");
  });
});

describe("proposalValidityLabel", () => {
  it("keeps only the date of the ISO validity", () => {
    expect(proposalValidityLabel("2026-12-01T10:00:00.000Z")).toBe("2026-12-01");
  });
});

describe("proposalValidUntil", () => {
  it("ends the chosen Luanda day as a UTC instant", () => {
    expect(proposalValidUntil("2026-12-01")).toBe("2026-12-01T22:59:00.000Z");
  });
});

describe("proposalStatusMessage", () => {
  it("explains every state without leaking internals", () => {
    expect(proposalStatusMessage("pending")).toContain("A aguardar");
    expect(proposalStatusMessage("accepted")).toContain("reserva fica confirmada");
    expect(proposalStatusMessage("rejected")).toContain("outra proposta");
    expect(proposalStatusMessage("expired")).toContain("validade");
    expect(proposalStatusMessage("closed")).toContain("encerrado");
    expect(proposalStatusMessage("unknown")).toBe("Estado da proposta actualizado.");
  });
});

describe("averageRating", () => {
  it("averages the reviews", () => {
    expect(averageRating([{ rating: 5 }, { rating: 4 }])).toBe(4.5);
  });

  it("returns null without reviews", () => {
    expect(averageRating([])).toBeNull();
  });
});
