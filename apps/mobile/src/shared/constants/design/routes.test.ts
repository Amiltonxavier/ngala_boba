import { describe, expect, it } from "vitest";
import { designCodes, routeFor } from "./routes";

describe("routeFor", () => {
  it("maps each group to its public route", () => {
    expect(routeFor("C01")).toBe("/client/c01");
    expect(routeFor("P24")).toBe("/professional/p24");
    expect(routeFor("E12")).toBe("/business/e12");
    expect(routeFor("A16")).toBe("/admin/a16");
  });

  it("accepts every one of the 112 design codes", () => {
    expect(designCodes).toHaveLength(112);
    for (const code of designCodes) {
      expect(routeFor(code)).toMatch(/^\/(client|professional|business|admin)\/[cpea]\d\d$/);
    }
  });

  it("rejects unknown codes", () => {
    expect(() => routeFor("C61")).toThrow();
    expect(() => routeFor("P00")).toThrow();
    expect(() => routeFor("X01")).toThrow();
    expect(() => routeFor("C1")).toThrow();
  });
});
