import { useEffect, useRef, useState } from "react";
import barrySheet from "@/assets/barry-ward-sprites.png.asset.json";
import barrySitting from "@/assets/barry-sitting-desk-filled.png.asset.json";
import priyaSheet from "@/assets/priya-nurse-atlas.png.asset.json";
import priyaSitting from "@/assets/priya-nurse-seated.png.asset.json";
import dotSheet from "@/assets/dot-nurse-atlas-restored.png.asset.json";
import dotSitting from "@/assets/dot-nurse-seated-restored-desk-filled.png.asset.json";
import { PRIYA_WALK, DOT_WALK, dotReactionFrame } from "@/game/nurseArtwork";
import type { Point } from "@/game/wardNav";
import { STAFF_ATTEND_FRAME_MS, STAFF_STRIDE_LEN, staffAnimationFrame, strideFrame } from "@/game/staffAnimation";

/**
 * Supplied staff sheets use registered cell counts, direction rows and action rows.
 * Register new staff artwork here; the shared staff runtime drives position.
 */
type StaffArt = { sheet: string; cellW: number; cellH: number; sitting: string; attendSeq: number[]; idle: [number, number]; walkSeq?: number[][]; cols?: number; rows?: number; attendRow?: number; walkRows?: number[] };
const STAFF_ART: Record<string, StaffArt> = {
  // Barry walk frames per row (down, left, right, up): only cells not marked with a red X on his v2 sheet.
  hca: { sheet: barrySheet.url, cellW: 117, cellH: 191, sitting: barrySitting.url, attendSeq: [0, 1, 0, 1, 2, 3, 2, 3, 6, 6, 7, 7, 8, 8], idle: [4, 9], walkSeq: [[0, 1, 2, 4, 9], [0, 1, 3, 5, 6, 7], [0, 3, 4, 7], [0, 3, 4, 7, 8]] },
  student: { sheet: priyaSheet.url, cellW: 160, cellH: 220, sitting: priyaSitting.url, cols: 8, rows: 5, attendSeq: [0, 1, 2, 3, 4], idle: [4, 5], walkSeq: PRIYA_WALK },
  charge: { sheet: dotSheet.url, cellW: 200, cellH: 260, sitting: dotSitting.url, cols: 8, rows: 5, attendRow: 3, attendSeq: [0, 1, 2], idle: [3, 0], walkSeq: DOT_WALK, walkRows: [0, 1, 1, 0] },
};

export const hasStaffArt = (key: string | undefined): key is string => !!key && key in STAFF_ART;

function Frame({ art, row, col }: { art: StaffArt; row: number; col: number }) {
  return (
    <span
      aria-hidden="true"
      className="block h-full"
      style={{
        aspectRatio: `${art.cellW} / ${art.cellH}`,
        backgroundImage: `url(${art.sheet})`,
        backgroundSize: `${(art.cols ?? 10) * 100}% ${(art.rows ?? 5) * 100}%`,
        backgroundPosition: `${(col / ((art.cols ?? 10) - 1)) * 100}% ${(row / ((art.rows ?? 5) - 1)) * 100}%`,
        imageRendering: "pixelated",
      }}
    />
  );
}

export function StaffSitting({ staffKey }: { staffKey: string }) {
  const art = STAFF_ART[staffKey];
  if (!art) return null;
  // Priya's supplied pose includes legs; show the same head/torso scale behind the desk.
  if (staffKey === "student") return <span className="block h-full"><img src={art.sitting} alt="" aria-hidden="true" draggable={false} style={{ height: "160%", width: "auto", imageRendering: "pixelated" }} /></span>;
  // Barry's narrower seated art is shown 10% smaller, bottom-anchored in the same slot.
  const scale = staffKey === "hca" ? 0.9 : 1;
  // Keep the pre-extension dimensions and anchor, allowing only lower pixels to overflow.
  return <span className="relative block h-full" style={{ aspectRatio: staffKey === "hca" ? "870 / 816" : "210 / 166", transform: `scale(${scale})`, transformOrigin: "50% 100%" }}><img src={art.sitting} alt="" aria-hidden="true" className="absolute left-0 top-0 w-full max-w-none" style={{ imageRendering: "pixelated" }} draggable={false} /></span>;
}

/** Staff walking the ward or attending at a bedside. Position comes from the shared staff runtime. */
export function StaffWalker({ staffKey, pos, walking, attending, reactionElapsed, completed = 0, frozen = false }: { staffKey: string; pos: Point; walking: boolean; attending: boolean; reactionElapsed?: number | undefined; completed?: number | undefined; frozen?: boolean }) {
  const art = STAFF_ART[staffKey];
  const prev = useRef(pos);
  const [dir, setDir] = useState(0);
  const [frame, setFrame] = useState(0);
  const [travelled, setTravelled] = useState(0);

  useEffect(() => {
    const dx = pos.x - prev.current.x;
    const dy = pos.y - prev.current.y;
    prev.current = pos;
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-5) return; // Keep direction during unchanged-position ticks.
    if (dist < 0.2) setTravelled((t) => t + dist); // ignore teleports
    setDir(Math.abs(dx * 0.8) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3);
  }, [pos]);

  // Walking steps follow distance; the timer only drives bedside actions.
  useEffect(() => {
    if (frozen || walking) return;
    const id = window.setInterval(() => setFrame((f) => f + 1), STAFF_ATTEND_FRAME_MS);
    return () => window.clearInterval(id);
  }, [walking, attending, frozen]);

  if (!art) return null;
  const pose = staffAnimationFrame({ walking, attending, direction: dir, frame: walking ? strideFrame(travelled, STAFF_STRIDE_LEN) : frame, attendSeq: art.attendSeq, idle: art.idle, walkSeq: art.walkSeq });
  const reaction = staffKey === "charge" && reactionElapsed !== undefined ? dotReactionFrame(completed, reactionElapsed) : undefined;
  const row = reaction?.row ?? (walking ? (art.walkRows?.[dir] ?? pose.row) : attending ? (art.attendRow ?? pose.row) : pose.row);
  const col = reaction?.col ?? pose.col;
  return (
    <div className="relative h-[84px]" data-staff-art={staffKey} data-staff-row={row} data-staff-frame={col} data-staff-reaction={!!reaction}>
      {attending && (
        <span className="font-display pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap border-2 border-foreground bg-card px-1.5 py-0.5 text-[9px] font-black uppercase text-foreground shadow-[2px_2px_0_0_hsl(var(--foreground)/0.6)] animate-pop" style={{ imageRendering: "pixelated" }}>
          On it!
          <span className="absolute left-1/2 top-full h-1.5 w-1.5 -translate-x-1/2 -translate-y-[3px] rotate-45 border-b-2 border-r-2 border-foreground bg-card" />
        </span>
      )}
      <Frame art={art} row={row} col={col} />
    </div>
  );
}
