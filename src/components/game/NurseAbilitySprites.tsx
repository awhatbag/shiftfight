import burst from '@/assets/boss/avocado_burst.png.asset.json';
import { useEffect, useRef } from 'react';
import whirlwind from '@/assets/boss/pillow_whirlwind_transparent.png.asset.json';
import featherPuff from '@/assets/boss/pillow_feather_puff.png.asset.json';
import avocado from '@/assets/avocado1.png.asset.json';
import goose from '@/assets/goose-attack_goose.png.asset.json';
import cloud from '@/assets/goose-melee_cloud.png.asset.json';
import stunStars from '@/assets/boss/neil_stun_stars.png.asset.json';
import { BOSS_BATTLE_CONFIG as C, NEIL_ARENA_LAYOUT as L } from '@/config/bossBattleConfig';
import type { AbilityRuntime } from '@/game/nurseAbilities';

/** Supplied images and padded goose/stun atlases; gameplay owns effect expiry. */
export function NurseAbilitySprites({state:s,now,width:W,height:H,nurseX,nurseY,bossX}:{state:AbilityRuntime;now:number;width:number;height:number;nurseX:number;nurseY:number;bossX:number}) {
  const a=s.avocado,g=s.goose;
  const pillowEndAt = useRef<number | null>(null);
  useEffect(() => {
    if (s.pillowRemaining > 0) pillowEndAt.current = now + s.pillowRemaining;
  }, [s.pillowRemaining, now]);
  const pillowElapsed = C.nurseAbilities.pillow.durationMs - s.pillowRemaining;
  const puffElapsed = s.pillowRemaining > 0
    ? pillowElapsed
    : pillowEndAt.current === null ? -1 : now - pillowEndAt.current;
  const puffFrame = Math.floor(puffElapsed / C.nurseAbilities.pillow.puffFrameMs);
  const picture=(src:string,x:number,y:number,size:number,extra:React.CSSProperties={})=>
    <img src={src} alt="" draggable={false} className="pointer-events-none absolute object-contain [image-rendering:pixelated]" style={{left:x*W-size/2,top:y*H-size/2,width:size,height:size,zIndex:36,...extra}}/>;
  return <>
    {a&&<div data-nurse-ability="avocado" data-ability-mode={a.mode}>
      {picture(a.mode==='flying'?avocado.url:burst.url,a.x,a.y,(a.mode==='flying'?C.nurseAbilities.avocado.size:C.nurseAbilities.avocado.burstSize)*H,
        a.mode==='burst'?{opacity:1-a.elapsed/C.nurseAbilities.avocado.burstMs}:{})}
    </div>}
    {s.stunRemaining>0&&<div data-avocado-splatter>{picture(burst.url,bossX,L.bossLaneY+C.nurseAbilities.avocado.splatterOffsetY,C.nurseAbilities.avocado.splatterSize*H,{opacity:s.stunRemaining/C.nurseAbilities.avocado.stunMs*(Math.floor(now/C.nurseAbilities.avocado.flickerMs)%2?0.5:1)*C.nurseAbilities.avocado.splatterOpacity,zIndex:12})}</div>}
    {s.stunRemaining>0&&<div data-neil-stun-stars data-stun-frame={Math.floor((C.nurseAbilities.avocado.stunMs-s.stunRemaining)/C.nurseAbilities.stunStars.frameMs)%4} aria-hidden="true" className="pointer-events-none absolute [image-rendering:pixelated]" style={{left:bossX*W-C.nurseAbilities.stunStars.width*W/2,top:(L.bossLaneY+C.nurseAbilities.stunStars.offsetY)*H-C.nurseAbilities.stunStars.width*W*(424/530)/2,width:C.nurseAbilities.stunStars.width*W,height:C.nurseAbilities.stunStars.width*W*(424/530),zIndex:37,backgroundImage:`url(${stunStars.url})`,backgroundSize:'400% 100%',backgroundPosition:`${Math.floor((C.nurseAbilities.avocado.stunMs-s.stunRemaining)/C.nurseAbilities.stunStars.frameMs)%4/3*100}% 0%`}}/>}
    {g&&<div data-nurse-ability="goose" data-ability-mode={g.mode} className="pointer-events-none absolute" style={{left:g.x*W-C.nurseAbilities.goose.size*H*(600/660)/2,top:g.y*H-C.nurseAbilities.goose.size*H,width:C.nurseAbilities.goose.size*H*(600/660),height:C.nurseAbilities.goose.size*H,zIndex:g.y>C.nurseAbilities.goose.doorClearY?6:32}}>
      <div className="h-full w-full [image-rendering:pixelated]" style={{backgroundImage:`url(${goose.url})`,backgroundSize:'600% 100%',backgroundPosition:`${Math.floor(g.elapsed/C.nurseAbilities.goose.frameMs)%6/5*100}% 0%`,transform:g.mode==='leaving'?'scaleX(-1)':undefined}}/>
      {g.mode==='attacking'&&<div className="absolute inset-x-0 top-1/2 -translate-y-1/2 [image-rendering:pixelated]" style={{aspectRatio:'560 / 360',backgroundImage:`url(${cloud.url})`,backgroundSize:'800% 100%',backgroundPosition:`${Math.floor(g.elapsed/C.nurseAbilities.goose.frameMs)%8/7*100}% 0%`}}/>}
    </div>}
    {s.pillowRemaining>0&&<div data-nurse-ability="pillow">{picture(whirlwind.url,nurseX,nurseY-L.nurseHeight/2,C.nurseAbilities.pillow.size*H,{opacity:Math.min(1,s.pillowRemaining/C.nurseAbilities.pillow.edgeFadeMs,(C.nurseAbilities.pillow.durationMs-s.pillowRemaining)/C.nurseAbilities.pillow.edgeFadeMs),transform:`rotate(${now/C.nurseAbilities.pillow.spinMs*360}deg)`,zIndex:34})}</div>}
    {puffFrame>=0&&puffFrame<8&&<div data-pillow-feather-puff data-puff-frame={puffFrame} aria-hidden="true" className="pointer-events-none absolute [image-rendering:pixelated]" style={{left:nurseX*W-C.nurseAbilities.pillow.puffSize*H/2,top:(nurseY-L.nurseHeight/2)*H-C.nurseAbilities.pillow.puffSize*H*(482/448)/2,width:C.nurseAbilities.pillow.puffSize*H,height:C.nurseAbilities.pillow.puffSize*H*(482/448),zIndex:35,backgroundImage:`url(${featherPuff.url})`,backgroundSize:'800% 100%',backgroundPosition:`${puffFrame/7*100}% 0%`}}/>}
  </>;
}