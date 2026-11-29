import { describe, expect, it } from "vitest";
import { createImagePreloader } from "./assetPreloader";

describe("artwork loading", () => {
  it("waits for decoding, deduplicates artwork and reports real progress", async () => {
    let finish: (() => void) | undefined;
    const calls: string[] = [];
    const preload = createImagePreloader(async (url) => {
      calls.push(url);
      await new Promise<void>((resolve) => { finish = resolve; });
    });
    const progress: number[] = [];
    let ready = false;
    const pending = preload(["ward", "ward"], (loaded) => progress.push(loaded)).then(() => { ready = true; });
    await Promise.resolve();
    expect(ready).toBe(false);
    expect(calls).toEqual(["ward"]);
    finish?.();
    await pending;
    expect(progress).toEqual([0, 1]);
    await preload(["ward"], () => {});
    expect(calls).toHaveLength(1);
  });
  it("limits concurrent downloads", async () => {
    let active = 0;
    let peak = 0;
    const preload = createImagePreloader(async () => {
      active++; peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 1));
      active--;
    }, 4);
    expect(await preload(Array.from({ length: 12 }, (_, i) => String(i)), () => {})).toEqual([]);
    expect(peak).toBe(4);
  });
  it("retries failures without re-downloading successful images", async () => {
    const calls: string[] = [];
    const preload = createImagePreloader(async (url) => {
      calls.push(url);
      if (url === "boss" && calls.filter((x) => x === "boss").length === 1) throw new Error("offline");
    });
    expect(await preload(["ward", "boss"], () => {})).toEqual(["boss"]);
    expect(await preload(["ward", "boss"], () => {})).toEqual([]);
    expect(calls).toEqual(["ward", "boss", "boss"]);
  });
});