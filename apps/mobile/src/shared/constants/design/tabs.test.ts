import { describe, expect, it } from "vitest";
import { profileLocationRoute, routeFor } from "./routes";
import { tabSetFor, tabSets } from "./tabs";

describe("tab sets", () => {
  it("keep the five client tabs, with the profile openable and no settings entry (T69)", () => {
    const codes = tabSets.C.map((tab) => tab.code);
    expect(codes).toEqual(["C07", "C25", "C19", "C22", "C29"]);
    expect(codes).not.toContain("C30");
    expect(tabSets.C.map((tab) => tab.label)).not.toContain("Definições");
    for (const code of codes) expect(() => routeFor(code)).not.toThrow();
  });

  it("resolve the set from the active screen and leave the professional menu alone", () => {
    expect(tabSetFor("c29")).toBe(tabSets.C);
    expect(tabSets.P.map((tab) => tab.code)).toEqual(["P06", "P14", "P07", "P10", "P20"]);
  });

  it("expose the location screen inside the profile", () => {
    expect(profileLocationRoute).toBe("/client/c29/location");
  });
});
