<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

East-to-west catastrophe hazards sample their stepped sprite centre against the shared invisible mask derived from the supplied collision map; this keeps collisions artwork-accurate and reusable without bed geometry.

Patient action button order is shuffled once when each ActiveEvent is created, including catastrophe problems; keeping it on the event prevents reshuffling during renders or bed switches while preserving action-specific styling and outcomes.

Patient bed artwork is registered in src/game/patientBeds.ts and rendered within the existing Bed sprite at its existing WardScene slot and stacking layer; every sprite keeps the common bed width and wheel baseline (taller canvases only add headroom and are bottom-anchored) so new beds drop in without changing ward geometry or floor shadows.

Reward presentation derives rank changes and unlocks from the existing XP, shift-level, and shop registries; it never owns or recalculates progression state.
Summary rendering is isolated by a local error boundary after rewards are committed; its recovery uses the same fired-or-shop destination so a presentation failure cannot discard progress or bypass dismissal.

Automatic catastrophe timing is decided only by the pure scheduler in src/game/catastrophes.ts (gap, rotation, eligibility) and persisted in the save; each catastrophe definition owns its own gameplay and duration, and Dev Mode launches never advance the schedule, so new events only need registering. Level gates live on each definition: Avocado Avalanche is `level: 3` only and Goosepocalypse is `minLevel: 4`, so Level 3 always gets the Avocado Avalanche.

Goosepocalypse uses a bounded pure goose runtime with shared ward routes and door holds; completed physical melee interactions feed the existing patient factory, while sequential exit uses a separate clock to freeze all other gameplay and preserve unresolved calls. Supplied goose poses are component-separated into padded, baseline-aligned cells to avoid adjacent-frame bleed.
Goose obstruction controls are anchored inside the shared ward scene to the blocking goose and use the existing shoo handler; this keeps both goose taps and the callout aligned without duplicating movement logic.

DON visits end their gameplay reactions when departure starts, but retain the ward sprite until its shared navigation route reaches the top doors; this prevents timed visits from removing her mid-walk.

Hired staff spawn behind the top doors and walk to their station chair via the shared staff runtime (enterAt/attendUntil in StaffRuntime); character art (e.g. BarrySprite) only renders that runtime, so new staff sprites need no movement logic.
Staff dispatch shares a pure call-reservation selector across automatic, manual and interrupted journeys; same-tick resolved IDs are excluded so pending React removals cannot cause duplicate care.
Hired staff animation uses runtime path presence for walking and position deltas only for facing; shared frame selection excludes the terminal standing cell so stationary ticks cannot interrupt a journey with an action pose.
- Shop staff portraits are CSS crops of each staff member's supplied sprite sheet, registered in src/components/game/StaffPortrait.tsx; staff without artwork fall back to their emoji, so new artwork only needs a registry entry.

Ward camera tracking translates the complete scene in presentation only, measuring the existing answer panel and preserving all world coordinates, navigation and stacking; camera motion freezes with gameplay and respects reduced motion.

Nurses' station occlusion uses separate rear-desk and front-counter clips of the supplied artwork; walking characters (including staff without sprites) share floor-position depth so front-lane walkers remain visible without altering navigation or other ward layers.

Patient-card dismissal only clears WardScreen selection, leaving calls and journeys intact; the scene ignores bubbled interactive-control taps so closing the card cannot interfere with bed, pillow, staff or goose actions.

Ward and shop rendering failures unmount locally and return to the title without awarding a shift or resetting progression; audio recovery cancels active playback, fades and autoplay retries. Sound effects use bounded cleanup pools so failed or interrupted playback cannot accumulate nodes.

Shop refreshments reuse the gear registry and existing one-per-category equipment slot, remaining owned between shifts rather than adding a separate consumable inventory.

Title decorations use an isolated, bounded presentation runtime with expiry pruning and unmount cleanup, never catastrophe or ward gameplay state.

Boss battles: tunables live only in src/config/bossBattleConfig.ts, progression rules (unlock after a level, gate the next level, phases) are pure helpers in src/game/bosses.ts stored as a separate bossProgress save field, and BossBattleScreen renders crops of supplied art; this keeps ward saves untouched and new bosses registry-only. Dev launches never write progress.
Neil uses one uniform, bottom-anchored atlas cut from the supplied per-phase sheets (phase block × animation row), so swapping artwork only needs a re-cut, not new frame logic.
Neil's presentation applies config-owned phase scale compensation to both sprite dimensions before bottom anchoring; this offsets atlas enlargement without changing poses, movement or gameplay.
Neil's nurse combat (auto-fire, straight-line projectiles, Neil hitbox damage, low-ammo threshold, and zone-based trolley restocking) uses pure helpers in src/game/nurseProjectiles.ts driven exclusively by src/config/bossBattleConfig.ts.
In-flight supply stepping and hit removal share stepNurseProjectile; goose melee disables only damage, keeping travel and off-arena cleanup active.
Boss health bars and the right supply/action column live outside the arena pointer surface; only the arena scales world geometry, keeping future action taps separate from movement.
Nurse specials use battle-local effects and cooldowns; catastrophe completion awards deduplicated ownership in existing saves through nurseCollectibles helpers, never Dev completions. Shared non-interactive collectible artwork renders reward and locker displays.
Neil's stun ring uses four padded cells cropped directly from the supplied sheet; frame timing derives from remaining stun time so the visual freezes and expires with its existing gameplay effect.
Pillow hemispheres share one rotating image behind/in front of the nurse; growth, activation-only puff, flicker expiry and separate post-melee crying clocks never extend protection or combat interruption.

Neil attacks share a safe corridor and one-shot floor impacts; visual expiry is separate from damage. The bounded runtime never saves or awards rewards.

Neil's existing simulation owns intro/countdown/active/outcome states; a single terminal transition clears combat effects before reporting victory once. Launch/retry share createBattleSim in bossBattleState.ts, not timers or controllers. The existing Neil-first lethal update order breaks ties. Dialogue lives in neilDialogue.ts; encounter presentation/navigation uses bossBattleConfig.ts. Shop continuation respects pendingBoss, while developer progression previews use isolated progress and never invoke saved completion.

The summons advances only on Continue; crying artwork stays mounted with the normal atlas as a loading fallback, and the melee cloud occludes Neil without hiding his sprite to prevent transition gaps.

Neil's victory presentation layers a fixed supplied sleeping pose with a mouth-and-ZZZ-only atlas driven by the existing outcome clock; this prevents body motion without changing outcomes or defeat animation.

Ability floor tokens are scheduled by pure helpers in src/game/abilityTokens.ts from owned abilities and the shift clock, and reuse the nurse journey and collectible save field; this keeps catastrophe unlocks and token pickups one ownership system. Dev-dropped tokens never save.

Nurse customisation is a CSS-only punch-clock screen (punch-* utilities in src/styles.css); its stamp only delays the unchanged onConfirm, so the route still owns navigation.

Delayed one-shot UI timers in mini-games and WardScreen use useLater (src/hooks/use-later.ts) so a closed screen cannot report a late result; play(picked) launches a ladder-chosen shift directly while Continue checks pendingBoss with the last playable level, and end-of-shift saves spread currentSaveData so new save fields are never dropped.
