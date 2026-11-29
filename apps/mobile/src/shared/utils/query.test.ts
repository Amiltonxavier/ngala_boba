import { describe, expect, it } from "vitest";
import { buildQuery } from "./query";

describe("buildQuery", () => {
  it("returns an empty string when there are no parameters", () => {
    expect(buildQuery()).toBe("");
    expect(buildQuery({})).toBe("");
  });

  it("omits undefined, null and empty values", () => {
    expect(buildQuery({ q: undefined, city: null, neighborhood: "", limit: 20 })).toBe("?limit=20");
  });

  it("encodes text and booleans", () => {
    expect(buildQuery({ q: "tranças & unhas", cursor: "a b", available: true })).toBe(
      "?q=tran%C3%A7as+%26+unhas&cursor=a+b&available=true",
    );
  });
});
