import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import * as Sentry from "@sentry/node";
import { env } from "../config/env";

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{8,100}$/;

/** Initialises error monitoring only when a DSN is configured. */
export function initErrorMonitoring(): void {
  if (!env.SENTRY_DSN) return;
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT,
    tracesSampleRate: 0,
    // Only the explicit tags/context below travel; headers, bodies, query
    // strings and local breadcrumbs may contain tokens or personal data.
    beforeSend(event) {
      delete event.request;
      event.breadcrumbs = undefined;
      return event;
    },
  });
}

/**
 * Accepts a client-provided request id when it is well formed, otherwise
 * generates one. The id is echoed in `x-request-id` and used by error logs.
 */
export function requestIdMiddleware(request: Request, response: Response, next: NextFunction): void {
  const incoming = request.headers["x-request-id"];
  const candidate = Array.isArray(incoming) ? incoming[0] : incoming;
  request.requestId = candidate && REQUEST_ID_PATTERN.test(candidate) ? candidate : randomUUID();
  response.setHeader("x-request-id", request.requestId);
  next();
}

/** Reads the id set by the middleware or by an exception filter in tests. */
export function getRequestId(request: Request): string | undefined {
  if (request.requestId) return request.requestId;
  const incoming = request.headers?.["x-request-id"];
  const candidate = Array.isArray(incoming) ? incoming[0] : incoming;
  return candidate && REQUEST_ID_PATTERN.test(candidate) ? candidate : undefined;
}

export function ensureRequestId(request: Request, response: Response): string {
  const id = getRequestId(request) ?? randomUUID();
  request.requestId = id;
  if (typeof response.setHeader === "function") response.setHeader("x-request-id", id);
  return id;
}

/** Path only: query strings may carry tokens and are never reported. */
export function routeOf(request: Request): string {
  const raw = request.originalUrl ?? request.url ?? "";
  return raw.split("?")[0] || request.path || "unknown";
}

export function captureServerError(
  error: unknown,
  context: { requestId: string; method: string; route: string; userId?: string },
): void {
  if (!env.SENTRY_DSN) return;
  Sentry.withScope((scope) => {
    scope.setLevel("error");
    scope.setTag("request_id", context.requestId);
    scope.setTag("route", context.route);
    if (context.userId) scope.setUser({ id: context.userId });
    scope.setContext("http", { method: context.method, route: context.route });
    Sentry.captureException(error);
  });
}

/** Flushes pending events; used by tests and graceful shutdown. */
export async function closeErrorMonitoring(): Promise<void> {
  if (!env.SENTRY_DSN) return;
  await Sentry.close(2000);
}
