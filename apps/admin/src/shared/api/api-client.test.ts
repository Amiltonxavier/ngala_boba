import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiRequest } from "./api-client";

const store = new Map<string, string>();

function mockFetch(payload: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue({ status, json: async () => payload });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("apiRequest", () => {
  beforeEach(() => {
    store.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("devolve apenas os dados de um envelope de sucesso", async () => {
    const fetchMock = mockFetch({ success: true, data: { users: 3 }, meta: { total: 3 } });

    const data = await apiRequest<{ users: number }>("/admin/overview");

    expect(data).toEqual({ users: 3 });
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toContain("/admin/overview");
  });

  it("envia o token de sessão como Bearer", async () => {
    store.set(
      "ngala.admin.session",
      JSON.stringify({
        accessToken: "token-123",
        expiresAt: "2030-01-01T00:00:00.000Z",
        user: { id: "1", fullName: "Admin", email: "admin@ngalaboba.ao", role: "admin", isVerified: true },
      }),
    );
    const fetchMock = mockFetch({ success: true, data: [] });

    await apiRequest("/admin/users");

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer token-123");
  });

  it("transforma erros da API em ApiError com código e detalhes", async () => {
    mockFetch(
      {
        success: false,
        error: { code: "FORBIDDEN", message: "Sem permissão.", details: { scope: "admin" } },
      },
      403,
    );

    const error = await apiRequest("/admin/users").catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "FORBIDDEN",
      message: "Sem permissão.",
      status: 403,
      details: { scope: "admin" },
    });
  });

  it("serializa o corpo e o método das operações de escrita", async () => {
    const fetchMock = mockFetch({ success: true, data: { id: "1", status: "resolved" } });

    await apiRequest("/admin/support/1", { method: "PATCH", body: { status: "resolved" } });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("PATCH");
    expect(init.body).toBe('{"status":"resolved"}');
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("rejeita respostas que não são envelopes", async () => {
    mockFetch("<!doctype html>");

    const error = await apiRequest("/admin/overview").catch((reason: unknown) => reason);

    expect(error).toMatchObject({ code: "INVALID_RESPONSE", status: 200 });
  });
});
