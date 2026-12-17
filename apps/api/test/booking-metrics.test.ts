import { describe, expect, it, vi } from "vitest";
import { aggregateProviderPerformance, getProviderPerformance } from "../src/common/booking-metrics";

describe("aggregateProviderPerformance", () => {
  it("counts each execution once and derives both averages from the stored durations", () => {
    const metrics = aggregateProviderPerformance([
      {
        executionResult: "within_time",
        _count: { _all: 3 },
        _sum: { actualDurationMinutes: 90, durationDeltaMinutes: -10 },
      },
      {
        executionResult: "overdue",
        _count: { _all: 2 },
        _sum: { actualDurationMinutes: 140, durationDeltaMinutes: 30 },
      },
    ]);

    expect(metrics).toEqual({
      totalExecutions: 5,
      withinTime: 3,
      overdue: 2,
      averageDurationMinutes: 46,
      averageDelayMinutes: 15,
    });
  });

  it("returns zeros when there are no executions", () => {
    expect(aggregateProviderPerformance([])).toEqual({
      totalExecutions: 0,
      withinTime: 0,
      overdue: 0,
      averageDurationMinutes: 0,
      averageDelayMinutes: 0,
    });
  });
});

describe("getProviderPerformance", () => {
  it("groups only this provider's executions with a recorded result", async () => {
    const groupBy = vi.fn(async () => []);
    const db = { booking: { groupBy } };

    await expect(getProviderPerformance(db as never, "provider-1")).resolves.toMatchObject({ totalExecutions: 0 });
    expect(groupBy).toHaveBeenCalledWith({
      by: ["executionResult"],
      where: {
        providerId: "provider-1",
        actualDurationMinutes: { not: null },
        executionResult: { in: ["within_time", "overdue"] },
      },
      _count: { _all: true },
      _sum: { actualDurationMinutes: true, durationDeltaMinutes: true },
    });
  });
});
