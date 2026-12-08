import { ABILITY_TOKENS, tokenDropHeight } from "@/game/abilityTokens";
import type { SpecialId } from "@/game/nurseAbilities";
import { NURSE_COLLECTIBLES } from "@/game/nurseCollectibles";
import { cn } from "@/lib/utils";
import { NurseCollectibleImage } from "./NurseCollectibleImage";

export type FloorAbilityToken = { uid: number; id: SpecialId; x: number; y: number; born: number; dev: boolean };

/** Presentation only: the drop height follows the shift clock, so it freezes with gameplay. */
export function AbilityTokenLayer({ tokens, now, onTap, paused }: { tokens: FloorAbilityToken[]; now: number; onTap: (uid: number) => void; paused: boolean }) {
  return <>{tokens.map((token) => {
    const height = tokenDropHeight(now - token.born);
    const name = NURSE_COLLECTIBLES.find((item) => item.id === token.id)?.name ?? "ability";
    return <button key={token.uid} type="button" disabled={paused} onClick={() => onTap(token.uid)} aria-label={`Collect ${name} token`} data-ability-token={token.id} className="pointer-events-auto absolute aspect-square w-[11%] -translate-x-1/2 -translate-y-[85%]" style={{ left: `${token.x * 100}%`, top: `${token.y * 100}%`, zIndex: 87 }}>
      <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/2 h-[22%] w-[80%] -translate-x-1/2 translate-y-1/2 rounded-[50%] bg-black/45 blur-[2px]" style={{ opacity: 1 - 0.75 * height, transform: `scale(${1 - 0.5 * height})` }}/>
      <span data-ability-token-coin={token.uid} className="ability-token-coin pointer-events-none absolute inset-0" style={{ transform: `translateY(${-height * 115}vh)` }}>
        <span className={cn("ability-token-spin", paused && "ability-token-paused")} style={{ animationDuration: `${ABILITY_TOKENS.spinMs}ms` }}>
          <span className="ability-token-face"><NurseCollectibleImage id={token.id} className="h-full w-full"/></span>
          <span className="ability-token-face ability-token-back"><NurseCollectibleImage id={token.id} className="h-full w-full"/></span>
        </span>
      </span>
    </button>;
  })}</>;
}
