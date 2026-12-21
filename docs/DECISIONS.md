# Decisions

Newest first. Each entry: date, decision, reason.

## 2026-12-21 (Heron, flotsam crate and Salvager art)
- **The crate is square and pale (sun-bleached boards, a cross brace, a strand of weed); the chest stays wide, dark and gold-banded; the health pack stays a round bubble.** Reason: all three float and are collected, so each needs its own shape and colour at phone size in a crowd.
- **The crate's break-open effect replaces the plain splash on `CRATE_OPEN`** (drawing only, in `web/js/render.js`). Reason: the owner asked for a small puff or splinter effect; the event was already there.
- **The Salvager's icon is a grappling hook (four thin prongs, no stock)**, so it doesn't read as an anchor or as the Carpenter's hammer. Reason: salvage means hauling up wreckage.

## 2026-12-21 (Tern, Flotsam crates and the Salvager)
- **Readings of HEAL-2 to HEAL-7 and CREW-5, for Skua to confirm** (no rule text was changed):
  - Crates come whether or not foe waves are switched on (the unit tests' `waves: false` and the fps checks' foe target): crates aren't foes (HEAL-7).
  - A crate is drawn after all of that tick's foe spawns (elites, tuna, normal spawns), so a tuna due on the same tick always draws first (HEAL-2). On the last leg, a crate due on the tick the boss begins still appears; only the storm stops crates.
  - "Overlaps" (HEAL-5) means the centres are closer than `ship.radiusPx` + `flotsam.radiusPx`; "full hull" means hull at or above max hull. The crate opens in the pickup step; its pack starts inside the pickup radius, so it flies in and is collected a tick or two later, like any pack.
  - CREW-5's repair happens in the sink step and only while the hull is above 0, so a ship that reached 0 earlier that tick stays sunk (RUN-6). It shows no number on screen (0.1 to 0.5 hull is too small to read).
  - The crate pool holds `flotsam.maxOnSea` crates; the oldest is the one that appeared first. Crates are also cleared at Cast Off and when the run ends.
- **The Salvager sits after the Carpenter in `web/data/crew.js`** (the rules table's order). Reason: the table; adding a crew member changes the seeded card draws, so a seed plays differently from 0.1.6 (expected for a new crew member).
- **The Starting values row reads `0.1 (per Salvager level; ...)`** so the data test checks it. Levels are 0.1 × level (even steps), so no separate per-level key was needed.
- **The fingerprint (DET-2) now also reads crates and health packs.** Reason: crates are new run state; packs were missing from it.
- **The bot heads for the nearest crate when it is missing at least half a pack of hull** (`healthPack.hull` ÷ 2), with a pull of 1.5 (`cratePull` in `web/engine/bot.js`, bot tuning, not game data). Reason: a crate does nothing at full hull, and the owner asked for simple, deterministic steering.
- **Stand-ins until Heron's art:** the crate is a plain bobbing brown box with planks (`web/js/render.js`), a crate opening splashes, and the Salvager's card uses the Patch Hull icon (`PLACEHOLDER` in `web/js/icons.js`; a real `salvager` icon wins as soon as it exists).

## 2026-12-21 (owner's healing pick)
- **Healing at sea: Flotsam crates plus the Salvager crew** (options 1 and 4 in `docs/healing-options.md`; the other options are not picked). Owner: "1-4", then confirmed "1 and 4 only" when Corvin asked. Reason: the owner found healing an issue after playing 0.1.4; the bot sank in leg 3 before the boss in most runs. On 30 seeded bot runs the pair took wins from 7% to 27% and reaching the boss from 7% to 43%. Rules: HEAL-2 to HEAL-7 and CREW-5 in `docs/RULES.md`.
- **Starting values:** a crate every 25 s (`flotsam.everySec`) and 0.1 hull per sink per Salvager level (`crew.salvager.hullPerSink`), the values tried in the study. Skua's own starting choices, to tune in the balance pass: crates 48 to 80 px from the ship, at most 2 on the sea (a new one replaces the oldest), radius 6, the Salvager in even steps (0.1 to 0.5), crates opened only by sailing over them (not by shooting), crates kept coming in the boss fight, and no crates opening at full hull. Not every one of these details was in the study's sim, so Petrel re-measures after Tern's build.
- **The crate keys get their own file, `web/data/flotsam.js`** (crates aren't foes). Reason: the project test checks each Starting values row once its file exists, so the new file joins the check when Tern builds it and `npm test` stays green meanwhile. The Salvager's row reads "0.1 per level", which the test skips; Tern makes it a plain 0.1 when adding `crew.salvager` to `web/data/crew.js`, so the test checks it.
- **Leg 3's damage is still part of Skua's balance pass.** With both picks it still deals about 58 hull a minute against about 31 repaired, so healing alone doesn't fix it.

## 2026-12-21 (Heron, art pass 3: the slice)
- **The screens keep the phone's own font.** A pixel title font is bundled only for the owner's review page; using it in the game is the owner's call (studio rule). The pixel look comes from the frames, icons and colours instead.
- **Icons are pixel grids like the sprites** (`web/art/sprites/icons.js`), painted into small canvases by `web/js/icons.js` at a whole number of device pixels per art pixel, so they stay crisp on any phone. Reason: no image files to keep in step with the palette; the same codes swap with the palette later.
- **Card colours say what a card is**: red weapon, blue crew, violet evolution, green supplies. Reason: the picker reads at a glance before the words.
- **Blasts come in two drawn sizes (radius 26 and 34) and the game draws the nearest.** Reason: blast radii grow with levels (24 to 34); one drawing per level would be large, and a few pixels' difference doesn't show.
- **Mortar and keg blasts look different** (sea thrown up vs fire and smoke). The renderer tells them apart by where the blast lands (a mortar shell's target); no engine change. Fort Barnacle's shots are told from the sloops' by radius (`boss.shotRadiusPx`).
- **Sinking animations are built from each foe's first frame** (`art/tools/arms.js`), so every foe has one and a redrawn foe gets a new one on rebuild. Reason: art pass 3's list put sinking first; built frames cost no hand drawing per foe.
- **The storm wall is a repeating storm tile at part strength with billows along the line and lightning now and then.** Reason: foes under the storm must still show (the wall sinks them, STORM-4).
- **`web/js` changes for this pass (Tern owns `web/js`; approved for this task):** `render.js` draws the new sprites (kegs, parrots, shells, blasts, chest, storm, shots, sinking) in place of the plain shapes; `main.js` puts icons on the cards, offers, chest, banners and results, shows gold and sunk as numbers beside their icons, and marks the HUD in a storm; new `icons.js` paints the icons. No engine or data change.

## 2026-12-21 (Tern, the whole run)
- **The leg's sea phase is a `phase` in the run state: "waves", then "storm" (legs 1 and 2) or "boss" (the last leg).** The port is an engine mode like the picker (`mode` "port", no ticks; PORT-1), with `command(s, 'buy' | 'lock' | 'shopReroll' | 'repair' | 'tavern' | 'castOff', k)`. The run ends in `mode` "over" with `ending` "victory", "sunk" or "quit", and `results(s)` gives the RUN-9 numbers. Reason: the engine decides every result (hard rule 1); the screens only show them.
- **The Storm Front starts with a 3-second banner, not a screen, and play goes on under it** (`hud.noticeSec` 3, prototype value, Skua to confirm); Fort Barnacle gets the same banner. The old "Leg survived" screen is gone. Reason: STORM-1 to STORM-4 keep the wall moving from storm start, so stopping play there would be a pause the rules don't have. The banner keeps the id `legend`, so Petrel's e2e layout check still checks it.
- **Readings of the rules, for Skua to confirm** (no rule text was changed):
  - The leg timer keeps counting through the storm (RUN-3: play ticks). Elites still due when the storm or the boss begins never come.
  - Foes sunk by the storm wall or cleared at the buoy don't count as "foes sunk" in the results; the boss does.
  - STORM-2 pulls in gems, coins and health packs, not chests. Anything still on the sea when the leg ends (drops from the storm itself, a chest) is gone at Cast Off ("a clear sea", PORT-3). The ship starts the next leg at the sea's centre.
  - STORM-6 also clears foe cannonballs. A chest reveal or level-up that comes on the buoy tick shows first; then the port opens.
  - BOSS-3: the first shot of each volley flies straight at the ship; the volley clock starts at spawn, so the first volley comes `boss.volleySec` after it.
  - The boss uses FOE-3's touch cooldown, pushes the ship like any foe (FOE-2), counts toward the caps and coverage, and drops nothing.
  - BOSS-1's escorts use the last minute of the leg's table plus the leg's newcomers, at `boss.escortRatePerSec` with no `leg.rateMult` and no lulls. Tuna keep coming (FOE-15).
  - If the hull reaches 0 on the tick the boss sinks, the run is a loss (RUN-6: "at once").
  - SHOP-4's "still in the pool" matches an offer by its kind and item: a locked weapon-level offer carries over as the level now due; one that was banished or maxed out is dropped. When the pool is smaller than `shop.offers`, spots stay empty (never fill-in cards, SHOP-1).
  - SHOP-6: Repair is refused (and costs nothing) at full hull; a repair that would go past max hull costs the full price.
  - RUN-9's damage per weapon counts the hit points a hit actually removed (not overkill), and "per second" is over the time that weapon was aboard. An evolved weapon has its own line from the moment it evolved.
- **The save** (META-6, `web/js/save.js`, the only file that touches storage) is `{ version: 1, doubloons, ranks }` in localStorage under `broadside.save` (`save` in `web/data/meta.js`). Version 0 (a bare number, or no version) is migrated; a save that can't be read is kept as `broadside.save.unreadable`, never wiped. Doubloons are banked, then the results show (RUN-8). New runs read the ranks (META-5, RUN-2); they stay 0 until the Shipyard is built. Reason: owner's scope (no Shipyard screen, no export); RUN-10 (no mid-run save).
- **`web/data/shop.js` and `web/data/meta.js` hold the RULES "Starting values"** for the Shipwright and doubloons (the project test checks them), including the Shipyard table for later.
- **The "Leg 2 preview" and "Leg 3 preview" buttons are gone**; `?leg=2` or `?leg=3` starts a run on that leg for testing. Reason: the real run reaches those legs.
- **Jack's #12 notes:** (1) kegs blow one at a time again (last in the pool first), each blast landing before the next keg looks, so a plain keg whose foe another keg just sank stays afloat; a Blackpowder Wake chain still goes off at once. (2) a chest picked up on a leg's last tick shows its reveal (the storm or boss begins under it; at the buoy the port waits for it). (3) the chest reveal's clock counts only while it is on screen (`revealTick` in `web/js/chest.js`), so turning the phone upright doesn't close it. (4) the evolution words are built from the data (`cooldownMult` 0.5 gives "twice as often").
- **The bot plays whole runs** (`web/engine/bot.js`): in a storm it sails for the buoy; in port it repairs below 60% hull, buys affordable offers (a seeded pick by kind, its own generator) and casts off; against the boss it circles at about cannon range. `npm run simulate` and `npm run playtest` now play whole runs (worker threads) and report how runs end; their per-leg tables come from the legs a run reaches.
- **DET-2's test plays whole bot runs on 40-second legs with an 800 hp boss**, five seeds twice. Reason: full-length whole runs would make `npm test` take minutes; `npm run simulate` plays full-length ones. The old RUN-3 test's "legEnd" stand-in now checks that the Storm Front begins (STORM-1).

## 2026-12-21 (Tern, chests and evolutions)
- **The chest reveal is an engine mode, like the picker.** Collecting a chest decides and applies its reward at once (CHEST-2, CHEST-3) and queues a reveal (`s.reveals`); at the end of that tick `mode` becomes "chest" and no ticks run (CHEST-4, MOVE-10, RUN-3). `command(s, 'closeChest')` ends the shown reveal; the next chest's reveal or a waiting level-up follows. Reason: the engine decides every result (hard rule 1); the screen only shows it.
- **Chests open before level-ups.** If a chest and a level-up land on the same tick, the reveal shows first, then the picker (whose cards are dealt after the chest's upgrade). Reason: the chest's reward is already applied, so the cards must see it. Skua to confirm.
- **The reveal ends by itself after `chest.revealSec` (3 s, prototype value, Skua to confirm)**, or at once with one tap anywhere on the screen, or Enter/Space (CHEST-3). It has no input lock: skipping is harmless because the reward is already applied. Reason: CHEST-4 says "until the reveal ends or is skipped"; the rules give no length.
- **Readings of the rules, for Skua to confirm** (no rule text was changed):
  - Once a weapon evolves, its base weapon is never offered again (cards, chests, and later the shop), even with a free weapon slot (EVO-3: the evolved weapon "replaces" it). In the run state it is `{ id: 'thunderBattery', from: 'deckCannons' }` with no level.
  - An evolving chest draws nothing from the loot stream (EVO-2: the evolution comes "instead of" the normal reward).
  - Thunder Battery's ring starts at the ship's heading and counts every volley it fires (each side's volley with side cannons, GUN-S3). Ring balls use the battery's own damage, range, speed and pierce.
  - Blackpowder Wake's chain is a chain reaction: a keg set off by another sets off the kegs within `chainPx` of itself, all in the same tick; armed or not.
  - A recipe is known (EVO-7) from the moment both halves are aboard; it stays known after it evolves.
- **GUN-S3 is done with EVO-5** (the ring fires in "sides" mode too), since it is the same code. Reason: GUN-S3 waited only for evolutions.
- **New prototype values, marked "(prototype value, Skua to confirm)"**: `chest.revealSec` 3, `limits.chests` 32. The evolved weapons' display names (`evo.thunderBattery.name`, `evo.blackpowderWake.name`) are text, from the rules.
- **The bot closes every chest reveal at once and steers for chests like any pickup** (`web/engine/bot.js`), so `npm run simulate`, `npm run playtest` and the browser's `?auto=1` keep going, deterministically.
- **Chests are drawn as a plain box with a blinking lock** in `web/js/render.js`, and the reveal is a plain screen (`#chest` in `web/index.html`, styled in `web/styles.css`) until Heron restyles them. Reason: no sprites exist yet.

## 2026-12-21 (Tern, level-ups and weapons)
- **The picker is an engine mode.** `step()` runs no ticks while `mode` is "levelUp" (MOVE-10, RUN-3); the picker's cards, rerolls, banishes and banished items live in the run state, and `command(s, 'pick' | 'reroll' | 'skip' | 'banish', card)` changes them. `pendingLevels` counts the level-ups still to pick, including the one shown. Reason: the engine decides every result (hard rule 1); the screen only shows it.
- **The 0.4 s input lock (LVL-1) is kept in real time on the browser side** (`web/js/picker.js`), because no ticks run in the picker. It also covers Reroll, Banish and Skip, not only the cards and keys, so a steering thumb can't skip a level by accident. Reason: the rule's purpose; Skua to confirm.
- **Readings of the rules, for Skua to confirm** (no rule text was changed):
  - A Powder Keg or Mortar blast hurts a foe whose body reaches within `blastPx` (centre distance ≤ `blastPx` + the foe's radius), like a cannonball's overlap (GUN-5).
  - A keg's `fuseSec` counts from when it drops, not from when it arms. Kegs drop every cooldown with or without foes near (GUN-6 names no target rule).
  - The Parrot's `bodyPx` is its body radius. `hitIntervalSec` is per parrot and per foe: two parrots can each hit the same foe.
  - With fewer foes in range than shells, the Mortar fires one shell per foe and the spare shells are not fired (GUN-8 says "one per foe").
  - Cooldown cuts in a weapon's own level table (Deck Cannons L4, Kegs L5, Mortar L5) change that weapon's base cooldown; CREW-3's cuts and floor are the crew's and the Shipyard's.
  - Patch Hull never repairs above max hull. Banish removes that weapon or crew member for the rest of the run, whether the card was "new" or a level.
  - A level-up on the very tick a leg ends opens no picker yet; it stays queued (the Storm Front item decides what happens there).
- **Shipyard ranks count as 0** (`s.shipyard`, all zeros) until the Shipyard is built in the Content phase; stats already add them in (CREW-2, META-5). Reason: owner's slice scope (Corvin's plan, 2026-12-21).
- **New prototype values, marked "(prototype value, Skua to confirm)"**: `weapons.powderKegs.radiusPx` 3 (keg body), `sternPx` 10 (how far behind the ship kegs drop), `spreadPx` 8 (gap between kegs dropped together); `limits.kegs` 128, `limits.shells` 128, `limits.parrots` 8. Reason: hard rule 3; the rules give no number for these.
- **Side cannons work behind `gun.mode` "sides"** (GUN-S1, GUN-S2), so GUN-10's switch needs no code change; GUN-S3 waits for evolutions. Reason: GUN-10 is in this item.
- **The bot picks cards with a seeded rule** (`botPick` in `web/engine/bot.js`): new weapon 4, weapon level 3, crew 2, Patch Hull 1 (3 when the hull is below half), Gold Pouch 1, drawn from its own generator seeded by the run seed and the picker's number. It never rerolls, banishes or skips, and never draws from the game's streams. `botInput` carries the pick, so every `step(s, botInput(s))` loop keeps going. Reason: `npm run simulate`, `npm run playtest` and the e2e checks must keep finishing, deterministically.
- **Kegs, parrots, Mortar shells and blasts are drawn as plain shapes** in `web/js/render.js` until Heron draws them. Reason: no sprites exist yet; drawing only.

## 2026-12-21 (Corvin, Phase 2 plan)
- **The vertical slice keeps the owner's scope: one full sea leg with real art, a port and the boss** (owner, 2026-12-20; `docs/RULES.md` intro). To reach the port and the boss the run frame is built as the rules already say (`run.legs` stays 3): leg 1 gets the full finish, and legs 2 and 3 use today's preview waves until the Content phase. The tavern games and the Shipyard also stay in the Content phase; the Tavern button says "coming later". Reason: the owner said "start vertical slice and keep progressing" on 2026-12-21; this is Corvin's plan for the owner's scope, not a new owner decision.
- **Every change under `web/` bumps the version, data files included.** Reason: broadside #9 changed `web/data/waves.js` without a bump, so phones that had cached 0.1.0 would have kept the old foe caps. 0.1.1 fixes that.

## 2026-12-21 (owner, lower foe caps)
- **The foe cap (`caps.maxAlive`, CAP-1) changes from 200, 250, 300 to 200, 220, 240 by leg.** Leg 1 stays at the 200 the owner agreed to, and the cap still grows each leg (the owner's 2026-12-20 decision). Reason: Petrel's playtest found leg 3 coverage reaching 44.7% against the 0.25 cap (CAP-3), because the herd of up to 300 sails into view after spawning has stopped. The owner picked this option (B) over 140/150/160 (fixes coverage but the bot almost never sinks) and 200/180/160 (drops the growth). Corvin's what-if (50 seeds, starter cannon, no level-ups): worst coverage leg 1 24.7%, leg 2 27.3%, leg 3 33.0% (over 0.25 for 0.3% of leg 3, at most 4.8 s); bot sunk 15, 12 and 31 of 50. Revisit once level-up cards exist.

## 2026-12-21 (Tern, review follow-ups)
- **Unreadable saves: up to `save.unreadableKeep` (3) copies, numbered** (`broadside.save.unreadable`, then `.unreadable.2`, `.unreadable.3`); a fourth drops the oldest. A save that is valid JSON but not an object or a bare number (`null`, `[]`, `"x"`) counts as unreadable. Reason: Jack's review; nothing is overwritten unkept, and storage can't grow without limit.
- **Test runs don't bank.** A run started with `?god=1`, `?auto=1`, `?leg=2` or `3`, or `?target=` leaves the save untouched, and the results say "test run, not banked". `?seed` and `?debug` still bank. `npm run check:browser` now tests real banking on a plain `?seed=4242` run that the check moves to leg 3 itself. Reason: Jack's review; test play must not change the family's doubloons.
- **Blast events carry their source in `k`** (the `s.dmgIds` index) and **foe shots carry `kind`** (the foe type that fired them); the renderer draws from these, not from where a blast lands or a shot's size. The fingerprint (DET-2) is unchanged: it doesn't read either field. Reason: Jack's review.

## 2026-12-21 (Petrel, coverage playtest)
- **`npm run playtest` and `npm run test:e2e` are separate from `npm test`.** `npm test` stays unit-only and fast. The playtest takes about 20 minutes on 4 cores, and the e2e check needs the preinstalled Chromium. Reason: keep the gate (`npm test` and `npm run simulate`) quick and browser-free; Petrel runs these for playtest reports.
- **The playtest tries other settings on a copy of the data** (caps off, lulls off, and the what-ifs `gate20` and `alive60`); the data defaults are never changed. Reason: CAP-6 and WAVE-7 exist for this comparison, and hard rule 6.
- **The e2e check emulates the iPhone's notch** by setting the page's safe-area variables (`--safe-l` and the rest in `web/styles.css`) to the iPhone's landscape insets (59 px each side, 21 px at the bottom). Reason: Chromium has no notch, so `env(safe-area-inset-*)` is always 0 there.
- **`tools/browser-kit.js` holds the browser helpers** (a phone-like page that records errors and remote requests, and the bot fast-forward). `tools/browser-check.js` and `tests/e2e/` both use it. Reason: reuse Tern's smoke-check code rather than copy it.
- **A run that drifts between Chromium and Node is reported, not failed**, in `npm run test:e2e`. Reason: DET-2 holds within each engine, and making runs match across engines is an engine change for Tern and Skua to decide.

## 2026-12-20 (publishing)
- **GitHub Pages workflow added** (`.github/workflows/pages.yml`, the same shape as Kit's Color Splash): every push to `main` runs `npm test` and `npm run simulate`, then publishes `web/` to GitHub Pages. Pull requests run the tests only. Reason: the owner played 0.1.0 inside the claude.ai viewer, which "wasn't full screen", and asked to get it "pushed to git". Pages lets the game be added to the Home Screen and play full screen and offline. Publishing needs the owner to switch it on (Settings, Pages, Source: GitHub Actions), and the repo is private, which Pages only supports on a paid GitHub plan.

## 2026-12-20 (Tern, first playable build)
- **Playwright 1.63.0 is a pinned dev dependency** (the version preinstalled here), used only by `tools/browser-check.js` (`npm run check:browser`). No runtime dependencies. Reason: CLAUDE.md's stack names Playwright for browser checks; pinning to the preinstalled version means no browser download. Petrel owns `tests/e2e/`; the tool is a smoke check, not the e2e suite.
- **Drawing: a game-pixel buffer copied to the screen at the biggest whole-number scale that still shows the whole 360 × 165 reference view.** The buffer covers the full screen, so a phone may show a little more sea than the reference view (on an 844 × 390 iPhone at 3× the scale is 7 and the view is 362 × 168; at 2× it is 4 and 422 × 195). The simulation only ever uses the reference view (DET-6). Reason: crisp pixels with smoothing off and no black bars.
- **Touch damage cooldown is per foe** (FOE-3: "a foe ... at most once per 0.5 s"), not a ship-wide safe time like the Lab prototype's. Reason: the rule's wording; Skua to confirm.
- **Foes stop at the ship's edge** instead of sailing over it; a foe within `crowd.touchSlackPx` (1) of touching counts as touching, and only foes pushed inside the edge by the crowd push the ship (FOE-2, capped at `crowd.maxPushPx`). Diving mermaids and tuna pass under the ship and never push it. Reason: the rules don't say how close foes come; this keeps the ship visible in a crowd. Skua to confirm.
- **Mermaid dives start every 5 s from spawn** (at 5, 10, 15 s ...), each lasting 1.5 s (FOE-11). Reason: the rule's "every 5 s ... first dive starts 5 s after she spawns"; Skua to confirm.
- **A leg that reaches 4:30 ends on a "Leg survived" screen** for now, in place of the Storm Front and the boss (next phase). Reason: stay inside Phase 1.
- **Leg 2 and Leg 3 preview buttons** on the title screen start a run on that leg, so the owner can see the later foes (squid, mermaid, pirate sloop, whale) before the full run exists. Reason: the owner asked to play with the new art; these use the existing leg rules (RUN-4, WAVE-8) and add no new rules.
- **Prototype numbers with no RULES key live in `web/data/`, marked "(prototype value, Skua to confirm)"**: crowd spacing, the cannonball radius (3), pool sizes, the grid, the hit flash, and `waves.leg1.elite` (which foe is the elite). Reason: hard rule 3; Skua owns the numbers.

## 2026-12-20 (owner's answers to Skua's questions)
Reason for items 1 to 8: the owner's answers to Skua's 8 open questions in `docs/RULES.md`. They replace the "leaning" and "proposal" entries further down.
1. **3 level-up cards.** Lucky Doubloon now gives extra level-up rerolls (+1 per crew level, `crew.luckyDoubloon.rerollsPerLevel`) instead of a chance at a 4th card. Owner: "Yes but lucky crew member allows for reroll of the options."
2. **Gold to doubloons as proposed:** 10 sea gold = 1 doubloon at the run's end, kept even if you sink, ×1.5 for a win. Owner: "yes".
3. **Wave and screen limits agreed:** 200 foes, a quarter of the screen covered, a 15-second calm after every 45-second surge. The owner agreed to 200 and to more foes as the player progresses. Skua's starting numbers for that growth: the foe cap goes up by leg (200, 250, 300), and the coverage cap stays at a quarter so the screen never fills; both are to tune in playtests. Owner: "sure and as player progresses more enemies can show".
4. **Cannons fire all around (decided, no longer a leaning):** each shot aims at the nearest foe whichever way the ship points. Side cannons stay in the rules only as an unused data switch. Owner: "cannon shoots at closest enemy regardless of where ship is pointing".
5. **Storm Front ends legs 1 and 2**, plus a small arrow at the screen edge pointing to the port buoy while it is off screen (STORM-8; Heron draws it). Owner: "sure, also a visual small arrow of where the port is on the screen would be good".
6. **Tavern v1: High Tide and the Wheel**; Bones, the Shell Game and the Bounty Wager later. Owner: "yes great".
7. **The tavern uses gold** (Family mode off by default). Owner: "yes agree".
8. **Keep the Lab pace** (level 6 at about 1:00) for the first playtest. Owner: "yes".

Also from the owner's art notes the same day:
- **Wider view (Skua's pick, for the owner to confirm).** The rules' reference view changes from 288 × 132 to 360 × 165 world px (same shape, 25% wider and taller than the rules' old view), so everything looks smaller. The pass-1 art page the owner saw was drawn at 256 × 128; Heron's pass-2 page will show 360 × 165 for the owner to confirm. Coverage cells grow from 4 to 5 px so the grid stays whole (still 72 × 33 = 2,376 cells). Ranges were not retuned; Petrel checks the pace with the new view. Reason: owner: "feels zoomed in a bit, we can make everything a bit smaller."
- **More enemy types, appearing as the run goes on:** Sea Horse, Crab and Tuna from leg 1; Squid, Mermaid and Pirate Sloop from leg 2; Whale on leg 3. Tuna never attack: they swim past and drop a health pack (+20 hull) when sunk. Each has one simple trick (FOE-8 to FOE-16, HEAL-1). Reason: owner asked for "squid, crabs, mermaids, sloops, whale, sea horses, tuna (drop health pack and don't attack)". Starting numbers are Skua's, to tune in playtests.
- **Enemies don't need red.** Nothing in the rules required it. Reason: owner: "No red not required."
- **Ship variants and upgrades: decided, after the vertical slice.** The owner agreed to Skua's recommendation, all three kinds: hull classes (for example Sloop, Brig, Frigate, each with its own hull, speed and look) unlocked with doubloons in the Shipyard; the ship's look changing during a run as upgrades stack (more guns on deck, bigger sails, a figurehead); and paint and flag colours as free cosmetic picks. v1 keeps one ship; the rules for classes come after the vertical slice (one full sea leg). Heron draws the looks first; Skua then writes the classes as rules (Skua's recommendation). Reason: owner's answer, "Yes ship upgrades that way, after the first sea leg".

## 2026-12-20
- **Leaning: cannons fire all around the ship, not only from the sides** (the owner's preference, not final: "I prefer all sides I think"). The Lab demo already plays this way; the Lab pitch had side cannons. Skua writes the rules this way, and the owner confirms after playing it. Reason: owner's note after playing the demo and reading the pitch.
- **Playtests must consider waves.** In the Lab demo the screen filled with enemies (its waves ramp to 900 alive by 2.5 minutes; it was a tech test, never tuned). Owner's words: "When play testing we need to consider waves." Petrel measures screen coverage in every playtest. *Proposal for the owner, not yet decided:* Skua suggests limits on enemies on screen and on screen coverage, with breathing gaps between surges, in `web/data/`. Reason: owner's playtest note.
- **Name: "Broadside" is a working title.** The owner doesn't love it, and if the cannons fire all around it fits less. A name search and a check for similar existing games is running in the Lab. Reason: owner asked.
- **Folder layout follows the Lab tech plan:** the game lives in `web/` (the only folder GitHub Pages serves), with the pure core in `web/engine/` and numbers in `web/data/`. Reason: Jack's review; keeps docs, tests and art work files off the public site.
- **Greenlit, with its own room and repo.** Team: Skua, Heron, Tern, Petrel. Reason: owner's call after the pitches, demo and art options.
- **Pixel art, style A "Sunny Tropics"** as the base; B "Moonlit Curse" and D "Dusk Squall" could be used for different levels. The owner liked the Lab concept but wants much better pixel art: Heron's first job. Reason: owner's call.

## 2026-12-18
- **Solo game.** One player, one ship. Reason: owner's call.
- **Sideways only on phones.** Held upright, the game asks you to turn the phone. Reason: owner's call; PokéSurvivor plays this way and it works.
- **Floating thumb pad.** It appears wherever the thumb touches, anywhere on screen, drawn on top of everything. Reason: owner's description of how it should feel. (Lab design adds: a tap on Pause still pauses.)
- **Computers: arrow keys now, a plugged-in controller in a later build.** Reason: owner's note. (Lab design adds WASD.)
- **Gambling with in-game gold only**, odds shown, plays capped, nothing to buy. Reason: Lab design and studio choice for a family game (not an owner decision; the owner hasn't objected).
- **Original game.** PokéSurvivor was studied for how it works, never copied (its code license is noncommercial). Reason: studio rule.

## Where the Lab work lives (`blackcrowx00/crows-nest-hq`)
- Design research: `lab/pitches/pirate-roguelike-design.md`
- Tech design and build plan: `lab/pitches/pirate-roguelike-tech.md`
- Visual pitch page: `lab/pitches/pirate-roguelike-pitch/`
- Playable prototype (our own code): `lab/prototypes/pirate-roguelike/`
- Mockups and pixel-art style options: `lab/mockups/pirate-roguelike/`, `lab/mockups/pirate-pixel-art/`
