import wardBackgroundAsset from "@/assets/shift-fight-ward-spring-background.png.asset.json";
import curtainAsset from "@/assets/curtain-partition.png.asset.json";
import nursesStationAsset from "@/assets/nurses-station-no-chairs.png";
import chair0 from "@/assets/station-chair-0.png";
import chair1 from "@/assets/station-chair-1.png";
import chair2 from "@/assets/station-chair-2.png";
import chair3 from "@/assets/station-chair-3.png";
import chair4 from "@/assets/station-chair-4.png";
// Chair layers cut from the station art (fractions of its 1774x887 canvas); hidden while someone sits there.
const CHAIR_ART = [
  { src: chair0, left: 0.1691, top: 0.4532, width: 0.0958, height: 0.1522 },
  { src: chair1, left: 0.3044, top: 0.5073, width: 0.1015, height: 0.1263 },
  { src: chair2, left: 0.451, top: 0.5242, width: 0.0986, height: 0.1127 },
  { src: chair3, left: 0.5947, top: 0.5073, width: 0.1015, height: 0.1263 },
  { src: chair4, left: 0.7384, top: 0.4555, width: 0.0986, height: 0.1511 },
];
// Front counter outline traced from the station artwork (inner rim, cups and plant included), as fractions of its canvas.
const STATION_FRONT_CLIP = "polygon(0.0% 99.4%, 2.0% 25.0%, 4.0% 24.0%, 6.0% 24.0%, 8.0% 24.0%, 10.0% 24.0%, 12.0% 45.2%, 14.0% 48.9%, 16.0% 51.7%, 18.0% 53.7%, 20.0% 55.4%, 22.0% 56.9%, 24.0% 58.4%, 26.0% 59.3%, 28.0% 60.1%, 30.0% 60.6%, 32.0% 61.3%, 34.0% 61.7%, 36.0% 62.1%, 38.0% 62.4%, 40.0% 62.5%, 42.0% 63.1%, 44.0% 63.2%, 46.0% 63.0%, 48.0% 62.9%, 50.0% 63.0%, 52.0% 63.0%, 54.0% 63.0%, 56.0% 63.2%, 58.0% 63.1%, 60.0% 62.5%, 62.0% 62.3%, 64.0% 62.1%, 66.0% 61.7%, 68.0% 61.4%, 70.0% 61.3%, 72.0% 60.6%, 74.0% 59.5%, 76.0% 58.5%, 78.0% 57.3%, 80.0% 55.8%, 82.0% 54.2%, 84.0% 52.5%, 86.0% 49.8%, 88.0% 46.2%, 90.0% 24.0%, 92.0% 24.0%, 94.0% 24.0%, 96.0% 24.0%, 98.0% 24.8%, 100.0% 99.4%, 100% 100%, 0% 100%)";
import criticalMarkAsset from "@/assets/critical-mark.png.asset.json";
import { STAFF, URGENCY_META, urgencyOf } from "@/game/config";
import type { PlayerCharacter } from "@/game/character";
import { BED_SLOTS, GATES, STATION_CHAIRS, STATION_FRAME, stationChair, type Point } from "@/game/wardNav";
import { cn } from "@/lib/utils";
import { Bed, type BedState } from "./Bed";
import { Nurse, NURSE_GAMEPLAY_HEIGHT, type NurseAction, type NurseDirection } from "./Nurse";
import { WardDoor, WardDoorLintel, WardDoorRoom } from "./WardDoor";
import { DonSprite, type DonPose } from "./DonSprite";
import { StaffSitting, StaffWalker, hasStaffArt } from "./BarrySprite";
import { CatastropheHazardLayer } from "./CatastropheHazardLayer";
import { GooseLayer } from "./GooseLayer";
import { AbilityTokenLayer, type FloorAbilityToken } from "./AbilityTokenLayer";
import { PillowLayer, PILLOW_SPRITES, type FloorPillow } from "./PillowLayer";
import type { GooseWorld } from "@/game/gooseRuntime";
import type { ActiveEvent, RollingHazard, StaffRuntime } from "./wardTypes";

export function WardScene({ level, levelName, beds, events, flash, selected, nurseHereBed, onTapBed, onGoStation, onDismissPatient, staff, staffRuntime, staffPositions, staffHome, staffFlash, redAlert, onTapStaff, character, nurse, walking, nurseAction, nurseDirection, hazards, hazardSprites, now, don, onDonExit, frozen = false, gooseWorld = null, nurseObstructed = false, blockedGoose = null, shooDisabled = false, onShoo, pillows = [], carryingPillow = null, nurseStanding = false, onTapPillow, abilityTokens = [], onTapAbilityToken, tokensPaused = false }: {
  abilityTokens?: FloorAbilityToken[]; onTapAbilityToken?: ((uid: number) => void) | undefined; tokensPaused?: boolean;
  onDismissPatient: () => void;
  pillows?: FloorPillow[]; carryingPillow?: number | null; nurseStanding?: boolean; onTapPillow?: ((id: number) => void) | undefined;
  blockedGoose?: number | null;
  shooDisabled?: boolean;
  onShoo?: () => void;
  nurseObstructed?: boolean;
  gooseWorld?: GooseWorld | null;
  don?: { line: string; pose: DonPose; key: number; leaving?: boolean } | null;
  onDonExit: () => void;
  /** catastrophe earthquake: every character holds completely still */
  frozen?: boolean;
  level: number; levelName: string; beds: BedState[]; events: ActiveEvent[];
  flash: Record<number, "good" | "bad" | null>; selected: number | null; nurseHereBed: number | null;
  onTapBed: (bed: number) => void; onGoStation: () => void; staff: string[]; staffRuntime: Record<string, StaffRuntime>;
  staffPositions: Record<string, Point>; staffHome: (key: string) => Point; staffFlash: string | null; redAlert: boolean;
  onTapStaff: (key: string) => void; character: PlayerCharacter; nurse: Point; walking: boolean;
  nurseAction: NurseAction; nurseDirection: NurseDirection; hazards: RollingHazard[]; hazardSprites: string[]; now: number;
}) {
  const selectedEvent = events.find((event) => event.bed === selected);
  return <div className="ward-world" onClick={(event) => { if (event.target instanceof Element && !event.target.closest("button, [role='button']")) onDismissPatient(); }}>
    <img src={wardBackgroundAsset.url} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover" draggable={false}/>
    <WardDoorRoom/>
    <WardDoor/>
    <WardDoorLintel src={wardBackgroundAsset.url}/>
    <div className="absolute z-10" style={{ left: `${STATION_FRAME.x * 100}%`, top: `${STATION_FRAME.y * 100}%`, width: `${STATION_FRAME.width * 100}%`, height: `${STATION_FRAME.height * 100}%` }}>
      <button onClick={onGoStation} className="pointer-events-auto absolute inset-0 text-left" aria-label="Return to nurses station"><img src={nursesStationAsset} alt="" aria-hidden="true" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-contain"/><div className="pointer-events-none absolute inset-0 grid place-items-center [container-type:size]"><div className="relative" style={{ width: "min(100cqw, 200cqh)", aspectRatio: "1774 / 887" }}>{CHAIR_ART.map((art, index) => {
        const staffKey = index > 0 ? staff[index - 1] : undefined; const runtime = staffKey ? staffRuntime[staffKey] : undefined;
        const occupied = index === 0 ? !walking && nurseHereBed === null && !nurseStanding : !!staffKey && !!runtime && runtime.enterAt === undefined && !runtime.eventId && !runtime.path.length;
        return occupied ? null : <img key={index} src={art.src} alt="" aria-hidden="true" draggable={false} className="absolute" style={{ left: `${art.left * 100}%`, top: `${art.top * 100}%`, width: `${art.width * 100}%`, height: `${art.height * 100}%` }}/>;
      })}</div></div><div className="absolute bottom-[17%] left-1/2 w-[22%] -translate-x-1/2 text-center text-primary-foreground"><p className="font-display truncate text-[9px] font-black uppercase leading-none">Shift No. {level}</p><p className="font-display truncate text-[6px] font-black uppercase leading-none">{levelName}</p></div></button>
      <div className="pointer-events-none absolute inset-0 [container-type:size]" aria-label="Five station chairs"><div className="absolute inset-0" style={{ clipPath: "inset(0 0 max(0px, calc(50% - min(15.5cqw, 31cqh))) 0)" }}>{Array.from({ length: 5 }, (_, index) => {
        const staffKey = index > 0 ? staff[index - 1] : undefined;
        const info = staffKey ? STAFF.find((member) => member.key === staffKey) : undefined;
        const runtime = staffKey ? staffRuntime[staffKey] : undefined;
        const playerSeated = index === 0 && !walking && nurseHereBed === null && !nurseStanding;
        const seated = playerSeated || (!!staffKey && !!runtime && runtime.enterAt === undefined && !runtime.eventId && !runtime.path.length);
        const activated = !!staffKey && seated && redAlert;
        const chair = stationChair(index);
        // Lift both outer seated sprites above the curved rim without moving chair/tap or walking anchors.
        const bobStyle = { animationDelay: `${-index * 0.37}s` };
        return <button key={index} onClick={() => staffKey ? onTapStaff(staffKey) : onGoStation()} aria-label={staffKey ? `Send ${info?.name ?? "staff"}` : index === 0 ? "Nurse chair" : "Empty chair"} className={cn("pointer-events-auto absolute grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center text-xl", activated && "animate-throb rounded-full ring-4 ring-alarm/30")} style={{ left: `${chair.x * 100}%`, top: `${chair.y * 100}%` }}><span style={seated && (index === 0 || index === 4) ? { transform: "translateY(-8px)" } : undefined}>{seated && hasStaffArt(staffKey) ? <span className="desk-bob block h-[44px]" style={bobStyle}><StaffSitting staffKey={staffKey}/></span> : <span className="grid h-12 w-12 place-items-center">{playerSeated ? <span className="desk-bob block h-[44px]" style={bobStyle}><Nurse character={character} action="sit" direction="north"/></span> : seated && info ? <span className="desk-bob block" style={bobStyle}>{info.icon}</span> : ""}</span>}</span></button>;
      })}</div></div>
    </div>
    {/* Separate the rear desk from the front counter; both reuse the original artwork. */}
    <div data-station-layer="rear" className="pointer-events-none absolute" style={{ left: `${STATION_FRAME.x * 100}%`, top: `${STATION_FRAME.y * 100}%`, width: `${STATION_FRAME.width * 100}%`, height: `${STATION_FRAME.height * 100}%`, zIndex: 18, clipPath: "polygon(0% 0%, 100% 0%, 100% 24%, 0% 24%)" }}><img src={nursesStationAsset} alt="" aria-hidden="true" draggable={false} className="absolute inset-0 h-full w-full object-contain"/></div>
    <div data-station-layer="front" className="pointer-events-none absolute grid place-items-center [container-type:size]" style={{ left: `${STATION_FRAME.x * 100}%`, top: `${STATION_FRAME.y * 100}%`, width: `${STATION_FRAME.width * 100}%`, height: `${STATION_FRAME.height * 100}%`, zIndex: 28 }}><div className="relative" style={{ width: "min(100cqw, 200cqh)", aspectRatio: "1774 / 887", clipPath: STATION_FRONT_CLIP }}><img src={nursesStationAsset} alt="" aria-hidden="true" draggable={false} className="absolute inset-0 h-full w-full"/></div></div>
    {GATES.map((gate) => <div key={gate.y} className="pointer-events-none absolute overflow-visible" style={{ top: `${gate.box.top * 100}%`, left: `${gate.box.left * 100}%`, width: `${gate.box.width * 100}%`, height: `${gate.box.height * 100}%`, zIndex: Math.round((gate.box.top + gate.box.height) * 100) }}><img src={curtainAsset.url} alt="" aria-hidden="true" draggable={false} className="h-full w-full object-fill" style={{ transform: gate.side === "right" ? "scaleX(-1)" : undefined }}/></div>)}
    {staff.map((key) => {
      const info = STAFF.find((member) => member.key === key); const runtime = staffRuntime[key]; const position = staffPositions[key] ?? staffHome(key); const onJob = !!runtime && (runtime.eventId !== null || runtime.path.length > 0 || (runtime.reactionUntil ?? 0) > now); const activated = !onJob && redAlert;
      if (onJob && runtime?.enterAt !== undefined) return null; // waiting behind the doors
      if (onJob && hasStaffArt(key)) return <button key={key} onClick={() => onTapStaff(key)} aria-label={`Send ${info?.name ?? "staff"}`} className={cn("pointer-events-auto absolute", staffFlash === key && "animate-pop")} style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%`, transform: "translate(-50%,-82%)", zIndex: Math.round(position.y * 100) + 1 }}><StaffWalker staffKey={key} pos={position} completed={runtime?.completedJobs} reactionElapsed={runtime?.reactionStarted !== undefined && (runtime.reactionUntil ?? 0) > now ? now - runtime.reactionStarted : undefined} walking={(runtime?.path.length ?? 0) > 0 && !((runtime?.reactionUntil ?? 0) > now)} attending={runtime?.eventId !== null && !runtime?.path.length} frozen={frozen || !!gooseWorld?.geese.some(g => g.shooBy === key)}/></button>;
      return onJob ? <button key={key} onClick={() => onTapStaff(key)} aria-label={`Send ${info?.name ?? "staff"}`} className="absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%`, zIndex: Math.round(position.y * 100) + 1 }}><span className={cn("grid h-10 w-10 place-items-center rounded-full border-2 border-border bg-card text-xl shadow-md", onJob && "animate-throb border-primary", activated && "animate-throb border-alarm ring-4 ring-alarm/40", staffFlash === key && "animate-pop")}>{info?.icon ?? "🧑‍⚕️"}</span></button> : null;
    })}
    {beds.map((bed) => { const slot = BED_SLOTS[bed.id]; if (!slot) return null; const event = events.find((candidate) => candidate.bed === bed.id); const urgency = event ? urgencyOf(event.def) : null; const critical = urgency === "critical" && nurseHereBed !== bed.id; return <div key={bed.id} className="absolute h-[14%] w-[26%]" style={{ left: `${slot.x * 100}%`, top: `${slot.y * 100}%`, transform: "translate(-50%,-50%)", zIndex: Math.round(slot.y * 100) }}>{critical && <img src={criticalMarkAsset.url} alt="Critical!" aria-hidden="true" draggable={false} className="animate-alert-hop pointer-events-none absolute top-1/2 -translate-y-1/2 left-1/2 z-30 h-[35%] w-auto -translate-x-1/2 drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)]"/>}{urgency && urgency !== "routine" && level <= 3 && <span className={cn("font-display pointer-events-none absolute -top-2 z-40 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-md", bed.id % 2 === 0 ? "right-1" : "left-1", URGENCY_META[urgency].chip, urgency === "critical" && "animate-throb")}>{URGENCY_META[urgency].label}</span>}<Bed bed={bed} event={event?.def} progress={event ? 1 - (now - event.born) / event.ttl : 0} flash={flash[bed.id] ?? null} active={selected === bed.id} nurseHere={nurseHereBed === bed.id} revealed={nurseHereBed === bed.id} onTap={() => onTapBed(bed.id)}/></div>; })}
    <CatastropheHazardLayer hazards={hazards} sprites={hazardSprites} now={now}/>
    {onTapPillow && <PillowLayer pillows={pillows} now={now} onTap={onTapPillow} disabled={frozen}/>}
    {onTapAbilityToken && <AbilityTokenLayer tokens={abilityTokens} now={now} onTap={onTapAbilityToken} paused={tokensPaused}/>}
    <GooseLayer world={gooseWorld} blockedGoose={blockedGoose} shooDisabled={shooDisabled} onShoo={onShoo}/>
    <div className="pointer-events-none absolute inset-0 z-[4]">{beds.map((bed) => { const slot = BED_SLOTS[bed.id]; if (!slot) return null; return <div key={`sh-bed-${bed.id}`} className="absolute rounded-[50%] bg-black/45 blur-[5px]" style={{ left: `${slot.x * 100}%`, top: `${(slot.y + 0.042) * 100}%`, width: "25%", height: "6%", transform: "translate(-50%,-50%)" }}/>; })}{GATES.map((gate) => <div key={`sh-curtain-${gate.y}`} className="absolute rounded-[50%] bg-black/45 blur-[5px]" style={{ left: `${(gate.box.left + gate.box.width / 2) * 100}%`, top: `${(gate.box.top + gate.box.height - 0.02) * 100}%`, width: `${gate.box.width * 88}%`, height: "4.5%", transform: "translate(-50%,-50%)" }}/>)}</div>
    {don && <DonSprite line={don.line} pose={don.pose} poseKey={don.key} leaving={don.leaving ?? false} frozen={frozen} onExit={onDonExit}/>}
    <div className={cn("pointer-events-none absolute w-[67px] transition-all ease-linear", !walking && nurseHereBed === null && !nurseStanding && "invisible")} style={{ height: NURSE_GAMEPLAY_HEIGHT, left: `${nurse.x * 100}%`, top: `${nurse.y * 100}%`, transform: "translate(-50%,-80%)", transitionDuration: "80ms", zIndex: Math.round(nurse.y * 100) + 1 }}><Nurse character={character} moving={walking && !nurseObstructed} action={nurseAction} direction={nurseDirection} expression={selectedEvent && nurseHereBed !== null ? "concerned" : "neutral"} frozen={frozen}/>{carryingPillow !== null && <img src={PILLOW_SPRITES[carryingPillow % PILLOW_SPRITES.length]} alt="Carried pillow" draggable={false} className="pointer-events-none absolute left-1/2 top-[38%] w-[70%] -translate-x-1/2 object-contain [image-rendering:pixelated] drop-shadow-[0_2px_1px_rgba(0,0,0,0.5)]"/>}</div>
    {nurseObstructed&&!gooseWorld?.exiting&&<div role="status" className="pointer-events-none absolute z-[85] -translate-x-1/2 -translate-y-full" style={{left:`${nurse.x*100}%`,top:`${nurse.y*100}%`,marginTop:'-70px'}}><span className="pixel-count block border-2 border-border bg-card px-2 py-1 text-center text-xs font-black text-card-foreground"><span aria-hidden="true" className="block text-xl">! 💦</span>{nurseAction==='interact'?'SHOO!':'BLOCKED!'}</span></div>}
  </div>;
}
