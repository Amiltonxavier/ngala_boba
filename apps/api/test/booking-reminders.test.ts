import { describe, expect, it, vi } from "vitest";
import { BookingRemindersService } from "../src/modules/bookings/booking-reminders.service";
import { NotificationsService } from "../src/modules/notifications/notifications.service";
import { EmailService } from "../src/common/email.service";

function makeBooking(overrides: Partial<Record<string, unknown>> = {}) {
  const now = new Date("2026-12-11T10:00:00.000Z");
  const startsAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  return {
    id: "booking-1",
    reference: "NB-ABC",
    status: "confirmed",
    startsAt,
    createdAt: new Date(startsAt.getTime() - 2 * 24 * 60 * 60 * 1000),
    customer: { id: "customer-1", email: "c@example.com", fullName: "Cliente" },
    provider: { userId: "provider-user-1", user: { id: "provider-user-1", email: "p@example.com", fullName: "Profissional" } },
    service: { name: "Corte" },
    ...overrides,
  };
}

function buildPrisma(bookings: unknown[]) {
  return {
    booking: {
      findMany: vi.fn(async () => bookings),
    },
  };
}

describe("BookingRemindersService", () => {
  it("sends 1-day reminder to customer and provider for long-lead booking", async () => {
    const now = new Date("2026-12-11T10:00:00.000Z");
    const booking = makeBooking();
    const prisma = buildPrisma([booking]);
    const notifications = { notify: vi.fn(async () => ({ id: "n-1" })) } as unknown as NotificationsService;
    const email = { isConfigured: vi.fn(() => true), send: vi.fn(async () => ({ messageId: "m", previewUrl: null })) } as unknown as EmailService;

    const service = new BookingRemindersService(prisma as never, notifications, email);
    const result = await service.runOnce(now);

    expect(result.processed).toBe(1);
    expect(result.sent).toBe(2);
    expect(notifications.notify).toHaveBeenCalledTimes(2);
    expect(email.send).toHaveBeenCalledTimes(2);
  });

  it("sends 1h reminder for short-lead booking", async () => {
    const now = new Date("2026-12-11T10:00:00.000Z");
    const startsAt = new Date(now.getTime() + 60 * 60 * 1000);
    const booking = makeBooking({
      startsAt,
      createdAt: new Date(startsAt.getTime() - 2 * 60 * 60 * 1000),
    });
    const prisma = buildPrisma([booking]);
    const notifications = { notify: vi.fn(async () => ({ id: "n-1" })) } as unknown as NotificationsService;
    const email = { isConfigured: vi.fn(() => true), send: vi.fn(async () => ({ messageId: "m", previewUrl: null })) } as unknown as EmailService;

    const service = new BookingRemindersService(prisma as never, notifications, email);
    const result = await service.runOnce(now);

    expect(result.sent).toBe(2);
    const types = (notifications.notify as ReturnType<typeof vi.fn>).mock.calls.map((c: unknown[]) => (c[1] as { data?: { milestone?: string } }).data?.milestone);
    expect(types).toContain("1h");
  });

  it("does not send email when notification is a duplicate", async () => {
    const now = new Date("2026-12-11T10:00:00.000Z");
    const booking = makeBooking();
    const prisma = buildPrisma([booking]);
    const notifications = { notify: vi.fn(async () => null) } as unknown as NotificationsService;
    const email = { isConfigured: vi.fn(() => true), send: vi.fn() } as unknown as EmailService;

    const service = new BookingRemindersService(prisma as never, notifications, email);
    const result = await service.runOnce(now);

    expect(result.sent).toBe(0);
    expect(email.send).not.toHaveBeenCalled();
  });

  it("skips cancelled/completed bookings (not returned by query)", async () => {
    const prisma = buildPrisma([]);
    const notifications = { notify: vi.fn() } as unknown as NotificationsService;
    const email = { isConfigured: vi.fn(() => true), send: vi.fn() } as unknown as EmailService;

    const service = new BookingRemindersService(prisma as never, notifications, email);
    const result = await service.runOnce(new Date("2026-12-11T10:00:00.000Z"));

    expect(result.processed).toBe(0);
    expect(notifications.notify).not.toHaveBeenCalled();
  });

  it("sends 30min and 15min reminders when due", async () => {
    const now = new Date("2026-12-11T10:00:00.000Z");
    for (const offset of [30, 15]) {
      const startsAt = new Date(now.getTime() + offset * 60 * 1000);
      const booking = makeBooking({
        id: `booking-${offset}`,
        startsAt,
        createdAt: new Date(startsAt.getTime() - 2 * 60 * 60 * 1000),
      });
      const prisma = buildPrisma([booking]);
      const notifications = { notify: vi.fn(async () => ({ id: "n-1" })) } as unknown as NotificationsService;
      const email = { isConfigured: vi.fn(() => true), send: vi.fn(async () => ({ messageId: "m", previewUrl: null })) } as unknown as EmailService;

      const service = new BookingRemindersService(prisma as never, notifications, email);
      const result = await service.runOnce(now);

      expect(result.sent).toBeGreaterThan(0);
      const milestones = (notifications.notify as ReturnType<typeof vi.fn>).mock.calls.map(
        (c: unknown[]) => (c[1] as { data?: { milestone?: string } }).data?.milestone,
      );
      expect(milestones).toContain(offset === 30 ? "30min" : "15min");
    }
  });

  it("does not send email when not configured but still creates notification", async () => {
    const now = new Date("2026-12-11T10:00:00.000Z");
    const booking = makeBooking();
    const prisma = buildPrisma([booking]);
    const notifications = { notify: vi.fn(async () => ({ id: "n-1" })) } as unknown as NotificationsService;
    const email = { isConfigured: vi.fn(() => false), send: vi.fn() } as unknown as EmailService;

    const service = new BookingRemindersService(prisma as never, notifications, email);
    const result = await service.runOnce(now);

    expect(result.sent).toBe(2);
    expect(email.send).not.toHaveBeenCalled();
  });
});
