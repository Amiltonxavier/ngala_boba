import { describe, expect, it } from "vitest";
import { designCodes, homeRouteFor, routeFor } from "./routes";

describe("homeRouteFor", () => {
  it("sends each role to its own area and the visitor to the welcome screen", () => {
    expect(homeRouteFor("customer")).toBe("/client/c07");
    expect(homeRouteFor("provider")).toBe("/professional/p06");
    expect(homeRouteFor("admin")).toBe("/admin/a01");
    expect(homeRouteFor(null)).toBe("/client/c01");
    expect(homeRouteFor(undefined)).toBe("/client/c01");
  });
});

describe("routeFor", () => {
  it("maps MVP screens to their public route", () => {
    expect(routeFor("C01")).toBe("/client/c01");
    expect(routeFor("C33")).toBe("/client/c33");
    expect(routeFor("P15")).toBe("/professional/p15");
    expect(routeFor("P24")).toBe("/professional/p24");
    expect(routeFor("A14")).toBe("/admin/a14");
    expect(routeFor("A16")).toBe("/admin/a16");
  });

  it("keeps every client, professional and admin design code as a reference", () => {
    expect(designCodes).toHaveLength(100);
    expect(designCodes).toContain("C60");
    expect(designCodes).toContain("P24");
    expect(designCodes).toContain("A16");
  });

  it("rejects routes outside the MVP allowlist", () => {
    expect(() => routeFor("C12")).toThrow(/não está disponível no MVP/);
    expect(() => routeFor("C47")).toThrow(/não está disponível no MVP/);
    expect(() => routeFor("A10")).toThrow(/não está disponível no MVP/);
  });

  it("rejects unknown codes, including retired business screens", () => {
    expect(() => routeFor("C61")).toThrow();
    expect(() => routeFor("P00")).toThrow();
    expect(() => routeFor("E12")).toThrow();
    expect(() => routeFor("X01")).toThrow();
    expect(() => routeFor("C1")).toThrow();
  });
});
