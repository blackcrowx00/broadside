# Rules v1

Skua, 2026-12-20. Draft v1: the run frame plus enough rules for the vertical slice (one sea leg, a port, the boss). Owner decisions in `docs/DECISIONS.md` always win over this file.

## How to read this

- Every rule has an ID. Tern writes one test per ID, with the ID in the test name. Petrel tests against the same IDs.
- Numbers are data keys, written like `leg.durationSec` (270): the key, then its starting value. Every key is listed in [Starting values](#starting-values) with the `web/data/` file it lives in. Code never holds the number.
- **(leaning)** marks rules that follow the owner's leaning to cannons firing all around the ship ("I prefer all sides I think", 2026-12-20). The owner confirms after playing it. The side-cannon version is written out in [GUN-S](#if-the-owner-picks-side-cannons).
- **(proposal)** marks the wave and screen-coverage limits. They wait for the owner's yes (see [Open items](#open-items-for-the-owner)). Their tests say "(proposal)" in the name, and each sits behind a data switch so Petrel can play with and without.
- **Words:** *world px* are the game's own pixels (art is drawn at whole-number zoom on top). A *tick* is one fixed simulation step. *Foes* are enemies. The *reference view* is the fixed-size patch of sea around the ship that the simulation treats as "the screen" (DET-6).

## 1. The run

- **RUN-1** A run is `run.legs` (3) sea legs in order, with a port stop after every leg except the last.
- **RUN-2** A new run starts with full hull, level 1, 0 XP, 0 gold, the starting weapon `run.startWeapon` (Deck Cannons) at level 1, no crew, the per-run stock of rerolls and banishes, and all Shipyard ranks applied.
- **RUN-3** Each leg has a timer that counts play ticks only (not while paused, in a picker, in a chest reveal or in port). A leg's sea phase lasts `leg.durationSec` (270).
- **RUN-4** Foe hit points are multiplied by `leg.hpMult` for the leg (1, 1.6, 2.4) and spawn rates by `leg.rateMult` (1, 1.3, 1.6). The boss uses its own hit points (BOSS-2).
- **RUN-5** Sinking the boss wins the run. Play stops and the results screen shows "Victory".
- **RUN-6** When hull drops to 0 or below, the run ends as a loss at once, wherever it is (storm, boss fight, anywhere).
- **RUN-7** Quit run (from the pause menu) ends the run as a loss.
- **RUN-8** However the run ends, its doubloons (META-1) are banked and saved before the results screen shows. Everything else from the run (gold, weapons, crew, level) is gone.
- **RUN-9** The results screen shows: the ending, time at sea, level, foes sunk, gold earned at sea, tavern net as its own line, doubloons earned, the run seed, and damage per weapon (total and per second).
- **RUN-10** There is no mid-run save in v1. If the app is closed during a run, that run is lost and banks nothing. (Pausing on app switch, MOVE-2, covers the usual case.)

### The Storm Front (how legs 1 and 2 end)

- **STORM-1** When the leg timer reaches `leg.durationSec` on any leg except the last, the Storm Front begins and normal spawning stops.
- **STORM-2** At storm start, every gem and coin on the sea flies to the ship and is collected.
- **STORM-3** At storm start, a Port Buoy appears `storm.buoyDistPx` (400) from the ship, in a direction drawn from the loot stream. The HUD is told its direction.
- **STORM-4** The storm wall is a straight line at right angles to the ship-to-buoy direction. It starts `storm.wallBehindPx` (200) behind the ship and moves toward the buoy at `storm.wallSpeedPxPerSec` (30), slower than the ship.
- **STORM-5** While the ship is behind the wall it takes `storm.damagePerSec` (10) hull damage. A foe behind the wall sinks with no drops.
- **STORM-6** When the ship comes within `storm.buoyRadiusPx` (24) of the buoy, the leg ends: remaining foes are cleared and the run goes to port.
- **STORM-7** From storm start, foes no longer push the ship (FOE-2), so a crowd can't pin it behind the wall. They still deal touch damage.

### The boss (how the last leg ends)

- **BOSS-1** On the last leg, when the timer reaches `leg.durationSec`, the boss `boss.id` (Fort Barnacle) spawns on the spawn ring instead of a Storm Front. Normal waves stop; escorts then spawn at `boss.escortRatePerSec` (1.0) using the leg's last-minute mix (WAVE-2), still under the caps (CAP rules).
- **BOSS-2** The boss has `boss.hp` (6000) hit points, moves at `boss.speedPxPerSec` (20), deals `boss.touchDamage` (25) on touch (FOE-3) and has a body radius of `boss.radiusPx` (30).
- **BOSS-3** Every `boss.volleySec` (3) the boss fires `boss.volleyShots` (12) shots, evenly spaced around itself. Each flies straight at `boss.shotSpeedPxPerSec` (90) for up to `boss.shotRangePx` (300) and deals `boss.shotDamage` (8) if it hits the ship, then disappears.
- **BOSS-4** Once the boss has been alive for `boss.enrageAfterSec` (120), its speed and all its damage are multiplied by `boss.enrageMult` (1.25), and again every `boss.enrageEverySec` (30) after that, so a boss fight always ends.
- **BOSS-5** The boss is never blocked by a cap and never recycled (FOE-6).

## 2. Moving

Rules only; how the pad and prompts look is Heron's.

- **MOVE-1** Phones play sideways only. When the screen is taller than it is wide, the game pauses and shows the turn-your-phone prompt. Turning back does not resume by itself; the player taps Continue.
- **MOVE-2** When the game loses focus (app switch, screen lock, hidden tab), it pauses.
- **MOVE-3** A touch that starts anywhere on screen, except on the pause button, places the thumb pad's centre at that point. The pad is drawn on top of everything, HUD and slots included.
- **MOVE-4** Pad output: for a drag distance d from the centre, strength is 0 when d ≤ `pad.deadZonePx` (8 CSS px), 1 when d ≥ `pad.fullPx` (48 CSS px), and (d − dead zone) ÷ (full − dead zone) in between. Direction is the drag direction. Output length is never above 1.
- **MOVE-5** Lifting the thumb sets the output to 0 and removes the pad. Only the first touch steers; other touches are ignored while it is down.
- **MOVE-6** A touch that starts on the pause button pauses the game and never starts a pad.
- **MOVE-7** Keyboard: the arrow keys and WASD steer. Diagonals are scaled to length 1. P and Esc pause and unpause. (A plugged-in controller comes in a later build, through the same steering vector.)
- **MOVE-8** All input becomes one steering vector per tick (length 0 to 1) plus commands (pick a card, reroll, pause and so on). The simulation sees nothing else.
- **MOVE-9** The ship's target velocity is the steering vector × `ship.speedPxPerSec` (80). Its actual velocity moves toward the target by at most `ship.accelPxPerSec2` (400) per second. Its heading turns toward its direction of travel at up to `ship.turnDegPerSec` (360) and stays put when the ship is stopped.
- **MOVE-10** No ticks run while paused, in a picker, in a chest reveal or in port. The pause menu offers Continue and Quit run.

## 3. Cannons and other weapons

- **GUN-1** Weapons fire on their own; there is no fire button. Every weapon except the Parrot has a cooldown: when it is ready and its target rule is met, it fires and the cooldown restarts. If no target is available it stays ready.
- **GUN-2** The ship holds at most `slots.weapons` (6) weapons. Each goes from level 1 to `weapons.maxLevel` (8), and each level's stats come from that weapon's level table in data.
- **GUN-3 (leaning)** Deck Cannons fire in any direction. Each volley fires `shots` cannonballs at the nearest foes within `rangePx`, one per foe, nearest first; if there are fewer foes than shots, the spare shots go at the nearest foe.
- **GUN-4** A cannonball flies straight at `shotSpeedPxPerSec` toward where its target was when fired (no homing). It disappears after travelling `rangePx` or after `pierce` hits.
- **GUN-5** A shot hits a foe when their circles overlap, and never hits the same foe twice. Damage per hit is the weapon's damage × the ship's damage multiplier (CREW-2).
- **GUN-6** Powder Kegs: each cooldown drops `count` kegs at the ship's stern. A keg arms after `armSec` (0.3) and explodes when an armed keg touches a foe or after `fuseSec` (2), damaging every foe within `blastPx`.
- **GUN-7** Parrot Familiar: `count` parrots circle the ship at `orbitPx` and `orbitDegPerSec`, spaced evenly. A parrot damages a foe it touches, at most once per `hitIntervalSec` (0.5) for each foe.
- **GUN-8** Mortar: each cooldown, if a foe is inside the reference view and within `rangePx`, it lobs `shells` shells at the farthest such foes (one per foe, farthest first). Each shell lands where it was aimed after `flightSec` (0.8), passing over foes in flight, and damages every foe within `blastPx`.
- **GUN-9** A foe whose hit points reach 0 sinks and drops its loot (FOE-5).
- **GUN-10 (leaning)** The data switch `gun.mode` ("allAround") selects GUN-3. Setting it to "sides" swaps GUN-3 for GUN-S1 to GUN-S3 below, with no other code change.

Weapons in v1 (level tables in `web/data/weapons.js`):

| Weapon | Level 1 | Levels 2 to 8 add |
|---|---|---|
| Deck Cannons (starter) | damage 10, cooldown 1.0 s, range 140, 1 shot, shot speed 220, pierce 1 | L2 +1 shot, L3 +3 damage, L4 −10% cooldown, L5 +1 pierce, L6 +1 shot, L7 +3 damage, L8 +1 shot |
| Powder Kegs | damage 25, cooldown 2.5 s, 1 keg, blast 24 | L2 +5 damage, L3 +1 keg, L4 +4 blast, L5 −10% cooldown, L6 +1 keg, L7 +6 blast, L8 +10 damage |
| Parrot Familiar | damage 6, 1 parrot, orbit 36 px at 180°/s, body 6 | L2 +2 damage, L3 +60°/s, L4 +1 parrot, L5 +3 damage, L6 +8 orbit, L7 +1 parrot, L8 +4 damage |
| Mortar | damage 30, cooldown 3.0 s, range 160, 1 shell, blast 28 | L2 +10 damage, L3 +1 shell, L4 +6 blast, L5 −15% cooldown, L6 +1 shell, L7 +10 damage, L8 +1 shell |

### If the owner picks side cannons

These rules are written but switched off (`gun.mode` = "sides" turns them on). Their tests are marked "(sides)".

- **GUN-S1** Deck Cannons fire from both sides at once, at right angles to the heading. Each side fires `shots` balls spread across `gun.sideSpreadDeg` (20).
- **GUN-S2** A side fires only when a foe is within `rangePx` inside that side's arc of ± `gun.sideArcDeg` (45) around its firing line; otherwise that side stays ready.
- **GUN-S3** Thunder Battery's ring (EVO-5) becomes the big "now it fires all around" moment, as in the Lab pitch.

What else changes with side cannons: steering becomes aiming, so `ship.turnDegPerSec` matters much more and Sailmaker should also add turn rate. Kegs, Parrot and Mortar stay as they are. The name "Broadside" fits again.

### Crew (passives)

- **CREW-1** The ship holds at most `slots.crew` (6) crew. Each goes from level 1 to `crew.maxLevel` (5), and each level adds its effect once.
- **CREW-2** Each stat = (base + flat bonuses) × (1 + the sum of all percentage bonuses from crew and Shipyard). Percentages add together; they do not multiply each other.
- **CREW-3** A cooldown = its base × the larger of `stats.minCooldownMult` (0.4) and (1 − the sum of all cooldown cuts).
- **CREW-4** Stats are recomputed whenever a weapon, crew member, level or Shipyard rank changes, and at no other time in v1.

Crew in v1 (`web/data/crew.js`), effect per level:

| Crew | Effect per level |
|---|---|
| Master Gunner | +10% damage |
| Powder Monkey | −8% cooldown |
| Lookout | +20% pickup radius |
| Carpenter | repairs 0.2 hull per second |
| Ship's Cook | +20 max hull (and repairs 20 when taken) |
| Sailmaker | +8% ship speed |
| Lucky Doubloon | +10% chance of a 4th level-up card (LVL-2) |

### Evolutions

- **EVO-1** A recipe is a weapon at max level plus its paired crew member at any level. v1 recipes: Deck Cannons + Master Gunner = **Thunder Battery**; Powder Kegs + Powder Monkey = **Blackpowder Wake**.
- **EVO-2** An evolution happens only when the ship opens a chest on leg `evo.minLeg` (2) or later while holding a full recipe. The chest then gives the evolution instead of its normal reward.
- **EVO-3** The evolved weapon replaces its base weapon in the same slot. It has no levels and is never offered on cards or in the shop.
- **EVO-4** If several recipes are ready, one chest evolves only the first one in data order.
- **EVO-5 (leaning)** Thunder Battery: Deck Cannons' level-8 stats plus `evo.thunderBattery.extraShots` (2) shots per volley, and every `evo.thunderBattery.ringEvery` (4th) volley also fires `evo.thunderBattery.ringShots` (12) balls evenly spaced around the ship.
- **EVO-6** Blackpowder Wake: Powder Kegs' level-8 stats with cooldown × `evo.blackpowderWake.cooldownMult` (0.5); an exploding keg sets off every other keg within `evo.blackpowderWake.chainPx` (40).
- **EVO-7** Once the ship holds both halves of a recipe (at any levels), the run marks that recipe as known, so the build view can show it as a ghost slot.

### Chests

- **CHEST-1** Elites drop a chest. It is collected like a gem (XP-2), and collecting it opens it.
- **CHEST-2** A chest's normal reward is one upgrade drawn from the level-up pool (LVL-3, LVL-4, loot stream), applied at once. If the pool is empty it gives `chest.fallbackGold` (25) gold.
- **CHEST-3** The reward is decided the moment the chest opens, before any reveal. The reveal can always be skipped with one tap.
- **CHEST-4** Play stays paused until the reveal ends or is skipped.

## 4. Foes and waves

- **FOE-1** Foe types come from data. v1: Rowboat Raider, Shark and Fire Ship; the Sea Serpent elite; the Fort Barnacle boss. Each type has hit points, speed, touch damage, body radius, cover radius (CAP-2), gem tier, coin chance and coin value.
- **FOE-2** Foes steer straight at the ship and push apart from their neighbours. A push never moves the ship more than `crowd.maxPushPx` (1.0) in one tick. A data check keeps `crowd.maxPushPx` × `sim.tickHz` below `ship.speedPxPerSec` (60 against 80 px/s), so a crowd can never hold the ship still.
- **FOE-3** A foe touching the ship deals its touch damage at most once per `foe.touchCooldownSec` (0.5).
- **FOE-4** A Fire Ship that touches the ship explodes: it deals its touch damage once and sinks, dropping its loot.
- **FOE-5** A sunk foe drops one gem of its tier where it sank and, with its coin chance (loot stream), one coin worth its coin value. An elite also drops a chest.
- **FOE-6** A foe farther than `foe.recycleDistPx` (600) from the ship is moved to a random point on the spawn ring (sea stream), keeping its hit points. This includes elites, but never the boss.
- **FOE-7** Foes sunk by the storm wall (STORM-5) or cleared at a leg's end (STORM-6) drop nothing.

Foes in v1 (`web/data/enemies.js`):

| Foe | HP | Speed | Touch | Body r | Cover r | Gem | Coin |
|---|---|---|---|---|---|---|---|
| Rowboat Raider | 10 | 40 | 5 | 6 | 8 | small | 15%, 1 gold |
| Shark | 6 | 70 | 4 | 5 | 8 | small | 10%, 1 gold |
| Fire Ship | 30 | 28 | 15 | 8 | 10 | medium | 40%, 3 gold |
| Sea Serpent (elite) | 400 | 45 | 12 | 14 | 16 | large | 100%, 20 gold, plus a chest |
| Fort Barnacle (boss) | 6000 | 20 | 25 | 30 | 32 | none | none |

The cover radius is half the drawn sprite's size; Heron updates it when the real sprites land.

### Waves

- **WAVE-1** Foes spawn on the spawn ring: a random point (sea stream) on the edge of the reference view grown by `spawn.ringMarginPx` (24) on every side, so they arrive from just off screen.
- **WAVE-2** Each leg's wave table gives, for each minute of the leg, a spawn rate in foes per second and a mix of foe weights. Each spawn picks its type by weight (sea stream).
- **WAVE-3** Spawn budget: each tick, the budget grows by the current rate ÷ `sim.tickHz` (60). While the budget is 1 or more, one spawn is due and the budget drops by 1. The current rate is the table rate × `leg.rateMult` × the lull multiplier when in a lull.
- **WAVE-4 (proposal)** Surges and lulls: each leg repeats a surge of `wave.surgeSec` (45) followed by a lull of `wave.lullSec` (15), starting with a surge at 0:00.
- **WAVE-5 (proposal)** In a lull the spawn rate is × `wave.lullRateMult` (0.15), and an elite due in a lull waits for the next surge to begin.
- **WAVE-6** Elites spawn at the leg times in `waves.leg1.elitesAtSec` (130 and 190), one at each time, on the spawn ring.
- **WAVE-7 (proposal)** The data switch `wave.lullsEnabled` (true) turns surges and lulls on or off together, so Petrel can compare.

Leg 1 wave table (`web/data/waves.js`). In v1 legs 2 and 3 reuse it, made harder by `leg.rateMult` and `leg.hpMult`; their own tables come with the Content phase.

| Minute | Spawn rate (foes/s, in a surge) | Mix |
|---|---|---|
| 0 | 1.5 | Raider 100% |
| 1 | 2.2 | Raider 80%, Shark 20% |
| 2 | 3.0 | Raider 60%, Shark 30%, Fire Ship 10% |
| 3 | 3.8 | Raider 50%, Shark 30%, Fire Ship 20% |
| 4 (4:00 to 4:30) | 4.5 | Raider 40%, Shark 35%, Fire Ship 25% |

### Screen limits (proposal)

The owner saw the Lab demo's screen fill with enemies (it ramps to 900 alive). These limits keep the sea busy but readable. All of them wait for the owner's yes.

- **CAP-1 (proposal)** At most `caps.maxAlive` (200) foes are alive at once, on screen or off.
- **CAP-2 (proposal)** Screen coverage is measured on the reference view: split it into square cells of `coverage.cellPx` (4) world px (72 × 33 = 2,376 cells). A cell is covered when its centre is within at least one foe's cover radius (distance ≤ radius, so a centre exactly on the edge counts; boss included). Coverage = covered cells ÷ all cells, so overlapping foes count once. It is measured every tick, before spawning.
- **CAP-3 (proposal)** While coverage is at or above `caps.maxCoverage` (0.25, a quarter of the screen), no normal spawn happens.
- **CAP-4 (proposal)** A spawn that is due while a cap is hit is skipped, not saved for later: the budget is spent and nothing appears. This keeps a lull calm after a capped surge.
- **CAP-5 (proposal)** Elites and the boss ignore the caps and always spawn, but they count toward them.
- **CAP-6 (proposal)** The data switch `caps.enabled` (true) turns CAP-1 to CAP-5 on or off together.
- **CAP-7 (proposal, playtest check)** In `npm run simulate`, coverage should fall below `caps.lullTargetCoverage` (0.10) by the end of every lull. Petrel reports each lull that misses as a balance flag, with its seed and time; it does not fail the build.

## 5. XP and level-ups

- **XP-1** Gems come in three tiers worth `gems.value` XP: small 1, medium 5, large 25.
- **XP-2** Gems, coins and chests within the ship's pickup radius `ship.pickupRadiusPx` (28) fly to it at `pickup.flySpeedPxPerSec` (240) and are collected on touch. Nothing on the sea despawns.
- **XP-3** At most `gems.max` (400) gems are on the sea. A new gem past the cap adds its value to the nearest gem instead, so no XP is lost. Coins work the same way with `coins.max` (200).
- **XP-4** XP needed to go from level L to L+1 = `xp.first` + `xp.growth` × (L − 1) + floor(`xp.curve` × (L − 1)²), with 6, 4 and 0.35. (Level 1 needs 6, level 10 needs 70, level 15 needs 130.)
- **XP-5** On reaching it, the level goes up by 1 and spare XP carries over. Several level-ups queue and open one after another.
- **XP-6** There is no level cap in v1 (fill-in cards, LVL-5, cover a maxed-out ship).

### The level-up picker

- **LVL-1** A level-up pauses play and opens the picker. Card taps and keys are ignored for the first `levelUp.inputLockSec` (0.4) so a steering thumb doesn't pick by accident.
- **LVL-2** The picker shows `levelUp.cards` (3) cards. With Lucky Doubloon, one roll (loot stream) can add a 4th card, with a chance of its level × `crew.luckyDoubloon.fourthCardPerLevel` (0.10). Never more than `levelUp.maxCards` (4).
- **LVL-3** The pool holds: a new weapon (if a weapon slot is free), the next level of each owned weapon below max, a new crew member (if a crew slot is free) and the next level of each owned crew member below max. Each unowned weapon and each unowned crew member is its own item in the pool. Banished items and evolved weapons are left out.
- **LVL-4** Cards are drawn from the pool with no repeats (loot stream). Each item's weight is its data `weight` (1), × `levelUp.ownedWeightMult` (1.5) for something the ship already has.
- **LVL-5** If the pool has fewer items than cards, fill-in cards fill the gaps, in order: Patch Hull (+`levelUp.patchHull` (20) hull), then Gold Pouch (+`levelUp.goldPouch` (15) gold), repeating as needed. A picker never shows zero cards.
- **LVL-6** Picking a card applies it and closes the picker, or opens the next queued one. On a keyboard, keys 1 to 4 pick cards.
- **LVL-7** Reroll redraws every card. The ship has `levelUp.rerolls` (3) per run, plus Shipyard ranks; at 0 the button is off.
- **LVL-8** Skip closes the picker with no upgrade and gives `levelUp.skipGold` (5) gold. Skips are unlimited.
- **LVL-9** Banish removes one shown card's item from the pool for the rest of the run and redraws only that card. The ship has `levelUp.banishes` (1) per run. Fill-in cards can't be banished.
- **LVL-10** Upgrades bought in the shop (SHOP-3) and won from chests (CHEST-2) follow the same pool and slot rules as cards.

## 6. Gold and doubloons

- **GOLD-1** Gold is in-run money. It starts at 0 each run, coins add their value, and it is gone when the run ends.
- **GOLD-2** "Gold earned at sea" is all gold the run gains outside the tavern: coins, skip gold, Gold Pouch cards from level-ups and chest gold. Gold that comes from the tavern (winnings, Wheel gold, a Gold Pouch picked from a Wheel upgrade) is tavern gold and never counts (TAV-9). Tavern losses don't lower it, and neither does spending.
- **GOLD-3** Gold never goes below 0, and nothing can be bought for more gold than the ship has.
- **GOLD-4** Gold can never be bought with real money or anything outside the game. The game has no purchases, no ads and no payment code (a test scans `web/` for payment APIs and store links).
- **META-1** When a run ends, doubloons earned = floor(gold earned at sea ÷ `meta.goldPerDoubloon` (10)), × `meta.winMult` (1.5) for a win, rounded down. They are banked for a win, a loss or a quit alike. (Open item 2.)

### The port

- **PORT-1** After a Storm Front leg ends (STORM-6), the run goes to port. No ticks run in port.
- **PORT-2** On arrival the ship repairs `port.freeRepairShare` (0.2) of its max hull for free, up to the max.
- **PORT-3** The port offers three choices: Shipwright, Tavern and Cast Off. Cast Off is always available and starts the next leg with its timer at 0, the ship centred on a clear sea and the same hull, gold, weapons and crew.
- **PORT-4** The port has no timer, and nothing there is lost by waiting or by leaving.

### The Shipwright (shop)

- **SHOP-1** The Shipwright shows `shop.offers` (4) offers drawn from the level-up pool (LVL-3, LVL-4, loot stream), with no repeats and no fill-in cards.
- **SHOP-2** Prices by kind (`shop.price`): new weapon 40, weapon level 25, new crew 30, crew level 20, × `shop.portPriceMult` for the port (1 at the first, 1.25 at the second), rounded down.
- **SHOP-3** Buying applies the upgrade at once, like picking that card, and leaves its spot empty until the next reroll or port.
- **SHOP-4** Lock is a free on/off toggle per offer. Locked offers survive rerolls and carry over to the next port if they are still in the pool, at that port's price.
- **SHOP-5** Reroll redraws every unlocked offer. It costs `shop.rerollBase` (5) + `shop.rerollStep` (5) × the rerolls already made at this port; the count resets at each port.
- **SHOP-6** Repair gives +`shop.repairHull` (10) hull for `shop.repairPrice` (5) gold, as many times as the player likes, never above max hull.

## 7. The tavern

Gold only, odds shown, plays capped, nothing to buy, ever (hard rule 8).

- **TAV-1** Tavern games are played with in-run gold only (or fun chips in Family mode, TAV-11). There is no real money, no tickets and nothing purchasable.
- **TAV-2** The tavern is optional: no part of the game needs it.
- **TAV-3** Each port allows `tavern.playsPerPort` (3) plays across all games. A play counts when its stake is placed. The plays left are shown.
- **TAV-4** Every stake, including the Wheel's fee, must be at least `tavern.minStake` (5) and at most floor(gold × `tavern.maxStakeShare` (0.2)). A game whose stake can't fit is shown greyed out with the reason.
- **TAV-5** The odds are on screen in plain words before the player stakes. They come from the same code and data that decide the result, so the shown odds always equal the real odds.
- **TAV-6** A result is decided (tavern stream) the moment the play is committed, before any animation. The animation only shows that result; there are no designed near-misses.
- **TAV-7** The tavern uses its own random stream, so playing or not never changes what happens at sea or in the loot.
- **TAV-8** Expected return is counted in whole gold actually paid (after HT-6's rounding), divided by the stake. Hull, upgrade cards and any other non-gold prize count as 0. For every named strategy and game state in TAV-13, it lies between `tavern.minReturn` (1.00) and `tavern.maxReturn` (1.15).
- **TAV-9** Tavern results never change doubloons or Shipyard ranks. Any gold that comes from the tavern is tavern gold, never sea gold (GOLD-2), including a Gold Pouch or Patch gold won there.
- **TAV-10** No pressure: no countdowns, streaks, "one more go" prompts or auto-replays, and Leave is one tap from every tavern screen.
- **TAV-11** Family mode (`tavern.familyMode`, false): games use fun chips worth nothing, gold never changes, and plays are still capped.
- **TAV-12** v1 has two games, High Tide and the Wheel of the Four Winds, and both are open at every port (`tavern.games`).
- **TAV-13** TAV-8 is checked in two ways for each named strategy below.
  - **Exact:** the return is computed by listing every possible outcome. For High Tide that is all 30,240 deals of the 5 cards a play can use. HT-6's fair rounding pays the exact pot on average, so the listing gives the rounded-gold average exactly. For the Wheel, it is the slice weights.
  - **Bot:** a seeded run of `tavern.botPlays` (1,000,000) plays through the real engine must land within `tavern.botToleranceSE` (4) standard errors of the exact value. The standard error is computed exactly from that strategy's own spread of payouts. The run is seeded, so it gives the same result every time and is never flaky.
  - **High Tide strategies:** *Safe-k* always picks the side with more winning cards (Higher on an even split) and cashes out after k right guesses, for k = 0 to 4. *Long-k* always picks the side with fewer winning cards (the only open side if one is off) and cashes out after k right guesses, for k = 1 to 4. *Random* picks a side and a stopping point from the test's own seed.
  - **Wheel states:** below full hull with upgrades left in the pool; full hull with upgrades left; full hull with an empty pool (the highest-paying state).

### High Tide (higher or lower)

- **HT-1** The deck is one card of each value from 1 to `highTide.topCard` (10), shuffled for each play (tavern stream). There are never ties.
- **HT-2** After the stake is placed, one card is turned face up. The player picks Higher, Lower or Cash Out.
- **HT-3** Each button shows its chance in plain words ("Higher: 6 of 9 cards, 67%"), what it pays ("×1.54") and what the pot becomes ("pot 7.70 gold"). A button with no winning cards left is off. Percentages shown are rounded to whole numbers; the "6 of 9" is exact.
- **HT-4** A guess's payout factor = floor(`highTide.returnTarget` (1.03) × 100 × cards left ÷ winning cards) ÷ 100, in whole hundredths. So every guess, wise or wild, returns between 1.02 and 1.03 on average.
- **HT-5** A right guess multiplies the pot by that factor, and the new card becomes the face card. A wrong guess loses the pot and ends the play. The pot is kept exact, with no rounding until cash-out (whole-number maths, so Node and Safari agree).
- **HT-6** Cash Out pays the pot at any time, in whole gold with fair rounding. The whole part is paid for sure, plus 1 more gold with a chance equal to the part after the point (tavern stream, decided when Cash Out is tapped). The button shows both amounts and their chances, for example "Cash out: 6 gold (75%) or 5 gold (25%)", or just one amount when the pot is whole. So every shown payout is paid as shown, and the average paid equals the exact pot. After `highTide.maxGuesses` (4) right guesses the game cashes out by itself, the same way.
- **HT-7** Cashing out before any guess returns the stake; the play is still used.

High Tide, first guess (9 cards left):

| Face card | Higher: chance, pays | Lower: chance, pays |
|---|---|---|
| 1 | 9 of 9 (100%), ×1.03 | off |
| 2 | 8 of 9 (89%), ×1.15 | 1 of 9 (11%), ×9.27 |
| 3 | 7 of 9 (78%), ×1.32 | 2 of 9 (22%), ×4.63 |
| 4 | 6 of 9 (67%), ×1.54 | 3 of 9 (33%), ×3.09 |
| 5 | 5 of 9 (56%), ×1.85 | 4 of 9 (44%), ×2.31 |
| 6 | 4 of 9 (44%), ×2.31 | 5 of 9 (56%), ×1.85 |
| 7 | 3 of 9 (33%), ×3.09 | 6 of 9 (67%), ×1.54 |
| 8 | 2 of 9 (22%), ×4.63 | 7 of 9 (78%), ×1.32 |
| 9 | 1 of 9 (11%), ×9.27 | 8 of 9 (89%), ×1.15 |
| 10 | off | 9 of 9 (100%), ×1.03 |

High Tide's gold-only return ranges from 1.00 (Safe-0, cash out at once) up to at most 1.03⁴ ≈ 1.126 (four guesses), for any choices.

### Wheel of the Four Winds

- **WHL-1** The stake is a fee of `wheel.fee` (15) gold. Each port allows `wheel.spinsPerPort` (1) spin, which counts as a tavern play.
- **WHL-2** Slices and their weights come from data. The wheel draws each slice with an angle share equal to its weight ÷ the total weight, and lists each slice's chance in words.
- **WHL-3** A Free Upgrade opens a picker of up to `levelUp.cards` real upgrades drawn from the tavern stream, with no fill-in cards and no reroll or banish. If the pool is empty, it pays `wheel.emptyUpgradeGold` (5) gold instead.
- **WHL-4** Patch gives +20 hull, never above max hull. If the hull is already full when the wheel is spun, Patch pays `wheel.patchFullHullGold` (5) gold instead. The wheel shows this before the spin.
- **WHL-5** Counted in gold alone (TAV-8), the wheel returns 15.75 gold for a 15-gold fee (105%) in every state. With a full hull it returns 16.50 (110%), and with a full hull and an empty pool 17.00 (113%). Hull and upgrades are extras on top and are never counted.

| Slice | Chance | Prize | Gold counted (TAV-8) |
|---|---|---|---|
| Fair Wind | 40% | 30 gold (double the fee) | 30 |
| Fee Back | 25% | 15 gold | 15 |
| Patch | 15% | +20 hull, or 5 gold if the hull is full | 0, or 5 if full |
| Free Upgrade | 10% | one card pick (WHL-3), or 5 gold if none left | 0, or 5 if none left |
| Becalmed | 10% | nothing | 0 |

## 8. Meta upgrades (between runs)

- **META-2** Doubloons are the only thing kept between runs, and they can only be earned by playing.
- **META-3** The Shipyard sells permanent ranks. Rank r of an upgrade costs its `costBase` + `costStep` × (r − 1), up to its `maxRanks`.
- **META-4** Refund All gives back `meta.refundShare` (1.0, all of it) of the doubloons spent and resets every rank, so no choice is a mistake.
- **META-5** Shipyard ranks apply at the start of each run, through CREW-2.
- **META-6** The save holds doubloons and ranks, with a version number. It is written at the end of each run and after each Shipyard change. An older save is migrated, never wiped.

Shipyard v1 (`web/data/meta.js`):

| Upgrade | Per rank | Max ranks | Cost base | Cost step |
|---|---|---|---|---|
| Hull Planks | +10 max hull | 5 | 40 | 20 |
| Gun Crew | +5% damage | 5 | 50 | 25 |
| Sail Cloth | +5% ship speed | 3 | 40 | 20 |
| Long Glass | +10% pickup radius | 3 | 30 | 15 |
| Spare Charts | +1 level-up reroll per run | 3 | 60 | 30 |

## 9. Determinism

- **DET-1** The simulation moves in fixed ticks of 1 ÷ `sim.tickHz` (60) seconds, and each tick reads exactly one input (MOVE-8).
- **DET-2** The same run seed and the same input log give an identical state fingerprint after every tick (a test checks at least 5 seeds through a whole bot run).
- **DET-3** Three seeded random streams come from the run seed: **sea** (spawn points, foe mix, recycle points), **loot** (coin rolls, card and shop offers, chest rewards, the 4th-card roll, the buoy direction) and **tavern** (every tavern result, including the Wheel's free upgrade cards). Each stream's seed is derived from the run seed and the stream's name.
- **DET-4** Drawing more or fewer numbers from one stream never changes the numbers another stream gives.
- **DET-5** `web/engine/` uses no `Math.random`, `Date`, timers, DOM, storage or network (a test scans it).
- **DET-6** The simulation never reads the real screen size or frame rate. It uses the reference view, `view.refW` × `view.refH` (288 × 132 world px) centred on the ship, for spawning, the Mortar and coverage. A phone's screen size changes only the drawing.
- **DET-7** The run seed is part of the results (RUN-9), so any run can be replayed from its seed and input log.

## Balance targets (for Petrel's tuning, not rules)

From Maggie's design curve; spawn rates are tuned to hit these, not the other way round.

- Level 6 by about 1:00, level 15 by the end of leg 1, level 25 by the end of leg 2, about level 30 at the boss.
- About 100 to 150 gold at the first port.
- About 30 to 60 doubloons for an average run, so the first Shipyard rank comes after one or two runs.
- The bot sinks the boss in some seeds but not all, and no seed gets stuck (a run that never ends, a picker with no cards, NaN positions, a full pool).

## Deferred (not in v1)

- Rarity tiers (Rope, Brass, Silver, Gold), Cursed items and the one-rule-bender limit.
- Chests with 3 or 5 items, the Salvage Haul reveal and cosmetic hauls.
- More weapons (Swivel Gun, Grapeshot, Chain Shot, Harpoon Line, Boarding Crew, Signal Flares), more crew (Spyglass, Iron Figurehead, Quartermaster, Ship's Cat), more evolutions (Storm Parrot and others) and two-weapon unions.
- Legs 2 and 3's own wave tables and foes, swarm events, islands and reefs, the night leg (Moonlit Curse) and storm leg (Dusk Squall).
- The tavern games Bones (simplified Liar's Dice), the Shell Game and the Bounty Wager, and the Cursed Treasure event at sea.
- Ships and captains to choose, bounties and unlocks, the Storm level dial, keepsakes, the Captain's Log, ship mastery.
- Gamepad (later build), mid-run saves, save export, leaderboards.

## Open items (for the owner)

1. **Level-up cards:** 3 or 4 by default? *Skua recommends 3*, with the Lucky Doubloon crew member giving a chance at a 4th; it keeps each pick simple for kids and makes the 4th card a treat. (If 4, Lucky Doubloon needs a new effect.)
2. **Gold to doubloons:** OK that every 10 gold you pick up at sea becomes 1 doubloon at the end of the run, kept even if you sink, ×1.5 for a win? *Skua recommends yes*: spending gold in port and the tavern never cost you doubloons, so nobody hoards.
3. **Wave limits (proposal):** OK to cap the sea at 200 foes and a quarter of the screen covered, with a 15-second calm after every 45-second surge? *Skua recommends yes*, then tune after Petrel's first coverage playtest.
4. **All-around cannons:** OK that "all sides" means each cannonball aims at the nearest enemy in any direction, like the Lab demo? *Skua recommends yes*; a fixed ring of shots is the other reading.
5. **Leg ending:** OK that legs 1 and 2 end with a Storm Front that chases you to a port buoy and sinks the leftover enemies? *Skua recommends yes*; it is gentle and always ends the leg.
6. **Tavern games for v1:** start with High Tide (higher or lower, each guess pays by its odds) and the Wheel of the Four Winds, with Bones (simplified Liar's Dice), the Shell Game and the Bounty Wager later? *Skua recommends yes*.
7. **Family mode:** should the tavern start in Family mode (play chips worth nothing) or with gold? *Skua recommends gold*. It is already gold-only and capped, and counted in gold alone it never loses on average: High Tide returns 100% to 113%, the Wheel 105% to 113%.
8. **Opening pace:** keep the Lab curve (level 6 at about 1:00) for the first playtest, or speed it up to about 0:30 like PokéSurvivor? *Skua recommends* keeping it for the first playtest, then deciding after playing.

## Starting values

Every number above, its starting value and the file it will live in. Tern builds the files; Skua owns the numbers. Changing a value the owner has agreed to needs the owner's say-so.

| Key | Starting value | File |
|---|---|---|
| `run.legs` | 3 | `web/data/run.js` |
| `run.startWeapon` | "deckCannons" | `web/data/run.js` |
| `leg.durationSec` | 270 | `web/data/run.js` |
| `leg.hpMult` | [1, 1.6, 2.4] | `web/data/run.js` |
| `leg.rateMult` | [1, 1.3, 1.6] | `web/data/run.js` |
| `storm.buoyDistPx` | 400 | `web/data/run.js` |
| `storm.buoyRadiusPx` | 24 | `web/data/run.js` |
| `storm.wallBehindPx` | 200 | `web/data/run.js` |
| `storm.wallSpeedPxPerSec` | 30 | `web/data/run.js` |
| `storm.damagePerSec` | 10 | `web/data/run.js` |
| `port.freeRepairShare` | 0.2 | `web/data/run.js` |
| `sim.tickHz` | 60 | `web/data/sim.js` |
| `view.refW`, `view.refH` | 288, 132 | `web/data/sim.js` |
| `spawn.ringMarginPx` | 24 | `web/data/sim.js` |
| `crowd.maxPushPx` | 1.0 (must stay below `ship.speedPxPerSec` ÷ `sim.tickHz`) | `web/data/sim.js` |
| `pad.deadZonePx` | 8 (CSS px) | `web/data/input.js` |
| `pad.fullPx` | 48 (CSS px) | `web/data/input.js` |
| `ship.hull` | 100 | `web/data/ship.js` |
| `ship.speedPxPerSec` | 80 | `web/data/ship.js` |
| `ship.accelPxPerSec2` | 400 | `web/data/ship.js` |
| `ship.turnDegPerSec` | 360 | `web/data/ship.js` |
| `ship.radiusPx` | 8 | `web/data/ship.js` |
| `ship.pickupRadiusPx` | 28 | `web/data/ship.js` |
| `ship.hullRegenPerSec` | 0 | `web/data/ship.js` |
| `stats.minCooldownMult` | 0.4 | `web/data/ship.js` |
| `gun.mode` | "allAround" (leaning) | `web/data/weapons.js` |
| `gun.sideSpreadDeg` | 20 (sides only) | `web/data/weapons.js` |
| `gun.sideArcDeg` | 45 (sides only) | `web/data/weapons.js` |
| `slots.weapons` | 6 | `web/data/weapons.js` |
| `weapons.maxLevel` | 8 | `web/data/weapons.js` |
| `weapons.deckCannons` | damage 10, cooldownSec 1.0, rangePx 140, shots 1, shotSpeedPxPerSec 220, pierce 1, levels as in section 3 | `web/data/weapons.js` |
| `weapons.powderKegs` | damage 25, cooldownSec 2.5, count 1, armSec 0.3, fuseSec 2, blastPx 24, levels as in section 3 | `web/data/weapons.js` |
| `weapons.parrot` | damage 6, count 1, orbitPx 36, orbitDegPerSec 180, bodyPx 6, hitIntervalSec 0.5, levels as in section 3 | `web/data/weapons.js` |
| `weapons.mortar` | damage 30, cooldownSec 3.0, rangePx 160, shells 1, flightSec 0.8, blastPx 28, levels as in section 3 | `web/data/weapons.js` |
| `weapons.*.weight` | 1 | `web/data/weapons.js` |
| `evo.minLeg` | 2 | `web/data/weapons.js` |
| `evo.recipes` | [deckCannons + masterGunner = thunderBattery, powderKegs + powderMonkey = blackpowderWake] | `web/data/weapons.js` |
| `evo.thunderBattery.extraShots` | 2 | `web/data/weapons.js` |
| `evo.thunderBattery.ringEvery` | 4 | `web/data/weapons.js` |
| `evo.thunderBattery.ringShots` | 12 | `web/data/weapons.js` |
| `evo.blackpowderWake.cooldownMult` | 0.5 | `web/data/weapons.js` |
| `evo.blackpowderWake.chainPx` | 40 | `web/data/weapons.js` |
| `slots.crew` | 6 | `web/data/crew.js` |
| `crew.maxLevel` | 5 | `web/data/crew.js` |
| `crew.masterGunner.damagePct` | 10 | `web/data/crew.js` |
| `crew.powderMonkey.cooldownCutPct` | 8 | `web/data/crew.js` |
| `crew.lookout.pickupPct` | 20 | `web/data/crew.js` |
| `crew.carpenter.hullPerSec` | 0.2 | `web/data/crew.js` |
| `crew.shipsCook.maxHull` | 20 | `web/data/crew.js` |
| `crew.sailmaker.speedPct` | 8 | `web/data/crew.js` |
| `crew.luckyDoubloon.fourthCardPerLevel` | 0.10 | `web/data/crew.js` |
| `crew.*.weight` | 1 | `web/data/crew.js` |
| `chest.fallbackGold` | 25 | `web/data/enemies.js` |
| `foe.touchCooldownSec` | 0.5 | `web/data/enemies.js` |
| `foe.recycleDistPx` | 600 | `web/data/enemies.js` |
| `foes.raider`, `foes.shark`, `foes.fireShip`, `foes.seaSerpent` | as in the foe table, section 4 | `web/data/enemies.js` |
| `boss.id` | "fortBarnacle" | `web/data/enemies.js` |
| `boss.hp` | 6000 | `web/data/enemies.js` |
| `boss.speedPxPerSec` | 20 | `web/data/enemies.js` |
| `boss.touchDamage` | 25 | `web/data/enemies.js` |
| `boss.radiusPx`, `boss.coverRadiusPx` | 30, 32 | `web/data/enemies.js` |
| `boss.volleySec` | 3 | `web/data/enemies.js` |
| `boss.volleyShots` | 12 | `web/data/enemies.js` |
| `boss.shotSpeedPxPerSec` | 90 | `web/data/enemies.js` |
| `boss.shotRangePx` | 300 | `web/data/enemies.js` |
| `boss.shotDamage` | 8 | `web/data/enemies.js` |
| `boss.escortRatePerSec` | 1.0 | `web/data/enemies.js` |
| `boss.enrageAfterSec` | 120 | `web/data/enemies.js` |
| `boss.enrageMult` | 1.25 | `web/data/enemies.js` |
| `boss.enrageEverySec` | 30 | `web/data/enemies.js` |
| `waves.leg1.ratePerMin` | [1.5, 2.2, 3.0, 3.8, 4.5] | `web/data/waves.js` |
| `waves.leg1.mixPerMin` | as in the wave table, section 4 | `web/data/waves.js` |
| `waves.leg1.elitesAtSec` | [130, 190] | `web/data/waves.js` |
| `wave.lullsEnabled` | true (proposal) | `web/data/waves.js` |
| `wave.surgeSec` | 45 (proposal) | `web/data/waves.js` |
| `wave.lullSec` | 15 (proposal) | `web/data/waves.js` |
| `wave.lullRateMult` | 0.15 (proposal) | `web/data/waves.js` |
| `caps.enabled` | true (proposal) | `web/data/waves.js` |
| `caps.maxAlive` | 200 (proposal) | `web/data/waves.js` |
| `caps.maxCoverage` | 0.25 (proposal) | `web/data/waves.js` |
| `caps.lullTargetCoverage` | 0.10 (proposal) | `web/data/waves.js` |
| `coverage.cellPx` | 4 | `web/data/waves.js` |
| `xp.first` | 6 | `web/data/xp.js` |
| `xp.growth` | 4 | `web/data/xp.js` |
| `xp.curve` | 0.35 | `web/data/xp.js` |
| `gems.value` | small 1, medium 5, large 25 | `web/data/xp.js` |
| `gems.max` | 400 | `web/data/xp.js` |
| `coins.max` | 200 | `web/data/xp.js` |
| `pickup.flySpeedPxPerSec` | 240 | `web/data/xp.js` |
| `levelUp.inputLockSec` | 0.4 | `web/data/levelup.js` |
| `levelUp.cards` | 3 (open item 1) | `web/data/levelup.js` |
| `levelUp.maxCards` | 4 | `web/data/levelup.js` |
| `levelUp.ownedWeightMult` | 1.5 | `web/data/levelup.js` |
| `levelUp.rerolls` | 3 | `web/data/levelup.js` |
| `levelUp.banishes` | 1 | `web/data/levelup.js` |
| `levelUp.skipGold` | 5 | `web/data/levelup.js` |
| `levelUp.patchHull` | 20 | `web/data/levelup.js` |
| `levelUp.goldPouch` | 15 | `web/data/levelup.js` |
| `shop.offers` | 4 | `web/data/shop.js` |
| `shop.price` | newWeapon 40, weaponLevel 25, newCrew 30, crewLevel 20 | `web/data/shop.js` |
| `shop.portPriceMult` | [1, 1.25] | `web/data/shop.js` |
| `shop.rerollBase` | 5 | `web/data/shop.js` |
| `shop.rerollStep` | 5 | `web/data/shop.js` |
| `shop.repairHull` | 10 | `web/data/shop.js` |
| `shop.repairPrice` | 5 | `web/data/shop.js` |
| `tavern.games` | ["highTide", "wheel"] | `web/data/tavern.js` |
| `tavern.playsPerPort` | 3 | `web/data/tavern.js` |
| `tavern.minStake` | 5 | `web/data/tavern.js` |
| `tavern.maxStakeShare` | 0.2 | `web/data/tavern.js` |
| `tavern.minReturn` | 1.00 | `web/data/tavern.js` |
| `tavern.maxReturn` | 1.15 | `web/data/tavern.js` |
| `tavern.botPlays` | 1,000,000 | `web/data/tavern.js` |
| `tavern.botToleranceSE` | 4 (standard errors) | `web/data/tavern.js` |
| `tavern.familyMode` | false (open item 7) | `web/data/tavern.js` |
| `highTide.topCard` | 10 | `web/data/tavern.js` |
| `highTide.returnTarget` | 1.03 | `web/data/tavern.js` |
| `highTide.maxGuesses` | 4 | `web/data/tavern.js` |
| `wheel.fee` | 15 | `web/data/tavern.js` |
| `wheel.spinsPerPort` | 1 | `web/data/tavern.js` |
| `wheel.slices` | as in the Wheel table, section 7 (weights 40, 25, 15, 10, 10) | `web/data/tavern.js` |
| `wheel.patchFullHullGold` | 5 | `web/data/tavern.js` |
| `wheel.emptyUpgradeGold` | 5 | `web/data/tavern.js` |
| `meta.goldPerDoubloon` | 10 (open item 2) | `web/data/meta.js` |
| `meta.winMult` | 1.5 (open item 2) | `web/data/meta.js` |
| `meta.refundShare` | 1.0 | `web/data/meta.js` |
| `meta.shipyard` | as in the Shipyard table, section 8 | `web/data/meta.js` |
