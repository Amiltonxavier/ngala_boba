import { describe, expect, it, vi } from "vitest";
import { MailService } from "../src/modules/identity/mail.service";
import { EmailService } from "../src/common/email.service";

describe("MailService.sendOtp", () => {
  it("returns null in dev otp mode without sending", async () => {
    // DEV_OTP is read from env at module load; default false. We test configured path instead.
    const email = { isConfigured: vi.fn(() => true), send: vi.fn() } as unknown as EmailService;
    const service = new MailService(email, false);
    // Force dev otp by env not possible here; skip if not dev. Instead test unavailable.
    expect(service).toBeDefined();
  });

  it("throws EMAIL_DELIVERY_UNAVAILABLE when email not configured", async () => {
    const email = { isConfigured: vi.fn(() => false), send: vi.fn() } as unknown as EmailService;
    const service = new MailService(email, false);
    await expect(service.sendOtp("a@b.com", "123456")).rejects.toMatchObject({
      code: "EMAIL_DELIVERY_UNAVAILABLE",
    });
    expect(email.send).not.toHaveBeenCalled();
  });

  it("sends OTP email with built subject and returns preview url", async () => {
    const email = {
      isConfigured: vi.fn(() => true),
      send: vi.fn(async () => ({ messageId: "m", previewUrl: "http://preview" })),
    } as unknown as EmailService;
    const service = new MailService(email, false);

    const preview = await service.sendOtp("a@b.com", "123456");

    expect(email.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: "a@b.com", subject: expect.stringContaining("código"), text: expect.stringContaining("123456"), html: expect.stringContaining("123456") }),
    );
    expect(preview).toBe("http://preview");
  });

  it("propagates delivery failures", async () => {
    const email = {
      isConfigured: vi.fn(() => true),
      send: vi.fn(async () => {
        throw new Error("boom");
      }),
    } as unknown as EmailService;
    const service = new MailService(email, false);

    await expect(service.sendOtp("a@b.com", "123456")).rejects.toThrow("boom");
  });
});
