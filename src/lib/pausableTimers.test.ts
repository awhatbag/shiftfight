import { describe, expect, it } from "vitest";
import { PausableTimers } from "./pausableTimers";

describe("pausable ward timers", () => {
  it("fires nothing while paused, however long the pause lasts", () => {
    const timers = new PausableTimers();
    let fired = 0;
    timers.add(() => fired++, 1000);
    timers.step(900);
    /* paused: the screen stops stepping, so real time passing changes nothing */
    expect(fired).toBe(0);
    timers.step(99);
    expect(fired).toBe(0);
    timers.step(1);
    expect(fired).toBe(1);
    timers.step(5000);
    expect(fired).toBe(1);
  });

  it("never fires a cancelled timer", () => {
    const timers = new PausableTimers();
    let fired = 0;
    const id = timers.add(() => fired++, 100);
    timers.cancel(id);
    timers.step(500);
    expect(fired).toBe(0);
  });
});
