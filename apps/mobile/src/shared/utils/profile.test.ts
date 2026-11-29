import { describe, expect, it } from "vitest";
import { firstName } from "./profile";

describe("firstName", () => {
  it("returns the first word of a full name", () => {
    expect(firstName("Joana António")).toBe("Joana");
    expect(firstName("Ana")).toBe("Ana");
  });

  it("trims extra whitespace", () => {
    expect(firstName("  Ana   Manuel ")).toBe("Ana");
  });

  it("returns an empty string for missing or blank names", () => {
    expect(firstName(null)).toBe("");
    expect(firstName(undefined)).toBe("");
    expect(firstName("   ")).toBe("");
  });
});
