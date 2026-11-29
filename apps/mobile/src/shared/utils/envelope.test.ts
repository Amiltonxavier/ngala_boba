import { describe, expect, it } from "vitest";
import { ApiError, unwrap, unwrapPage } from "./envelope";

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

describe("unwrapPage", () => {
  it("returns the items and pagination meta", () => {
    const cursor = "11111111-1111-4111-8111-111111111111";
    expect(
      unwrapPage({ success: true, data: [{ id: "1" }], meta: { nextCursor: cursor, total: 2 } }, 200),
    ).toEqual({ items: [{ id: "1" }], meta: { nextCursor: cursor, total: 2 } });
  });

  it("accepts a last page with a null cursor", () => {
    expect(
      unwrapPage({ success: true, data: [], meta: { nextCursor: null, total: 0 } }, 200).meta.nextCursor,
    ).toBeNull();
  });

  it("rejects a paginated response without valid meta", () => {
    expect(() => unwrapPage({ success: true, data: [{ id: "1" }], meta: null }, 200)).toThrow("resposta inválida");
  });

  it("throws the API code for an error envelope", () => {
    try {
      unwrapPage({ success: false, error: { code: "VALIDATION_ERROR", message: "Cursor inválido" } }, 400);
      expect.unreachable();
    } catch (error) {
      expect((error as ApiError).code).toBe("VALIDATION_ERROR");
    }
  });
});
