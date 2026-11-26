import { z } from "zod";
import { Prisma } from "../generated/prisma/client";
import { Errors } from "./errors";

/** Shared `limit`/`cursor` query contract. The cursor is the id of the last item of the previous page. */
export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.uuid().optional(),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export interface PageMeta {
  nextCursor: string | null;
  total: number;
}

export interface Page<T> {
  items: T[];
  meta: PageMeta;
}

export function isPage(value: unknown): value is Page<unknown> {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Page<unknown>>;
  return Array.isArray(candidate.items) && !!candidate.meta && typeof candidate.meta === "object";
}

/** `take` for one extra row, so the caller can tell whether another page exists. */
export function pageArgs(query: PaginationQuery): { take: number; cursor?: { id: string }; skip?: number } {
  return {
    take: query.limit + 1,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
  };
}

export function buildPage<T extends { id: string }>(
  rows: T[],
  query: PaginationQuery,
  total: number,
): Page<T> {
  const hasMore = rows.length > query.limit;
  const items = hasMore ? rows.slice(0, query.limit) : rows;
  return {
    items,
    meta: {
      nextCursor: hasMore ? items[items.length - 1].id : null,
      total,
    },
  };
}

/**
 * Runs a page query and turns an unknown/expired cursor into a stable `VALIDATION_ERROR`
 * instead of leaking a Prisma failure as `INTERNAL_ERROR`.
 */
export async function findPage<T extends { id: string }>(
  query: PaginationQuery,
  run: (args: { take: number; cursor?: { id: string }; skip?: number }) => Promise<T[]>,
  count: () => Promise<number>,
): Promise<Page<T>> {
  try {
    const [rows, total] = await Promise.all([run(pageArgs(query)), count()]);
    return buildPage(rows, query, total);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) throw Errors.invalidCursor();
    throw error;
  }
}
