import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import type { Server } from "node:http";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) {
  process.env.DATABASE_URL = testUrl;
  process.env.DEV_OTP = "true";
  process.env.JWT_SECRET ??= "integration-test-secret-1234567890";
  process.env.STORAGE_LOCAL_DIR ??= "/tmp/ngala-integration-uploads";
}

const describeIntegration = describe.skipIf(!testUrl);

async function bootstrap() {
  const { NestFactory } = await import("@nestjs/core");
  const { AppModule } = await import("../../src/app.module");
  const { configureApp } = await import("../../src/app.setup");
  const app = await NestFactory.create(AppModule, { logger: false });
  configureApp(app);
  const express = app.getHttpAdapter().getInstance() as { set(key: string, value: unknown): void };
  express.set("trust proxy", 1);
  await app.init();
  return { app, http: app.getHttpServer() as Server };
}

describeIntegration("autenticação (API)", () => {
  let app: INestApplication;
  let http: Server;

  beforeAll(async () => {
    const boot = await bootstrap();
    app = boot.app;
    http = boot.http;
  }, 120_000);

  afterAll(async () => {
    await app?.close();
  });

  function post(path: string, body?: unknown, token?: string) {
    let req = request(http).post(`/api/v1${path}`);
    req = req.set("X-Forwarded-For", `198.51.100.${Math.floor(Math.random() * 200) + 1}`);
    if (token) req = req.set("Authorization", `Bearer ${token}`);
    return body === undefined ? req : req.send(body as object);
  }
  function get(path: string, token?: string) {
    let req = request(http).get(`/api/v1${path}`);
    if (token) req = req.set("Authorization", `Bearer ${token}`);
    return req;
  }
  function patch(path: string, body?: unknown, token?: string) {
    let req = request(http).patch(`/api/v1${path}`);
    if (token) req = req.set("Authorization", `Bearer ${token}`);
    return body === undefined ? req : req.send(body as object);
  }

  it("registo válido devolve 201 com código de desenvolvimento", async () => {
    const email = `registo-${randomUUID()}@exemplo.ao`;
    const response = await post("/auth/register", {
      fullName: "Utilizador Teste",
      email,
      phone: "999 100 001",
    });
    expect(response.status).toBe(201);
    expect(response.body.data.sentTo).toBe(email);
    expect(response.body.data.devCode).toMatch(/^\d{6}$/);
  });

  it("registo com email inválido devolve 400", async () => {
    const response = await post("/auth/register", {
      fullName: "Utilizador Teste",
      email: "nao-e-email",
      phone: "999 100 001",
    });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "email" })]),
    );
  });

  it("registo sem telefone devolve 400", async () => {
    const response = await post("/auth/register", {
      fullName: "Sem Telefone",
      email: `sem-telefone-${randomUUID()}@exemplo.ao`,
    });
    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "phone" })]),
    );
  });

  it("registo com telefone inválido devolve 400", async () => {
    const response = await post("/auth/register", {
      fullName: "Telefone Inválido",
      email: `telefone-invalido-${randomUUID()}@exemplo.ao`,
      phone: "123",
    });
    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "phone" })]),
    );
  });

  it("registo com telefone duplicado devolve 409", async () => {
    const phone = "999 200 001";
    const first = await post("/auth/register", {
      fullName: "Primeiro",
      email: `dup-telefone-1-${randomUUID()}@exemplo.ao`,
      phone,
    });
    expect(first.status).toBe(201);
    const second = await post("/auth/register", {
      fullName: "Segundo",
      email: `dup-telefone-2-${randomUUID()}@exemplo.ao`,
      phone,
    });
    expect(second.status).toBe(409);
  });

  it("pedido OTP para utilizador existente devolve devCode", async () => {
    const email = `otp-existente-${randomUUID()}@exemplo.ao`;
    await post("/auth/register", { fullName: "OTP Existente", email, phone: "999 100 002" });
    const response = await post("/auth/otp/request", { email });
    expect(response.status).toBe(201);
    expect(response.body.data.devCode).toMatch(/^\d{6}$/);
  });

  it("pedido OTP para utilizador inexistente não devolve devCode", async () => {
    const email = `inexistente-${randomUUID()}@exemplo.ao`;
    const response = await post("/auth/otp/request", { email });
    expect(response.status).toBe(201);
    expect(response.body.data.devCode).toBeUndefined();
  });

  it("verificação OTP válida cria sessão", async () => {
    const email = `verify-${randomUUID()}@exemplo.ao`;
    const registered = await post("/auth/register", { fullName: "Verify", email, phone: "999 100 003" });
    const code = registered.body.data.devCode;
    const verified = await post("/auth/otp/verify", { email, code });
    expect(verified.status).toBe(201);
    expect(verified.body.data.accessToken).toEqual(expect.any(String));
    expect(verified.body.data.expiresAt).toEqual(expect.any(String));
    expect(verified.body.data.user.email).toBe(email);
    expect(verified.body.data.user.role).toBe("customer");
  });

  it("verificação OTP com código inválido devolve 400", async () => {
    const email = `wrong-code-${randomUUID()}@exemplo.ao`;
    await post("/auth/register", { fullName: "Wrong Code", email, phone: "999 100 004" });
    const response = await post("/auth/otp/verify", { email, code: "000000" });
    expect(response.status).toBe(400);
  });

  it("verificação OTP para utilizador inexistente devolve 400", async () => {
    const email = `verify-inexistente-${randomUUID()}@exemplo.ao`;
    const response = await post("/auth/otp/verify", { email, code: "123456" });
    expect(response.status).toBe(400);
  });

  it("verificação OTP com formato inválido devolve 400", async () => {
    const email = `verify-formato-${randomUUID()}@exemplo.ao`;
    const response = await post("/auth/otp/verify", { email, code: "12345" });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("GET /auth/me sem token devolve 401", async () => {
    const response = await get("/auth/me");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("GET /auth/me com token inválido devolve 401", async () => {
    const response = await get("/auth/me", "token.invalido.aqui");
    expect(response.status).toBe(401);
  });

  it("GET /auth/me com sessão válida devolve perfil", async () => {
    const email = `me-${randomUUID()}@exemplo.ao`;
    const registered = await post("/auth/register", { fullName: "Me Teste", email, phone: "999 100 005" });
    const verified = await post("/auth/otp/verify", { email, code: registered.body.data.devCode });
    const token = verified.body.data.accessToken;
    const me = await get("/auth/me", token);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(email);
    expect(me.body.data.fullName).toBe("Me Teste");
    expect(me.body.data.role).toBe("customer");
    expect(me.body.data.isVerified).toBe(true);
  });

  it("refresh emite novo token e invalida o anterior", async () => {
    const email = `refresh-${randomUUID()}@exemplo.ao`;
    const registered = await post("/auth/register", { fullName: "Refresh", email, phone: "999 100 006" });
    const verified = await post("/auth/otp/verify", { email, code: registered.body.data.devCode });
    const token = verified.body.data.accessToken;
    const refreshed = await post("/auth/refresh", undefined, token);
    expect(refreshed.status).toBe(201);
    expect(refreshed.body.data.accessToken).not.toBe(token);
    const oldSession = await get("/notifications", token);
    expect(oldSession.status).toBe(401);
    const newSession = await get("/notifications", refreshed.body.data.accessToken);
    expect(newSession.status).toBe(200);
  });

  it("refresh sem token devolve 401", async () => {
    const response = await post("/auth/refresh");
    expect(response.status).toBe(401);
  });

  it("logout invalida a sessão", async () => {
    const email = `logout-${randomUUID()}@exemplo.ao`;
    const registered = await post("/auth/register", { fullName: "Logout", email, phone: "999 100 007" });
    const verified = await post("/auth/otp/verify", { email, code: registered.body.data.devCode });
    const token = verified.body.data.accessToken;
    const logout = await post("/auth/logout", undefined, token);
    expect(logout.status).toBe(201);
    const after = await get("/notifications", token);
    expect(after.status).toBe(401);
  });

  it("logout sem token devolve 401", async () => {
    const response = await post("/auth/logout");
    expect(response.status).toBe(401);
  });

  it("actualização de perfil válida persiste alterações", async () => {
    const email = `profile-${randomUUID()}@exemplo.ao`;
    const registered = await post("/auth/register", { fullName: "Profile", email, phone: "999 100 008" });
    const verified = await post("/auth/otp/verify", { email, code: registered.body.data.devCode });
    const token = verified.body.data.accessToken;
    const updated = await patch("/auth/me", { fullName: "Profile Actualizado", city: "Luanda", neighborhood: "Talatona" }, token);
    expect(updated.status).toBe(200);
    expect(updated.body.data.fullName).toBe("Profile Actualizado");
    expect(updated.body.data.city).toBe("Luanda");
    expect(updated.body.data.neighborhood).toBe("Talatona");
  });

  it("actualização de perfil com nome inválido devolve 400", async () => {
    const email = `profile-invalido-${randomUUID()}@exemplo.ao`;
    const registered = await post("/auth/register", { fullName: "Profile", email, phone: "999 100 009" });
    const verified = await post("/auth/otp/verify", { email, code: registered.body.data.devCode });
    const token = verified.body.data.accessToken;
    const updated = await patch("/auth/me", { fullName: "A" }, token);
    expect(updated.status).toBe(400);
  });

  it("actualização de perfil sem token devolve 401", async () => {
    const response = await patch("/auth/me", { fullName: "Anónimo" });
    expect(response.status).toBe(401);
  });
});
