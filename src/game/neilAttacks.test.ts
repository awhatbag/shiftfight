import { describe, expect, it } from "vitest";
import { BOSS_BATTLE_CONFIG as C, NEIL_ARENA_LAYOUT as L } from "../config/bossBattleConfig";
import { phaseFor } from "./bosses";
import { attackDamage, canStartNeilAttack, chooseNeilAttack, createNeilAttack, floorImpactTime, groundOpacity, laneCenters, liveAttacks, NEIL_ATTACK_NAMES, stepNeilAttacks, takeNurseDamage, threatHitsNurse, threatPosition, type NeilAttackKind } from "./neilAttacks";

describe("Stage 3 approved combat rules",()=>{
  it.each([["pen",2],["clockIn",10],["clockOut",10],["roster",10],["rejected",10],["bed",20]] as const)("%s damage is %i HP",(kind,damage)=>expect(attackDamage(kind)).toBe(damage));
  it("invulnerability lasts exactly 1200ms and HP never becomes negative",()=>{
    const hit=takeNurseDamage({hp:6,invulnerableUntil:0},5,100);
    expect(hit).toEqual({hp:1,invulnerableUntil:1300});
    expect(takeNurseDamage(hit,10,1299)).toBe(hit);
    expect(takeNurseDamage(hit,10,1300).hp).toBe(0);
  });
  it("phase thresholds stay 60 and 25 with 100 Neil HP",()=>{
    expect(C.bossMaxHp).toBe(100);expect(phaseFor(61)).toBe(1);expect(phaseFor(60)).toBe(2);
    expect(phaseFor(26)).toBe(2);expect(phaseFor(25)).toBe(3);expect(C.damage.nurseProjectile).toBe(1);
  });
  it("phase intervals speed up 3000/2100/1500ms",()=>expect([1,2,3].map(p=>C.attackPhases[p as 1|2|3].intervalMs)).toEqual([3000,2100,1500]));
  it("attacks get faster in phase 2 and faster still in phase 3",()=>{
    const phases=[1,2,3] as const;
    const speed=phases.map(p=>Math.hypot(createNeilAttack(0,"roster",p,0,0.5,0.5).threats[0]!.vx,createNeilAttack(0,"roster",p,0,0.5,0.5).threats[0]!.vy));
    expect(speed[1]).toBeGreaterThan(speed[0]!);expect(speed[2]).toBeGreaterThan(speed[1]!);
    const spread=phases.map(p=>{const a=createNeilAttack(0,"pen",p,0,0.5,0.5);return a.threats[1]!.launchAt-a.threats[0]!.launchAt;});
    expect(spread[1]).toBeLessThan(spread[0]!);expect(spread[2]).toBeLessThan(spread[1]!);
    const drop=phases.map(p=>{const a=createNeilAttack(0,"clockOut",p,0,0.5,0.5);return a.impactAt-a.warningEnd;});
    expect(drop[1]).toBeLessThan(drop[0]!);expect(drop[2]).toBeLessThan(drop[1]!);
    const waves=phases.map(p=>{const a=createNeilAttack(0,"bed",p,0,0.5,0.5);const at=a.threats.map(t=>t.launchAt);return Math.max(...at)-Math.min(...at);});
    expect(waves[1]).toBeLessThan(waves[0]!);expect(waves[2]).toBeLessThan(waves[1]!);
  });
  it("faster phases keep every warning fair and dodgeable",()=>{
    for(const kind of Object.keys(NEIL_ATTACK_NAMES) as NeilAttackKind[]) for(const phase of [1,2,3] as const) {
      const a=createNeilAttack(0,kind,phase,0,0.5,0.5);
      const warning=a.warningEnd-a.startsAt;
      const targeted=kind==="clockOut"||kind==="rejected";
      expect(warning,`${kind} phase ${phase} warning`).toBeGreaterThanOrEqual(600);
      expect(warning,`${kind} phase ${phase} warning`).toBeLessThanOrEqual(targeted?2300:1500);
      const safe=targeted?L.nurseMinX:a.safeX;
      expect(Math.abs(safe-0.5)/C.nurseSpeed*1000).toBeLessThan(a.impactAt-a.trackUntil);
    }
  });
  it("random selection cannot choose Staffing Ratios before phase 3",()=>{
    for(let i=0;i<100;i++) {expect(chooseNeilAttack(1,()=>i/100)).not.toBe("bed");expect(chooseNeilAttack(2,()=>i/100)).not.toBe("bed");}
    expect(chooseNeilAttack(3,()=>0.99)).toBe("bed");
    expect(chooseNeilAttack(1,()=>0)).not.toBe(chooseNeilAttack(1,()=>0.9));
  });
  it("normal has one pattern and overlaps cannot trap targeted warnings",()=>{
    const pen=createNeilAttack(0,"pen",1,0,0.5,0.5);
    expect(canStartNeilAttack([pen],"roster",1,()=>0)).toBe(false);
    expect(canStartNeilAttack([pen],"roster",2,()=>0)).toBe(true);
    expect(canStartNeilAttack([pen],"clockOut",3,()=>0)).toBe(false);
    expect(canStartNeilAttack([createNeilAttack(1,"rejected",3,0,0.5,0.5)],"pen",3,()=>0)).toBe(false);
  });
  it("clock marker follows briefly then freezes at the marked location",()=>{
    const a=createNeilAttack(0,"clockOut",1,0,0.5,0.5);
    const tracking=stepNeilAttacks([a],0,a.trackUntil-1,0.7,{hp:100,invulnerableUntil:0});
    const tracked=tracking.attacks[0];if(!tracked)throw Error("missing attack");
    expect(tracked.targetX).toBe(0.7);
    const frozen=stepNeilAttacks([tracked],a.trackUntil-1,a.trackUntil+100,0.2,{hp:100,invulnerableUntil:0});
    expect(frozen.attacks[0]?.targetX).toBe(0.7);
  });
  it.each(Object.keys(NEIL_ATTACK_NAMES) as NeilAttackKind[])("%s warns, collides once, and has a horizontally reachable dodge",kind=>{
    const a=createNeilAttack(0,kind,3,0,0.5,0.5);
    expect(a.warningEnd-a.startsAt).toBeGreaterThanOrEqual(600);expect(a.warningEnd-a.startsAt).toBeLessThanOrEqual(1500);
    const threat=a.threats[0];if(!threat)throw Error("missing threat");
    const target=kind==="clockOut"||kind==="rejected";
    const impact=target?a.impactAt:threat.launchAt+(L.nurseLaneY+C.nurseHitbox.offsetY-threat.y)/threat.vy*1000;
    const position=threatPosition(a,threat,impact);
    expect(threatHitsNurse(a,threat,impact-16,impact,position.x)).toBe(true);
    const hit=stepNeilAttacks([a],impact-16,impact,position.x,{hp:100,invulnerableUntil:0});
    expect(hit.health.hp).toBe(100-attackDamage(kind));
    const again=stepNeilAttacks(hit.attacks,impact,impact+16,position.x,hit.health);
    expect(again.health.hp).toBe(hit.health.hp);
    const safe=target?L.nurseMinX:a.safeX;
    expect(Math.abs(safe-0.5)/C.nurseSpeed*1000).toBeLessThan(impact-a.trackUntil);
    for(const t of a.threats) {
      for(let now=t.launchAt;now<a.endAt;now+=16) expect(threatHitsNurse(a,t,now-16,now,safe)).toBe(false);
    }
  });
  it("REJECTED remains fully visible on the floor for exactly two seconds before fading",()=>{
    const a=createNeilAttack(0,"rejected",1,0,0.5,0.5);
    expect(C.rejectedPrintHoldMs).toBe(2000);
    expect(groundOpacity(2000,C.rejectedPrintHoldMs)).toBe(1);
    expect(groundOpacity(2001,C.rejectedPrintHoldMs)).toBeLessThan(1);
    expect(a.endAt).toBe(a.impactAt+2000+C.attackGroundFadeMs);
  });
  it.each(["clockOut","rejected"] as const)("%s tracking shortens each phase and starts above the ceiling",kind=>{
    const attacks=([1,2,3] as const).map(p=>createNeilAttack(p,kind,p,0,0.5,0.5));
    expect(attacks.map(a=>a.trackUntil-a.startsAt)).toEqual([1200,800,400]);
    expect(attacks.map(a=>a.warningEnd-a.startsAt)).toEqual(kind==="clockOut"?[2000,1600,1200]:[2300,1900,1500]);
    for(const a of attacks) {const t=a.threats[0];if(!t)throw Error("missing");expect(threatPosition(a,t,a.warningEnd).y).toBeLessThan(0);}
  });
  it.each(["pen","roster"] as const)("%s starts at Neil rather than in its landing lane",kind=>{
    const a=createNeilAttack(0,kind,1,0,0.5,0.27);
    expect(a.threats.length).toBeGreaterThan(0);for(const t of a.threats)expect(t.x).toBe(0.27);
  });
  it("beds start mid-smoke and are enlarged by 15 percent",()=>{
    const a=createNeilAttack(0,"bed",3,0,0.5,0.5);
    expect(a.threats[0]?.launchAt).toBe(a.warningEnd-C.bossAttacks.bed.smokeMs/2);
    expect(C.bossAttacks.bed.visualWidth).toBeCloseTo(0.125*1.15);
  });
  it("floor impacts emit once and lingering art cannot deal delayed damage",()=>{
    const a=createNeilAttack(0,"clockIn",1,0,0.5,0.5);const t=a.threats[0];if(!t)throw Error("missing");
    const impact=floorImpactTime(a,t);
    expect(stepNeilAttacks([a],impact-1,impact,0.5,{hp:100,invulnerableUntil:0}).floorImpacts).toBeGreaterThan(0);
    expect(stepNeilAttacks([a],impact+1,impact+16,t.x,{hp:100,invulnerableUntil:0}).health.hp).toBe(100);
  });
  it("lane walls leave sufficient physical clearance and expire",()=>{
    expect(laneCenters(0.5,C.bossAttacks.roster.width).every(x=>Math.abs(x-0.5)>C.attackSafeGapWidth/2)).toBe(true);
    const a=createNeilAttack(1,"bed",3,0,0.5,0.5);
    expect(a.threats.length).toBeGreaterThan(1);
    expect(stepNeilAttacks([a],a.endAt-1,a.endAt,0.5,{hp:100,invulnerableUntil:0}).attacks).toEqual([]);
  });
  it("every lane pattern keeps its corridor clear across the whole ward lane and all phases",()=>{
    for(const kind of ["pen","clockIn","roster","bed"] as const) for(const phase of [1,2,3] as const)
      for(const nurseX of [L.nurseMinX,0.29,0.5,0.7,L.nurseMaxX]) for(const bossX of [0.2,0.5,0.8]) {
        const a=createNeilAttack(0,kind,phase,0,nurseX,bossX,undefined,()=>0);
        expect(Math.abs(a.safeX-nurseX)/C.nurseSpeed*1000).toBeLessThan(a.warningEnd-a.startsAt);
        for(const t of a.threats) for(let now=t.launchAt;now<a.endAt;now+=32)
          expect(threatHitsNurse(a,t,now-32,now,a.safeX),`${kind} phase ${phase} nurse ${nurseX} boss ${bossX}`).toBe(false);
      }
  });
  it("finished floor art stops blocking the next pattern while live threats still block",()=>{
    const clock=createNeilAttack(0,"clockIn",1,0,0.5,0.5);
    const last=Math.max(...clock.threats.map(t=>floorImpactTime(clock,t)));
    expect(liveAttacks([clock],last-1).length).toBe(1);
    expect(liveAttacks([clock],last+1)).toEqual([]);
    const pen=createNeilAttack(1,"pen",1,0,0.5,0.5);
    expect(liveAttacks([pen],pen.endAt-1).length).toBe(1);
    expect(liveAttacks([pen],pen.endAt)).toEqual([]);
    const stamp=createNeilAttack(2,"rejected",1,0,0.5,0.5);
    expect(liveAttacks([stamp],stamp.impactAt+C.bossAttacks.rejected.impactMs+1)).toEqual([]);
    expect(stamp.endAt).toBeGreaterThan(stamp.blockUntil);
  });
  it("overlapping lane attacks preserve a single shared safe corridor",()=>{
    const first=createNeilAttack(1,"roster",3,0,0.5,0.5,undefined,()=>0);
    const second=createNeilAttack(2,"bed",3,2700,0.8,0.2,first.safeX);
    expect(second.safeX).toBe(first.safeX);
    expect(canStartNeilAttack([first,second],"pen",3,()=>0)).toBe(false);
  });
});