import barrySheet from "@/assets/barry-ward-sprites.png.asset.json";
import dotSheet from "@/assets/dot-nurse-atlas-restored.png.asset.json";
import priyaSheet from "@/assets/priya-nurse-atlas.png.asset.json";

/**
 * Shop portraits cropped (via CSS) from each staff member's supplied sprite sheet.
 * Add an entry here when new staff artwork arrives; staff without one fall back to their emoji.
 * crop = square head region [x, y, size] in sheet pixels.
 */
const PORTRAITS: Record<string, { url: string; sheetW: number; sheetH: number; crop: [number, number, number] }> = {
  hca: { url: barrySheet.url, sheetW: 1170, sheetH: 955, crop: [9 * 117 + 15, 4 * 191 + 5, 85] },
  student: { url: priyaSheet.url, sheetW: 1280, sheetH: 1100, crop: [45, 22, 75] },
  charge: { url: dotSheet.url, sheetW: 1600, sheetH: 1300, crop: [24, 58, 150] },
};

export function StaffPortrait({ staffKey, fallback, size = 44 }: { staffKey: string; fallback: string; size?: number }) {
  const p = PORTRAITS[staffKey];
  if (!p) return <>{fallback}</>;
  const s = size / p.crop[2];
  return (
    <span
      aria-hidden="true"
      className="block"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${p.url})`,
        backgroundSize: `${p.sheetW * s}px ${p.sheetH * s}px`,
        backgroundPosition: `${-p.crop[0] * s}px ${-p.crop[1] * s}px`,
        imageRendering: "pixelated",
      }}
    />
  );
}
