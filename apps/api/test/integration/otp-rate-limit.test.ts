import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) {
  process.env.DATABASE_URL = testUrl;
  process.env.JWT_SECRET ??= "integration-test-secret-1234567890";
}

const describeIntegration = describe.skipIf(!testUrl);

describeIntegration("rate limit de OTP sob concorrência", () => {
  let prisma: import("../../src/prisma/prisma.service").PrismaService;
  let identity: import("../../src/modules/identity/identity.service").IdentityService;

  beforeAll(async () => {
    const { PrismaService } = await import("../../src/prisma/prisma.service");
    const { IdentityService } = await import("../../src/modules/identity/identity.service");
    prisma = new PrismaService();
    await prisma.$connect();
    identity = new IdentityService(prisma, { sendOtp: async () => undefined } as never);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  function tally(results: PromiseSettledResult<unknown>[]) {
    return {
      fulfilled: results.filter((result) => result.status === "fulfilled").length,
      limited: results.filter(
        (result) =>
          result.status === "rejected" &&
          (result.reason as { code?: string }).code === "RATE_LIMITED",
      ).length,
    };
  }

  it("permite no máximo 3 pedidos concorrentes para o mesmo e-mail", async () => {
    const email = `rate-email-${randomUUID()}@example.test`;
    const ip = `ip-${randomUUID()}`;

    const results = await Promise.allSettled(
      Array.from({ length: 12 }, () => identity.requestOtp({ email }, ip)),
    );

    expect(tally(results)).toEqual({ fulfilled: 3, limited: 9 });
    expect(await prisma.verificationCode.count({ where: { email } })).toBe(3);
  });

  it("permite no máximo 10 pedidos concorrentes do mesmo IP", async () => {
    const ip = `ip-${randomUUID()}`;
    const emails = Array.from({ length: 12 }, () => `rate-ip-${randomUUID()}@example.test`);

    const results = await Promise.allSettled(
      emails.map((email) => identity.requestOtp({ email }, ip)),
    );

    expect(tally(results)).toEqual({ fulfilled: 10, limited: 2 });
    for (const email of emails) {
      expect(await prisma.verificationCode.count({ where: { email } })).toBeLessThanOrEqual(1);
    }
  });
});
