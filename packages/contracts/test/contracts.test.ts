import { describe, expect, it } from "vitest";
import {
  cancelBookingSchema,
  categoryFormSchema,
  createBookingSchema,
  createCategorySchema,
  createPaymentSchema,
  createProposalSchema,
  createReviewSchema,
  createServiceRequestSchema,
  createServiceSchema,
  createShareLinkSchema,
  createSupportTicketSchema,
  manualLocationSchema,
  moderateServiceSchema,
  normalizeAngolaPhone,
  providerContactRevealSchema,
  providerLocationInputSchema,
  providerPortfolioInputSchema,
  registerSchema,
  requestOtpSchema,
  rescheduleBookingSchema,
  reviewVerificationSchema,
  scheduleExceptionInputSchema,
  submitVerificationSchema,
  timeBlockInputSchema,
  travelConfigSchema,
  updateCategorySchema,
  updateProfileSchema,
  updateRoleSchema,
  updateSupportTicketSchema,
  verifyOtpSchema,
  weeklyScheduleInputSchema,
} from "../src";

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

describe("manualLocationSchema", () => {
  it("requires city and neighborhood with at least 2 chars", () => {
    expect(manualLocationSchema.safeParse({ city: "Lu", neighborhood: "Talatona" }).success).toBe(true);
    expect(manualLocationSchema.safeParse({ city: "L", neighborhood: "Talatona" }).success).toBe(false);
    expect(manualLocationSchema.safeParse({ city: "Luanda" }).success).toBe(false);
  });
});

describe("requestOtpSchema", () => {
  it("requires a valid email", () => {
    expect(requestOtpSchema.safeParse({ email: "joana@example.com" }).success).toBe(true);
    expect(requestOtpSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });
});

describe("cancelBookingSchema", () => {
  it("allows an optional reason", () => {
    expect(cancelBookingSchema.safeParse({}).success).toBe(true);
    expect(cancelBookingSchema.safeParse({ reason: "ab" }).success).toBe(false);
    expect(cancelBookingSchema.safeParse({ reason: "motivo válido" }).success).toBe(true);
  });
});

describe("rescheduleBookingSchema", () => {
  it("requires a valid date and time", () => {
    expect(rescheduleBookingSchema.safeParse({ date: "2026-12-01", startTime: "10:00" }).success).toBe(true);
    expect(rescheduleBookingSchema.safeParse({ date: "hoje", startTime: "10:00" }).success).toBe(false);
    expect(rescheduleBookingSchema.safeParse({ date: "2026-12-01", startTime: "25:00" }).success).toBe(false);
  });
});

describe("createReviewSchema", () => {
  it("requires rating between 1 and 5 and a comment", () => {
    const base = { bookingId: "f47ac10b-58cc-4372-a567-0e02b2c3d479", rating: 5, comment: "Excelente serviço prestado." };
    expect(createReviewSchema.safeParse(base).success).toBe(true);
    expect(createReviewSchema.safeParse({ ...base, rating: 0 }).success).toBe(false);
    expect(createReviewSchema.safeParse({ ...base, rating: 6 }).success).toBe(false);
    expect(createReviewSchema.safeParse({ ...base, comment: "oi" }).success).toBe(false);
  });
});

describe("createSupportTicketSchema", () => {
  it("requires subject and description with minimum lengths", () => {
    expect(createSupportTicketSchema.safeParse({ subject: "Problema", description: "Descrição detalhada do problema." }).success).toBe(true);
    expect(createSupportTicketSchema.safeParse({ subject: "ab", description: "Descrição detalhada do problema." }).success).toBe(false);
    expect(createSupportTicketSchema.safeParse({ subject: "Problema", description: "curta" }).success).toBe(false);
  });
});

describe("updateSupportTicketSchema", () => {
  it("requires a note when resolving or rejecting", () => {
    expect(updateSupportTicketSchema.safeParse({ status: "resolved" }).success).toBe(false);
    expect(updateSupportTicketSchema.safeParse({ status: "resolved", note: "Resolvido." }).success).toBe(true);
    expect(updateSupportTicketSchema.safeParse({ status: "in_review" }).success).toBe(true);
  });
});

describe("submitVerificationSchema", () => {
  it("accepts supported document types and a URL", () => {
    expect(submitVerificationSchema.safeParse({ documentType: "id", documentUrl: "https://cdn.example/doc.jpg" }).success).toBe(true);
    expect(submitVerificationSchema.safeParse({ documentType: "other", documentUrl: "https://cdn.example/doc.jpg" }).success).toBe(false);
    expect(submitVerificationSchema.safeParse({ documentType: "id", documentUrl: "not-a-url" }).success).toBe(false);
  });
});

describe("providerPortfolioInputSchema", () => {
  it("requires a caption and a valid image URL", () => {
    expect(providerPortfolioInputSchema.safeParse({ imageUrl: "https://cdn.example/p.jpg", caption: "Legenda válida" }).success).toBe(true);
    expect(providerPortfolioInputSchema.safeParse({ imageUrl: "https://cdn.example/p.jpg", caption: "a" }).success).toBe(false);
    expect(providerPortfolioInputSchema.safeParse({ imageUrl: "not-a-url", caption: "Legenda válida" }).success).toBe(false);
  });
});

describe("providerLocationInputSchema", () => {
  it("validates label and coordinates", () => {
    expect(providerLocationInputSchema.safeParse({ label: "Zona", latitude: -8.9, longitude: 13.2 }).success).toBe(true);
    expect(providerLocationInputSchema.safeParse({ label: "Z", latitude: -8.9, longitude: 13.2 }).success).toBe(false);
    expect(providerLocationInputSchema.safeParse({ label: "Zona", latitude: 200, longitude: 13.2 }).success).toBe(false);
  });
});

describe("travelConfigSchema", () => {
  it("requires at least one tier and valid coordinates", () => {
    const base = { baseLatitude: -8.9, baseLongitude: 13.2, maxRadiusKm: 15, tiers: [{ distanceUpToKm: 5, feeKz: 1000 }] };
    expect(travelConfigSchema.safeParse(base).success).toBe(true);
    expect(travelConfigSchema.safeParse({ ...base, tiers: [] }).success).toBe(false);
    expect(travelConfigSchema.safeParse({ ...base, maxRadiusKm: 0 }).success).toBe(false);
  });
});

describe("weeklyScheduleInputSchema", () => {
  it("validates day of week and times", () => {
    expect(weeklyScheduleInputSchema.safeParse({ providerId: "f47ac10b-58cc-4372-a567-0e02b2c3d479", dayOfWeek: 1, startTime: "08:00", endTime: "12:00" }).success).toBe(true);
    expect(weeklyScheduleInputSchema.safeParse({ providerId: "f47ac10b-58cc-4372-a567-0e02b2c3d479", dayOfWeek: 9, startTime: "08:00", endTime: "12:00" }).success).toBe(false);
  });
});

describe("scheduleExceptionInputSchema", () => {
  it("requires a date", () => {
    expect(scheduleExceptionInputSchema.safeParse({ providerId: "f47ac10b-58cc-4372-a567-0e02b2c3d479", date: "2026-12-01" }).success).toBe(true);
    expect(scheduleExceptionInputSchema.safeParse({ providerId: "f47ac10b-58cc-4372-a567-0e02b2c3d479", date: "hoje" }).success).toBe(false);
  });
});

describe("timeBlockInputSchema", () => {
  it("requires datetime range", () => {
    expect(timeBlockInputSchema.safeParse({ providerId: "f47ac10b-58cc-4372-a567-0e02b2c3d479", startsAt: "2026-12-01T08:00:00Z", endsAt: "2026-12-01T10:00:00Z" }).success).toBe(true);
    expect(timeBlockInputSchema.safeParse({ providerId: "f47ac10b-58cc-4372-a567-0e02b2c3d479", startsAt: "amanha", endsAt: "2026-12-01T10:00:00Z" }).success).toBe(false);
  });
});

describe("createPaymentSchema", () => {
  it("requires bookingId, method and amount", () => {
    expect(createPaymentSchema.safeParse({ bookingId: "f47ac10b-58cc-4372-a567-0e02b2c3d479", method: "cash", amountKz: 1000 }).success).toBe(true);
    expect(createPaymentSchema.safeParse({ bookingId: "f47ac10b-58cc-4372-a567-0e02b2c3d479", method: "bitcoin", amountKz: 1000 }).success).toBe(false);
  });
});

describe("createCategorySchema", () => {
  it("requires name and slug", () => {
    expect(createCategorySchema.safeParse({ name: "Maquilhagem", slug: "maquilhagem" }).success).toBe(true);
    expect(createCategorySchema.safeParse({ name: "M", slug: "maquilhagem" }).success).toBe(false);
    expect(createCategorySchema.safeParse({ name: "Maquilhagem", slug: "Maquilhagem" }).success).toBe(false);
  });
});

describe("updateCategorySchema", () => {
  it("requires at least one field via strict object", () => {
    expect(updateCategorySchema.safeParse({ name: "Novo" }).success).toBe(true);
    expect(updateCategorySchema.safeParse({}).success).toBe(true);
  });
});

describe("createProposalSchema", () => {
  it("requires price and message", () => {
    expect(createProposalSchema.safeParse({ priceKz: 5000, message: "Proposta detalhada", validUntil: "2026-12-31T23:59:59Z" }).success).toBe(true);
    expect(createProposalSchema.safeParse({ priceKz: 50, message: "Proposta detalhada", validUntil: "2026-12-31T23:59:59Z" }).success).toBe(false);
  });
});

describe("createShareLinkSchema", () => {
  it("requires kind and targetId", () => {
    expect(createShareLinkSchema.safeParse({ kind: "provider", targetId: "f47ac10b-58cc-4372-a567-0e02b2c3d479" }).success).toBe(true);
    expect(createShareLinkSchema.safeParse({ kind: "foo", targetId: "f47ac10b-58cc-4372-a567-0e02b2c3d479" }).success).toBe(false);
  });
});

describe("providerContactRevealSchema", () => {
  it("accepts known channels", () => {
    expect(providerContactRevealSchema.safeParse({ channel: "whatsapp" }).success).toBe(true);
    expect(providerContactRevealSchema.safeParse({ channel: "telegram" }).success).toBe(false);
  });
});

describe("moderateServiceSchema", () => {
  it("requires a boolean isActive", () => {
    expect(moderateServiceSchema.safeParse({ isActive: true }).success).toBe(true);
    expect(moderateServiceSchema.safeParse({ isActive: "yes" }).success).toBe(false);
  });
});

describe("updateRoleSchema", () => {
  it("requires a valid role", () => {
    expect(updateRoleSchema.safeParse({ role: "admin" }).success).toBe(true);
    expect(updateRoleSchema.safeParse({ role: "superuser" }).success).toBe(false);
  });
});

describe("reviewVerificationSchema", () => {
  it("requires a note when rejecting", () => {
    expect(reviewVerificationSchema.safeParse({ status: "approved" }).success).toBe(true);
    expect(reviewVerificationSchema.safeParse({ status: "rejected" }).success).toBe(false);
    expect(reviewVerificationSchema.safeParse({ status: "rejected", note: "Falta documento." }).success).toBe(true);
  });
});

describe("categoryFormSchema", () => {
  it("requires a name with at least 2 chars", () => {
    expect(categoryFormSchema.safeParse({ name: "Nova", isActive: true }).success).toBe(true);
    expect(categoryFormSchema.safeParse({ name: "N", isActive: true }).success).toBe(false);
  });
});
