import { describe, expect, it } from "vitest";
import { routeFor } from "../constants/design/routes";
import { signOutSurface, signedOutRoute } from "./session";

describe("terminar sessão", () => {
  it("is reachable from the area of each profile", () => {
    expect(Object.keys(signOutSurface)).toEqual(["customer", "provider", "admin"]);
    for (const code of Object.values(signOutSurface)) {
      expect(() => routeFor(code)).not.toThrow();
    }
  });

  it("sends every profile back to the welcome screen", () => {
    expect(signedOutRoute()).toBe("/client/c01");
  });
});
