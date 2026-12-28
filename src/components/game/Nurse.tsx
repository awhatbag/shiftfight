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
import nonbinaryAtlas from "@/assets/nonbinary-nurse-walk-actions.png.asset.json";
import maleAtlas from "@/assets/male-nurse-atlas.png.asset.json";
import femaleAtlas from "@/assets/female-nurse-atlas.png.asset.json";
import maleSeated from "@/assets/male-nurse-seated-desk-filled.png.asset.json";
import femaleSeated from "@/assets/female-nurse-seated-clean-desk-filled.png.asset.json";
import nonbinarySeated from "@/assets/nonbinary-nurse-seated-clean-desk-filled.png.asset.json";
import { playerNurseFrames } from "@/game/nurseArtwork";
import { nonbinaryNurseFrames } from "@/game/nonbinaryNurse";
import { cosmeticColor, TIPS_PRESENTATION, type PlayerCharacter } from "@/game/character";

export type NurseDirection = "north" | "south" | "east" | "west";
/** DON-sized gameplay canvas; atlas padding is compensated below. */
export const NURSE_GAMEPLAY_HEIGHT = 92;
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

const COLS = 3;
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

  if (action === "sit") {
    const seated = character.presentation === "male" ? maleSeated : character.presentation === "female" ? femaleSeated : nonbinarySeated;
    const originalHeight = character.presentation === "male" ? 204 : character.presentation === "female" ? 198 : 201;
    // The original canvas still owns sizing; added pixels overflow only below the counter.
    return <span className={`relative block h-full ${className}`} style={{ aspectRatio: `180 / ${originalHeight}`, margin: "0 auto" }}><img src={seated.url} alt={`${character.presentation} nurse sitting`} data-nurse-seated={character.presentation} draggable={false} className="absolute left-0 top-0 w-full max-w-none" style={{ imageRendering: "pixelated" }} /></span>;
  }
  if (character.presentation === "nonbinary") {
    return <NonbinaryWardNurse action={action} direction={direction} frozen={frozen} className={className} />;
  }

  return <SuppliedWardNurse character={character} action={action} direction={direction} frozen={frozen} className={className} />;
}

function NonbinaryWardNurse({ action = "idle", direction = "south", frozen = false, className = "" }: NurseProps) {
  const { row, frames } = nonbinaryNurseFrames(action, direction);
  const index = useFrameToggle(frames.length > 1, frames, action === "run" ? 110 : 170, frozen);
  const frame = frames[index] ?? frames[0] ?? 0;
  return (
    <div className={`nurse-sprite ${className}`} role="img" aria-label={`nonbinary nurse ${action}`}
      data-nurse-atlas="nonbinary" data-nurse-row={row} data-nurse-frame={frame}
      style={{ height: "100%", aspectRatio: "160 / 220", margin: "0 auto", transform: "scale(0.9)", transformOrigin: "bottom center" }}>
      <img src={nonbinaryAtlas.url} alt="" draggable={false} style={{
        position: "absolute", width: "600%", height: "500%",
        left: `-${frame * 100}%`, top: `-${row * 100}%`, imageRendering: "pixelated",
      }} />
    </div>
  );
}

function SuppliedWardNurse({ character = { presentation: "female" } as PlayerCharacter, action = "idle", direction = "south", frozen = false, className = "" }: NurseProps) {
  const { row, frames } = playerNurseFrames(character.presentation, action, direction);
  const index = useFrameToggle(frames.length > 1, frames, action === "run" ? 110 : 170, frozen);
  const frame = frames[index] ?? frames[0] ?? 0;
  const atlas = character.presentation === "male" ? maleAtlas : femaleAtlas;
  return <div className={`nurse-sprite ${className}`} role="img" aria-label={`${character.presentation} nurse ${action}`}
    data-nurse-atlas={character.presentation} data-nurse-row={row} data-nurse-frame={frame}
    style={{ height: "100%", aspectRatio: "160 / 220", margin: "0 auto", transform: "scale(0.95)", transformOrigin: "bottom center" }}>
    <img src={atlas.url} alt="" draggable={false} style={{ position: "absolute", width: "800%", height: "500%", left: `-${frame * 100}%`, top: `-${row * 100}%`, imageRendering: "pixelated" }} />
  </div>;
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
