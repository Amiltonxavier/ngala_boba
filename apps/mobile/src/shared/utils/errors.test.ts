import { describe, expect, it } from "vitest";
import { ApiError } from "./envelope";
import { errorMessage } from "./errors";

describe("errorMessage", () => {
  it("returns the message of an Error", () => {
    expect(errorMessage(new Error("Sem ligação"), "Fallback")).toBe("Sem ligação");
  });

  it("keeps the API error code out of the user message", () => {
    expect(errorMessage(new ApiError("NETWORK_ERROR", "Não foi possível ligar.", 0), "Fallback")).toBe(
      "Não foi possível ligar.",
    );
  });

  it("falls back for empty, unknown or absent values", () => {
    expect(errorMessage(null, "Fallback")).toBe("Fallback");
    expect(errorMessage(undefined, "Fallback")).toBe("Fallback");
    expect(errorMessage("erro", "Fallback")).toBe("Fallback");
    expect(errorMessage(new Error("   "), "Fallback")).toBe("Fallback");
  });
});
