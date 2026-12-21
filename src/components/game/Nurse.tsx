import { useEffect, useState } from "react";
import previewAtlas from "@/assets/gold-standard-base-updated.png.asset.json";
import previewHair from "@/assets/gold-standard-hair.png.asset.json";
import previewHairBlended from "@/assets/gold-standard-hair-blended.png.asset.json";
import previewHairTips from "@/assets/gold-standard-hair-tips-blended.png.asset.json";
import previewShoesBoots from "@/assets/gold-standard-shoes-boots.png.asset.json";
import previewShoesClogs from "@/assets/gold-standard-shoes-clogs.png.asset.json";
import previewShoesSocks from "@/assets/gold-standard-shoes-socks.png.asset.json";
import previewShoesTrainers from "@/assets/gold-standard-shoes-trainers.png.asset.json";
import previewSkin from "@/assets/gold-standard-skin.png.asset.json";
import spriteHairMask from "@/assets/nurse-sprite-hair-mask.png.asset.json";
import spriteAtlas from "@/assets/nurse-sprite-atlas.png.asset.json";
import spriteSkinMask from "@/assets/nurse-sprite-skin-mask.png.asset.json";
import nonbinaryAtlas from "@/assets/nonbinary-nurse-walk-actions.png.asset.json";
import { nonbinaryNurseFrames } from "@/game/nonbinaryNurse";
import { cosmeticColor, TIPS_PRESENTATION, type PlayerCharacter } from "@/game/character";

export type NurseDirection = "north" | "south" | "east" | "west";
export type NurseAction = "idle" | "walk" | "run" | "sit" | "interact" | "check";
export type NurseExpression = "neutral" | "happy" | "concerned" | "angry" | "tired" | "surprised";

type NurseProps = {
  character?: PlayerCharacter;
  moving?: boolean;
  action?: NurseAction;
  direction?: NurseDirection;
  expression?: NurseExpression;
  variant?: "ward" | "preview";
  /** equipped shop shoe (gear key); the gold standard wears its artwork */
  shoes?: string | undefined;
  className?: string;
  /** freeze the walk-cycle animation in place (catastrophe earthquake) */
  frozen?: boolean;
};

// Sprite sheet cut directly from the supplied "nurse choices" artwork.
// Columns: female, male, non-binary.
// Rows: idle, walk down, walk side A, walk side B, run, interact, check, back.
const COLS = 3;
const CELL_W = 104;
const CELL_H = 148;
const ROWS = 8;
const ROW = { idle: 0, walkS: 1, walkE1: 2, walkE2: 3, run: 4, interact: 5, check: 6, back: 7 } as const;
const PREVIEW_W = 170;
const PREVIEW_H = 453;
/** Shop shoe item → gold standard shoe artwork, painted inside the supplied shoe mask. */
const PREVIEW_SHOES: Record<string, string> = {
  clogs: previewShoesClogs.url,
  trainers: previewShoesTrainers.url,
  boots: previewShoesBoots.url,
  compression_socks: previewShoesSocks.url,
};

/**
 * Recolours one masked region of the gold standard. The layer image carries the
 * supplied mask in its alpha and the artwork's own light and shade in grey, so
 * the chosen colour keeps the original texture instead of going flat.
 */
function ShadedLayer({ src, color, col }: { src: string; color: string; col: number }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{
        width: `${COLS * 100}%`,
        height: "100%",
        left: `-${col * 100}%`,
        top: 0,
        backgroundColor: color,
        backgroundImage: `url(${src})`,
        backgroundSize: "100% 100%",
        backgroundBlendMode: "hard-light",
        maskImage: `url(${src})`,
        maskRepeat: "no-repeat",
        maskSize: "100% 100%",
        imageRendering: "pixelated",
      }}
    />
  );
}
const PRESENTATIONS = ["female", "male", "nonbinary"] as const;

function ColourLayer({
  src,
  color,
  cols,
  rows,
  col,
  row = 0,
}: {
  src: string;
  color: string;
  cols: number;
  rows: number;
  col: number;
  row?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{
        width: `${cols * 100}%`,
        height: `${rows * 100}%`,
        left: `-${col * 100}%`,
        top: `-${row * 100}%`,
        backgroundColor: color,
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskPosition: "center",
        WebkitMaskPosition: "center",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
        opacity: 0.72,
      }}
    />
  );
}

export function Nurse({
  character = { presentation: "female" } as PlayerCharacter,
  moving = false,
  action = moving ? "walk" : "idle",
  direction = "south",
  variant = "ward",
  className = "",
  frozen = false,
  shoes,
}: NurseProps) {
  const col = Math.max(0, PRESENTATIONS.indexOf(character.presentation));
  const skinColor = cosmeticColor("skin", character.cosmetics?.skin);
  const hairColor = cosmeticColor("hair", character.cosmetics?.hair);

  const shoeArt = shoes ? PREVIEW_SHOES[shoes] : undefined;

  if (variant === "preview") {
    return (
      <div
        className={`nurse-sprite ${className}`}
        style={{ height: "100%", aspectRatio: `${PREVIEW_W} / ${PREVIEW_H}`, margin: "0 auto" }}
        role="img"
        aria-label={`${character.presentation} nurse`}
      >
        <img
          src={previewAtlas.url}
          alt=""
          draggable={false}
          style={{
            position: "absolute",
            width: `${COLS * 100}%`,
            left: `-${col * 100}%`,
            top: 0,
            imageRendering: "pixelated",
          }}
        />
        <ShadedLayer src={previewSkin.url} color={skinColor} col={col} />
        <ShadedLayer
          src={character.presentation === TIPS_PRESENTATION ? previewHairBlended.url : previewHair.url}
          color={hairColor}
          col={col}
        />
        {character.presentation === TIPS_PRESENTATION && (
          <ShadedLayer
            src={previewHairTips.url}
            color={cosmeticColor("hairTips", character.cosmetics?.hairTips ?? "purple")}
            col={col}
          />
        )}
        {shoeArt && (
          <img
            src={shoeArt}
            alt=""
            draggable={false}
            data-nurse-shoes={shoes}
            style={{
              position: "absolute",
              width: `${COLS * 100}%`,
              left: `-${col * 100}%`,
              top: 0,
              imageRendering: "pixelated",
            }}
          />
        )}
      </div>
    );
  }

  if (character.presentation === "nonbinary") {
    return <NonbinaryWardNurse action={action} direction={direction} frozen={frozen} className={className} />;
  }

  return <LegacyWardNurse character={character} action={action} direction={direction} frozen={frozen} className={className} />;
}

function NonbinaryWardNurse({ action = "idle", direction = "south", frozen = false, className = "" }: NurseProps) {
  const { row, frames } = nonbinaryNurseFrames(action, direction);
  const index = useFrameToggle(frames.length > 1, frames, action === "run" ? 110 : 170, frozen);
  const frame = frames[index] ?? frames[0] ?? 0;
  return (
    <div className={`nurse-sprite ${className}`} role="img" aria-label={`nonbinary nurse ${action}`}
      data-nurse-atlas="nonbinary" data-nurse-row={row} data-nurse-frame={frame}
      style={{ height: "100%", aspectRatio: "160 / 220", margin: "0 auto", transform: "scale(0.77)", transformOrigin: "bottom center" }}>
      <img src={nonbinaryAtlas.url} alt="" draggable={false} style={{
        position: "absolute", width: "600%", height: "500%",
        left: `-${frame * 100}%`, top: `-${row * 100}%`, imageRendering: "pixelated",
      }} />
    </div>
  );
}

function LegacyWardNurse({ character = { presentation: "female" } as PlayerCharacter, action = "idle", direction = "south", frozen = false, className = "" }: NurseProps) {
  const col = Math.max(0, PRESENTATIONS.indexOf(character.presentation));
  const skinColor = cosmeticColor("skin", character.cosmetics?.skin);
  const hairColor = cosmeticColor("hair", character.cosmetics?.hair);
  // Pick the sheet row(s) for the current state.
  let frames: readonly number[] = [ROW.idle];
  if (action === "sit" || direction === "north") frames = [ROW.back];
  else if (action === "run") frames = [ROW.run];
  else if (action === "interact") frames = [ROW.interact];
  else if (action === "check") frames = [ROW.check];
  else if (direction === "south") frames = [ROW.idle, ROW.walkS];
  else frames = [ROW.walkE1, ROW.walkE2];

  const animate = !frozen && frames.length > 1 && (action === "walk" || action === "run");
  const idx = useFrameToggle(animate, frames, action === "run" ? 110 : 170);
  const frame = frames[idx % frames.length] as number;
  const flip = direction === "west" && action !== "sit";

  return (
    <div
      className={`nurse-sprite ${action === "run" ? "nurse-run" : ""} ${className}`}
      style={{
        height: "100%",
        aspectRatio: `${CELL_W} / ${CELL_H}`,
        margin: "0 auto",
        // Flip the single-cell clipping box, not the 3-column sheet, so the
        // selected presentation stays in view when facing west.
        transform: flip ? "scaleX(-1)" : undefined,
      }}
      role="img"
      aria-label={`${character.presentation} nurse ${action}`}
    >
      <img
        src={spriteAtlas.url}
        alt=""
        draggable={false}
        style={{
          position: "absolute",
          width: `${COLS * 100}%`,
          height: `${ROWS * 100}%`,
          left: `-${col * 100}%`,
          top: `-${frame * 100}%`,
          imageRendering: "pixelated",
        }}
      />
      <ColourLayer src={spriteSkinMask.url} color={skinColor} cols={COLS} rows={ROWS} col={col} row={frame} />
      <ColourLayer src={spriteHairMask.url} color={hairColor} cols={COLS} rows={ROWS} col={col} row={frame} />
    </div>
  );
}

function useFrameToggle(animate: boolean, frames: readonly number[], ms: number, frozen = false) {
  const [i, setI] = useState(0);
  const framesKey = frames.join(",");
  const len = frames.length;
  useEffect(() => {
    if (!animate || len < 2) {
      setI(0);
      return;
    }
    if (frozen) return;
    const t = window.setInterval(() => setI((v) => (v + 1) % len), ms);
    return () => window.clearInterval(t);
  }, [animate, framesKey, len, ms, frozen]);
  return i % len;
}
