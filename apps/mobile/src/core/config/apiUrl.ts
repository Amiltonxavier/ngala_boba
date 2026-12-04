const EXPECTED_API_PATH = "/api/v1";

export const LOCAL_DEV_API_URL = "http://localhost:3000/api/v1";

export const MISSING_API_URL_ERROR =
  "EXPO_PUBLIC_API_URL não está definido nesta build. Define o URL público da API antes de gerar a build.";

export const LOOPBACK_BUILD_ERROR =
  "EXPO_PUBLIC_API_URL não pode apontar para loopback numa build. Usa o URL público da API ou, em desenvolvimento num dispositivo físico, o IP LAN do computador.";

export function validateApiBaseUrl(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return "EXPO_PUBLIC_API_URL tem de ser uma URL absoluta, por exemplo http://localhost:3000/api/v1.";
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return "EXPO_PUBLIC_API_URL tem de usar HTTP ou HTTPS.";
  }
  if (!url.hostname || url.username || url.password) {
    return "EXPO_PUBLIC_API_URL tem de indicar um host válido e não pode conter credenciais.";
  }
  if (url.pathname.replace(/\/+$/, "") !== EXPECTED_API_PATH || url.search || url.hash) {
    return "EXPO_PUBLIC_API_URL tem de apontar para a raiz da Ngala boba API e terminar em /api/v1.";
  }
  return null;
}

export function isLoopbackApiHost(value: string): boolean {
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

/**
 * Resolves the API base URL once, from `EXPO_PUBLIC_API_URL` (inlined by Expo at
 * build time) or the Expo `extra.apiUrl` fallback. Development keeps a loopback
 * default so the simulator and browser work out of the box; a build without a
 * configured URL fails explicitly instead of silently pointing at the device's
 * own loopback address. A native build also rejects loopback, while a web build
 * keeps it valid for local preview.
 */
export function resolveApiBaseUrl(
  injected: string | undefined,
  extra: unknown,
  isDev: boolean,
  platform: string,
): { apiUrl: string; error: string | null } {
  const fromEnv = injected?.trim() ?? "";
  const fromExtra = typeof extra === "string" ? extra.trim() : "";
  const source = fromEnv || fromExtra;

  if (!source) {
    return isDev
      ? { apiUrl: LOCAL_DEV_API_URL, error: null }
      : { apiUrl: "", error: MISSING_API_URL_ERROR };
  }

  const apiUrl = source.replace(/\/+$/, "");
  if (!isDev && platform !== "web" && isLoopbackApiHost(apiUrl)) {
    return { apiUrl, error: LOOPBACK_BUILD_ERROR };
  }
  return { apiUrl, error: validateApiBaseUrl(apiUrl) };
}
