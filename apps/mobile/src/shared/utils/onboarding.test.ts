import { describe, expect, it } from "vitest";
import type { ProviderVerification } from "../../services/types";
import {
  documentTypeLabel,
  latestVerification,
  onboardingStage,
  verificationStatusLabel,
} from "./onboarding";

const verification = (status: ProviderVerification["status"]): ProviderVerification => ({
  id: `verification-${status}`,
  providerId: "provider-1",
  documentType: "id",
  documentUrl: "https://cdn.example.com/document.jpg",
  status,
  rejectionReason: status === "rejected" ? "Documento ilegível" : null,
  reviewedAt: null,
  createdAt: "2026-11-27T10:00:00.000Z",
});

describe("latestVerification", () => {
  it("returns the first (newest) item", () => {
    const list = [verification("rejected"), verification("approved")];
    expect(latestVerification(list)?.status).toBe("rejected");
  });

  it("returns null without history", () => {
    expect(latestVerification(undefined)).toBeNull();
    expect(latestVerification([])).toBeNull();
  });
});

describe("onboardingStage", () => {
  it("treats an approved provider as verified regardless of history", () => {
    expect(onboardingStage(true, true, [])).toBe("approved");
    expect(onboardingStage(true, true, [verification("pending")])).toBe("approved");
    // A stale profile still recovers from an approved verification.
    expect(onboardingStage(false, true, [verification("approved")])).toBe("approved");
  });

  it("distinguishes pending, rejected, missing document and missing profile", () => {
    expect(onboardingStage(false, true, [verification("pending")])).toBe("pending");
    expect(onboardingStage(false, true, [verification("rejected"), verification("pending")])).toBe("rejected");
    expect(onboardingStage(false, true, undefined)).toBe("needs-document");
    expect(onboardingStage(false, true, [])).toBe("needs-document");
    expect(onboardingStage(false, false, [])).toBe("needs-profile");
  });
});

describe("labels", () => {
  it("labels verification statuses", () => {
    expect(verificationStatusLabel("pending")).toBe("Em análise");
    expect(verificationStatusLabel("approved")).toBe("Verificado");
    expect(verificationStatusLabel("rejected")).toBe("Rejeitado");
  });

  it("labels document types", () => {
    expect(documentTypeLabel("id")).toBe("Bilhete de Identidade");
    expect(documentTypeLabel("passport")).toBe("Passaporte");
    expect(documentTypeLabel("professional_license")).toBe("Licença profissional");
  });
});
