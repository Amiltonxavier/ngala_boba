import { describe, expect, it } from "vitest";
import {
  isSameDay,
  notificationDestination,
  notificationGroupLabel,
  notificationTimestamp,
  professionalNotificationDestination,
  unreadCountLabel,
} from "./notifications";

describe("notificationDestination", () => {
  it("opens the booking screen for booking and payment events", () => {
    expect(notificationDestination({ data: { bookingId: "booking-1" } })).toEqual({
      screen: "C26",
      params: { bookingId: "booking-1" },
    });
  });

  it("opens the request proposals screen for proposal events", () => {
    expect(notificationDestination({ data: { requestId: "request-1", proposalId: "proposal-1" } })).toEqual({
      screen: "C23",
      params: { requestId: "request-1" },
    });
  });

  it("returns null without an aggregate identifier", () => {
    expect(notificationDestination({ data: null })).toBeNull();
    expect(notificationDestination({ data: { proposalId: "proposal-1" } })).toBeNull();
  });
});

describe("professionalNotificationDestination", () => {
  it("opens the professional booking detail for booking events", () => {
    expect(professionalNotificationDestination({ data: { bookingId: "booking-1" } })).toEqual({
      screen: "P15",
      params: { id: "booking-1" },
    });
  });

  it("opens the request detail for proposal events", () => {
    expect(professionalNotificationDestination({ data: { requestId: "request-1" } })).toEqual({
      screen: "P11",
      params: { id: "request-1" },
    });
  });

  it("opens the verification screen for verification events", () => {
    expect(
      professionalNotificationDestination({ data: { verificationId: "verification-1" } }),
    ).toEqual({ screen: "P04" });
    expect(
      professionalNotificationDestination({ data: { providerId: "provider-1" } }),
    ).toEqual({ screen: "P04" });
  });

  it("returns null without an aggregate identifier", () => {
    expect(professionalNotificationDestination({ data: null })).toBeNull();
    expect(professionalNotificationDestination({ data: { proposalId: "proposal-1" } })).toBeNull();
  });
});

describe("notificationTimestamp", () => {
  const now = new Date("2026-11-27T12:00:00.000Z");

  it("shows recent times relatively", () => {
    expect(notificationTimestamp("2026-11-27T11:59:40.000Z", now)).toBe("Agora");
    expect(notificationTimestamp("2026-11-27T11:48:00.000Z", now)).toBe("Há 12 min");
    expect(notificationTimestamp("2026-11-27T10:00:00.000Z", now)).toBe("Há 2 h");
  });

  it("shows yesterday and older dates", () => {
    expect(notificationTimestamp("2026-11-26T10:00:00.000Z", now)).toBe("Ontem");
    expect(notificationTimestamp("2026-11-21T10:00:00.000Z", now)).toBe("21 nov");
  });

  it("returns an empty label for an invalid date", () => {
    expect(notificationTimestamp("not-a-date", now)).toBe("");
  });
});

describe("notificationGroupLabel", () => {
  const now = new Date(2026, 10, 27, 12, 0, 0);

  it("separates today from older notifications", () => {
    expect(notificationGroupLabel(new Date(2026, 10, 27, 8, 0, 0).toISOString(), now)).toBe("HOJE");
    expect(notificationGroupLabel(new Date(2026, 10, 26, 23, 0, 0).toISOString(), now)).toBe("ANTERIORES");
  });

  it("handles invalid dates", () => {
    expect(isSameDay("not-a-date", now)).toBe(false);
  });
});

describe("unreadCountLabel", () => {
  it("labels zero, one and many unread notifications", () => {
    expect(unreadCountLabel(0)).toBe("Tudo lido");
    expect(unreadCountLabel(1)).toBe("1 não lida");
    expect(unreadCountLabel(3)).toBe("3 não lidas");
  });
});
