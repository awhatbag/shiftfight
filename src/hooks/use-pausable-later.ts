import { useEffect, useMemo, useRef } from "react";
import { PausableTimers } from "@/lib/pausableTimers";

/**
 * Like useLater, but the countdowns stop while `paused` is true and are
 * dropped when the screen closes, so nothing fires behind a pause.
 */
export function usePausableLater(paused: boolean) {
  const timers = useRef<PausableTimers | null>(null);
  timers.current ??= new PausableTimers();
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => {
    const store = timers.current;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      if (!pausedRef.current) store?.step(dt);
    }, 40);
    return () => {
      window.clearInterval(id);
      store?.clear();
    };
  }, []);
  return useMemo(
    () => ({
      later: (fn: () => void, ms: number) => timers.current?.add(fn, ms) ?? 0,
      cancel: (id: number) => timers.current?.cancel(id),
    }),
    [],
  );
}
