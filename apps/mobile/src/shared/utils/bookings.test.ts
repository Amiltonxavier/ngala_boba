import { describe, expect, it } from "vitest";
import {
  agendaDays,
  bookingDurationMinutes,
  bookingModalityLabel,
  bookingStatusLabel,
  canChangeBooking,
  canRegisterPayment,
  canReviewBooking,
  paymentMethodLabel,
  paymentStatusLabel,
} from "./bookings";

describe("bookingStatusLabel", () => {
  it("translates every contract status", () => {
    expect(bookingStatusLabel("pending")).toBe("Aguarda confirmação");
    expect(bookingStatusLabel("confirmed")).toBe("Confirmada");
    expect(bookingStatusLabel("in_progress")).toBe("Em curso");
    expect(bookingStatusLabel("completed")).toBe("Concluída");
    expect(bookingStatusLabel("cancelled")).toBe("Cancelada");
    expect(bookingStatusLabel("expired")).toBe("Expirada");
  });

  it("keeps an unknown status visible instead of hiding it", () => {
    expect(bookingStatusLabel("unknown")).toBe("unknown");
  });
});

describe("canChangeBooking", () => {
  it("only opens pending and confirmed bookings to changes", () => {
    expect(canChangeBooking("pending")).toBe(true);
    expect(canChangeBooking("confirmed")).toBe(true);
    expect(canChangeBooking("completed")).toBe(false);
    expect(canChangeBooking("cancelled")).toBe(false);
    expect(canChangeBooking("expired")).toBe(false);
    expect(canChangeBooking("in_progress")).toBe(false);
  });
});

describe("canReviewBooking", () => {
  it("requires a completed booking without a review", () => {
    expect(canReviewBooking("completed", false)).toBe(true);
    expect(canReviewBooking("completed", true)).toBe(false);
    expect(canReviewBooking("confirmed", false)).toBe(false);
  });
});

describe("canRegisterPayment", () => {
  it("allows one payment while the booking is not closed", () => {
    expect(canRegisterPayment("pending", false)).toBe(true);
    expect(canRegisterPayment("confirmed", false)).toBe(true);
    expect(canRegisterPayment("completed", false)).toBe(true);
    expect(canRegisterPayment("cancelled", false)).toBe(false);
    expect(canRegisterPayment("expired", false)).toBe(false);
  });

  it("never offers a second payment", () => {
    expect(canRegisterPayment("confirmed", true)).toBe(false);
  });
});

describe("payment labels", () => {
  it("translates the MVP payment methods and statuses", () => {
    expect(paymentMethodLabel("cash")).toBe("Dinheiro");
    expect(paymentMethodLabel("multicaixa_express")).toBe("Multicaixa Express");
    expect(paymentStatusLabel("pending")).toBe("Pendente de confirmação");
    expect(paymentStatusLabel("paid")).toBe("Pago");
    expect(paymentStatusLabel("failed")).toBe("Falhou");
  });
});

describe("bookingModalityLabel", () => {
  it("describes the salon modality", () => {
    expect(bookingModalityLabel("salon")).toBe("No estabelecimento");
  });
});

describe("agendaDays", () => {
  it("starts on the Luanda day and rolls over month and year boundaries", () => {
    const days = agendaDays(3, new Date("2026-12-30T23:30:00.000Z"));

    expect(days.map((day) => day.date)).toEqual(["2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(days[0]).toMatchObject({ label: "Qui 31", fullLabel: "Quinta-feira, 31/12/2026", isToday: true });
    expect(days[2].isToday).toBe(false);
  });
});

describe("bookingDurationMinutes", () => {
  it("measures a same-day window and rejects malformed ranges", () => {
    expect(bookingDurationMinutes("10:00", "12:30")).toBe(150);
    expect(bookingDurationMinutes("09:00", "09:00")).toBe(0);
    expect(bookingDurationMinutes("12:00", "10:00")).toBe(0);
    expect(bookingDurationMinutes("--", "10:00")).toBe(0);
  });
});
