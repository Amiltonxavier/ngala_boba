import { describe, expect, it } from "vitest";
import {
  accountStatusLabel,
  adminRoleLabel,
  adminUserMetaLine,
  canReviewVerification,
  categorySlug,
  documentTypeLabel,
  pendingVerificationsLabel,
  providerProfileStatusLabel,
  ticketNeedsNote,
  ticketStatusLabel,
  verificationStatusLabel,
} from "./admin";

describe("adminRoleLabel", () => {
  it("translates every role and keeps unknown values visible", () => {
    expect(adminRoleLabel("customer")).toBe("Cliente");
    expect(adminRoleLabel("provider")).toBe("Profissional");
    expect(adminRoleLabel("admin")).toBe("Administração");
    expect(adminRoleLabel("other")).toBe("other");
  });
});

describe("adminUserMetaLine", () => {
  it("describes a customer by role and account status", () => {
    expect(
      adminUserMetaLine({ role: "customer", isVerified: true, provider: null }),
    ).toBe("Cliente · Conta verificada");
  });

  it("adds the professional approval when a provider profile exists", () => {
    expect(
      adminUserMetaLine({
        role: "provider",
        isVerified: true,
        provider: { id: "provider-1", displayName: "Carla", isVerified: false },
      }),
    ).toBe("Profissional · Conta verificada · Perfil por aprovar");
  });

  it("labels account and profile states explicitly", () => {
    expect(accountStatusLabel(false)).toBe("Conta por verificar");
    expect(providerProfileStatusLabel(true)).toBe("Perfil aprovado");
  });
});

describe("verification labels", () => {
  it("translates every document type", () => {
    expect(documentTypeLabel("id")).toBe("Bilhete de Identidade");
    expect(documentTypeLabel("passport")).toBe("Passaporte");
    expect(documentTypeLabel("professional_license")).toBe("Licença profissional");
  });

  it("translates every verification status", () => {
    expect(verificationStatusLabel("pending")).toBe("Em análise");
    expect(verificationStatusLabel("approved")).toBe("Aprovada");
    expect(verificationStatusLabel("rejected")).toBe("Rejeitada");
  });
});

describe("pendingVerificationsLabel", () => {
  it("singularises the queue count", () => {
    expect(pendingVerificationsLabel(0)).toBe("Sem processos pendentes");
    expect(pendingVerificationsLabel(1)).toBe("1 perfil aguarda análise");
    expect(pendingVerificationsLabel(4)).toBe("4 perfis aguardam análise");
  });
});

describe("canReviewVerification", () => {
  it("allows a decision only while the process is pending", () => {
    expect(canReviewVerification("pending")).toBe(true);
    expect(canReviewVerification("approved")).toBe(false);
    expect(canReviewVerification("rejected")).toBe(false);
    expect(canReviewVerification(undefined)).toBe(false);
  });
});

describe("ticket helpers", () => {
  it("translates every ticket status", () => {
    expect(ticketStatusLabel("open")).toBe("Aberta");
    expect(ticketStatusLabel("in_review")).toBe("Em revisão");
    expect(ticketStatusLabel("resolved")).toBe("Resolvida");
    expect(ticketStatusLabel("rejected")).toBe("Rejeitada");
  });

  it("requires a note only for final decisions", () => {
    expect(ticketNeedsNote("resolved")).toBe(true);
    expect(ticketNeedsNote("rejected")).toBe(true);
    expect(ticketNeedsNote("open")).toBe(false);
    expect(ticketNeedsNote("in_review")).toBe(false);
  });
});

describe("categorySlug", () => {
  it("normalises accents, spaces and punctuation", () => {
    expect(categorySlug("Maquilhagem e preparação para eventos")).toBe("maquilhagem-e-preparacao-para-eventos");
    expect(categorySlug("  Tranças & Penteados  ")).toBe("trancas-penteados");
  });
});
