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

**Next:** Phase 1 is done (the name stays parked). Phase 2 started 2026-12-21; next up is "Tern: chests and evolutions".

## Phase 2: vertical slice (current; owner started it 2026-12-21)
The owner's slice: one full sea leg with real art, a port and the boss. Leg 1 gets the full finish (level-ups, the weapons and crew in `docs/RULES.md`, chests, the Storm Front, real art and HUD); the port has the Shipwright and Cast Off; Fort Barnacle ends the run with Victory or a loss, the results screen and banked doubloons. To get from the port to the boss, the run frame follows the rules as written (`run.legs` stays 3), with legs 2 and 3 on today's preview waves until the Content phase. The tavern games and the Shipyard stay in the Content phase. Each item below is one branch and one pull request; Jack checks each one; Corvin merges when the tests pass.
- [x] Corvin: 0.1.1, so phones pick up the new foe caps (broadside #9 changed `web/data/` without a version bump); this plan.
- [x] Tern: level-ups and weapons. The picker with reroll, skip and banish; Powder Kegs, Parrot Familiar and Mortar; the crew; stats (XP-5, XP-6, LVL-1 to LVL-9, GUN-2, GUN-6 to GUN-8, GUN-10, CREW-1 to CREW-4). A plain picker screen; Heron restyles it later.
  - 2026-12-21 (branch `agent/tern/level-ups`, v0.1.2): each level-up pauses play and opens a plain picker (3 cards, keys 1 to 3, Reroll, Banish, Skip; taps locked for 0.4 s). Powder Kegs, Parrot Familiar and Mortar fire; the 7 crew and their stats work; `gun.mode` "sides" swaps in side cannons (GUN-S1, GUN-S2). Kegs, parrots, shells and blasts are plain stand-in shapes until Heron's sprites. The bot picks cards with a seeded rule, so `npm run simulate` and `npm run playtest` play with upgrades.
  - Tested: XP-5 and XP-6, LVL-1 to LVL-9, GUN-2, GUN-6 to GUN-8, GUN-10 (both modes), CREW-1 to CREW-4, RUN-2 (picker part), MOVE-10 (picker part). `npm test` 100 tests; `npm run simulate` 0 stuck; `npm run check:browser` and `npm run test:e2e` pass.
  - Playtest (20 seeds, caps on): leg 3's worst coverage is 38.4% (cover pass; 27.8% in a normal run); leg 1 is level 3.5 at 1:00 and 9.0 at the end (targets 6 and 15).
  - For Skua: the readings and prototype values in `docs/DECISIONS.md` (2026-12-21, Tern). Left for later items: LVL-10 (chests and shop), evolutions (EVO rules), GUN-S3, and Shipyard ranks (0 for now).
- [ ] Tern: chests and evolutions (FOE-5, CHEST-1 to CHEST-4, EVO-1 to EVO-7, LVL-10).
- [ ] Tern: the whole run. Storm Front and Port Buoy, the port with Shipwright and Cast Off, Fort Barnacle, Victory, the results screen and doubloon banking (RUN-1, RUN-5, RUN-8 to RUN-10, FOE-7, GOLD-2, GOLD-3, STORM-1 to STORM-8, PORT-1 to PORT-4, SHOP-1 to SHOP-6, BOSS-1 to BOSS-5, META-1, META-2, META-6, DET-7). The Tavern button shows "coming later".
- [ ] Heron: real art for the slice: the picker, chest reveal, port, Shipwright and results screens, the HUD (hull, XP, timer, gold, buoy arrow), and the art pass 3 list for leg 1's sea, ship and foes.
- [ ] Skua: balance pass from the playtests (early level-up pace, caps once level-ups exist).
- [ ] Petrel: slice playtest (bot runs through the whole run, phone screens).
- [ ] Release 0.2.0 on GitHub Pages.

## Later phases (from the Lab build plan)
- After the vertical slice: ship upgrades (hull classes bought with doubloons, looks that change as upgrades stack, free paint and flags). Owner, 2026-12-20.
- Content: legs 2 and 3 finished like leg 1, the full weapon and crew lists, the tavern games, meta upgrades.
- Polish: sound, animation, gamepad, Home Screen install, real-iPhone performance checks.
