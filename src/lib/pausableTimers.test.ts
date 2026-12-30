import { describe, expect, it } from "vitest";
import { PausableTimers } from "./pausableTimers";

describe("pausable ward timers", () => {
  it("keeps the avalanche patient-call bell pending until its 3.2-second wave resumes", () => {
    const timers = new PausableTimers();
    let patientBells = 0;
    timers.add(() => patientBells++, 3200);
    timers.step(1200);
    // A player pause supplies no elapsed ward time, even after a long real-time pause.
    timers.step(0);
    expect(patientBells).toBe(0);
    timers.step(1999);
    expect(patientBells).toBe(0);
    timers.step(1);
    expect(patientBells).toBe(1);
    timers.step(3200);
    expect(patientBells).toBe(1);
  });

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
