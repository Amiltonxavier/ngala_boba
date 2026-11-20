import { isRecord } from "../utils/type-guards";
import { readSession } from "./session";

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? "/api/v1";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details: unknown = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
}

function invalidResponse(status: number): ApiError {
  return new ApiError("INVALID_RESPONSE", "Resposta inválida do servidor.", status);
}

function errorFrom(payload: unknown, status: number): ApiError {
  if (isRecord(payload) && isRecord(payload.error)) {
    const { code, message, details } = payload.error;
    return new ApiError(
      typeof code === "string" ? code : "API_ERROR",
      typeof message === "string" ? message : "Não foi possível concluir a operação.",
      status,
      details ?? null,
    );
  }
  return new ApiError("API_ERROR", "Não foi possível concluir a operação.", status);
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = readSession()?.accessToken;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw invalidResponse(response.status);
  }

  if (!isRecord(payload) || typeof payload.success !== "boolean")
    throw invalidResponse(response.status);
  if (payload.success) return payload.data as T;
  throw errorFrom(payload, response.status);
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Ocorreu um erro inesperado.";
}
