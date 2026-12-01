import burst from '@/assets/boss/avocado_burst.png.asset.json';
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
  const pillowElapsed = C.nurseAbilities.pillow.durationMs - s.pillowRemaining;
  const puffElapsed = s.pillowRemaining > 0 ? pillowElapsed : -1;
  const puffFrame = Math.floor(puffElapsed / C.nurseAbilities.pillow.puffFrameMs);
  const pillowCfg=C.nurseAbilities.pillow;
  const grow=Math.min(1,pillowElapsed/pillowCfg.edgeFadeMs);
  const pillowSize=pillowCfg.size*H*(pillowCfg.startScale+(1-pillowCfg.startScale)*grow);
  const pillowOpacity=Math.min(1,s.pillowRemaining/pillowCfg.edgeFadeMs,grow)*(s.pillowRemaining<pillowCfg.edgeFadeMs&&Math.floor(pillowElapsed/pillowCfg.flickerMs)%2===0?0.15:1);
  const rollStep=Math.floor((a?.elapsed??0)/C.nurseAbilities.avocado.rollStepMs);
  const rollBounce=rollStep%3===1?-0.006:rollStep%3===2?-0.003:0;
  const picture=(src:string,x:number,y:number,size:number,extra:React.CSSProperties={})=>
    <img src={src} alt="" draggable={false} className="pointer-events-none absolute object-contain [image-rendering:pixelated]" style={{left:x*W-size/2,top:y*H-size/2,width:size,height:size,zIndex:36,...extra}}/>;
  return <>
    {a&&<div data-nurse-ability="avocado" data-ability-mode={a.mode}>
      {picture(a.mode==='flying'?avocado.url:burst.url,a.x,a.y+(a.mode==='flying'?rollBounce:0),C.nurseAbilities.avocado.size*H,
        a.mode==='burst'?{opacity:1-a.elapsed/C.nurseAbilities.avocado.burstMs}:{transform:`rotate(${-rollStep*15}deg)`})}
    </div>}
    {s.stunRemaining>0&&<div data-avocado-splatter>{picture(burst.url,bossX,L.bossLaneY+C.nurseAbilities.avocado.splatterOffsetY,C.nurseAbilities.avocado.splatterSize*H,{opacity:s.stunRemaining/C.nurseAbilities.avocado.stunMs*(Math.floor(now/C.nurseAbilities.avocado.flickerMs)%2?0.5:1)*C.nurseAbilities.avocado.splatterOpacity,zIndex:12})}</div>}
    {s.stunRemaining>0&&<div data-neil-stun-stars data-stun-frame={Math.floor((C.nurseAbilities.avocado.stunMs-s.stunRemaining)/C.nurseAbilities.stunStars.frameMs)%4} aria-hidden="true" className="pointer-events-none absolute [image-rendering:pixelated]" style={{left:bossX*W-C.nurseAbilities.stunStars.width*W/2,top:(L.bossLaneY+C.nurseAbilities.stunStars.offsetY)*H-C.nurseAbilities.stunStars.width*W*(424/530)/2,width:C.nurseAbilities.stunStars.width*W,height:C.nurseAbilities.stunStars.width*W*(424/530),zIndex:37,backgroundImage:`url(${stunStars.url})`,backgroundSize:'400% 100%',backgroundPosition:`${Math.floor((C.nurseAbilities.avocado.stunMs-s.stunRemaining)/C.nurseAbilities.stunStars.frameMs)%4/3*100}% 0%`}}/>}
    {g&&<div data-nurse-ability="goose" data-ability-mode={g.mode} className="pointer-events-none absolute" style={{left:g.x*W-C.nurseAbilities.goose.size*H*(600/660)/2,top:g.y*H-C.nurseAbilities.goose.size*H,width:C.nurseAbilities.goose.size*H*(600/660),height:C.nurseAbilities.goose.size*H,zIndex:g.y>C.nurseAbilities.goose.doorClearY?6:32}}>
      <div className="h-full w-full [image-rendering:pixelated]" style={{backgroundImage:`url(${goose.url})`,backgroundSize:'600% 100%',backgroundPosition:`${Math.floor(g.elapsed/C.nurseAbilities.goose.frameMs)%6/5*100}% 0%`,transform:g.mode==='leaving'?'scaleX(-1)':undefined}}/>
    </div>}
    {g?.mode==='attacking'&&<div data-goose-melee-cloud className="pointer-events-none absolute [image-rendering:pixelated]" style={{left:bossX*W-C.nurseAbilities.goose.cloudWidth*H/2,top:(L.bossLaneY-C.nurseAbilities.cryHeight/2)*H-C.nurseAbilities.goose.cloudWidth*H*(360/560)/2,width:C.nurseAbilities.goose.cloudWidth*H,height:C.nurseAbilities.goose.cloudWidth*H*(360/560),zIndex:38,backgroundImage:`url(${cloud.url})`,backgroundSize:'800% 100%',backgroundPosition:`${Math.floor(g.elapsed/C.nurseAbilities.goose.frameMs)%8/7*100}% 0%`}}/>}
    {s.pillowRemaining>0&&(['north','south'] as const).map(side=><div key={side} data-nurse-ability="pillow" data-pillow-side={side} className="pointer-events-none absolute" style={{left:nurseX*W-pillowSize/2,top:(nurseY-L.nurseHeight/2)*H-pillowSize/2,width:pillowSize,height:pillowSize,zIndex:side==='north'?14:16,clipPath:side==='north'?'inset(0 0 50% 0)':'inset(50% 0 0 0)',opacity:pillowOpacity}}>
      <img src={whirlwind.url} alt="" draggable={false} className="h-full w-full object-contain [image-rendering:pixelated]" style={{transform:`rotate(${now/pillowCfg.spinMs*360}deg)`}}/>
    </div>)}
    {puffFrame>=0&&puffFrame<8&&<div data-pillow-feather-puff data-puff-frame={puffFrame} aria-hidden="true" className="pointer-events-none absolute [image-rendering:pixelated]" style={{left:nurseX*W-C.nurseAbilities.pillow.puffSize*H/2,top:(nurseY-L.nurseHeight/2)*H-C.nurseAbilities.pillow.puffSize*H*(482/448)/2,width:C.nurseAbilities.pillow.puffSize*H,height:C.nurseAbilities.pillow.puffSize*H*(482/448),zIndex:35,backgroundImage:`url(${featherPuff.url})`,backgroundSize:'800% 100%',backgroundPosition:`${puffFrame/7*100}% 0%`}}/>}
  </>;
}