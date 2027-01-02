import { MusicVolumeSlider } from "@/components/game/MusicVolumeSlider";
import { TitleAmbience } from "@/components/game/TitleAmbience";
import { ArtworkLoadingGate } from "@/components/game/ArtworkLoadingGate";
import { commonArtwork, bossArtwork } from "@/lib/gameArtwork";
import { advanceSchedule, newSchedule, normalizeSchedule, pickCatastrophe, type CatastropheSchedule } from "@/game/catastrophes";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { PixelWipe, usePixelWipe } from "@/components/game/PixelWipe";
import { WardScreen, type ShiftStats } from "@/components/game/WardScreen";
import { AdBanner } from "@/components/game/AdBanner";
import { SummaryScreen } from "@/components/game/SummaryScreen";
import { SummaryErrorBoundary } from "@/components/game/SummaryErrorBoundary";
import { GameErrorBoundary } from "@/components/game/GameErrorBoundary";
import { UpgradeScreen } from "@/components/game/UpgradeScreen";
import { FiredScreen } from "@/components/game/FiredScreen";
import { LadderScreen } from "@/components/game/LadderScreen";
import { BossBattleScreen } from "@/components/game/BossBattleScreen";
import { bossById, completeBoss, pendingBoss, unlockAfterLevel, type BossProgress } from "@/game/bosses";
import { BOSS_BATTLE_CONFIG } from "@/config/bossBattleConfig";
import { collectAbilityToken, collectibleAvailability, normalizeCollectibles, unlockCatastropheCollectible } from "@/game/nurseCollectibles";
import type { SpecialId } from "@/game/nurseAbilities";
import { CreditsScreen } from "@/components/game/CreditsScreen";
import { CharacterScreen } from "@/components/game/CharacterScreen";
import {
  clearCharacter,
  normalizeCharacter,
  readCharacter,
  writeCharacter,
  DEFAULT_CHARACTER,
  type PlayerCharacter,
} from "@/game/character";
import {
  bedsForLevel,
  MAX_BEDS,
  MAX_LEVEL,
  MAX_STAFF,
  nurseRank,
  rollQuirks,
  shuffledPatientNames,
  STAFF,
  type Upgrades,
} from "@/game/config";

import {
  combineEffects,
  equippedShoe,
  gearEffects,
  normalizeEquipped,
  toggleEquipped,
} from "@/game/gear";
import { bedUpgradeEffects } from "@/game/bedUpgrades";
import { freshUnlockKeys, maxUpgradeTier, shopRankUnlocked, unlocksBetween, type RewardPresentation } from "@/game/progressionRewards";
import { updateWardProgress, wardForLevel, type WardProgress } from "@/game/wards";
import { shiftTitle } from "@/game/shifts";
import { previousScreen, recordScreen, type GamePhase } from "@/game/screenHistory";
import { autosaveSlot, autosaveTitle, firstEmptySlot } from "@/game/saveSlots";
import {
  JOB_SECURITY_REHIRE,
  JOB_SECURITY_START,
  reviewShift,
  type ShiftReview,
} from "@/game/don";
import { DevMode, DevPinPrompt, type DevApi } from "@/components/dev/DevMode";
import { DEV_PIN, subscribeDevInfo } from "@/game/dev";
import {
  playBackClick,
  playForwardClick,
  setHapticsEnabled,
  setSoundEnabled,
  whistleEnded,
} from "@/lib/sfx";
import {
  isMusicOn,
  playMusic,
  setMusicEnabled,
  stopMusic,
  subscribeMusic,
  toggleMusic,
} from "@/lib/music";
import receptionAsset from "@/assets/title-reception.png.asset.json";
import logoAsset from "@/assets/shift-fight-logo.png.asset.json";
import pagerAsset from "@/assets/bonus-pager.png.asset.json";
import { PunchMachine } from "@/components/game/PunchMachine";
import bedIconAsset from "@/assets/boss/bed_attack.png.asset.json";
import { DonPortrait } from "@/components/game/DonSprite";

const TITLE = "Shift Fight! — Hospital Ward Arcade";
const DESC =
  "A fast, tappy hospital ward arcade game. Triage chaotic bays, nail the med trolley dash, upgrade your ward. Pure arcade fun, not clinical advice.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoadedGame,
});

function LoadedGame() {
  return <ArtworkLoadingGate artwork={commonArtwork}><Game /></ArtworkLoadingGate>;
}

const SAVE_KEY = "shift-fight-save";
const TUT_KEY = "shift-fight-tutorial-done";
const ACTIVE_SLOT_KEY = "shift-fight-active-slot";
const AUTO_SAVE_KEY = "shift-fight-auto-save";

type SaveData = {
  points: number;
  xp: number;
  level: number;
  upgrades: Upgrades;
  bedCount: number;
  staff: string[];
  /** added with the DON system — older saves simply start at 100% */
  jobSecurity?: number;
  /** added with equipment / bed upgrades / ward architecture */
  gear?: string[];
  /** which owned items are currently worn (one per category) */
  equippedGear?: string[];
  bedUpgrades?: string[];
  highestLevel?: number;
  wardProgress?: WardProgress;
  bossProgress?: BossProgress;
  nurseCollectibles?: SpecialId[];
  /** character identity + cosmetics (separate from gameplay equipment) */
  character?: PlayerCharacter;
  /** shared catastrophe rotation; older saves start a fresh schedule */
  catastropheSchedule?: CatastropheSchedule;
};

const SLOTS_KEY = "shift-fight-saves";
const SLOT_COUNT = 3;

export type SaveSlot = { name: string; savedAt: number; data: SaveData } | null;

function readSave(): SaveData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    return raw ? (JSON.parse(raw) as SaveData) : null;
  } catch {
    return null;
  }
}

/** three named save files, with a one-time migration of the old single save */
function readSlots(): SaveSlot[] {
  const empty: SaveSlot[] = Array.from({ length: SLOT_COUNT }, () => null);
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(SLOTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SaveSlot[];
      return empty.map((_, i) => parsed[i] ?? null);
    }
  } catch {
    return empty;
  }
  const legacy = readSave();
  if (legacy) {
    const migrated = [...empty];
    migrated[0] = { name: "My shift", savedAt: Date.now(), data: legacy };
    try {
      window.localStorage.setItem(SLOTS_KEY, JSON.stringify(migrated));
    } catch {
      /* storage unavailable */
    }
    return migrated;
  }
  return empty;
}

function writeSlots(slots: SaveSlot[]) {
  try {
    window.localStorage.setItem(SLOTS_KEY, JSON.stringify(slots));
    return true;
  } catch {
    return false;
  }
}

function readActiveSlot(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_SLOT_KEY);
    const n = raw ? Number(raw) : NaN;
    return Number.isInteger(n) && n >= 0 && n < SLOT_COUNT ? n : null;
  } catch {
    return null;
  }
}

function writeActiveSlot(index: number | null) {
  try {
    if (index === null) {
      window.localStorage.removeItem(ACTIVE_SLOT_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_SLOT_KEY, String(index));
    }
  } catch {
    /* storage unavailable */
  }
}

function readAutoSave(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(AUTO_SAVE_KEY) !== "0";
  } catch {
    return true;
  }
}

function writeAutoSave(on: boolean) {
  try {
    window.localStorage.setItem(AUTO_SAVE_KEY, on ? "1" : "0");
  } catch {
    /* storage unavailable */
  }
}


type Phase = GamePhase;

function TopBar({
  phase,
  level,
  onBack,
  onMenu,
  onContinue,
  nextBoss,
}: {
  phase: Phase;
  level: number;
  onBack: () => void;
  onMenu: () => void;
  onContinue?: () => void;
  nextBoss?: { stage: string; name: string } | undefined;
}) {
  /* level already advanced when the shift ended, so it IS the next shift */
  const nextLevel = level;
  const nextTitle = shiftTitle(nextLevel);
  /* the title screen keeps only a floating menu button, no bar or title text */
  if (phase === "intro") return null;

  return (
    <div className="ds-bar flex w-full shrink-0 items-center gap-2 overflow-hidden px-2.5 py-2">
      <button
        onClick={onBack}
        className="ds-btn flex h-10 shrink-0 items-center px-2.5 font-display text-xs font-black uppercase"
      >
        ← Back
      </button>
      {phase === "character" && (
        <h1 className="custom-header-title min-w-0 flex-1 text-center font-display font-black uppercase">Customise your nurse</h1>
      )}
      <div className={`flex min-w-0 items-center justify-end gap-1.5 ${phase === "character" ? "shrink-0" : "flex-1"}`}>
        {phase === "shop" && onContinue && (
          <button
            onClick={onContinue}
            className="ds-btn ds-btn-go flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 px-3 font-display text-sm font-black uppercase drop-shadow-[0_1px_0_var(--locker-navy)]"
          >
            <span className="shrink-0 bg-[var(--locker-navy)] px-1.5 py-0.5 text-[11px] text-[var(--locker-yellow)]">
              Shift No. {nextBoss?.stage ?? nextLevel}
            </span>
            <span className="min-w-0 truncate">{nextBoss ? `Boss · ${nextBoss.name}` : nextTitle.title}</span>
            <span className="shrink-0 animate-pulse text-base">▶</span>
          </button>
        )}
        <button
          onClick={onMenu}
          aria-label="Open menu"
          className="ds-btn flex h-10 shrink-0 items-center px-2.5 font-display text-xs font-black uppercase"
        >
          ☰ Menu
        </button>
      </div>
    </div>
  );
}


function Game() {
  const [phase, setPhase] = useState<Phase>("intro");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const screenHistory = useRef<Phase[]>([]);
  const wipe = usePixelWipe();
  const [characterReturn, setCharacterReturn] = useState<"play" | "shop">("play");
  // Screen music: character customisation gets its own track; the shop track
  // starts on the summary (right after the end-of-shift whistle) and keeps
  // playing into the shop without restarting. The ward track is started by the
  // ward itself, once the opening bells have finished. The intro screen manages
  // the title track itself.
  useEffect(() => {
    const wanted =
      phase === "character"
        ? "savePoint"
        : phase === "summary" || phase === "shop"
          ? "shop"
          : null;
    for (const key of ["savePoint", "ward", "shop"] as const) {
      if (key !== wanted) stopMusic(key);
    }
    if (!wanted) return undefined;
    /* on the summary, wait for the end-of-shift whistle to actually finish */
    if (phase === "summary") {
      let cancelled = false;
      void whistleEnded().then(() => {
        if (!cancelled) playMusic("shop");
      });
      return () => {
        cancelled = true;
      };
    }
    playMusic(wanted);
    return undefined;
  }, [phase]);
  const [points, setPoints] = useState(0);
  const [xp, setXp] = useState(0);
  const [upgrades, setUpgrades] = useState<Upgrades>({
    speed: 0,
    response: 0,
    equipment: 0,
  });
  const [staff, setStaff] = useState<string[]>([]);
  const [gear, setGear] = useState<string[]>([]);
  const [equippedGear, setEquippedGear] = useState<string[]>([]);
  const [bedUpgrades, setBedUpgrades] = useState<string[]>([]);
  const [last, setLast] = useState<ShiftStats | null>(null);
  const [lastReward, setLastReward] = useState<RewardPresentation | null>(null);
  /** shop items unlocked by the latest rank-up; shown as NEW until bought or the next shift starts */
  const [freshUnlocks, setFreshUnlocks] = useState<string[]>([]);
  const [review, setReview] = useState<ShiftReview | null>(null);
  const [jobSecurity, setJobSecurity] = useState(JOB_SECURITY_START);
  const [runKey, setRunKey] = useState(0);
  const [catastropheSchedule, setCatastropheSchedule] = useState<CatastropheSchedule>(newSchedule);
  const [scheduledCatastropheId, setScheduledCatastropheId] = useState<string | null>(null);
  /** roster locked in the moment a shift starts, so it never re-rolls mid-shift */
  const [shiftPatientNames, setShiftPatientNames] = useState<string[]>([]);

  const [level, setLevel] = useState(1);
  const [highestLevel, setHighestLevel] = useState(1);
  const [wardProgress, setWardProgress] = useState<WardProgress>({});
  const [bossProgress, setBossProgress] = useState<BossProgress>({});
  const [nurseCollectibles, setNurseCollectibles] = useState<SpecialId[]>([]);
  const [bossRun, setBossRun] = useState<{ id: string; dev: boolean; skipIntro?: boolean } | null>(null);
  const [devBossPreview, setDevBossPreview] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [musicOn, setMusicOnState] = useState(isMusicOn);
  const [hapticsOn, setHapticsOn] = useState(true);
  const [saveNote, setSaveNote] = useState("");
  const [hasSave, setHasSave] = useState(false);
  const [slots, setSlots] = useState<SaveSlot[]>(() =>
    Array.from({ length: SLOT_COUNT }, () => null),
  );
  const [slotPicker, setSlotPicker] = useState<null | "save" | "load" | "new" | "autosave">(null);
  const [pendingAutosave, setPendingAutosave] = useState<SaveData | null>(null);
  const [clockInPrompt, setClockInPrompt] = useState(false);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [autoSaveOn, setAutoSaveOn] = useState(true);
  const [tutorialDone, setTutorialDone] = useState(true);
  /* dev mode (developer/testing tool) */
  const [pinOpen, setPinOpen] = useState(false);
  const [bedOverride, setBedOverride] = useState<number | null>(null);
  const [debugOverlay, setDebugOverlay] = useState(false);
  const [devEvents, setDevEvents] = useState(0);
  /* global menu — available on every non-shift screen (in-shift the pause veil is the menu) */
  const [menuOpen, setMenuOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [character, setCharacter] = useState<PlayerCharacter>(() => ({
    ...DEFAULT_CHARACTER,
    cosmetics: { ...DEFAULT_CHARACTER.cosmetics },
  }));

  useEffect(() => {
    const s = readSlots();
    setSlots(s);
    setHasSave(s.some(Boolean));
    setActiveSlot(readActiveSlot());
    const c = readCharacter();
    if (c) setCharacter(c);
    try {
      setTutorialDone(!!window.localStorage.getItem(TUT_KEY));
      setAutoSaveOn(readAutoSave());
    } catch {
      setTutorialDone(true);
      setAutoSaveOn(true);
    }
  }, []);

  useEffect(() => subscribeDevInfo((i) => setDevEvents(i.activeEvents)), []);

  /** supplied UI click sounds: back / shop-item vs every other button */
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("button");
      if (!el) return;
      const attr = el.getAttribute("data-sfx");
      // during live gameplay the mini-games own the sound effects
      if (phaseRef.current === "shift" && attr === null) return;
      if (attr === "none") return;
      const isBack =
        attr === "back" || /←|\bback\b/i.test(el.textContent ?? "");
      if (isBack) playBackClick();
      else playForwardClick();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const unsub = subscribeMusic(setMusicOnState);
    return () => {
      unsub();
    };
  }, []);

  function completeTutorial() {
    try {
      window.localStorage.setItem(TUT_KEY, "1");
    } catch {
      /* storage unavailable — tutorial simply replays next time */
    }
    setTutorialDone(true);
  }

  function currentSaveData(): SaveData {
    return {
      points,
      xp,
      level,
      upgrades,
      bedCount,
      staff,
      jobSecurity,
      gear,
      equippedGear,
      bedUpgrades,
      highestLevel,
      wardProgress,
      bossProgress,
      nurseCollectibles,
      catastropheSchedule,
      character,
    };
  }

  /** opens the save-file picker so the player chooses (and names) a slot */
  function saveProgress() {
    setSlotPicker("save");
  }

  function setActiveSlotPersisted(index: number | null) {
    setActiveSlot(index);
    writeActiveSlot(index);
  }

  function saveToSlot(index: number, name: string) {
    const next = [...slots];
    next[index] = { name: name.trim() || `Save ${index + 1}`, savedAt: Date.now(), data: currentSaveData() };
    const ok = writeSlots(next);
    setSlots(next);
    setHasSave(next.some(Boolean));
    setActiveSlotPersisted(index);
    setSlotPicker(null);
    setSaveNote(ok ? `Saved to “${next[index]!.name}” ✓` : "Could not save on this device");
    window.setTimeout(() => setSaveNote(""), 2500);
  }

  function writeAutosave(index: number, data: SaveData) {
    const next = [...slots];
    next[index] = {
      name: autosaveTitle(data.character?.name),
      savedAt: Date.now(),
      data,
    };
    const ok = writeSlots(next);
    setSlots(next);
    setHasSave(true);
    setActiveSlotPersisted(index);
    setSaveNote(ok ? "Auto-saved ✓" : "Could not auto-save");
    window.setTimeout(() => setSaveNote(""), 2500);
  }

  /** Never silently fall back to an occupied slot belonging to another game. */
  function autoSaveData(data: SaveData) {
    if (!autoSaveOn) return;
    const index = autosaveSlot(activeSlot, slots);
    if (index === null) {
      setPendingAutosave(data);
      setSlotPicker("autosave");
      return;
    }
    writeAutosave(index, data);
  }

  function beginNewShift() {
    setClockInPrompt(false);
    setCharacterReturn("play");
    setActiveSlotPersisted(null);
    const index = firstEmptySlot(slots);
    if (index === null) {
      setSlotPicker("new");
      return;
    }
    setActiveSlotPersisted(index);
    goPhase("character");
  }

  function chooseAutosaveSlot(index: number) {
    setActiveSlotPersisted(index);
    setSlotPicker(null);
    if (pendingAutosave) {
      writeAutosave(index, pendingAutosave);
      setPendingAutosave(null);
    } else goPhase("character");
  }

  function applySave(d: SaveData) {
    setPoints(d.points ?? 0);
    setXp(d.xp ?? 0);
    setLevel(d.level ?? 1);
    setUpgrades(d.upgrades ?? { speed: 0, response: 0, equipment: 0 });
    setStaff(d.staff ?? []);
    setGear(d.gear ?? []);
    setEquippedGear(normalizeEquipped(d.gear ?? [], d.equippedGear));
    setBedUpgrades(d.bedUpgrades ?? []);
    setHighestLevel(d.highestLevel ?? d.level ?? 1);
    setWardProgress(d.wardProgress ?? {});
    setBossProgress(d.bossProgress ?? {});
    setNurseCollectibles(normalizeCollectibles(d.nurseCollectibles));
    setCatastropheSchedule(normalizeSchedule(d.catastropheSchedule));
    setJobSecurity(d.jobSecurity ?? JOB_SECURITY_START);
    if (d.character) {
      const c = normalizeCharacter(d.character);
      setCharacter(c);
      writeCharacter(c);
    }
  }

  /** opens the save-file picker so the player chooses which game to resume */
  function loadProgress() {
    setSlotPicker("load");
  }

  function loadFromSlot(index: number) {
    const slot = slots[index];
    if (!slot) return;
    applySave(slot.data);
    setActiveSlotPersisted(index);
    setSlotPicker(null);
    setMenuOpen(false);
    /* resuming always drops the player on the level ladder */
    goPhase("ladder");
    setSaveNote(`“${slot.name}” loaded ✓`);
    window.setTimeout(() => setSaveNote(""), 2500);
  }

  function toggleAutoSave() {
    setAutoSaveOn((on) => {
      const next = !on;
      writeAutoSave(next);
      return next;
    });
  }



  const rank = nurseRank(xp);
  /** beds are unlocked by level progression, never bought */
  const bedCount = bedOverride ?? bedsForLevel(level);
  const ward = wardForLevel(level);

  /** every equipment / bed upgrade / staff effect, combined into one object */
  const mods = combineEffects([
    gearEffects(equippedGear),
    ...bedUpgradeEffects(bedUpgrades),
    ...staff.map((k) => STAFF.find((s) => s.key === k)?.effects ?? {}),
  ]);
  const staffBonus = mods.payBonus;

  function endShiftNow(s: ShiftStats) {
    /** the DON reviews the shift using the stats the game already tracks */
    const r = reviewShift(
      {
        helped: s.helped,
        handled: s.handled,
        mistakes: s.mistakes,
        miniGames: s.miniGames,
        miniFailed: s.miniFailed,
        miniAbandoned: s.miniAbandoned,
        overdue: s.overdue,
        collapsed: s.collapsed,
        objectivesDone: s.objectives.filter((o) => o.done).length,
        donVisited: s.donVisited,
        donAnnoyed: s.donAnnoyed,
        catastrophe: s.catastrophe ?? null,
        finalStability: s.finalStability,
      },
      jobSecurity,
    );
    const quirks = rollQuirks(r.stars, s.collapsed);
    s = {
      ...s,
      quirks,
      points: s.points + Math.round(quirks.reduce((sum, q) => sum + q.pts, 0) * 0.3),
    };
    setLast(s);
    const nextPoints = points + s.points;
    const nextXp = xp + Math.round(s.xp * mods.xpMult);
    const beforeRank = nurseRank(xp);
    const afterRank = nurseRank(nextXp);
    setPoints(nextPoints);
    setXp(nextXp);
    let nextLevel = level;
    let nextHighest = highestLevel;
    let nextWardProgress = wardProgress;
    let nextBossProgress = bossProgress;
    if (!s.collapsed) {
      nextBossProgress = unlockAfterLevel(bossProgress, level);
      setBossProgress(nextBossProgress);
      nextLevel = Math.min(MAX_LEVEL, level + 1);
      nextHighest = Math.max(highestLevel, nextLevel);
      nextWardProgress = updateWardProgress(wardProgress, nextLevel);
      setLevel(nextLevel);
      setHighestLevel(nextHighest);
      setWardProgress(nextWardProgress);
    }
    setLastReward({
      beforeXp: xp,
      afterXp: nextXp,
      xpEarned: nextXp - xp,
      beforeRank,
      afterRank,
      unlocks: unlocksBetween(xp, nextXp, level, nextLevel),
    });
    setFreshUnlocks(freshUnlockKeys(xp, nextXp));
    setReview(r);
    setJobSecurity(r.after);
    /* only an automatic catastrophe that actually started counts; Dev Mode runs are ordinary */
    const occurred =
      s.catastropheSource === "auto" && s.catastropheId === scheduledCatastropheId ? s.catastropheId : null;
    const nextSchedule = occurred || !scheduledCatastropheId
      ? advanceSchedule(catastropheSchedule, occurred)
      : catastropheSchedule;
    setCatastropheSchedule(nextSchedule);
    /* one snapshot shape for every save; only the values this shift just changed are overridden */
    autoSaveData({
      ...currentSaveData(),
      points: nextPoints,
      xp: nextXp,
      level: nextLevel,
      jobSecurity: r.after,
      highestLevel: nextHighest,
      wardProgress: nextWardProgress,
      bossProgress: nextBossProgress,
      catastropheSchedule: nextSchedule,
    });
    /* A finished ward run is a boundary: Back may visit the summary/shop, never that shift. */
    resetPhase("summary");
  }

  /** game sound effects only */
  function toggleSound() {
    setSoundOn((on) => {
      setSoundEnabled(!on);
      return !on;
    });
  }

  /** master switch — turns every sound (effects + music) on or off together */
  function toggleAllAudio() {
    const next = !(soundOn && musicOn);
    setSoundOn(next);
    setSoundEnabled(next);
    setMusicEnabled(next);
  }

  function toggleHaptics() {
    setHapticsOn((on) => {
      setHapticsEnabled(!on);
      return !on;
    });
  }

  const devApi: DevApi = {
    level,
    points,
    xp,
    bedCount,
    bedOverride,
    upgrades,
    staff,
    gear,
    equippedGear,
    bedUpgrades,
    highestLevel,
    wardId: ward.id,
    mods,
    setLevel: (n) => {
      setLevel(n);
      setHighestLevel((h) => Math.max(h, n));
      setWardProgress((w) => updateWardProgress(w, n));
    },
    setHighestLevel: (n) => setHighestLevel(Math.max(1, n)),
    addPoints: (n) => setPoints((p) => Math.max(0, p + n)),
    addXp: (n) => setXp((x) => Math.max(0, x + n)),
    setUpgrades,
    setStaff,
    setGear,
    setEquippedGear,
    setBedUpgrades,
    setBedOverride,
    jobSecurity,
    setJobSecurity: (n) => setJobSecurity(Math.max(0, Math.min(100, n))),
    character,
    setCharacter: (c) => {
      const next = normalizeCharacter(c);
      setCharacter(next);
      writeCharacter(next);
    },
    openLadder: () => goPhase("ladder"),
    launchBoss: (id: string, skipIntro = true) => {
      setBossRun({ id, dev: true, skipIntro });
      goPhase("boss");
    },
    previewBossProgression: () => { setDevBossPreview(true); goPhase("ladder"); },
    resetSave: () => {
      try {
        window.localStorage.removeItem(SAVE_KEY);
        window.localStorage.removeItem(SLOTS_KEY);
        window.localStorage.removeItem(TUT_KEY);
        window.localStorage.removeItem(ACTIVE_SLOT_KEY);
        window.localStorage.removeItem(AUTO_SAVE_KEY);
        clearCharacter();
      } catch {
        /* storage unavailable */
      }
      setSlots(Array.from({ length: SLOT_COUNT }, () => null));
      setHasSave(false);
      setActiveSlot(null);
      setAutoSaveOn(true);
      setPoints(0);
      setXp(0);
      setLevel(1);
      setHighestLevel(1);
      setWardProgress({});
      setBossProgress({});
      setNurseCollectibles([]);
      setCatastropheSchedule(newSchedule());
      setUpgrades({ speed: 0, response: 0, equipment: 0 });
      setStaff([]);
      setGear([]);
      setEquippedGear([]);
      setBedUpgrades([]);
      setBedOverride(null);
      setTutorialDone(false);
      setJobSecurity(JOB_SECURITY_START);
      setCharacter({ ...DEFAULT_CHARACTER, cosmetics: { ...DEFAULT_CHARACTER.cosmetics } });
      screenHistory.current = [];
    },
    debugOverlay,
    setDebugOverlay,
  };

  function handleBack() {
    if (slotPicker) {
      setSlotPicker(null);
      return;
    }
    if (creditsOpen) {
      setCreditsOpen(false);
      setMenuOpen(true);
      return;
    }
    if (phase === "character" && characterReturn === "shop") {
      setCharacterReturn("play");
      writeCharacter(character);
    }
    if (phase === "ladder" && devBossPreview) setDevBossPreview(false);
    const fallback =
      phase === "character" && characterReturn === "shop"
        ? "shop"
        : phase === "ladder" && devBossPreview
          ? "dev"
          : phase === "shop" && last && lastReward
            ? "summary"
            : "intro";
    goBack(fallback);
  }

  /**
   * Continue (no argument) goes through any waiting boss first; a shift picked
   * on the ladder launches that exact shift, since the ladder owns its own gate.
   */
  function playNow(picked?: number) {
    const target = picked ?? level;
    const pending = picked === undefined ? pendingBoss(level, bossProgress, MAX_LEVEL) : undefined;
    if (pending) { setBossRun({ id: pending.id, dev: false }); changePhase("boss"); return; }
    if (picked !== undefined) setLevel(picked);
    setScheduledCatastropheId(pickCatastrophe(catastropheSchedule, target));
    setRunKey((k) => k + 1);
    setShiftPatientNames(shuffledPatientNames(MAX_BEDS));
    setFreshUnlocks([]);
    resetPhase("shift");
  }

  function changePhase(next: Phase) {
    screenHistory.current = recordScreen(screenHistory.current, phaseRef.current, next);
    phaseRef.current = next;
    setPhase(next);
  }

  function resetPhase(next: Phase) {
    screenHistory.current = [];
    phaseRef.current = next;
    setPhase(next);
  }

  function goBack(fallback: Phase = "intro") {
    wipe.run(() => {
      const previous = previousScreen(screenHistory.current, fallback);
      screenHistory.current = previous.history;
      phaseRef.current = previous.screen;
      setPhase(previous.screen);
    });
  }

  /* Arcade pixel wipe: each screen change runs unchanged while the blocks hide it. */
  const transitions = useRef({ playNow, endShiftNow });
  transitions.current = { playNow, endShiftNow };
  const goPhase = (next: Phase) => wipe.run(() => changePhase(next));
  const goResetPhase = (next: Phase) => wipe.run(() => resetPhase(next));
  const play = (picked?: number) => wipe.run(() => transitions.current.playNow(picked));
  const endShift = (s: ShiftStats) => wipe.run(() => transitions.current.endShiftNow(s));



  return (
    <main className="terrazzo flex min-h-dvh justify-center">
      <div className="relative flex h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-background shadow-2xl">
        <AdBanner />
        {phase !== "dev" && phase !== "shift" && phase !== "boss" && (
          <TopBar phase={phase} level={level} nextBoss={pendingBoss(level, bossProgress, MAX_LEVEL)} onBack={handleBack} onMenu={() => setMenuOpen(true)} onContinue={() => play()} />
        )}
        <div className="relative flex-1 overflow-hidden">

        {phase === "intro" && (
          <IntroScreen
            saveNote={saveNote}
            onPlay={() => (hasSave ? setClockInPrompt(true) : beginNewShift())}
            onMenu={() => setMenuOpen(true)}
          />
        )}
        {phase === "character" && (
          <CharacterScreen
            character={character}
            onChange={setCharacter}
            shoes={equippedShoe(equippedGear)}
            confirmLabel={characterReturn === "shop" ? "Save & back to shop ◀" : undefined}
            onConfirm={(c) => {
              const next = normalizeCharacter(c);
              setCharacter(next);
              writeCharacter(next);
              if (characterReturn === "shop") {
                setCharacterReturn("play");
                goBack("shop");
              } else play();

            }}
          />
        )}
        {phase === "dev" && <DevMode api={devApi} onClose={() => goResetPhase("intro")} />}
        {pinOpen && (
          <DevPinPrompt
            pin={DEV_PIN}
            onCancel={() => setPinOpen(false)}
            onUnlock={() => {
              setPinOpen(false);
              goPhase("dev");
            }}
          />
        )}
        {debugOverlay && (
          <div className="pointer-events-none absolute left-2 top-2 z-[80] rounded-lg bg-background/85 px-2 py-1 font-mono text-[10px] leading-tight">
            <p>Shift No. {level} · ⭐{points} Wages · ✨{xp} Career XP</p>
            <p>
              beds {bedCount}
              {bedOverride !== null ? "*" : ""} · events {devEvents}
            </p>
          </div>
        )}
        {phase === "ladder" && (
          <LadderScreen
            highestLevel={devBossPreview ? 11 : highestLevel}
            currentLevel={devBossPreview ? 11 : level}
            bossProgress={devBossPreview ? unlockAfterLevel({}, 10) : bossProgress}
            onPickBoss={(id) => {
              setBossRun({ id, dev: devBossPreview, skipIntro: false });
              setDevBossPreview(false);
              goPhase("boss");
            }}
            onPick={(l) => {
              if (devBossPreview) { setDevBossPreview(false); goPhase("dev"); return; }
              play(l);
            }}
            onBack={handleBack}
          />
        )}
        {phase === "boss" && bossRun && (() => {
          const boss = bossById(bossRun.id);
          if (!boss) return null;
          return (
          <GameErrorBoundary key={`boss-${bossRun.id}`} screen="ward" onReturn={() => resetPhase("intro")}>
            <ArtworkLoadingGate artwork={bossArtwork}>
            <BossBattleScreen
              boss={boss}
              character={character}
              dev={bossRun.dev}
              skipIntro={bossRun.skipIntro ?? false}
              {...(!bossRun.dev ? { abilityAvailability: collectibleAvailability(nurseCollectibles) } : {})}
              onExit={() => goResetPhase(bossRun.dev ? "dev" : BOSS_BATTLE_CONFIG.encounter.exitDestination)}
              onContinue={() => goResetPhase(bossRun.dev ? "dev" : BOSS_BATTLE_CONFIG.encounter.postVictory)}
              onVictory={() => {
                const next = completeBoss(bossProgress, bossRun.id, bossRun.dev);
                if (next === bossProgress) return;
                setBossProgress(next);
                autoSaveData({ ...currentSaveData(), bossProgress: next });
              }}
            />
            </ArtworkLoadingGate>
          </GameErrorBoundary>
          );
        })()}
        {phase === "shift" && (
          <GameErrorBoundary key={runKey} screen="ward" onReturn={() => resetPhase("intro")}>
          <WardScreen
            key={runKey}
            patientNames={shiftPatientNames}
            level={level}

            upgrades={upgrades}
            bedCount={bedCount}
            staffBonus={staffBonus}
            staff={staff}
            character={character}
            soundOn={soundOn}
            hapticsOn={hapticsOn}
            onToggleSound={toggleSound}
            onToggleAllAudio={toggleAllAudio}
            onToggleHaptics={toggleHaptics}
            mods={mods}
            autoSaveOn={autoSaveOn}
            onToggleAutoSave={toggleAutoSave}
            onEnd={endShift}
            onCatastropheComplete={(id, source) => {
              if (source === "dev") return;
              const next = unlockCatastropheCollectible(nurseCollectibles, id, source);
              setNurseCollectibles(next);
              autoSaveData({ ...currentSaveData(), nurseCollectibles: next });
            }}
            ownedAbilities={nurseCollectibles}
            onCollectAbility={(id) => {
              const next = collectAbilityToken(nurseCollectibles, id);
              setNurseCollectibles(next);
              autoSaveData({ ...currentSaveData(), nurseCollectibles: next });
            }}
            onSave={saveProgress}
            onQuit={() => goResetPhase("intro")}
            jobSecurity={jobSecurity}
            totalXp={xp}
            tutorial={!tutorialDone}
            onTutorialDone={completeTutorial}
            scheduledCatastropheId={scheduledCatastropheId}
          />
          </GameErrorBoundary>
        )}
        {phase === "summary" && last && lastReward && (
          <SummaryErrorBoundary onContinue={() => changePhase(review?.fired ? "fired" : "shop")}>
            <SummaryScreen
              stats={last}
              totalPoints={points}
              totalXp={xp}
              review={review}
              reward={lastReward}
              onNext={() => goPhase(review?.fired ? "fired" : "shop")}
            />
          </SummaryErrorBoundary>
        )}
        {phase === "fired" && (
          <FiredScreen
            reason={review?.reason ?? "The DON has requested that you return your ID badge."}
            onContinue={() => {
              setJobSecurity(JOB_SECURITY_REHIRE);
              setReview((r) => (r ? { ...r, fired: false, after: JOB_SECURITY_REHIRE } : r));
              goPhase("shop");
            }}
          />
        )}
        {phase === "shop" && (
          <GameErrorBoundary screen="shop" onReturn={() => resetPhase("intro")}>
          <UpgradeScreen
            nurseCollectibles={nurseCollectibles}
            character={character}
            points={points}
            level={level}
            rank={rank}
            upgrades={upgrades}
            bedCount={bedCount}
            staff={staff}
            gear={gear}
            equippedGear={equippedGear}
            bedUpgrades={bedUpgrades}
            freshUnlocks={freshUnlocks}
            onBuy={(k, cost) => {
              if (upgrades[k] >= maxUpgradeTier(rank.level) || points < cost) return;
              setPoints((p) => p - cost);
              setUpgrades((u) => ({ ...u, [k]: u[k] + 1 }));
              setFreshUnlocks((f) => f.filter((x) => x !== "tier5"));
            }}
            onHire={(k, cost) => {
              if (!shopRankUnlocked(k, rank.level) || points < cost || staff.includes(k) || staff.length >= MAX_STAFF) return;
              setPoints((p) => p - cost);
              setStaff((s) => [...s, k]);
              setFreshUnlocks((f) => f.filter((x) => x !== k));
            }}
            onBuyGear={(k, cost) => {
              if (gear.includes(k) || !shopRankUnlocked(k, rank.level) || points < cost) return;
              setPoints((p) => p - cost);
              const owned = [...gear, k];
              setGear(owned);
              /* a new purchase is worn straight away, replacing its category slot */
              setEquippedGear((e) => toggleEquipped(owned, e, k));
              setFreshUnlocks((f) => f.filter((x) => x !== k));
            }}
            onToggleGear={(k) => {
              setEquippedGear((e) => toggleEquipped(gear, e, k));
              setFreshUnlocks((f) => f.filter((x) => x !== k));
            }}
            onBuyBedUpgrade={(k, cost) => {
              if (!shopRankUnlocked(k, rank.level) || points < cost || bedUpgrades.includes(k)) return;
              setPoints((p) => p - cost);
              setBedUpgrades((b) => [...b, k]);
              setFreshUnlocks((f) => f.filter((x) => x !== k));
            }}
            onSave={saveProgress}
            saveNote={saveNote}
            onBack={handleBack}
            onCustomise={() => {
              setCharacterReturn("shop");
              goPhase("character");
            }}
          />
          </GameErrorBoundary>
        )}

        </div>

        {menuOpen && (
          <div className="absolute inset-0 z-[75] flex flex-col items-center justify-center gap-3 bg-background/95 p-6">
            <p className="font-display text-3xl font-black uppercase">☰ Menu</p>
            <div className="w-full space-y-2 rounded-2xl border-2 border-border bg-card/80 p-2">
              <p className="font-display text-xs font-black uppercase tracking-widest text-muted-foreground">
                Audio
              </p>
              <button
                onClick={toggleAllAudio}
                className="chunky chunky-press w-full rounded-2xl bg-primary py-3 font-display text-base font-black uppercase text-primary-foreground"
              >
                🔊 All sound {soundOn && musicOn ? "ON" : "OFF"}
              </button>
              <div className="grid w-full grid-cols-2 gap-2">
                <button
                  onClick={toggleSound}
                  className="chunky chunky-press rounded-2xl bg-secondary py-3 font-display text-sm font-black uppercase text-secondary-foreground"
                >
                  🎮 Game sounds {soundOn ? "ON" : "OFF"}
                </button>
                <button
                  onClick={toggleMusic}
                  className="chunky chunky-press rounded-2xl bg-secondary py-3 font-display text-sm font-black uppercase text-secondary-foreground"
                >
                  🎵 Music {musicOn ? "ON" : "OFF"}
                </button>
              </div>
              <MusicVolumeSlider />
            </div>
            <button
              onClick={toggleHaptics}
              className="chunky chunky-press w-full rounded-2xl bg-secondary py-3 font-display text-base font-black uppercase text-secondary-foreground"
            >
              📳 Haptics {hapticsOn ? "ON" : "OFF"}
            </button>
            <button
              onClick={toggleAutoSave}
              className="chunky chunky-press w-full rounded-2xl bg-secondary py-3 font-display text-base font-black uppercase text-secondary-foreground"
            >
              💾 Auto-save {autoSaveOn ? "ON" : "OFF"}
            </button>
            <button
              onClick={() => {
                saveProgress();
              }}
              className="chunky chunky-press w-full rounded-2xl bg-secondary py-3 font-display text-base font-black uppercase text-secondary-foreground"
            >
              💾 Save
            </button>
            {hasSave && (
              <button
                onClick={() => {
                  loadProgress();
                  setMenuOpen(false);
                  goPhase("intro");
                }}
                className="chunky chunky-press w-full rounded-2xl bg-secondary py-3 font-display text-base font-black uppercase text-secondary-foreground"
              >
                ↩ Continue save
              </button>
            )}
            <button
              onClick={() => {
                setMenuOpen(false);
                goPhase("ladder");
              }}
              className="chunky chunky-press w-full rounded-2xl bg-secondary py-3 font-display text-base font-black uppercase text-secondary-foreground"
            >
              🪜 Shift Ladder
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                setCreditsOpen(true);
              }}
              className="chunky chunky-press w-full rounded-2xl bg-secondary py-3 font-display text-base font-black uppercase text-secondary-foreground"
            >
              🎬 Credits &amp; Contact
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                setPinOpen(true);
              }}
              className="chunky chunky-press w-full rounded-2xl bg-secondary py-3 font-display text-base font-black uppercase text-secondary-foreground"
            >
              🛠️ Dev Mode
            </button>
            {phase !== "intro" && (
              <button
                onClick={() => {
                  setMenuOpen(false);
                  goResetPhase("intro");
                }}
                className="chunky chunky-press w-full rounded-2xl bg-secondary py-3 font-display text-base font-black uppercase text-secondary-foreground"
              >
                🚪 Quit to title
              </button>
            )}
            <button
              onClick={() => setMenuOpen(false)}
              className="chunky chunky-press w-full rounded-2xl bg-primary py-4 font-display text-lg font-black uppercase text-primary-foreground"
            >
              Close ✕
            </button>
            {saveNote && (
              <p className="font-display text-xs font-black uppercase text-calm-foreground">
                {saveNote}
              </p>
            )}
          </div>
        )}
        {saveNote && (
          <div className="pointer-events-none absolute left-1/2 top-14 z-[70] -translate-x-1/2 rounded-full bg-calm px-3 py-1 font-display text-[11px] font-black uppercase text-calm-foreground shadow-md">
            {saveNote}
          </div>
        )}


        {creditsOpen && (
          <CreditsScreen
            onBack={() => {
              setCreditsOpen(false);
              setMenuOpen(true);
            }}
          />
        )}

        {clockInPrompt && (
          <div className="absolute inset-0 z-[95] flex flex-col justify-center gap-3 bg-background/95 p-6 text-center">
            <button onClick={() => setClockInPrompt(false)} className="ds-btn absolute left-2.5 top-2 flex h-10 items-center px-2.5 font-display text-xs font-black uppercase">← Back</button>
            <PunchMachine resume />
            <button
              onClick={() => {
                setClockInPrompt(false);
                loadProgress();
              }}
              className="chunky chunky-press w-full rounded-2xl bg-primary py-3 font-display text-base font-black uppercase text-primary-foreground"
            >
              Continue my saved shift
            </button>
            <button
              onClick={() => {
                beginNewShift();
              }}
              className="chunky chunky-press w-full rounded-2xl bg-secondary py-3 font-display text-sm font-black uppercase text-secondary-foreground"
            >
              Start a new shift
            </button>
          </div>
        )}

        {slotPicker && (
          <SaveSlotPicker
            mode={slotPicker}
            slots={slots}
            onSave={saveToSlot}
            onLoad={loadFromSlot}
            onChoose={chooseAutosaveSlot}
            onClose={() => { setSlotPicker(null); setPendingAutosave(null); }}
          />
        )}
        <PixelWipe stage={wipe.stage} />
      </div>
    </main>
  );
}

function IntroScreen({ saveNote, onPlay, onMenu }: {
  saveNote: string;
  onPlay: () => void;
  onMenu: () => void;
}) {
  useEffect(() => {
    playMusic("title");
    return () => stopMusic("title");
  }, []);

  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3 overflow-hidden p-6 text-center">
      <button
        onClick={onMenu}
        aria-label="Open menu"
        className="chunky chunky-press absolute right-3 top-3 z-30 flex h-11 items-center rounded-xl bg-secondary px-2.5 font-display text-xs font-black uppercase text-secondary-foreground"
      >
        ☰ Menu
      </button>
      <img
        src={receptionAsset.url}
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-background/10" />
      <TitleAmbience />

      <img
        src={logoAsset.url}
        alt="Shift Fight!"
        className="title-logo-fly relative z-10 w-[88%] max-w-[340px] -rotate-2 drop-shadow-[0_6px_10px_rgba(0,0,0,0.55)]"
      />
      <p className="relative z-10 -mt-1 text-sm font-semibold text-primary drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)]">
        One thumb. Four beds. Total chaos.
      </p>

      <div className="relative z-10 w-[82%] max-w-[300px] space-y-1.5 rounded-2xl border-2 border-border bg-card/90 p-2.5 text-left">
        <p className="flex items-center gap-2 text-xs font-semibold">
          <span aria-hidden="true" className="h-8 w-8 shrink-0" style={{ backgroundImage: `url(${bedIconAsset.url})`, backgroundSize: "200% 100%", backgroundPosition: "left center", imageRendering: "pixelated" }} />
          Tap the bed that needs you most
        </p>
        <p className="flex items-center gap-2 text-xs font-semibold">
          <img src={pagerAsset.url} alt="" width={32} height={32} className="h-8 w-8 shrink-0 object-contain [image-rendering:pixelated]" />
          Nail mini-games, bank the combo
        </p>
        <p className="flex items-center gap-2 text-xs font-semibold">
          <span aria-hidden="true" className="relative h-8 w-8 shrink-0 overflow-hidden"><DonPortrait pose="happy" className="absolute -left-[17px] -top-[10px] w-[66px]" /></span>
          Don't get fired by the DON
        </p>
      </div>

      {saveNote && (
        <p className="relative z-10 font-display text-xs font-black uppercase text-calm-foreground">
          {saveNote}
        </p>
      )}

      <button
        onClick={onPlay}
        className="chunky chunky-press relative z-10 w-[82%] max-w-[300px] rounded-2xl bg-primary py-4 font-display text-xl font-black uppercase tracking-wide text-primary-foreground"
      >
        Clock in ▶
      </button>
      <p className="relative z-10 w-[82%] max-w-[300px] text-[9px] leading-tight text-muted-foreground drop-shadow-[0_1px_2px_rgba(255,255,255,0.7)]">
        A silly, fast-paced work of fiction. Fictional patients, fictional meds. Definitely not medical or nursing advice... maybe 👀
      </p>
    </div>
  );
}

/** three named save files — used both for saving and for resuming a game */
function SaveSlotPicker({
  mode,
  slots,
  onSave,
  onLoad,
  onChoose,
  onClose,
}: {
  mode: "save" | "load" | "new" | "autosave";
  slots: SaveSlot[];
  onSave: (index: number, name: string) => void;
  onLoad: (index: number) => void;
  onChoose: (index: number) => void;
  onClose: () => void;
}) {
  const [naming, setNaming] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [replacing, setReplacing] = useState<number | null>(null);

  return (
    <div className="absolute inset-0 z-[90] flex flex-col justify-center gap-3 bg-background/95 p-5">
      <button onClick={onClose} className="ds-btn absolute left-2.5 top-2 flex h-10 items-center px-2.5 font-display text-xs font-black uppercase">← Back</button>
      {mode === "save" && <>
        <p className="font-display text-center text-2xl font-black uppercase">💾 Save game</p>
        <p className="text-center text-[11px] text-muted-foreground">Pick a slot and give this game a name.</p>
      </>}
      {(mode === "new" || mode === "autosave") && <>
        <p className="font-display text-center text-2xl font-black uppercase">Choose an autosave slot</p>
        <p className="text-center text-sm text-muted-foreground">All three slots are full. Choose which saved game to replace.</p>
      </>}

      {slots.map((slot, i) => {
        const empty = !slot;
        if (replacing === i) {
          return <div key={i} className="rounded-2xl border-2 border-primary bg-card p-3 text-center">
            <p className="font-display text-sm font-black">Replace “{slot?.name}”?</p>
            <p className="mt-2 text-xs text-muted-foreground">This game's autosaves will overwrite that saved game.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => setReplacing(null)} className="ds-btn py-3">Cancel</button>
              <button onClick={() => onChoose(i)} className="ds-btn ds-btn-go py-3">Use this slot</button>
            </div>
          </div>;
        }
        if (mode === "save" && naming === i) {
          return (
            <div key={i} className="rounded-2xl border-2 border-primary bg-card p-3">
              <input
                autoFocus
                value={name}
                maxLength={18}
                onChange={(e) => setName(e.target.value)}
                placeholder={`Save ${i + 1}`}
                className="w-full rounded-xl border-2 border-border bg-background px-3 py-2 font-display text-base font-black uppercase"
              />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  onClick={() => setNaming(null)}
                  className="chunky-press rounded-xl bg-secondary py-2 font-display text-sm font-black uppercase text-secondary-foreground"
                >
                  Cancel
                </button>
                <button
                  onClick={() => onSave(i, name)}
                  className="chunky-press rounded-xl bg-primary py-2 font-display text-sm font-black uppercase text-primary-foreground"
                >
                  Save here
                </button>
              </div>
            </div>
          );
        }
        return (
          <button
            key={i}
            disabled={mode === "load" && empty}
            onClick={() => {
              if (mode === "save") {
                setName(slot?.name ?? "");
                setNaming(i);
              } else if (mode === "new" || mode === "autosave") {
                if (slot) setReplacing(i);
                else onChoose(i);
              } else {
                onLoad(i);
              }
            }}
            className="chunky-press flex w-full items-center gap-3 rounded-2xl border-2 border-border bg-card p-3 text-left disabled:opacity-50"
          >
            <span className="font-display grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-base font-black text-secondary-foreground">
              {i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-display block truncate text-sm font-black uppercase">
                {slot ? slot.name : "Empty slot"}
              </span>
              <span className="block truncate text-[11px] text-muted-foreground">
                {slot
                  ? `Shift No. ${slot.data.level ?? 1} · ⭐ ${slot.data.points ?? 0} Wages · ${new Date(
                      slot.savedAt,
                    ).toLocaleDateString()}`
                  : mode === "save"
                    ? "Tap to start a new save file"
                    : "Nothing saved here yet"}
              </span>
            </span>
          </button>
        );
      })}


    </div>
  );
}
