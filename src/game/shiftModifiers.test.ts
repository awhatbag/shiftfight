import { afterEach, describe, expect, it, vi } from "vitest";
import { rollQuirks } from "./config";

afterEach(() => vi.restoreAllMocks());

function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

describe("comedic shift modifiers", () => {
  it.each([3, 4, 5])("totals exactly zero for a %i-star shift", (stars) => {
    vi.spyOn(Math, "random").mockImplementation(seededRandom(stars));
    for (let i = 0; i < 100; i++) {
      const quirks = rollQuirks(stars);
      expect(quirks).toHaveLength(3);
      expect(new Set(quirks.map((q) => q.label)).size).toBe(3);
      expect(quirks.reduce((sum, q) => sum + q.pts, 0)).toBe(0);
    }
  });

  it.each([1, 2])("awards positive totals and Wages for a poor %i-star shift", (stars) => {
    vi.spyOn(Math, "random").mockImplementation(seededRandom(stars));
    for (let i = 0; i < 100; i++) {
      const quirks = rollQuirks(stars);
      expect(quirks).toHaveLength(3);
      expect(new Set(quirks.map((q) => q.label)).size).toBe(3);
      const total = quirks.reduce((sum, q) => sum + q.pts, 0);
      expect(total).toBeGreaterThan(0);
      expect(Math.round(total * 0.3)).toBeGreaterThan(0);
    }
  });

  it("treats a ward collapse as a poor shift", () => {
    vi.spyOn(Math, "random").mockImplementation(seededRandom(42));
    expect(rollQuirks(5, true).reduce((sum, q) => sum + q.pts, 0)).toBeGreaterThan(0);
  });

  it("keeps positive and negative jokes eligible and includes new neutral jokes", () => {
    vi.spyOn(Math, "random").mockImplementation(seededRandom(73));
    const seen = new Set<number>();
    const neutralLabels = new Set<string>();
    for (let i = 0; i < 200; i++) {
      for (const q of [...rollQuirks(4), ...rollQuirks(1)]) {
        seen.add(Math.sign(q.pts));
        if (q.pts === 0) neutralLabels.add(q.label);
      }
    }
    expect([...seen].sort()).toEqual([-1, 0, 1]);
    expect(neutralLabels.size).toBe(6);
  });
});