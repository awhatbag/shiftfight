import { BOSS_BATTLE_CONFIG as CFG, NEIL_ARENA_LAYOUT as L } from "@/config/bossBattleConfig";
import { emptyAbilities, type AbilityRuntime, type SpecialId } from "./nurseAbilities";
import { emptyNurseSupplies, type NurseProjectile, type RestockState } from "./nurseProjectiles";
import type { NeilAttack } from "./neilAttacks";
import type { BossPhase } from "./bosses";
import type { NurseDirection } from "@/components/game/Nurse";

export type Stage = "urgent" | "entering" | "turning" | "dialogue" | "countdown" | "active" | "won" | "lost";

/** The summons waits for the player's Continue tap; elapsed time cannot start entry. */
export function continueBattleIntroduction(state: Sim): void {
  if (state.stage !== "urgent") return;
  state.stage = "entering";
  state.stageAt = state.t;
  state.doorAt = state.t;
}

export type Sim = {
  t: number;
  stage: Stage;
  stageAt: number;
  nurseX: number;
  nurseY: number;
  nurseTarget: number;
  nurseDir: NurseDirection;
  nurseMoving: boolean;
  bossX: number;
  bossTarget: number;
  bossPauseUntil: number;
  bossMoving: -1 | 0 | 1;
  bossLastErraticAt: number;
  doorOpen: boolean;
  doorFrame: number;
  doorAt: number;
  laughUntil: number;
  /** Dev Mode pose test: which animation to force, and until when */
  poseAnim: "throw" | "raise" | null;
  poseStart: number;
  poseUntil: number;
  /** throwables carried (filled by tapping the trolley) */
  ammo: number;
  restock: RestockState;
  restockRequested: boolean;
  restockActive: boolean;
  restockProgress: number;
  nextFireAt: number;
  nurseThrowUntil: number;
  projectiles: NurseProjectile[];
  nextProjectileId: number;
  specialUntil: Record<SpecialId, number>;
  attacks: NeilAttack[];
  nextAttackAt: number;
  nextAttackId: number;
  attackPhase: BossPhase;
  autoAttacks: boolean;
  invulnerableUntil: number;
  nurseHp: number;
  pendingLaugh: boolean;
  floorShakeUntil: number;
  raiseHapticAt: number;
  abilities: AbilityRuntime;
  abilityTime: number;
};

/** A fresh battle-only runtime; launch and retry share this exact initializer. */
export function createBattleSim(skipIntro = false): Sim {
  return {
    t: 0,
    stage: skipIntro ? "active" : "urgent",
    stageAt: 0,
    nurseX: L.door.centerX,
    nurseY: skipIntro ? L.nurseLaneY : 1.06,
    nurseTarget: L.door.centerX,
    nurseDir: skipIntro ? "south" : "north",
    nurseMoving: false,
    bossX: L.bossStartX,
    bossTarget: L.bossStartX,
    bossPauseUntil: 0,
    bossMoving: 0,
    bossLastErraticAt: 0,
    doorOpen: !skipIntro,
    doorFrame: 0,
    doorAt: 0,
    laughUntil: 0,
    poseAnim: null,
    poseStart: 0,
    poseUntil: 0,
    ammo: emptyNurseSupplies().ammo,
    restock: { elapsedMs: 0, completedInZone: false },
    restockRequested: false,
    restockActive: false,
    restockProgress: 0,
    nextFireAt: 0,
    nurseThrowUntil: 0,
    projectiles: [],
    nextProjectileId: 0,
    specialUntil: { avocado: 0, goose: 0, pillow: 0 },
    attacks: [], nextAttackAt: 0, nextAttackId: 0, attackPhase: 1,
    autoAttacks: true, invulnerableUntil: 0, nurseHp: CFG.nurseMaxHp,
    pendingLaugh: false, floorShakeUntil: 0, raiseHapticAt: -1,
    abilities: emptyAbilities(), abilityTime: 0,
  };
}
