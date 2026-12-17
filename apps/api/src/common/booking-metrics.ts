import { Prisma } from "../generated/prisma/client";

/** Aggregates one row per executed booking; no joins means no double counting. */
export interface ProviderPerformance {
  totalExecutions: number;
  withinTime: number;
  overdue: number;
  averageDurationMinutes: number;
  averageDelayMinutes: number;
}

type ExecutionGroup = {
  executionResult: string | null;
  _count: { _all: number };
  _sum: { actualDurationMinutes: number | null; durationDeltaMinutes: number | null };
};

export function aggregateProviderPerformance(groups: ExecutionGroup[]): ProviderPerformance {
  let totalExecutions = 0;
  let withinTime = 0;
  let overdue = 0;
  let durationSum = 0;
  let delaySum = 0;

  for (const group of groups) {
    const count = group._count._all;
    if (group.executionResult === "within_time") {
      withinTime += count;
    } else if (group.executionResult === "overdue") {
      overdue += count;
      delaySum += group._sum.durationDeltaMinutes ?? 0;
    } else {
      continue;
    }
    totalExecutions += count;
    durationSum += group._sum.actualDurationMinutes ?? 0;
  }

  const round = (value: number) => Math.round(value * 10) / 10;
  return {
    totalExecutions,
    withinTime,
    overdue,
    averageDurationMinutes: totalExecutions ? round(durationSum / totalExecutions) : 0,
    averageDelayMinutes: overdue ? round(delaySum / overdue) : 0,
  };
}

export async function getProviderPerformance(db: Prisma.TransactionClient, providerId: string): Promise<ProviderPerformance> {
  const groups = await db.booking.groupBy({
    by: ["executionResult"],
    where: {
      providerId,
      actualDurationMinutes: { not: null },
      executionResult: { in: ["within_time", "overdue"] },
    },
    _count: { _all: true },
    _sum: { actualDurationMinutes: true, durationDeltaMinutes: true },
  });
  return aggregateProviderPerformance(groups as ExecutionGroup[]);
}
