import { describe, expect, it } from "vitest";
import { buildPage, isPage, pageArgs, paginationQuerySchema } from "../src/common/pagination";

const rows = [{ id: "a" }, { id: "b" }, { id: "c" }];

describe("pagination", () => {
  it("applies the default limit and validates the cursor as a uuid", () => {
    expect(paginationQuerySchema.parse({})).toEqual({ limit: 20 });
    const invalid = paginationQuerySchema.safeParse({ cursor: "not-a-uuid" });
    expect(invalid.success).toBe(false);
  });

  it("requests one extra row and skips the cursor row", () => {
    expect(pageArgs({ limit: 2 })).toEqual({ take: 3 });
    expect(pageArgs({ limit: 2, cursor: "8f14e45f-ceea-467a-9a3f-1c0f0f7b5d31" })).toEqual({
      take: 3,
      cursor: { id: "8f14e45f-ceea-467a-9a3f-1c0f0f7b5d31" },
      skip: 1,
    });
  });

  it("cuts the extra row and exposes the next cursor only when more rows exist", () => {
    expect(buildPage(rows, { limit: 2 }, 3)).toEqual({
      items: [{ id: "a" }, { id: "b" }],
      meta: { nextCursor: "b", total: 3 },
    });
    expect(buildPage(rows.slice(0, 2), { limit: 2 }, 2).meta).toEqual({ nextCursor: null, total: 2 });
  });

  it("recognises a page payload", () => {
    expect(isPage({ items: [], meta: { nextCursor: null, total: 0 } })).toBe(true);
    expect(isPage([])).toBe(false);
    expect(isPage({ items: [] })).toBe(false);
  });
});
