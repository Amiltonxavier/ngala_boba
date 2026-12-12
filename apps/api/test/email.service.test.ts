import { describe, expect, it, vi } from "vitest";
import { AppError } from "../src/common/errors";
import { EmailService, type EmailTransport } from "../src/common/email.service";

function makeTransport(overrides: Partial<EmailTransport> = {}): EmailTransport & { sendMail: ReturnType<typeof vi.fn> } {
  return {
    sendMail: vi.fn(async () => ({ messageId: "msg-1" })),
    ...overrides,
  } as EmailTransport & { sendMail: ReturnType<typeof vi.fn> };
}

describe("EmailService", () => {
  it("throws EMAIL_DELIVERY_UNAVAILABLE when not configured", async () => {
    const transport = makeTransport();
    const service = new EmailService({ transport, configured: false });

    await expect(
      service.send({ to: "a@b.com", subject: "s", text: "t" }),
    ).rejects.toMatchObject({ code: "EMAIL_DELIVERY_UNAVAILABLE", status: 503 });
    expect(transport.sendMail).not.toHaveBeenCalled();
  });

  it("sends a message and returns messageId when configured", async () => {
    const transport = makeTransport();
    const service = new EmailService({ transport, configured: true });

    const result = await service.send({ to: "a@b.com", subject: "s", text: "t", html: "<p>t</p>" });

    expect(transport.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ from: expect.any(String), to: "a@b.com", subject: "s", text: "t", html: "<p>t</p>" }),
    );
    expect(result.messageId).toBe("msg-1");
    expect(result.previewUrl).toBeNull();
  });

  it("retries on failure and succeeds on a later attempt", async () => {
    const transport = makeTransport();
    transport.sendMail
      .mockRejectedValueOnce(new Error("smtp timeout"))
      .mockResolvedValueOnce({ messageId: "msg-2" });
    const service = new EmailService({ transport, configured: true, maxAttempts: 3, baseDelayMs: 0 });

    const result = await service.send({ to: "a@b.com", subject: "s" });

    expect(transport.sendMail).toHaveBeenCalledTimes(2);
    expect(result.messageId).toBe("msg-2");
  });

  it("throws EMAIL_DELIVERY_FAILED after exhausting retries", async () => {
    const transport = makeTransport();
    transport.sendMail.mockRejectedValue(new Error("smtp down"));
    const service = new EmailService({ transport, configured: true, maxAttempts: 2, baseDelayMs: 0 });

    await expect(service.send({ to: "a@b.com", subject: "s" })).rejects.toMatchObject({
      code: "EMAIL_DELIVERY_FAILED",
      status: 503,
    });
    expect(transport.sendMail).toHaveBeenCalledTimes(2);
  });

  it("reports isConfigured according to the option", () => {
    const transport = makeTransport();
    expect(new EmailService({ transport, configured: true }).isConfigured()).toBe(true);
    expect(new EmailService({ transport, configured: false }).isConfigured()).toBe(false);
  });

  it("supports multiple recipients", async () => {
    const transport = makeTransport();
    const service = new EmailService({ transport, configured: true });

    await service.send({ to: ["a@b.com", "c@d.com"], subject: "s" });

    expect(transport.sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: ["a@b.com", "c@d.com"] }));
  });
});
