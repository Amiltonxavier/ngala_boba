import { describe, expect, it } from "vitest";
import type { Paginated } from "@ngala/contracts";
import { PAGE_SIZE, mergePages, nextCursorOf } from "./pagination";

const page = <T,>(items: T[], nextCursor: string | null, total: number): Paginated<T> => ({
  items,
  meta: { nextCursor, total },
});

describe("pagination", () => {
  it("uses the API default page size", () => {
    expect(PAGE_SIZE).toBe(20);
  });

  it("returns the next cursor of a page", () => {
    expect(nextCursorOf(page([{ id: "a" }], "cursor-2", 3))).toBe("cursor-2");
  });

  it("returns null when a page is the last one", () => {
    expect(nextCursorOf(page([{ id: "a" }], null, 1))).toBeNull();
  });

  it("merges page items in the order the API returned them", () => {
    const merged = mergePages([
      page([{ id: "a" }, { id: "b" }], "cursor-b", 4),
      page([{ id: "c" }, { id: "d" }], null, 4),
    ]);
    expect(merged.items.map((item) => item.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("reports the total of the most recent page", () => {
    const merged = mergePages([
      page([{ id: "a" }], "cursor-a", 2),
      page([{ id: "b" }], null, 2),
    ]);
    expect(merged.total).toBe(2);
  });

  it("returns an empty result for no pages", () => {
    expect(mergePages([])).toEqual({ items: [], total: 0 });
  });
});
