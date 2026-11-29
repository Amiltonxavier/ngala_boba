import type { Paginated } from "@ngala/contracts";

/** Mirrors the API default (`paginationQuerySchema`). */
export const PAGE_SIZE = 20;

export function nextCursorOf<T>(page: Paginated<T>): string | null {
  return page.meta.nextCursor;
}

/**
 * Flattens the pages accumulated by an infinite query. Keyset pagination
 * returns each row once, so no client-side de-duplication hides a server bug.
 */
export function mergePages<T>(pages: readonly Paginated<T>[]): { items: T[]; total: number } {
  const items = pages.flatMap((page) => page.items);
  const total = pages.length ? pages[pages.length - 1].meta.total : 0;
  return { items, total };
}
