const EXPECTED_API_PATH = "/api/v1";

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
