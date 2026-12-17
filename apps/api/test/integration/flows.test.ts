import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import type { Server } from "node:http";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// The app reads env.ts on import, so set the test database before dynamically
// importing any application module.
const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) {
  process.env.DATABASE_URL = testUrl;
  process.env.DEV_OTP = "true";
  process.env.JWT_SECRET ??= "integration-test-secret-1234567890";
  process.env.STORAGE_LOCAL_DIR ??= "/tmp/ngala-integration-uploads";
}

const describeIntegration = describe.skipIf(!testUrl);

function futureWorkday(daysAhead: number): string {
  const date = new Date();
  date.setUTCHours(12, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + daysAhead);
  while (date.getUTCDay() === 0) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

describeIntegration("fluxos críticos da API (PostgreSQL real)", () => {
  let app: INestApplication;
  let http: Server;
  let prisma: import("../../src/prisma/prisma.service").PrismaService;

  const tokens: Record<"customer" | "provider" | "admin", string> = {
    customer: "",
    provider: "",
    admin: "",
  };

  let categoryId = "";
  let providerId = "";
  let providerUserId = "";
  let serviceId = "";

  const dateA = futureWorkday(14);
  const dateB = futureWorkday(21);
  const dateD = futureWorkday(35);
  const dateE = futureWorkday(42);

  async function get(path: string, token?: string) {
    const req = request(http).get(`/api/v1${path}`);
    if (token) req.set("Authorization", `Bearer ${token}`);
    return req;
  }

  async function post(
    path: string,
    body: unknown,
    token?: string,
    headers: Record<string, string> = {},
  ) {
    let req = request(http).post(`/api/v1${path}`);
    if (token) req = req.set("Authorization", `Bearer ${token}`);
    for (const [key, value] of Object.entries(headers)) req = req.set(key, value);
    return body === undefined ? req : req.send(body as object);
  }

  async function patch(path: string, body: unknown, token?: string) {
    let req = request(http).patch(`/api/v1${path}`);
    if (token) req = req.set("Authorization", `Bearer ${token}`);
    return body === undefined ? req : req.send(body as object);
  }

  async function upload(
    path: string,
    buffer: Buffer,
    filename: string,
    contentType: string,
    token: string,
  ) {
    return request(http)
      .post(`/api/v1${path}`)
      .set("Authorization", `Bearer ${token}`)
      .attach("file", buffer, { filename, contentType });
  }

  async function del(path: string, token?: string) {
    let req = request(http).delete(`/api/v1${path}`);
    if (token) req = req.set("Authorization", `Bearer ${token}`);
    return req;
  }

  async function login(email: string) {
    const otp = await post("/auth/otp/request", { email });
    expect(otp.status).toBe(201);
    expect(otp.body.data.devCode).toMatch(/^\d{6}$/);
    const verified = await post("/auth/otp/verify", { email, code: otp.body.data.devCode });
    expect(verified.status).toBe(201);
    return verified.body.data as { accessToken: string };
  }

  beforeAll(async () => {
    const { NestFactory } = await import("@nestjs/core");
    const { AppModule } = await import("../../src/app.module");
    const { configureApp } = await import("../../src/app.setup");
    const { PrismaService } = await import("../../src/prisma/prisma.service");

    app = await NestFactory.create(AppModule, { logger: false });
    configureApp(app);
    const express = app.getHttpAdapter().getInstance() as { set(key: string, value: unknown): void };
    // The HTTP rate-limit test isolates its calls with X-Forwarded-For instead
    // of consuming the shared 127.0.0.1 budget of the other tests.
    express.set("trust proxy", 1);
    await app.init();
    http = app.getHttpServer() as Server;
    prisma = app.get(PrismaService);

    tokens.customer = (await login("cliente@exemplo.ao")).accessToken;
    tokens.provider = (await login("ana@exemplo.ao")).accessToken;
    tokens.admin = (await login("admin@ngalaboba.ao")).accessToken;

    const categories = await get("/categories");
    categoryId = categories.body.data.find(
      (item: { slug: string }) => item.slug === "cabeleireiro-penteados-trancas",
    ).id;

    // Resolve the demo provider (Ana Manuel) and one of her services deterministically,
    // so the test does not depend on the seed ordering of providers/services.
    const providerUser = await prisma.user.findUniqueOrThrow({ where: { email: "ana@exemplo.ao" } });
    providerUserId = providerUser.id;
    const providerRecord = await prisma.provider.findUniqueOrThrow({ where: { userId: providerUser.id } });
    providerId = providerRecord.id;
    const serviceRecord = await prisma.service.findFirstOrThrow({ where: { providerId: providerRecord.id } });
    serviceId = serviceRecord.id;
  }, 120_000);

  afterAll(async () => {
    await app?.close();
  });

  it("exige sessão, distingue papéis e cobre refresh/logout", async () => {
    const anonymous = await get("/notifications");
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error.code).toBe("UNAUTHORIZED");

    const customerAdmin = await get("/admin/overview", tokens.customer);
    expect(customerAdmin.status).toBe(403);
    expect(customerAdmin.body.error.code).toBe("FORBIDDEN");

    const providerBooking = await post("/bookings", { serviceId }, tokens.provider);
    expect(providerBooking.status).toBe(403);

    const adminOverview = await get("/admin/overview", tokens.admin);
    expect(adminOverview.status).toBe(200);
    expect(adminOverview.body.data).toMatchObject({
      users: expect.any(Number),
      bookings: expect.any(Number),
    });

    const session = await login("cliente@exemplo.ao");
    expect(session.accessToken).toEqual(expect.any(String));
    const me = await get("/auth/me", session.accessToken);
    expect(me.status).toBe(200);
    expect(me.body.data).toMatchObject({
      email: "cliente@exemplo.ao",
      role: "customer",
      isVerified: true,
    });

    const refreshed = await post("/auth/refresh", undefined, session.accessToken);
    expect(refreshed.status).toBe(201);
    expect(refreshed.body.data.accessToken).toEqual(expect.any(String));
    expect(refreshed.body.data.accessToken).not.toBe(session.accessToken);

    const oldSession = await get("/notifications", session.accessToken);
    expect(oldSession.status).toBe(401);
    const newSession = await get("/notifications", refreshed.body.data.accessToken);
    expect(newSession.status).toBe(200);

    const logout = await post("/auth/logout", undefined, refreshed.body.data.accessToken);
    expect(logout.status).toBe(201);
    const afterLogout = await get("/notifications", refreshed.body.data.accessToken);
    expect(afterLogout.status).toBe(401);

    const wrongCode = await post("/auth/otp/verify", {
      email: "cliente@exemplo.ao",
      code: "000000",
    });
    expect(wrongCode.status).toBe(400);
  });

  it("exige e normaliza o telefone angolano no registo", async () => {
    const withoutPhone = await post("/auth/register", { fullName: "Sem Telefone", email: "sem-telefone@exemplo.ao" });
    expect(withoutPhone.status).toBe(400);
    expect(withoutPhone.body.error.code).toBe("VALIDATION_ERROR");
    expect(withoutPhone.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "phone" })]),
    );

    for (const phone of ["123", "+258840000000", "92300011", "9230001111"]) {
      const invalid = await post("/auth/register", {
        fullName: "Telefone Inválido",
        email: `invalido-${randomUUID()}@exemplo.ao`,
        phone,
      });
      expect(invalid.status).toBe(400);
      expect(invalid.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: "phone" })]),
      );
    }

    const email = `telefone-${randomUUID()}@exemplo.ao`;
    const registered = await post("/auth/register", {
      fullName: "Telefone Válido",
      email,
      phone: "924 000 444",
    });
    expect(registered.status).toBe(201);

    const session = await login(email);
    const me = await get("/auth/me", session.accessToken);
    expect(me.status).toBe(200);
    expect(me.body.data.phone).toBe("+244924000444");

    const duplicate = await post("/auth/register", {
      fullName: "Telefone Repetido",
      email: `duplicado-${randomUUID()}@exemplo.ao`,
      phone: "+244924000444",
    });
    expect(duplicate.status).toBe(409);
  });

  it("limita pedidos OTP concorrentes por e-mail e por IP através de HTTP", async () => {
    const emailIp = `198.51.100.${Math.floor(Math.random() * 200) + 1}`;
    const email = `http-rate-${randomUUID()}@example.test`;

    const emailResults = await Promise.all(
      Array.from({ length: 12 }, () =>
        post("/auth/otp/request", { email }, undefined, { "X-Forwarded-For": emailIp }),
      ),
    );
    expect(emailResults.filter((result) => result.status === 201)).toHaveLength(3);
    const emailLimited = emailResults.filter((result) => result.status === 429);
    expect(emailLimited).toHaveLength(9);
    for (const result of emailLimited) {
      expect(result.body.error.code).toBe("RATE_LIMITED");
    }

    const ip = `203.0.113.${Math.floor(Math.random() * 200) + 1}`;
    const emails = Array.from({ length: 12 }, () => `http-ip-${randomUUID()}@example.test`);
    const ipResults = await Promise.all(
      emails.map((address) =>
        post("/auth/otp/request", { email: address }, undefined, { "X-Forwarded-For": ip }),
      ),
    );
    expect(ipResults.filter((result) => result.status === 201)).toHaveLength(10);
    expect(ipResults.filter((result) => result.status === 429)).toHaveLength(2);
  });

  it("devolve slots como objectos e um contrato de reserva estável", async () => {
    const slots = await get(
      `/availability/slots?providerId=${providerId}&serviceId=${serviceId}&date=${dateE}`,
    );
    expect(slots.status).toBe(200);
    expect(Array.isArray(slots.body.data)).toBe(true);
    expect(slots.body.data.length).toBeGreaterThan(0);
    const first = slots.body.data[0];
    expect(Object.keys(first).sort()).toEqual(["available", "end", "start"]);
    expect(first.start).toMatch(/^\d{2}:\d{2}$/);
    expect(first.end).toMatch(/^\d{2}:\d{2}$/);
    expect(typeof first.available).toBe("boolean");
    expect(slots.body.data.some((slot: { start: string; available: boolean }) => slot.start === "09:00" && slot.available)).toBe(true);

    const created = await post(
      "/bookings",
      { serviceId, date: dateA, startTime: "09:00", modality: "salon", addonIds: [] },
      tokens.customer,
      { "Idempotency-Key": `integration-${randomUUID()}` },
    );
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      id: expect.any(String),
      reference: expect.any(String),
      status: "pending",
      date: dateA,
      startTime: "09:00",
      startsAt: expect.any(String),
      endsAt: expect.any(String),
      modality: "salon",
      quote: {
        servicePriceKz: 18000,
        addonTotalKz: 0,
        totalKz: 18000,
      },
    });
    expect(new Date(created.body.data.startsAt).toISOString()).toBe(created.body.data.startsAt);
  });

  it("trata idempotência, conflito de horário e ciclo completo da reserva", async () => {
    const key = `integration-${randomUUID()}`;
    const first = await post(
      "/bookings",
      { serviceId, date: dateA, startTime: "13:00", modality: "salon", addonIds: [] },
      tokens.customer,
      { "Idempotency-Key": key },
    );
    expect(first.status).toBe(201);

    const repeated = await post(
      "/bookings",
      { serviceId, date: dateA, startTime: "13:00", modality: "salon", addonIds: [] },
      tokens.customer,
      { "Idempotency-Key": key },
    );
    expect(repeated.status).toBe(201);
    expect(repeated.body.data.id).toBe(first.body.data.id);

    const differentPayload = await post(
      "/bookings",
      { serviceId, date: dateA, startTime: "11:00", modality: "salon", addonIds: [] },
      tokens.customer,
      { "Idempotency-Key": key },
    );
    expect(differentPayload.status).toBe(409);
    expect(differentPayload.body.error.code).toBe("IDEMPOTENCY_CONFLICT");

    const conflict = await post(
      "/bookings",
      { serviceId, date: dateA, startTime: "13:00", modality: "salon", addonIds: [] },
      tokens.customer,
    );
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe("BOOKING_SLOT_UNAVAILABLE");

    const bookingId = first.body.data.id;
    const customerConfirm = await post(`/bookings/${bookingId}/confirm`, undefined, tokens.customer);
    expect(customerConfirm.status).toBe(403);

    const confirmed = await post(`/bookings/${bookingId}/confirm`, undefined, tokens.provider);
    expect(confirmed.status).toBe(201);
    expect(confirmed.body.data.status).toBe("confirmed");

    const rescheduled = await patch(
      `/bookings/${bookingId}/reschedule`,
      { date: dateA, startTime: "14:00" },
      tokens.customer,
    );
    expect(rescheduled.status).toBe(200);
    expect(rescheduled.body.data.startTime).toBe("14:00");

    const completed = await post(`/bookings/${bookingId}/complete`, undefined, tokens.provider);
    expect(completed.status).toBe(201);
    expect(completed.body.data.status).toBe("awaiting_confirmation");

    const confirmedCompletion = await post(`/bookings/${bookingId}/confirm-completion`, undefined, tokens.customer);
    expect(confirmedCompletion.status).toBe(201);
    expect(confirmedCompletion.body.data.status).toBe("completed");

    const review = await post(
      "/reviews",
      { bookingId, rating: 5, comment: "Serviço impecável e pontual." },
      tokens.customer,
    );
    expect(review.status).toBe(201);
    expect(review.body.data).toMatchObject({ bookingId, rating: 5 });

    const duplicateReview = await post(
      "/reviews",
      { bookingId, rating: 4, comment: "Segunda avaliação." },
      tokens.customer,
    );
    expect(duplicateReview.status).toBe(409);
    expect(duplicateReview.body.error.code).toBe("REVIEW_ALREADY_EXISTS");

    const invalidReview = await post(
      "/reviews",
      { bookingId, rating: 6, comment: "Nota inválida." },
      tokens.customer,
    );
    expect(invalidReview.status).toBe(400);

    const detail = await get(`/bookings/${bookingId}`, tokens.customer);
    expect(detail.status).toBe(200);
    expect(detail.body.data).toMatchObject({
      id: bookingId,
      status: "completed",
      review: { rating: 5 },
    });
  });

  it("registra e confirma o pagamento sem alterar a reserva", async () => {
    const created = await post(
      "/bookings",
      { serviceId, date: dateA, startTime: "11:00", modality: "salon", addonIds: [] },
      tokens.customer,
    );
    expect(created.status).toBe(201);
    const bookingId = created.body.data.id;
    const amountKz = created.body.data.quote.totalKz;

    const confirmed = await post(`/bookings/${bookingId}/confirm`, undefined, tokens.provider);
    expect(confirmed.status).toBe(201);

    const payment = await post(
      "/payments",
      { bookingId, method: "cash", amountKz },
      tokens.customer,
    );
    expect(payment.status).toBe(201);
    expect(payment.body.data).toMatchObject({ bookingId, status: "pending", amountKz });

    const duplicate = await post(
      "/payments",
      { bookingId, method: "cash", amountKz },
      tokens.customer,
    );
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("PAYMENT_ALREADY_EXISTS");

    const paid = await patch(`/payments/${payment.body.data.id}/confirm`, undefined, tokens.provider);
    expect(paid.status).toBe(200);
    expect(paid.body.data.status).toBe("paid");

    const repeated = await patch(`/payments/${payment.body.data.id}/confirm`, undefined, tokens.provider);
    expect(repeated.status).toBe(409);
    expect(repeated.body.error.code).toBe("PAYMENT_NOT_PENDING");

    const detail = await get(`/bookings/${bookingId}`, tokens.customer);
    expect(detail.body.data.status).toBe("confirmed");
    expect(detail.body.data.payment).toMatchObject({ status: "paid", amountKz });
  });

  it("cobre pedido, matching, proposta, aceite e reserva", async () => {
    const requestResponse = await post(
      "/requests",
      {
        categoryId,
        title: "Tranças para evento no fim de semana",
        description: "Preciso de tranças box braids para um casamento.",
        modality: "salon",
        desiredDate: dateB,
        city: "Luanda",
        neighborhood: "Talatona",
      },
      tokens.customer,
    );
    expect(requestResponse.status).toBe(201);
    const requestId = requestResponse.body.data.id;
    expect(requestResponse.body.data.status).toBe("open");

    const inbox = await get("/requests/inbox", tokens.provider);
    expect(inbox.status).toBe(200);
    expect(inbox.body.data.some((item: { request: { id: string } }) => item.request.id === requestId)).toBe(true);

    const proposal = await post(
      `/requests/${requestId}/proposals`,
      {
        priceKz: 20000,
        message: "Consigo fazer o penteado completo no horário indicado.",
        validUntil: new Date(Date.now() + 2 * 86_400_000).toISOString(),
        startTime: "09:00",
        durationMinutes: 120,
      },
      tokens.provider,
    );
    expect(proposal.status).toBe(201);
    expect(proposal.body.data).toMatchObject({
      requestId,
      priceKz: 20000,
      startTime: "09:00",
      durationMinutes: 120,
      status: "pending",
    });
    expect(typeof proposal.body.data.priceKz).toBe("number");

    const duplicate = await post(
      `/requests/${requestId}/proposals`,
      {
        priceKz: 21000,
        message: "Segunda proposta para o mesmo pedido.",
        validUntil: new Date(Date.now() + 2 * 86_400_000).toISOString(),
        startTime: "09:00",
      },
      tokens.provider,
    );
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("PROPOSAL_ALREADY_SUBMITTED");

    const proposals = await get(`/requests/${requestId}/proposals`, tokens.customer);
    expect(proposals.status).toBe(200);
    expect(proposals.body.data[0]).toMatchObject({
      id: proposal.body.data.id,
      priceKz: 20000,
      message: expect.any(String),
      provider: { displayName: "Ana Manuel" },
    });

    const accepted = await post(`/proposals/${proposal.body.data.id}/accept`, undefined, tokens.customer);
    expect(accepted.status).toBe(201);
    expect(accepted.body.data).toMatchObject({
      status: "confirmed",
      quote: { totalKz: 20000 },
    });

    const closed = await get(`/requests/${requestId}`, tokens.customer);
    expect(closed.status).toBe(200);
    expect(closed.body.data.status).toBe("closed");
  });

  it("recusa a aceitação fora da zona de atendimento com 422", async () => {
    const requestResponse = await post(
      "/requests",
      {
        categoryId,
        title: "Penteado para festa de aniversário",
        description: "Preciso de um penteado para uma festa à noite.",
        modality: "salon",
        desiredDate: dateD,
        city: "Luanda",
        neighborhood: "Talatona",
      },
      tokens.customer,
    );
    expect(requestResponse.status).toBe(201);
    const requestId = requestResponse.body.data.id;

    const proposal = await post(
      `/requests/${requestId}/proposals`,
      {
        priceKz: 25000,
        message: "Proposta para o penteado e maquilhagem.",
        validUntil: new Date(Date.now() + 2 * 86_400_000).toISOString(),
        startTime: "09:00",
        durationMinutes: 120,
      },
      tokens.provider,
    );
    expect(proposal.status).toBe(201);

    await prisma.serviceRequest.update({
      where: { id: requestId },
      data: { city: "Lubango", neighborhood: "Centro" },
    });

    const accepted = await post(`/proposals/${proposal.body.data.id}/accept`, undefined, tokens.customer);
    expect(accepted.status).toBe(422);
    expect(accepted.body.error.code).toBe("BOOKING_OUTSIDE_SERVICE_AREA");
  });

  it("cria e resolve denúncias apenas com administração", async () => {
    const ticket = await post(
      "/support-tickets",
      {
        subject: "Problema com uma reserva",
        description: "O profissional não apareceu no horário combinado.",
      },
      tokens.customer,
    );
    expect(ticket.status).toBe(201);
    expect(ticket.body.data.status).toBe("open");

    const forbidden = await get("/admin/tickets", tokens.customer);
    expect(forbidden.status).toBe(403);

    const resolvedWithoutNote = await patch(
      `/admin/tickets/${ticket.body.data.id}`,
      { status: "resolved" },
      tokens.admin,
    );
    expect(resolvedWithoutNote.status).toBe(400);

    const resolved = await patch(
      `/admin/tickets/${ticket.body.data.id}`,
      { status: "resolved", note: "Contactámos as partes e o caso foi encerrado." },
      tokens.admin,
    );
    expect(resolved.status).toBe(200);
    expect(resolved.body.data).toMatchObject({ status: "resolved" });

    const list = await get("/admin/tickets?status=resolved", tokens.admin);
    expect(list.status).toBe(200);
    expect(list.body.data.some((item: { id: string }) => item.id === ticket.body.data.id)).toBe(true);
  });

  it("pagina notificações e pedidos com nextCursor", async () => {
    const firstNotifications = await get("/notifications?limit=1", tokens.customer);
    expect(firstNotifications.status).toBe(200);
    expect(firstNotifications.body.data).toHaveLength(1);
    expect(firstNotifications.body.meta.nextCursor).toEqual(expect.any(String));
    expect(firstNotifications.body.meta.total).toBeGreaterThan(1);

    const secondNotifications = await get(
      `/notifications?limit=1&cursor=${firstNotifications.body.meta.nextCursor}`,
      tokens.customer,
    );
    expect(secondNotifications.status).toBe(200);
    expect(secondNotifications.body.data[0].id).not.toBe(firstNotifications.body.data[0].id);

    const requests = await get("/requests?limit=1", tokens.customer);
    expect(requests.status).toBe(200);
    expect(requests.body.data).toHaveLength(1);
    expect(requests.body.meta.nextCursor).toEqual(expect.any(String));
  });

  it("submete, rejeita e aprova verificações com motivo obrigatório", async () => {
    const file = await prisma.file.create({
      data: {
        key: `integration/${randomUUID()}.png`,
        url: `https://example.test/integration-${randomUUID()}.png`,
        mimeType: "image/png",
        sizeBytes: 68,
        uploadedBy: providerUserId,
      },
    });

    const submitted = await post(
      `/providers/${providerId}/verifications`,
      { documentType: "id", documentUrl: file.url },
      tokens.provider,
    );
    expect(submitted.status).toBe(201);
    expect(submitted.body.data.status).toBe("pending");
    const verificationId = submitted.body.data.id;

    const duplicate = await post(
      `/providers/${providerId}/verifications`,
      { documentType: "id", documentUrl: file.url },
      tokens.provider,
    );
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("VERIFICATION_ALREADY_PENDING");

    const missingNote = await post(
      `/admin/verifications/${verificationId}/review`,
      { status: "rejected" },
      tokens.admin,
    );
    expect(missingNote.status).toBe(400);

    const rejected = await post(
      `/admin/verifications/${verificationId}/review`,
      { status: "rejected", note: "Documento ilegível." },
      tokens.admin,
    );
    expect(rejected.status).toBe(201);
    expect(rejected.body.data).toMatchObject({ status: "rejected", rejectionReason: "Documento ilegível." });

    const history = await get(`/providers/${providerId}/verifications`, tokens.provider);
    expect(history.status).toBe(200);
    expect(history.body.data.some((item: { id: string; rejectionReason: string }) => item.id === verificationId)).toBe(true);

    const resubmitted = await post(
      `/providers/${providerId}/verifications`,
      { documentType: "passport", documentUrl: file.url },
      tokens.provider,
    );
    expect(resubmitted.status).toBe(201);

    const approved = await post(
      `/admin/verifications/${resubmitted.body.data.id}/review`,
      { status: "approved" },
      tokens.admin,
    );
    expect(approved.status).toBe(201);
    expect(approved.body.data.status).toBe("approved");

    const providerProfile = await get(`/providers/${providerId}`);
    expect(providerProfile.status).toBe(200);
    expect(providerProfile.body.data.isVerified).toBe(true);
  });

  it("partilha perfil e pedido com link público revogável", async () => {
    const profileShare = await post(
      "/shares",
      { kind: "provider", targetId: providerId },
      tokens.provider,
    );
    expect(profileShare.status).toBe(201);
    expect(profileShare.body.data.url).toContain("/s/");
    const profileToken = profileShare.body.data.url.split("/s/")[1] as string;

    const publicProfile = await get(`/public/shares/${profileToken}`);
    expect(publicProfile.status).toBe(200);
    expect(publicProfile.body.data).toMatchObject({
      kind: "provider",
      provider: { displayName: "Ana Manuel" },
    });
    const publicProfileJson = JSON.stringify(publicProfile.body.data);
    expect(publicProfileJson).not.toContain("@exemplo.ao");
    expect(publicProfileJson).not.toContain("+244");
    expect(publicProfileJson).not.toContain("latitude");
    expect(publicProfileJson).not.toContain("proposals");

    const profilePage = await get(`/s/${profileToken}`);
    expect(profilePage.status).toBe(200);
    expect(profilePage.headers["content-type"]).toContain("text/html");
    expect(profilePage.text).toContain("Ana Manuel");
    expect(profilePage.text).not.toContain("@exemplo.ao");
    expect(profilePage.text).not.toContain("+244");

    const foreignRevoke = await del(`/shares/${profileShare.body.data.id}`, tokens.customer);
    expect(foreignRevoke.status).toBe(403);

    const ownerRevoked = await del(`/shares/${profileShare.body.data.id}`, tokens.provider);
    expect(ownerRevoked.status).toBe(200);
    const revokedJson = await get(`/public/shares/${profileToken}`);
    expect(revokedJson.status).toBe(410);
    expect(revokedJson.body.error.code).toBe("SHARE_LINK_UNAVAILABLE");
    const revokedPage = await get(`/s/${profileToken}`);
    expect(revokedPage.status).toBe(410);
    expect(revokedPage.text).toContain("revogado ou expirou");

    const requestResponse = await post(
      "/requests",
      {
        categoryId,
        title: "Pedido partilhado para uma amiga",
        description: "Preciso de um penteado para um batizado no sábado.",
        modality: "salon",
        desiredDate: dateB,
        city: "Luanda",
        neighborhood: "Talatona",
      },
      tokens.customer,
    );
    expect(requestResponse.status).toBe(201);

    const requestShare = await post(
      "/shares",
      { kind: "request", targetId: requestResponse.body.data.id },
      tokens.customer,
    );
    expect(requestShare.status).toBe(201);
    const requestToken = requestShare.body.data.url.split("/s/")[1] as string;
    const publicRequest = await get(`/public/shares/${requestToken}`);
    expect(publicRequest.status).toBe(200);
    expect(publicRequest.body.data).toMatchObject({
      kind: "request",
      request: { title: "Pedido partilhado para uma amiga" },
    });
    expect(JSON.stringify(publicRequest.body.data)).not.toContain("Cliente");
    expect(JSON.stringify(publicRequest.body.data)).not.toContain("proposals");
  });

  it("anexa até três imagens de referência sem EXIF e valida a propriedade", async () => {
    const exifJpeg = Buffer.concat([
      Buffer.from([0xff, 0xd8]),
      Buffer.from([0xff, 0xe1, 0x00, 0x0c]),
      Buffer.from("Exif\0\0GPS!", "ascii"),
      Buffer.from([0xff, 0xda, 0x00, 0x04, 0x00, 0x00, 0xff, 0xd9]),
    ]);

    const uploaded = await upload(
      "/files?purpose=request_reference",
      exifJpeg,
      "referencia.jpg",
      "image/jpeg",
      tokens.customer,
    );
    expect(uploaded.status).toBe(201);
    expect(uploaded.body.data.url).toMatch(/referencia|\.jpg$/);
    const file = await prisma.file.findUniqueOrThrow({ where: { id: uploaded.body.data.id } });
    expect(file.metadataStripped).toBe(true);

    const requestResponse = await post(
      "/requests",
      {
        categoryId,
        title: "Pedido com imagem de referência",
        description: "Preciso de um penteado igual ao da fotografia anexada.",
        modality: "salon",
        desiredDate: dateB,
        city: "Luanda",
        neighborhood: "Talatona",
        imageUrls: [uploaded.body.data.url],
      },
      tokens.customer,
    );
    expect(requestResponse.status).toBe(201);
    expect(requestResponse.body.data.images).toEqual([
      { id: expect.any(String), url: uploaded.body.data.url },
    ]);
    const requestId = requestResponse.body.data.id;

    const detail = await get(`/requests/${requestId}`, tokens.customer);
    expect(detail.body.data.images).toHaveLength(1);

    const inbox = await get("/requests/inbox", tokens.provider);
    const inboxItem = inbox.body.data.find(
      (item: { request: { id: string } }) => item.request.id === requestId,
    );
    expect(inboxItem?.request.images).toHaveLength(1);
    const providerDetail = await get(`/requests/${requestId}`, tokens.provider);
    expect(providerDetail.status).toBe(200);
    expect(providerDetail.body.data.images).toHaveLength(1);

    const notOwned = await upload(
      "/files?purpose=request_reference",
      exifJpeg,
      "outro.jpg",
      "image/jpeg",
      tokens.provider,
    );
    const stolen = await post(
      "/requests",
      {
        categoryId,
        title: "Pedido com imagem alheia",
        description: "Tento usar uma imagem que não carreguei.",
        modality: "salon",
        desiredDate: dateB,
        city: "Luanda",
        neighborhood: "Talatona",
        imageUrls: [notOwned.body.data.url],
      },
      tokens.customer,
    );
    expect(stolen.status).toBe(403);
    expect(stolen.body.error.code).toBe("FILE_NOT_OWNED");

    const tooMany = await post(
      "/requests",
      {
        categoryId,
        title: "Pedido com imagens a mais",
        description: "Quatro imagens excedem o limite permitido.",
        modality: "salon",
        desiredDate: dateB,
        city: "Luanda",
        neighborhood: "Talatona",
        imageUrls: [uploaded.body.data.url, uploaded.body.data.url, uploaded.body.data.url, uploaded.body.data.url],
      },
      tokens.customer,
    );
    expect(tooMany.status).toBe(400);
    expect(tooMany.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "imageUrls" })]),
    );

    const unstripped = await upload("/files", exifJpeg, "sem-strip.jpg", "image/jpeg", tokens.customer);
    const unstrippedRequest = await post(
      "/requests",
      {
        categoryId,
        title: "Pedido com imagem não tratada",
        description: "A imagem não passou pelo fluxo de remoção de metadados.",
        modality: "salon",
        desiredDate: dateB,
        city: "Luanda",
        neighborhood: "Talatona",
        imageUrls: [unstripped.body.data.url],
      },
      tokens.customer,
    );
    expect(unstrippedRequest.status).toBe(400);
    expect(unstrippedRequest.body.error.code).toBe("IMAGE_METADATA_MISSING");

    const invalidType = await upload(
      "/files?purpose=request_reference",
      Buffer.from("not an image"),
      "nota.txt",
      "text/plain",
      tokens.customer,
    );
    expect(invalidType.status).toBe(415);

    const tooLarge = await upload(
      "/files?purpose=request_reference",
      Buffer.alloc(6 * 1024 * 1024, 0xff),
      "grande.jpg",
      "image/jpeg",
      tokens.customer,
    );
    expect(tooLarge.status).toBe(413);
  });
});
