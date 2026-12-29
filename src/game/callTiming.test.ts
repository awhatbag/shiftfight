import { describe, expect, it } from "vitest";
import { NO_EFFECTS } from "./gear";
import { callTtlMs, CRITICAL_MIN_TTL_MS, EVENTS, levelConfig } from "./config";

const noUpgrades = { speed: 0, response: 0, equipment: 0 };
const critical = EVENTS.find((event) => event.key === "sats")!;
const routine = EVENTS.find((event) => event.severity === 1)!;

describe("patient call timing", () => {
  it("gives late-shift critical calls a six-second minimum", () => {
    expect(callTtlMs(critical, noUpgrades, NO_EFFECTS, levelConfig(10), 1)).toBe(CRITICAL_MIN_TTL_MS);
  });

  it("keeps response bonuses useful without removing the critical floor", () => {
    expect(callTtlMs(critical, { ...noUpgrades, response: 1 }, NO_EFFECTS, levelConfig(10), 1))
      .toBeCloseTo(CRITICAL_MIN_TTL_MS * 1.16);
  });

  it("leaves routine call timing under the existing shift pressure", () => {
    const cfg = levelConfig(10);
    expect(callTtlMs(routine, noUpgrades, NO_EFFECTS, cfg, 1))
      .toBeCloseTo(routine.ttl * 1.55 * cfg.timeMult * 0.82);
  });
});
