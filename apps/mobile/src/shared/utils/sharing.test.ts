import { describe, expect, it } from "vitest";
import { buildShareText, shareExpiryLabel, whatsappShareUrl } from "./sharing";

describe("sharing helpers", () => {
  it("builds a profile message with the public link", () => {
    expect(
      buildShareText({
        kind: "provider",
        title: "Ana Manuel",
        url: "https://exemplo.ao/api/v1/s/abc",
      }),
    ).toBe("Vê o perfil de Ana Manuel na Ngala boba: https://exemplo.ao/api/v1/s/abc");
  });

  it("builds a request message with the public link", () => {
    expect(
      buildShareText({
        kind: "request",
        title: "Tranças para casamento",
        url: "https://exemplo.ao/api/v1/s/def",
      }),
    ).toBe(
      "Tenho um pedido na Ngala boba: Tranças para casamento. Vê os detalhes: https://exemplo.ao/api/v1/s/def",
    );
  });

  it("encodes the whole message in the wa.me URL", () => {
    const url = whatsappShareUrl("Olá & adeus?");
    expect(url).toBe("https://wa.me/?text=Ol%C3%A1%20%26%20adeus%3F");
  });

  it("shows the expiry as the stored calendar date", () => {
    expect(shareExpiryLabel("2026-12-30T10:00:00.000Z")).toBe("2026-12-30");
  });
});
