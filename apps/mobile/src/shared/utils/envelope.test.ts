import { describe, expect, it } from "vitest";
import { ApiError, unwrap } from "./envelope";

describe("unwrap", () => {
  it("returns data from a successful envelope", () => {
    expect(unwrap({ success: true, data: { id: "1" }, meta: null }, 200)).toEqual({ id: "1" });
  });

  it("throws the API code and message for an error envelope", () => {
    try {
      unwrap({ success: false, error: { code: "BOOKING_SLOT_UNAVAILABLE", message: "Indisponível" } }, 409);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).code).toBe("BOOKING_SLOT_UNAVAILABLE");
      expect((error as ApiError).status).toBe(409);
    }
  });

  it("rejects a failed envelope even with a 200 status", () => {
    expect(() => unwrap({ success: false, error: { code: "X", message: "erro" } }, 200)).toThrow(ApiError);
  });

  it("rejects a non-envelope response", () => {
    expect(() => unwrap({ id: "1" }, 200)).toThrow("resposta inválida");
  });
});
