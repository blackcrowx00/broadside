# Roadmap

## Phase 1: foundations (done 2026-12-21)
- [x] Team hired (broadside #1, merged 2026-12-20).
- [x] Heron: art pass 1, a much better Sunny Tropics sprite set (ship with turning angles, enemies, boss, pickups, tiles), shown on a page the owner can open next to the Lab concept.
  - Art pass 1 drawn 2026-12-20: palettes and sprites in `web/art/`, review page at `art/review/index.html` (serve the repo, then open it), notes in `art/README.md`. Jack approved (broadside #3). Pass 2 list: cleaner diagonal ship views, less smoke over the player in crowds, owner feedback.
  - Art pass 2 drawn 2026-12-20 (owner's review notes): 360 × 165 view on the review page, three player ship classes in 16 directions with upgrade parts and sail/trim colours, seven new enemies (squid, crab, mermaid, pirate sloop, sea horse, whale, harmless tuna), health pack, port buoy and off-screen arrow, Fort Barnacle redrawn as one creature, smaller smoke. Jack approved (broadside #5). Pass 3 list in `art/README.md`.
- [x] Skua: `docs/RULES.md` v1: the run (three legs, ports), cannons all around, level-ups, wave and screen-coverage limits, gold and doubloons.
  - 2026-12-20: owner's 8 answers written in (3 cards with Lucky Doubloon rerolls, caps agreed and growing by leg, all-around cannons, buoy arrow, wider 360 × 165 view, 7 new foe types and health packs); the last open item (ship variants) answered the same day (broadside #4). Jack approved (broadside #2).
- [x] Tern: bring the Lab prototype in as the start of `web/engine/` and `web/js/`, set up `npm test` and `npm run simulate`, and the offline web app shell (service worker and version).
  - 2026-12-20 (branch `agent/tern/prototype-in`, v0.1.0): a playable page in `web/` (`npm start`, open on a phone held sideways). The pure engine runs the prototype loop with Heron's sprites: the sloop in 16 headings, all 11 foe types, gems, coins, health packs, smaller smoke, deep-water tiles. Floating thumb pad, arrows/WASD, pause menu, turn-your-phone screen, safe areas. "Leg 2 preview" and "Leg 3 preview" buttons show the later foes. Works offline after the first visit.
  - `npm test`: 76 tests. `npm run simulate`: 6 seeds × 3 legs, 0 stuck runs; it prints screen coverage and CAP-7 lull flags. `npm run check:browser`: Chromium smoke check (keys, touch drag, aiming, pause, rotate, offline, fps). Headless Chromium at iPhone size: 60 fps with 300 and with 600 foes (software drawing, so only a rough guide; a real iPhone check is still needed).
  - Not in this build (next phase, the vertical slice): level-up cards, other weapons and crew, chests, the Storm Front, the port, the boss. A leg that reaches 4:30 shows a "Leg survived" screen in place of the Storm Front.
  - **Rules coverage** (a test per rule, with the ID in its name):
    - Implemented: DET-1 to DET-6; MOVE-1 to MOVE-10; GUN-1, GUN-3, GUN-4, GUN-5, GUN-9; FOE-1 to FOE-4, FOE-6, FOE-8 to FOE-17; HEAL-1; WAVE-1 to WAVE-9; CAP-1 to CAP-6 (CAP-7 is reported by `npm run simulate`); XP-1 to XP-4; GOLD-1, GOLD-4; RUN-3, RUN-4, RUN-6, RUN-7.
    - Partly: FOE-5 (gem and coin; the elite's chest waits for chests), XP-5 (levels and carry-over; the picker is next phase), RUN-2 (sea part; rerolls, banishes and Shipyard ranks wait for those features).
    - Not yet: RUN-1, RUN-5, RUN-8 to RUN-10, STORM-1 to STORM-8, BOSS-1 to BOSS-5, GUN-2, GUN-6 to GUN-8, GUN-10, GUN-S1 to GUN-S3, CREW-1 to CREW-4, EVO-1 to EVO-7, CHEST-1 to CHEST-4, FOE-7, LVL-1 to LVL-10, GOLD-2, GOLD-3, META-1 to META-6, PORT-1 to PORT-4, SHOP-1 to SHOP-6, TAV-1 to TAV-13, HT-1 to HT-7, WHL-1 to WHL-5, DET-7.
  - For Skua: the numbers marked "(prototype value, Skua to confirm)" in `web/data/sim.js` and `web/data/weapons.js`, and the new key `waves.leg1.elite`. For Heron: `web/styles.css` is a plain working shell to restyle; two foes use a sprite id that differs from the rules id and isn't in the art README table (`raider` → `rowboat`, `seaSerpent` → `serpent`); the game screens use the system font until a game font is chosen.
- [x] Petrel: a playtest check for screen coverage and stuck runs.
  - 2026-12-21 (branch `agent/petrel/coverage-playtest`): `npm run playtest` (100 seeds × 3 legs, caps on, caps off and lulls off; about 20 minutes on 4 cores) and `npm run test:e2e` (Chromium, three sideways phone sizes with the notch emulated). Report in `docs/PLAYTESTS.md`.
  - Found: no stuck runs in 1,800. Leg 3 coverage reaches 44.7% against the 0.25 cap (the foe cap's herd of 300 sails into view; the coverage gate only stops spawns). Many lulls end above 10% (CAP-7). The browser and Node play the same seed differently (`Math.sin`, `Math.cos` and `Math.atan2` round differently). Level 6 at 1:00 can't be reached with the current first minute (79 XP needed, about 71 on offer). Phones all pass.
  - For Skua: the coverage options and the pace question in `docs/PLAYTESTS.md`. For Tern: the trig drift between engines.
- [x] Skua: foe caps changed to 200, 220, 240 by leg (owner's pick, 2026-12-21, after Petrel's playtest). Leg 3's worst coverage falls from 44.7% to 33.0% (50 seeds); revisit once level-up cards exist.
- [ ] Name: parked; "Broadside" stays the working title for now (owner, 2026-12-20). The Lab's name list is in crows-nest-hq.

**Next:** Phases 1 and 2 are done (0.2.0, 2026-12-21; the name stays parked). Phase 3, Content, is under way.

## Phase 2: vertical slice (done 2026-12-21; owner started it 2026-12-21)
The owner's slice: one full sea leg with real art, a port and the boss. Leg 1 gets the full finish (level-ups, the weapons and crew in `docs/RULES.md`, chests, the Storm Front, real art and HUD); the port has the Shipwright and Cast Off; Fort Barnacle ends the run with Victory or a loss, the results screen and banked doubloons. To get from the port to the boss, the run frame follows the rules as written (`run.legs` stays 3), with legs 2 and 3 on today's preview waves until the Content phase. The tavern games and the Shipyard stay in the Content phase. Each item below is one branch and one pull request; Jack checks each one; Corvin merges when the tests pass.
- [x] Corvin: 0.1.1, so phones pick up the new foe caps (broadside #9 changed `web/data/` without a version bump); this plan.
- [x] Tern: level-ups and weapons. The picker with reroll, skip and banish; Powder Kegs, Parrot Familiar and Mortar; the crew; stats (XP-5, XP-6, LVL-1 to LVL-9, GUN-2, GUN-6 to GUN-8, GUN-10, CREW-1 to CREW-4). A plain picker screen; Heron restyles it later.
  - 2026-12-21 (branch `agent/tern/level-ups`, v0.1.2): each level-up pauses play and opens a plain picker (3 cards, keys 1 to 3, Reroll, Banish, Skip; taps locked for 0.4 s). Powder Kegs, Parrot Familiar and Mortar fire; the 7 crew and their stats work; `gun.mode` "sides" swaps in side cannons (GUN-S1, GUN-S2). Kegs, parrots, shells and blasts are plain stand-in shapes until Heron's sprites. The bot picks cards with a seeded rule, so `npm run simulate` and `npm run playtest` play with upgrades.
  - Tested: XP-5 and XP-6, LVL-1 to LVL-9, GUN-2, GUN-6 to GUN-8, GUN-10 (both modes), CREW-1 to CREW-4, RUN-2 (picker part), MOVE-10 (picker part). `npm test` 100 tests; `npm run simulate` 0 stuck; `npm run check:browser` and `npm run test:e2e` pass.
  - Playtest (20 seeds, caps on): leg 3's worst coverage is 38.4% (cover pass; 27.8% in a normal run); leg 1 is level 3.5 at 1:00 and 9.0 at the end (targets 6 and 15).
  - For Skua: the readings and prototype values in `docs/DECISIONS.md` (2026-12-21, Tern). Left for later items: LVL-10 (chests and shop), evolutions (EVO rules), GUN-S3, and Shipyard ranks (0 for now).
- [x] Tern: chests and evolutions (FOE-5, CHEST-1 to CHEST-4, EVO-1 to EVO-7, LVL-10).
  - 2026-12-21 (branch `agent/tern/chests`, v0.1.3): the Sea Serpent drops a chest; sailing over it opens a plain reveal screen (the reward is already applied; it ends by itself after 3 s, or at once with a tap, Enter or Space). From leg 2, a chest evolves a full recipe instead: Thunder Battery (more shots, a ring of 12 balls every 4th volley) or Blackpowder Wake (kegs twice as often, chain blasts). The bot closes reveals at once and steers for chests. Chests are a plain box until Heron's sprite.
  - Tested: FOE-5 (chest part), CHEST-1 to CHEST-4, EVO-1 to EVO-7, LVL-10 (chest part), GUN-S3 (sides), MOVE-10 and RUN-3 (chest part). `npm test` 117 tests; `npm run simulate` 0 stuck; `npm run check:browser` (now with the chest reveal) and `npm run test:e2e` pass.
  - Playtest (20 seeds, caps on): leg 3's worst coverage is 38.4% (cover pass; 27.8% in a normal run); leg 1 is level 3.5 at 1:00 and 9.1 at the end (targets 6 and 15).
  - For Skua: the readings and prototype values in `docs/DECISIONS.md` (2026-12-21, Tern, chests). For Petrel: the chest screen could join the e2e layout check. Left for later items: LVL-10's shop part (SHOP-3), the build view's ghost slot (EVO-7 marks the recipe; nothing draws it yet).
- [x] Tern: the whole run. Storm Front and Port Buoy, the port with Shipwright and Cast Off, Fort Barnacle, Victory, the results screen and doubloon banking (RUN-1, RUN-5, RUN-8 to RUN-10, FOE-7, GOLD-2, GOLD-3, STORM-1 to STORM-8, PORT-1 to PORT-4, SHOP-1 to SHOP-6, BOSS-1 to BOSS-5, META-1, META-2, META-6, DET-7). The Tavern button shows "coming later".
  - 2026-12-21 (branch `agent/tern/whole-run`, v0.1.4): a run is now three legs. At 4:30 on legs 1 and 2 the Storm Front begins (a short banner, play goes on): spawning stops, the loot flies in, and the ship sails for the Port Buoy (an arrow at the screen edge points to it) ahead of a dark storm wall. In port: a free repair, the Shipwright (4 offers, Buy, Lock, Reroll, Repair), the Tavern (shown, "coming later") and Cast Off. Leg 3 ends with Fort Barnacle (rings of shots, escorts, enrage). Victory or sinking opens the results screen (RUN-9); the doubloons are banked in a small versioned save on the phone first. The "Leg 2/3 preview" buttons are gone; `?leg=2` or `?leg=3` still starts a run there for testing. Plain screens; Heron restyles them.
  - Tested: RUN-1, RUN-2 (Shipyard part, ranks still 0 in play), RUN-3 (port part), RUN-5, RUN-6 (storm and boss), RUN-8 to RUN-10, FOE-7, GOLD-2, GOLD-3, STORM-1 to STORM-8 (STORM-8 through the arrow maths in `web/js/hud.js`), PORT-1 to PORT-4, SHOP-1 to SHOP-6, LVL-10 (shop part), BOSS-1 to BOSS-5, META-1, META-2, META-6, DET-7; and Jack's four #12 notes. `npm test` 160 tests; `npm run simulate` plays 6 whole runs twice (0 stuck); `npm run check:browser` (now with the storm, port, Shipwright, boss, Victory, sunk, results, save and an autopilot whole run) and `npm run test:e2e` pass.
  - Playtest (20 seeds, caps on, whole runs): the bot wins 2 of 20 (sunk on leg 1: 2, leg 2: 4, leg 3: 12); unsinkable it sinks the boss in all 20. Level 3.5 at 1:00 and 9.2 at the end of leg 1 (targets 6 and 15). Worst coverage per leg (unsinkable pass) 27.4%, 27.8%, 50.9% (leg 3: a herd sailing into view at 254 s, seed 56433). Boss fight 177 s mean in the bot's two wins; 235 s mean unsinkable (136 to 391 s).
  - For Skua: the readings and the one new prototype value in `docs/DECISIONS.md` (2026-12-21, Tern, whole run); leg 3's coverage now that runs arrive with full builds. For Petrel: the e2e "leg-survived screen" check now sees the Storm Front banner; the port, Shipwright and results screens could join the layout check. For Heron: the port, Shipwright, results, banners, storm wall and boss HUD are plain.
- [x] Heron: real art for the slice: the picker, chest reveal, port, Shipwright and results screens, the HUD (hull, XP, timer, gold, buoy arrow), and the art pass 3 list for leg 1's sea, ship and foes.
  - 2026-12-21 (branch `agent/heron/slice-screens`, v0.1.5): every slice screen restyled in Sunny Tropics (picker, chest reveal, port, Shipwright, results, banners, pause), a new HUD with icons, 26 icons (weapons, evolutions, crew, fill-in cards, port, HUD, banners, open chest), and sprites for the kegs, parrots, mortar shells, keg and mortar blasts, the chest, the storm wall, the boss's volley and the sloops' balls. Art pass 3: a sinking animation for every foe. Before and after screenshots on the review page (`art/review/`, section "Pass 3").
  - Checked: `npm test` 161 tests; `npm run simulate` 0 stuck; `npm run check:browser` passes (300 foes 58 fps, 600 foes 59 fps); `npm run test:e2e` passes.
  - Left for later (art/README.md "Still to come"): enemy turning and attack frames, the tavern screen, a drawn port scene, a game font (owner's call).
- [x] Tern: review follow-ups (Jack's notes on #12 to #15). 2026-12-21 (branch `agent/tern/review-fixes`, v0.1.6): a save that is JSON but not a save object is kept aside like an unreadable one; each unreadable save is kept, numbered, up to 3 (then the oldest goes); test runs (`?god`, `?auto`, `?leg`, `?target`) don't bank and the results say "test run, not banked"; blast events carry their weapon and foe shots the foe that fired them, and the renderer draws from those. `npm test` 166 tests; `npm run simulate` 0 stuck; `npm run check:browser` and `npm run test:e2e` pass.
- [x] Skua: healing options for the owner (`docs/healing-options.md`). Owner picked Flotsam crates and the Salvager on 2026-12-21; rules HEAL-2 to HEAL-7 and CREW-5 in `docs/RULES.md`.
- [x] Tern: build Flotsam crates and the Salvager (HEAL-2 to HEAL-7 and CREW-5), and make the `crew.salvager.hullPerSink` row in the `docs/RULES.md` Starting values table a plain `0.1` once `web/data/crew.js` has the key, so the data test checks it.
  - 2026-12-21 (branch `agent/tern/healing`, v0.1.7): a flotsam crate bobs up 48 to 80 px from the ship every 25 s (at most 2; a new one replaces the oldest; none in a storm, and the storm opens any left); sail over it when hurt for a health pack. The Salvager crew repairs 0.1 hull per foe sunk per level. The crate is a plain box and the Salvager card uses the Patch Hull icon until Heron's art. The bot heads for the nearest crate when it is missing half a pack or more. New data file `web/data/flotsam.js`; `crew.salvager` in `web/data/crew.js`; the Starting values row is now checked.
  - Tested: HEAL-2 to HEAL-7, CREW-5 (and the HEAL-3 data check). `npm test` 181 tests; `npm run simulate` 0 stuck; `npm run check:browser` (now with a crate pickup) and `npm run test:e2e` pass.
  - Playtest (30 seeds, caps on, whole runs): the bot wins 12 of 30 (sunk on leg 2: 3, leg 3: 15; 0.1.4 was 2 of 20). Worst coverage per leg (play pass) 26.0%, 28.5%, 39.5%; unsinkable 24.5%, 28.4%, 41.6%. Leg 1 is level 3.7 at 1:00 and 9.0 at the end (targets 6 and 15).
  - For Skua: the readings in `docs/DECISIONS.md` (2026-12-21, Tern, Flotsam crates). For Heron: the crate sprite and the Salvager icon (next item).
- [x] Heron: flotsam crate sprite and Salvager icon
  - 2026-12-21 (branch `agent/heron/crate-art`, v0.1.8): a pale crate of ship's stores (16 × 14, cross brace, a strand of weed, 4 bob frames in moving foam), drawn so it can't be mistaken for the chest or the health pack; a 5-frame break-open effect (flash, boards and splinters, a ring of foam) on `CRATE_OPEN`; the Salvager's own icon, a grappling hook on a rope. `web/js/render.js` draws the crate with `drawPool` and plays the effect; `web/js/icons.js` drops the Patch Hull stand-in. No engine or data changes. Before and after shots on the review page (Pass 3).
  - Checked: `npm test` 181 tests; `npm run simulate` 0 stuck; `npm run check:browser` passes (300 foes 59 fps, 600 foes 60 fps); `npm run test:e2e` passes.
- [x] Skua: balance pass from the playtests (early level-up pace, caps once level-ups exist). Now follows the healing build, and includes leg 3's damage.
  - 2026-12-21 (branch `agent/skua/balance-pass`, v0.1.9): data only. XP curve 3, 1, 0.3 (was 6, 4, 0.35); legs 2 and 3 tougher (hit points × 2.4 and 3.0, rate × 1.6 and 1.8); Squid and Mermaid touch 12, Sloop shot 10; leg 3's Whale weight 1 (was 4); Fort Barnacle 9000 hp, shots 12. Prototype values and Tern's readings confirmed. `npm run playtest` takes `--patch` what-ifs.
  - Playtest (60 seeds, whole runs): the bot wins 32 of 60 (was 26), sunk 0 / 9 / 19 by leg (was 0 / 5 / 29; at the boss 5, was 11). Level 6.2 at 1:00 (was 3.8), 13.2 at the end of leg 1 (was 9.1). Worst coverage by leg (unsinkable) 26.9%, 28.9%, 35.5% (was 26.5%, 29.8%, 41.6%); leg 3 at or over 25% for 0.5% of the leg (was 2.7%). Boss fight 189 s mean. Report in `docs/PLAYTESTS.md`.
  - The caps stay at the owner's 200, 220, 240: a lower leg 3 cap doesn't help any more (Corvin told the owner 2026-12-21). For Petrel: the slice playtest on these numbers.
- [x] Petrel: slice playtest (bot runs through the whole run, phone screens).
  - 2026-12-21 (branch `agent/petrel/slice-playtest`, no version bump: nothing under `web/` changed). Ran 120 seeds × 2 passes (240 whole runs, caps on): 0 stuck. The bot wins 67 of 120 and sinks 0 / 20 / 33 times by leg (2 in a storm, 10 at the boss). Level 6.0 at 1:00 and 13.3 at the end of leg 1; boss fight 177 s mean in wins; 74 doubloons a run. No runaway builds, though Thunder Battery sinks the boss in 54 to 90 s. Report in `docs/PLAYTESTS.md` ("Slice playtest (0.1.9)").
  - New `tests/e2e/slice.test.js`: one real run through every slice screen at iPhone SE, 15 and 15 Pro Max sizes, sideways, with the notch on both sides; a saves test (bank, reload, offline, a test run doesn't bank). `SHOTS=1` saves `art/review/shots/slice-*.png`. `npm run playtest` now also reports where runs sink, first-port gold, doubloons and runaway-build numbers.
  - Checked: `npm test` 181 pass; `npm run simulate` 0 stuck; `npm run check:browser` passes; `npm run test:e2e` 7 of 9 pass. The 2 failures are real problems, reported and not weakened: the Shipwright's offer row reaches under the notch on an iPhone 15, and the Port Buoy arrow's tip goes about 3 px into the safe area at 3×. Both are for Tern or Heron, with steps in the report.
- [x] Release 0.2.0 on GitHub Pages.
  - 2026-12-21 (branch `agent/tern/release-0.2.0`, v0.2.0): Petrel's two layout problems fixed. The Shipwright's four offer cards now share the safe width (`web/styles.css`, the one change: `#shop .offers` stretches to the safe width, `#shop .offer` is `flex: 1 1 0; min-width: 0` in place of `width: 21vw`; Buy wraps to two lines on an iPhone 15). The Port Buoy arrow's whole sprite now sits `hud.buoyArrowInsetPx` inside the safe edges (`web/js/hud.js` measures the inset to the sprite's outer edge; the data value is unchanged). Polish from Petrel's after-0.2.0 list: the Storm Front and Fort Barnacle banners hide while a screen (pause, picker, chest, turn-your-phone) is open, and their clock waits (`web/js/main.js`). A "What's new" 0.2.0 section in `README.md`. Fresh `slice-shipwright`, `slice-storm` and `slice-pause` shots.
  - Tested: STORM-8 now checks the whole sprite; `npm run check:browser` checks that pause hides the banner (it fails on 0.1.9). `npm test` 181 pass; `npm run simulate` 0 stuck; `npm run check:browser` passes (60 fps with 300 and 600 foes); `npm run test:e2e` 9 of 9.
  - Left for later (Petrel's after-0.2.0 list, for Skua): Thunder Battery and the boss, the bot's win rate, doubloons and first-port gold, leg 3's boss-phase coverage, CAP-7 lull misses, leg 1's gentle pace.

## Phase 3: Content (owner started it 2026-12-22: "start the content phase and keep going")
Legs 2 and 3 finished like leg 1, the full weapon and crew lists, the tavern games, the Shipyard, and the hull classes. Each item is one branch and one pull request; Jack checks each one; Corvin merges when the tests pass. In this order:
- [x] Tern: the tavern. High Tide and the Wheel as `docs/RULES.md` section 7 says (TAV-1 to TAV-13, HT-1 to HT-7, WHL-1 to WHL-5), with screens in the slice's style.
  - 2026-12-22 (branch `agent/tern/tavern`, v0.2.1): the port's Tavern button is open. High Tide: pick a stake (slider, − and +), see the first guess's odds, then Higher, Lower or Cash Out, each with its chance and what it pays. The Wheel: every slice's chance and prize listed, one spin a port, and a Free Upgrade opens up to 3 cards. A game that can't be played is greyed out with the reason. Leave is always at the top right; during a High Tide play it reads "Cash out and leave". New: `web/data/tavern.js`, `web/engine/tavern.js`, `web/js/tavern.js` (words and angles), `web/js/tavern-ui.js` (screens), `web/js/wheel.js` (drawing), five plain icons.
  - Tested: TAV-1 to TAV-13, HT-1 to HT-7, WHL-1 to WHL-5, GOLD-2, DET-3, DET-4, PORT-3, PORT-4. TAV-13 both ways: all 30,240 deals listed for each of the 10 High Tide strategies, and 1,000,000 plays through the real engine for each strategy and each of the 3 wheel states (13 million plays). `npm test` 235 tests; `npm run simulate` 0 stuck; `npm run check:browser` and `npm run test:e2e` pass, both with the tavern (`SHOTS=1` saves `art/review/shots/tavern-*.png`).
  - For Skua: the readings in `docs/DECISIONS.md` (2026-12-22, Tern). For Heron: the icons and the wheel are plain and can be redrawn.
- [x] Skua: content rules. Spec only: own wave tables for legs 2 and 3 (WAVE-8), the deferred weapons, crew and evolutions, the hull classes, in-run looks and free paint. Rules, IDs and starting values, ready for Tern.
  - 2026-12-22 (branch `agent/skua/content-rules`): `docs/RULES.md` section 10. All 6 deferred weapons and 4 deferred crew are in, with 7 evolutions; legs 2 and 3 have their own tables and one swarm each; three hulls; looks and paint. Tried on a scratch copy (120 seeds, waves only): the bot wins 43% (0.2.0: 56%), 0 stuck. The new weapons, evolutions and hulls are not measured yet. Two questions for the owner are in Open items.
- [x] Tern: the Shipyard (META-3 to META-5, and the ranks in META-6's save), opened from the title and results screens.
  - 2026-12-22 (branch `agent/tern/shipyard`, v0.2.2): five upgrades in one row, each with rank pips, its effect now and next, its cost and Buy; an upgrade that can't be bought says why on its button ("Need 15 more", "Max rank"). Refund All asks first. Every change is saved before it shows, and a failed save (also at a run's end) is said plainly. The title shows the bank. New: `web/engine/shipyard.js` (the rules), `web/js/shipyard.js` (words), `web/js/shipyard-ui.js` (screen). `npm run playtest -- --ranks max` (or `--ranks '{"hullPlanks":3}'`) plays with ranks; without it the bot has none.
  - Tested: META-3 to META-6, RUN-2, CREW-2, DET-7 and RUN-8 with ranks. `npm test` 254 tests; `npm run simulate` 0 stuck; `npm run check:browser` and `npm run test:e2e` pass, both with the Shipyard (`SHOTS=1` saves `art/review/shots/shipyard-*.png`).
  - For Skua: the readings in `docs/DECISIONS.md` (2026-12-22, Tern, the Shipyard). For Heron: nothing left; the five Shipyard icons are drawn and in play since 0.2.3. Left for later: hulls, paint, the Ships screen and save version 2.
- [x] Tern and Heron: legs 2 and 3. Their own waves, and their own looks from the palettes already drawn (`moonlit` and `dusk`).
  - 2026-12-22 (branch `agent/tern/legs-2-3`, v0.2.4): WAVE-10 to WAVE-13 and RUN-11. Each leg has its own wave table, elites and swarm (12 sharks on leg 2, 8 fire ships on leg 3); `waves.newcomers` is gone and WAVE-8 is marked replaced. Leg 2 is drawn moonlit and leg 3 dusk, changed at Cast Off; the next sea is painted ahead in port (`web/js/seas.js`), so the change drops no frame. The moonlit cannonball is lighter.
  - Playtest (120 seeds): the bot wins 53 (44%), sunk 0 / 33 / 34 by leg, 0 stuck. Leg 3's worst coverage is 42.8% in play, a short spike, for the balance pass. Report in `docs/PLAYTESTS.md`.
  - Tested: `npm test` 270 pass; `npm run simulate` 0 stuck; `npm run check:browser` passes (the real pixels of each sea, nothing painted late, 60 fps with 300 and 600 foes on the sunny and dark seas); `npm run test:e2e` 10 of 10. `npm run check:browser -- --shots <folder>` saves `leg2-*.png` and `leg3-*.png` (kept in `art/review/shots/`).
  - For Skua: the readings in `docs/DECISIONS.md` (2026-12-22, Tern, legs 2 and 3).
- [x] Tern and Heron: the new weapons, crew and evolutions, with sprites and icons.
  - Heron's part is drawn, 2026-12-22 (branch `agent/heron/content-art`, v0.2.3): 22 icons and the world sprites for every new weapon and evolution; moonlit and dusk tuned so foes and their shots read on dark water; sunny unchanged. How to draw each: `art/README.md`, "Content phase art". Tern plugs them in with each weapon.
  - 2026-12-22 (branch `agent/tern/new-weapons`, v0.2.5): the four new crew (CREW-6 to CREW-9) and the Swivel Gun, Grapeshot and Chain Shot (GUN-11 to GUN-14), in play everywhere cards show (picker, Shipwright, chests, the Wheel). New: `web/engine/arms.js`. `?weapon=chainShot:8` starts a test run with a weapon (not banked); `tools/weapon-checks.js` checks and photographs each new weapon. The results screen keeps its two boxes side by side, so 8 weapon rows fit an iPhone SE.
  - 2026-12-22 (same branch, v0.2.6): the Harpoon Line, Boarding Crew and Signal Flares (GUN-15 to GUN-17), so all six new weapons and all four new crew are in play. New: `web/engine/gear.js`. Pictures: `art/review/shots/weapon-*.png`. `npm run playtest` now also prints each weapon's share of the damage and win rate.
  - Tested: `npm test`, `npm run simulate` (0 stuck), `npm run check:browser` and `npm run test:e2e` pass. All ten cards fit the picker, Shipwright, chest and Wheel on an iPhone SE and an iPhone 15. With all six weapons at level 8 the simulation takes about 0.3 ms a frame with 240 foes and 0.5 ms with 600, on this computer, of the 16.7 ms a frame has. Playtest (120 seeds): the bot wins 29 (24%), sunk 0 / 47 / 44 by leg, 0 stuck; under the target, for the balance pass. Report in `docs/PLAYTESTS.md`.
  - 2026-12-22 (branch `agent/tern/evolutions`, v0.2.7): the seven new evolutions (EVO-8 to EVO-14), with Heron's sprites on all three seas, so this item is done. The harpoon's rope is lighter on the moonlit sea. `?weapon=stormParrot` starts a test run already evolved. Pictures: `art/review/shots/evo-*.png`.
  - Playtest (120 seeds): the bot wins 28 (23%), sunk 0 / 47 / 45 by leg, 0 stuck. **It evolved something in only 1 run**: few chests are opened after leg 1, and upgrades are spread thin. Started already evolved, Starfall sinks the boss about as fast as Thunder Battery. Both are for the balance pass; report in `docs/PLAYTESTS.md`.
  - For Skua: the readings in `docs/DECISIONS.md` (2026-12-22, Tern, three entries).
- [x] Tern and Heron: hull classes bought with doubloons, looks that change as upgrades stack, free paint and flags (owner, 2026-12-20).
  - 2026-12-22 (branch `agent/tern/hulls-paint`, v0.2.8; 0.2.7 is kept for the evolutions): the Ships screen (from the title and the Shipyard) shows the three hulls in the current paint, with Buy (a confirm step first) or Pick, 7 sail and 6 trim colours. A run sails the picked hull (its hull, speed, turn, radius and starting weapons), painted, with guns, armour, figurehead and sail pattern showing as upgrades stack, on all three seas. The save is version 2 and records what was paid. `?hull=frigate` starts a test run in that hull; `npm run playtest -- --hull frigate` measures it. New: `web/data/hulls.js`, `web/data/looks.js`, `web/engine/hulls.js`, `web/js/ships.js`, `web/js/ships-ui.js`, `web/js/looks.js`, `web/js/ship-sprites.js`, `tools/ships-checks.js`.
  - Tested: HULL-1 to HULL-6, META-7, LOOK-1 to LOOK-3, META-4 with changed prices, and the real 0.2.4 save code on a version 2 save. Win rate for each hull (60 seeds) is in `docs/PLAYTESTS.md`; nothing was tuned.
  - Open for the owner: the two hull questions in `docs/RULES.md`. For Skua: the readings in `docs/DECISIONS.md` (2026-12-22, Tern, hull classes) and the hulls' win rates.
- [x] Skua and Petrel: balance pass and content playtest. Includes the after-0.2.0 list in `docs/PLAYTESTS.md` (Thunder Battery and the boss, doubloons and first-port gold, leg 1's gentle pace).
  - 2026-12-22 (branch `agent/petrel/content-playtest`): Petrel's content playtest is in `docs/PLAYTESTS.md`, "Playing the Content build". Its two release fixes are in 0.3.0: the Wheel's covered odds list, and the update that could stick on the old game. Its "fix soon" list is open.
  - 2026-12-22 (Tern, branch `agent/tern/balance-rules`): the rules Skua asked for are built, and `npm run playtest -- --bot recipe` goes for one evolution.
  - 2026-12-22 (branch `agent/skua/balance-pass`, v0.3.0): balance pass 2. The bot wins 48% in the Sloop, 58% in the Brigantine and 68% in the Frigate, and 35% of Sloop runs evolve something. Report in `docs/PLAYTESTS.md`. (Measured before the last chest change; the released 0.3.0 wins 53%, 56% and 68%.)
- [x] Release 0.3.0 on GitHub Pages (broadside #30).
- [x] Tern: the boss's anger, with a clear warning and a limit on how hard it can hit (owner, 2026-12-22).
  - 2026-12-22 (branch `agent/tern/boss-anger`, v0.3.1): BOSS-4 rewritten, BOSS-6 (the squall) and BOSS-7 (the warnings) added; item 3 of Petrel's list. `?boss=145` starts a test run at the boss at that age (not banked). New: `tools/stall.js`, `tools/boss-checks.js`; `npm run playtest` prints fights that reach the squall and how suddenly the ship sinks at the boss. Pictures: `art/review/shots/boss-*.png`.
  - Released as 0.3.1 (broadside #31).
  - Open: a crowd can nearly stop the Frigate (FOE-2; seed 539492 in `docs/PLAYTESTS.md`). Asked the owner.
- [x] The owner's notes after beating the game (2026-12-22, branch `agent/tern/steady-colors-one-reroll`, v0.3.2): the ship and gems keep their colours on every leg, and one Shipwright reroll a port.
  - Later, when the owner asks: how ships are upgraded, and higher ship prices.
- [x] Seaweed, rocks and islands (owner, 2026-12-22; branch `agent/tern/seaweed-rocks-islands`, v0.3.3): the TERR rules, with art and a bot that steers round them.

Not in this phase: Bones, the Shell Game and the Bounty Wager (owner: later), rarity tiers, captains, the Storm level dial, and everything in Polish.

## Phase 4: The big fleet (started 2026-12-22)

The owner ticked every idea on the Lab page "New ships, upgrades and foes" (`lab/pitches/broadside-ships-and-foes/` in crows-nest-hq). Corvin's order, one update at a time, each with its rules, tests, art, bot runs and Jack's review:

- [x] 0.4.0 Three foes: Ghost Ship, Thieving Gull, Moon Jelly (FOE-18 to FOE-20; branch `agent/tern/ghost-gull-jelly`).
      Also from the owner's 0.3.3 playtest: turning keeps speed (MOVE-11), 4 buys a port (SHOP-7).
- [x] 0.4.1 Four foes: War Drummer, Bomb Barge, Snapper Turtle, Crab Nest (FOE-21 to FOE-24; branch `agent/tern/four-foes`).
- [x] 0.4.2 The whirlpool, with the Kraken as its first boss, and the round arena and boss attacks the next fight will share (WHIRL and KRAK rules; branch `agent/tern/whirlpool`). Fort Barnacle stays the last boss.
- [x] 0.4.3 Fort Barnacle's new fight (the owner, 2026-12-22; branch `agent/tern/fort-barnacle`): the round arena, five attacks that show on the water first, and three stages by its health (BOSS-8 to BOSS-25 in `docs/RULES.md`). `?boss=0` starts a test run at the fight.
- [x] 0.4.4 The Ghost Admiral, the second whirlpool boss (ADM rules; branch `agent/skua/ghost-admiral`). `?leg=2&whirl=0&whirlboss=ghostAdmiral` starts a test run with it.
- [x] 0.4.5 Schooner, Bomb Ketch and ship levels (HULL-7, HULL-8 and SHIP rules; branch `agent/skua/schooner-ketch-levels`). `?hull=schooner:5` starts a test run at ship level 5.
- [x] 0.4.6 Playtest mode (TEST rules; branch `agent/tern/playtest-mode`): tap the version number on the title.
- [x] 0.4.7 Boss treasure and the calm after a whirlpool fight (WHIRL-14, WHIRL-20), and leg 1's whirlpool from 1:00 to 4:30 (the owner's playtest; branch `agent/tern/boss-treasure`).
- [x] 0.4.8 Junkyard Raft, Turtle Ship and three more Shipyard ranks (HULL-9, HULL-10, META-8, META-9; branch `agent/tern/raft-turtle-ranks`). `?hull=junkyardRaft` and `?hull=turtleShip` start test runs.
- [x] 0.4.9 Bounty Captain, and Fittings (parts swapped before a run) (BNTY and FIT rules; branch `agent/skua/bounty-fittings`). `?bounty=5` brings the captain 5 seconds in, and `?fit=ramBow,extraSails` fits parts, both as test runs.
- [x] 0.4.10 Crowds push big ships less (the owner said yes, 2026-12-22), then the Galleon and Flying Dutchman (HULL-11 to HULL-14; branch `agent/tern/galleon-dutchman`). `?hull=galleon` and `?hull=flyingDutchman` start test runs.
- [x] 0.4.11 Captain levels (CPT rules; the owner's go-ahead, 2026-12-23; branch `agent/tern/captain-levels`): XP, 20 ranks, the Voyage log, everyone starts on the raft, ships open by level.
- [x] 0.4.12 Sailing badges (BDG rules; branch `agent/heron/sailing-badges`): a mast flag and a sail pattern for every ship, looks only; today's paint stays free.
- [x] 0.5.0 Balance pass 3 and the small-screen fixes (branch `agent/skua/balance-050`): Frigate softer, the doubloon target raised; banners sit under the ship, "Shipwright" and "Evolution!" clear a 4-digit kill count on an iPhone SE, and the Ships screen scrolls so the bottom paint row is never under the home bar. Everything up to here was approved by the owner on 2026-12-23; the list below waits for their yes.

## After 0.5.0: a planned version for every other idea
Asked for by the owner on 2026-12-23 ("for everything else, put a version out there so I can see the full list"). The owner gave the go-ahead for 0.5.1 to 0.6.5, then for 0.7.0 and 0.7.1, for the cave to 25 levels (0.7.2), and then for 0.7.3 to 0.8.0, on 2026-12-23. 0.8.2 to 0.8.8 and then 0.9.0 were given the go-ahead on 2026-12-24. The owner asked for 0.9.1, 0.9.2 and the fix in 0.9.3 the same day, and for 0.9.4 to 0.9.6 and everything from 1.1.0 to 1.3.4 on 2026-12-25. From 1.4.0 on it is a plan, not a go-ahead: each one still starts only when the owner says so, and the order can change.

| Version | What | Waits on |
|---|---|---|
| 0.5.1 | done: leg 1 is 3:30 (the owner's pick, no comparison), the Flying Dutchman 80 hull, no Refund All, no reroll with everything locked | |
| 0.5.2 | done: sea dangers 1, the rogue wave and spiky rocks ("Wild seas", captain level 12) | |
| 0.5.3 | done: sea dangers 2, the tornado (joins "Wild seas") | 0.5.2 |
| 0.5.4 | done: captain-level looks, and level 4's flag: figurehead, patterned sails, admiral's flag, golden sails | captain levels |
| 0.5.5 | done: more permanent upgrades: armor, slow healing, faster guns, critical hits, more XP and coins, picking the first weapon; with its own balance check | |
| 0.6.0 | done: whirlpool boss 3, Davy Jones (level 16's prize in the captain plan) | |
| 0.6.1 | done: whirlpool boss 4: the Giant Squid | |
| 0.6.2 | done: whirlpool boss 5: the Leviathan, as the larger sea serpent | |
| 0.6.3 | done: whirlpool boss 6: the Skeleton Ship and its crew | |
| 0.6.4 | done: whirlpool boss 7: the Giant Mermaid | |
| 0.6.5 | done: whirlpool boss 8: Poseidon, the hardest | |
| 0.7.0 | done: caves on foot, the test: one small cave of 5 levels (CAVE rules) | the owner plays it before more is built |
| 0.7.1 | done: the start island, with the same walking pirate (ISLE rules) | 0.7.0 |
| 0.7.2 | done: the cave to 25 levels in five places, eight random layouts, health packs and snake meat, Fire at the bottom left | the owner played 0.7.0 |
| 0.7.3 | done: three swords (levels 1, 10 and 20) seen in the pirate's hand, and gear in the other chests; every trip starts with the rusty one | 0.7.2 |
| 0.7.4 | done: special levels (infested, dark, treasure room) and a new foe for each place | 0.7.3 |
| 0.7.5 | done: Cinderbones, a boss on level 25 guarding the treasure | 0.7.4 |
| 0.8.0 | done: the caves in full: what they pay is saved, checkpoints every 5 levels, saving partway, some gold kept when beaten; opened at captain level 20 | 0.7.5, captain levels |
| 0.8.1 | done: a Full screen button, a Home Screen icon, and a code to move progress to the Home Screen game | |
| 0.8.2 | done: cave extras: axes and pikes, spikes and secret rooms, ore and gems, bombs, and food to carry (CAVE-24 to CAVE-29) | |
| 0.8.3 | done: a boss for every place: Old Pincers, the Puffcap King, the Bone Bosun and Shatterhorn (CAVE-30) | |
| 0.8.4 | done: a trader who takes cave gold, old shrines with a deal, and chests that bite (CAVE-31 to CAVE-33) | |
| 0.8.5 | done: a thieving monkey, and the parrot comes along (CAVE-34, CAVE-35) | |
| 0.8.6 | done: relics and a museum on the start island, the deep below (no bottom), and the cave of the day (CAVE-36 to CAVE-38) | |
| 0.8.7 | done: puzzle rooms with levers, stones to push and a barred door (CAVE-39) | |
| 0.8.8 | done: a wrecked ship, a lake with a raft, and a mine with a cart (CAVE-40 to CAVE-42) | |
| 0.9.0 | done: polish 1: sounds for everything that happens, four tunes, and switches for both (SND-1 to SND-10) | |
| 0.9.1 | done: the caves open at captain level 10, with a sign on the island that says so (CAVE-20) | |
| 0.9.2 | done: polish 2: animation (ANIM-1 to ANIM-9), and the Legend's flag at captain level 20 (CPT-9) | |
| 0.9.3 | done: a fix the owner asked for: opened from the iPhone's Home Screen, the sea was drawn too tall and only its upper half showed (FULL-5) | |
| 0.9.4 | done: the caves open at captain level 5, as the owner asked (CAVE-20) | |
| 0.9.5 | done: 30 more seconds for the whirlpool bosses, 105 in all, as the owner asked (WHIRL-12) | |
| 0.9.6 | done: Fort Barnacle's storm comes 30 seconds later, after 7:30, as the owner asked (BOSS-6) | |
| 1.1.0 | done: upgrade tiers (Rope, Brass, Silver, Gold) and six cursed items, one rule-bender at most (RAR and CURSE rules) | everything from 1.1.0 on is an old idea from "Deferred" in `docs/RULES.md`; the owner may drop any |
| 1.1.1 | done: chests with 1, 3 or 5 prizes (CHEST-6, CHEST-7) and Salvage Hauls for flags and sail patterns (HAUL rules) | 1.1.0 |
| 1.1.2 | done: Earthshaker, the Mortar's evolution (EVO-15), and two unions, Volcano Mortar and Firebird (UNI rules) | |
| 1.1.3 | done: the Great White, Old Snapper and the Queen Jelly join the Sea Serpent, and each comes before one comes back (FOE-25, WAVE-14) | |
| 1.2.0 | done: Bones (DICE rules), Three Kegs (KEG rules, the Shell Game) and the Bounty Wager, open at every port | |
| 1.2.1 | done: the Cursed Treasure: from leg 2 on a violet chest offers a Gold upgrade and its price (TREA rules) | |
| 1.2.2 | done: the Ship's Cat icon is the owner's tortoiseshell cat | |
| 1.3.0 | done: seven captains, six of them opened by deeds, and Message in a Bottle keepsakes (CAPN and KEEP rules) | captain levels |
| 1.3.1 | done: ten Storm levels, each a named change on top of the ones before, for more doubloons (DIAL rules) | |
| 1.3.2 | done: the Captain's Log, ship mastery stars and this phone's ten best runs (LOG rules) | |
| 1.3.3 | done: a run stopped in the middle waits on the phone (MID rules) | |
| 1.3.4 | done: bigger sails at Sailmaker level 4 and a flag colour of its own (LOOK-4, LOOK-5) | |
| 1.4.0 | the gamepad is done (GPAD rules); the owner's iPhone checks are in `docs/IPHONE-CHECK.md` (was 0.9.6; the owner put it behind 1.1 to 1.3) | |
| 1.4.1 | done: health in numbers, small health bars over hurt foes, the caves from level 3 with a card that says so, wild seas from level 10, and a faster Leviathan dive (FOE-26, HP-1, CAVE-43, CAVE-20, WILD-1, LEV-5) | the owner's list of 2026-12-25, 1.4.1 to 1.4.6 |
| 1.4.2 | done: nobody walks through a building, doors open as you come near, and "Go inside" walks the pirate in through the door (ISLE-2, ISLE-6, ISLE-7) | the same list |
| 1.4.3 | done: Fort Barnacle's entrance: the sea stirs for 12 seconds, the fort comes up from below, the ship sails from the first moment, and nothing can hit the fort before it is up (BOSS-8, BOSS-26) | the same list |
| 1.4.4 | done: progress bars on flags, sail patterns, prizes, ships, Shipyard ranks, Fittings and captains (PROG rules), and flags that take 10 to 100 minutes, ship by ship (BDG-2) | the same list |
| 1.4.5 | done: weapons to level 6 instead of 8, as strong as before, and final forms named on the cards and the pause screen (GUN-2, EVO-16, EVO-17) | the owner, 2026-12-25 |
| 1.4.6 | done: a living sea, four looks, one a run in turn, and sail patterns after 20 to 100 minutes (SEA-1 to SEA-3, BDG-1, BDG-2) | the owner, 2026-12-25 |
| 1.4.7 | done: the Ship's Cat walks behind the pirate on the island, and wears hats and bows (CAT-1 to CAT-4) | the owner, 2026-12-25 |
| 1.4.8 | done: updates never take progress away: they wait for the run, a backup before each, earlier saves to put back (SAFE-1 to SAFE-5) | the owner, 2026-12-26 |
| 1.4.9 | done: accounts with email and password, and the progress backed up in the cloud (ACCT-1 to ACCT-7) | the owner, 2026-12-26 |
| 1.4.11 | done: the old gunner on the island tells all twelve weapon combos (ISLE-8); out before 1.4.10 | the owner, 2026-12-27 |
| 1.4.12 | done: sign in with Google (ACCT-8; was 1.4.10) | the owner, 2026-12-26; to be tried from the Home Screen icon |
| 1.4.13 | done: the Open Sea, a 30-minute voyage with no legs, and its Floating Market (OSEA-1 to OSEA-12). Next: the owner plays it; then a balance pass | the owner, 2026-12-27 |
| 1.4.14 | done: the island in two looks with a switch (ISLE-9) | the owner, 2026-12-27 |
| 1.4.15 | done: every enemy at sea redrawn in the look the owner picked for it (LOOK-6) | the owner, 2026-12-27 |
| 1.4.16 | done: the island in one look, Green; the switch is gone (ISLE-9) | the owner, 2026-12-27 |
| 1.4.17 | done: the nine ships redrawn in look B, "working ship" (LOOK-7) | the owner, 2026-12-27 |
| 1.4.18 | done: gems no longer run out on the Open Sea (OSEA-13), and no dip in foes at the tide | the owner, 2026-12-27 |
| 1.4.19 | done: swarms on the Open Sea (OSEA-14 to OSEA-16) | the owner, 2026-12-28 |
| 1.4.20 | done: a stuck opening loads itself again (SAFE-6) | the owner, 2026-12-27 |
| 1.4.21 | done: the small islands and rock piles at sea redrawn in the island's Green look (LOOK-8) | the owner, 2026-12-27 |
| 1.4.22 | done: everything left on the model sheet in the new look: the pirate, the captains (each with a figure), the crew, the trader, the cat, the caves' creatures and bosses, and the small things (LOOK-9) | the owner, 2026-12-28 |
| 1.4.23 | done: the last older drawings: seaweed, whirlpools, blasts and smoke, and the caves' water, rails, spikes and fires (LOOK-10) | the owner, 2026-12-28 |
| 1.4.24 | done: on the Open Sea, rogue waves every 5 to 7 minutes and spiky rocks from the first turn of the tide, at every captain level (OSEA-17 to OSEA-19) | the owner, 2026-12-28 |
| 1.4.25 | done: rogue waves and spiky rocks on Three Legs at every captain level too; tornadoes keep level 10 (WILD-1) | the owner, 2026-12-28 |
| 1.4.26 | done: treasure, the Floating Market, every shot and flash, and the caves' floors, walls and things redrawn (LOOK-11) | the owner, 2026-12-28 |
| 1.4.27 | done: the menus' pictures and the flags redrawn (LOOK-12); the Floating Market, blasts and the caves' creatures drawn again (LOOK-13) | the owner, 2026-12-28 |
| 1.4.28 | done: the caves' five bosses redrawn (LOOK-14) | the owner, 2026-12-28 |
| 1.4.29 | done: tornadoes on leg 3 and after 15:00 on the Open Sea, at every captain level (WILD-8, OSEA-19) | the owner, 2026-12-28 |
| 1.4.30 | done: zoomed out one step at sea, 420 × 195 (DET-6); the owner playtests it | the owner, 2026-12-29 |
| 1.4.31 | done: ports to walk about in, a random one at each stop, with your own ship at the dock (PORT-5 to PORT-11) | the owner, 2026-12-29 |
| 1.4.32 | done: three cave tunes, two each for bosses and land (SND-4), and Pirata One as the game's font, on trial (LOOK-15) | the owner, 2026-12-29 |
| 1.4.33 | done: every tavern screen scales to the phone and always shows its game (TAV-14), and a zoom at sea for each screen, so foes come up outside the picture (DET-6) | the owner, 2026-12-29 |
| 1.4.34 | done: the owner's music picks: steel drums for the island and the title, the fast fiddle at sea, five boss tunes by chance and the Ghost Admiral's own (SND-4) | the owner, 2026-12-30 |
| 1.4.35 | done: twenty-three of the owner's sounds, four songs for the port with a crew that sings, and two more tunes at sea (SND-1, SND-4, SND-9) | the owner, 2026-12-30 |
| 1.4.36 | done: a button for updates on the title, the game asks for them by itself, and a broken-off download goes on where it stopped (SAFE-7 to SAFE-10) | the owner, 2026-12-30 |
| 1.4.37 | done: a heartbeat for healing, a big wave that breaks when it comes, three sounds for the caves, and another tune at sea about every five minutes (SND-1, SND-4, SND-9) | the owner, 2026-12-30 |
| 1.4.38 | done: on the island and in the ports the pirate and the cat walk in front of the signs, never behind them (ISLE-10, PORT-12) | the owner, 2026-12-30 |
| 1.4.39 | done: health bars that don't lie on one another in a crowd, silence for a cave shot that hits nothing, and the longest results whole on every phone (FOE-26, CAVE-43, SND-1, RUN-9) | the owner, 2026-12-31 |
| 1.4.40 | done: a new account on a phone where somebody has played asks whose the progress is, and "start new" keeps what was there (ACCT-9); nothing that is replaced on a shared phone is pushed out any more, and "Put back" is a swap (SAFE-3, CODE-4) | the owner, 2026-12-31 |
| later | a run that is waiting stays on the phone when the progress under it is replaced in any other way (ACCT-4's question, a phone where only a run is waiting, a code, "Put back"), and then pays the progress that is there. ACCT-4's question has no "Sign out" of its own (Tern, 2026-12-31) | not asked for yet |
| later | small follow-ups to 1.4.36: if one file never comes, the button says "Getting ... 99%" for up to 3 minutes before "It broke off, try again"; `web/js/hold.js` should clear `./tries` before it writes `./page`; the test for a game opened over and over has no upper limit; SAFE-10 should say "put off four times at most" (Jack, 2026-12-30) | not asked for yet |
| next | does the owner like the three cave sounds (S32 to S34 on the page, `node art/tools/picks.js <folder>`) and the big wave's new warning? Also: does the owner want the ports drawn as a real island seen from above? | the owner |
| 1.5.0 | The finished game: last balance pass and its final name (was 1.0.0) | |

## Later phases (from the Lab build plan)
- Polish: sound, animation, gamepad, real-iPhone performance checks.
