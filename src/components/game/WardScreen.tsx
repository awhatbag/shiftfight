import { useLater } from "@/hooks/use-later";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ABILITY_TOKENS, nextTokenDrop } from "@/game/abilityTokens";
import type { SpecialId } from "@/game/nurseAbilities";
import { NURSE_COLLECTIBLES } from "@/game/nurseCollectibles";
import type { FloorAbilityToken } from "./AbilityTokenLayer";
import { NurseCollectibleImage } from "./NurseCollectibleImage";
import { cn } from "@/lib/utils";
import type { BedState } from "./Bed";
import { pickPatientSprites } from "@/game/patientBeds";
import type { NurseAction, NurseDirection } from "./Nurse";
import type { PlayerCharacter } from "@/game/character";
import { BED_ARRIVAL, BED_SLOTS, DOOR_POINT, STATION, STATION_CHAIRS, msPerUnit, routeTo, stationChairInWard, type Point } from "@/game/wardNav";
import { doorPhase, holdDoor, releaseDoor } from "@/game/wardDoor";
import { pickStaffCall, releaseInterruptedStaffCall, staffCallInterrupted } from "@/game/staffDispatch";

const STAFF_DOOR: Point = DOOR_POINT; // top double doors
import type { ActiveEvent, Banner, CatastrophePhase, RewardCallout, RollingHazard, StaffRuntime } from "./wardTypes";
import { loadEastWestCollisionMap, eastWestCollisionAt } from "@/game/eastWestCollision";
import { rollingHazardPosition } from "./rollingHazardMotion";
import { WardHud } from "./WardHud";
import { WardScene } from "./WardScene";
import { WardCamera } from "./WardCamera";
import { Button } from "@/components/ui/button";
import { isGooseEvent } from "@/game/gooseProblems";
import { isPillowEvent, PILLOW_GIVE_TEXT } from "@/game/pillowProblems";
import { PILLOW_LIFE_MS, PILLOW_SPRITES, type FloorPillow } from "./PillowLayer";
import { blockingGoose, gooseNeedsDoor, newGooseWorld, shooGoose, startGooseExit, stepGooseWorld, type GooseWorld } from "@/game/gooseRuntime";
import type { DonPose } from "./DonSprite";
import { PatientActionPanel } from "./PatientActionPanel";
import { CatastropheConclusion, CatastropheIntro, EndCountdown, MiniOfferOverlay, PauseOverlay, ReadyCue, RewardCalloutOverlay, SettingsOverlay, ShiftBriefing, TutorialOverlay } from "./WardOverlays";
import { miniGameByKey, randomMiniGameKey } from "@/game/minigames";
import { MiniGameIntro } from "./MiniGameIntro";
import { onDevCommand, reportDevInfo } from "@/game/dev";
import { NO_EFFECTS, type Effects } from "@/game/gear";
import { shiftTitle } from "@/game/shifts";
import {
  buzz,
  playBad,
  playCallBell,
  playGood,
  playEquip,
  playForwardClick,
  playRoundBells,
  playWhistle,
  primeAudio,
  playPillowPop, playGooseHonk, playGooseArrival, playGooseAttack, playGooseShoo, playGooseExit, stopGooseHonks,
} from "@/lib/sfx";
import { isMusicOn, nextWardSong, pauseMusic, playMusic, resumeMusic, stopMusic, subscribeMusic, toggleMusic } from "@/lib/music";
import {
  EVENTS,
  shuffledPatientNames,
  MAX_BEDS,
  SHIFT_MS,
  STAFF,
  STAFF_BEHAVIOUR,
  URGENCY_META,
  damageMult,
  levelConfig,
  payMult,
  randomPauseLine,
  rollOutcomes,
  rollQuirks,
  ttlMult,
  urgencyOf,
  type ActionKind,
  type EventDef,
  type Quirk,
  type Upgrades,
  nurseRank,
} from "@/game/config";
import {
  emptyCounters,
  evaluateObjectives,
  pickObjectives,
  type ShiftCounters,
  type ShiftObjective,
} from "@/game/objectives";
import {
  DON_LINES,
  DON_VISIT_MS,
  pickDonQuip,
  DON_QUIPS,
  donVisitChance,
} from "@/game/don";
import {
  CATASTROPHES,
  emptyTally,
  isCatastropheEvent,
  type CatastropheDef,
  type CatastropheOutcome,
  type CatastropheTally,
} from "@/game/catastrophes";

function shuffledActions(def: EventDef): ActionKind[] {
  const actions = Object.keys(def.options) as ActionKind[];
  for (let i = actions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = actions[i];
    const chosen = actions[j];
    if (current === undefined || chosen === undefined) continue;
    actions[i] = chosen;
    actions[j] = current;
  }
  return actions;
}

export type ShiftStats = {
  level: number;
  points: number;
  xp: number;
  helped: number;
  handled: number;
  mistakes: number;
  callBells: number;
  maxCombo: number;
  miniGames: number;
  staffAssists: number;
  steps: number;
  quirks: Quirk[];
  collapsed: boolean;
  /** ward health (0-100) left at the final whistle; feeds the DON review */
  finalStability?: number | undefined;
  objectives: ShiftObjective[];
  /** job security / DON inputs — reuse of the existing shift tracking */
  miniFailed: number;
  miniAbandoned: number;
  overdue: number;
  donVisited: boolean;
  donAnnoyed: number;
  /** outcome of a catastrophic event, when one ran this shift */
  catastrophe?: CatastropheOutcome | null;
  /** which catastrophe ran and whether the scheduler or Dev Mode started it */
  catastropheId?: string | undefined;
  catastropheSource?: "auto" | "dev" | undefined;
  /** shift-summary recap, filled for any registered catastrophe that concluded */
  catastropheSummary?: { name: string; outcome: CatastropheOutcome; title: string; line: string; tally: CatastropheTally } | undefined;
};


export function WardScreen({
  level,
  patientNames = [],
  upgrades,
  bedCount,

  staffBonus,
  staff,
  character,
  soundOn,
  hapticsOn,
  onToggleSound,
  onToggleAllAudio,
  onToggleHaptics,
  autoSaveOn,
  onToggleAutoSave,
  onEnd,
  onCatastropheComplete,
  ownedAbilities = [],
  onCollectAbility,
  onSave,
  onQuit,
  jobSecurity = 100,
  totalXp = 0,
  tutorial = false,
  onTutorialDone,
  scheduledCatastropheId = null,
  mods = NO_EFFECTS,
}: {
  level: number;
  /** roster locked in when the shift started — empty falls back to a fresh shuffle */
  patientNames?: string[];
  upgrades: Upgrades;

  bedCount: number;
  staffBonus: number;
  staff: string[];
  character: PlayerCharacter;
  soundOn: boolean;
  hapticsOn: boolean;
  onToggleSound: () => void;
  onToggleAllAudio: () => void;
  onToggleHaptics: () => void;
  autoSaveOn: boolean;
  onToggleAutoSave: () => void;
  onEnd: (s: ShiftStats) => void;
  onCatastropheComplete?: (id: string, source: "auto" | "dev") => void;
  /** abilities already owned; the rest drop as floor tokens from shift 10 */
  ownedAbilities?: readonly SpecialId[];
  onCollectAbility?: (id: SpecialId) => void;
  /** save progress locally from the in-shift menu */
  onSave?: () => void;
  /** leave the shift and go back to the title screen */
  onQuit?: () => void;
  /** persistent job security — drives DON visit odds and the final warning */
  jobSecurity?: number;
  /** cumulative XP, used only for the compact existing-rank display */
  totalXp?: number;
  /** show the first-shift walkthrough */
  tutorial?: boolean;
  onTutorialDone?: () => void;
  /** chosen by the shared scheduler at shift start; null = ordinary shift */
  scheduledCatastropheId?: string | null;
  /** combined gear / bed-upgrade / staff effects for this shift */
  mods?: Effects;
}) {
  const later = useLater();
  const story = shiftTitle(level);
  const [musicOn, setMusicOnState] = useState(isMusicOn);
  useEffect(() => {
    const unsub = subscribeMusic(setMusicOnState);
    return () => {
      unsub();
    };
  }, []);
  const cfg = useMemo(() => levelConfig(level), [level]);
  /** every bed the player owns is a live bed — purchased beds unlock immediately */
  const activeBeds = Math.max(1, bedCount);

  /** roster locked in when the shift started; fallback shuffle for safety */
  const shiftNames = useMemo(
    () => (patientNames.length ? patientNames : shuffledPatientNames(MAX_BEDS)),
    [patientNames],
  );

  // One supplied patient-bed sprite per occupied bed, picked to match each
  // roster name (male/female titles), reshuffled every shift.
  const shiftSprites = useMemo(
    () => pickPatientSprites(shiftNames),
    [shiftNames],
  );

  const beds: BedState[] = Array.from({ length: MAX_BEDS }, (_, i) => ({
    id: i,
    name: shiftNames[i] ?? `Bay ${i + 1}`,
    locked: i >= activeBeds,
    patientSprite: shiftSprites[i],
  }));




  /* ---------------- phases ---------------- */
  type Phase = "ready" | "play" | "ending";
  const [phase, setPhase] = useState<Phase>("ready");
  const [cue, setCue] = useState<string>("READY...");

  const [manualPause, setManualPause] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [events, setEvents] = useState<ActiveEvent[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [flash, setFlash] = useState<Record<number, "good" | "bad" | null>>({});
  const [banner, setBanner] = useState<Banner | null>(null);
  const [rewardCallout, setRewardCallout] = useState<RewardCallout | null>(null);
  const [combo, setCombo] = useState(0);
  const [stability, setStability] = useState(100);
  const stabilityRef = useRef(100);
  stabilityRef.current = stability;
  /** first-shift walkthrough: 0 intro card · 1 "tap a bay" hint · 2 scoring card · -1 done */
  const [tutStep, setTutStep] = useState(tutorial ? 0 : -1);
  const tutPause = tutorial && (tutStep === 0 || tutStep === 2);

  /* Level 3's self-contained catastrophic event. Normal ward events are
     suspended, never converted into admissions or moved between beds. */
  const [catastrophe, setCatastrophe] = useState<CatastropheDef>(CATASTROPHES[0]!);
  const catastropheRef = useRef<CatastropheDef>(CATASTROPHES[0]!);
  const [avocadoPhase, setAvocadoPhase] = useState<CatastrophePhase>(null);
  const [avocadoDevRequested, setAvocadoDevRequested] = useState<string | null>(null);
  const [avocados, setAvocados] = useState<RollingHazard[]>([]);
  const gooseWorld = useRef<GooseWorld | null>(null);
  const gooseDoor = useRef(Symbol("goose-flock"));
  const [blockedGoose, setBlockedGoose] = useState<number | null>(null);
  const gooseArrivalHonked = useRef(false);
  const gooseHonkT = useRef(0);
  const avocadoStarted = useRef(false);
  const avocadoStartT = useRef(0);
  const avocadoTriggerT = useRef(12_000 + Math.random() * 34_000);
  const avocadoNextSpawnT = useRef(0);
  const avocadoUid = useRef(1);
  const suspendedEvents = useRef<ActiveEvent[]>([]);
  /* Great Pillow Shortage: floor pillows, the one the nurse carries, pending respawns */
  const [pillows, setPillows] = useState<FloorPillow[]>([]);
  const pillowsRef = useRef<FloorPillow[]>([]);
  pillowsRef.current = pillows;
  const [carrying, setCarrying] = useState<number | null>(null);
  const carryingRef = useRef<number | null>(null);
  carryingRef.current = carrying;
  const [nurseStanding, setNurseStanding] = useState(false);
  const pillowTarget = useRef<number | null>(null);
  /* ability tokens: fall onto the floor one by one, the nurse walks over to collect */
  const [abilityTokens, setAbilityTokens] = useState<FloorAbilityToken[]>([]);
  const abilityTokensRef = useRef<FloorAbilityToken[]>([]);
  abilityTokensRef.current = abilityTokens;
  const tokensDropped = useRef<SpecialId[]>([]);
  const tokenTarget = useRef<number | null>(null);
  const tokenUid = useRef(1);
  const devTokenTurn = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const [flyingToken, setFlyingToken] = useState<{ key: number; id: SpecialId; left: number; top: number; size: number; dx: number; dy: number } | null>(null);
  const [abilityUnlock, setAbilityUnlock] = useState<{ key: number; id: SpecialId } | null>(null);
  const pillowPending = useRef<number[]>([]);
  const pillowUid = useRef(1);
  const nextPillowComplaintT = useRef(0);
  const avocadoPhaseRef = useRef<CatastrophePhase>(null);
  avocadoPhaseRef.current = avocadoPhase;
  /** temporary tally used only to grade the catastrophe */
  const avocadoTally = useRef<CatastropheTally>(emptyTally());
  const [avocadoResult, setAvocadoResult] = useState<
    { outcome: CatastropheOutcome; title: string; line: string } | null
  >(null);
  /** rotating label for the intro announcement's continue button */
  const [avocadoIntroLabel, setAvocadoIntroLabel] = useState(CATASTROPHES[0]!.defaultIntroLabel);

  /* mini-game state */
  const [miniOffer, setMiniOffer] = useState<null | {
    kind: string;
    bonus: number;
    lvl: number;
  }>(null);
  const [mini, setMini] = useState<null | { kind: string; lvl: number; ready: boolean }>(null);

  /* nurse */
  const wardRef = useRef<HTMLDivElement | null>(null);
  const actionPanelRef = useRef<HTMLDivElement | null>(null);
  const [nurse, setNurse] = useState<Point>({ ...STATION });
  const [walking, setWalking] = useState(false);
  const [nurseDirection, setNurseDirection] = useState<NurseDirection>("north");
  const [nurseAction, setNurseAction] = useState<NurseAction>("idle");
  const nurseRef = useRef<Point>({ ...STATION });
  const returning = useRef(false);
  const journey = useRef<Point[]>([]);
  const journeyBed = useRef<number | null>(null);
  const lastMoveT = useRef(0);
  const [atBed, setAtBed] = useState<number | null>(null);

  const stats = useRef<ShiftStats>({
    level,
    points: 0,
    xp: 0,
    helped: 0,
    handled: 0,
    mistakes: 0,
    callBells: 0,
    maxCombo: 0,
    miniGames: 0,
    staffAssists: 0,
    steps: 0,
    quirks: [],
    collapsed: false,
    objectives: [],
    miniFailed: 0,
    miniAbandoned: 0,
    overdue: 0,
    donVisited: false,
    donAnnoyed: 0,
  });
  const streak = useRef(0);
  /** last mini-game played, so the next one is always different */
  const lastMini = useRef<string | null>(null);
  const uid = useRef(1);
  const ended = useRef(false);
  const bannerId = useRef(1);
  const rewardCalloutId = useRef(1);
  const [, force] = useState(0);

  /* ---------------- the DON's ward visit ---------------- */
  const [don, setDonRaw] = useState<null | { line: string; pose: DonPose; key: number; leaving?: boolean }>(null);
  const donKey = useRef(0);
  const setDon = useCallback((v: null | { line: string; pose?: DonPose } | ((d: { line: string; pose: DonPose; key: number } | null) => { line: string; pose?: DonPose } | null)) => {
    setDonRaw((d) => { const n = typeof v === "function" ? v(d) : v; return n ? { line: n.line, pose: n.pose ?? "smug", key: ++donKey.current } : null; });
  }, []);
  const donOn = useRef(false);
  donOn.current = !!don && !don.leaving;
  const leaveDon = useCallback(() => {
    setDonRaw((d) => d ? { ...d, leaving: true, line: stats.current.donAnnoyed ? DON_LINES.leaveBad : DON_LINES.leaveOk } : null);
  }, []);
  const finishDonExit = useCallback(() => {
    setDonRaw((d) => d?.leaving ? null : d);
  }, []);
  const donScheduled = useRef(false);
  /** quips already used this shift, so he never repeats himself */
  const donUsed = useRef<Set<string>>(new Set());
  const donSay = useCallback((kind: keyof typeof DON_QUIPS, annoyed = false) => {
    if (!donOn.current) return;
    if (annoyed) stats.current.donAnnoyed++;
    const poses: Record<keyof typeof DON_QUIPS, DonPose[]> = { good: ["happy", "smug", "triumphant", "ecstatic"], struggling: ["stressed"], miniFail: ["disappointed", "angry"], overdue: ["point", "angry"], idle: ["smug"] };
    const opts = poses[kind];
    setDon({ line: pickDonQuip(kind, donUsed.current), pose: opts[Math.floor(Math.random() * opts.length)] ?? "smug" });
  }, [setDon]);

  /* ---------------- shift objectives ---------------- */
  const [briefing, setBriefing] = useState(true);
  const [objectives, setObjectives] = useState<ShiftObjective[]>(() =>
    pickObjectives(level, 3),
  );
  const counters = useRef<ShiftCounters>(emptyCounters());
  const objectivesRef = useRef<ShiftObjective[]>(objectives);
  objectivesRef.current = objectives;


  /* ---------------- staff runtime ---------------- */
  const staffRt = useRef<Record<string, StaffRuntime>>({});
  const staffPosRef = useRef<Record<string, Point>>({});
  const [staffPos, setStaffPos] = useState<Record<string, Point>>({});
  const [staffFlash, setStaffFlash] = useState<string | null>(null);
  const [pauseLine, setPauseLine] = useState(randomPauseLine());

  const staffHome = useCallback(
    (k: string): Point => {
      const i = Math.max(0, staff.indexOf(k));
      return stationChairInWard(Math.min(i + 1, STATION_CHAIRS.length - 1));
    },
    [staff],
  );

  /* hired staff walk in through the top double doors 2s after the shift starts, then sit at the station */
  const staffDoorIds = useRef<Record<string, symbol>>({});
  useEffect(() => {
    staff.forEach((k, order) => {
      if (!staffRt.current[k]) {
        staffRt.current[k] = {
          path: routeTo(staffHome(k), STAFF_DOOR),
          eventId: null,
          goingHome: true,
          cooldownUntil: 0,
          lastT: 0,
          enterAt: gameT.current + 2000 + order * 2200, // one at a time through the doors
          entering: true,
        };
        staffPosRef.current[k] = STAFF_DOOR;
      }
    });
    setStaffPos({ ...staffPosRef.current });
  }, [staff, staffHome]);
  useEffect(() => () => { for (const id of Object.values(staffDoorIds.current)) releaseDoor(id); }, []);


  const eventsRef = useRef<ActiveEvent[]>([]);
  eventsRef.current = events;

  /* reading a patient issue at the bedside slows the ward to ~30% until a response is chosen */
  const readingEvent = atBed !== null && selected === atBed ? events.find((e) => e.bed === atBed) : undefined;
  const rate =
    manualPause || settingsOpen || phase !== "play" || miniOffer || tutPause || avocadoPhase === "intro" || avocadoPhase === "wave" || avocadoPhase === "conclusion"
      ? 0
      : mini
        ? 1 / 3
        : readingEvent
          ? 0.3
          : 1;
  /* real-time moment the current issue became readable, for the speed bonus */
  const readStart = useRef<{ id: number; at: number } | null>(null);
  useEffect(() => {
    if (readingEvent && readStart.current?.id !== readingEvent.id) readStart.current = { id: readingEvent.id, at: performance.now() };
    if (!readingEvent) readStart.current = null;
  }, [readingEvent]);
  const rateRef = useRef(rate);
  rateRef.current = rate;

  /* ---------------- game clock ---------------- */
  const gameT = useRef(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(250, now - last);
      last = now;
      if (rateRef.current > 0) {
        gameT.current += dt * rateRef.current;
        setTick((t) => t + 1);
      }
    }, 70);
    return () => window.clearInterval(id);
  }, []);

  /* ---------------- start sequence ---------------- */
  useEffect(() => {
    if (briefing) return;
    primeAudio();
    playRoundBells();
    const t1 = window.setTimeout(() => setCue("SET..."), 800);
    const t2 = window.setTimeout(() => setCue("SHIFT FIGHT!"), 1600);
    const t3 = window.setTimeout(() => {
      setPhase("play");
      setCue("");
      /* the shift song only starts once the opening bells have rung out */
      nextWardSong();
      playMusic("ward");
    }, 2500);
    return () => [t1, t2, t3].forEach(window.clearTimeout);
  }, [briefing]);

  const say = useCallback((title: string, sub: string, good: boolean) => {
    const id = bannerId.current++;
    setBanner({ id, title, sub, good });
    later(() => setBanner((b) => (b && b.id === id ? null : b)), 1500);
  }, [later]);

  const celebrate = useCallback((title: string, kind: RewardCallout["kind"]) => {
    const id = rewardCalloutId.current++;
    setRewardCallout({ id, title, kind });
    later(() => setRewardCallout((current) => current?.id === id ? null : current), 1150);
  }, [later]);

  /** one countdown rule for every patient call, ordinary or catastrophe */
  const callTtl = (def: Parameters<typeof urgencyOf>[0], heat: number) =>
    def.ttl * ttlMult(upgrades) * mods.ttlMult * URGENCY_META[urgencyOf(def)].mult * cfg.timeMult * (1 - heat * 0.18);

  /* Catastrophe timers live outside React effect cleanup so that a phase
     change can never cancel the timer that ends the phase. */
  const avocadoTimers = useRef<number[]>([]);
  const scheduleAvocado = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    avocadoTimers.current.push(id);
  }, []);
  useEffect(
    () => () => {
      avocadoTimers.current.forEach(window.clearTimeout);
      avocadoTimers.current = [];
    },
    [],
  );

  /** one temporary avocado problem, using the normal patient problem shape.
      Catastrophe problems use the SAME countdown as ordinary problems on this
      level, including bed upgrades, gear and shift heat. */
  const makeAvocadoEvent = useCallback((bed: number): ActiveEvent => {
    const pool = catastropheRef.current.events;
    const def = pool[Math.floor(Math.random() * pool.length)] ?? pool[0];
    if (!def) throw new Error("Catastrophe has no patient problems registered");
    avocadoTally.current.generated += 1;
    const heat = Math.min(1, gameT.current / SHIFT_MS);
    const u = URGENCY_META[urgencyOf(def)];
    return {
      id: uid.current++,
      bed,
      def,
      born: gameT.current,
      ttl: callTtl(def, heat),
      scores: isGooseEvent(def) ? Object.fromEntries(Object.keys(def.options).map((key, index) => [key, key === def.correct ? 1 : index === 1 ? 0.5 : 0])) : rollOutcomes(def),
      actionOrder: shuffledActions(def),
    };
  }, [upgrades, mods, cfg]);


  const beginAvocadoAvalanche = useCallback((def: CatastropheDef) => {
    if (avocadoStarted.current || phase !== "play" || mini || miniOffer) return;
    avocadoStarted.current = true;
    catastropheRef.current = def;
    setCatastrophe(def);
    setSelected(null);
    setAvocadoIntroLabel(def.nextIntroLabel());
    setAvocadoPhase("intro");
  }, [mini, miniOffer, phase]);

  /* the announcement stays up until the player dismisses it */
  const startAvocadoAvalanche = useCallback(() => {
    if (avocadoPhaseRef.current !== "wave") return;
    setAvocadoPhase("active");
    suspendedEvents.current = eventsRef.current;
    avocadoTally.current = emptyTally();
    setEvents(Array.from({ length: activeBeds }, (_, bed) => makeAvocadoEvent(bed)));
    avocadoStartT.current = gameT.current;
    avocadoNextSpawnT.current = gameT.current;
    resumeMusic("ward");
    playCallBell();
    buzz(35);
  }, [activeBeds, makeAvocadoEvent]);

  /* after the intro: paused earthquake rumble before the avalanche begins.
     Everything freezes — characters, timers, bells — and the music cuts out. */
  const startAvocadoWave = useCallback(() => {
    if (avocadoPhaseRef.current !== "intro") return;
    if (catastropheRef.current.id === "pillow-shortage") {
      const now = gameT.current;
      suspendedEvents.current = eventsRef.current;
      avocadoTally.current = emptyTally();
      avocadoStartT.current = now;
      const bedsFree = Array.from({ length: activeBeds }, (_, b) => b).sort(() => Math.random() - 0.5).slice(0, 3);
      setEvents(bedsFree.map((b) => makeAvocadoEvent(b)));
      pillowPending.current = [];
      pillowTarget.current = null;
      setCarrying(null);
      setPillows([newPillow(now), newPillow(now), newPillow(now)]);
      playPillowPop();
      nextPillowComplaintT.current = now + 4000;
      setAvocadoPhase("active");
      playCallBell();
      return;
    }
    if (catastropheRef.current.id === "goosepocalypse") {
      avocadoTally.current = emptyTally();
      avocadoStartT.current = gameT.current;
      gooseWorld.current = newGooseWorld();
      gooseArrivalHonked.current = false;
      setAvocadoPhase("active");
      return;
    }
    setAvocadoPhase("wave");
    pauseMusic("ward");
    buzz([40, 60, 40, 80, 50, 90, 40]);
  }, [activeBeds, makeAvocadoEvent]);

  /* pillow spawning, timeouts and new pillow complaints (game clock, so pauses freeze it) */
  useEffect(() => {
    if (avocadoPhase !== "active" || catastropheRef.current.id !== "pillow-shortage" || rate === 0) return;
    const now = gameT.current;
    const before = pillowsRef.current;
    let list = before.filter((p) => now - p.born <= PILLOW_LIFE_MS);
    for (let i = list.length; i < before.length; i++) pillowPending.current.push(now + 1000 + Math.random() * 2000);
    const due = pillowPending.current.filter((t) => t <= now);
    pillowPending.current = pillowPending.current.filter((t) => t > now);
    let spawned = due.length;
    while (list.length + spawned < 2) spawned++;
    if (spawned) {
      list = [...list, ...Array.from({ length: spawned }, () => newPillow(now))];
      playPillowPop();
    }
    if (list.length !== before.length || spawned) setPillows(list);
    if (now >= nextPillowComplaintT.current) {
      nextPillowComplaintT.current = now + 3500 + Math.random() * 1500;
      const cur = eventsRef.current;
      const free = Array.from({ length: activeBeds }, (_, b) => b).filter((b) => !cur.some((e) => e.bed === b));
      const bed = free[Math.floor(Math.random() * free.length)];
      if (cur.length < 4 && bed !== undefined) {
        setEvents((c) => [...c, makeAvocadoEvent(bed)]);
        playCallBell();
      }
    }
  }, [tick, avocadoPhase, rate, activeBeds, makeAvocadoEvent]);
  useEffect(() => {
    if (avocadoPhase !== "wave") return undefined;
    const id = window.setTimeout(startAvocadoAvalanche, 3200);
    return () => window.clearTimeout(id);
  }, [avocadoPhase, startAvocadoAvalanche]);

  /* Automatic availability follows each catastrophe's level and minimum
     remaining time. Dev Mode can invoke any registered catastrophe directly. */
  useEffect(() => {
    if (phase !== "play" || avocadoStarted.current) return;
    const requested = CATASTROPHES.find((c) => c.id === avocadoDevRequested);
    const auto = CATASTROPHES.filter((c) => c.id === scheduledCatastropheId).find(
      (c) => SHIFT_MS - gameT.current >= c.minRemainingMs && gameT.current >= avocadoTriggerT.current,
    );
    const def = requested ?? auto;
    if (def) {
      const wasIdle = !avocadoStarted.current;
      beginAvocadoAvalanche(def);
      if (wasIdle && avocadoStarted.current) {
        stats.current.catastropheId = def.id;
        stats.current.catastropheSource = requested ? "dev" : "auto";
      }
      setAvocadoDevRequested(null);
    }
  }, [tick, level, phase, avocadoDevRequested, beginAvocadoAvalanche, scheduledCatastropheId]);

  useEffect(() => {
    const offs = CATASTROPHES.map((c) => onDevCommand(c.devCommand, () => setAvocadoDevRequested(c.id)));
    return () => offs.forEach((off) => off());
  }, []);

  /* Dense opening wave, easing to a lighter stream. Movement remains a small
     positional effect rather than a physics system. */
  useEffect(() => {
    if (avocadoPhase !== "active" || catastropheRef.current.id !== "avocado-avalanche") return undefined;
    let cancelled = false;
    let interval: number | undefined;
    void loadEastWestCollisionMap().then((collisionMap) => {
      if (cancelled) return;
      const spawn = () => {
      if (rateRef.current === 0) return;
      const now = gameT.current;
      if (now < avocadoNextSpawnT.current) return;
      const progress = Math.min(1, (now - avocadoStartT.current) / catastropheRef.current.durationMs);
      const burst = progress < 0.08 ? 4 : progress < 0.3 ? 2 : 1;
      const created = Array.from({ length: burst }, () => {
        const y = 0.33 + Math.random() * 0.59;
        const diagonal = (Math.random() - 0.5) * 0.1;
        const speed = 7_000 + Math.random() * 5_000;
        const hazard: RollingHazard = {
          id: avocadoUid.current++,
          art: avocadoUid.current % 3,
          born: now,
          y,
          endY: Math.max(0.3, Math.min(0.96, y + diagonal)),
          size: 5.5 + Math.random() * 1.8,
          speed,
          hitX: null,
          hitY: null,
          hitAt: speed,
          spin: -1,
          stepMs: 85 + Math.floor(Math.random() * 45),
        };
        // About half of hazards sample their centre against the same map
        // future east-to-west objects can use.
        if (Math.random() < 0.5) {
        for (let age = 0; age <= speed; age += hazard.stepMs) {
          const position = rollingHazardPosition(hazard, age);
          if (eastWestCollisionAt(collisionMap, position.x, position.y)) {
            hazard.hitX = position.x;
            hazard.hitY = position.y;
            hazard.hitAt = age;
            break;
          }
        }
        }
        return hazard;
      });
      setAvocados((current) => {
        // Cull hazards that finished their roll or lingered after impact;
        // the render layer hides these, but keeping them in state grows the
        // array without bound during the 30s event.
        const live = current.filter((hazard) => {
          const age = now - hazard.born;
          if (hazard.hitX !== null && age >= hazard.hitAt) return age - hazard.hitAt <= 5_850;
          return age <= hazard.speed + 500;
        });
        return [...live, ...created];
      });
      avocadoNextSpawnT.current = now + 170 + progress * 720 + Math.random() * (180 + progress * 420);
    };
      interval = window.setInterval(spawn, 90);
    }).catch((error) => console.error("East-west collision map unavailable", error));
    return () => { cancelled = true; if (interval !== undefined) window.clearInterval(interval); };
  }, [avocadoPhase]);

  useEffect(() => {
    if (avocadoPhase !== "active") return;
    const def = catastropheRef.current;
    if (gameT.current - avocadoStartT.current < def.durationMs) return;
    if (def.id === "goosepocalypse") {
      /* the geese head for the doors while the results card is up; nothing freezes */
      if (gooseWorld.current) startGooseExit(gooseWorld.current);
      playGooseExit();
      setBlockedGoose(null);
    } else {
      setEvents(suspendedEvents.current.map((event) => ({ ...event, born: event.born + def.durationMs })));
      clearPillows();
      suspendedEvents.current = [];
    }
    setSelected(null);
    /* grade the catastrophe from the outcomes normal gameplay produced */
    const outcome = def.grade(avocadoTally.current);
    stats.current.catastrophe = outcome;
    stats.current.catastropheSummary = { name: def.intro.title, outcome, ...def.conclusion(outcome), tally: { ...avocadoTally.current } };
    onCatastropheComplete?.(def.id, stats.current.catastropheSource ?? "dev");
    setAvocadoResult({ ...stats.current.catastropheSummary });
    setAvocadoPhase("conclusion");
    /* the closing card waits for the player's "Continue shift" tap */
  }, [tick, avocadoPhase]);

  const finishCatastrophe = useCallback(() => {
    playForwardClick();
    setAvocadoPhase(null);
    setAvocados([]);
    clearPillows();
    gooseWorld.current = null;
    releaseDoor(gooseDoor.current);
    setBlockedGoose(null);
    stopGooseHonks();
    resumeMusic("ward");
    setAvocadoResult(null);
    setAvocadoDevRequested(null);
    avocadoTally.current = emptyTally();
  }, []);

  // Goose gameplay has its own bounded runtime; the shared clock and outcome flow stay authoritative.
  useEffect(() => {
    if (catastrophe.id !== "goosepocalypse" || (avocadoPhase !== "active" && avocadoPhase !== "conclusion")) return;
    let last = performance.now();
    let lastGame = gameT.current;
    const id = window.setInterval(() => {
      const w = gooseWorld.current;
      if (!w) return;
      const realNow = performance.now();
      /* during the results card the geese keep leaving on a real-time clock */
      const dt = avocadoPhase === "conclusion" ? Math.min(100, realNow - last) : gameT.current - lastGame;
      last = realNow; lastGame = gameT.current;
      if (gooseNeedsDoor(w)) holdDoor(gooseDoor.current); else releaseDoor(gooseDoor.current);
      if (dt <= 0) return;
      const busy = eventsRef.current.map(e => e.bed);
      const before = w.geese.map(g => g.mode);
      const attacks = stepGooseWorld(w, dt, beds.filter(b => !b.locked).map(b => b.id), busy, doorPhase() === "open");
      if (!w.exiting) {
        if (!gooseArrivalHonked.current && w.geese.some((g, i) => before[i] === "waiting" && g.mode !== "waiting")) { gooseArrivalHonked.current = true; gooseHonkT.current = realNow + 1500; playGooseArrival(); }
        else if (realNow >= gooseHonkT.current && w.geese.some((g, i) => g.mode === "honk" && before[i] !== "honk")) { gooseHonkT.current = realNow + 700; playGooseHonk(); }
      }
      if (attacks.length) {
        playGooseAttack();
        const created = attacks.filter(bed => !eventsRef.current.some(e => e.bed === bed)).map(makeAvocadoEvent);
        eventsRef.current = [...eventsRef.current, ...created];
        setEvents(eventsRef.current);
        if (created.length) playCallBell();
      }
      force(n => n + 1);
    }, 70);
    return () => window.clearInterval(id);
  }, [avocadoPhase, catastrophe.id, activeBeds, makeAvocadoEvent]);
  useEffect(() => () => releaseDoor(gooseDoor.current), []);

  /** re-check the shift objectives and pay out any that just completed */
  const checkObjectives = useCallback(() => {
    counters.current.points = stats.current.points;
    const { objectives: next, completed } = evaluateObjectives(
      objectivesRef.current,
      counters.current,
    );
    if (!completed.length) return;
    objectivesRef.current = next;
    setObjectives(next);
    for (const o of completed) {
      if (o.reward.type === "points") stats.current.points += o.reward.amount;
      else stats.current.xp += o.reward.amount;
    }
    const first = completed[0]!;
    say(
      "CHALLENGE COMPLETE!",
      `${first.label} · +${first.reward.amount} ${
        first.reward.type === "points" ? "wages" : "Career XP"
      }`,
      true,
    );
  }, [say]);

  const finish = useCallback(
    (collapsed: boolean) => {
      if (ended.current) return;
      ended.current = true;
      stats.current.collapsed = collapsed;
      stats.current.finalStability = collapsed ? 0 : stabilityRef.current;
      stats.current.quirks = rollQuirks(3);
      stats.current.points = Math.max(
        0,
        stats.current.points +
          Math.round(stats.current.quirks.reduce((a, q) => a + q.pts, 0) * 0.3),
      );
      stats.current.objectives = objectivesRef.current;
      /* clear the shift song so the end-of-shift whistle plays on its own */
      stopMusic("ward");
      if (collapsed) playWhistle();
      onEnd({ ...stats.current });
    },
    [onEnd],
  );


  const elapsed = Math.min(SHIFT_MS, gameT.current);
  const shiftLeft = Math.max(0, 1 - elapsed / SHIFT_MS);
  const secondsLeft = Math.max(0, Math.ceil((SHIFT_MS - elapsed) / 1000));

  /* ---------------- ending sequence (synced to the real timer) ---------------- */
  const endCountValue =
    phase === "play" && secondsLeft > 0 && secondsLeft <= 3 ? secondsLeft : null;

  useEffect(() => {
    if (phase !== "play") return;
    if (elapsed < SHIFT_MS) return;
    setPhase("ending");
  }, [phase, elapsed]);

  /* guaranteed bonus rounds at set points in the shift (waits until the nurse is free) */
  const miniMilestones = useRef(0);
  /** shift time when the last bonus round ended or was skipped (20s cooldown) */
  const lastMiniEnd = useRef<number | null>(null);
  function offerMini() {
    if (mini || miniOffer || avocadoPhaseRef.current) return;
    if (lastMiniEnd.current !== null && elapsed - lastMiniEnd.current < 20000) return;
    const n = stats.current.miniGames;
    const lvl = Math.min(9, Math.floor(n / 2) + Math.floor(level / 3));
    setMiniOffer({
      kind: randomMiniGameKey(lastMini.current),
      bonus: Math.round((120 + lvl * 40 + level * 15) * mods.miniMult),
      lvl,
    });
  }
  useEffect(() => {
    if (phase !== "play" || mini || miniOffer || avocadoPhaseRef.current || atBed !== null) return;
    const marks = [0.3, 0.65];
    const next = marks[miniMilestones.current];
    if (next === undefined || elapsed < SHIFT_MS * next || SHIFT_MS - elapsed < 8000) return;
    miniMilestones.current++;
    offerMini();
  });

  useEffect(() => {
    if (stability <= 0 && phase === "play") {
      stats.current.collapsed = true;
      setPhase("ending");
    }
    return undefined;
  }, [stability, phase]);

  useEffect(() => {
    if (phase !== "ending") return undefined;
    if (!stats.current.collapsed) {
      /* whistle blows the moment "Time's up!" appears */
      stopMusic("ward");
      playWhistle();
    }
    const t = window.setTimeout(() => finish(stats.current.collapsed), stats.current.collapsed ? 450 : 1100);
    return () => window.clearTimeout(t);
  }, [phase, finish]);


  /* ---------------- spawner ---------------- */
  useEffect(() => {
    if (rate === 0 || avocadoPhase === "active") return;
    const spawnOne = (force: boolean) => {
      const heat = Math.min(1, gameT.current / SHIFT_MS);
      const cur = eventsRef.current;
      if (cur.length >= Math.min(cfg.maxEvents, activeBeds)) return;
      const free = Array.from({ length: activeBeds }, (_, i) => i).filter(
        (b) => !cur.some((ev) => ev.bed === b),
      );
      if (!free.length) return;
      if (!force && Math.random() > cfg.spawnChance * (0.7 + heat * 0.5)) return;
      const bed = free[Math.floor(Math.random() * free.length)]!;

      // pick a severity band first, so urgent/critical show up even early on
      const w = cfg.sevWeights;
      const total = w[0] + w[1] + w[2];
      let roll = Math.random() * total;
      let sev: 1 | 2 | 3 = 1;
      if (roll > w[0]) sev = 2;
      roll -= w[0];
      if (roll > w[1]) sev = 3;
      /** bed upgrades / gear can quieten the silly routine bells */
      if (sev === 1 && mods.sillyMult < 1 && Math.random() > mods.sillyMult) return;
      /** chattier kit / staff turn some calls into extra routine bells instead */
      if (sev > 1 && mods.sillyMult > 1 && Math.random() < mods.sillyMult - 1) sev = 1;
      const pool = EVENTS.filter((ev) => ev.severity === sev);
      const def = pool[Math.floor(Math.random() * pool.length)]!;
      const u = URGENCY_META[urgencyOf(def)];
      const ev: ActiveEvent = {
        id: uid.current++,
        bed,
        def,
        born: gameT.current,
        scores: rollOutcomes(def),
        actionOrder: shuffledActions(def),
        ttl: callTtl(def, heat),
      };
      // every new patient call rings the bell
      playCallBell();
      setEvents((c) => [...c, ev]);
    };
    const id = window.setInterval(() => spawnOne(false), 1200);
    const offDev = onDevCommand("spawnEvent", () => spawnOne(true));
    return () => {
      window.clearInterval(id);
      offDev();
    };
  }, [rate, activeBeds, cfg, upgrades, mods, avocadoPhase]);

  /* ---------------- dev info ---------------- */
  useEffect(() => {
    reportDevInfo({ activeEvents: events.length, inShift: true });
    return () => reportDevInfo({ activeEvents: 0, inShift: false });
  }, [events.length]);

  /* ---------------- expiry ---------------- */
  useEffect(() => {
    if (rate === 0 || ended.current) return;
    const expired = events.filter((e) => gameT.current - e.born > e.ttl);
    if (!expired.length) return;
    setEvents((cur) => cur.filter((e) => !expired.some((x) => x.id === e.id)));
    let dmg = 0;
    for (const e of expired) {
      dmg +=
        (5 + e.def.severity * 5) * damageMult(upgrades) * mods.damageMult * cfg.damage;
      stats.current.mistakes++;
      stats.current.overdue++;
      /* timeouts behave exactly as before; they are only also tallied */
      if (isCatastropheEvent(e.def)) {
        avocadoTally.current.missed++;
        if (avocadoPhaseRef.current === "active" && catastropheRef.current.id === "avocado-avalanche") {
          const bed = e.bed;
          scheduleAvocado(() => {
            if (avocadoPhaseRef.current !== "active") return;
            setEvents((cur) =>
              cur.some((x) => x.bed === bed) ? cur : [...cur, makeAvocadoEvent(bed)],
            );
          }, catastropheRef.current.respawnMs);
        }
      }
      say("TOO SLOW", e.def.fail, false);
    }
    if (dmg) {
      playBad();
      setCombo(0);
      streak.current = 0;
      setStability((s) => Math.max(0, s - dmg));
    }
    donSay("overdue", true);
    if (selected !== null && expired.some((e) => e.bed === selected)) setSelected(null);
  }, [tick, rate, events, upgrades, cfg, selected, say, donSay]);

  /* ---------------- DON visit scheduling ---------------- */
  useEffect(() => {
    if (phase !== "play" || donScheduled.current) return undefined;
    donScheduled.current = true;
    if (Math.random() > donVisitChance(jobSecurity)) return undefined;
    const delay = 10000 + Math.random() * 22000;
    const t1 = window.setTimeout(() => {
      stats.current.donVisited = true;
      setDon({ line: DON_LINES.arrive, pose: "point" });
      playCallBell();
      buzz(30);
      say(DON_LINES.arrive, DON_LINES.arriveSub, false);
      later(() => setDon((d) => (d ? { line: pickDonQuip("idle", donUsed.current) } : d)), 2600);
    }, delay);
    const t2 = window.setTimeout(() => {
      leaveDon();
      say(
        "THE DON LEAVES",
        stats.current.donAnnoyed ? DON_LINES.leaveBad : DON_LINES.leaveOk,
        !stats.current.donAnnoyed,
      );
    }, delay + DON_VISIT_MS);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [phase, jobSecurity, say, leaveDon]);

  /* dev tools: summon the DON on demand */
  useEffect(() => {
    let leave = 0;
    let settle = 0;
    const off = onDevCommand("donVisit", () => {
      stats.current.donVisited = true;
      setDon({ line: DON_LINES.arrive, pose: "point" });
      playCallBell();
      buzz(30);
      say(DON_LINES.arrive, DON_LINES.arriveSub, false);
      window.clearTimeout(settle);
      window.clearTimeout(leave);
      settle = window.setTimeout(() => setDon((d) => (d ? { line: pickDonQuip("idle", donUsed.current) } : d)), 2600);
      leave = window.setTimeout(() => {
        leaveDon();
        say(
          "THE DON LEAVES",
          stats.current.donAnnoyed ? DON_LINES.leaveBad : DON_LINES.leaveOk,
          !stats.current.donAnnoyed,
        );
      }, DON_VISIT_MS);
    });
    return () => {
      off();
      window.clearTimeout(settle);
      window.clearTimeout(leave);
    };
  }, [say, leaveDon]);

  const selectedEvent = events.find((e) => e.bed === selected);
  const nurseHereBed = atBed;

  /* ---------------- ability tokens ---------------- */
  useEffect(() => {
    if (phase !== "play" || avocadoPhase !== null || rate === 0) return;
    const id = nextTokenDrop(level, ownedAbilities, tokensDropped.current, gameT.current);
    if (!id) return;
    tokensDropped.current = [...tokensDropped.current, id];
    dropAbilityToken(id, false);
  }, [tick]);

  useEffect(() => onDevCommand("dropAbilityToken", () => {
    const item = NURSE_COLLECTIBLES[devTokenTurn.current++ % NURSE_COLLECTIBLES.length]!;
    dropAbilityToken(item.id, true);
  }), []);

  /* ---------------- movement ---------------- */

  const walkTo = useCallback(
    (dest: Point, bed: number | null, slow = false) => {
      returning.current = slow;
      setAtBed(null);
      setNurseStanding(false);
      journey.current = routeTo(dest, nurseRef.current);
      journeyBed.current = bed;
      if (!journey.current.length) {
        // already at the destination — arrive immediately instead of a phantom walk
        journeyBed.current = null;
        setNurseAction("idle");
        setWalking(false);
        setAtBed(bed);
        return;
      }
      lastMoveT.current = gameT.current;
      setWalking(true);
    },
    [],
  );

  useEffect(() => {
    if (rate === 0 || !journey.current.length) return;
    const targetAhead = journey.current[0];
    const blocker = targetAhead ? blockingGoose(gooseWorld.current, nurseRef.current, targetAhead) : undefined;
    if (blocker) {
      lastMoveT.current = gameT.current;
      if (gooseWorld.current) gooseWorld.current.heldGoose = blocker.id;
      setBlockedGoose(blocker.id);
      setWalking(true);
      setNurseAction(blocker.shooBy === "nurse" ? "interact" : "idle");
      return;
    }
    if (gooseWorld.current) gooseWorld.current.heldGoose = null;
    if (blockedGoose !== null) { setBlockedGoose(null); setWalking(true); lastMoveT.current = gameT.current; }
    let remaining =
      (gameT.current - lastMoveT.current) /
      (msPerUnit(upgrades) * mods.travelMult * (returning.current ? 1.9 : 1));
    lastMoveT.current = gameT.current;
    let current = nurseRef.current;
    while (remaining > 0 && journey.current.length) {
      const target = journey.current[0];
      if (!target) break;
      const dx = target.x - current.x;
      const dy = target.y - current.y;
      if (Math.abs(dx) > Math.abs(dy)) setNurseDirection(dx < 0 ? "west" : "east");
      else if (Math.abs(dy) > 0.001) setNurseDirection(dy < 0 ? "north" : "south");
      setNurseAction(returning.current ? "walk" : upgrades.speed >= 3 ? "run" : "walk");
      const distance = Math.hypot(dx * 0.8, dy);
      if (distance <= remaining) {
        current = target;
        journey.current.shift();
        remaining -= distance;
      } else {
        const ratio = remaining / distance;
        current = { x: current.x + dx * ratio, y: current.y + dy * ratio };
        remaining = 0;
      }
    }
    nurseRef.current = current;
    setNurse(current);
    stats.current.steps++;
    if (!journey.current.length) {
      setWalking(false);
      setNurseAction(journeyBed.current === null && pillowTarget.current === null && tokenTarget.current === null ? "sit" : "idle");
      if (pillowTarget.current !== null) collectPillow();
      if (tokenTarget.current !== null) collectFloorToken();
      setAtBed(journeyBed.current);
      journeyBed.current = null;
    }
  }, [tick, rate, upgrades]);

  /* ---------------- staff: walk, work, return ---------------- */
  const isRed = useCallback((e: ActiveEvent) => {
    const left = 1 - (gameT.current - e.born) / e.ttl;
    return urgencyOf(e.def) === "critical" || left < 0.4;
  }, []);
  const redAlert = events.some(isRed);

  const dispatchStaff = useCallback(
    (key: string, ev: ActiveEvent) => {
      const rt = staffRt.current[key];
      if (!rt) return;
      const destination = BED_ARRIVAL[ev.bed] ?? BED_SLOTS[ev.bed];
      if (!destination) return;
      rt.eventId = ev.id;
      rt.goingHome = false;
      rt.attendUntil = undefined;
      rt.lastT = gameT.current;
      rt.path = routeTo(destination, staffPosRef.current[key] ?? staffHome(key));
    },
    [routeTo, staffHome],
  );

  useEffect(() => {
    if (rate === 0 || !staff.length) return;
    const now = gameT.current;
    let moved = false;
    // React removals commit after this loop; don't reassign a just-resolved call.
    const resolved = new Set<number>();
    for (const key of staff) {
      const b = STAFF_BEHAVIOUR[key];
      const rt = staffRt.current[key];
      if (!b || !rt) continue;

      if (rt.reactionUntil !== undefined && now < rt.reactionUntil) { rt.lastT = now; continue; }
      rt.reactionUntil = undefined;
      rt.reactionStarted = undefined;
      // Cancelled care can be reassigned even on the way back to the station.
      if (rt.eventId === null && !rt.entering && (!rt.path.length || rt.goingHome)) {
        const target = now >= rt.cooldownUntil
          ? pickStaffCall(key, events, staffRt.current, now, "auto", resolved)
          : undefined;
        if (target) dispatchStaff(key, target);
      }

      if (rt.enterAt !== undefined) {
        if (now < rt.enterAt) { rt.lastT = now; continue; }
        const id = (staffDoorIds.current[key] ??= Symbol(key));
        holdDoor(id);
        if (doorPhase() !== "open") { rt.lastT = now; continue; }
        rt.enterAt = undefined;
        moved = true;
      }
      const doorId = staffDoorIds.current[key];
      if (doorId && (staffPosRef.current[key]?.y ?? 1) > 0.2) releaseDoor(doorId);

      // A colleague or the player answered: redirect from this exact floor position.
      if (staffCallInterrupted(rt, events, resolved)) {
        releaseInterruptedStaffCall(rt);
        const replacement = pickStaffCall(key, events, staffRt.current, now, "retarget", resolved);
        if (replacement) {
          dispatchStaff(key, replacement);
        } else {
          rt.goingHome = true;
          rt.path = routeTo(staffHome(key), staffPosRef.current[key] ?? staffHome(key));
        }
        moved = true;
      }
      if (rt.attendUntil !== undefined) {
        if (now < rt.attendUntil) {
          // freeze this bed's call timer while staff are at the bedside
          const dt = now - rt.lastT;
          const id = rt.eventId;
          if (dt > 0 && id !== null) setEvents((c) => c.map((e) => (e.id === id ? { ...e, born: e.born + dt } : e)));
          rt.lastT = now;
          continue;
        }
      } else if (!rt.path.length && rt.eventId !== null) {
        // just reached the bedside: attend the patient briefly before resolving
        rt.attendUntil = now + 2000;
        rt.lastT = now;
        moved = true;
        continue;
      }
      if (!rt.path.length && rt.attendUntil === undefined) continue;
      const ahead = rt.path[0];
      const blocker = ahead ? blockingGoose(gooseWorld.current, staffPosRef.current[key] ?? staffHome(key), ahead) : undefined;
      if (blocker) { if (gooseWorld.current && !blocker.shooBy && shooGoose(gooseWorld.current, blocker.id, key)) playGooseShoo(); rt.lastT = now; continue; }
      let remaining = (now - rt.lastT) / (msPerUnit(upgrades) * (rt.entering ? 4 : 3.2));
      rt.lastT = now;
      let cur = staffPosRef.current[key] ?? staffHome(key);
      while (remaining > 0 && rt.path.length) {
        const t = rt.path[0];
        if (!t) break;
        const dx = t.x - cur.x;
        const dy = t.y - cur.y;
        const d = Math.hypot(dx * 0.8, dy) || 0.0001;
        if (d <= remaining) {
          cur = t;
          rt.path.shift();
          remaining -= d;
        } else {
          const r = remaining / d;
          cur = { x: cur.x + dx * r, y: cur.y + dy * r };
          remaining = 0;
        }
      }
      staffPosRef.current[key] = cur;
      moved = true;

      if (!rt.path.length) {
        if (rt.goingHome) {
          rt.goingHome = false;
          rt.entering = false;
          continue;
        }
        if (rt.attendUntil === undefined && rt.eventId !== null) {
          // arrived this tick: stay at the bedside before resolving
          rt.attendUntil = now + 2000;
          continue;
        }
        rt.attendUntil = undefined;
        const evId = rt.eventId;
        rt.eventId = null;
        rt.cooldownUntil = now + b.cooldownMs;
        const target = events.find((e) => e.id === evId);
        if (target) {
          resolved.add(target.id);
          if (key === "charge") {
            rt.completedJobs = (rt.completedJobs ?? 0) + 1;
            rt.reactionStarted = now;
            rt.reactionUntil = now + 1014;
          }
          setEvents((c) => c.filter((e) => e.id !== target.id));
          const gain = Math.round(8 * target.def.severity * payMult(upgrades, staffBonus));
          stats.current.points += gain;
          stats.current.handled++;
          stats.current.staffAssists++;
          stats.current.xp += 2;
          if (target.def.callBell) stats.current.callBells++;
          if (isGooseEvent(target.def) && avocadoPhaseRef.current === "active") avocadoTally.current.best++;
          setStability((s) => Math.min(100, s + 2));
          setStaffFlash(key);
          later(() => setStaffFlash((s) => (s === key ? null : s)), 900);
          say("TEAMWORK", `${b.line} +${gain}`, true);
          force((n) => n + 1);
        }
        rt.goingHome = true;
        rt.lastT = now;
        rt.path = routeTo(staffHome(key), cur);
      }
    }
    if (moved) setStaffPos({ ...staffPosRef.current });
  }, [
    tick,
    rate,
    staff,
    events,
    upgrades,
    staffBonus,
    say,
    isRed,
    dispatchStaff,
    routeTo,
    staffHome,
  ]);

  /** manual assignment: tap a staff member to send them to the worst bay */
  function tapStaff(key: string) {
    if (rate === 0) return;
    const rt = staffRt.current[key];
    const info = STAFF.find((s) => s.key === key);
    if (!rt) return;
    if (rt.path.length || rt.eventId !== null) {
      say("ON IT", `${info?.name ?? "Staff"} is already going`, true);
      return;
    }
    const pick = pickStaffCall(key, events, staffRt.current, gameT.current, "manual");
    if (!pick) {
      say("STANDING BY", `${info?.name ?? "Staff"} can't take those`, true);
      return;
    }
    buzz(10);
    rt.cooldownUntil = 0;
    dispatchStaff(key, pick);
    say("DELEGATED", `${info?.name ?? "Staff"} → ${beds[pick.bed]?.name}`, true);
  }



  /** a random spot on the walkable network (never inside beds, walls or furniture) */
  function floorSpot(taken: Point[]): Point {
    for (let tries = 0; tries < 12; tries++) {
      const a = BED_ARRIVAL[Math.floor(Math.random() * BED_ARRIVAL.length)]!;
      const b = BED_ARRIVAL[Math.floor(Math.random() * BED_ARRIVAL.length)]!;
      const path = [a, ...routeTo(b, a)];
      const i = Math.floor(Math.random() * Math.max(1, path.length - 1));
      const p = path[i]!, q = path[i + 1] ?? p, t = Math.random();
      const c = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
      if (c.y < 0.34 || c.y > 0.95) continue;
      if (taken.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < 0.06)) continue;
      return c;
    }
    return BED_ARRIVAL[0]!;
  }

  function newPillow(now: number): FloorPillow {
    const spot = floorSpot(pillowsRef.current);
    return { id: pillowUid.current++, x: spot.x, y: spot.y, born: now, art: Math.floor(Math.random() * PILLOW_SPRITES.length) };
  }

  function dropAbilityToken(id: SpecialId, dev: boolean) {
    const spot = floorSpot([...abilityTokensRef.current, ...pillowsRef.current, nurseRef.current]);
    setAbilityTokens((current) => [...current, { uid: tokenUid.current++, id, x: spot.x, y: spot.y, born: gameT.current, dev }]);
    playPillowPop();
  }

  function tapAbilityToken(uid: number) {
    if (rate === 0) return;
    primeAudio();
    const token = abilityTokensRef.current.find((t) => t.uid === uid);
    if (!token) return;
    buzz(10);
    setSelected(null);
    pillowTarget.current = null;
    walkTo({ x: token.x, y: token.y }, null);
    tokenTarget.current = uid;
    if (!journey.current.length) collectFloorToken();
  }

  /** the nurse has reached the token: bank it now, then fly it to the points tally */
  function collectFloorToken() {
    const uid = tokenTarget.current;
    tokenTarget.current = null;
    setNurseStanding(true);
    const token = abilityTokensRef.current.find((t) => t.uid === uid);
    if (!token) return;
    const root = rootRef.current?.getBoundingClientRect();
    const from = rootRef.current?.querySelector(`[data-ability-token-coin="${token.uid}"]`)?.getBoundingClientRect();
    const to = rootRef.current?.querySelector("[data-points-target]")?.getBoundingClientRect();
    setAbilityTokens((current) => current.filter((t) => t.uid !== token.uid));
    if (!token.dev) onCollectAbility?.(token.id);
    playEquip();
    const key = token.uid;
    const reveal = () => {
      setFlyingToken((current) => (current?.key === key ? null : current));
      setAbilityUnlock({ key, id: token.id });
      playGood();
      buzz([20, 60, 20]);
      later(() => setAbilityUnlock((current) => (current?.key === key ? null : current)), ABILITY_TOKENS.unlockMs);
    };
    if (!root || !from || !to) { reveal(); return; }
    setFlyingToken({
      key, id: token.id, left: from.left - root.left, top: from.top - root.top, size: from.width,
      dx: to.left + to.width / 2 - (from.left + from.width / 2), dy: to.top + to.height / 2 - (from.top + from.height / 2),
    });
    later(reveal, ABILITY_TOKENS.flyMs);
  }

  function clearPillows() {
    setPillows([]);
    setCarrying(null);
    pillowTarget.current = null;
    pillowPending.current = [];
  }

  function collectPillow() {
    const id = pillowTarget.current;
    pillowTarget.current = null;
    setNurseStanding(true);
    const p = pillowsRef.current.find((x) => x.id === id);
    if (!p || gameT.current - p.born > PILLOW_LIFE_MS || carryingRef.current !== null) {
      say("TOO LATE", "That pillow has vanished", false);
      return;
    }
    setPillows((c) => c.filter((x) => x.id !== p.id));
    pillowPending.current.push(gameT.current + 1000 + Math.random() * 2000);
    setCarrying(p.art);
    carryingRef.current = p.art;
    buzz(15);
    say("PILLOW GET!", "Tap a patient who needs a pillow", true);
  }

  function tapPillow(id: number) {
    if (rate === 0) return;
    primeAudio();
    if (carryingRef.current !== null) {
      say("HANDS FULL", "You can only carry one pillow", false);
      return;
    }
    const p = pillowsRef.current.find((x) => x.id === id);
    if (!p) return;
    buzz(10);
    setSelected(null);
    tokenTarget.current = null;
    walkTo({ x: p.x, y: p.y }, null);
    pillowTarget.current = id;
    if (!journey.current.length) collectPillow();
  }

  function tapBed(bed: number) {
    if (rate === 0 || beds[bed]?.locked) return;
    pillowTarget.current = null;
    tokenTarget.current = null;
    primeAudio();
    buzz(10);
    if (tutStep === 1) setTutStep(2);
    setSelected(bed);
    // nurse already standing at this bed — open the problem straight away, no phantom walk
    if (atBed === bed) return;
    walkTo(BED_ARRIVAL[bed] ?? BED_SLOTS[bed]!, bed);


  }

  function goStation() {
    if (rate === 0) return;
    setSelected(null);
    pillowTarget.current = null;
    tokenTarget.current = null;
    walkTo(STATION, null);
  }

  /* ---------------- actions ---------------- */
  function doAction(action: ActionKind) {
    const ev = selectedEvent;
    if (!ev || rate === 0 || nurseHereBed !== ev.bed) return;
    /* pillow request: without a pillow, the nurse goes searching and the request stays open */
    if (isPillowEvent(ev.def) && action === ev.def.correct) {
      if (carryingRef.current === null) {
        setSelected(null);
        say("FIND A PILLOW", "Tap a pillow on the floor, then bring it back", true);
        return;
      }
      setCarrying(null);
      carryingRef.current = null;
    }
    setNurseAction(action === "ASSESS" ? "check" : "interact");
    later(() => setNurseAction("idle"), 620);
    if (tutStep >= 0) {
      setTutStep(-1);
      onTutorialDone?.();
    }
    const mult = ev.scores[action] ?? 0;
    const correct = mult === 1;
    setEvents((cur) => cur.filter((e) => e.id !== ev.id));
    setSelected(null);
    /* catastrophe tally only — normal scoring below is untouched */
    if (isCatastropheEvent(ev.def)) {
      if (correct) avocadoTally.current.best++;
      else if (mult > 0) avocadoTally.current.sortOf++;
      else avocadoTally.current.worst++;
      if (avocadoPhaseRef.current === "active" && catastropheRef.current.id === "avocado-avalanche") {
        const bed = ev.bed;
        scheduleAvocado(() => {
          if (avocadoPhaseRef.current !== "active") return;
          setEvents((cur) =>
            cur.some((x) => x.bed === bed) ? cur : [...cur, makeAvocadoEvent(bed)],
          );
        }, catastropheRef.current.respawnMs);
      }
    }
    setFlash((f) => ({ ...f, [ev.bed]: correct ? "good" : "bad" }));
    later(() => setFlash((f) => ({ ...f, [ev.bed]: null })), 500);

    stats.current.handled++;
    counters.current.patients++;
    if (correct) {
      counters.current.eventsOk++;
      if (ev.def.severity === 3) counters.current.criticalOk++;
      else if (ev.def.severity === 2) counters.current.urgentOk++;
      else counters.current.routineOk++;
      if (ev.def.callBell) counters.current.callBells++;

      playGood();
      const isTop = !events.some(
        (e) => e.id !== ev.id && e.def.severity > ev.def.severity,
      );
      const newCombo = combo + 1;
      setCombo(newCombo);
      stats.current.maxCombo = Math.max(stats.current.maxCombo, newCombo);
      counters.current.streak = Math.max(counters.current.streak, newCombo);

      const base = 14 * ev.def.severity * (isTop ? 1.4 : 1);
      const normalGain = Math.round(
        base * (1 + newCombo * 0.1) * payMult(upgrades, staffBonus) * (1 + level * 0.05),
      );
      /* speed bonus: answering within a fair reading allowance (+1.5s) earns +20%; slower is never penalised */
      const text = `${ev.def.callLine ?? ""} ${ev.def.brief} ${Object.values(ev.def.options).join(" ")}`;
      const allowanceMs = 1500 + text.split(/\s+/).length * 120;
      const tookMs = readStart.current?.id === ev.id ? performance.now() - readStart.current.at : Infinity;
      const speedBonus = tookMs <= allowanceMs ? Math.max(1, Math.round(normalGain * 0.2)) : 0;
      const gain = normalGain + speedBonus;
      stats.current.points += gain;
      stats.current.xp += 4 * ev.def.severity;
      stats.current.helped++;
      if (ev.def.callBell) stats.current.callBells++;
      setStability((s) => Math.min(100, s + 3));
      say(isTop ? "GREAT CALL!" : "PATIENT STABLE", `+${gain}${speedBonus ? ` (⚡+${speedBonus})` : ""} · ${ev.def.win}`, true);
      if (newCombo === 3) {
        celebrate("COMBO x3!", "combo");
        buzz(18);
      } else if (newCombo === 5) {
        celebrate("COMBO x5!", "combo");
        buzz(28);
      } else if (newCombo > 5 && newCombo % 3 === 0) {
        celebrate("ON FIRE!", "combo");
        buzz(35);
      } else if (speedBonus > 0 && Math.random() < 0.55) {
        celebrate("QUICK THINKING!", "quick");
      } else if (isTop && ev.def.severity === 3 && Math.random() < 0.6) {
        celebrate("PERFECT TRIAGE!", "perfect");
      } else if (ev.def.severity === 1 && Math.random() < 0.2) {
        celebrate(Math.random() < 0.5 ? "NICE, NURSE!" : "NONSENSE NEUTRALISED!", "funny");
      }
      if (isTop && newCombo >= 2) donSay("good");
      streak.current++;
      if (streak.current % 5 === 0) offerMini();
    } else {
      const base = 14 * ev.def.severity;
      const raw = Math.round(
        base * payMult(upgrades, staffBonus) * (1 + level * 0.05) * mult,
      );
      stats.current.points = Math.max(0, stats.current.points + raw);
      setCombo(0);
      /* "sort of worked" keeps the bonus-round streak; only mistakes reset it */
      if (mult <= 0) streak.current = 0;
      if (mult > 0) {
        playGood();
        stats.current.xp += 2;
        stats.current.helped++;
        say("SORT OF WORKED", `+${raw} · half marks for effort`, true);
      } else if (mult === 0) {
        playBad();
        stats.current.mistakes++;
        setStability((s) =>
          Math.max(0, s - 6 * damageMult(upgrades) * mods.damageMult * cfg.damage),
        );
        say("NOTHING HAPPENED", `0 wages · ${ev.def.correct} was the move`, false);
      } else {
        playBad();
        stats.current.mistakes++;
        setStability((s) =>
          Math.max(0, s - 10 * damageMult(upgrades) * mods.damageMult * cfg.damage),
        );
        say("WRONG PRIORITY", `${raw} wages · ${ev.def.correct} was the move`, false);
      }
    }
    checkObjectives();
    later(() => {
      if (journey.current.length) return; // player already sent her elsewhere
      walkTo(STATION, null, true);
    }, 350);
    force((n) => n + 1);
  }

  function startMini() {
    if (!miniOffer) return;
    stats.current.miniGames++;
    lastMini.current = miniOffer.kind;
    /* the offer card already shows the how-to-play info, so start straight away */
    setMini({ kind: miniOffer.kind, lvl: miniOffer.lvl, ready: true });
    setMiniOffer(null);
  }

  function miniDone(score: number, perfect: boolean) {
    lastMiniEnd.current = elapsed;
    const bonus = Math.round(score * 0.4 * payMult(upgrades, staffBonus) * mods.miniMult);
    /** a low score means the bonus round ran out before it was finished */
    const flunked = !perfect && score < 60;
    stats.current.points += bonus;
    stats.current.xp += 12;
    say(perfect ? "FLAWLESS!" : "BONUS BANKED", `+${bonus} wages`, true);
    setStability((s) => Math.min(100, s + (perfect ? 15 : 6)));
    const kind = mini?.kind;
    counters.current.miniDone++;
    if (perfect) counters.current.miniPerfect++;
    if (kind) {
      counters.current.miniByKey[kind] = (counters.current.miniByKey[kind] ?? 0) + 1;
    }
    if (flunked) {
      stats.current.miniFailed++;
      donSay("miniFail", true);
    } else {
      donSay("good");
    }
    setMini(null);
    later(checkObjectives, 1600);
  }


  function abandonMini() {
    setMini(null);
    stats.current.miniAbandoned++;
    /** bailing mid-round costs a little — failing it properly costs less */
    stats.current.points = Math.max(0, stats.current.points - 15);
    setStability((s) => Math.max(0, s - 5));
    donSay("struggling", true);
    say("ABANDONED", "-15 wages. The DON noticed.", false);
  }

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative flex h-full w-full flex-col bg-background",
        (manualPause || settingsOpen) && "game-frozen",
      )}
    >
      {flyingToken && (
        <div key={flyingToken.key} data-ability-token-flying={flyingToken.id} className="ability-token-fly pointer-events-none absolute z-[95]" style={{ left: flyingToken.left, top: flyingToken.top, width: flyingToken.size, height: flyingToken.size, animationDuration: `${ABILITY_TOKENS.flyMs}ms`, "--fly-x": `${flyingToken.dx}px`, "--fly-y": `${flyingToken.dy}px` } as CSSProperties}>
          <NurseCollectibleImage id={flyingToken.id} className="h-full w-full" />
        </div>
      )}
      <WardHud
        secondsLeft={secondsLeft}
        shiftLeft={shiftLeft}
        stability={stability}
        points={stats.current.points}
        combo={combo}
        objectives={objectives}
        counters={counters.current}
        jobSecurity={jobSecurity}
        nurseLevel={nurseRank(totalXp).level}
        nurseProgress={nurseRank(totalXp).progress}
        paused={manualPause}
        onTogglePause={() => {
          setManualPause((paused) => {
            if (!paused) setPauseLine(randomPauseLine());
            return !paused;
          });
        }}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div ref={wardRef} className={`ward-viewport terrazzo relative flex-1 select-none overflow-hidden${avocadoPhase === "wave" ? " earthquake-shake ward-frozen" : ""}`}>
      <WardCamera nurseY={nurse.y} viewportRef={wardRef} panelRef={actionPanelRef} frozen={rate === 0}>
      <WardScene
        don={don && phase === "play" ? don : null}
        onDonExit={finishDonExit}
        level={cfg.level}
        levelName={cfg.name}
        beds={beds}
        events={events}
        flash={flash}
        selected={selected}
        nurseHereBed={nurseHereBed}
        onTapBed={tapBed}
        onGoStation={goStation}
        onDismissPatient={() => setSelected(null)}
        staff={staff}
        staffRuntime={staffRt.current}
        staffPositions={staffPos}
        staffHome={staffHome}
        staffFlash={staffFlash}
        redAlert={redAlert}
        onTapStaff={tapStaff}
        character={character}
        nurse={nurse}
        walking={walking}
        nurseAction={nurseAction}
        nurseDirection={nurseDirection}
        hazards={avocados}
        hazardSprites={catastrophe.hazardSprites}
        now={gameT.current}
        frozen={avocadoPhase === "wave"}
        gooseWorld={gooseWorld.current}
        nurseObstructed={blockedGoose !== null}
        blockedGoose={avocadoPhase === "active" ? blockedGoose : null}
        shooDisabled={rate === 0}
        pillows={pillows}
        carryingPillow={carrying}
        nurseStanding={nurseStanding}
        abilityTokens={abilityTokens.filter((t) => t.dev || !ownedAbilities.includes(t.id))}
        onTapAbilityToken={tapAbilityToken}
        tokensPaused={rate === 0}
        onTapPillow={catastrophe.id === "pillow-shortage" && avocadoPhase === "active" ? tapPillow : undefined}
        onShoo={() => { const w = gooseWorld.current; const wasShooing = w?.geese.find(g => g.id === blockedGoose)?.shooBy; if (w && blockedGoose !== null && shooGoose(w, blockedGoose, "nurse")) { if (!wasShooing) playGooseShoo(); setNurseAction("interact"); } }}
      />
      </WardCamera>
      <div className="pointer-events-none absolute inset-0">
        {/* banner */}
        {banner && (
          <div className="pointer-events-none absolute inset-x-2 top-[36%] z-30 flex justify-center">
            <div
              className={cn(
                "rounded-3xl border-4 px-5 py-3 text-center shadow-2xl",
                "animate-[banner-in_0.35s_cubic-bezier(0.34,1.56,0.64,1)]",
                banner.good
                  ? "border-calm-foreground/20 bg-calm text-calm-foreground"
                  : "border-alarm-foreground/20 bg-alarm text-alarm-foreground",
              )}
            >
              <p className="font-display text-3xl font-black uppercase leading-none">
                {banner.title}
              </p>
              <p className="font-display mt-1 text-sm font-bold">{banner.sub}</p>
            </div>
          </div>
        )}
        {rewardCallout && <RewardCalloutOverlay callout={rewardCallout} />}
        {abilityUnlock && (
          <div className="pointer-events-none absolute inset-x-2 top-[28%] z-40 flex justify-center" role="status">
            <div key={abilityUnlock.key} className="boss-retro-dialogue flex animate-[banner-in_0.35s_cubic-bezier(0.34,1.56,0.64,1)] flex-col items-center px-5 py-3 text-center">
              <NurseCollectibleImage id={abilityUnlock.id} className="h-16 w-16" />
              <p className="boss-logo-lettering mt-2 text-3xl leading-none">Skill unlocked!</p>
              <p className="boss-conversation-copy mt-1 text-sm uppercase">{NURSE_COLLECTIBLES.find((item) => item.id === abilityUnlock.id)?.name}</p>
            </div>
          </div>
        )}


        {briefing && (
          <ShiftBriefing level={cfg.level} name={cfg.name} title={story.title} lead={story.lead} objectives={objectives} onStart={() => setBriefing(false)} />
        )}
        {avocadoPhase === "intro" && (
          <CatastropheIntro catastrophe={catastrophe} buttonLabel={avocadoIntroLabel} onStart={() => { playForwardClick(); startAvocadoWave(); }} />
        )}
        {avocadoPhase === "conclusion" && avocadoResult && (
          <CatastropheConclusion result={avocadoResult} tally={avocadoTally.current} outcomeSprites={catastrophe.outcomeSprites} onContinue={finishCatastrophe} catastropheId={stats.current.catastropheSource === "auto" ? catastrophe.id : undefined} />
        )}
        {phase === "ready" && !briefing && <ReadyCue cue={cue} />}
        {tutorial && phase === "play" && tutStep === 0 && <TutorialOverlay step={0} onNext={() => setTutStep(1)} />}
        {tutorial && phase === "play" && tutStep === 2 && <TutorialOverlay step={2} onNext={() => setTutStep(3)} />}
        {endCountValue !== null && <EndCountdown count={endCountValue} />}
        {phase === "ending" && !stats.current.collapsed && <EndCountdown count="up" />}
        {miniOffer && <MiniOfferOverlay offer={miniOffer} onSkip={() => { lastMiniEnd.current = elapsed; setMiniOffer(null); }} onStart={startMini} />}
        {manualPause && <PauseOverlay line={pauseLine} level={cfg.level} name={cfg.name} title={story.title} onResume={() => setManualPause(false)} />}
        {settingsOpen && (
          <SettingsOverlay
            soundOn={soundOn}
            musicOn={musicOn}
            hapticsOn={hapticsOn}
            autoSaveOn={autoSaveOn}
            onToggleAll={onToggleAllAudio}
            onToggleSound={onToggleSound}
            onToggleMusic={toggleMusic}
            onToggleHaptics={onToggleHaptics}
            onToggleAutoSave={onToggleAutoSave}
            onSave={() => onSave?.()}
            onQuit={() => onQuit?.()}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </div>
      </div>

      <PatientActionPanel
        panelRef={actionPanelRef}
        event={selectedEvent}
        beds={beds}
        nurseHereBed={nurseHereBed}
        onAction={doAction}
        onDismiss={() => setSelected(null)}
        carryingPillow={carrying !== null}
        optionOverride={selectedEvent && carrying !== null && isPillowEvent(selectedEvent.def) ? { FETCH: PILLOW_GIVE_TEXT } : undefined}
      />

      {/* mini-game overlay + controls */}
      {mini && (
        <>
          {(() => {
            const def = miniGameByKey(mini.kind);
            if (!mini.ready) {
              return <MiniGameIntro game={def} onStart={() => setMini({ ...mini, ready: true })} />;
            }
            const Game = def.component;
            return (
              <Game level={mini.lvl} paused={manualPause || settingsOpen} onDone={miniDone} />
            );
          })()}
          <div className="absolute inset-x-0 bottom-0 z-40 flex items-stretch gap-2 border-t-2 border-border bg-card px-3 pb-4 pt-3">
            <button
              onClick={() => {
                setPauseLine(randomPauseLine());
                setManualPause(true);
              }}
              aria-label="Pause"
              className="chunky chunky-press grid h-14 w-16 shrink-0 place-items-center rounded-2xl bg-secondary text-2xl text-secondary-foreground"
            >
              ⏸️
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              aria-label="Mini-game settings"
              className="chunky chunky-press grid h-14 w-16 shrink-0 place-items-center rounded-2xl bg-secondary text-2xl text-secondary-foreground"
            >
              ⚙️
            </button>
            <span className="font-display grid h-14 flex-1 place-items-center rounded-2xl border-2 border-border bg-background text-lg font-black tabular-nums">
              ⏱️ {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
            </span>
            <button
              onClick={abandonMini}
              className="chunky chunky-press h-14 shrink-0 rounded-2xl bg-alarm px-4 font-display text-base font-black uppercase text-alarm-foreground"
            >
              Abandon
            </button>
          </div>
        </>
      )}
    </div>
  );
}

