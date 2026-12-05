import { z } from "zod";
import { Prisma } from "../generated/prisma/client";
import { Errors } from "./errors";

/** Shared `limit`/`cursor` query contract. The cursor is the id of the last item of the previous page. */
export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.uuid().optional(),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Opaque `createdAt`+`id` cursor for lists ordered by both columns. */
export type DateIdCursor = { createdAt: Date; id: string };

export type DateIdPaginationQuery = Omit<PaginationQuery, "cursor"> & { cursor?: string };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Encodes the row boundary so the next page never depends on a non-unique date. */
export function encodeDateIdCursor(createdAt: Date, id: string): string {
  return Buffer.from(`${createdAt.toISOString()}|${id}`).toString("base64url");
}

/** Accepts only the opaque cursor this API emitted; legacy UUIDs are handled by the caller. */
export function decodeDateIdCursor(value: string): DateIdCursor | null {
  try {
    const decoded = Buffer.from(value, "base64url").toString("utf8");
    const separator = decoded.indexOf("|");
    if (separator <= 0) return null;
    const createdAt = new Date(decoded.slice(0, separator));
    const id = decoded.slice(separator + 1);
    if (!id || id.length > 200 || Number.isNaN(createdAt.getTime())) return null;
    return { createdAt, id };
  } catch {
    return null;
  }
}

/** Keyset filter for `ORDER BY createdAt DESC, id DESC`. */
export function dateIdCursorWhere(cursor: DateIdCursor) {
  return {
    OR: [
      { createdAt: { lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { lt: cursor.id } },
    ],
  };
}

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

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
    // Only cursor/record errors mean the cursor is invalid; a database failure
    // must reach the generic 500 handler instead of being masked as a cursor.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2023" || error.code === "P2025")
    ) {
      throw Errors.invalidCursor();
    }
    throw error;
  }
}
