import { describe, expect, it } from "vitest";
import { mailtoUrl, smsUrl, telUrl, whatsappContactUrl } from "./contact";

const phone = "+244923000111";

describe("provider contact URLs", () => {
  it("builds a tel URL with the normalized number", () => {
    expect(telUrl(phone)).toBe("tel:+244923000111");
  });

  it("builds a wa.me URL with digits only and the message encoded", () => {
    expect(whatsappContactUrl(phone, "Olá, vi o teu perfil na Ngala boba.")).toBe(
      "https://wa.me/244923000111?text=Ol%C3%A1%2C%20vi%20o%20teu%20perfil%20na%20Ngala%20boba.",
    );
  });

  it("builds an iOS sms URL with &body and an Android one with ?body", () => {
    expect(smsUrl(phone, "Olá", "ios")).toBe("sms:+244923000111&body=Ol%C3%A1");
    expect(smsUrl(phone, "Olá", "android")).toBe("sms:+244923000111?body=Ol%C3%A1");
  });

  it("builds a mailto URL with subject and body", () => {
    expect(mailtoUrl("ana@exemplo.ao", "Ngala boba", "Olá")).toBe(
      "mailto:ana%40exemplo.ao?subject=Ngala%20boba&body=Ol%C3%A1",
    );
  });
});
