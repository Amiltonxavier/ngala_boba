import { describe, expect, it } from "vitest";
import type { ScheduleException, TimeBlock } from "../../services/types";
import {
  blockLabel,
  dateIsValid,
  exceptionLabel,
  formatDateLabel,
  luandaClock,
  luandaDate,
  luandaIso,
  scheduleLabel,
  timeIsValid,
  timeRangeIsValid,
} from "./availability";

describe("time validation", () => {
  it("accepts 24h times and rejects malformed values", () => {
    expect(timeIsValid("08:00")).toBe(true);
    expect(timeIsValid("23:59")).toBe(true);
    expect(timeIsValid("24:00")).toBe(false);
    expect(timeIsValid("8:00")).toBe(false);
    expect(timeIsValid("08h00")).toBe(false);
  });

  it("requires the end to be after the start", () => {
    expect(timeRangeIsValid("08:00", "12:00")).toBe(true);
    expect(timeRangeIsValid("12:00", "12:00")).toBe(false);
    expect(timeRangeIsValid("18:00", "09:00")).toBe(false);
  });
});

describe("date validation", () => {
  it("accepts real ISO dates only", () => {
    expect(dateIsValid("2026-11-28")).toBe(true);
    expect(dateIsValid("2026-02-30")).toBe(false);
    expect(dateIsValid("28/11/2026")).toBe(false);
    expect(dateIsValid("2026-11-28T10:00:00Z")).toBe(false);
  });

  it("formats dates for display", () => {
    expect(formatDateLabel("2026-11-28")).toBe("28/11/2026");
  });
});

describe("Luanda conversion", () => {
  it("converts a Luanda wall clock to the UTC instant the API expects", () => {
    expect(luandaIso("2026-11-28", "14:00")).toBe("2026-11-28T13:00:00.000Z");
    expect(luandaIso("2026-11-28", "00:30")).toBe("2026-11-27T23:30:00.000Z");
  });

  it("reads the Luanda date and clock back", () => {
    expect(luandaDate("2026-11-28T13:00:00.000Z")).toBe("2026-11-28");
    expect(luandaClock("2026-11-28T13:00:00.000Z")).toBe("14:00");
    expect(luandaDate("2026-11-28T23:30:00.000Z")).toBe("2026-11-29");
  });
});

describe("labels", () => {
  it("labels weekly schedules", () => {
    expect(scheduleLabel(1, "08:00", "12:00")).toBe("Segunda-feira · 08:00–12:00");
  });

  it("labels day-off and special-hours exceptions", () => {
    const dayOff: ScheduleException = {
      id: "e1",
      providerId: "p1",
      date: "2026-11-28T00:00:00.000Z",
      isWorking: false,
      startTime: null,
      endTime: null,
    };
    expect(exceptionLabel(dayOff)).toBe("28/11/2026 · Dia não útil");
    expect(exceptionLabel({ ...dayOff, isWorking: true, startTime: "10:00", endTime: "12:00" })).toBe(
      "28/11/2026 · Horário especial 10:00–12:00",
    );
  });

  it("labels blocks, including whole days", () => {
    const block: TimeBlock = {
      id: "b1",
      providerId: "p1",
      startsAt: "2026-11-28T13:00:00.000Z",
      endsAt: "2026-11-28T17:00:00.000Z",
      reason: "Consulta",
    };
    expect(blockLabel(block)).toBe("28/11/2026 · 14:00–18:00");
    expect(blockLabel({ ...block, startsAt: "2026-11-27T23:00:00.000Z", endsAt: "2026-11-28T22:59:00.000Z" })).toBe(
      "28/11/2026 · Todo o dia",
    );
  });
});
