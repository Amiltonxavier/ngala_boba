import { API_TIMEOUT_MS } from "../constants";
import { environment } from "../config/environment";
import { ApiError, unwrap } from "../../shared/utils/envelope";
import { useSessionStore } from "../../store/sessionStore";

export type RequestOptions = Omit<RequestInit, "body"> & { body?: unknown; retryAuth?: boolean };

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { retryAuth = true, ...init } = options;
  const token = useSessionStore.getState().accessToken;
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body !== undefined) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${environment.apiUrl}${path.startsWith("/") ? path : `/${path}`}`, {
      ...init,
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init.signal ?? controller.signal,
    });
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError"
      ? "A ligação ao servidor excedeu o tempo limite."
      : "Não foi possível ligar ao servidor. Verifica a tua ligação à internet.";
    throw new ApiError("NETWORK_ERROR", message, 0, error);
  } finally {
    clearTimeout(timeout);
  }

  let payload: unknown;
  try { payload = await response.json(); }
  catch { throw new ApiError("INVALID_RESPONSE", "O servidor devolveu uma resposta inválida.", response.status); }

  if (response.status === 401 && retryAuth && token && path !== "/auth/refresh") {
    try {
      const session = await request<{ accessToken: string; expiresAt: string; user: import("@ngala/contracts").Session["user"] }>("/auth/refresh", { method: "POST", retryAuth: false });
      await useSessionStore.getState().setSession(session);
      return request<T>(path, { ...options, retryAuth: false });
    } catch {
      await useSessionStore.getState().clearSession();
    }
  }
  return unwrap<T>(payload, response.status);
}
