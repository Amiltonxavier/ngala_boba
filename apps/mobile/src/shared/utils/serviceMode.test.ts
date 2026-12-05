import { describe, expect, it } from "vitest";
import { normalizeServiceMode, serviceModeLabel, serviceModeShortLabel } from "./serviceMode";

describe("service mode", () => {
  it("renders the readable label for each mode", () => {
    expect(serviceModeLabel("ESTABLISHMENT")).toBe("No estabelecimento");
    expect(serviceModeLabel("DOMICILE")).toBe("Ao domicílio");
    expect(serviceModeLabel("BOTH")).toBe("No estabelecimento ou ao domicílio");
  });

  it("falls back to ESTABLISHMENT for legacy or unknown values", () => {
    expect(serviceModeLabel(null)).toBe("No estabelecimento");
    expect(serviceModeLabel(undefined)).toBe("No estabelecimento");
    expect(serviceModeLabel("HOME")).toBe("No estabelecimento");
    expect(normalizeServiceMode("HOME")).toBe("ESTABLISHMENT");
  });

  it("keeps known modes when normalizing and labels the selector options", () => {
    expect(normalizeServiceMode("DOMICILE")).toBe("DOMICILE");
    expect(normalizeServiceMode("BOTH")).toBe("BOTH");
    expect(serviceModeShortLabel("BOTH")).toBe("Ambos");
  });
});
