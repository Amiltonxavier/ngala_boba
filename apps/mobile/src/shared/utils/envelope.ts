import { pageMetaSchema, type Paginated } from "@ngala/contracts";

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details: unknown = null,
  ) {
    super(message);
  }
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: unknown;
  error?: { code: string; message: string; details?: unknown };
}

/** Unwraps the API's success/error envelope; never trusts a 200 with a failure payload. */
export function unwrap<T>(json: unknown, status: number): T {
  return readEnvelope<T>(json, status).data;
}

/**
 * Unwraps a paginated list: the API keeps the items in `data` and the
 * `{ nextCursor, total }` state in the envelope `meta`. A missing or malformed
 * `meta` is a contract violation, not an empty page.
 */
export function unwrapPage<T>(json: unknown, status: number): Paginated<T> {
  const envelope = readEnvelope<unknown>(json, status);
  const meta = pageMetaSchema.safeParse(envelope.meta);
  if (!meta.success || !Array.isArray(envelope.data)) {
    throw new ApiError("INVALID_RESPONSE", "O servidor devolveu uma resposta inválida.", status);
  }
  return { items: envelope.data as T[], meta: meta.data };
}

function readEnvelope<T>(json: unknown, status: number): ApiEnvelope<T> {
  const envelope = json as ApiEnvelope<T> | null;
  if (!responseIsEnvelope(envelope)) {
    throw new ApiError("INVALID_RESPONSE", "O servidor devolveu uma resposta inválida.", status);
  }
  if (!statusOk(status) || !envelope.success) {
    throw new ApiError(
      envelope.error?.code ?? "API_ERROR",
      envelope.error?.message ?? "Ocorreu um erro inesperado.",
      status,
      envelope.error?.details ?? null,
    );
  }
  return envelope;
}

function responseIsEnvelope(value: ApiEnvelope<unknown> | null): value is ApiEnvelope<unknown> {
  return typeof value === "object" && value !== null && "success" in value;
}

function statusOk(status: number): boolean {
  return status >= 200 && status < 300;
}
