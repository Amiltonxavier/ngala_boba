import { describe, expect, it } from "vitest";
import {
  LOCAL_DEV_API_URL,
  LOOPBACK_BUILD_ERROR,
  MISSING_API_URL_ERROR,
  isLoopbackApiHost,
  resolveApiBaseUrl,
  validateApiBaseUrl,
} from "./apiUrl";

describe("API base URL", () => {
  it("accepts the versioned absolute API root", () => {
    expect(validateApiBaseUrl("http://localhost:3000/api/v1")).toBeNull();
    expect(validateApiBaseUrl("https://api.example.ao/api/v1/")).toBeNull();
  });

  it("rejects URLs without the Ngala boba API path", () => {
    expect(validateApiBaseUrl("http://localhost:3000")).toContain("/api/v1");
    expect(validateApiBaseUrl("/api/v1")).toContain("URL absoluta");
    expect(validateApiBaseUrl("ftp://api.example.ao/api/v1")).toContain("HTTP ou HTTPS");
    expect(validateApiBaseUrl("https://user:pass@api.example.ao/api/v1")).toContain("credenciais");
  });

  it("recognises loopback hosts for device-specific connectivity guidance", () => {
    expect(isLoopbackApiHost("http://localhost:3000/api/v1")).toBe(true);
    expect(isLoopbackApiHost("http://127.0.0.1:3000/api/v1")).toBe(true);
    expect(isLoopbackApiHost("http://[::1]:3000/api/v1")).toBe(true);
    expect(isLoopbackApiHost("https://api.example.ao/api/v1")).toBe(false);
  });
});

describe("API base URL resolution", () => {
  it("keeps a local default in development when nothing is configured", () => {
    const { apiUrl, error } = resolveApiBaseUrl("  ", undefined, true, "ios");
    expect(apiUrl).toBe(LOCAL_DEV_API_URL);
    expect(error).toBeNull();
  });

  it("fails explicitly in a build without EXPO_PUBLIC_API_URL", () => {
    const { apiUrl, error } = resolveApiBaseUrl(undefined, undefined, false, "ios");
    expect(apiUrl).toBe("");
    expect(error).toBe(MISSING_API_URL_ERROR);
  });

  it("prefers the injected LAN URL and removes the trailing slash", () => {
    const { apiUrl, error } = resolveApiBaseUrl("http://192.168.18.16:3000/api/v1/", undefined, false, "android");
    expect(apiUrl).toBe("http://192.168.18.16:3000/api/v1");
    expect(error).toBeNull();
  });

  it("rejects loopback in a native build instead of suggesting device connectivity", () => {
    const { error } = resolveApiBaseUrl("http://localhost:3000/api/v1", undefined, false, "android");
    expect(error).toBe(LOOPBACK_BUILD_ERROR);
  });

  it("keeps loopback valid in a web build for local preview", () => {
    const { error } = resolveApiBaseUrl("http://127.0.0.1:3402/api/v1", undefined, false, "web");
    expect(error).toBeNull();
  });

  it("falls back to the Expo extra value when the variable is absent", () => {
    const { apiUrl, error } = resolveApiBaseUrl(undefined, "https://api.example.ao/api/v1", true, "ios");
    expect(apiUrl).toBe("https://api.example.ao/api/v1");
    expect(error).toBeNull();
  });
});
