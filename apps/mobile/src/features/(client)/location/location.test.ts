import { describe, expect, it } from "vitest";
import { hasSavedLocation, useLocationStore } from "../store/locationStore";
import { planLocation } from "./locationPlan";

describe("localização automática", () => {
  it("não volta a pedir quando a localização já está guardada", () => {
    expect(
      planLocation({ saved: true, attempted: false, permission: "prompt" }),
    ).toEqual({ action: "saved" });
    expect(hasSavedLocation({ city: "Luanda", neighborhood: "Talatona", source: "profile" })).toBe(true);
  });

  it("pede permissão no primeiro login sem localização", () => {
    expect(
      planLocation({ saved: false, attempted: false, permission: "prompt" }),
    ).toEqual({ action: "request" });
    expect(
      planLocation({ saved: false, attempted: false, permission: "granted" }),
    ).toEqual({ action: "request" });
  });

  it("cai para o preenchimento manual quando a permissão é negada", () => {
    expect(
      planLocation({ saved: false, attempted: false, permission: "denied" }),
    ).toEqual({ action: "manual", reason: "denied" });
    expect(
      planLocation({ saved: false, attempted: false, permission: "unavailable" }),
    ).toEqual({ action: "manual", reason: "unavailable" });
  });

  it("não repete o pedido na mesma sessão depois de uma tentativa", () => {
    expect(
      planLocation({ saved: false, attempted: true, permission: "prompt" }),
    ).toEqual({ action: "wait" });
  });

  it("considera vazia uma localização sem bairro", () => {
    expect(hasSavedLocation({ city: "Luanda", neighborhood: "", source: null })).toBe(false);
  });

  it("depois de revogar, não volta a adquirir a localização sem autorização", () => {
    useLocationStore.getState().setLocation("Luanda", "Talatona", "automatic");
    useLocationStore.getState().reset();
    useLocationStore.getState().markAttempted();

    expect(hasSavedLocation(useLocationStore.getState())).toBe(false);
    expect(
      planLocation({ saved: false, attempted: useLocationStore.getState().attempted, permission: "granted" }),
    ).toEqual({ action: "wait" });
  });
});
