# Roadmap

- [x] Tidy nurse customisation: remove stage lines/logo, centre heading, enlarge nurse, cut plant background, move die Randomize to bottom right, and show requested locked-item popup. Live desktop/phone checks passed for popup dismissal, locked selection unchanged, randomize and navigation controls; build OK.

- [x] Expand to the approved twenty Nurse Ranks, preserving Matron at Rank 5 and existing Career XP thresholds; shared shop rank gates, announcements, tier limits and NEW badges. All 239 tests passed; live desktop/phone shop verified Rank 1 restrictions, Rank 2 hiring, Rank 4 tier-five badge, Matron/Clinical Director/Rank 20 displays and Wages/seat limits. Fixed and live-checked single charges for hires and bed purchases; build OK.

- [x] Protect new-game autosaves by choosing the first empty slot or confirming replacement when all three are full; label each autosave with the chosen nurse name. Both paths exercised through actual shift-end saves, other slots preserved, phone-sized full-slot picker checked; 174 tests passed and build OK.

- [x] Restore Avocado Avalanche patient-call bells, retaining silent DON arrival and all pause protections. Live avalanche check confirmed no bell during a four-second paused wave and a bell when opening patient issues appeared after resume; 11 focused tests passed and build OK.

- [x] Balance comedic shift modifiers to zero for 3–5 stars and positive for 1–2 stars/collapse; retain negative jokes and add six neutral jokes. All 167 tests passed and build OK; full live-shift playthrough not checked.

- [x] Extend seated artwork with supplied solid bottom-edge pixels and reveal Priya’s existing legs; retain original sizing/anchors and upward bob, clip below the desk. All three players and full station checked on phone/wider desktop; 157 tests passed.

- [x] Raise only the seated playable nurse; restore Dot’s seated ponytail and atlas sitting cell, widen her shop portrait, inspect all 26 used cells. Phone checks passed for all three nurses and desktop female; 157 tests passed.

- [x] Replace supplied male/female/Priya/Dot walking and seated art with consistent pixel sampling. Live checks passed for all player poses/seating, male/female boss walking, Priya/Dot ward entry and Dot celebration after actual care; 157 tests passed and build OK.

- [x] Tidy title/save screens with supplied icons and top-left Back. Phone-sized live checks passed for menu-only settings, both saved-game screens, touch/wheel scrolling, bed taps after swiping and a lower bed revealed above the patient card; no browser errors. All 151 tests passed; build OK.

- [x] Add screen history with shared locker-room Back controls and finished-shift boundaries. Live full-shift check passed: summary → locker room, customisation/ladder → locker room, locker room → actual previous screen, and Back never reopened the finished ward; no browser errors. All 151 automated tests and the typecheck passed.

- [x] Add the supplied flashing pager before every ward bonus game's How to Play card, with synth beep, haptics and the existing slide-up game entrance; live phone-sized checks confirmed on/off layers, double vibration, instructions and mini-game launch, with 139 tests passing and no browser errors.

- [x] Audit fixes: Neil offered from the Shop after Shift 10, ladder picks launch the chosen shift, shared All-sound switch, auto-cancelled mini-game/ward timers, one call-countdown rule, ten unused images removed. 139 tests passed; fast-forwarded Shift 10 → Shop → Neil summons verified with no page errors. Unused template UI files left in place.

- [x] Double Neil's blue-button cooldowns to ten seconds and offensive attack damage; 52 focused tests passed, portrait battle confirmed reactivation at 10.1 seconds and actual Clock Out collision reduced nurse HP from 100 to 90, with no page errors. Other combat rules unchanged.

- [x] Play Final Stage throughout boss introductions and pre-battle dialogue, cut it before the countdown, and play Bloop for Neil's battle with retry/exit cleanup. Portrait browser verification observed the exact hand-off at 3, successful audio loads and no page errors; 20 focused tests passed.

- [x] Add Neil's dialogue-only mouth flap using three matching expressions derived from his supplied artwork; normal portrait verification confirmed all frames, a stationary body, removal at countdown and static reduced-motion presentation, with no browser errors and 50 focused tests passed.

- [x] Restyle Neil’s summons and conversation around the red title lettering; keep victory Neil stationary with only supplied mouth and ZZZ animation. Live introduction-to-victory flow verified at 448px, victory at 320px, fixed body and changing detail frames confirmed, no page errors; 16 encounter/progression tests passed.

- [x] Update Neil's summons with manual Continue and retro dialogue/buttons; 19 focused tests passed, portrait introduction verified and all three goose-to-cry transitions showed no visibility gaps or browser errors.

- [x] Stage 4: connect Neil’s introduction, supplied animated outcomes, complete retry/exit cleanup and existing Shift 10/save progression without changing combat.
- [x] Verify normal victory persistence with unchanged rewards, actual collision defeat and fresh retry, developer outcomes/save isolation, portrait artwork and 73 focused regression tests. Exit returns to the existing ladder; developer exit returns to Dev Mode.

- [x] Refine pillow depth/growth/flicker expiry, larger goose melee with post-cloud crying, smaller stepped avocado with central equal-size burst, and one-second-longer crying; 48 focused tests passed and portrait battle verified all effects with no page errors.

- [x] Add Dev-testable battle-local avocado (5 HP, two-second stun), goose (10 HP, door entry/exit, nurse firing gated during melee), and pillow (seven-second immunity) using supplied whole artwork and phase-appropriate crying sprites. 57 tests passed; live contact damage, 60/25 phase changes, actual barrage protection, effect lockout, trolley refill, firing, zero-HP freeze, unchanged saves and 320/390 portrait layouts verified without errors.
- [x] Unlock abilities on matching automatic catastrophe completion, persist ownership in existing saves, show image/description in matching catastrophe summaries and small image-only icons beneath the locker-room nurse. 23 focused tests passed; real automatic Avalanche awarded and saved avocado at its conclusion, shift-to-locker displayed only its small image, and normal Neil battle enabled avocado contact/stun while goose/pillow stayed locked; no browser errors. Dev completions grant nothing and existing cooldowns remain.
- [x] Integrate the supplied four-frame anticlockwise star ring during Neil's existing two-second avocado stun; all four frames and synchronous expiry verified in portrait Dev battle, HP 95 and saves unchanged, no browser errors; seven ability tests passed. Other artwork and gameplay unchanged.
- [x] Integrate supplied pillow whirlwind (remove border-connected white only) and eight-frame feather puff at activation/expiry; 13 focused tests passed, portrait Dev battle verified transparent spinning pillows, appearance/disappearance puffs, clean expiry and unchanged seven-second protection without browser errors.

- [x] Add game-wide fetched/decoded artwork loading with real progress, four concurrent downloads, retry and boss-specific loading before combat mounts; 41 tests passed, delayed-download boss entry, failed-download retry, normal ward entry and 320/390/1280 layouts verified without page errors. Custom loading artwork awaits the user's later design.

- [x] Speed up Neil's attacks in phase 2 and faster still in phase 3 (interval, travel speed, shot cadence, drop time, reliable overlaps) and stop finished floor art blocking the next pattern; 55 tests passed, live 24s windows showed 5 → 8 → 11 attacks per phase without page errors.

- [x] Refine Neil attack origins, remove gameplay names/requested warnings, shorten target tracking by phase, retain REJECTED for two seconds, add ground linger/fade/shake/haptics and enlarge rosters/beds with mid-smoke emergence; 42 tests passed, all six live attacks, ground print expiry, haptic calls, trolley restocking and 320/448 portrait layouts verified without page errors.

- [x] Stage 3: crop supplied Neil attack artwork, implement six warned/fair attack patterns and collision-only nurse damage/invulnerability, preserve Stage 2 and freeze combat at zero HP without progression rewards.
- [x] Stage 3: configurable random phase scheduling and isolated developer attack/HP/reset controls; 37 focused tests passed, all six actual hits/dodges, 60/25 phase atlas rows, 1200ms invulnerability, two concurrent safe-corridor patterns, unchanged save progress, firing/restocking and 320/390/448 portrait framing verified without page errors; no battle timer or missing assets, Stage 4 outcomes deferred.

- [x] Pixelate the Neil trolley restock timer and add visible independent five-second blue-button cooldowns; 16 focused tests pass, live repeat-tap blocking, reactivation, restocking and portrait/desktop layouts verified without page errors.

- [x] Neil 10.1: life bars above the arena and supplies in an independent right sidebar with empty space for future special moves; seven existing tests passed, live empty/refill/throw, sidebar tap isolation and arena drag checked at 448×877, 390×844, 320×568 and desktop, no page errors, build OK.

- [x] Give staff exclusive call assignments, reroute interrupted journeys and refund unused cooldowns; 32 focused tests pass, build OK. Live mobile shift showed separate Barry/Priya calls and player resolution redirected Priya from call 2 to call 3 with cooldown 0, no page errors; no-replacement refund covered by unit tests.

- [x] Add bounded, non-interactive title avocado/goose/pillow decorations behind controls; three timing/limit/expiry tests passed, live title showed all three with at most two objects, expired objects removed, no page errors and Clock in unmounted the layer; build OK.

- [x] Add Compression Socks, Diet Cola, Coffee and Box of Chocolates with pixel-art icons and existing equipment effects; eight item/progression tests passed and build OK. Full browser purchase/next-shift check remains unverified because the test did not reach the shop.

- [x] Split rear desk/front counter layering without changing walking paths or other ward furniture; live mobile shift verified nurse fully visible in the front lane (depth 33 above desk layers 18/28), no runtime errors, build OK.

- [x] Add pillow-search card dismissal, close control and empty-floor dismissal; mobile browser verified search leaves the request active, collection and delivery resolve it, and both dismissal controls work; pillow tests passed and build OK.

- [x] Add local ward/shop error recovery and bounded, failure-safe audio; all 36 tests passed, build OK, and both boundaries handled intentional browser render failures with working recovery controls (isolated probes, not a naturally occurring crash).

- [x] Add smooth southward ward camera tracking without changing the answer tray or inventing southern artwork; live patient views checked at 606x958 and 390x844, and 23 movement/catastrophe tests passed.

- [x] Make goose obstruction unmistakable with an anchored shoo button, tappable goose and nurse reaction; live goose tap showed SHOOING, removed both cues and resumed travel; 17 goose/scheduler tests passed.

- [x] Register Goosepocalypse with supplied isolated-frame artwork and 25 patient problems.
- [x] Add 15 more goose patient problems including eggs and feathers (40 total).
- [x] Add staggered door entry, path roaming, flights, physical attacks and nurse/staff shooing.
- [x] Add paused sequential exit, DON outcomes and unresolved-call preservation.
- [x] Run focused rules tests and live Goosepocalypse/Avocado checks; staff obstruction is covered by pure tests rather than a hired-staff live run.

- [x] Protect the summary from presentation errors and verify shift-to-shop recovery without changing saved rewards.

- [x] Create reusable animated pixel nurse renderer and sprite state model (sprite sheets cropped from the supplied nurse artwork).
- [x] Expand character cosmetics with future real-money locked hairstyles and scrubs.
- [x] Replace character preview and controls with the complete reference-board selection.
- [x] Connect selected appearance, facing, seating, and interactions to the ward.
- [x] Preserve save compatibility and existing gameplay/pathfinding/layering.
- [x] Verify character selection and ward animations at mobile size (Playwright, 420x900).
- [x] Apply saved skin and hair colours to the supplied nurse artwork in preview and ward.
- [x] Verify immediate preview updates, ward consistency, and saved persistence.
- [x] Add the Level 3 Avocado Avalanche catastrophe using the supplied artwork.
- [x] Add a Dev Mode trigger for the Avocado Avalanche.
- [x] Restore direct avocado patient interactions with complaint, problem, and actions shown together.
- [x] Avocado Avalanche: normal patient flow, 0.5s follow-up problems, tallied outcome, DON conclusion art, job-security impact
- [x] Avocado Avalanche intro: player-dismissed continue button with rotating avocado names
- [x] Refine the Cannula mini-game into detailed 32-bit pixel art (higher-density grid, contoured arm/hand, organic veins, detailed catheter)
- [x] Move the cannula to the right side of the screen, needle pointing inward

- [x] Refactor WardScreen into focused modules without changing gameplay.
- [x] Clock in with an existing save now prompts Continue saved shift (opens save slots) or Start a new shift; Continue save button removed from the title screen.
- [x] Use the supplied east-west collision map for randomly selected avocado collisions and stepped rolling animation.
- [x] Patient names now change every shift with anti-repeat rotation (no patient repeats in consecutive shifts).
- [x] Place the first supplied patient bed at an unlocked bed each shift, matching existing bed dimensions and preserving bed layers, positions, and shadows.
- [ ] Add remaining patient bed variants when supplied, so graphics can rotate between different patients across shifts.

- [x] Restyle the 3-2-1 / Time's Up shift-end countdown in red, smooth detailed pixel-art style (no racing flags).
- [x] Add the approved progression/reward layer: ward level tab, combo feedback, staged summary, level-up travel, and real unlock reveals.
- [x] Show a How to Play card (with 1/3 ward speed note, Abandon kept) every time a mini-game starts.
- [x] Make the shop category buttons bigger and equal size (fixed height, larger text, shortened labels).
- [x] Boss 10.1: nurse trolley bottom-left, tap to restock, bounces while refilling
- [x] Neil 10.1: supplied empty/refilled left supply grid, cut-out projectiles and manual Dev Mode nurse throw/refill controls; seven tests passed and live mobile/desktop refill, throw, empty lockout and repeat refill checked; automatic throwing timing deferred as requested.
- [x] Shift 10+: missing ability tokens fall one by one, bounce and spin; nurse walks to collect, token flies to points, red "Skill unlocked!" pop-up.
- [x] Nurse customisation restyled as a single-scroll punch-clock / timecard station (wall recorder, staff mirror, attendance card, locker rack, punch lever with stamp).
- [x] Match the supplied character customisation reference, preserve Back/Menu, use the red title logo, and animate the supplied punch machine; desktop and 476×568 live checks passed for hair choices, menu and clock-in, with 143 regression tests passing.
- [x] Replace only non-binary ward/boss nurse with supplied five-row artwork; padded direct crops, separate left/right 1–2–3–2 cycles, existing care actions and freeze support. Live inspector, selected-character ward and boss movement verified; female/male unchanged, 147 tests passed. Dedicated colour masks await the user's upload.

- [x] Rename Points to Wages, XP to Career XP and shift Lvl to Shift No.; keep nurse Rank distinct and preserve earnings/saves. Phone-sized live check passed for saved game, ladder, ward, bonus offers, shift summary and shop; all 157 tests passed and build OK.
