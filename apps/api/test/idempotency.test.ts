import { describe, expect, it } from "vitest";
import { canonical } from "../src/common/idempotency";

describe("idempotency fingerprint comparison", () => {
  it("treats JSONB key reordering as the same operation", () => {
    const sent = { date: "2026-11-27", serviceId: "a", addonIds: [] };
    const stored = { addonIds: [], serviceId: "a", date: "2026-11-27" };
    expect(canonical(sent)).toBe(canonical(stored));
  });

  it("still distinguishes different payloads", () => {
    expect(canonical({ startTime: "09:00", modality: "salon" })).not.toBe(
      canonical({ startTime: "10:00", modality: "salon" }),
    );
  });

  it("preserves array order", () => {
    expect(canonical({ addonIds: ["a", "b"] })).not.toBe(canonical({ addonIds: ["b", "a"] }));
  });
});
