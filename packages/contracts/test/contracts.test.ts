import { describe, expect, it } from "vitest";
import { createBookingSchema, createServiceRequestSchema, verifyOtpSchema } from "../src";

describe("verifyOtpSchema", () => {
  it("requires a six digit code", () => {
    expect(verifyOtpSchema.safeParse({ email: "joana@example.com", code: "12345" }).success).toBe(false);
    expect(verifyOtpSchema.safeParse({ email: "joana@example.com", code: "123456" }).success).toBe(true);
  });
});

describe("createBookingSchema", () => {
  it("rejects an invalid time", () => {
    const parsed = createBookingSchema.safeParse({
      serviceId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      date: "2026-11-21",
      startTime: "25:00",
      modality: "salon",
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts a complete booking", () => {
    const parsed = createBookingSchema.safeParse({
      serviceId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      date: "2026-11-21",
      startTime: "10:00",
      modality: "salon",
      addonIds: [],
    });
    expect(parsed.success).toBe(true);
  });
});

describe("createServiceRequestSchema", () => {
  it("requires a category and a preferred date", () => {
    const parsed = createServiceRequestSchema.safeParse({
      title: "Tranças para festa",
      description: "Preciso de tranças box braids",
      categoryId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      modality: "home",
      desiredDate: "2026-11-21",
      city: "Luanda",
      neighborhood: "Talatona",
    });
    expect(parsed.success).toBe(true);
    expect(createServiceRequestSchema.safeParse({ ...parsed.data, desiredDate: "hoje" }).success).toBe(false);
  });
});
