import { describe, expect, it } from "vitest";
import { createBookingSchema, createServiceRequestSchema, createServiceSchema, normalizeAngolaPhone, registerSchema, updateProfileSchema, verifyOtpSchema } from "../src";

describe("verifyOtpSchema", () => {
  it("requires a six digit code", () => {
    expect(verifyOtpSchema.safeParse({ email: "joana@example.com", code: "12345" }).success).toBe(false);
    expect(verifyOtpSchema.safeParse({ email: "joana@example.com", code: "123456" }).success).toBe(true);
  });
});

describe("registerSchema", () => {
  it("does not allow public callers to assign privileged roles", () => {
    expect(registerSchema.safeParse({ fullName: "Admin", email: "admin@example.com", role: "admin" }).success).toBe(false);
  });

  it("requires a valid Angolan mobile number", () => {
    const base = { fullName: "Joana", email: "joana@example.com" };
    expect(registerSchema.safeParse(base).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, phone: "123" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, phone: "+258840000000" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, phone: "92300011" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, phone: "9230001111" }).success).toBe(false);
  });

  it.each(["+244923000111", "244923000111", "923000111", "+244 923 000 111", "923-000-111"])(
    "normalizes %s to +244923000111",
    (phone) => {
      const parsed = registerSchema.safeParse({ fullName: "Joana", email: "joana@example.com", phone });
      expect(parsed.success).toBe(true);
      expect(parsed.success && parsed.data.phone).toBe("+244923000111");
    },
  );
});

describe("updateProfileSchema", () => {
  it("accepts a valid number and rejects clearing it", () => {
    expect(updateProfileSchema.safeParse({ phone: "923000111" }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ phone: null }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ phone: "+258840000000" }).success).toBe(false);
  });

  it("only accepts known location sources", () => {
    expect(
      updateProfileSchema.safeParse({ city: "Luanda", neighborhood: "Talatona", locationSource: "device" })
        .success,
    ).toBe(true);
    expect(updateProfileSchema.safeParse({ locationSource: "gps" }).success).toBe(false);
  });
});

describe("normalizeAngolaPhone", () => {
  it("returns null for non Angolan formats", () => {
    expect(normalizeAngolaPhone("123")).toBeNull();
    expect(normalizeAngolaPhone("+244 823 000 111")).toBeNull();
    expect(normalizeAngolaPhone("923000111")).toBe("+244923000111");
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
      modality: "salon",
      desiredDate: "2026-11-21",
      city: "Luanda",
      neighborhood: "Talatona",
    });
    expect(parsed.success).toBe(true);
    expect(createServiceRequestSchema.safeParse({ ...parsed.data, desiredDate: "hoje" }).success).toBe(false);
    expect(createServiceRequestSchema.safeParse({ ...parsed.data, modality: "home" }).success).toBe(false);
  });

  it("accepts up to three reference image URLs and rejects four", () => {
    const base = {
      title: "Tranças para festa",
      description: "Preciso de tranças box braids",
      categoryId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      modality: "salon",
      desiredDate: "2026-11-21",
      city: "Luanda",
      neighborhood: "Talatona",
    };
    const urls = Array.from({ length: 4 }, (_, index) => `https://cdn.example/ref-${index}.jpg`);
    expect(createServiceRequestSchema.safeParse({ ...base, imageUrls: urls.slice(0, 3) }).success).toBe(true);
    const tooMany = createServiceRequestSchema.safeParse({ ...base, imageUrls: urls });
    expect(tooMany.success).toBe(false);
    if (!tooMany.success) {
      expect(tooMany.error.issues[0]?.path).toEqual(["imageUrls"]);
    }
  });
});

describe("serviceMode", () => {
  const baseService = {
    categoryId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    name: "Tranças box braids",
    description: "Tranças feitas no estabelecimento.",
    priceKz: 15000,
    durationMinutes: 120,
    modalities: ["salon"],
  };

  it("defaults services and requests to ESTABLISHMENT", () => {
    expect(createServiceSchema.parse(baseService).serviceMode).toBe("ESTABLISHMENT");
    const request = createServiceRequestSchema.parse({
      title: "Tranças para festa",
      description: "Preciso de tranças box braids",
      categoryId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      modality: "salon",
      desiredDate: "2027-11-21",
      city: "Luanda",
      neighborhood: "Talatona",
    });
    expect(request.serviceMode).toBe("ESTABLISHMENT");
  });

  it("accepts DOMICILE and BOTH and rejects unknown values", () => {
    expect(createServiceSchema.parse({ ...baseService, serviceMode: "DOMICILE" }).serviceMode).toBe("DOMICILE");
    expect(createServiceSchema.parse({ ...baseService, serviceMode: "BOTH" }).serviceMode).toBe("BOTH");
    expect(createServiceSchema.safeParse({ ...baseService, serviceMode: "HOME" }).success).toBe(false);
  });
});
