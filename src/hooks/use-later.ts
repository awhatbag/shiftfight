import { useCallback, useEffect, useRef } from "react";

/**
 * A one-shot timer that is cancelled when its component leaves the screen,
 * so a delayed result can never fire into a screen that has already closed.
 */
export function useLater(): (fn: () => void, ms: number) => number {
  const timers = useRef<Set<number>>(new Set());
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((id) => window.clearTimeout(id));
      pending.clear();
    };
  }, []);
  return useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return id;
  }, []);
}
