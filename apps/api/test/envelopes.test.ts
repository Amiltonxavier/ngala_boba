import { HttpStatus } from "@nestjs/common";
import type { CallHandler, ExecutionContext } from "@nestjs/common";
import { of, firstValueFrom } from "rxjs";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AllExceptionsFilter } from "../src/common/all-exceptions.filter";
import { ResponseInterceptor } from "../src/common/response.interceptor";
import { AppError } from "../src/common/errors";

const { captureServerError } = vi.hoisted(() => ({ captureServerError: vi.fn() }));
vi.mock("../src/common/observability", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/common/observability")>()),
  captureServerError,
}));

function responseHost({
  url = "/api/v1/bookings",
  requestId,
  userId,
}: { url?: string; requestId?: string; userId?: string } = {}) {
  const json = vi.fn();
  const setHeader = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status, json, setHeader }),
      getRequest: () => ({
        method: "POST",
        url,
        originalUrl: url,
        headers: requestId ? { "x-request-id": requestId } : {},
        authUser: userId ? { id: userId } : undefined,
      }),
    }),
  };
  return { host: host as never, status, json, setHeader };
}

describe("ResponseInterceptor", () => {
  it("wraps handler data and normalises empty results to null", async () => {
    const interceptor = new ResponseInterceptor();
    const handler = { handle: () => of({ id: "1" }) } as CallHandler;
    const result = await firstValueFrom(interceptor.intercept({} as ExecutionContext, handler));
    expect(result).toEqual({ success: true, data: { id: "1" }, meta: null });

    const empty = await firstValueFrom(
      interceptor.intercept({} as ExecutionContext, { handle: () => of(undefined) } as CallHandler),
    );
    expect(empty).toEqual({ success: true, data: null, meta: null });
  });

  it("keeps the item array in data and moves pagination to meta", async () => {
    const interceptor = new ResponseInterceptor();
    const handler = {
      handle: () => of({ items: [{ id: "1" }], meta: { nextCursor: "1", total: 4 } }),
    } as CallHandler;
    const result = await firstValueFrom(interceptor.intercept({} as ExecutionContext, handler));
    expect(result).toEqual({
      success: true,
      data: [{ id: "1" }],
      meta: { nextCursor: "1", total: 4 },
    });
  });
});

describe("AllExceptionsFilter", () => {
  it("maps a domain error to its code and status", () => {
    const { host, status, json } = responseHost();
    new AllExceptionsFilter().catch(ErrorsSlotUnavailable(), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(json).toHaveBeenCalledWith({
      success: false,
      error: { code: "BOOKING_SLOT_UNAVAILABLE", message: "O horário seleccionado já não está disponível.", details: null },
    });
  });

  it("maps Zod failures to a validation envelope with field details", () => {
    const { host, status, json } = responseHost();
    const schema = z.object({ email: z.email() });
    const parsed = schema.safeParse({ email: "bad" });
    if (parsed.success) throw new Error("expected validation failure");
    new AllExceptionsFilter().catch(parsed.error, host);
    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json.mock.calls[0][0].error.code).toBe("VALIDATION_ERROR");
    expect(json.mock.calls[0][0].error.details[0].field).toBe("email");
  });

  it("hides unknown errors behind INTERNAL_ERROR", () => {
    const { host, status, json } = responseHost();
    new AllExceptionsFilter().catch(new Error("db password leaked"), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json.mock.calls[0][0]).toEqual({
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Ocorreu um erro inesperado.", details: null },
    });
  });

  it("reports a 5xx with request id, method and path but never the query string", () => {
    const { host, status, setHeader } = responseHost({
      url: "/api/v1/bookings?token=super-secret",
      requestId: "req-12345678",
      userId: "user-1",
    });
    const error = new Error("db password leaked");

    new AllExceptionsFilter().catch(error, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(setHeader).toHaveBeenCalledWith("x-request-id", "req-12345678");
    expect(captureServerError).toHaveBeenCalledWith(error, {
      requestId: "req-12345678",
      method: "POST",
      route: "/api/v1/bookings",
      userId: "user-1",
    });
  });

  it("keeps 4xx errors out of error monitoring and echoes the request id", () => {
    const { host, status, setHeader } = responseHost({ requestId: "req-12345678" });
    captureServerError.mockClear();

    new AllExceptionsFilter().catch(ErrorsSlotUnavailable(), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(setHeader).toHaveBeenCalledWith("x-request-id", "req-12345678");
    expect(captureServerError).not.toHaveBeenCalled();
  });
});

function ErrorsSlotUnavailable() {
  return new AppError("BOOKING_SLOT_UNAVAILABLE", "O horário seleccionado já não está disponível.", HttpStatus.CONFLICT);
}
