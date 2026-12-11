import { describe, expect, it } from "vitest";
import { battleOutcome, completeBoss, pendingBoss, unlockAfterLevel } from "./bosses";
import { continueBattleIntroduction, createBattleSim } from "./bossBattleState";
import { BOSS_BATTLE_CONFIG } from "@/config/bossBattleConfig";

describe("Neil Stage 4 encounter integration", () => {
  it("waits at the summons until Continue and does not restart entry on later taps", () => {
    const state = createBattleSim();
    state.t = 30000;
    expect(state.stage).toBe("urgent");
    continueBattleIntroduction(state);
    expect(state.stage).toBe("entering");
    expect(state.stageAt).toBe(30000);
    state.stage = "active";
    continueBattleIntroduction(state);
    expect(state.stage).toBe("active");
  });
  it("starts normal entry outside combat with full nurse HP and empty ammo", () => {
    const state = createBattleSim();
    expect(state.stage).toBe("urgent");
    expect(state.nurseHp).toBe(100);
    expect(state.ammo).toBe(0);
    expect(state.nextAttackAt).toBe(0);
    expect(state.attacks).toEqual([]);
    expect(state.projectiles).toEqual([]);
  });
  it("fully resets temporary battle state on retry without sharing mutable collections", () => {
    const old = createBattleSim(true);
    old.t=90000;old.nurseHp=0;old.ammo=8;old.stage="lost";old.attackPhase=3;
    old.invulnerableUntil=91000;old.nextAttackAt=92000;old.nextFireAt=92000;
    old.specialUntil.goose=95000;old.abilities.stunRemaining=2000;
    old.restock.elapsedMs=600;old.restockRequested=true;
    const fresh=createBattleSim();
    expect(fresh).toEqual(createBattleSim());
    expect(fresh.nurseHp).toBe(BOSS_BATTLE_CONFIG.nurseMaxHp);
    expect(fresh.attackPhase).toBe(1);
    expect(fresh.t).toBe(0);
    expect(fresh.invulnerableUntil).toBe(0);
    expect(fresh.specialUntil.goose).toBe(0);
    expect(fresh.abilities.stunRemaining).toBe(0);
    expect(fresh.restock.elapsedMs).toBe(0);
    expect(fresh.projectiles).not.toBe(old.projectiles);
    expect(fresh.attacks).not.toBe(old.attacks);
    expect(fresh.abilities).not.toBe(old.abilities);
  });
  it("supports developer combat entry without starting the introduction", () => {
    expect(createBattleSim(true).stage).toBe("active");
    expect(createBattleSim(true).doorOpen).toBe(false);
  });
  it("routes completed Shift 10's continuation to special level 10.1", () => {
    const progress = unlockAfterLevel({}, 10);
    expect(pendingBoss(11, progress)?.stage).toBe("10.1");
    expect(pendingBoss(10, progress)).toBeUndefined();
  });
  it("offers 10.1 after clearing the last playable shift, where the level cannot advance", () => {
    const progress = unlockAfterLevel({}, 10);
    expect(pendingBoss(10, progress, 10)?.stage).toBe("10.1");
    expect(pendingBoss(9, progress, 10)).toBeUndefined();
    expect(pendingBoss(10, {}, 10)).toBeUndefined();
    expect(pendingBoss(10, completeBoss(progress, "neil", false), 10)).toBeUndefined();
  });
  it("does not offer Neil before Shift 10 is completed", () => {
    expect(pendingBoss(11, unlockAfterLevel({}, 9))).toBeUndefined();
  });
  it("records victory once without creating rewards or changing other bosses", () => {
    const progress = { ...unlockAfterLevel({}, 10), other: { unlocked: true } };
    const completed = completeBoss(progress, "neil", false);
    expect(completed['neil']).toEqual({ unlocked: true, defeated: true });
    expect(completed['other']).toBe(progress['other']);
    expect(completeBoss(completed, "neil", false)).toBe(completed);
    expect(pendingBoss(11, completed)).toBeUndefined();
  });
  it("keeps developer victories entirely isolated from saved progression", () => {
    const progress = unlockAfterLevel({}, 10);
    expect(completeBoss(progress, "neil", true)).toBe(progress);
    expect(progress['neil']?.defeated).toBeUndefined();
  });
  it("selects exactly one outcome, using the existing Neil-first lethal order", () => {
    expect(battleOutcome(0, 0)).toBe("won");
    expect(battleOutcome(0, 100)).toBe("won");
    expect(battleOutcome(100, 0)).toBe("lost");
    expect(battleOutcome(1, 1)).toBeNull();
  });
});