import { describe, expect, it } from "vitest";
import { designCodes, routeFor } from "./routes";

describe("routeFor", () => {
  it("maps MVP screens to their public route", () => {
    expect(routeFor("C01")).toBe("/client/c01");
    expect(routeFor("P15")).toBe("/professional/p15");
    expect(routeFor("A14")).toBe("/admin/a14");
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
    expect(() => routeFor("P24")).toThrow(/não está disponível no MVP/);
    expect(() => routeFor("A16")).toThrow(/não está disponível no MVP/);
  });

  it("rejects unknown codes, including retired business screens", () => {
    expect(() => routeFor("C61")).toThrow();
    expect(() => routeFor("P00")).toThrow();
    expect(() => routeFor("E12")).toThrow();
    expect(() => routeFor("X01")).toThrow();
    expect(() => routeFor("C1")).toThrow();
  });
});
