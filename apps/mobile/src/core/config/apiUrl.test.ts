import { describe, expect, it } from "vitest";
import { isLoopbackApiHost, validateApiBaseUrl } from "./apiUrl";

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
