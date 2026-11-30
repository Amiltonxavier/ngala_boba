import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  renderSharePage,
  renderShareUnavailable,
  type PublicShareView,
} from "../src/modules/shares/share-page";

const providerShare: PublicShareView = {
  kind: "provider",
  expiresAt: new Date("2026-12-30T10:00:00.000Z"),
  appUrl: "ngalaboba://client/c11?providerId=provider-1",
  provider: {
    displayName: "Ana <Manuel>",
    photoUrl: null,
    bio: "Penteados & tranças",
    city: "Luanda",
    neighborhood: "Talatona",
    rating: 4.8,
    reviewCount: 12,
    categories: ["Cabeleireiro"],
    services: [{ name: "Tranças box braids", priceKz: 18000, durationMinutes: 120 }],
  },
};

describe("public share page", () => {
  it("escapes HTML from public fields", () => {
    const html = renderSharePage(providerShare);
    expect(html).toContain("Ana &lt;Manuel&gt;");
    expect(html).toContain("Penteados &amp; tranças");
    expect(html).not.toContain("<Manuel>");
  });

  it("renders only the public profile fields and the app link", () => {
    const html = renderSharePage(providerShare);
    expect(html).toContain("Ana &lt;Manuel&gt;");
    expect(html).toContain("Talatona");
    expect(html).toContain("Tranças box braids");
    expect(html).toContain("Kz");
    expect(html).toContain("ngalaboba://client/c11?providerId=provider-1");
    expect(html).toContain("Link válido até 30/12/2026");
  });

  it("renders a request description without customer or proposal data", () => {
    const html = renderSharePage({
      kind: "request",
      expiresAt: new Date("2026-12-14T10:00:00.000Z"),
      appUrl: "ngalaboba://client/c23?requestId=request-1",
      request: {
        title: "Tranças para casamento",
        description: "Preciso de box braids para sábado.",
        desiredDate: "2026-12-12",
        city: "Luanda",
        neighborhood: "Talatona",
        categoryName: "Cabeleireiro",
        photoUrl: null,
      },
    });
    expect(html).toContain("Tranças para casamento");
    expect(html).toContain("12/12/2026");
    expect(html).toContain("ngalaboba://client/c23?requestId=request-1");
    expect(html).not.toContain("proposals");
  });

  it("shows a clear unavailable state", () => {
    const html = renderShareUnavailable("Link indisponível", "Este link foi revogado ou expirou.");
    expect(html).toContain("Link indisponível");
    expect(html).toContain("revogado ou expirou");
  });

  it("escapes attribute-breaking characters", () => {
    expect(escapeHtml(`" onload="alert(1)`)).toBe("&quot; onload=&quot;alert(1)");
  });
});
