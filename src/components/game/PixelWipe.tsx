import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

/** Arcade pixel wipe timing and grid; blocks close in diagonally, the screen swaps underneath, then they clear. */
export const PIXEL_WIPE = { cols: 8, rows: 14, coverMs: 300, holdMs: 70, revealMs: 300, blockMs: 90 } as const;

export type PixelWipeStage = "idle" | "cover" | "reveal";

/**
 * Presentation only: `run(job)` covers the screen, runs the job (the unchanged
 * screen change) while it is hidden, then reveals. Jobs queue rather than
 * replace each other, and are flushed on unmount so none is ever dropped.
 */
export function usePixelWipe() {
  const [stage, setStage] = useState<PixelWipeStage>("idle");
  const stageRef = useRef<PixelWipeStage>("idle");
  const queue = useRef<Array<() => void>>([]);
  const timer = useRef<number | null>(null);

  const flush = useCallback(() => {
    const jobs = queue.current;
    queue.current = [];
    for (const job of jobs) job();
  }, []);

  const run = useCallback(
    (job: () => void) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        job();
        return;
      }
      queue.current.push(job);
      if (stageRef.current === "cover") return;
      if (timer.current !== null) window.clearTimeout(timer.current);
      stageRef.current = "cover";
      setStage("cover");
      timer.current = window.setTimeout(() => {
        flush();
        stageRef.current = "reveal";
        setStage("reveal");
        timer.current = window.setTimeout(() => {
          timer.current = null;
          stageRef.current = "idle";
          setStage("idle");
        }, PIXEL_WIPE.holdMs + PIXEL_WIPE.revealMs);
      }, PIXEL_WIPE.coverMs);
    },
    [flush],
  );

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      flush();
    },
    [flush],
  );

  return { stage, run };
}

const BLOCKS = Array.from({ length: PIXEL_WIPE.cols * PIXEL_WIPE.rows }, (_, i) => {
  const col = i % PIXEL_WIPE.cols;
  const row = Math.floor(i / PIXEL_WIPE.cols);
  return (col + row) / (PIXEL_WIPE.cols + PIXEL_WIPE.rows - 2);
});

/** Blocks taps while it runs so a screen cannot be double-triggered mid-wipe. */
export function PixelWipe({ stage }: { stage: PixelWipeStage }) {
  if (stage === "idle") return null;
  const sweep = (stage === "cover" ? PIXEL_WIPE.coverMs : PIXEL_WIPE.revealMs) - PIXEL_WIPE.blockMs;
  const hold = stage === "reveal" ? PIXEL_WIPE.holdMs : 0;
  return (
    <div
      aria-hidden="true"
      data-pixel-wipe={stage}
      className="pixel-wipe"
      style={{
        gridTemplateColumns: `repeat(${PIXEL_WIPE.cols}, 1fr)`,
        gridTemplateRows: `repeat(${PIXEL_WIPE.rows}, 1fr)`,
        "--pixel-wipe-block-ms": `${PIXEL_WIPE.blockMs}ms`,
      } as CSSProperties}
    >
      {BLOCKS.map((order, i) => (
        <span key={i} className="pixel-wipe-block" style={{ animationDelay: `${Math.round(hold + order * sweep)}ms` }} />
      ))}
    </div>
  );
}
