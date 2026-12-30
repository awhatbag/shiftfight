/**
 * One-shot timers that only count down while they are stepped, so a paused
 * screen can simply stop stepping and nothing fires behind the pause.
 */
export class PausableTimers {
  private nextId = 1;
  private readonly pending = new Map<number, { fn: () => void; left: number }>();

  add(fn: () => void, ms: number): number {
    const id = this.nextId++;
    this.pending.set(id, { fn, left: ms });
    return id;
  }

  cancel(id: number) {
    this.pending.delete(id);
  }

  clear() {
    this.pending.clear();
  }

  /** advance every timer by dt ms and fire the ones that ran out */
  step(dt: number) {
    const due: Array<() => void> = [];
    for (const [id, timer] of this.pending) {
      timer.left -= dt;
      if (timer.left <= 0) {
        this.pending.delete(id);
        due.push(timer.fn);
      }
    }
    due.forEach((fn) => fn());
  }
}
