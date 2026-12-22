import { useCallback, useState, type CSSProperties } from "react";

/** Part of the gold standard nurse a choice changes, as a box in % of the sprite cell. */
export type SparkleZone = "hair" | "tips" | "face" | "body" | "feet" | "all";
const ZONES: Record<SparkleZone, { x: [number, number]; y: [number, number] }> = {
  hair: { x: [18, 82], y: [2, 14] },
  tips: { x: [14, 86], y: [12, 24] },
  face: { x: [24, 76], y: [9, 21] },
  body: { x: [12, 88], y: [26, 62] },
  feet: { x: [14, 86], y: [89, 99] },
  all: { x: [8, 92], y: [4, 96] },
};
const STARS = 7;
type Star = { x: number; y: number; size: number; delay: number };
export type SparkleBurst = { key: number; zone: SparkleZone; stars: Star[] };

/** Presentation only: call `sparkle(zone)` from the tap that changes the nurse. */
export function useNurseSparkles() {
  const [burst, setBurst] = useState<SparkleBurst | null>(null);
  const sparkle = useCallback((zone: SparkleZone) => {
    const box = ZONES[zone];
    const count = zone === "all" ? STARS + 4 : STARS;
    const stars = Array.from({ length: count }, (_, i) => ({
      x: box.x[0] + Math.random() * (box.x[1] - box.x[0]),
      y: box.y[0] + Math.random() * (box.y[1] - box.y[0]),
      size: 12 + Math.round(Math.random() * 3) * 4,
      delay: i * 45,
    }));
    setBurst(prev => ({ key: (prev?.key ?? 0) + 1, zone, stars }));
  }, []);
  return [burst, sparkle] as const;
}

/** Gold arcade glints over the preview nurse; sits inside a `relative` box as tall as the sprite. */
export function NurseSparkles({ burst }: { burst: SparkleBurst | null }) {
  if (!burst) return null;
  return (
    <span key={burst.key} aria-hidden="true" data-nurse-sparkles={burst.zone} className="nurse-sparkles">
      {burst.stars.map((s, i) => (
        <span key={i} className="nurse-sparkle" style={{ left: `${s.x}%`, top: `${s.y}%`, "--sparkle-size": `${s.size}px`, animationDelay: `${s.delay}ms` } as CSSProperties} />
      ))}
    </span>
  );
}
