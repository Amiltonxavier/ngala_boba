import { HttpStatus } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { AppError, Errors } from "../src/common/errors";

describe("AppError", () => {
  it("exposes the code, message and details in the exception payload", () => {
    const error = new AppError("TEST_CODE", "Mensagem", HttpStatus.CONFLICT, { field: "id" });
    expect(error.code).toBe("TEST_CODE");
    expect(error.getStatus()).toBe(HttpStatus.CONFLICT);
    expect(error.getResponse()).toEqual({ code: "TEST_CODE", message: "Mensagem", details: { field: "id" } });
  });

  it("keeps domain codes stable for the client", () => {
    expect(Errors.notFound("Serviço").code).toBe("NOT_FOUND");
    expect(Errors.slotUnavailable().code).toBe("BOOKING_SLOT_UNAVAILABLE");
    expect(Errors.duplicateBooking().getStatus()).toBe(HttpStatus.CONFLICT);
    expect(Errors.forbidden().getStatus()).toBe(HttpStatus.FORBIDDEN);
    expect(Errors.reviewNotEligible().code).toBe("REVIEW_NOT_ELIGIBLE");
  });
});
