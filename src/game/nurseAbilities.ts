import { BOSS_BATTLE_CONFIG as C, NEIL_ARENA_LAYOUT as L } from '@/config/bossBattleConfig';

export type SpecialId = 'avocado' | 'goose' | 'pillow';
/** No inventory or save writes: availability is supplied separately by the caller. */
export type AbilityAvailability = Record<SpecialId, boolean>;
export const UNCONFIRMED_ABILITIES: AbilityAvailability = { avocado:false, goose:false, pillow:false };
export const DEV_ABILITIES: AbilityAvailability = { avocado:true, goose:true, pillow:true };
type Avocado = { x:number; y:number; mode:'flying'|'burst'; elapsed:number };
type Goose = { x:number; y:number; mode:'entering'|'attacking'|'leaving'; elapsed:number };
export type AbilityRuntime = { avocado:Avocado|null; goose:Goose|null; pillowRemaining:number; stunRemaining:number; cryRemaining:number };
export function emptyAbilities(): AbilityRuntime { return { avocado:null, goose:null, pillowRemaining:0, stunRemaining:0, cryRemaining:0 }; }
export function abilityResolving(s:AbilityRuntime, id:SpecialId):boolean {
  return id==='avocado' ? s.avocado!==null || s.stunRemaining>0 : id==='goose' ? s.goose!==null : s.pillowRemaining>0;
}
export function gooseAttacking(s:AbilityRuntime):boolean { return s.goose?.mode==='attacking'; }
export function bossCrying(s:AbilityRuntime):boolean { return s.cryRemaining>0 && !gooseAttacking(s); }
export function nurseProtected(s:AbilityRuntime):boolean { return s.pillowRemaining>0; }
export function bossInterrupted(s:AbilityRuntime):boolean { return s.stunRemaining>0 || gooseAttacking(s); }
export function activateAbility(s:AbilityRuntime, id:SpecialId, available:AbilityAvailability, nurseX:number, nurseY:number):AbilityRuntime|null {
  if(!available[id] || abilityResolving(s,id)) return null;
  if(id==='avocado')return {...s,avocado:{x:nurseX,y:nurseY-L.nurseHeight*0.65,mode:'flying',elapsed:0}};
  if(id==='goose')return {...s,goose:{x:L.door.centerX,y:C.nurseAbilities.goose.outsideY,mode:'entering',elapsed:0}};
  return {...s,pillowRemaining:C.nurseAbilities.pillow.durationMs};
}
function approach(x:number,y:number,tx:number,ty:number,speed:number,dt:number) {
  const dx=tx-x,dy=(ty-y)/L.aspect,dist=Math.hypot(dx,dy);
  const fraction=dist===0?1:Math.min(1,speed*dt/1000/dist);
  return {x:x+dx*fraction,y:y+(ty-y)*fraction,arrived:fraction===1};
}
/** Contact transitions own damage, so one activation cannot hit twice. */
export function stepAbilities(old:AbilityRuntime,dt:number,bossX:number,doorReady=true) {
  const s:AbilityRuntime={...old,pillowRemaining:Math.max(0,old.pillowRemaining-dt),stunRemaining:Math.max(0,old.stunRemaining-dt),cryRemaining:Math.max(0,old.cryRemaining-dt)};
  let damage=0;
  if(old.avocado) {
    const a={...old.avocado,elapsed:old.avocado.elapsed+dt};
    if(a.mode==='flying') {
      const rollMs=C.nurseAbilities.avocado.rollStepMs;
      const steppedDt=(Math.floor(a.elapsed/rollMs)-Math.floor(old.avocado.elapsed/rollMs))*rollMs;
      const p=approach(a.x,a.y,bossX,L.bossLaneY+C.bossHitbox.offsetY,C.nurseAbilities.avocado.speed,steppedDt);
      a.x=p.x;a.y=p.y;
      if(Math.hypot(a.x-bossX,(a.y-(L.bossLaneY+C.bossHitbox.offsetY))/L.aspect)<=C.nurseAbilities.avocado.impactRadius) {
        a.mode='burst';a.elapsed=0;damage+=C.damage.avocadoAbility;s.stunRemaining=C.nurseAbilities.avocado.stunMs;
        s.cryRemaining=C.nurseAbilities.cryMs.avocado;
      }
    }
    s.avocado=a.mode==='burst'&&a.elapsed>=C.nurseAbilities.avocado.burstMs?null:a;
  }
  if(old.goose) {
    const cfg=C.nurseAbilities.goose;
    const g={...old.goose,elapsed:old.goose.elapsed+dt};
    if(g.mode==='entering' && (doorReady||g.y<cfg.doorClearY)) {
      // Clear the doorway vertically before pursuing Neil.
      const p=approach(g.x,g.y,g.y>cfg.doorClearY?L.door.centerX:bossX,g.y>cfg.doorClearY?cfg.insideY:L.bossLaneY,cfg.speed,dt);
      g.x=p.x;g.y=p.y;
      if(g.y<=L.bossLaneY && Math.abs(g.x-bossX)<0.01) {
        g.mode='attacking';g.elapsed=0;damage+=C.damage.gooseAbility;
      }
    } else if(g.mode==='attacking'&&g.elapsed>=C.nurseAbilities.goose.attackMs) {
      g.mode='leaving';g.elapsed=0;
      s.cryRemaining=C.nurseAbilities.cryMs.goose;
    } else if(g.mode==='leaving') {
      const p=approach(g.x,g.y,L.door.centerX,g.y<cfg.doorClearY?cfg.doorClearY+0.01:cfg.outsideY,cfg.speed,dt);
      if(g.y<cfg.doorClearY||doorReady){g.x=p.x;g.y=p.y;}
      if(g.y>=cfg.outsideY)s.goose=null;
    }
    if(s.goose!==null)s.goose=g;
  }
  return {state:s,damage};
}