import { describe, expect, it } from "vitest";
import { nonbinaryNurseFrames } from "./nonbinaryNurse";

describe("supplied non-binary nurse animation", () => {
  it("uses the supplied down and up rows", () => {
    expect(nonbinaryNurseFrames("walk", "south")).toEqual({ row: 0, frames: [0, 1] });
    expect(nonbinaryNurseFrames("walk", "north")).toEqual({ row: 3, frames: [0, 1] });
  });
  it.each(["walk", "run"])("cycles sideways %s as 1,2,3,2,1 without mirroring rows", action => {
    for (const [direction, row] of [["east", 1], ["west", 2]] as const) {
      const result = nonbinaryNurseFrames(action, direction);
      expect(result.row).toBe(row);
      expect(Array.from({ length: 9 }, (_, i) => result.frames[i % result.frames.length]! + 1))
        .toEqual([1, 2, 3, 2, 1, 2, 3, 2, 1]);
    }
  });
  it("uses supplied standing and care poses without cycling actions", () => {
    expect(nonbinaryNurseFrames("idle", "south")).toEqual({ row: 4, frames: [4] });
    expect(nonbinaryNurseFrames("check", "south")).toEqual({ row: 4, frames: [0] });
    expect(nonbinaryNurseFrames("interact", "south")).toEqual({ row: 4, frames: [1] });
  });
});