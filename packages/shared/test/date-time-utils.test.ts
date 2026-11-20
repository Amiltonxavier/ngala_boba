import { describe, expect, it } from "vitest";
import { combineLuandaDateTime, formatLuandaDate } from "../src/date-time-utils";

describe("combineLuandaDateTime", () => {
  it("converts 10:00 in Luanda (UTC+1) to 09:00 UTC", () => {
    expect(combineLuandaDateTime("2026-11-21", "10:00").toISOString()).toBe("2026-11-21T09:00:00.000Z");
  });
});

describe("formatLuandaDate", () => {
  it("formats a date for Portuguese Angolan users", () => {
    expect(formatLuandaDate("2026-11-21")).toBe("21 de novembro de 2026");
  });
});
