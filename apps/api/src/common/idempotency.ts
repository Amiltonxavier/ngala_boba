import { Request } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { AppError } from "./errors";

export function idempotencyKey(request: Request): string | undefined {
  const header = request.headers["idempotency-key"];
  return typeof header === "string" && header.length > 0 ? header : undefined;
}

/** JSONB reorders keys, so fingerprints must be compared with a stable key order. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) => {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      return Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)));
    }
    return item;
  });
}

/** Replays the stored result for a repeated critical operation; rejects a reused key with different data. */
export async function withIdempotency<T>(
  prisma: PrismaService,
  key: string | undefined,
  userId: string | undefined,
  operation: string,
  fingerprint: unknown,
  run: () => Promise<T>,
): Promise<T> {
  if (!key) return run();

  const existing = await prisma.idempotencyRecord.findUnique({ where: { key } });
  if (existing) {
    const storedFingerprint = (existing.response as { fingerprint?: unknown } | null)?.fingerprint;
    if (
      existing.userId !== userId ||
      existing.operation !== operation ||
      canonical(storedFingerprint) !== canonical(fingerprint)
    ) {
      throw new AppError("IDEMPOTENCY_CONFLICT", "Esta operação já foi executada com outros dados.", 409);
    }
    return (existing.response as unknown as { data: T }).data;
  }

  const result = await run();
  try {
    await prisma.idempotencyRecord.create({
      data: { key, userId, operation, response: { fingerprint, data: result } as object },
    });
  } catch {
    throw new AppError("DUPLICATE_REQUEST", "Pedido duplicado.", 409);
  }
  return result;
}
