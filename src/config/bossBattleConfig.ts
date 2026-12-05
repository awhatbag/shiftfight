/**
 * SHIFT FIGHT! — BOSS BATTLE CONFIGURATION
 * =========================================
 * Every tunable boss-battle number lives here. Edit values directly (e.g. on
 * GitHub) — nothing else in the codebase duplicates them.
 *
 * Units:
 *  - HP values are whole hit points.
 *  - Speeds are "arena widths per second" (1 = crosses the whole arena in 1s).
 *  - Times are milliseconds.
 *  - Positions are fractions of the arena (0 = left/top, 1 = right/bottom),
 *    measured at a character's feet (bottom-centre).
 */

export const BOSS_BATTLE_CONFIG = {
  /* Stage 4 encounter presentation/navigation; combat values below are unchanged. */
  encounter: {
    urgentHeading: "You've been summoned to an urgent meeting.",
    victoryHeading: "VICTORY!",
    defeatHeading: "DEFEAT!",
    fadeMs: 500,
    urgentHoldMs: 1200,
    countdownStepMs: 800,
    fightCueMs: 700,
    outcomeFadeMs: 500,
    outcomeFrameMs: 240,
    /** Mouth-only four-step flap: closed → part-open → open → part-open. */
    dialogueMouthFrameMs: 120,
    // Existing destination: the level ladder. No new level or reward is created.
    postVictory: "ladder",
    exitDestination: "ladder",
    // A fresh attempt replays the introduction and starts with the existing empty trolley HUD.
    retryIntroduction: true,
    outcomeSprite: { width: 0.42, bottom: 0.67 },
  },
  /* ---------------- health ---------------- */
  nurseMaxHp: 100,
  bossMaxHp: 100,

  /**
   * Boss phases by remaining health (percent of max).
   * Phase 1: above phase2At (100–61%) · Phase 2: phase3At < hp ≤ phase2At (60–26%)
   * Phase 3: hp ≤ phase3At (25–0%).
   */
  phases: {
    phase2At: 60,
    phase3At: 25,
  },

  /* ---------------- movement ---------------- */
  /** how fast the nurse follows your finger along her lane */
  nurseSpeed: 0.9,
  /** how fast the nurse walks in through the door at the start */
  nurseEntrySpeed: 0.25,
  /** Neil's chair-glide speed */
  bossSpeed: 0.22,
  /** Neil's speed multiplier at 0% HP (scales smoothly up as his health declines) */
  bossMaxSpeedMultiplier: 2.2,
  /** Neil pauses this long (random between min and max) between glides */
  bossPauseMinMs: 500,
  bossPauseMaxMs: 1600,
  /** Minimum fraction of Neil's pause duration at 0% HP (shorter pauses as health declines) */
  bossMinPauseScale: 0.2,
  /** Maximum mid-glide erratic direction-change rate (per second) at 0% HP */
  bossErraticReversalPerSec: 1.5,
  /** Minimum milliseconds between Neil's erratic mid-glide direction changes */
  bossErraticCooldownMs: 350,

  /* ---------------- damage ---------------- */
  damage: {
    /** HP removed from Neil per nurse projectile hit */
    nurseProjectile: 1,
    gooseAbility: 10,
    avocadoAbility: 5,
    pen: 1,
    roster: 5,
    clockInOut: 5,
    rejected: 5,
    bed: 10,
  },
  /** after taking damage the nurse can't be hurt again for this long */
  invulnerabilityMs: 1200,

  /* ---------------- nurse ammunition & combat ---------------- */
  /** Maximum number of projectiles the nurse can carry */
  nurseAmmoCapacity: 20,
  /** Milliseconds between automatic nurse throws while ammo remains */
  nurseFireIntervalMs: 800,
  /** Show subtle low-ammo warning when remaining ammo is at or below this number */
  lowAmmoThreshold: 5,
  /** Milliseconds the nurse must stay inside the trolley zone to refill to full */
  restockMs: 1000,
  /** Projectile travel speed in arena widths per second */
  nurseProjectileSpeed: 0.9,
  /** Visual projectile size as a fraction of arena height */
  nurseProjectileSize: 0.065,
  /** Projectile collision box (fractions of arena width and height) */
  nurseProjectileHitbox: { width: 0.06, height: 0.04 },
  /** Forgiving collision hitbox around Neil's visible sprite (fractions of arena width/height, offsetY from bossLaneY) */
  bossHitbox: { width: 0.18, height: 0.13, offsetY: -0.065 },
  /** Trolley restocking zone (fractions of arena width/height); used only after the player taps the trolley */
  restockZone: { minX: 0.02, maxX: 0.34, minY: 0.72, maxY: 0.98 },
  /** Brief throw facing duration when stationary */
  nurseThrowPoseMs: 350,
  /** Independent cooldown after pressing each nurse special button (milliseconds). */
  specialCooldownMs: 5000,

  /* Battle-local ability effects. Preserve the existing five-second button cooldown;
     unlock/consumption policy is deliberately not invented here. */
  nurseAbilities: {
    // 30% smaller; burst uses this same size. Contact is near Neil's centre, not his outer hitbox.
    avocado: { speed: 1.2, size: 0.063, rollStepMs: 100, splatterSize: 0.12, splatterOffsetY: -0.075, splatterOpacity: 0.25, flickerMs: 120, stunMs: 2000, burstMs: 500, impactRadius: 0.015 },
    /** Supplied four-frame anticlockwise star ring above Neil, visible only during the avocado stun. */
    stunStars: { frameMs: 160, width: 0.23, offsetY: -0.17 },
    goose: { speed: 0.8, attackMs: 1400, frameMs: 120, size: 0.16, cloudWidth: 0.46, outsideY: 1.06, doorClearY: 0.94, insideY: 0.93 },
    /** Feather puff only on appearance; hemisphere clips orbit behind/in front of the nurse. */
    pillow: { durationMs: 7000, size: 0.27, spinMs: 1600, edgeFadeMs: 250, startScale: 0.35, flickerMs: 60, puffFrameMs: 90, puffSize: 0.3 },
    /** Presentation only: one second longer than the previous reaction; goose crying starts after melee. */
    cryMs: { avocado: 3000, goose: 2400 },
    /** Crying art is drawn at the existing chair/body scale, bottom-anchored. */
    cryHeight: 0.17,
  },

  /* ---------------- Neil's offensive attacks — Stage 3 ---------------- */
  /** Nurse collision body: centered above her feet, in arena fractions. */
  nurseHitbox: { width: 0.065, height: 0.085, offsetY: -0.045 },
  /** Pause NEW attack selection after a phase changes; existing warnings remain valid. */
  phaseTransitionMs: 500,
  /** Random weighted selection; beds are exclusive to Phase 3. Overlap shares one safe corridor. */
  attackPhases: {
    /**
     * Escalation per phase: intervalMs is the gap between attack launches, speedMultiplier
     * scales projectile travel, cadenceScale compresses the shots inside one attack (pen
     * stagger, clock-in / bed wave gaps) and fallScale shortens the clock / stamp drop.
     * Phase 2 is noticeably faster than Normal; Phase 3 faster still.
     */
    1: { intervalMs: 3000, speedMultiplier: 1, cadenceScale: 1, fallScale: 1, penCount: 3, overlapChance: 0, maxPatterns: 1,
      weights: { pen: 30, clockIn: 20, clockOut: 20, roster: 15, rejected: 15, bed: 0 } },
    2: { intervalMs: 2100, speedMultiplier: 1.35, cadenceScale: 0.72, fallScale: 0.78, penCount: 5, overlapChance: 0.6, maxPatterns: 2,
      weights: { pen: 30, clockIn: 20, clockOut: 20, roster: 15, rejected: 15, bed: 0 } },
    3: { intervalMs: 1500, speedMultiplier: 1.7, cadenceScale: 0.5, fallScale: 0.6, penCount: 7, overlapChance: 0.85, maxPatterns: 2,
      weights: { pen: 25, clockIn: 15, clockOut: 15, roster: 15, rejected: 10, bed: 20 } },
  },
  /** Safe gap exceeds the nurse body; all concurrent lane patterns use the SAME gap. */
  attackSafeGapWidth: 0.25,
  /** A new safe corridor shifts left/right by this distance, still reachable within the warning. */
  attackGapShift: 0.18,
  /** Hand-level attack origin relative to Neil's feet. */
  attackSpawnOffsetY: -0.065,
  /** Bounds and pool limits prevent lingering attack sprites from accumulating. */
  attackMaxPatterns: 2,
  attackExitMargin: 0.15,
  /** Falling attacks enter from above the ceiling, never from mid-arena. */
  attackCeilingY: -0.15,
  /** Ground artwork holds then flashes/fades; REJECTED print holds for two seconds. */
  attackGroundHoldMs: 600,
  attackGroundFadeMs: 400,
  rejectedPrintHoldMs: 2000,
  attackFloorShakeMs: 250,
  attackFloorShakePx: 2,
  attackHaptics: { nurseHitMs: 80, raisedArmsMs: 35, floorImpactMs: 50 },
  /** Target shadows track longer in Normal, then shorten with each phase. */
  targetTiming: {
    1: { trackMs: 1200, clockWarningMs: 2000, stampWarningMs: 2300 },
    2: { trackMs: 800, clockWarningMs: 1600, stampWarningMs: 1900 },
    3: { trackMs: 400, clockWarningMs: 1200, stampWarningMs: 1500 },
  },
  bossAttacks: {
    /** Speeds in arena widths/second; hitboxes and sizes in arena fractions. */
    pen: { warningMs: 600, speed: 0.8, staggerMs: 130, spinDegPerSec: 720,
      width: 0.055, height: 0.035, visualWidth: 0.085 },
    clockIn: { warningMs: 1000, speed: 0.85, waves: 2, waveGapMs: 500,
      width: 0.105, height: 0.085, visualWidth: 0.15 },
    /** The marker follows for trackMs, then freezes; warningMs is the full telegraph duration. */
    clockOut: { fallMs: 450, impactMs: 220,
      width: 0.19, height: 0.11, visualWidth: 0.23 },
    roster: { warningMs: 1200, speed: 0.65, columns: 7,
      width: 0.12, height: 0.07, visualWidth: 0.1725 },
    rejected: { fallMs: 400, impactMs: 350,
      width: 0.25, height: 0.12, visualWidth: 0.32 },
    bed: { warningMs: 1500, speed: 0.7, waves: 3, waveGapMs: 650, smokeMs: 600,
      width: 0.095, height: 0.105, visualWidth: 0.14375 },
  },

  /* ---------------- presentation ---------------- */
  /** Counter atlas enlargement by phase (normal, flustered, dishevelled), anchored at the chair wheels. */
  bossPhaseScale: { 1: 1, 2: 0.82, 3: 0.8 },
  /** Extra shrink for Neil's left/right glide frames by phase (their cells are drawn larger than his resting pose). */
  bossPhaseMoveScale: { 1: 0.93, 2: 1, 3: 1 },
  /** Extra shrink for Neil's laughing frames by phase (their cells are drawn larger than his resting pose). */
  bossPhaseLaughScale: { 1: 0.9, 2: 1, 3: 1 },
  /** Extra shrink for Neil's raise-arms and throw-pens frames by phase (normal Neil's pose cells are drawn larger than his resting pose). */
  bossPhasePoseScale: { 1: 0.91, 2: 1, 3: 1 },
  /** Neil's chair-glide frame time */
  bossFrameMs: 140,
  /** Neil's turn-around frame time */
  bossTurnFrameMs: 160,
  /** gentle idle bob (fraction of Neil's height) and its cycle length */
  bossIdleBob: 0.012,
  bossIdleBobMs: 1400,
  /** how long Neil laughs after landing a hit */
  bossLaughMs: 1200,
  /** how long Dev Mode throw-pens pose plays */
  bossPoseMs: 1200,
  /** time per frame when Neil raises or lowers his arms */
  bossRaiseStepMs: 60,
  /** how long Neil holds his arms raised while shaking and glowing red */
  bossRaiseHoldMs: 2000,
  /** door animation frame time */
  doorFrameMs: 70,
} as const;

/**
 * Arena layout for Neil's office (fractions of the supplied 941×1672 artwork).
 * Kept beside the gameplay numbers so the playable lanes are easy to adjust.
 */
export const NEIL_ARENA_LAYOUT = {
  aspect: 941 / 1672,
  /** nurse walks along this lower lane */
  nurseLaneY: 0.84,
  nurseMinX: 0.14,
  nurseMaxX: 0.86,
  /** nurse height as a fraction of arena height */
  nurseHeight: 0.17,
  /** Neil glides along this lane just below his desk */
  bossLaneY: 0.385,
  bossMinX: 0.2,
  bossMaxX: 0.8,
  bossStartX: 0.5,
  /** height of one normal-Neil sprite cell as a fraction of arena height */
  bossCellHeight: 0.125,
  /** bottom door (measured from the "with door" reference artwork) */
  door: { centerX: 0.5, widthFrac: 0.267, bottom: 1.0 },
  /** restock trolley in the bottom-left corner (art is 1222×1259); nurse stops at restockX to refill */
  cart: { left: 0.02, widthFrac: 0.288, bottom: 0.985, restockX: 0.29 },
  /** Off-arena right HUD width, limited for portrait screens. */
  supplies: { widthFrac: 0.18, maxWidthPx: 72 },
} as const;
