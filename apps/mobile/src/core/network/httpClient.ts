import { Platform } from "react-native";
import { API_TIMEOUT_MS } from "../constants";
import { environment } from "../config/environment";
import { isLoopbackApiHost } from "../config/apiUrl";
import { ApiError, unwrap, unwrapPage } from "../../shared/utils/envelope";
import { useSessionStore } from "../../store/sessionStore";

export type RequestOptions = Omit<RequestInit, "body"> & { body?: unknown; retryAuth?: boolean };

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { payload, status } = await execute(path, options);
  return unwrap<T>(payload, status);
}

/** Same transport as `request`, but keeps the envelope `meta` for paginated lists. */
export async function requestPage<T>(path: string, options: RequestOptions = {}) {
  const { payload, status } = await execute(path, options);
  return unwrapPage<T>(payload, status);
}

async function execute(path: string, options: RequestOptions): Promise<{ payload: unknown; status: number }> {
  if (environment.apiUrlError) throw new ApiError("API_CONFIGURATION_ERROR", environment.apiUrlError, 0);
  const { retryAuth = true, ...init } = options;
  const token = useSessionStore.getState().accessToken;
  const isMultipart = typeof FormData !== "undefined" && init.body instanceof FormData;
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body !== undefined && !isMultipart) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${environment.apiUrl}${path.startsWith("/") ? path : `/${path}`}`, {
      ...init,
      headers,
      body: init.body === undefined ? undefined : isMultipart ? (init.body as FormData) : JSON.stringify(init.body),
      signal: init.signal ?? controller.signal,
    });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "AbortError";
    const loopbackOnNative = Platform.OS !== "web" && isLoopbackApiHost(environment.apiUrl);
    const message = isTimeout
      ? "A ligação ao servidor excedeu o tempo limite."
      : loopbackOnNative
        ? "Não foi possível ligar à API. Num dispositivo físico, configura EXPO_PUBLIC_API_URL com o IP local do computador e /api/v1."
        : "Não foi possível ligar ao servidor. Verifica a tua ligação à internet e o host configurado em EXPO_PUBLIC_API_URL.";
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
      return execute(path, { ...options, retryAuth: false });
    } catch {
      await useSessionStore.getState().clearSession();
    }
  }
  return { payload, status: response.status };
}
