import { describe,expect,it } from 'vitest';
import { activateAbility, abilityResolving, bossCrying, bossInterrupted, DEV_ABILITIES, emptyAbilities, gooseAttacking, nurseProtected, stepAbilities, UNCONFIRMED_ABILITIES } from './nurseAbilities';
import { phaseFor } from './bosses';
import { BOSS_BATTLE_CONFIG as C, NEIL_ARENA_LAYOUT as L } from '@/config/bossBattleConfig';

function launch(id:'avocado'|'goose'|'pillow') {
  const s=activateAbility(emptyAbilities(),id,DEV_ABILITIES,0.5,L.nurseLaneY);
  if(!s)throw new Error('Dev activation must succeed');return s;
}
describe('battle-local nurse abilities',()=>{
  it('keeps unconfirmed unlocks separate from developer availability',()=>{
    expect(activateAbility(emptyAbilities(),'avocado',UNCONFIRMED_ABILITIES,0.5,0.84)).toBeNull();
    expect(activateAbility(emptyAbilities(),'avocado',DEV_ABILITIES,0.5,0.84)?.avocado).not.toBeNull();
  });
  it('avocado deals exactly 5 HP once on contact, not while travelling',()=>{
    let s=launch('avocado');expect(stepAbilities(s,10,0.5).damage).toBe(0);
    let damage=0;
    for(let i=0;i<150;i++){const r=stepAbilities(s,50,0.5);s=r.state;damage+=r.damage;}
    expect(damage).toBe(5);expect(s.avocado).toBeNull();
  });
  it('avocado stuns Neil for exactly two seconds after the hit',()=>{
    let s=launch('avocado');
    while(s.avocado?.mode==='flying')s=stepAbilities(s,50,0.5).state;
    expect(s.stunRemaining).toBe(2000);expect(bossInterrupted(s)).toBe(true);
    s=stepAbilities(s,1999,0.5).state;expect(bossInterrupted(s)).toBe(true);
    s=stepAbilities(s,1,0.5).state;expect(bossInterrupted(s)).toBe(false);
  });
  it('avocado impacts near Neil’s centre rather than his perimeter',()=>{
    const targetY=L.bossLaneY+C.bossHitbox.offsetY;
    const perimeter={...emptyAbilities(),avocado:{x:0.5,y:targetY+C.bossHitbox.height/2,mode:'flying' as const,elapsed:0}};
    expect(stepAbilities(perimeter,10,0.5).damage).toBe(0);
    const centre={...perimeter,avocado:{...perimeter.avocado,y:targetY}};
    expect(stepAbilities(centre,10,0.5).damage).toBe(5);
  });
  it('avocado crying lasts three seconds without extending the two-second stun',()=>{
    let s=launch('avocado');
    while(s.avocado?.mode==='flying')s=stepAbilities(s,50,0.5).state;
    s=stepAbilities(s,2000,0.5).state;
    expect(bossInterrupted(s)).toBe(false);expect(bossCrying(s)).toBe(true);
    s=stepAbilities(s,999,0.5).state;expect(bossCrying(s)).toBe(true);
    s=stepAbilities(s,1,0.5).state;expect(bossCrying(s)).toBe(false);
  });
  it('goose crying starts after melee disappears and lasts 2400 ms',()=>{
    let s=launch('goose');
    while(!gooseAttacking(s))s=stepAbilities(s,50,0.5).state;
    expect(bossCrying(s)).toBe(false);
    s=stepAbilities(s,1399,0.5).state;expect(bossCrying(s)).toBe(false);
    s=stepAbilities(s,1,0.5).state;expect(gooseAttacking(s)).toBe(false);expect(bossCrying(s)).toBe(true);
    s=stepAbilities(s,2399,0.5).state;expect(bossCrying(s)).toBe(true);
    s=stepAbilities(s,1,0.5).state;expect(bossCrying(s)).toBe(false);
  });
  it('goose enters through the door, hits for 10 once, then exits',()=>{
    let s=launch('goose');const waiting=stepAbilities(s,50,0.5,false);
    expect(waiting.state.goose?.y).toBe(1.06);expect(waiting.damage).toBe(0);
    let damage=0,attacked=false;
    for(let i=0;i<250;i++) {
      const r=stepAbilities(s,50,0.5);s=r.state;damage+=r.damage;
      if(gooseAttacking(s)){attacked=true;expect(bossInterrupted(s)).toBe(true);}
    }
    expect(attacked).toBe(true);expect(damage).toBe(10);expect(s.goose).toBeNull();
  });
  it('pillow protects for seven seconds, and cannot reactivate while resolving',()=>{
    let s=launch('pillow');expect(s.pillowRemaining).toBe(7000);expect(nurseProtected(s)).toBe(true);
    expect(activateAbility(s,'pillow',DEV_ABILITIES,0.5,0.84)).toBeNull();
    s=stepAbilities(s,6999,0.5).state;expect(nurseProtected(s)).toBe(true);
    s=stepAbilities(s,1,0.5).state;expect(nurseProtected(s)).toBe(false);expect(abilityResolving(s,'pillow')).toBe(false);
  });
  it('collectible damage uses existing 60 and 25 HP phase transitions',()=>{
    expect(phaseFor(65-C.damage.avocadoAbility)).toBe(2);
    expect(phaseFor(35-C.damage.gooseAbility)).toBe(3);
  });
  it('does not reset other active abilities or create ammo or position state',()=>{
    const s=activateAbility(launch('pillow'),'avocado',DEV_ABILITIES,0.2,0.84);
    expect(s?.pillowRemaining).toBe(7000);expect(s?.avocado?.x).toBe(0.2);
    expect(s).not.toHaveProperty('ammo');expect(s).not.toHaveProperty('nurseX');
  });
});