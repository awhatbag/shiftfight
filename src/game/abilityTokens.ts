import type { SpecialId } from './nurseAbilities';
import { NURSE_COLLECTIBLES } from './nurseCollectibles';

/** Floor tokens that let the nurse pick up abilities she missed before a boss. */
export const ABILITY_TOKENS = {
  /** first shift on which missing abilities drop */
  fromLevel: 10,
  /** one token per slot, in order, measured on the shift clock */
  dropAtMs: [20_000, 45_000, 70_000],
  fallMs: 700,
  /** successive bounces after landing; height is a fraction of the fall */
  bounces: [{ ms: 380, height: 0.12 }, { ms: 240, height: 0.04 }],
  spinMs: 3600,
  flyMs: 750,
  unlockMs: 2200,
} as const;

/** The token to drop now, or null. Only abilities the nurse lacks ever drop, one per slot. */
export function nextTokenDrop(level: number, owned: readonly SpecialId[], dropped: readonly SpecialId[], elapsedMs: number): SpecialId | null {
  if (level < ABILITY_TOKENS.fromLevel) return null;
  const at = ABILITY_TOKENS.dropAtMs[dropped.length];
  if (at === undefined || elapsedMs < at) return null;
  return NURSE_COLLECTIBLES.find(item => !owned.includes(item.id) && !dropped.includes(item.id))?.id ?? null;
}

/** Height above the floor (1 = top of the fall, 0 = resting) for a token of this age. */
export function tokenDropHeight(ageMs: number): number {
  if (ageMs <= 0) return 1;
  if (ageMs < ABILITY_TOKENS.fallMs) return 1 - (ageMs / ABILITY_TOKENS.fallMs) ** 2;
  let t = ageMs - ABILITY_TOKENS.fallMs;
  for (const bounce of ABILITY_TOKENS.bounces) {
    if (t < bounce.ms) { const p = t / bounce.ms; return bounce.height * 4 * p * (1 - p); }
    t -= bounce.ms;
  }
  return 0;
}
