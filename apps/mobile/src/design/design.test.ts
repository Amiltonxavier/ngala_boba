import { describe, expect, it } from "vitest";
import { designScreens } from "./registry";

const codes = ["C", "P", "E", "A"].flatMap((prefix) =>
  Array.from({ length: 60 }, (_, i) => `${prefix}${String(i + 1).padStart(2, "0")}`),
);

describe("FigCraft design specs", () => {
  it("contains all 112 mobile screens", () => {
    expect(Object.keys(designScreens)).toHaveLength(112);
  });

  it("renders each screen at the 390px grid and keeps every layer inside it", () => {
    for (const spec of Object.values(designScreens)) {
      expect(spec.w).toBe(390);
      expect(spec.nodes.length).toBeGreaterThan(0);
      for (const node of spec.nodes) {
        expect(node.x).toBeGreaterThanOrEqual(0);
        expect(node.y).toBeGreaterThanOrEqual(0);
        expect(node.x + node.w).toBeLessThanOrEqual(spec.w + 1);
        expect(node.y + node.h).toBeLessThanOrEqual(spec.h + 1);
      }
    }
  });

  it("keeps every interaction on a screen that exists", () => {
    for (const spec of Object.values(designScreens)) {
      for (const node of spec.nodes) {
        if (node.to) {
          expect(designScreens[(node.to.split("/").pop() ?? "").toUpperCase()]).toBeTruthy();
        }
      }
    }
  });

  it("labels every spec with its design code", () => {
    for (const [key, spec] of Object.entries(designScreens)) {
      expect(codes).toContain(key);
      expect(spec.code).toBe(key);
      expect(spec.name.startsWith(key)).toBe(true);
    }
  });
});
