import { ApiError, unwrap } from "./envelope";
import { useAuth } from "./auth-store";

export { ApiError } from "./envelope";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean; key?: string } = {},
): Promise<T> {
  const token = options.auth === false ? null : useAuth.getState().token;
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.key ? { "Idempotency-Key": options.key } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });

  const json: unknown = await response.json().catch(() => null);
  return unwrap<T>(json, response.status);
}

export function queryString(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const result = search.toString();
  return result ? `?${result}` : "";
}
