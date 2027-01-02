# Rules v1

Skua, 2026-12-20. v1: the run frame plus enough rules for the vertical slice (one sea leg, a port, the boss). The owner answered all 9 open items on 2026-12-20 (see `docs/DECISIONS.md`). Owner decisions in `docs/DECISIONS.md` always win over this file.

## How to read this

- Every rule has an ID. Tern writes one test per ID, with the ID in the test name. Petrel tests against the same IDs.
- Numbers are data keys, written like `run.legs` (3): the key, then its starting value. Every key is listed in [Starting values](#starting-values) with the `web/data/` file it lives in. Code never holds the number.
- Cannons firing all around the ship, the surges and lulls, and the screen limits are the owner's decisions (2026-12-20). Lulls and caps still sit behind data switches (WAVE-7, CAP-6) so Petrel can play with and without. The side-cannon rules are kept as an unused alternate ([GUN-S](#unused-alternate-side-cannons)).
- Sections 1 to 9 are the game as first built. Section 10 holds the rest of the Content phase, and all of it is built too: legs 2 and 3 (0.2.4), the four new crew and the first three new weapons (0.2.5), the other three (0.2.6), the seven new evolutions (0.2.7), and hull classes, looks and paint (0.2.8).
- **Words:** *world px* are the game's own pixels (art is drawn at whole-number zoom on top). A *tick* is one fixed simulation step. *Foes* are enemies. The *reference view* is the fixed-size patch of sea around the ship that the simulation treats as "the screen" (DET-6).

## 1. The run

- **RUN-1** A run is `run.legs` (3) sea legs in order, with a port stop after every leg except the last.
- **RUN-2** A new run starts with full hull, level 1, 0 XP, 0 gold (or the Sea Chest's, META-8), the starting weapon `run.startWeapon` (Deck Cannons) at level 1, no crew, the per-run stock of rerolls and banishes, and all Shipyard ranks applied.
- **RUN-3** Each leg has a timer that counts play ticks only (not while paused, in a picker, in a chest reveal or in port). A leg's sea phase lasts `leg.durationSec` for the leg (210, 270, 270): 3:30 on leg 1 and 4:30 on legs 2 and 3 (the owner, 2026-12-23; leg 1 was 4:30).
- **RUN-4** Foe hit points are multiplied by `leg.hpMult` for the leg (1, 2.6, 3.2) and spawn rates by `leg.rateMult` (1, 1.6, 1.7). The boss uses its own hit points (BOSS-2).
- **RUN-5** Sinking the boss wins the run. Play stops and the results screen shows "Victory".
- **RUN-6** When hull drops to 0 or below, the run ends as a loss at once, wherever it is (storm, boss fight, anywhere).
- **RUN-7** Quit run (from the pause menu) ends the run as a loss.
- **RUN-8** However the run ends, its doubloons (META-1) and captain XP (CPT-1) are banked and saved together, before the results screen shows. Everything else from the run (gold, weapons, crew, level) is gone.
- **RUN-9** The results screen shows: the ending, time at sea, level, foes sunk, gold earned at sea, tavern net as its own line, doubloons earned, the run seed, and damage per weapon (total and per second).
  - **All of it is whole on the screen** from 568 × 320 up, clear of the notch and the home bar, with every button at least 44 px (1.4.39). Where the usual layout is too tall for what a run has to tell, a tighter one shows: the title over the run, the weapons beside both, and the ship and the seed beside the buttons. A run that fits keeps the usual layout. The longest there is today is the Open Sea won with a Galleon: 17 lines of damage, the name of its strength, several captain levels, a bounty, a badge and new captains.
- **RUN-10** The run in progress is kept on the phone, so closing the app doesn't lose it (MID rules; until 1.3.3 it did). The save itself still holds nothing of it.

### The Storm Front (how legs 1 and 2 end)

- **STORM-1** When the leg timer reaches `leg.durationSec` on any leg except the last, the Storm Front begins and normal spawning stops.
- **STORM-2** At storm start, every gem, coin and health pack (HEAL-1) on the sea flies to the ship and is collected. With `storm.pullsChests` (true) on, every chest does too, and opens as usual (CHEST-1); several arriving together open one after another (CHEST-4). A chest dropped after the storm began is not pulled.
- **STORM-3** At storm start, a Port Buoy appears `storm.buoyDistPx` (400) from the ship, in a direction drawn from the loot stream. The HUD is told its direction.
- **STORM-4** The storm wall is a straight line at right angles to the ship-to-buoy direction. It starts `storm.wallBehindPx` (250) behind the ship, out of sight, and moves toward the buoy at `storm.wallSpeedPxPerSec` (30), slower than the ship.
- **STORM-5** While the ship is behind the wall it takes `storm.damagePerSec` (10) hull damage. A foe behind the wall sinks with no drops.
- **STORM-6** When the ship comes within `storm.buoyRadiusPx` (24) of the buoy, the leg ends: remaining foes are cleared and the run goes to port.
- **STORM-7** From storm start, foes no longer push the ship (FOE-2), so a crowd can't pin it behind the wall. They still deal touch damage.
- **STORM-8** While the Port Buoy is off the drawn screen, a small arrow sits `hud.buoyArrowInsetPx` (16 CSS px) inside the screen edge (and inside the safe areas), on the line from the screen centre to the buoy, pointing at it. It hides once the buoy is on screen. While a banner shows at the bottom of a phone's screen, the arrow stays above it. Drawing only; the simulation is not involved. (Heron draws the arrow.)

### The boss (how the last leg ends)

Rebuilt in 0.4.3 from the owner's playtest: at the end of leg 3 you are swept into a round arena, alone with Fort Barnacle, and every attack lights up on the water before it lands. (BOSS-3 is now BOSS-17. BOSS-4, the anger, is gone: the stages of BOSS-19 replace it.)

- **BOSS-1** On the last leg, when the timer reaches `leg.durationSec`, the boss `boss.id` (Fort Barnacle) comes instead of a Storm Front (BOSS-8).
- **BOSS-2** The boss has `boss.hp` (24000) hit points, drifts at `boss.speedPxPerSec` (20), deals `boss.touchDamage` (25) on touch (FOE-3, within BOSS-13) and has a body radius of `boss.radiusPx` (30).
- **BOSS-5** The boss is never blocked by a cap and never recycled (FOE-6).
- **BOSS-6** The squall: once the boss has been alive for `boss.squallAfterSec` (450; the owner, 2026-12-25, it was 420), the ship loses `boss.squallDamagePerSec` (1) hull a second, and that much more a second every `boss.squallStepSec` (15): 1, then 2 from 465 s, 3 from 480 s and so on. Like the storm's damage (STORM-5), it is not a hit (CREW-7). It ends every fight gradually and adds no foes. Time alive counts play ticks only.
- **BOSS-7** Warnings, drawing only. Words take the place of the boss's name above its health bar; there is no banner.
  - From `boss.squallWarnSec` (10) before the squall: "Storm coming! Sink the fort!"
  - During the squall: "Storm! Losing hull!"

#### Into the arena

- **BOSS-8** On that tick, in this order:
  1. Foes still afloat are gone, with no drops.
  2. Every gem, coin, pack, crate and chest left on the sea is the ship's at once, with any level-up cards and chests, so nothing is lost.
  3. The ship and the boss are put in the arena, the boss in the middle and the ship `arena.startPx` (95) to its left. For `boss.introSec` (3) it comes up from below: its shadow grows, foam runs out over the arena, and it breaks the surface while its health bar fills. The ship sails freely from the first moment. The fort can't be hit or do harm until it is up, and the swell over it (`boss.riseRadiusPx`, 48, round its middle) keeps the ship from sailing in. Its banner shows, and is gone before the first warning, which comes as soon as it is up.
- **BOSS-26** The sea stirs for the last `boss.omenSec` (12) seconds before it comes: the water darkens, bubbles rise, the picture trembles now and then, thunder rolls, and a banner says who is coming. This is only drawn and heard. Inside a whirlpool nothing shows.
- **BOSS-9** The arena is the whirlpool's: `arena.radiusPx` (130), no rocks, islands or seaweed. The storm ring stops the ship and the boss and never hurts (the owner, 2026-12-22). The boss's shots end at the ring.
- **BOSS-10** No waves, escorts, tuna, gulls, Crab Nests or new flotsam crates come (exceptions to HEAL-2, FOE-15, FOE-19 and FOE-24). The only other foes are the crabs of BOSS-16. Repairs from crew and level-ups work as usual, unlike in a whirlpool (WHIRL-13).
- **BOSS-11** There is no time limit, unlike the whirlpool. Winning wins the run (RUN-5) and sinking ends it (RUN-6).

#### Its attacks

- **BOSS-12** One attack at a time: a **warning** on the water in the exact shape that will be hit, then it **lands**, then a **rest**. The boss holds still from the start of the warning until the attack is over; in the rest it drifts toward the ship. A warning never moves once it shows. The rest starts only when the attack's last shot has hit or reached the ring, so a new warning never shows while old shots are in the air.
- **BOSS-13** The damage limit: from the start of one warning to the start of the next, the attack and the boss's own touch together take at most `boss.attackMaxDamage` (30) hull, or `boss.attackMaxShare` (0.3) of the ship class's own hull if that is less (24 for the Schooner), after CREW-7. Crabs are not counted.
- **BOSS-14** **Charge.** Warning, `boss.chargeWarnSec` (1.2): a red lane as wide as the boss, from the boss through where the ship is, to the ring. Then it rushes down the lane at `boss.chargeSpeedPxPerSec` (240) until it meets the ring. A touch does `boss.touchDamage`, once. Then it is dazed for `boss.chargeDazeSec` (1.5): it doesn't move, and touching it does no harm.
- **BOSS-15** **Claw slams.** Warning, `boss.slamsWarnSec` (1.2): red circles of radius `boss.slamRadiusPx` (26), as many as the stage says. Each does `boss.slamDamage` (18). The first circle is on the ship. The others are drawn from the six places evenly round it, `boss.slamGapPx` (78) away, whose middle lies inside the arena; if fewer fit, fewer come.
- **BOSS-16** **Call the crabs.** Warning, `boss.crabsWarnSec` (1): bubbles at `boss.crabCount` (4) places evenly round the ring. Then a Crab comes up at each, but never more than `boss.crabMax` (8) are alive. They drop gems as usual.
- **BOSS-17** **Ring of shots.** Warning, `boss.ringWarnSec` (1): the boss glows, the water turns red, and the gap stays clear with a gold edge. Then it fires `boss.volleyShots` (12) evenly spaced shots less one, so the gap is 60 degrees. The gap's middle is 60 degrees to one side of the ship, left or right drawn, so one shot comes straight at a ship that stays still. Each shot has radius `boss.shotRadiusPx` (3), flies straight at `boss.shotSpeedPxPerSec` (90) and does `boss.shotDamage` (12) if it meets the ship, then disappears.
- **BOSS-18** **Spiral.** Warning, `boss.spiralWarnSec` (1): the boss glows and shows which way it will turn. Then for `boss.spiralSec` (4) it fires two opposite arms, a shot from each every `boss.spiralEverySec` (0.15). They start 90 degrees to each side of where the ship was and turn at `boss.spiralDegPerSec` (40), in a drawn direction. The shots are BOSS-17's, but do `boss.spiralDamage` (8).

#### Three stages

- **BOSS-19** The stage goes by the boss's health and never goes back. An attack under way finishes first. Its shell shows the stage: whole, cracked, broken open.

| Stage | Health | Attacks (`boss.stageAttacks`) | Slam circles (`boss.slamCircles`) | Rest (`boss.restSec`) |
|---|---|---|---|---|
| 1 | above two thirds | charge, slams, ring | 1 | 2.5 |
| 2 | above one third | charge, slams, ring, crabs | 3 | 2 |
| 3 | the rest | charge, slams, ring, crabs, spiral | 5 | 1.5 |

- **BOSS-20** The next attack is drawn from the stage's list, never the same one twice running. That draw, the slam places, the gap's side and the spiral's direction come from their own random stream, **boss** (DET-3).
- **BOSS-21** At each new stage the words "Fort Barnacle is cracking!" take the name's place for `boss.stageSaySec` (3), and the next attack comes at least `boss.stageRestSec` (2) later.

#### Fair play (data checks, each a test)

- **BOSS-22** From a standstill, the slowest hull can leave the middle of a charge lane, or every circle of a slam set, before it lands, with 0.2 s to spare. `boss.slamGapPx` is at least two circles and two hulls wide, so a ship fits between any two circles and none can be hit by two.
- **BOSS-23** Three attacks in a row at the damage limit never sink a ship with full hull.
- **BOSS-24** The slowest hull can keep up with the spiral up to 100 px from the boss.
- **BOSS-25** The ring of shots makes you move and gives you time to: a ship that stays still is hit at any distance, and the slowest hull can reach the gap before the shots arrive.

## 2. Moving

Rules only; how the pad and prompts look is Heron's.

- **MOVE-1** Phones play sideways only. When the screen is taller than it is wide, the game pauses and shows the turn-your-phone prompt. Turning back does not resume by itself; the player taps Continue. The game looks at every frame, so it doesn't depend on the phone saying that it was turned.
- **MOVE-2** When the game loses focus (app switch, screen lock, hidden tab), it pauses.
- **MOVE-3** A touch that starts anywhere on screen, except on the pause button, places the thumb pad's centre at that point. Dragged further than `pad.fullPx` from the centre, the pad follows, so the thumb is never past its rim (0.4.0). The pad is drawn on top of everything, HUD and slots included.
- **MOVE-4** Pad output: for a drag distance d from the centre, strength is 0 when d ≤ `pad.deadZonePx` (8 CSS px), 1 when d ≥ `pad.fullPx` (48 CSS px), and (d − dead zone) ÷ (full − dead zone) in between. Direction is the drag direction. Output length is never above 1.
- **MOVE-5** Lifting the thumb sets the output to 0 and removes the pad. Only the first touch steers; other touches are ignored while it is down.
- **MOVE-6** A touch that starts on the pause button pauses the game and never starts a pad.
- **MOVE-7** Keyboard: the arrow keys and WASD steer. Diagonals are scaled to length 1. P and Esc pause and unpause. A gamepad: the GPAD rules.
- **MOVE-8** All input becomes one steering vector per tick (length 0 to 1) plus commands (pick a card, reroll, pause and so on). The simulation sees nothing else.
- **MOVE-9** The ship's target velocity is the steering vector × `ship.speedPxPerSec` (80). Its actual velocity moves toward the target by at most `ship.accelPxPerSec2` (400) per second. Its heading turns toward its direction of travel at up to `ship.turnDegPerSec` (360) and stays put when the ship is stopped.
- **MOVE-11** Turning keeps speed (0.4.0): while the ship is moving and being steered, the direction of its velocity swings toward the steering direction at up to `ship.steerDegPerSec` (540) and only its speed follows MOVE-9, so it never stops to turn, not even for a U-turn. Not while it is pressed against a rock or island (TERR-4): there MOVE-9 alone applies.
- **MOVE-12** On a phone the game claims a touch that starts a pad, so the browser doesn't take a swipe from the screen's edge for "go back".
- **MOVE-13** (1.4.42) The game moves on evenly, at sea and on foot. On a screen that shows 60 pictures a second each picture is one tick further than the last, at 30 (Low Power Mode) two, and at 120 every other one is, however roughly the phone tells the time. Time is neither lost nor won: on any screen the ticks stay within one or two of the clock on the wall.
- **MOVE-10** No ticks run while paused, in a picker, in a chest reveal or in port. The pause menu offers Continue and Quit run.

### Gamepad (1.4.0)

A gamepad with the browser's standard layout, by Bluetooth or cable. The whole game can be played with it; only pasting a progress code needs a finger. Other layouts are left alone.

- **GPAD-1** The left stick or the cross steers, at sea, on the island and in the cave. The stick rests below `gamepad.deadZone` (0.2) and gives full speed from `gamepad.full` (0.9), linear between. A thumb on the screen wins over the gamepad, and the gamepad over the keyboard.
- **GPAD-2** Start pauses and goes on, at sea and in the cave.
- **GPAD-3** On a screen, the stick or the cross moves from button to button, to the nearest one that way; held, it goes on after `gamepad.repeatFirstSec`, then every `gamepad.repeatSec`. Left and right move a slider. The lowest round button (A or ✕) presses, exactly as a tap does, so locks and confirm steps count. A stick still held when a screen opens does nothing until it is let go. The right stick scrolls. A tavern's Leave can cost the stake, so it is marked only when the player pushes to it, even if it is the only button (while the kegs swap).
- **GPAD-4** The right round button (B or ○) goes back, or closes what is open. Where a choice must be made (a level-up, the Cursed Treasure, the port, the results) it does nothing.
- **GPAD-5** The first press only wakes the gamepad. If the one in use goes away during a run or a trip, the game pauses; not when the player has gone back to touch.
- **GPAD-6** While it is in use, the button it is on is marked and the pause menus say what its buttons do; a touch or a key takes that away. On a screen, the next press then only brings the mark back.
- **GPAD-7** While it is in use at sea or in the cave, the game asks the phone to keep its screen on.
- **GPAD-8** In the cave: the left round button (X or □) or the right trigger fires, held too; A or ✕ uses what is near; B or ○ drops a bomb; the top one (Y or △) eats. On the island A or ✕ opens a place and B or ○ goes to the title.

## 3. Cannons and other weapons

- **GUN-1** Weapons fire on their own; there is no fire button. Every weapon except the Parrot has a cooldown: when it is ready and its target rule is met, it fires and the cooldown restarts. If no target is available it stays ready.
- **GUN-2** The ship holds at most `slots.weapons` (6) weapons. Each goes from level 1 to `weapons.maxLevel` (6), and each level's stats come from that weapon's level table in data.
- **GUN-3** Deck Cannons fire in any direction, whichever way the ship is pointing. Each volley fires `shots` cannonballs at the nearest foes within `rangePx`, one per foe, nearest first; if there are fewer foes than shots, the spare shots go at the nearest foe.
- **GUN-4** A cannonball flies straight at `shotSpeedPxPerSec` toward where its target was when fired (no homing). It disappears after travelling `rangePx` or after `pierce` hits.
- **GUN-5** A shot hits a foe when their circles overlap, and never hits the same foe twice. Damage per hit is the weapon's damage × the ship's damage multiplier (CREW-2).
- **GUN-6** Powder Kegs: each cooldown drops `count` kegs at the ship's stern. A keg arms after `armSec` (0.3) and explodes when an armed keg touches a foe or after `fuseSec` (2), damaging every foe within `blastPx`.
- **GUN-7** Parrot Familiar: `count` parrots circle the ship at `orbitPx` and `orbitDegPerSec`, spaced evenly. A parrot damages a foe it touches, at most once per `hitIntervalSec` (0.5) for each foe.
- **GUN-8** Mortar: each cooldown, if a foe is inside the reference view and within `rangePx`, it lobs `shells` shells at the farthest such foes (one per foe, farthest first). Each shell lands where it was aimed after `flightSec` (0.8), passing over foes in flight, and damages every foe within `blastPx`.
- **GUN-9** A foe whose hit points reach 0 sinks and drops its loot (FOE-5).
- **GUN-10** The data switch `gun.mode` ("allAround", the owner's decision) selects GUN-3. Setting it to "sides" swaps GUN-3 for the unused alternates GUN-S1 to GUN-S3 below, with no other code change.
- **GUN-18** Critical hits: each hit of the ship's (weapons, evolutions, spikes and the Ram Bow) has the ship's chance (`critPct`, 0 without Keen Eye, META-10) to do `gun.critDamagePct` (50) percent more, plus Heavy Shot's. The roll comes from a random stream of its own, **crit** (DET-3), drawn only when the chance is above 0. A gold star marks one. The sea's dangers (WILD rules) are never critical.

Weapons in v1 (level tables in `web/data/weapons.js`):

| Weapon | Level 1 | Levels 2 to 6 add |
|---|---|---|
| Deck Cannons (starter) | damage 10, cooldown 1.0 s, range 140, 1 shot, shot speed 220, pierce 1 | L2 +1 shot; L3 +3 damage; L4 −10% cooldown, +1 pierce; L5 +1 shot; L6 +1 shot, +3 damage |
| Powder Kegs | damage 25, cooldown 2.5 s, 1 keg, blast 24 | L2 +5 damage; L3 +1 keg; L4 +4 blast, −10% cooldown; L5 +1 keg; L6 +6 blast, +10 damage |
| Parrot Familiar | damage 6, 1 parrot, orbit 36 px at 180°/s, body 6 | L2 +2 damage; L3 +1 parrot; L4 +3 damage, +60°/s; L5 +1 parrot; L6 +4 damage, +8 orbit |
| Mortar | damage 30, cooldown 3.0 s, range 160, 1 shell, blast 28 | L2 +10 damage; L3 +1 shell; L4 +6 blast, −15% cooldown; L5 +1 shell; L6 +1 shell, +10 damage |

### Unused alternate: side cannons

The owner chose all-around cannons (2026-12-20). These rules are kept only as an unused alternate, switched off (`gun.mode` = "sides" turns them on). Their tests are marked "(sides)".

- **GUN-S1** Deck Cannons fire from both sides at once, at right angles to the heading. Each side fires `shots` balls spread across `gun.sideSpreadDeg` (20).
- **GUN-S2** A side fires only when a foe is within `rangePx` inside that side's arc of ± `gun.sideArcDeg` (45) around its firing line; otherwise that side stays ready.
- **GUN-S3** Thunder Battery's ring (EVO-5) becomes the big "now it fires all around" moment, as in the Lab pitch.

What else changes with side cannons: steering becomes aiming, so `ship.turnDegPerSec` matters much more and Sailmaker should also add turn rate. Kegs, Parrot and Mortar stay as they are. The name "Broadside" fits again.

### Crew (passives)

- **CREW-1** The ship holds at most `slots.crew` (6) crew. Each goes from level 1 to `crew.maxLevel` (5), and each level adds its effect once.
- **CREW-2** Each stat = (base + flat bonuses) × (1 + the sum of all percentage bonuses from crew and Shipyard). Percentages add together; they do not multiply each other.
- **CREW-3** A cooldown = its base × the larger of `stats.minCooldownMult` (0.4) and (1 − the sum of all cooldown cuts).
- **CREW-4** Stats are recomputed whenever a weapon, crew member, level or Shipyard rank changes, and at no other time in v1.
- **CREW-5** Salvager (owner's pick, 2026-12-21): each foe sunk repairs `crew.salvager.hullPerSink` (0.1) hull per Salvager level, on the tick it sinks, never above max hull. A sink counts only when the foe drops its loot (FOE-4, FOE-5, FOE-16), so any foe sunk by the ship's weapons (evolved ones included) or a Fire Ship blowing up on the ship. Sinks that drop nothing don't count: the storm wall (STORM-5), the leg-end clear (STORM-6, FOE-7), a tuna swimming away (FOE-14), and the boss (it drops nothing, and its sinking ends the run). With CREW-2: repair per sink is a flat stat with base 0, so no percentage (crew or Shipyard) scales it; it is 0.1 × the Salvager's level. A repair can't save a ship whose hull reached 0 on that tick (RUN-6).

Crew in v1 (`web/data/crew.js`, 8 crew for 6 slots), effect per level:

| Crew | Effect per level |
|---|---|
| Master Gunner | +10% damage |
| Powder Monkey | −8% cooldown |
| Lookout | +20% pickup radius |
| Carpenter | repairs 0.2 hull per second |
| Salvager | repairs 0.1 hull per foe sunk (CREW-5): 0.1, 0.2, 0.3, 0.4, 0.5 at levels 1 to 5 (even steps: Skua's starting choice) |
| Ship's Cook | +20 max hull (and repairs 20 when taken) |
| Sailmaker | +8% ship speed |
| Lucky Doubloon | +1 level-up reroll (LVL-7), given when that level is taken |

### Evolutions

- **EVO-1** A recipe is a weapon plus its paired crew member. It is ready when the weapon is at level `evo.weaponLevel` (6) or higher and the crew member is aboard at any level. Whatever level it evolves at, the evolved weapon has its base weapon's top-level stats plus its change. v1 recipes: Deck Cannons + Master Gunner = **Thunder Battery**; Powder Kegs + Powder Monkey = **Blackpowder Wake**.
- **EVO-2** An evolution happens only when the ship opens a chest on leg `evo.minLeg` (2) or later while holding a full recipe. The chest then gives the evolution instead of its normal reward.
- **EVO-3** The evolved weapon replaces its base weapon in the same slot. It has no levels and is never offered on cards or in the shop.
- **EVO-4** If several recipes are ready, one chest evolves only the first one in data order.
- **EVO-5** Thunder Battery: Deck Cannons' top-level stats plus `evo.thunderBattery.extraShots` (1) more shot per volley, and every `evo.thunderBattery.ringEvery` (4th) volley also fires `evo.thunderBattery.ringShots` (10) balls evenly spaced around the ship.
- **EVO-6** Blackpowder Wake: Powder Kegs' top-level stats with cooldown × `evo.blackpowderWake.cooldownMult` (0.5); an exploding keg sets off every other keg within `evo.blackpowderWake.chainPx` (40).
- **EVO-7** Once the ship holds both halves of a recipe (at any levels), the run marks that recipe as known, so the build view can show it as a ghost slot.

### Chests

- **CHEST-1** Elites drop a chest. It is collected like a gem (XP-2), and collecting it opens it.
- **CHEST-2** A chest's normal reward is one upgrade drawn from the level-up pool (LVL-3, LVL-4, loot stream), applied at once. If the pool is empty it gives `chest.fallbackGold` (25) gold.
- **CHEST-3** The reward is decided the moment the chest opens, before any reveal. The reveal can always be skipped with one tap.
- **CHEST-4** Play stays paused until the reveal ends or is skipped.
- **CHEST-6** An ordinary chest holds 1, 3 or 5 upgrades, by `chest.prizeWeights` (94, 5, 1 in 100). Each after the first is drawn from the pool as the last one left it (LVL-10) and applied at once, all from the rarity stream (DET-3). It stops early if the pool runs dry. An evolution always comes alone.
- **CHEST-7** Three prizes are called a Big haul and five a Huge haul. They come up one after another and show side by side, for `chest.manyRevealSec` (9) seconds at most; one tap still ends the reveal (CHEST-3).
- **CHEST-5** A chest on the sea drifts straight toward the ship at `chest.driftPxPerSec` (160, faster than any ship can sail with every speed upgrade, ship level and fitting) until CHEST-1 picks it up. At 0 it stays where it is. It drifts in every phase, on play ticks only.

## 4. Foes and waves

- **FOE-1** Foe types come from data. v1: Rowboat Raider, Shark, Fire Ship, Sea Horse, Crab, Tuna, Squid, Mermaid, Pirate Sloop and Whale; since 0.4.0 also the Ghost Ship, Thieving Gull, Moon Jelly and Little Jelly, and since 0.4.1 the War Drummer, Bomb Barge, Snapper Turtle and Crab Nest; the Sea Serpent elite; the Fort Barnacle boss. Each type has hit points, speed, touch damage, body radius, cover radius (CAP-2), gem tier, coin chance, coin value, a way of moving (`move`) and the first leg it can appear in (`firstLeg`).
- **FOE-2** Foes steer straight at the ship (unless their own rule below says otherwise) and push apart from their neighbours. A push never moves the ship more than `crowd.maxPushPx` (1.0) in one tick. A data check keeps `crowd.maxPushPx` × `sim.tickHz` below `ship.speedPxPerSec` (60 against 80 px/s), so a crowd can never hold the ship still.
- **FOE-3** A foe touching the ship deals its touch damage at most once per `foe.touchCooldownSec` (0.5).
- **FOE-4** A Fire Ship that touches the ship explodes: it deals its touch damage once and sinks, dropping its loot.
- **FOE-5** A sunk foe drops one gem of its tier where it sank and, with its coin chance (loot stream), one coin worth its coin value. An elite also drops a chest.
- **FOE-6** A foe farther than `foe.recycleDistPx` (600) from the ship is moved to a random point on the spawn ring (sea stream), keeping its hit points. This includes elites, but never the boss.
- **FOE-7** Foes sunk by the storm wall (STORM-5) or cleared at a leg's end (STORM-6) drop nothing.

How the new foes move (each kept simple; their numbers are in the foe table and Starting values):

- **FOE-8** Sea Horse wobbles: it heads for the ship like FOE-2, but sways side to side across its path by up to `foes.seaHorse.wobblePx` (10) at `foes.seaHorse.wobbleHz` (1) swings per second.
- **FOE-9** Crab is slow and tough for its size. It heads straight for the ship (FOE-2) and has no other trick.
- **FOE-10** Squid jets: it always faces the ship and repeats a dash of `foes.squid.jetSec` (0.5) at `foes.squid.jetSpeedPxPerSec` (110), then a drift of `foes.squid.driftSec` (1.0) at `foes.squid.driftSpeedPxPerSec` (15).
- **FOE-11** Mermaid dives: her dive timer starts at spawn. Every `foes.mermaid.diveEverySec` (5) she dives for `foes.mermaid.diveSec` (1.5) (so her first dive starts 5 s after she spawns), and she keeps swimming at the ship. While under water: she can't be targeted, and nothing from the ship hurts her: cannonballs and Parrots pass over her (GUN-4, GUN-7), Powder Keg and Mortar blasts skip her (GUN-6, GUN-8), and an armed keg does not go off when she touches it. She deals no touch damage. The storm wall still sinks her (STORM-5). She still counts toward the caps and coverage.
- **FOE-12** Pirate Sloop keeps its distance: it steers toward the ship when farther than `foes.sloop.holdRangePx` (110) and away from it when nearer. Its gun timer starts at spawn, so the first shot can come `foes.sloop.shotSec` (2.5) after it spawns. When the timer is up and the ship is within `foes.sloop.shotRangePx` (200), it fires one cannonball straight at the ship at `foes.sloop.shotSpeedPxPerSec` (100), and the timer restarts. If the ship is out of range, the gun stays ready (like GUN-1) and fires on the first tick the ship is in range. The ball has radius `foes.sloop.shotRadiusPx` (2) and deals `foes.sloop.shotDamage` (10) if it overlaps the ship, then disappears; it also disappears after `foes.sloop.shotRangePx`. Sloop balls never hit foes and don't count toward coverage.
- **FOE-13** Whale charges: it heads slowly for the ship. Its charge timer starts at spawn. When `foes.whale.chargeEverySec` (6) is up and the ship is within `foes.whale.chargeRangePx` (150), it rushes in a straight line toward where the ship was, at its speed × `foes.whale.chargeSpeedMult` (3), for `foes.whale.chargeSec` (1), without turning; the timer restarts when the charge starts. If the ship is out of range, the charge stays ready (like GUN-1) and starts on the first tick the ship is in range. Its push on the ship is still limited by FOE-2.
- **FOE-17** Timers in FOE-11 to FOE-13 carry over when a foe is recycled (FOE-6).
- **FOE-14** Tuna is harmless: it deals no touch damage and never pushes the ship. It swims in a straight line toward where the ship was when it spawned, at its speed, and never turns, except along the edge of a rock or island (TERR-5). Tuna and other foes push each other apart like any foes (FOE-2); a pushed tuna keeps its heading and does not steer back to its old line. A tuna farther than `foe.recycleDistPx` from the ship swims away: it is removed with no drops instead of being recycled (FOE-6).
- **FOE-15** Tuna don't come from the wave mix. One spawns on the spawn ring (sea stream) each time the leg timer reaches a whole multiple of `foes.tuna.everySec` (50): at 50, 100, 150, 200 and 250 s, during surges and lulls alike. No tuna come once a Storm Front has begun. None come in the boss fight (BOSS-10). Like elites, tuna ignore the caps but count toward them (CAP-5). Cannons target tuna like any other foe.
- **FOE-16** A sunk tuna drops its gem and a health pack where it sank.
- **FOE-18** Ghost Ship fades: it heads for the ship (FOE-2) and is solid for `foes.ghostShip.solidSec` (4), then faded for `foes.ghostShip.fadeSec` (2.5), and so on, starting solid. While faded it is out of reach both ways, like a diving Mermaid (FOE-11), and it sails straight through seaweed, rocks and islands (in place of TERR-3 to TERR-5). It never turns solid inside a rock or island: it stays faded until it is clear. It slips a harpoon when it fades.
- **FOE-19** Thieving Gull steals gems: it is harmless like a tuna (no touch damage, no push) and flies over seaweed, rocks and islands. It goes for the nearest gem within `foes.gull.seekPx` (220) of itself that isn't already flying to the ship, and takes each one it reaches. With no gem in reach it follows the ship at `foes.gull.shyPx` (50). Once it carries `foes.gull.carryMax` (6) gems, or `foes.gull.huntSec` (12) after it came, it makes straight off, and past `foes.gull.escapePx` (280) from the ship it is gone with what it took. Sunk at any time, it drops everything it stole as one gem, on top of its own gem and coin. One comes on the spawn ring at each whole multiple of `foes.gull.everySec` (40) on the leg timer, by the same rules as tuna (FOE-15); when both are due on one tick, the tuna comes first, then the gull, then any nest, then any crate (HEAL-2).
- **FOE-20** Moon Jelly splits: where one sinks, `foes.moonJelly.splitCount` (3) Little Jellies appear, `foes.moonJelly.splitPx` (8) from that point, evenly round it. They ignore the caps but count toward them, like elites (CAP-5). One sunk by the storm wall or cleared at a leg's end doesn't split (FOE-7). Little Jellies come no other way.
- **FOE-21** War Drummer hurries others: it holds `foes.drummer.holdRangePx` (95) from the ship like a Pirate Sloop (FOE-12) but never shoots. Every foe within `foes.drummer.auraPx` (90) of a drummer afloat, measured before the foes move that tick, makes its own way `foes.drummer.hasteMult` (1.2) times as fast. Two drummers are no faster than one. It multiplies with a slow (GUN-14) and with seaweed (TERR-3), and doesn't change timers, crowd pushes or a harpoon's drag. Drummers themselves, the boss, tuna and gulls aren't hurried.
- **FOE-22** Bomb Barge lobs bombs: it holds `foes.barge.holdRangePx` (140) from the ship. Every `foes.barge.bombSec` (4), once the ship is within `foes.barge.bombRangePx` (190), it lobs one at where the ship is at that moment. It lands `foes.barge.bombFlightSec` (1.6) later, over rocks and islands, and does `foes.barge.bombDamage` (16) if the ship's hull reaches within `foes.barge.bombBlastPx` (22) of that point. It is a hit (CREW-7) and hurts no foe. A red ring shows the exact reach on the water from the moment it is lobbed. A bomb already in the air still lands if its barge sinks. At most `limits.bombs` (40) are in the air at once.
- **FOE-23** Snapper Turtle shuts its shell: it chases (FOE-2) for `foes.turtle.openSec` (3), then sits still with its shell shut for `foes.turtle.shutSec` (2), and so on. While shut, everything the ship does to it does × `foes.turtle.shutDamageMult` (0.5) damage. Touching it hurts either way.
- **FOE-24** Crab Nest: at each whole multiple of `foes.crabNest.everySec` (60) on the leg timer from leg 2 on, a nest appears in the middle of the island nearest the ship that is `foes.crabNest.nearPx` (250, out of sight) to `foes.crabNest.farPx` (450) away and has no nest yet; with no such island, none comes. It ignores the caps like tuna (CAP-5, FOE-15) and draws nothing from the sea stream. It never moves, isn't dragged by a hook, and touches nobody. While the ship is within `foes.crabNest.broodRangePx` (260), a Crab comes out every `foes.crabNest.broodSec` (4) on the shore nearest the ship, under the caps (a capped one is skipped). Further than `foe.recycleDistPx` from the ship it is gone, with no drops. Sunk, its loot lies on the shore nearest the ship (TERR-8). The ship's own shots reach it, as they fly over islands (TERR-4).
- **FOE-25** The other elites are giants of foes the player knows, with their tricks and their own numbers. The Great White charges as a Whale does (FOE-13). Old Snapper shuts its shell as a Snapper Turtle does (FOE-23). The Queen Jelly splits into `foes.queenJelly.splitCount` (8) Little Jellies (FOE-20). Each drops an elite's chest (FOE-5).
- **FOE-26** A foe that takes a hit and lives shows a small health bar over it from then on. Foes with a bar at the top of the screen (Fort Barnacle, whirlpool bosses, the Bounty Captain) and those under water have none. Drawing only.
  - **In a crowd** no bar lies on another for longer than a short fade (1.4.39, `hud.foeBars`). Where there is no room for two, the larger foe's shows, and of two alike the one's that came first; the other makes way. This order never changes while they are afloat, so a crowd doesn't make them take turns. A bar that made way comes back once there has been clear room for it for `waitSec` (0.5). A foe with room round it shows its bar from the first hit, as ever. Which one makes way is our reading and may change.
- **HP-1** The ship's health shows as a bar and in numbers, health now and at most: "180/200 HP". The same in the caves.
- **HEAL-1** A health pack is collected like a gem (XP-2) and repairs `healthPack.hull` (20) hull, never above max hull. A pack picked up at full hull is used up and gives nothing. It never despawns, and the storm pulls it in like gems and coins (STORM-2).

Flotsam crates (owner's pick, 2026-12-21: a crate of ship's stores bobs up near the ship now and then; sail over it for a health pack):

- **HEAL-2** One flotsam crate appears each time the leg timer reaches a whole multiple of `flotsam.everySec` (25): at 25, 50, 75 s and so on (not at 0), during surges and lulls alike. No crates appear once a Storm Front has begun (STORM-1). None appear in the boss fight (BOSS-10). No ticks run in port (PORT-1), so none appear there. If a crate falls due on the tick the Storm Front begins or the boss comes, that comes first and no crate appears. If a tuna (FOE-15) and a crate fall due on the same tick, the tuna draws from the sea stream first.
- **HEAL-3** A crate appears at a point drawn from the sea stream: first a direction (any angle, evenly), then a distance from the ship between `flotsam.minDistPx` (48) and `flotsam.maxDistPx` (80), evenly. So it is never on the ship, and it is always inside the reference view (a data check keeps `flotsam.maxDistPx` below half of `view.refH`, 97.5). The one exception is a point inside a rock or island: the crate then goes to the nearest edge (TERR-6), which now and then is nearer the ship or just out of view. A crate stays where it appears: it doesn't drift, and nothing pushes it. On a very low screen (an iPhone in Safari with all its bars, under about 330 px high) one straight above or below the ship can be just out of the picture (DET-6).
- **HEAL-4** At most `flotsam.maxOnSea` (2) crates are on the sea. When a crate is due and the sea already holds that many, the oldest one is removed first (it leaves nothing) and the new one appears. Crates don't despawn any other way; a crate far behind the ship stays until it is replaced.
- **HEAL-5** A crate opens when the ship's body (`ship.radiusPx`) overlaps it (`flotsam.radiusPx` 6): you sail over it. The pickup radius and the Lookout don't reach it. It leaves one health pack (HEAL-1) where it floated, which then flies in and repairs like any pack. At full hull sailing over a crate does nothing, and the crate stays for later. Crates can't be shot open: no weapon targets them, and cannonballs, Parrots, blasts and foe shots pass over them. Foes pass over them and never open them.
- **HEAL-6** When a Storm Front begins, every crate on the sea opens into its health pack first, at any hull, so STORM-2 pulls the packs in. A crate still on the sea when the run ends is gone.
- **HEAL-7** Crates and their packs aren't foes: they never count toward the caps or coverage (CAP-1, CAP-2), and the caps never stop a crate (CAP-3, CAP-4). Packs have no cap of their own (XP-3 is for gems and coins).

Foes in v1 (`web/data/enemies.js`). Gem XP is in XP-1 (small 1, medium 5, large 25). Speed is in px/s. "First leg" is the first leg the foe can appear in (WAVE-9).

| Foe | HP | Speed | Touch | Body r | Cover r | Gem | Coin | First leg |
|---|---|---|---|---|---|---|---|---|
| Rowboat Raider | 10 | 40 | 5 | 6 | 8 | small | 15%, 1 gold | 1 |
| Shark | 6 | 70 | 4 | 5 | 8 | small | 10%, 1 gold | 1 |
| Fire Ship | 30 | 28 | 15 | 8 | 10 | medium | 40%, 2 gold | 1 |
| Sea Horse | 5 | 55 | 3 | 4 | 6 | small | 10%, 1 gold | 1 |
| Crab | 24 | 25 | 6 | 6 | 8 | small | 20%, 1 gold | 1 |
| Tuna (harmless) | 20 | 60 | 0 | 7 | 9 | small, plus a health pack | none | 1 |
| Squid | 30 | none (uses its dash 110 and drift 15, FOE-10) | 12 | 7 | 10 | medium | 30%, 2 gold | 2 |
| Mermaid | 35 | 45 | 12 | 6 | 9 | medium | 30%, 2 gold | 2 |
| Pirate Sloop | 50 | 35 | 10 | 9 | 12 | medium | 50%, 2 gold | 2 |
| Whale | 250 | 18 (×3 when charging) | 20 | 18 | 22 | large | 60%, 5 gold | 3 |
| Ghost Ship | 40 | 38 | 12 | 9 | 14 | medium | 40%, 2 gold | 2 |
| Thieving Gull (harmless) | 15 | 75 | 0 | 6 | 9 | small, plus what it stole | 100%, 3 gold | 1 |
| Moon Jelly | 18 | 22 | 6 | 7 | 9 | small, then it splits | 20%, 1 gold | 1 |
| Little Jelly | 5 | 36 | 3 | 4 | 5 | small | none | 1 |
| War Drummer | 45 | 34 | 6 | 8 | 10 | medium | 50%, 3 gold | 2 |
| Bomb Barge | 60 | 24 | 10 | 10 | 13 | medium | 50%, 3 gold | 3 |
| Snapper Turtle | 36 | 30 | 10 | 9 | 11 | medium | 30%, 2 gold | 2 |
| Crab Nest (stays put) | 90 | 0 | 0 | 12 | 14 | large | 100%, 8 gold | 2 |
| Great White (elite) | 420 | 46 | 20 | 12 | 14 | large | 100%, 10 gold, plus a chest | 1 |
| Old Snapper (elite) | 420 | 42 | 18 | 17 | 20 | large | 100%, 10 gold, plus a chest | 2 |
| Queen Jelly (elite) | 440 | 42 | 18 | 14 | 17 | large, then it splits | 100%, 10 gold, plus a chest | 2 |
| Sea Serpent (elite) | 300 | 45 | 12 | 14 | 16 | large | 100%, 10 gold, plus a chest | 1 |
| Fort Barnacle (boss) | 24000 | 20 | 25 | 30 | 32 | none | none | last (BOSS-1) |

Changed in balance pass 2 (2026-12-22): the Sea Serpent's hit points (was 400) and gold (was 20), and the Fire Ship's and Pirate Sloop's gold (was 3 each).

Hit points are before `leg.hpMult` (RUN-4). The cover radius is half the drawn sprite's size; Heron updates it when the real sprites land.

### Waves

- **WAVE-1** Foes spawn on the spawn ring: a random point (sea stream) on the edge of the reference view grown by `spawn.ringMarginPx` (34) on every side, so they arrive from just off screen: no screen shows more sea than that, to within half a game pixel (a test checks; DET-6).
- **WAVE-2** Each leg's wave table gives, for each minute of the leg, a spawn rate in foes per second and a mix of foe weights. Each spawn picks its type by weight (sea stream).
- **WAVE-3** Spawn budget: each tick, the budget grows by the current rate ÷ `sim.tickHz` (60). While the budget is 1 or more, one spawn is due and the budget drops by 1. The current rate is the table rate × `leg.rateMult` × the lull multiplier when in a lull.
- **WAVE-4** Surges and lulls: each leg repeats a surge of `wave.surgeSec` (45) followed by a lull of `wave.lullSec` (15), starting with a surge at 0:00.
- **WAVE-5** In a lull the spawn rate is × `wave.lullRateMult` (0.15), and an elite due in a lull waits for the next surge to begin.
- **WAVE-6** Elites spawn at the leg times in `waves.leg1.elitesAtSec` (130 and 190), one at each time, on the spawn ring.
- **WAVE-7** The data switch `wave.lullsEnabled` (true) turns surges and lulls on or off together, so Petrel can compare.
- **WAVE-8** Replaced by WAVE-10 on 2026-12-22 (0.2.4). It let legs 2 and 3 reuse leg 1's table with newcomer weights added (`waves.newcomers`, now gone). The ID stays here and is never reused.
- **WAVE-14** Each leg has a list of elites (`waves.leg1.elites` to `leg3`): the Sea Serpent and the Great White, and from leg 2 also Old Snapper and the Queen Jelly. Each time one is due, it is one of the leg's that hasn't come yet this run, each as likely; once all have, any of them. The draw comes from its own random stream, **elite** (DET-3).
- **WAVE-9** A foe type never spawns before its `firstLeg` (a data check covers every leg's own table, elite and swarm, and FOE-15).

WAVE-10 to WAVE-13 (each leg's own table, its elites and its swarm) are in section 10, "Legs 2 and 3", with those legs' tables.

Leg 1 wave table (`web/data/waves.js`):

| Minute | Spawn rate (foes/s, in a surge) | Mix |
|---|---|---|
| 0 | 1.5 | Raider 100% |
| 1 | 2.4 | Raider 70%, Shark 20%, Sea Horse 10% |
| 2 | 3.3 | Raider 45%, Shark 25%, Sea Horse 15%, Fire Ship 10%, Moon Jelly 5% |
| 3 (3:00 to 3:30) | 4.1 | Raider 34%, Shark 20%, Sea Horse 10%, Crab 10%, Fire Ship 20%, Moon Jelly 6% |

Changed in balance pass 2 (2026-12-22): the rates of minutes 1 to 3 (were 2.2, 3.0 and 3.8).

### Screen limits

The owner saw the Lab demo's screen fill with enemies (it ramps to 900 alive). These limits keep the sea busy but readable. The owner agreed to them on 2026-12-20, with more foes allowed as the run goes on; coverage stays capped so the screen never fills.

- **CAP-1** At most `caps.maxAlive` foes for the current leg (200, 220, 240; owner-approved 2026-12-21 following Petrel's playtest) are alive at once, on screen or off.
- **CAP-2** Screen coverage is measured on the reference view: split it into square cells of `coverage.cellPx` (5) world px (84 × 39 = 3,276 cells on the 420 × 195 view). A cell is covered when its centre is within at least one foe's cover radius (distance ≤ radius, so a centre exactly on the edge counts; boss included). Coverage = covered cells ÷ all cells, so overlapping foes count once. It is measured every tick, before spawning.
- **CAP-3** While coverage is at or above `caps.maxCoverage` (0.25, a quarter of the screen), no normal spawn happens. This does not grow by leg.
- **CAP-4** A spawn that is due while a cap is hit is skipped, not saved for later: the budget is spent and nothing appears. This keeps a lull calm after a capped surge.
- **CAP-5** Elites, tuna (FOE-15), gulls (FOE-19), Little Jellies (FOE-20), Crab Nests (FOE-24), spiky rocks (WILD-4) and the boss ignore the caps and always spawn, but they count toward them.
- **CAP-6** The data switch `caps.enabled` (true) turns CAP-1 to CAP-5 on or off together.
- **CAP-7 (playtest check)** In `npm run simulate`, coverage should fall below `caps.lullTargetCoverage` (0.10) by the end of every lull. Petrel reports each lull that misses as a balance flag, with its seed and time; it does not fail the build.

## 5. XP and level-ups

- **XP-1** Gems come in three tiers worth `gems.value` XP: small 1, medium 5, large 25.
- **XP-2** Gems, coins and chests within the ship's pickup radius `ship.pickupRadiusPx` (28) fly to it at `pickup.flySpeedPxPerSec` (240) and are collected on touch. Nothing on the sea despawns, except a flotsam crate replaced by a new one (HEAL-4).
- **XP-3** At most `gems.max` (400) gems are on the sea. A new gem past the cap adds its value to the nearest gem instead, so no XP is lost. Coins work the same way with `coins.max` (200).
- **XP-4** XP needed to go from level L to L+1 = `xp.first` + `xp.growth` × (L − 1) + floor(`xp.curve` × (L − 1)²), with 3, 1 and 0.3. (Level 1 needs 3, level 10 needs 36, level 15 needs 75; level 6 takes 32 XP in all.)
- **XP-5** On reaching it, the level goes up by 1 and spare XP carries over. Several level-ups queue and open one after another.
- **XP-6** There is no level cap in v1 (fill-in cards, LVL-5, cover a maxed-out ship).

### The level-up picker

- **LVL-1** A level-up pauses play and opens the picker. Card taps and keys are ignored for the first `levelUp.inputLockSec` (0.4) so a steering thumb doesn't pick by accident.
- **LVL-2** The picker always shows `levelUp.cards` (3) cards, no more and no fewer (LVL-5 fills gaps). Lucky Doubloon gives extra rerolls instead of extra cards (LVL-7).
- **LVL-3** The pool holds: a new weapon (if a weapon slot is free), the next level of each owned weapon below max, a new crew member (if a crew slot is free) and the next level of each owned crew member below max. Each unowned weapon and each unowned crew member is its own item in the pool. Banished items and evolved weapons are left out.
- **LVL-4** Cards are drawn from the pool with no repeats (loot stream). Each item's weight is its data `weight` (1), × `levelUp.ownedWeightMult` (3) for something the ship already has.
- **LVL-5** If the pool has fewer items than cards, fill-in cards fill the gaps, in order: Patch Hull (+`levelUp.patchHull` (20) hull), then Gold Pouch (+`levelUp.goldPouch` (15) gold), repeating as needed. A picker never shows zero cards.
- **LVL-6** Picking a card applies it and closes the picker, or opens the next queued one. On a keyboard, keys 1 to 3 pick cards (one key per card).
- **LVL-7** Reroll redraws every card. The ship has `levelUp.rerolls` (3) per run, plus Shipyard ranks; at 0 the button is off. Each level of Lucky Doubloon taken adds `crew.luckyDoubloon.rerollsPerLevel` (1) to the rerolls left, once, when that level is taken (up to 5 more at its max level). Rerolls left are shown on the button.
- **LVL-8** Skip closes the picker with no upgrade and gives `levelUp.skipGold` (5) gold. Skips are unlimited.
- **LVL-9** Banish removes one shown card's item from the pool for the rest of the run and redraws only that card. The ship has `levelUp.banishes` (1) per run. Fill-in cards can't be banished.
- **LVL-10** Upgrades bought in the shop (SHOP-3) and won from chests (CHEST-2) follow the same pool and slot rules as cards.

### Tiers and cursed items (1.1.0)

From the Lab's first plan; the owner said to build them on 2026-12-25. The numbers are Skua's.

- **RAR-1** Every upgrade on a card, at the Shipwright, in a chest or from the Wheel has a tier: Rope, Brass, Silver or Gold. A tier makes that one upgrade better, for this run. Fill-in cards have none.
- **RAR-2** Brass can come from `rarity.fromSec` into the run (120), Silver from 300 and Gold from 420, counted in seconds of the legs. Of the tiers open by then, each is as likely as its weight (`rarity.weights`: 60, 25, 11, 4). Tiers come from their own random stream, **rarity** (DET-3); the Wheel's come from the tavern's.
- **RAR-3** An upgrade from a chest is Brass or better at any time (`rarity.chestWeights`: 0, 60, 30, 10).
- **RAR-4** On a weapon, a tier adds `rarity.damagePct` (0, 2, 4, 8) percent to all that weapon's damage. What several upgrades add is summed, and an evolution keeps it.
- **RAR-5** On a crew member, a tier gives `rarity.crewShare` (0, 0.1, 0.25, 0.5) of a level more of what they do. It doesn't count as a level.
- **RAR-6** At the Shipwright the price is multiplied by `rarity.priceMult` (1, 1.2, 1.5, 2), rounded down. A locked offer keeps its tier.
- **RAR-7** Lucky Doubloon is always Rope: a reroll can't be shared out.
- **RAR-8** A tier shows as a word with a shape (circle, square, diamond, star), never only as a colour.
- **CURSE-1** From `curses.fromSec` (120) into the run, a level-up has a `curses.chancePct` (10)% chance that its last card is a cursed item, drawn evenly from those that can be taken. Taking it is always a choice.
- **CURSE-2** A cursed item helps and hurts at once, and its card says both. It counts once, for the rest of the run, and takes no weapon or crew slot. There are six: Widow's Powder, Bloody Sails, the Miser's Purse, the Cracked Hourglass, the Siren's Lantern and the Last Plank.
- **CURSE-3** A ship holds at most `curses.max` (2), never the same one twice.
- **CURSE-4** The last three bend a rule. A ship holds at most one of those.
- **CURSE-5** Cursed items never bring the most hull below `curses.minHull` (20).
- **CURSE-6** Cracked Hourglass: weapons fire faster (CREW-3's limit holds), but nothing mends the hull by itself: not the Carpenter, the Salvager or the Shipyard. Health packs, ports and repairs still work.
- **CURSE-7** Siren's Lantern: gems and coins fly to the ship from anywhere, but health packs mend nothing.
- **CURSE-8** The Last Plank: the first time the hull runs out at sea, the ship is back at once with 30% of its most hull (`lastPlank`), and nothing can hurt it for `whirl.safeSec` (2), not even the storm in the last fight (BOSS-6). It isn't used up in a whirlpool, where a loss ends no run (WHIRL-15).
- **CURSE-9** The pause screen lists the cursed items aboard.

## 6. Gold and doubloons

- **GOLD-1** Gold is in-run money. It starts at 0 each run (or at what the Sea Chest gives, META-8), coins add their value, and it is gone when the run ends.
- **GOLD-2** "Gold earned at sea" is all gold the run gains outside the tavern: coins, skip gold, Gold Pouch cards from level-ups and chest gold. Gold that comes from the tavern (winnings, Wheel gold, a Gold Pouch picked from a Wheel upgrade) is tavern gold and never counts (TAV-9). Tavern losses don't lower it, and neither does spending.
- **GOLD-3** Gold never goes below 0, and nothing can be bought for more gold than the ship has.
- **GOLD-4** Gold can never be bought with real money or anything outside the game. The game has no purchases, no ads and no payment code (a test scans `web/` for payment APIs and store links).
- **META-1** When a run ends, doubloons earned = floor(gold earned at sea ÷ `meta.goldPerDoubloon` (10)), × `meta.winMult` (1.5) for a win, rounded down. A won bounty (BNTY-5) is added after that. They are banked for a win, a loss or a quit alike. (Owner agreed, 2026-12-20.)

### The port

- **PORT-1** After a Storm Front leg ends (STORM-6), the run goes to port. No ticks run in port.
- **PORT-2** On arrival the ship repairs `port.freeRepairShare` (0.2) of its max hull for free, up to the max.
- **PORT-3** The port offers the Shipwright, the Tavern, the Bottle while there is one (KEEP-1) and Cast Off. Cast Off is always available, from anywhere in the port, and starts the next leg with its timer at 0, the ship centred on a clear sea and the same hull, gold, weapons and crew.
- **PORT-4** The port has no timer, and nothing there is lost by waiting or by leaving.
- **PORT-5** You walk about in port, as on the island (ISLE-2, ISLE-3, ISLE-7): the captain you picked comes off the ship, the cat follows, and near a place its button shows. "Go inside" walks in and then opens it; coming back, you stand before its door. Nothing there can hurt, and walking changes nothing in the run.
- **PORT-6** Each stop is at one of three ports, drawn at random: the Sunny harbor, the Lantern evening or the Pirate cove (`ports.deck`). Each has its own townsfolk and things standing about, and a new picture of it may not lose one by accident. None comes twice in a run, on Three Legs or at the Open Sea's Floating Market. The order comes from the run's seed alone, without touching its other luck, so a run taken up again (MID-3) is at the same port.
- **PORT-7** Your own ship lies at the dock, large, in its own paint, pattern, flag and figurehead. "Cast Off" is at its gangway. (1.4.41) In every port every ship lies wholly in the water, clear of rock and quay, with water to see behind its stern; in the Pirate cove that is the middle of the cave's mouth. The water laps at its hull: foam, a reflection darker than the sea in every port's light, and nothing of it on the quay, nor of the ordinary ship's shadow when the large ship's picture is missing.
- **PORT-8** For anyone in a hurry, "Quick list" in the corner opens the port's buttons as they were before, with the same names. It and Cast Off are on the screen wherever you stand.
- **PORT-9** Until a port's pictures are in, or if they don't come, the quick list is what shows, so a port never waits for a picture. They are asked for again after `ports.retrySec`, then twice as long each time.
- **PORT-10** The hull, the gold and what the dockhands repaired are on the screen, and so is what leaving the tavern paid.
- **PORT-11** Every place in every port can be reached on foot from where you start, and nobody walks into the water, a wall or a stall. You start by the ship but out of reach of every place, so the first touch can't cast off. Where the player walked isn't kept: a run taken up again in port (MID-3) begins there again.
- **PORT-12** (1.4.38) The words in a port never cover the pirate or the cat: they walk in front of them, as on the island (ISLE-10). That goes for the places' signs, also one that waits at the edge of the screen, and for the dockhands' words in the corner (PORT-10). Where a crate or a stall hides them, the words over it stay whole.

### The Shipwright (shop)

- **SHOP-1** The Shipwright shows `shop.offers` (4) offers drawn from the level-up pool (LVL-3, LVL-4, loot stream), with no repeats and no fill-in cards.
- **SHOP-2** Prices by kind (`shop.price`): new weapon 40, weapon level 25, new crew 30, crew level 20, × `shop.portPriceMult` for the port (1 at the first, 1.25 at the second), rounded down.
- **SHOP-3** Buying applies the upgrade at once, like picking that card, and leaves its spot empty until the next reroll or port.
- **SHOP-4** Lock is a free on/off toggle per offer. Locked offers survive rerolls and carry over to the next port if they are still in the pool, at that port's price.
- **SHOP-5** Reroll redraws every unlocked offer. It costs `shop.rerollBase` (5) gold and can be used `shop.rerollsPerPort` (1) time at each port; then the button is off and says so, and bought spots stay empty until the next port. While all four offers are locked it is refused, as it would draw nothing: the gold and the port's reroll are kept (the owner, 2026-12-23).
- **SHOP-7** At most `shop.buysPerPort` (4) upgrades can be bought at each port, rerolled offers included (the owner, 2026-12-22). After that every Buy and the reroll are off, and the screen says so. Repairs, the tavern and its Free Upgrade don't count.
- **SHOP-6** Repair gives +`shop.repairHull` (10) hull for `shop.repairPrice` (5) gold, as many times as the player likes, never above max hull.

### The Cursed Treasure (1.2.1)

- **TREA-1** On every leg from `treasure.fromLeg` (2) on, one glowing violet chest comes up, once, between `fromSec` (40) and `jitterSec` (60) later, `distPx` (170) from the ship and clear of rocks (TERR-6). When, where and what it costs are drawn as the leg begins, and its gift when it is touched, all from its own random stream, **treasure** (DET-3).
- **TREA-2** It stays for `staySec` (40), but never into a storm or the last fight. It doesn't drift, and nothing can hit it.
- **TREA-3** Touching it (within `touchPx`, 22) stops play and shows a gift and its price: a Gold upgrade (RAR-1; Lucky Doubloon stays Rope, RAR-7) and one of two curses. Take both or leave both; nothing is forced. Either way the chest is gone. With no upgrade left to give, it just sinks.
- **TREA-4** The curses, each as likely: it **bites**, for `hullShare` (35%) of the full hull, but never leaves less than `keepShare` (10%); or the ship is **hunted**: one of the leg's elites (WAVE-14) comes at once, carries no chest, and leaves after `huntSec` (90).
- **TREA-5** A banner says when it comes up, the arrow points to it (after the buoy, a whirlpool and the Bounty Captain), and it glows. In a whirlpool's arena neither shows: it waits with the rest of the sea (WHIRL-9). Another banner tells of the hunt.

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
- **TAV-12** There are five games, all open at every port (`tavern.games`): High Tide, the Wheel of the Four Winds, and since 1.2.0 Bones, Three Kegs and the Bounty Wager. The last two are games of skill, so TAV-8's limits don't cover them; Bones has its own check (DICE-7).
- **TAV-14** (1.4.33) Every tavern screen shows its game's picture (cards, wheel, dice, kegs or poster) before, during and after a game, never words alone, on every iPhone held sideways, from 568 × 320 to 956 × 440, and with Display Zoom. With Safari's bars it all fits on screens at least 693 × 270; on the smallest iPhone (568 wide) with bars, some screens scroll. The picture, the words and the gaps scale with the height and width inside the safe areas; words stay at 12 px or more and buttons at 44 px. Where it doesn't all fit, what is under the title scrolls by touch, and Leave stays where it is. (`tools/games-checks.js --fit` looks at 13 sizes.)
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

### Bones (1.2.0)

A simple Liar's Dice, against two regulars.

- **DICE-1** The player and the two regulars (`bones.regulars`) each put in the same stake and hide `bones.dice` (3) dice. The player opens the first round.
- **DICE-2** In turn, each says how many dice of one number are on the table, all dice counted, or calls. A bid must be higher than the last: more dice, or as many of a higher number. No number is wild.
- **DICE-3** "Bones!" shows every die. If there are at least as many as the last bid said, the caller loses a die; if not, the bidder does. The loser opens the next round (the next seat, if that was their last die). A player out of dice has lost. The last one with dice wins the pot, three stakes.
- **DICE-4** Next to the last bid and to the player's own is the chance that it is true, worked out from the dice the player can see. Every die not seen shows a number 1 time in 6.
- **DICE-5** Leaving costs the player a die and then pays their share of the pot: their dice out of all the dice left, in whole gold, rounded down. A die just lost in a call no longer counts either. Casting off does the same.
- **DICE-6** A regular goes by the same chances and never sees another's dice. It calls when the last bid is likelier false than `trust` (1) × the chance of its own best raise. `bluffPct` (5) of the time a raise is any lowest raise at all, not the likeliest.
- **DICE-7** A player who goes by the chances the same way gets 1.10 of the stake back on average, inside TAV-8's limits (a seeded run of 30,000 games). A careless one gets back less than the stake, and no simple rule for leaving (when the round looks bad, or when behind) pays more than staying.

### Three Kegs (1.2.0)

- **KEG-1** `kegs.playsPerPort` (1) game a port. It counts as a play (TAV-3).
- **KEG-2** The coin is shown under one of three kegs. Then two kegs at a time swap places, `kegs.swaps` times (7 at the first port, 10 at the second), each in `kegs.swapSec` (0.5 and 0.4) seconds. No keg can be tapped before they stand still, and there is no hurry after that.
- **KEG-3** The keg with the coin pays `kegs.pays` (2) × the stake; another one pays nothing. The coin really goes where the swaps take it. A blind guess is right 1 time in 3, and the screen says so. Leaving before picking loses the stake, and the button says so.

### The Bounty Wager (1.2.0)

- **WAGE-1** One bet a port (`wager.playsPerPort`), of `tavern.minStake` to `wager.maxStake` (30) gold, within TAV-4. It counts as a play.
- **WAGE-2** It is on the first elite of the next leg (WAVE-14). From when that elite comes until it sinks, the hull may never be under `wager.hullShare` (0.5) of the full hull. A whirlpool's arena doesn't count: the elite isn't there (WHIRL-9).
- **WAGE-3** When the ship sinks it, `wager.pays` (2) × the stake is paid at once, as tavern gold (TAV-9). If the hull falls under the limit, the storm takes the elite, or the leg or run ends first, the stake is lost.
- **WAGE-4** Banners at sea say when the elite comes, and whether the bet is won or lost.

## 8. Meta upgrades (between runs)

- **META-2** Doubloons and captain XP (CPT-1) are the only things a run leaves behind (a cave trip's are in CAVE-21 to CAVE-23), and they can only be earned by playing. A won run is also counted (HULL-14), and the minutes sailed in each ship (BDG-1), for looks only. The deeds that open captains are counted too (CAPN-3), one keepsake can be stowed (KEEP-1), and the Captain's Log is kept (LOG-1).
- **META-3** The Shipyard sells permanent ranks. The three of META-8 open at captain level 6 (CPT-4), those of META-10 at 4 to 12. Rank r of an upgrade costs its `costBase` + `costStep` × (r − 1), up to its `maxRanks`.
- **META-4** There are no refunds (the owner, 2026-12-23: Refund All "should be removed entirely"). Ranks, ships, ship levels and fittings are bought for good.
- **META-5** Shipyard ranks apply at the start of each run, through CREW-2.
- **META-8** Three ranks do something new. Black Spots add banishes to the run's one (LVL-9). Sea Biscuits make every health pack mend more (`packPct`), crates' packs too. The Sea Chest puts gold (`startGold`) aboard as the run begins; it wasn't earned at sea, so it makes no doubloons (GOLD-2).
- **META-10** Eight more ranks (the owner's list of permanent upgrades, 2026-12-22): Iron Plating (hits hurt less, `hitCutPct`, as CREW-7), Caulking (slow healing, `hullPerSec`), Dry Powder (guns load faster, `cooldownCutPct`, within CREW-3's limit), Sea Stories (`xpPct`), Deep Pockets (`goldPct`), Keen Eye (`critPct`) and Heavy Shot (`critDamagePct`, both GUN-18), and the Armoury. They open at captain levels 4 (Iron Plating, Caulking), 8 (Dry Powder, Sea Stories, Deep Pockets), 10 (Keen Eye, Heavy Shot) and 12 (Armoury).
- **META-11** The Armoury lets the player choose starting guns, on the Shipyard ("Starting guns"), for all ships. Rank 1: the first gun, which takes the place of the ship's first at the same level (the Junkyard Raft's surprise too). Rank 2: a second gun as well, aboard at level 1 if there is a free slot. A gun the ship has already changes nothing. The save's `guns` holds the choice, only while there is one; a replay needs it, and the results name it.
- **META-9** The Shipyard shows its upgrades as a row of cards to swipe along, each card and button whole.
- **META-6** The save holds doubloons, captain XP and ranks, with a version number. It is written at the end of each run and after each Shipyard change. An older save is migrated; one from before the captain levels starts again (CPT-8).

Shipyard v1 (`web/data/meta.js`):

| Upgrade | Per rank | Max ranks | Cost base | Cost step |
|---|---|---|---|---|
| Hull Planks | +10 max hull | 5 | 40 | 20 |
| Gun Crew | +5% damage | 5 | 50 | 25 |
| Sail Cloth | +5% ship speed | 3 | 40 | 20 |
| Long Glass | +10% pickup radius | 3 | 30 | 15 |
| Spare Charts | +1 level-up reroll per run | 3 | 60 | 30 |
| Black Spots | +1 banish per run | 2 | 50 | 50 |
| Sea Biscuits | health packs mend 20% more | 3 | 50 | 50 |
| Sea Chest | +15 gold as the run begins | 3 | 50 | 75 |
| Iron Plating | 2% less damage from hits | 5 | 60 | 40 |
| Caulking | +0.025 hull a second (1.5 a minute) | 4 | 60 | 40 |
| Dry Powder | guns load 2% faster | 4 | 70 | 40 |
| Sea Stories | +3% XP from gems | 3 | 60 | 50 |
| Deep Pockets | +5% gold from coins | 3 | 60 | 50 |
| Keen Eye | +2% of hits are critical | 5 | 60 | 40 |
| Heavy Shot | critical hits do 20% more | 4 | 60 | 40 |
| Armoury | choose the first gun, then a second one | 2 | 200 | 200 |

## 9. Determinism

- **DET-1** The simulation moves in fixed ticks of 1 ÷ `sim.tickHz` (60) seconds, and each tick reads exactly one input (MOVE-8).
- **DET-2** The same run seed and the same input log give an identical state fingerprint after every tick (a test checks at least 5 seeds through a whole bot run).
- **DET-3** Twelve seeded random streams come from the run seed: **sea** (spawn points, including tuna and flotsam crates (HEAL-3), foe mix, recycle points), **loot** (coin rolls, card and shop offers, chest rewards, the buoy direction), **tavern** (every tavern result, including the Wheel's free upgrade cards), **whirl** (WHIRL-19), **boss** (BOSS-20), **start** (HULL-9), **bounty** (BNTY-1), **wild** (WILD-1) and **crit** (GUN-18). Each stream's seed is derived from the run seed and the stream's name. The tenth, **rarity**, is RAR-2's, CURSE-1's and CHEST-6's; the eleventh, **elite**, is WAVE-14's; the twelfth, **treasure**, is TREA-1's.
- **DET-4** Drawing more or fewer numbers from one stream never changes the numbers another stream gives.
- **DET-5** `web/engine/` uses no `Math.random`, `Date`, timers, DOM, storage or network (a test scans it).
- **DET-6** The simulation never reads the real screen size or frame rate. It uses the reference view, `view.refW` × `view.refH` (420 × 195 world px) centred on the ship, for spawning, the Mortar and coverage. A phone's screen size changes only the drawing. The sea is drawn at a whole-number zoom, chosen for each screen: the largest that shows the whole reference view, then more for as long as the picture would go past the spawn ring (WAVE-1), to within half a game pixel. So no foe's middle comes up in sight on any screen, though the front of a large foe's picture can show at the very edge as it comes. A low or narrow screen therefore shows a little less than the reference view (1.4.33). (Changed from the rules' old 288 × 132 on 2026-12-20, same shape: Skua's pick for the owner's "make everything a bit smaller". Heron's pass-2 review page will show 360 × 165 for the owner to confirm. From 360 × 165 to 420 × 195 on 2026-12-29: the owner asked to zoom out a bit for the bigger boats.)
- **DET-7** The run seed is part of the results (RUN-9), so any run can be replayed from its seed and input log.

## 10. Content rules

Written 2026-12-22 for the rest of Phase 3. All of it is built: "Legs 2 and 3" (0.2.4), the four new crew with GUN-11 to GUN-14 (0.2.5), GUN-15 to GUN-17 (0.2.6), "Seven new evolutions", EVO-8 to EVO-14 (0.2.7), and "Hull classes" and "Looks and paint" (0.2.8).

New data goes after the old in each file; new weapons and crew change the seeded card draws, so a seed plays differently from 0.2.0.

### Legs 2 and 3

Built 2026-12-22 (0.2.4); the numbers are in the main Starting values table.

- **WAVE-10** Every leg has its own complete wave table, `waves.leg1`, `waves.leg2` and `waves.leg3`. This replaces WAVE-8: when it is built, legs 2 and 3 stop reusing leg 1's table and `waves.newcomers` is removed (with its row, and the newcomers part of the WAVE-9 data check, which then reads each leg's own table). WAVE-1 to WAVE-7, the caps, tuna and crates work as before.
- **WAVE-11** The multipliers apply once each. The rate in a table is **before** `leg.rateMult`: foes per second in a surge = table rate × `leg.rateMult` (1.6 on leg 2, 1.7 on leg 3), as in WAVE-3. Hit points in the foe table are before `leg.hpMult` (RUN-4), swarms and elites included. Swarm counts and elite counts are never multiplied. The two multipliers kept their 0.2.0 values until balance pass 2 (2026-12-22).
- **WAVE-12** Elites on legs 2 and 3 follow WAVE-5 and WAVE-6 with their own times, `waves.leg2.elitesAtSec` (120, 200) and `waves.leg3.elitesAtSec` (70, 200). Which elite it is: WAVE-14.
- **WAVE-13** Swarms: legs 2 and 3 each have one kind of swarm, `waves.leg2.swarm` and `waves.leg3.swarm`. At each of its `atSec` times, `count` foes of its type appear together:
  - One ring point is drawn (WAVE-1, sea stream); the swarm's centre is that point moved `swarm.outPx` (40) directly away from the ship. Member k (from 0) sits `gapPx` × √k from the centre at an angle of k × 137.5°. Nothing else is drawn.
  - Each member is checked against the caps like a normal spawn (CAP-1 with the foes alive at that moment, CAP-3 with this tick's coverage); a capped one is skipped, not saved (CAP-4).
  - It comes on top of the normal spawns and doesn't use the budget. Order in the spawn step: elites, swarm, tuna, normal spawns.
  - Members are ordinary foes from then on. No swarm comes in a storm or the boss phase. All times fall inside surges (a data check); with a changed table, one due in a lull still comes on time.
- **RUN-11** Each leg is drawn in its own palette, `leg.palette`: "sunny", "moonlit", "dusk" (`web/art/palettes.js`). It changes at Cast Off. The player's ship (its paint and parts too) and the gems keep their Sunny colours on every leg, so they always look the same. The port, HUD and other screens stay Sunny. Drawing only.
- **SEA-1** The water has four looks, `look.waters`: long rolling swells, short choppy waves, clear water with sunlight on it, and a living sea with fish and the shadows of clouds. Every banked run (a win, a loss or a quit) moves on to the next, and after the last comes the first again. A run put away and taken up again keeps its sea. The save counts the runs in `voyages`.
- **SEA-2** The waves are worked out a few milliseconds a frame, on the title and the island. A run that starts before they are ready shows plain water until they are.
- **SEA-3** Each sea takes the leg's colours (RUN-11) and lies under everything else. With "Reduce Motion" on it moves at a quarter of the speed. Drawing only: the same run plays out the same on every sea.

**Leg 2, the night sea** (`moonlit`): creatures from below. Few boats; sharks, squid and diving mermaids. Twist: a **shark shoal**, 12 Sharks at 1:15, 2:15, 3:15 and 4:15.

| Minute | Table rate | Real rate (× 1.6) | Raider | Shark | Sea Horse | Crab | Squid | Mermaid | Pirate Sloop | Moon Jelly | Ghost Ship | Snapper Turtle | War Drummer |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 1.5 | 2.40 | 50 | 15 | 25 | | 10 | | | | | | |
| 1 | 2.2 | 3.52 | 27 | 15 | 20 | 5 | 12 | 8 | | 5 | 3 | 5 | |
| 2 | 3.0 | 4.80 | 15 | 15 | 20 | 8 | 13 | 10 | 2 | 5 | 5 | 5 | 2 |
| 3 | 3.8 | 6.08 | 12 | 15 | 18 | 8 | 14 | 11 | 3 | 5 | 6 | 6 | 2 |
| 4 (to 4:30) | 4.5 | 7.20 | 9 | 14 | 16 | 9 | 15 | 13 | 4 | 5 | 7 | 6 | 2 |

**Leg 3, the dusk squall** (`dusk`): the pirates' home water. Sloops that shoot, fire ships, a rare whale. Twist: a **fire fleet**, 8 Fire Ships at 1:30, 2:30 and 3:30.

| Minute | Table rate | Real rate (× 1.7) | Raider | Shark | Crab | Fire Ship | Squid | Mermaid | Pirate Sloop | Whale | Ghost Ship | War Drummer | Bomb Barge |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 1.7 | 2.89 | 55 | 15 | 10 | 10 | | | 10 | | | | |
| 1 | 2.4 | 4.08 | 34 | 17 | 10 | 15 | 4 | | 12 | | 3 | 2 | 3 |
| 2 | 3.2 | 5.44 | 26 | 17 | 8 | 20 | 2 | 4 | 12 | 1 | 3 | 3 | 4 |
| 3 | 4.0 | 6.80 | 20 | 17 | 8 | 22 | 3 | 5 | 13 | 1 | 3 | 3 | 5 |
| 4 | 4.7 | 7.99 | 15 | 17 | 8 | 25 | 4 | 5 | 14 | 1 | 3 | 3 | 5 |

Each row's weights add up to 100. Tried on a copy of the 0.2.0 engine (120 seeds, bot, play pass): 52 wins (43%), sunk 0 / 25 / 43 by leg, level 21.2 at the end of leg 2 and 28.4 at the boss, worst coverage 30.6% on leg 2 and 33.8% on leg 3, 73 doubloons a run, 0 stuck. 0.2.0 was 67 wins (56%), 0 / 20 / 33, levels 21.5 and 28.7, 33.2% and 35.3%, 74 doubloons.

### The six new weapons

- **GUN-11** What they share. GUN-1, GUN-2, GUN-5, GUN-9 and CREW-3 apply to all six.
  - **Targetable** means afloat with hit points left and not a diving mermaid. The boss and tuna are targetable like any foe. Crates never are, and nothing here touches them (HEAL-5). A diving mermaid takes no damage or effect from any of these weapons (FOE-11).
  - **Overlap and reach** use body circles: a circle of radius r hits a foe when the centre distance is at most r + the foe's radius. Picking a target is different: "within" `rangePx`, `leapPx`, `recallPx` or `arcDeg` measures to the foe's centre, as the first four weapons do, the boss included.
  - **Toughest** means most hit points left; ties go to the nearer foe, then the lower foe id.
  - **Damage** is × the damage multiplier (CREW-2), fixed at the moment the weapon fires, leaps or throws, and is credited to that weapon in the results (RUN-9).
  - **Random draws: none.** No new weapon or evolution draws from any stream.
  - **Order in a tick:** weapons fire in slot order, then shots, kegs, shells, parrots, harpoon lines, boarders, flares, then foe shots, the storm and sinking. A foe at 0 hit points can't be hit or targeted again that tick.
  - `gun.mode` changes only Deck Cannons. Anything still in play when a leg ends is cleared at Cast Off.
- **GUN-12** Swivel Gun: a quick bow gun; steering is aiming. When a targetable foe is within `rangePx` and within ± `arcDeg` (20) of the heading, it fires `shots` small balls straight ahead along the heading, side by side `gapPx` (5) apart, centred on the ship. They fly and hit like cannonballs (GUN-4, GUN-5).
- **GUN-13** Grapeshot: a short, wide blast. When a targetable foe is within `rangePx`, it fires `shots` pellets at once, evenly spread over `coneDeg` (50) edge to edge, the middle of the cone on the nearest foe. Each pellet is a cannonball with a short range (GUN-4, GUN-5), so several can hit one big foe up close.
- **GUN-14** Chain Shot: a slow, wide, spinning chain that sweeps through a crowd. It picks targets as the Mortar does (GUN-8: farthest first, inside the reference view and `rangePx`, one per foe, spare chains not fired) and fires one chain at each. A chain is one shot with a big radius (GUN-4, GUN-5) that goes on through up to `pierce` foes. Each foe it hits and doesn't sink is **slowed**: its own movement (steering, sway, dash, charge) is × (1 − `slowPct` ÷ 100) for `slowSec` (1.5), from the next tick. Its timers, shots, and crowd pushes are not slowed. Slows don't add up: a new hit replaces the old one if it is at least as strong. The boss is hurt but never slowed.
- **GUN-15** Harpoon Line: goes for the big ones. Each throw sends `hooks` hooks at the toughest targetable foes within `rangePx`, one per foe, skipping foes already on a hook; spare hooks aren't thrown. A hook hits at once for `damage`. A foe that survives is dragged:
  - From the next tick, for `pullSec` (0.5), its own movement is replaced by a straight pull toward the ship at `pullPx` ÷ `pullSec`. Crowd pushes, touch damage and its timers and gun carry on. A slow doesn't change the pull.
  - The drag ends early when its centre is within `stopPx` (34) of the ship's, when it sinks, or when it dives.
  - In the harpoon step, every other targetable foe the dragged one overlaps takes `dragDamage`, once per drag, up to `limits.harpoonHitMemory` (12) foes.
  - The boss takes the hit but is never dragged. Elites are dragged. Tuna are dragged and then swim on along their old heading.
- **GUN-16** Boarding Crew: `boarders` crew who leap onto foes and fight there. When it is ready, every boarder at home leaps to a foe, nearest first, within `leapPx` of the ship, one boarder per foe; with nobody at home or no foe free it stays ready.
  - A boarder lands at once (the leap is only drawn) and rides along. It deals `damage` every `hitIntervalSec` (0.5), first hit one interval after landing.
  - If its foe sinks, dives, swims off or gets more than `recallPx` (170) from the ship, the boarder leaps to the nearest free targetable foe that is within `leapPx` of itself and also within `recallPx` of the ship (so never back to a foe that is too far off), in that tick's boarder step (or the next, if the foe went later in the tick). If there is none, it goes home at once.
  - `aboardSec` after leaving the ship it goes home; a hit due on that same tick lands first (so 4 s on one foe is 8 hits). Boarders can't be hurt and don't slow a foe. The boss can be boarded, by one boarder like any foe.
- **GUN-17** Signal Flares: burning patches on the water around the ship. Each cooldown fires `flares` flares, with or without foes near (like Powder Kegs). Flare n of the run (from 0) comes down at an angle of n × 137.5° from east, `distPx` [35, 50, 65, 80] (entry n mod 4) from where the ship was when it fired, so they circle outward in a spiral. It lands after `flightSec` (0.5) and burns for `burnSec`: at landing and every `burnTickSec` (0.5) after, while it burns, every targetable foe its `patchPx` reaches takes `damage`. It goes out at `burnSec`, with no burn on that tick (so 3 s is 6 burns). The patch stays where it fell. Patches overlap freely.

| Weapon (key) | Level 1 | Levels 2 to 6 add |
|---|---|---|
| Swivel Gun (`swivelGun`) | damage 8, cooldown 0.3 s, range 130, 1 shot, shot speed 260, pierce 1, ball radius 2 | L2 +2 damage; L3 +1 shot; L4 +2 damage, −15% cooldown; L5 +1 pierce; L6 +1 shot, −15% cooldown |
| Grapeshot (`grapeshot`) | damage 5, cooldown 1.4 s, range 75, 5 pellets, shot speed 240, pierce 1, pellet radius 2 | L2 +1 pellet; L3 +2 damage; L4 +15 range, −15% cooldown; L5 +2 pellets; L6 +2 damage, +1 pierce |
| Chain Shot (`chainShot`) | damage 14, cooldown 2.6 s, range 160, 1 chain, shot speed 130, pierce 5, radius 8, slow 40% | L2 +4 damage; L3 +2 pierce, −15% cooldown; L4 +1 chain; L5 +2 pierce, +6 damage; L6 +1 chain |
| Harpoon Line (`harpoonLine`) | damage 30, cooldown 3.0 s, range 150, 1 hook, pull 70, drag damage 10 | L2 +10 damage; L3 +1 hook; L4 +20 pull, −15% cooldown; L5 +8 drag damage, +20 damage; L6 +1 hook |
| Boarding Crew (`boardingCrew`) | damage 5, cooldown 6 s, 2 boarders, leap 80, aboard 4 s | L2 +1 damage; L3 +1 boarder; L4 +20 leap, +2 s aboard; L5 +1 boarder; L6 +2 damage, −20% cooldown |
| Signal Flares (`signalFlares`) | damage 5, cooldown 2.0 s, 1 flare, patch 18, burns 3 s | L2 +2 damage; L3 +1 flare; L4 +4 patch, −10% cooldown; L5 +1 s burn, +3 damage; L6 +1 flare |

### The four new crew

CREW-1 to CREW-4 apply (percentages add up across levels).

- **CREW-6** Spyglass: +`reachPct` (8) % per level to every weapon's `rangePx`, `shotSpeedPxPerSec` and `leapPx`, evolved weapons included. The Mortar and Chain Shot still aim only inside the reference view. Kegs, Parrot and Flares have none of these stats and don't change.
- **CREW-7** Iron Figurehead: each hit on the ship does `hitCutPct` (6) % less per level (30% at level 5). A hit is touch damage (Fire Ships and the boss included) or a foe's or boss's shot. The storm's damage (STORM-5) and the squall's (BOSS-6) are not hits.
- **CREW-8** Quartermaster: coins picked up at sea are worth +`goldPct` (8) % per level. Only coins: not skip gold, Gold Pouch, chest or tavern gold. The fraction is kept for the run and paid as 1 gold on the pickup that completes it. It is sea gold (GOLD-2).
- **CREW-9** Ship's Cat: gems are worth +`xpPct` (8) % XP per level when picked up. XP may hold a fraction; it is never rounded in the rules, and the screen rounds down.

| Crew | Effect per level |
|---|---|
| Spyglass (`spyglass`) | +8% range and shot speed |
| Iron Figurehead (`ironFigurehead`) | −6% damage from hits |
| Quartermaster (`quartermaster`) | +8% gold from coins |
| Ship's Cat (`shipsCat`) | +8% XP |

### Seven new evolutions

EVO-1 to EVO-4 and EVO-7 apply. New recipes go after the two old ones, in this order. Each evolution has its base weapon's top-level stats and rules, plus the change below; damage is × the damage multiplier. The Mortar, the strongest weapon, got its evolution last (EVO-15, 1.1.2).

- **EVO-16** Every weapon has a final form, and the cards say so. A weapon's card at a level-up or in the shop names it with what the ship would still need after taking the card: level `evo.weaponLevel`, the crew member, or only a chest (from leg `evo.minLeg` on). A new crew member's card names the final form it is for. The line is left out once the weapon or the crew member is banished, or while the crew is full without them. In the shop of a small phone it is the final form's name alone.
- **EVO-17** The pause screen lists the ship's weapons, each with its level out of `weapons.maxLevel` and the same line; a final form shows as one.
- **EVO-8** Parrot Familiar + Lookout = **Storm Parrot**. Every `boltSec` (2), if a targetable foe is inside the reference view, lightning strikes the toughest one for `boltDamage` (70); otherwise the bolt stays ready. Every `gatherSec` (45) from when it evolves, every gem on the sea starts flying to the ship (as in STORM-2, gems only). Both clocks count play ticks; Powder Monkey doesn't change them. The bolt lands in the parrot step, after the parrots' own hits.
- **EVO-9** Harpoon Line + Sailmaker = **Tide-Taker Line**. +`extraHooks` (1) hook, and when a drag ends in any way except a dive, a blast at the dragged foe's place does `whipDamage` (40) to every targetable foe within `whipPx` (28), the dragged one included. The blast lands in the harpoon step; if the dragged foe is sunk later in the tick, it lands in the next tick's harpoon step, where the foe sank. A foe sunk by the storm wall (STORM-5) or cleared at the leg's end (STORM-6) sets off no blast.
- **EVO-10** Chain Shot + Spyglass = **Mast Breaker**. Chain radius × `radiusMult` (1.5), and the slow becomes a full stop: `slowPct` 100 for `holdSec` (1.0). The boss is still never slowed.
- **EVO-11** Swivel Gun + Iron Figurehead = **Ram Battery**. When a foe deals touch damage to the ship (FOE-3, FOE-4), that foe takes `ramDamage` (40) on the spot (a Fire Ship sinks anyway). In the Battery's next turn to fire, the same tick, it also fires a fan of `ramShots` (8) of its balls over `ramSpreadDeg` (120), its middle on the first foe that touched this tick; at most one fan every `ramEverySec` (0.5). The fan doesn't use up the normal cooldown.
- **EVO-12** Boarding Crew + Ship's Cook = **Boarding Party**. +`extraBoarders` (2) boarders and no `aboardSec` limit: they go home only when no foe is in reach. Boarders out when it evolves come home at once.
- **EVO-13** Grapeshot + Salvager = **Scrap Storm**. Each blast fires `cones` (3) full cones, evenly turned around the ship (every 120°), the first on the nearest foe.
- **EVO-14** Signal Flares + Lucky Doubloon = **Starfall**. +`extraFlares` (1) flares, aimed: each comes down where one of the toughest targetable foes inside the reference view was when it fired, one per foe, toughest first; spares follow the spiral (only those move the spiral on). Each landing also does a blast of `starDamage` (25) within `patchPx`, before the first burn. Its patches burn for `evo.starfall.burnSec` (2) instead of the base weapon's `burnSec`.

- **EVO-15** Mortar + Carpenter = **Earthshaker**. Each shell, once landed, leaps on `hopPx` (34) further along the way it came, in half the flight time, and blasts there once more for `hopShare` (half) of its damage.

### Two weapons in one (1.1.2)

- **UNI-1** A union is two weapons that become one. It is ready when both are at level `evo.unionLevel` (6) or higher and neither has evolved. It happens as an evolution does: in a chest, from leg `evo.minLeg` (2) on, in place of the chest's normal reward.
- **UNI-2** Evolutions go first (EVO-4), unions after them in data order. The new weapon takes the first weapon's slot and the second one's slot is free again. It has no levels, and neither of the two is offered again. It keeps the larger of their two tier bonuses (RAR-4).
- **UNI-3** The chest names both weapons and says a slot is free. Holding both marks the union as known (EVO-7).
- **UNI-4** Mortar + Powder Kegs = **Volcano Mortar**. The Mortar's top-level stats, and every shell leaves a powder keg where it lands: the Kegs' top-level keg, with `kegShare` (all) of its damage.
- **UNI-5** Parrot Familiar + Signal Flares = **Firebird**. The Parrot's top-level stats, and every `trailSec` (0.8) each parrot leaves a burning patch where it is, with the Flares' top-level burn and size, for `trailBurnSec` (2.5).

### Hull classes

The Junkyard Raft and the Sloop are free. The Brigantine and Frigate are tougher, slower and easier to hit, and start one upgrade ahead. The Schooner and Bomb Ketch (0.4.5) each have a special of their own. The Galleon and the Flying Dutchman (0.4.10) are the two to save up for.

| Hull (key, sprite) | Doubloons | Hull | Speed | Turn | Body r | Starts with |
|---|---|---|---|---|---|---|
| Junkyard Raft (`junkyardRaft`) | free | 70 | 78 | 360°/s | 8 | one weapon at random, level 3 |
| Sloop (`sloop`) | free | 100 | 80 | 360°/s | 8 | Deck Cannons |
| Brigantine (`brigantine`) | 150 | 150 | 76 | 360°/s | 9 | Deck Cannons and Swivel Gun, both level 1 |
| Schooner (`schooner`) | 250 | 80 | 90 | 360°/s | 8 | Harpoon Line level 3 |
| Frigate (`frigate`) | 350 | 150 | 70 | 240°/s | 9 | Deck Cannons level 2 |
| Bomb Ketch (`bombKetch`) | 400 | 160 | 72 | 300°/s | 9 | Mortar and Powder Kegs, both level 1 |
| Turtle Ship (`turtleShip`) | 600 | 170 | 70 | 200°/s | 9 | Deck Cannons level 1 |
| Galleon (`galleon`) | 1000 | 225 | 70 | 150°/s | 9 | Deck Cannons level 1 |
| Flying Dutchman (`flyingDutchman`) | 1200 | 80 | 84 | 360°/s | 8 | Deck Cannons and Boarding Crew, both level 1 |

Changed in balance pass 2 (2026-12-22): the Brigantine's hull (was 120), and the Frigate's hull and body radius (were 180 and 10).
Changed in balance pass 3 (2026-12-23): the Frigate's hull (was 175) and push cut (was 50).
Changed by the owner (2026-12-23): the Flying Dutchman's hull (was 60).

- **HULL-1** Everyone starts with the Junkyard Raft (the owner, 2026-12-23), and the Sloop is a gift at captain level 2. The others are bought once, for good, with doubloons, in any order once their level opens them (CPT-4; the Flying Dutchman also needs a won run, HULL-14). The Buy button is on the Ships screen (HULL-2). A hull can't be bought twice or for more doubloons than are banked. Buying one also picks it.
- **HULL-2** One owned hull is picked at a time, on a Ships screen opened from the title, the Shipyard and the start island (ISLE-3). It is used by every new run until another is picked, and can't change during a run. Hulls not owned show their price and stats and can't be picked; one not open yet says at which level it opens, or that the boss must be beaten first.
- **HULL-3** A run's hull sets the base max hull, speed, turn rate and body radius (in place of `ship.hull`, `ship.speedPxPerSec`, `ship.turnDegPerSec` and `ship.radiusPx`) and the starting weapons (in place of `run.startWeapon` at level 1, RUN-2). The `ship.*` values and `run.startWeapon` stay as the Sloop's. Everything else but HULL-7's special is the same for all hulls, and Shipyard ranks and crew add to the hull's base (CREW-2). Every rule that says `ship.radiusPx` means this hull's.
- **HULL-4** Data checks, for every hull: FOE-2's push limit stays below its speed (60 against 70 at the slowest), and its radius plus `flotsam.radiusPx` stays below `flotsam.minDistPx` (HEAL-3). No ship is slower than 70 or wider than 9, or the bosses' attacks (ADM-8, BOSS-24) would leave it no way out.
- **HULL-5** A bought ship is owned for good (META-4).
- **HULL-6** The hull, like the ranks, is part of how a run starts: a replay (DET-7) needs the seed, the inputs, the ranks and the hull. The results show the hull's name by the seed.
- **HULL-7** A ship can have a `special`: effects that always count while sailing it, added to those of crew and Shipyard (CREW-2). The Schooner picks up from 30% further away (`pickupPct`). The Bomb Ketch's kegs and shells have a blast radius 25% bigger (`blastPct`, on every weapon's `blastPx`, evolutions too).
- **HULL-9** The Junkyard Raft starts every run with one weapon at random, any of `web/data/weapons.js`, each as likely, at level `randomWeapon`. It comes from its own random stream, **start** (DET-3), so the same seed always gives the same weapon and nothing else in the run changes (DET-4). Its special is 30% more gold from coins (`goldPct`, paid as CREW-8 pays the Quartermaster's, and added to it).
- **HULL-10** The Turtle Ship's special is iron spikes: a foe that does touch damage to the ship is hurt on the spot by `spikeDamage` × the ship's damage bonus, at most as often as it can touch (FOE-4). Bosses that touch the ship too. The results show the Iron Spikes' damage on their own line.
- **HULL-11** The Galleon's special is room for one more weapon (`weaponSlots`): it holds `slots.weapons` + 1 (7), where every other ship holds 6 (GUN-2). Crew slots are the same.
- **HULL-12** The Flying Dutchman's special (`ghostHull`): rocks and islands don't stop it (TERR-4) and seaweed doesn't slow it (TERR-3). They are no shelter either: while the ship is over a rock or island, foes and foes' cannonballs come through that one too, and a foe left inside when the ship has gone sails on out (one that keeps its distance may wait in there while the ship is near). A storm ring, a whirlpool's arena and foes hold and hurt it like any ship.
- **HULL-13** A crowd pushes a big ship less: FOE-2's push on the ship is cut by the ship's `pushCutPct` (Bomb Ketch and Frigate 30, Turtle Ship 60, Galleon 75; no other ship has one). It is the ship's push only; foes push each other as before.
- **HULL-14** A ship with `needsWins` can't be bought until that many runs were won (the Flying Dutchman: 1). The save counts wins in `bossWins`, there only once there is one, so `save.version` didn't change for it; wins from before 0.4.10 were not counted. Its captain level comes first (CPT-4): until then the button names the level. Test runs don't count. Playtest mode with unlimited money (TEST-3) or everything open (TEST-7) counts one win. The button says "Beat the boss first".
- **HULL-8** The Ships screen shows the ships as a row of cards to swipe along, opened with the picked ship in view. Each card says what is special about its ship. On a short screen the whole screen scrolls, so every card and button stays whole.
- **SHIP-1** Every ship, the Sloop too, has levels 0 to 5, bought one at a time with doubloons on the Ships screen. Only an owned ship's level can be bought, never for more doubloons than are banked. A level counts only while sailing that ship, from the next run on.
- **SHIP-2** Levels 1 to 5 cost `hullLevels.costs` (60, 120, 180, 240, 300): 900 for a whole ship. There is no confirm step; the 0.4 second tap lock stops a double tap from buying two.
- **SHIP-3** Levels 1 to 4 are the same for every ship (`hullLevels.gives`): +10 hull, +3% speed, +5% damage, +10 hull. They add to Shipyard ranks and crew.
- **SHIP-4** Level 5 adds the ship's `top`: the Sloop one more reroll a run (LVL-7), the Brigantine's Swivel Gun and the Frigate's Deck Cannons start one level higher (2 and 3), the Schooner 20 more points of pickup reach (50% in all), the Bomb Ketch 15 more points of blast radius (40% in all), the Junkyard Raft 20 more points of gold (50% in all), the Turtle Ship's spikes 30 more damage (90 in all), the Galleon's Deck Cannons start one level higher (2), the Flying Dutchman mends 0.1 hull for each foe sunk (CREW-5).
- **SHIP-5** A bought ship level stays for good (META-4).
- **SHIP-6** The save's `hullLevels` holds, for each ship with a level, the list of what was paid for each: its length is the level. It is there only once a level is bought, so `save.version` didn't change for it.
- **SHIP-7** A replay needs the ship's level too (HULL-6). The results show it after the hull's name.
- **SHIP-8** The sea doesn't get harder for a levelled-up ship (the owner, 2026-12-23): the levels are the reward for the grind.
- **META-7** The save (META-6) becomes `save.version` 2 and also holds the owned hulls, the picked hull and the paint: `hulls` (a list), `hull`, `paint` { `sail`, `trim` }. It also records what was paid, `paid` { `ranks`, `hulls` }, as a record only; a damaged save whose list of hulls is missing gets its bought hulls back from that record. It is also written after buying or picking a hull or changing paint. A new save has sails "canvas" and trim "blue". `save.version` 3 added the captain levels and a fresh start (CPT-8). An unknown or unowned picked hull becomes the raft and an unknown colour the default; nothing else is touched. Test runs still bank nothing.

### Fittings (0.4.9)

Parts for the ship (the owner agreed on 2026-12-23): "Two slots on every ship. Buy parts once and swap them before each run. Each part gives something and costs something."

| Part (key) | Doubloons | Gives | Costs |
|---|---|---|---|
| Ram Bow (`ramBow`) | 150 | foes that hit the bow take 120 damage | guns load 5% slower |
| Copper Bottom (`copperBottom`) | 150 | seaweed can't slow the ship | 5 hull |
| Extra Sails (`extraSails`) | 150 | 10% more speed | 10 hull |

- **FIT-1** Fittings open at captain level 10 (CPT-4). Each part is bought once with doubloons, never for more than are banked. A part bought while a slot is free goes on at once.
- **FIT-2** A ship has `fittings.slots` (2). A part owned can be fitted while a slot is free, and taken off again, for nothing.
- **FIT-3** This is done on the Fittings screen, opened from the Ships screen, so never during a run. One choice covers all ships. The parts fitted when a run starts count for all of it; a replay (DET-7) needs them, and the results name them.
- **FIT-4** What parts give and cost adds to Shipyard ranks, crew, and the ship and its level (CREW-2). No part makes a ship slower, or HULL-4 wouldn't hold.
- **FIT-5** Ram Bow: a foe that does touch damage to the ship from its front, `fittings.bowArcDeg` (120°) wide, is hurt on the spot by `bowDamage` × the ship's damage bonus, at most as often as it can touch (FOE-4). Bosses too. It adds to the Turtle Ship's spikes. The results show it on its own line.
- **FIT-6** Copper Bottom: seaweed doesn't slow the ship (TERR-3). It still slows foes, and they still can't push the ship there. The Kraken's ink (KRAK-5) still slows it.
- **FIT-7** A bought part stays for good (META-4). It can be taken off and put on again for nothing (FIT-2).
- **FIT-8** The save's `fittings` holds what was paid for each part owned and which are fitted. It is there only once a part is bought, so `save.version` didn't change for it.

### Looks and paint

All drawing only: the simulation never reads them and the body radius never changes.

- **LOOK-1** The ship shows the parts already drawn (`parts` and `PART_ORDER`, `art/README.md`) as this run's upgrades stack, on every hull. Shipyard ranks don't count, and each run starts plain:
  - **More guns** (`cannons`) once weapon levels add up to `look.gunsAtWeaponLevels` (10); an evolved weapon counts as 8, and a union as 16.
  - **Armour** (`armour`) once Carpenter and Ship's Cook levels add up to `look.armourAtCrewLevels` (3).
  - **Figurehead** (`figurehead`) while the Iron Figurehead is aboard.
  - **Sail pattern:** `stripes` from Sailmaker level `look.stripesAtSailmaker` (1), `emblem` instead from level `look.emblemAtSailmaker` (3). Otherwise no pattern part (`plain` is not used). Bigger sails come last (LOOK-4).
- **LOOK-2** A new look appears on the tick after the upgrade is taken (when play goes on) and stays for the run.
- **LOOK-3** Paint is free and always open, on the Ships screen: a sail colour from `SAIL_DYES` (canvas, crimson, sunflower, emerald, royal, violet, storm) and a trim colour from `TRIM_DYES` (blue, red, gold, green, violet, white). The rail and the sail band share it, and so does the flag until it gets its own (LOOK-5). Every mix is allowed, one choice covers all hulls, and it recolours the LOOK-1 parts too. A preview of the ship shows it at once. Flags and sail patterns come from Sailing badges (below); none of this paint ever needs one.

- **LOOK-4** (1.3.4) From Sailmaker level `look.fullSailsAtSailmaker` (4) the ship carries bigger sails (`fullSails`), with the emblem on them, in place of the `emblem` part.
- **LOOK-5** (1.3.4) The flag at the masthead can have a colour of its own, any of the trim's, free like the rest. The save's `paint` holds it as `pennant` only while it differs from the trim; choosing the trim's colour makes the flag follow the trim again. A mast flag (BDG-4) has its own colours and flies in its place.
- **LOOK-6** The enemies at sea are drawn in the looks the owner picked for each on 2026-12-27 (`PICKS` in `art/tools/foes.js`): most of the common ones and Fort Barnacle in the bright one (B), the other bosses, their crews and the old and gray ones in the weathered one (C). The Shark, the Great White and the Whale have a light edge, to stand out from the sea. Only the pictures change: where a foe can hit or be hit stays the same. In each leg's palette they are tinted like everything else (RUN-11). If the picture sheet isn't in 2 seconds after the game's code, the older drawings show and the game starts.
- **LOOK-7** The player's nine ships are drawn in look B, "working ship", which the owner picked on 2026-12-27: a quarter larger than before, with a shadow, foam and a wake of their own. Only the pictures change: a ship's size as a target (`radiusPx`) stays the same. Paint, flags, patterns, the LOOK-1 parts and the figureheads all show on them. At the pier (ISLE-4) the ship has no wake, and on a screen or card no water at all. If the file isn't in 2 seconds after the game's code, or the phone can't unpack it, all nine show in the older drawings and the game starts.
- **LOOK-8** The small islands and the rock piles at sea are drawn in the start island's Green look (ISLE-9): grass, flowers, wet sand and moving surf, with palms, bushes, rocks or a castaway's crate and barrel. There are three pictures of each size; the place decides which, so an island looks the same on coming back to it. Only the pictures change: sand and rocks still end at the edge that stops ships (TERR-7), and an island's middle stays free for a Crab Nest (FOE-24). They come in the enemies' sheet (LOOK-6); without it the older drawings show. Seaweed: LOOK-10.
- **LOOK-9** Everything still in the older look follows the ships and the enemies. The pirate, the seven captains, the trader, the old gunner, the ship's cat, and every creature and boss in the caves are drawn anew (`art/tools/people.js`). The captain chosen (CAPN-2) now walks on the island and in the caves; Captain Pip is the pirate. The small things (icons, treasure, weapons, flags, and what stands about in the caves) keep their drawings but get the new light and soft edges, and the caves' floors and walls get grain, worked out in the game (`web/js/relight.js`). Only the pictures change: where a thing stands, hits or is hit stays the same. The new figures come in one sheet, `web/art/people.png`; if it isn't in 2 seconds after the game's code, the older drawings show.
- **LOOK-10** The last of the older drawings follow. At sea: seaweed, the whirlpool, blasts, stars, burning oil, smoke and splashes; in the caves: water and its shore, rails, spikes, torches, flames, pits and cracks. They are drawn anew (`art/tools/bits.js`) in one sheet, `web/art/bits.png`; if it isn't in 2 seconds after the game's code, the older drawings show. Since LOOK-11 the rest is redrawn too. Until then these kept their drawings, in the new light (LOOK-9), and still show if the sheet is missing: small shot, the harpoon's rope, the song bubble, opened crates, the dazed, slowed and stopped marks, the arrow at the edge of the screen, the puffs at the storm wall's edge, the pier, and the caves' signs, plates, hatches, shards, spores and mouth. Only the pictures change: how far a blast, a fire, a spike or the whirlpool reaches stays the same. The whirlpool's eye stays dark blue in every leg's palette (RUN-11). Cannon flashes, sparks, flares in the air, whip and sword strokes, lightning and the storm wall's cloud are light and weather, and stayed as they were.
- **LOOK-11** (1.4.26) All else that is seen while playing is drawn anew (`art/tools/things.js`), in the same sheet. At sea: treasure, crates and health packs, the Floating Market, its buoy and the arrow at the edge, cannonballs and every other shot, boarders, the parrot, cannon flashes, sparks, the whip, lightning and the storm wall. In the caves: every floor and wall, rocks, crates, pots, chests, carts, rafts, levers, plates, shrines, ladders, what is dropped, the weapons in your hand and their sweep; and the cat's hats and bows. Only the pictures change: frames, their size, reach and speed stay the same. Gems keep their sunny colours on every leg, and on the later seas only what the foes throw has a glowing red rim; treasure and your own shots have a dark one (RUN-11). No cave wall or floor shows a line that looks like the crack of a hidden room (CAVE-26). The pictures in the menus (weapons, crew, relics, flags) keep LOOK-9's light, and so does a relic lying in a cave, which is the same picture. The cave's mouth keeps its drawing too.
- **LOOK-12** (1.4.27) The menus' pictures are drawn anew (`art/tools/menu.js`), twice as fine as before and in the same place on every screen: weapons, crew, final forms, relics, the signs of the HUD and the wheel, the captains' portraits and the picture on the caves' card. So are the 16 mast flags, which keep their signs, size and speed. A relic lying in a cave has a small picture of its own. They come in one sheet, `web/art/menu.png`; if it isn't in 2 seconds after the game's code, the older drawings show. Where a phone's dots don't divide evenly, a picture is softened rather than drawn with uneven dots. Buttons and menus themselves stay as they are.
- **LOOK-13** (1.4.27) Three things the owner sent back are drawn again. The Floating Market is no ship but a shop on a floating dock, with stalls, people and piers to tie up at, about twice as wide; its reach grew with it (OSEA-8). Blasts, on fire or in water, are round shaded puffs with one dark line around them, and reach as far as before. The eleven common creatures of the caves (`art/review/sketches/creatures.js`) are rougher and richer, like the enemies at sea, and most are a little larger to look at; where they hit or are hit stays the same. The chest that bites keeps its picture (CAVE-33).
- **LOOK-14** (1.4.28) The caves' five bosses are drawn again in the same rougher, richer way (`art/review/sketches/bosses.js`): Old Pincers with a boulder of a claw, an anchor chain and a sword in his shell; the Puffcap King rotten, with a bent crown; the Bone Bosun with a hook and a peg leg; Shatterhorn with light in his cracks; Captain Cinderbones burning. Their six poses mean what they did (CAVE-30), and before a throw or a slam a boss still raises both arms or claws, while the King, who has none, swells and throws off spores. The red mark over a creature about to strike stands clear of its picture, with a dark edge. They look a little larger; how far they reach and where they are hit stays the same.
- **LOOK-15** (1.4.32; the owner keeps it, 2027-01-01) The words in the game are in Pirata One, titles and text alike, bundled with its licence. The copy in the game (`art/tools/font.py`) is made to fit our screens, and its zero has no dot, so it doesn't look like an 8. What must be read letter by letter stays in a plain font: the boxes for an email, a password and a code. Signs the font lacks (such as ★ and ✓) come from the phone's own. One line in `web/styles.css` (`--font`) takes it back.

### Sailing badges (0.4.12)

Looks only, never power (the owner, 2026-12-23).

- **BDG-1** Every ship has a badge, a bar that fills with the minutes sailed in it, up to the ship's own `badges.sailMinutes` (from 20 to 100). A run adds its time at sea when its doubloons are banked (RUN-8): a win, a loss or a quit, never a test run or playtest mode. The save's `sailed` holds the seconds for each ship; it is there once a run is banked, so `save.version` stays the same. Time from before 0.4.12 was not kept.
- **BDG-2** At its own `badges.flagMinutes` (from 10 for the Junkyard Raft to 100 for the Flying Dutchman) the ship earns its mast flag, and at the full bar its sail pattern (from 20 for the Raft to 100 for the Flying Dutchman, which earns both at once): one of each for every ship, `badges.ships`.
- **BDG-3** An earned flag or pattern goes on any ship, like paint, and is free. The Ships screen shows them all under the paint; one not earned yet shows its bar (PROG-1), and a tap says how many minutes are left and in which ship. It can't be put on.
- **BDG-4** The mast flag flies from the masthead toward the stern, in its own colours, in place of the drawn pennant. A sail pattern is woven in the trim colour on every sail; the LOOK-1 stripes and emblem still show over it.
- **BDG-5** The save's `paint` holds `flag` and `pattern` only while one is on; an unknown one is dropped.
- **BDG-6** Each owned ship's card shows its bar. The results say how far the run brought the badge, or what it just earned.

### Progress bars (1.4.4)

The owner's wish of 2026-12-25: a bar on everything still to earn, with the numbers in it.

- **PROG-1** Every flag and sail pattern not earned yet shows a bar with the minutes sailed and needed, like "7/20"; the line under them says that these are minutes. A captain's prize shows the captain's level and its own, like "Lv 4/13", and its bar fills with XP.
- **PROG-2** Every owned ship's card shows the way to its flag, and once that is earned, the way to its sail pattern.
- **PROG-3** A ship, Shipyard rank or Fitting whose level isn't reached shows the XP earned and needed. One that costs more than you have shows the doubloons banked and needed. Once you can pay, its price shows alone.
- **PROG-4** A captain who doesn't sail with you yet shows how much of the deed is done.

### Salvage Hauls (1.1.1)

Looks only, never power, and only for doubloons earned by playing: there is no real money in the game.

- **HAUL-1** On its own screen, opened from the Ships screen, a Salvage Haul costs `badges.haulCost` (60) doubloons and brings up one of its nine looks (`badges.salvage`: four mast flags and five sail patterns). Every look the player doesn't have yet is as likely, and none comes twice. The screen says how many are left before the player pays, and asks first.
- **HAUL-2** A look from a haul goes on any ship, like a badge's (BDG-3). The save's `salvage` lists them, and is there only once there is one. Playtest mode with unlimited money or everything open has them all.
- **HAUL-3** Any one look can be chosen instead, for `badges.haulPick` (120) doubloons.
- **HAUL-4** With all nine found, there is nothing left to buy.

### Seaweed, rocks and islands (0.3.3)

The owner asked for all three (2026-12-22): seaweed "slows down everything that passes through it", and a rock "should just stop me and the enemy not hurt".

- **TERR-1** The sea is cut into squares of `terrain.cellPx` (240). Each holds one thing at most, a seaweed patch, rocks or an island, by the leg's chances (`terrain.leg1` to `leg3`, in 100; the rest is open sea). Each is a circle with one of its kind's `radiiPx`. What lies where follows from the run's seed, the leg and the square, so a place looks the same on coming back to it and nothing is drawn from the run's other random streams. Any two are at least `terrain.gapPx` (72, give or take the rounding to whole pixels) apart, wider than Fort Barnacle, so there are no pockets to get stuck in.
- **TERR-2** Nothing lies within `terrain.clearStartPx` (120) of where a leg starts.
- **TERR-3** Seaweed slows the ship (but not with a Copper Bottom, FIT-6), every foe and the boss by `terrain.seaweed.slowPct` (40%) while their middle is inside it, on top of any slow from a weapon. A harpoon's pull isn't slowed. In seaweed, foes can't push the ship (FOE-2), so a crowd can't hold it there.
- **TERR-4** Rocks and islands stop the ship (but not the Flying Dutchman, HULL-12), every foe (but not a gull or a faded Ghost Ship) and the boss. They hurt nobody. The ship slides along the edge. Foes' cannonballs stop there too, so an island is cover; the ship's own shots fly over, as the guns aim themselves. Loot floats over them.
- **TERR-5** A foe that reaches a rock or island goes along its edge, on the side it was heading for, until its way is clear. (TERR-4 and TERR-5 hold within `foe.recycleDistPx` of the ship. The boss alone can be farther off, far out of sight, and sails straight on there.)
- **TERR-6** Nothing appears inside a rock or island: a foe or the Port Buoy is moved straight away from the ship until it is clear, and a flotsam crate to the nearest edge. A Crab Nest (FOE-24) sits on its island on purpose.
- **TERR-7** The drawing fills the circle that counts, so what looks solid is solid.
- **TERR-8** What a foe drops is never out of reach on land: if it sinks over a rock or island (a Crab Nest, a Thieving Gull), everything it drops lies `terrain.dropOutPx` (4) off the shore, on the side nearest the ship.

### The whirlpool and the Kraken (0.4.2)

The owner's idea, 2026-12-22. Once a leg a whirlpool opens. Sail in and you fight one boss alone: win and you get everything it swallowed plus the boss's loot; lose and you are thrown back out, alive, with nothing. The details and numbers are Skua's and Corvin's starting choices.

#### On the sea

- **WHIRL-1** One whirlpool opens on each leg, at a time drawn between `whirl.fromSec` (60) and `whirl.toSec` for the leg (180, 180, 180) on the leg timer. So on leg 1 it comes between 1:00 and 3:30, when the leg ends, and never in the first minute (the owner, 2026-12-23).
- **WHIRL-2** It opens `whirl.distPx` (140) from the ship in a drawn direction, moved clear of rocks and islands as in TERR-6. It doesn't move. A message and an edge arrow (as for the Port Buoy, STORM-8) show where it is.
- **WHIRL-3** It stays open `whirl.openSec` (30) play seconds, or until the ship falls in. If the Storm Front or the last boss arrives first, it closes then.
- **WHIRL-4** Gems, coins, health packs, crates and chests within `whirl.pullPx` (120) of its middle are drawn in and swallowed. It keeps each one: this is the **hoard**. A chest it pulls does not drift to the ship (CHEST-5).
- **WHIRL-5** Foes within `whirl.pullPx` are drawn in too. A foe that reaches the middle is swallowed: it is gone, and everything it would have dropped had it been sunk joins the hoard.
  - That includes a tuna's health pack (FOE-16) and all the gems a Thieving Gull carries (FOE-19). A swallowed Moon Jelly doesn't split (FOE-20).
  - Diving Mermaids and faded Ghost Ships are pulled and swallowed like any other.
  - A swallowed foe is not a sunk foe: it doesn't count in foes sunk and gives the Salvager nothing (CREW-5).
  - Elites are pulled but never swallowed. A Crab Nest stays put.
- **WHIRL-6** The ship is drawn in from `whirl.pullPx` inward, from nothing at the edge up to `whirl.shipPullPxPerSec` (30) at the middle. Inside `whirl.pullPx`, foes can't push the ship (as in STORM-7). A data check keeps the pull below the slowest hull's speed in seaweed (70 × 60% = 42), so a steered ship can always sail out.
- **WHIRL-7** The ship falls in when its middle is within `whirl.mouthPx` (18) of the whirlpool's middle.
- **WHIRL-8** If it closes with nobody inside, the hoard bobs back up around where it was. Anything that would be inside a rock or island is put at its edge (TERR-4). The gem and coin limits hold (XP-3). Crates come back only while fewer than the most HEAL-4 allows are on the sea; any others come back as health packs. Nothing is lost by staying away.

#### In the arena

- **WHIRL-9** Falling in stops the sea: the leg timer (an exception to RUN-3), foes, shots and loot out there wait exactly as they were. The ship and one boss are alone in a round arena (`arena.radiusPx`, 130) with the storm all round it, which holds the ship in and does no harm. There are no waves. Minions come only from a boss's own attack.
- **WHIRL-10** The boss is drawn from the bosses whose `firstLeg` allows this leg and that the captain has opened (`lockedBosses`; a boss with a `feature` opens at a captain level, CPT-4), never one already met this run while another is left. There are eight: the Kraken, the Ghost Admiral, Davy Jones, the Giant Squid, the Leviathan, the Skeleton Ship, the Giant Mermaid and Poseidon.
- **WHIRL-11** Boss hit points are `whirl.bossHp` by leg (1000, 2400, 3800) times the boss's own `hpMult`, final numbers that `leg.hpMult` (RUN-4) doesn't touch. Set with bot runs so the bot wins about half its fights or a little more; Poseidon, the hardest on purpose, only about a third. With the longer clock of 0.9.5 it wins about 8 in 10 of all fights (2026-12-25). (Fort Barnacle has 24000.)
- **WHIRL-12** The arena lasts `whirl.fightSec` (105) play seconds at most (pickers and reveals don't count), with the time left on screen. When it runs out, the fight is lost. (The owner, 2026-12-25; it was 75. Without a limit, a weak ship could be stuck there for ever.)
- **WHIRL-13** Weapons and crew work as usual, except that the Storm Parrot's gem gathering (EVO-8) waits like the sea, and nothing repairs the hull in the arena, so a whirlpool is not a free repair stop. Minions drop nothing, so a lost fight really gives nothing.

#### Winning, losing and going back

- **WHIRL-14** **Win:** the boss sinks. This does not win the run: RUN-5 and the BOSS rules are for the last boss only. The ship gets the whole hoard (a crate in it comes as a health pack, HEAL-5), `whirl.bossGems` (5) large gems, `whirl.bossGold` (30) gold in coins, which counts as earned at sea (GOLD-2), and `whirl.bossChests` (1) chest. It all bursts out where the boss sank, lies there `whirl.lootWaitSec` (1), then flies to the ship. A banner says what was won. Chests follow the usual rules, so they can evolve a weapon from leg 2 (EVO-2). If the boss and the ship reach 0 on the same tick, it is a win.
- **WHIRL-15** **Lose:** hull reaches 0 in the arena, or time runs out. The run does not end (an exception to RUN-6). The hoard is gone, and the boss gives nothing.
- **WHIRL-16** Either way, the ship has the hull it had when it fell in as soon as the fight ends, and comes back up where it fell in. After a win, repairs from the loot (the hoard, the chest and any level-up) are added to that. So a loss costs only the hoard, and a win never leaves you worse off.
- **WHIRL-17** Coming back up, the whirlpool is gone, foes within `whirl.clearPx` (80) are pushed out to that distance, and nothing can hurt the ship for `whirl.safeSec` (2). A Crab Nest stays on its island. Then the sea carries on.
- **WHIRL-18** Quit run in the arena ends the run as usual (RUN-7).
- **WHIRL-19** Time, place and boss come from their own random stream, **whirl**, made like the others (DET-3), so adding whirlpools doesn't change what the other streams give (DET-4).
- **WHIRL-20** **The calm after a fight** (the owner, 2026-12-23): the ship stays in the arena `whirl.winSec` (6) play seconds after a win or `whirl.loseSec` (3) after a loss. The foes, shots and red water are gone, nothing can hurt it, and the sea still waits (WHIRL-9). The words count down: "Back to sea in 6". It never ends before all the loot is aboard and every chest and level-up from it is done.

#### The first boss: the Kraken

From Maggie's page: arms rise around you, each with a shadow first; sink the arms to bring up the head.

- **KRAK-1** The head stays under and can't be hurt while arms are up. Arms rise in sets of 3, 4 and 5 by leg and can be hit the whole time they are up. Each set's hit points, shared evenly between its arms, are 15% of `whirl.bossHp`. Each arm shows as a red circle for 1 second before it breaks the surface and can be hit; the first set waits 2 seconds more before striking. They are extra: sinking arms takes nothing off the head, whose hit points are `whirl.bossHp`.
- **KRAK-2** **Slam:** a long shadow shows for 1 second, then the arm comes down along it. The arm then lies still for 1.5 seconds, which is the safe time to sail close. An arm strikes only when the ship is in its reach.
- **KRAK-3** **Sweep** (from leg 2): an arc lights up for 1.2 seconds, then an arm swings through it. Every third strike of an arm is a sweep.
- **KRAK-4** When a set is sunk the water shows a red circle for 1 second where the head will come up, then it is up for 8 seconds and takes damage. Then the next set rises. The Kraken is sunk when the head's hit points are gone.
- **KRAK-5** **Ink** (leg 3): while the head is up it spits 3 dark patches that slow the ship like seaweed (TERR-3).

#### The second boss: the Ghost Admiral (0.4.4)

The owner's pick from the ideas page: "a giant Ghost Ship that fades out, then comes back with ghost boats". It uses the whirlpool as it is (WHIRL-9 to WHIRL-18). Every hit it does grows by leg (`damageMult`), as the Kraken's do.

- **ADM-1** It can be drawn from leg 2 on. WHIRL-10 never repeats a boss while another is left, so a player who always sails in meets a new boss on every leg.
- **ADM-2** **Fade:** it is solid for 9 seconds, then faded for 2. Faded, it can't be hit and hurts nobody. For the last second a red circle shows where it comes back, at least 60 px from the ship; being in the circle when it does costs one hit.
- **ADM-3** While solid it sails slowly round the arena, 78 px from the middle, and lies still while it aims. It makes one strike at a time, the first 3 seconds in (once the banner has gone). Its two strikes take turns, and it starts only a strike it can finish before it fades. Touching it hurts, as with any foe.
- **ADM-4** **Broadside:** three lanes side by side light up for 1.2 seconds from the ghost to the ring, the middle one through the ship, with room for a ship between them. Then all three fire. Only one of them can hit.
- **ADM-5** **Shells:** four red circles, one every half second, each where the ship is when it shows. Each lands after 1 second, so keep moving.
- **ADM-6** **Ghost boats:** each time it comes back, 2 small boats come with it (3 on leg 3) on the far side from the ship; bubbles show where. They sail straight at the ship and drop nothing (WHIRL-13). There are never more than 4. Each has 2% of the ghost's hit points.
- **ADM-7** **Ram** (leg 3): every second time it comes back, a lane lights up across the whole arena through the ship for 1.2 seconds in place of the circle. It charges down that lane, touching the ship once at most, then lies still and harmless for 2 seconds: the time to hit it.
- **ADM-8** The ring holds it and its boats in. Data checks: the slowest ship can get out of every strike from where the warning finds it, also beside the ring, and a ship that stays still is hit.
- **ADM-9** Its hit points are `whirl.bossHp` × 1.2, because it can be hit most of the time, unlike the Kraken's head. It sinks when they are gone, and the boats go with it.

#### The third boss: Davy Jones (0.6.0)

The owner's idea: "Davy Jones" ("Poseidon, Leviathan, Davy Jones, a skeleton ship or crew with minions, a giant mermaid, a giant squid, a larger sea serpent"), and captain level 16's prize. From here on, a boss takes its strikes in turn from a list for the leg (`order`), starts the first 3 seconds in (once the banner has gone) and rests a moment after each (`restSec`). Every hit grows by leg (`damageMult`).

- **DAVY-1** He can be drawn from leg 2 on, once the captain has reached level 16 (CPT-4). His hit points are `whirl.bossHp` × 1.5. He sinks when they are gone, and his sailors go with him.
- **DAVY-2** Between strikes he wades slowly toward the ship, and stops 60 px short of it. Touching him hurts, as with any foe.
- **DAVY-3** **Anchor chains:** two lanes cross on the ship, right across the arena, for 1.2 seconds, then both strike. The four quarters between them are safe. On leg 2 a second cross follows, turned by an eighth, where the ship is by then; on leg 3 a third.
- **DAVY-4** **The Locker:** a red circle, 62 px, shows round him for 2.8 seconds, and all that time the water draws the ship to him at 40 px a second (the slowest ship sails 70). Then it slams shut.
- **DAVY-5** **Dive:** he sinks for 1.8 seconds, out of reach and harmless. Then a red circle shows on the ship for 1.3 seconds: he comes up there. After that he lies open and harmless for 2 seconds: the time to hit him.
- **DAVY-6** **Drowned sailors:** 2 come up with him (3 on leg 3) on the far side of the arena; bubbles show where. They swim straight at the ship and drop nothing (WHIRL-13). There are never more than 4. Each has 2% of his hit points.
- **DAVY-7** The ring holds him and his sailors in. Data check, as ADM-8: the slowest ship gets out of every strike from where the warning finds it, also beside the ring, and one that stays still is hit. A ship that is already within about 40 px of him when the Locker opens can be drawn into touching him, but can always get clear of the slam.

#### The fourth boss: the Giant Squid (0.6.1)

The owner's idea: "a giant squid". Its trick is speed. It takes its strikes in turn, like Davy Jones (DAVY rules, introduction).

- **SQUID-1** It can be drawn on any leg, for every captain. Its hit points are `whirl.bossHp` × 2, because it can be hit all the time.
- **SQUID-2** Between strikes it swims round the arena, 70 px from the middle.
- **SQUID-3** **Lash:** a slice lights up from the squid toward the ship for 1.1 seconds, and another follows 0.7 seconds later where the ship is by then (a third on leg 3).
- **SQUID-4** **Ink** (from leg 2): five blots land round the ship. Ink slows it like seaweed for 5 seconds (as KRAK-5) and does no harm. A jet always comes next.
- **SQUID-5** **Jet:** a lane lights up from the squid through the ship to the ring for 1.2 seconds. Then it shoots down that lane, touching the ship once at most and leaving a trail of ink for 4 seconds, and lies winded and harmless for 1.4 seconds: the time to hit it.
- **SQUID-6** The ring holds it in. Data check, as ADM-8: the slowest ship gets out of every strike, also beside the ring and in ink, and one that stays still is hit.

#### The fifth boss: the Leviathan (0.6.2)

The owner's idea: "Leviathan" and "a larger sea serpent", as one boss. Its trick is its long body. It takes its strikes in turn, like Davy Jones (DAVY rules, introduction).

- **LEV-1** It can be drawn from leg 2 on, for every captain. Its hit points are `whirl.bossHp` × 2.
- **LEV-2** **The body:** 6 coils and a tail follow its head, going exactly where the head has been, 20 px apart. Between strikes it swims round the arena, 80 px from the middle. A coil passes half of what hits it on to the Leviathan and never sinks on its own. Touching it hurts, but touching several coils at once is one touch. While its head is harmless, so is its body.
- **LEV-3** **Lunge:** a lane lights up from its head through the ship to the ring for 1.2 seconds. Then it shoots down that lane, body and all, and lies open and harmless for 1.6 seconds: the time to hit it.
- **LEV-4** **Thrash:** red circles show round its head and every other coil for 1.3 seconds, then all of them break at once. Far from its body is safe.
- **LEV-5** **Coil:** a red circle, 58 px, shows on the ship for 1.5 seconds (the owner, 2026-12-25; it was 2.4) while the Leviathan circles it under water, out of reach and harmless. When the circle is full, it squeezes: a ship still inside is hit.
- **LEV-6** The ring holds it in. Data check, as ADM-8: the slowest ship gets out of every strike from where the warning finds it, also beside the ring, and one that stays still in its reach is hit.

#### The sixth boss: the Skeleton Ship (0.6.3)

The owner's idea: "a skeleton ship or crew with minions". Its trick is its crew. It takes its strikes in turn, like Davy Jones (DAVY rules, introduction).

- **BONE-1** It can be drawn from leg 2 on, for every captain. Its hit points are `whirl.bossHp` × 1.2: the mending does the rest.
- **BONE-2** Between strikes it sails slowly round the arena, 74 px from the middle.
- **BONE-3** **Crew:** 3 bone boats come up (4 on leg 3) on the far side of the arena; bubbles show where for 1 second. They row straight at the ship and drop nothing (WHIRL-13). There are never more than 6. Each has 3% of the ship's hit points.
- **BONE-4** **Mending:** for 3 seconds sparks run from every boat afloat to the ship, and each boat gives it back 3% of its hit points, never past full. With no boats left it skips this, so sink the crew first.
- **BONE-5** **Bones:** 5 lanes (7 on leg 3) fan out from it, 30° apart, the middle one through the ship, for 1.3 seconds, with room for a ship between them from about 60 px away. Then all of them fire. Closer in the lanes run together, and more than one can hit.
- **BONE-6** **Skulls:** three salvos, 0.7 seconds apart, of 4 red circles each (5 on leg 3): one where the ship is, the others anywhere in the arena. Each lands after 1.2 seconds.
- **BONE-7** The ring holds it and its crew in. Data check, as ADM-8: the slowest ship gets out of every strike from where the warning finds it, also beside the ring, and one that stays still is hit.

#### The seventh boss: the Giant Mermaid (0.6.4)

The owner's idea: "a giant mermaid". Her trick is her song. She takes her strikes in turn, like Davy Jones (DAVY rules, introduction).

- **MERM-1** She can be drawn on every leg, for every captain. Her hit points are `whirl.bossHp` × 1.5.
- **MERM-2** Between strikes she swims slowly round the arena, 45 px from the middle.
- **MERM-3** **Song:** 2 notes (3 on leg 2, 4 on leg 3), one after another. Each turns the whole arena red for 1.7 seconds but for one quiet slice, 70 degrees wide, on one side of the ship or the other. The slice's edge is always 30 px from the ship, so it is as far to sail from close by as from across the arena. Then the red water hits. After the last note she is out of breath and harmless for 1.8 seconds: the time to hit her.
- **MERM-4** **Tail:** a row of splashes (3 rows from leg 2 on, 45 degrees apart) runs out from her to the ring, the middle row through where the ship was. Each shows as a red circle for 1.1 seconds.
- **MERM-5** **Bubbles:** 2 bubbles (3 on leg 2, 4 on leg 3) come up on the far side of the arena; rings show where for 1 second. They drift after the ship and drop nothing (WHIRL-13). One that touches the ship hurts it once and pops. There are never more than 6. Each has 2.5% of her hit points.
- **MERM-6** The ring holds her and her bubbles in. Data check, as ADM-8: the slowest ship gets out of every strike from where the warning finds it, also beside the ring, and out of all of leg 3's notes in a row; one that stays still is hit.

#### The eighth boss: Poseidon (0.6.5)

The owner's idea: "Poseidon", planned as the hardest. His trick is that he grows angry. He takes his strikes in turn, like Davy Jones (DAVY rules, introduction).

- **POS-1** He can be drawn on leg 3 only, for every captain. His hit points are `whirl.bossHp` × 2.
- **POS-2** Between strikes he moves round the arena, 50 px from the middle.
- **POS-3** **Tide:** the whole arena turns red for 1.8 seconds but for one open lane right across it, 50 px wide. Its edge is always 28 px from the ship, and it is never against the ring. Then both walls of water crash down. When angry he does it twice, the second lane turned 60 to 120 degrees. After it he is spent and harmless for 1.8 seconds: the time to hit him.
- **POS-4** **Trident:** three lanes, 28 degrees apart, the middle one through the ship, for 1.2 seconds. Close to him they run together, and more than one can hit. He throws 2 times, 3 when angry, and aims anew each time; the next shows as the last one lands.
- **POS-5** **Storm:** 3 rounds of lightning, 4 when angry, 0.7 seconds apart: 6 red circles a round, one where the ship is, the others anywhere in the arena. Each is struck after 1.1 seconds.
- **POS-6** **Tritons:** 3 come up on the far side of the arena; bubbles show where for 1 second. They swim straight at the ship and drop nothing (WHIRL-13). There are never more than 6. Each has 2% of his hit points.
- **POS-7** **Anger:** once he is down to 60% of his hit points, he grows angry as soon as his strike is over: the words say so for 1.5 seconds, and from then on his strikes are longer (above) and his rests half as long (0.5 seconds).
- **POS-8** The ring holds him and his tritons in. Data check, as ADM-8: the slowest ship gets out of every strike from where the warning finds it, also beside the ring, and out of all his angry tides, throws and lightning in a row; one that stays still is hit.

### Balance pass 2 (2026-12-22)

Done with all the content in. What was tried and measured is in `docs/PLAYTESTS.md`; the reasons are in `docs/DECISIONS.md`. Still to judge with people, not the bot: the Swivel Gun and Ram Battery (the bot never aims the bow).

## Balance targets (for Petrel's tuning, not rules)

From Maggie's design curve; spawn rates are tuned to hit these, not the other way round.

- Level 6 by about 1:00, level 15 by the end of leg 1, level 25 by the end of leg 2, about level 30 at the boss.
- About 100 to 150 gold at the first port.
- About 80 to 110 doubloons for an average run in the Sloop (was 50 to 70, set before the whirlpool hoards, the Bounty Captain, ship levels and the bigger ships; balance pass 3), so the first Shipyard rank comes after one run and the Brigantine after about two.
- The bot with 0 Shipyard ranks wins 35% to 55% in the Sloop, 55% to 60% in the Brigantine and 60% to 65% in the Frigate. Ships that cost more than the Frigate may win up to about 75%.
- An evolution in 30% to 50% of the plain bot's runs, and a fair chance at the boss without one.
- The wider 420 × 195 view (DET-6; 360 × 165 until 1.4.30) changes play: Deck Cannons' 140 range falls short of the view's 210 half-width, the spawn ring moves out from 204 to 244 px to the side, and the Mortar covers more sea. Ranges were not retuned; Petrel checks that level 6 still comes at about 1:00 with the new view.
- The bot sinks the boss in some seeds but not all, and no seed gets stuck (a run that never ends, a picker with no cards, NaN positions, a full pool).

### The Bounty Captain (0.4.9)

The owner agreed on 2026-12-23: "A named pirate with a price on their head. Sink them before they sail away and win doubloons. Once a run."

- **BNTY-1** Once the player is captain level 8 (CPT-4), one comes each run, on one of `bounty.legs` (1 or 2, each as likely), at a leg time from `bounty.fromSec` (120) to `bounty.toSec` for the leg (150, 200). The leg, time, direction and name (from `bounty.names`) come from a random stream of their own, **bounty** (DET-3).
- **BNTY-2** They appear `bounty.distPx` (250) from the ship, just out of sight, whatever the caps say (CAP-5), in a brigantine with red sails. Their hit points grow with the leg (RUN-4). A whirlpool can pull them but not swallow them.
- **BNTY-3** They keep about `holdRangePx` (100) away and fire `shotCount` (3) cannonballs in a fan at the ship every `shotSec` (2.5).
- **BNTY-4** After `bounty.staySec` (45) of the leg's time they turn and flee at `fleeSpeedPxPerSec` (130) or `fleeOverShip` (1.25) times the ship's speed if that is more, so no ship keeps up, and are gone once `escapePx` (300) away, or as soon as they are too far off to come back (FOE-6), or when the storm takes them.
- **BNTY-5** Sinking them wins `bounty.reward` (25) doubloons, added to what the run earns (META-1), not multiplied by a win, and kept if the run is lost or quit. They drop a large gem and 10 gold too.
- **BNTY-6** A banner says who has come and what for, and how it ended. While they are here, their name, health and the seconds left show at the top, and the arrow points to them when they are off screen (unless it is pointing to the buoy or a whirlpool).

### Wild seas (0.5.2, 0.5.3)

The owner's idea: "A rogue wave that covers part of the map and hits you or enemies: massive damage, but it never sinks you outright. A tornado over the water that spins enemies around and damages both sides. Spiky rocks that hurt both sides, have a health bar, last only so long and can be shot apart." The round grey rocks and the islands (TERR-4) still hurt nobody.

- **WILD-1** Every leg has its rogue waves and spiky rocks, and leg 3 its tornadoes too (WILD-8), at every captain level (the owner, 2026-12-28; it was 10), while its waves of foes last: none in a storm, an arena or the last fight (rocks already up when a storm comes stay their time). Times, places and directions are drawn at the start of the leg from a random stream of their own, **wild** (DET-3). The Open Sea has its own times (OSEA-17 to OSEA-19).
- **WILD-2** The rogue wave: the first shows between `hazards.wave.fromSec` (45) and `jitterSec` (25) later, and there is one more every `everySec` (70), as long as it is over before the leg is. Its path lies across the ship's place at that moment, `widePx` (120) wide and `lengthPx` (520) long, and shows in red for `warnSec` (3) before the wave rolls down it at `speedPxPerSec` (150). The slowest ship can get out in time (a data check).
- **WILD-3** The wave hits everything in its path once. The ship loses `shipShare` (45%) of its most hull (less the Iron Figurehead's cut, CREW-7), but the wave never takes it below `keepShare` (10%) of its most hull, so it can't sink a ship. Foes lose `foeDamage` (130) times `leg.hpMult`, and one it sinks leaves its drops and counts as sunk. A Snapper Turtle's shell doesn't stop it (FOE-23 is about your weapons). It rolls over rocks and islands, and misses what is under water, faded, in the air or on land (a Crab Nest).
- **WILD-4** Spiky rocks: `hazards.rocks.count` (1, 2, 3 by leg) at a time, the first between `fromSec` (25) and `jitterSec` (12) later, then every `everySec` (40), whatever the caps say (CAP-5). They come up spread round the ship, `minDistPx` to `maxDistPx` (75 to 130) away and clear of rocks and islands (TERR-6). The water boils there for `riseSec` (1.5) first, and nothing can hit them or be hurt by them until they are up.
- **WILD-5** They stop every ship, the Flying Dutchman too, and every foe afloat; one that touches them is hurt every `hitSec` (0.5): the ship by `shipDamage` (8, a hit like any other), foes by `foeDamage` (14) times `leg.hpMult`. Gulls, faded ghosts and diving mermaids pass.
- **WILD-6** They have `hazards.spikyRock.hp` (70) hit points times `leg.hpMult`, shown in a bar over them, and every weapon aims at them like at a foe, but a harpoon can't drag them and a whirlpool can't draw them in. Shot apart, or `staySec` (25) after they came up, they are gone: no drops, no XP, and they aren't a sunk foe.
- **WILD-7** They are violet spears with red tips, so nobody takes them for the harmless rocks. A banner tells of each leg's first rogue wave (on the Open Sea every one, OSEA-17) and first tornado, and of the run's first spiky rocks.
- **WILD-8** The tornado comes from leg `hazards.tornado.fromLeg` (3) on (the owner, 2026-12-28). The first forms between `hazards.tornado.fromSec` (75) and `jitterSec` (30) later, and one more `everySec` (110) after that if it would be gone before the leg ends: two on leg 3. It forms `distPx` (130) from the ship and does nothing for `formSec` (2). Then it wanders for `staySec` (18) at `speedPxPerSec` (28), setting off toward the ship or up to `aimDeg` (35) to one side, along a bend of at most `turnDegPerSec` (14). Rocks and islands don't stop it.
- **WILD-9** Foes within `reachPx` (72) are carried round it at up to `foeSpinPxPerSec` (150) and in at up to `foePullPxPerSec` (45), on top of their own way: most at its core, `corePx` (15), down to nothing at the end of its reach. The ship is carried too, at up to `shipSpinPxPerSec` (24) and `shipPullPxPerSec` (16), slowly enough that every ship gets out from its very middle within 2.5 seconds holding any one direction, whichever way the tornado goes, in open water (seaweed slows the way out, TERR-3). Spiky rocks, gulls, Crab Nests and what is under water or faded stay out of it, and it carries nothing into a rock or island.
- **WILD-10** What touches its core is hurt every `hitSec` (0.5): the ship by `shipDamage` (7, a hit like any other), foes by `foeDamage` (16) times `leg.hpMult`, with their drops as in WILD-3.

## The cave, on foot (0.7.0; 25 levels since 0.7.2; swords and gear since 0.7.3; special levels and more foes since 0.7.4; a boss since 0.7.5; saved since 0.8.0)

From the owner's idea of 2026-12-22, with Corvin's picks. The owner played the five-level test and asked for 25 levels, more layouts, Fire on the left, and health packs and snake meat (2026-12-23). They then chose swords and gear, special levels, a boss and saving from Corvin's list, with "Sword restarts every run".

- **CAVE-1** The cave on the start island (ISLE-3) opens it (in 0.7.0 a button on the title); it can't be opened during a run. You choose one of three guns (CAVE-8) and climb down to level 1 of `cave.levels` (25), or to a lower start (CAVE-22). It earns no captain XP and isn't counted as a run.
- **CAVE-2** The pirate walks where the thumb pad or the keys point, at `foot.speedPxPerSec` (72) at full strength, stops at walls and at things to smash, and slides along them.
- **CAVE-3** Each level is dug from the trip's seed, and every trip gets a new one: a size within `cave.size`, a layout (CAVE-14) in which every spot can be reached, things to smash (`cave.smash`), foes (`cave.foeCount`, more of them lower down) at least `cave.foeGapTiles` (7) steps from where you arrive, and a chest far from there.
- **CAVE-4** You have `cave.health` (60). After a hit nothing hurts you for `cave.safeSec` (0.8) seconds, nor as you arrive on a level. At 0 the trip is lost.
- **CAVE-5** The sword swings by itself, every `everySec` of the sword you hold (CAVE-15) at most, at the nearest foe in reach on any side, or at a thing to smash in front of you. It hits everything in its arc and pushes foes back. It doesn't reach through walls.
- **CAVE-6** The way down is hidden. From the fifth thing smashed or foe beaten on a level (`cave.way.least`) each one may uncover it: `cave.way.pct` (5)% at first and `cave.way.pctEach` (4) more each time. The last one always does. It is a ladder or a hole, never on spikes or a weapon, and a button takes you down. On a boss's level only beating the boss uncovers it (CAVE-30), on level 25 too (CAVE-37).
- **CAVE-7** `cave.way.holePct` (20)% of the ways are holes. A hole drops you 2 or 3 levels (`cave.way.holeFalls`), never past a boss's level (CAVE-30), and hurts `cave.way.fallDamage` (5) a level, but never kills. One level above a boss it is always a ladder.
- **CAVE-8** Fire, at the bottom left with the ladder's button beside it, shoots the gun at the nearest foe in sight and in range, or straight ahead. It starts with `cave.shotsStart` (6) shots and holds `cave.shotsMax` (10). Swivel Gun: a heavy ball through two foes. Grapeshot: a fan of six pellets. Powder Keg: a thrown keg that blows up foes and things to smash around it, never you. The gun hits harder lower down, in step with the foes' health.
- **CAVE-9** Foes sleep until you are `cave.wakeTiles` (8) steps away or hit them. Crabs scuttle and rest; slimes hop and split into two slimelets; snakes strike in a line; skeletons throw bones. A strike or a throw shows on the floor first, and goes where you were when it showed. Lower down foes take more hits (`cave.foeHp`) and hurt more (`cave.foeHurt`).
- **CAVE-10** Smashed things and beaten foes may drop gold, a health pack (`cave.heals.pack`, 20) or powder (`cave.powderShots`, 2 shots). A snake may drop meat (`cave.heals.meat`, 12) in place of the pack, about 1 time in 3. A smashed thing may also drop bread (as good as meat) or a bomb, and a foe a bomb. Often nothing drops, except in a treasure room. Drops fly to you when you are near; what you can't use or carry waits.
- **CAVE-11** A chest opens as you touch it. Above the bottom it holds a sword when one is due (CAVE-15); if not, a piece of gear (CAVE-16) or `cave.chest.maxHealth` (15) more health (and heals twice that). At the bottom it stays locked until the boss is beaten (CAVE-19), and holds the treasure: `cave.treasureGold` (500) gold for a trip from level 1, and less for one that started lower, by the levels it came down (400, 300, 200, 100). A hole skips the chests of the levels it drops past.
- **CAVE-12** The ladder you arrived by takes you out, on every level, after a question. What you keep is CAVE-21.
- **CAVE-13** The place changes every `cave.bandLevels` (5) levels, with its own look and mix of foes (`cave.bands`): the Sandy Caves, the Mossy Grotto, the Crypt, the Crystal Halls and the Fire Deep. Its name shows as you arrive, on foot or by a fall.
- **CAVE-14** A level is laid out in one of eight ways (`cave.layouts`): a cavern, joined rooms, winding tunnels, a pillared hall, a ring about a chamber, a block of cells, a river bed, or a great room with four arms. Each one is random too. A trip goes through all eight in a random order before any comes back, and never has the same one on two neighbouring levels (a fall down a hole can still land in the layout you left).
- **CAVE-15** There are three swords (`cave.swords`): the Rusty Cutlass, the Steel Sabre from level 10 and the Kraken's Tooth from level 20. Every trip starts with the Rusty Cutlass. A better one waits in the first chest you open on its level or below, so a hole can't make you miss it. Each has its own damage, reach, speed and look, and you see it in the pirate's hand, resting and swinging.
- **CAVE-16** The other chests may hold gear, for the rest of the trip: boots (8% faster), a coat (hits hurt 12% less), a powder pouch (4 more shots, and a full gun) or a lucky charm (drops come 15% more often, but never more than `cave.mostDropPct`, 90%, of the time). You can find each up to 3 times. The pause screen and the results list what you have.
- **CAVE-17** Each place has special levels (`cave.special`), on a different level each, never the place's first level nor its last, where the boss is. One is infested: half as many foes again, and only beating every foe uncovers the way down; the level's name says how many are left. One is dark: you see only as far as your lantern, a warning mark and a thrown bone still show, and gold is doubled. About 1 place in 3 also has a treasure room: no foes, more to smash, and most of it drops something, with gold doubled. A message says so as you arrive.
- **CAVE-18** Each place has a foe of its own, and some turn up again lower down. Bats (Sandy Caves) flutter over things to smash. Puffcaps (Mossy Grotto) stand still and burst in a ring. Ghosts (Crypt) drift through walls. Crystal golems (Crystal Halls) are slow and slam the ground in a wider ring. Fire slimes (Fire Deep) leave a fire where they land for `flame.sec` (1.8) seconds. A ring shows on the floor first: be outside it when it bursts. Rocks and walls stop a ring. Puffcaps and golems can't be pushed. The sword reaches a ghost inside a wall; a shot doesn't, but a keg's blast does.
- **CAVE-19** The bottom level is one great round hall with `cave.lair.foeCount` (5) foes, and Cinderbones, a burning captain, asleep by the treasure. It wakes when you come near, and its health shows at the top. It walks at you, crushes rocks in its way, and does one of three things, never the same one three times running. Each shows on the floor first: a charge in a line, which leaves it dazed for 1.4 seconds; a slam in a ring, which leaves fire on the floor (you can always walk out of it with 0.3 seconds or more to spare, and it never slams at someone shut in against a wall); or a fan of five bones. With less than 45% health left it rests less and throws eight. At 66% and 33% it calls three bats. It can't be pushed, and a gun does it half damage. Beat it and its bats go, gold and two health packs drop, and the chest opens. You can climb out without fighting it.
- **CAVE-20** The cave opens at captain level 3 (CPT-4; the owner, 2026-12-25; it was 5, 10 and 20 before that). When a run reaches that level, a card pops up over its results: "The caves are open!", with "Go ashore" and "Later". A captain who has the caves without that card, below level `captain.cavesCardBelow` (5, where they opened before) and never yet in them, gets it on the title. Each phone shows it once. Until then a board hangs across its mouth on the island and says so, and so does its button, which opens the Voyage log.
- **CAVE-21** When a trip ends its gold is banked as doubloons, `meta.goldPerDoubloon` (10) gold each, rounded down. Climb out and all the gold counts; lose or give up and `cave.keepPct` (50)% of it does. The save also counts the treasures brought out and the deepest level reached, and keeps the relics (CAVE-36) and the best of the latest cave of the day (CAVE-38). A test trip (`?cave`, `?god` or `?auto`) saves nothing.
- **CAVE-22** Reaching a level opens every place down to it as a start: levels 1, 6, 11, 16 and 21. A trip still starts with the Rusty Cutlass. For each place passed over it gets `cave.startPrizes` (2) prizes from the chests' mix (CAVE-11), and if a better sword is due (CAVE-15), the first chest is a few steps from the ladder.
- **CAVE-23** A trip is kept on the phone as each level begins. "Stop for now" on the pause screen, or closing the game, leaves it there, and the start screen offers to go on from the start of that level, with everything as it was. A new trip ends the kept one as if you had given up (CAVE-21). There is one kept trip; a damaged one, or one from a newer version of the game, is dropped. One kept by 0.8.1 goes on, with a fresh bag, and so do those kept by 0.8.2 to 0.8.5, though after an update its level may be dug a little differently.
- **CAVE-24** Other kinds of weapon (`cave.arms`). In each place an axe or a pike lies on one level, never its last, and "Take" swaps it for what you hold. An axe is slow, but hits hard and wide. A pike reaches far, straight ahead. Each is as strong as your sword would be: a better sword in a chest (CAVE-15) makes it a Steel or a Kraken one. Every trip starts with the Rusty Cutlass.
- **CAVE-25** From level 3 down there are short rows of spikes in the floor (`cave.traps`), never close to the ladder, in a treasure room or on a boss's level. They are down for 1.7 seconds, show their tips for 0.6 and are up for 0.7. They hurt you, and foes that walk, only while they are up. The tips show in the dark too.
- **CAVE-26** On about 1 level in 4 a wall has a crack in it. Hit it with your weapon, the gun or a bomb and it falls in: behind it is a small room with a gem, three lots of gold, and ore, a bomb or a health pack. It doesn't count towards the way down (CAVE-6), and nothing says it is there.
- **CAVE-27** Some rocks are veins (`cave.veins`), more of them lower down. Ore: every `cave.sharpen.ore` (5) pieces sharpen your weapon for the rest of the trip, `cave.sharpen.pct` (6)% more damage each time, 5 times at most. A gem is worth `cave.gemGold` (4) coins of that level. A vein always drops what is in it.
- **CAVE-28** You carry bombs as well as the gun: `cave.bombs.start` (2) at first and `cave.bombs.most` (5) at most. "Bomb" puts one down where you stand. Its ring shows for 1.1 seconds, then it hits foes, things to smash and cracked walls in it, never you.
- **CAVE-29** Meat and bread found at full health go in the bag, `cave.food.most` (3) at most. "Eat" heals 12 each, whenever you are hurt.
- **CAVE-30** A boss for every place (`cave.bosses`): Old Pincers on level 5, the Puffcap King on 10, the Bone Bosun on 15 and Shatterhorn on 20, with Cinderbones at the bottom (CAVE-19). Each sleeps by a locked chest in a round hall (`cave.den`) with a few foes. Each has two or three moves out of a charge, a slam and a throw, all shown on the floor first. The King's slam leaves spores for a while. The King and Shatterhorn throw all round: stand between the lines. Only beating the boss uncovers the way down, and no hole drops you past one. Beaten, it drops gold, health packs and two meals, and its chest opens. You can climb out without fighting it.
- **CAVE-31** A trader (`cave.spots.trader`) sits in about 2 places in 3, on one level of it, never level 1 nor a boss's. "Trade" shows three different wares (`cave.wares`) for the gold of this trip: a bomb, bread for the bag, powder that fills your gun, a whetstone that sharpens your weapon once, or a piece of gear. Prices are times a coin's gold on that level. You can't buy what you have no room for. The game waits while you choose.
- **CAVE-32** An old shrine (`cave.spots.shrine`) stands in a little over half the places, only on an ordinary level. It offers one deal (`cave.deals`), to take or leave, for this level only. The Greedy Idol doubles the gold, but foes and spikes hurt half as much again. The Silent Idol makes your blade hit half as hard again, but your gun won't fire. The Hungry Idol shows the way down at once, for a quarter of the health you have.
- **CAVE-33** From level 3 about 1 level in 8 has a chest that bites (`cave.mimic`), never an infested one, a treasure room or a boss's. It looks like any chest, drawn the same and without a shadow (1.4.26), but its eyes peep out every few seconds. Your sword and gun don't aim at it until it wakes, a step away from you, and it can't hurt you for its first 0.6 seconds. A bomb wakes it from afar. Beaten, it nearly always drops a gem. The way down never waits for one you haven't found.
- **CAVE-34** From level 2 about 1 level in 7 has a monkey (`cave.thief`), never an infested one, a treasure room or a boss's. It never hurts you. If it gets to you it takes 25% of your gold, at most 15 times a coin's gold on that level, and runs for the far side. You are a little faster than it is. Beat it within 11 seconds and it drops double what it took; after that it is gone with it.
- **CAVE-35** Your parrot comes along (`cave.parrot`). It fetches what lies within 120 pixels of you, one thing at a time, over walls and rocks too, but only what you can use now. It lets a thing lie for a moment first. Its light lets you see 20 pixels further on a dark level. Nothing can hurt it.
- **CAVE-36** Twelve relics (`cave.relics`) wait for the museum on the start island: two for each place and two for the Deep Below (CAVE-37). A place has one on 45% of trips (`cave.relic.pct`), never on its boss's level, and only one you don't have yet. Walk over it and it is yours for good, however the trip ends; the parrot leaves it for you. It is saved the moment you pick it up, so stopping, closing the game or starting a new trip never loses it, and that level has no second one if you go on with the trip. The museum shows those you found, and where the others lie.
- **CAVE-37** Beating Cinderbones also opens a way down from level 25, into the Deep Below (`cave.deep`). It has no bottom. You can climb out with the treasure, or go on and risk half of it (CAVE-21). Every five levels look like another place, and any foe can turn up. On every fifth level a boss guards the way, in the same order as above. Levels stop getting bigger and fuller at level 35, and a coin is worth no more than on level 25, but each level below 25 makes foes 10% stronger on top of what every level adds. A trip still starts at level 21 at the lowest, and there is only one treasure.
- **CAVE-38** "Today's cave" on the start screen is the cave of the day: the same levels, foes and loot for everyone, from the date on the phone. It always starts at level 1, and you still choose your gun. You can play it as often as you like. The phone keeps your best of the day, the deepest level and then the gold, and the results name the day, so the family can compare. Only which relic lies there depends on your museum.
- **CAVE-39** About half of all places have a puzzle (`cave.puzzle`): a barred door in a wall, with a vault behind it. It is never on the first level, nor on a dark, an infested or a boss's level, and never in the way: you can always go on without it. Walk up to the door and it tells you what it wants. Either three levers, marked sun, moon and star, pulled in the order the door shows; a wrong one makes them all spring back. Or two stones (one, where there is no room for two), each to be pushed onto a plate: lean on a stone and it moves a tile at a time. It won't go onto a ladder, a way down, a chest, spikes, a relic, a weapon, a trader, a shrine, the rails or the raft's landing, nor where anyone stands; loose loot doesn't stop it. On its plate it sinks into the floor. One left alone for 6 seconds slides back to where it was, so it can never get stuck or shut you in. The vault holds a prize as from a chest, a gem and some gold.
- **CAVE-40** More than half of all places have one level that is a place of its own (`cave.sites`): a wrecked ship, a lake or a mine. It is never the first level, a boss's level or a special one (CAVE-17), and you can always go on without the raft or the cart. The wrecked ship comes from level 6 on: cabins full of crates, more skeletons, ghosts, crabs and bats, and 1.5 times the gold.
- **CAVE-41** The lake has an island with a prize as from a chest and 2 gems, which the parrot leaves to you. Nobody walks on the water, but shots, bats and ghosts cross it. A raft waits at the shore: "Take the raft", steer it with your thumb, and "Step ashore" wherever there is land beside it. The raft stays where you leave it. What a foe drops over the water lands by you, or on the shore nearest you if you are on the raft.
- **CAVE-42** The mine has rails with a cart. "Ride the cart" takes you to the other end, along 6 coins, and back again if you like. It runs down each foe in its way once a ride (40 damage), and nothing hurts or robs you in it.
- **CAVE-43** A foe that takes a hit and lives shows a small health bar over it from then on (as FOE-26, also in a crowd). A boss has its own at the top.

## The start island (0.7.1)

The owner's idea of 2026-12-22: start the game on an island as a little pirate, choose a ship and gear there, then launch.

- **ISLE-1** "Go ashore" on the title opens the island; "Title" goes back. It can't be opened during a run. "Set sail", "Ships" and "Shipyard" on the title still work at once, for anyone in a hurry.
- **ISLE-2** The pirate walks as in the cave (CAVE-2), on the beach and the pier, never into the sea, a building or a palm. A building stops them before its front wall, its sides and its roof, so nobody walks over one. Nothing here can hurt.
- **ISLE-3** Near a place its button shows, and only a tap on it (or Enter) does anything. The pier sets sail in the picked ship, the boat shed opens Ships (with the Fittings and the paint), the hut the Shipyard, the notice board the Voyage log, and the cave the cave's start screen (CAVE-1), or the Voyage log until it opens (CAVE-20). The museum shows the relics (CAVE-36), the basket dresses the cat (CAT-2), and the old gunner tells the combos (ISLE-8). The places are in `island.places`, each with a sign.
- **ISLE-4** The picked ship lies at the pier in its own paint, flag and figurehead, and changes as soon as they do. The doubloons banked show in the corner.
- **ISLE-5** Whatever was opened from the island goes back to it, with the pirate where they stood, or before its door (ISLE-7). A run or a cave trip that began on the island ends there too; one that began on the title ends on the title.
- **ISLE-6** Doors: the boat shed, the hut and the museum have doors that open as the pirate comes near (in `island.doorSec`) and shut behind them. The button of every place with a way in, the cave too, says "Go inside".
- **ISLE-7** "Go inside" walks the pirate through the door (`island.enterSec`), and then the place opens. Coming back, they stand before that door. A cave that isn't open yet has its board, and nobody walks in.
- **ISLE-8** The old gunner stands on the beach by the boat shed, and from any side of him the button says "Ask about combos". His screen lists every final form (evolutions, then unions), from the start and whatever was found: its two parts and what it does, with a tick on those a finished run has had (LOG-3) and how many that is. One line on top says how it is done, from `evo.weaponLevel`, `evo.unionLevel` and `evo.minLeg`. "Back" goes back to the island.
- **ISLE-9** The island is drawn in the look the owner picked, Green: grass and straw roofs. These are only pictures: every place, wall and door is where the map has it, the doors open (ISLE-6), and the sea round the island is the next run's (SEA-1). Its palms and rocks stand only where nobody can walk (ISLE-2). Until the pictures are in, the plain tiles show; if they don't come, they are asked for again after `island.retrySec`, then twice as long each time. A look chosen in 1.4.14, which had two, stays in the save but isn't read, and isn't progress (ACCT-4).
- **ISLE-10** (1.4.38) No sign ever covers the pirate, wherever they stand or walk, nor the cat: they pass in front of it, and it hangs behind them. The board on a shut cave (ISLE-7) is a sign like the others. What stands nearer than they do, such as a wall or a palm, still covers them, and where it does the sign over it stays whole: only what can be seen of them passes in front. A sign never moves, fades or blinks for them. The bank and the buttons in the corners are no signs and stay on top.
- **ISLE-11** (1.4.42) While the land goes by, whoever walks stays on the same dot of the screen, and every sign that hangs over its place goes by exactly as far as the land, in the same picture. Where the land's edge has reached the screen's, the pirate goes on and the land stands still. The same goes for the ports and, without signs, for the caves.

## The Ship's Cat (1.4.7)

The owner's idea of 2026-12-25: "it follows you around the island", and you can "add a hat or bow of different types".

- **CAT-1** The cat follows the pirate about the start island. It sets off when they are `cat.startPx` ahead, walks where they walked (never through a building, a palm or the sea), a little faster than they do, and stops `cat.gapPx` behind. After `cat.sitSec` of standing it sits down. While the pirate is inside a building it waits outside. It is never in the way.
- **CAT-2** By the cat's basket the button says "Dress the cat". It opens the cat's screen, and "Back" goes back to the island.
- **CAT-3** There are four hats and four bows in `cat.things`. Tapping one tries it on. One button then buys it with doubloons (it goes on at once), puts it on or takes it off. The cat wears one hat and one bow at a time. A price that can't be paid yet shows a progress bar (PROG-3). Looks only.
- **CAT-4** What was bought is kept for good in the save's `cat`, like everything bought (META-4), and is written before it shows.

## Full screen and moving progress (0.8.1)

Asked for by the owner on 2026-12-23: the browser's bars stay on screen on an iPhone, and the Home Screen game starts with an empty save.

- **FULL-1** The title has a "Full screen" button. It isn't there when the game was opened from the Home Screen, which already fills the screen.
- **FULL-2** Where the browser can go full screen (computers, Android phones, iPads), the button does it at once, holds the phone sideways if it can, and becomes "Leave full screen". Where it can't, or refuses, it opens the steps (FULL-3). No browser on an iPhone can.
- **FULL-3** The steps say how to add Broadside to the Home Screen, and lead on to "Move progress". An account (ACCT rules) does the same without a code.
- **FULL-4** The Home Screen icon is the Sloop at sea, drawn from the game's own art (`tools/icons.js`).
- **FULL-5** The picture always fits the screen as it is now. The sea, the caves and the island look at its size before every picture and size themselves again when it is another, because a phone can give a wrong size while the game opens from the Home Screen and say nothing when it is put right.
- **CODE-1** "Move progress", on the title's Account screen since 1.4.9 (never during a run), turns the whole save into a code to copy, a kept cave trip too. The save stays where it is: a code is a copy, and the two games don't stay in step.
- **CODE-2** A pasted code is checked first. One that is something else, has a piece missing or comes from a newer game changes nothing, and the screen says why. What is in it is cleaned like any save.
- **CODE-3** The screen says what a good code holds (level, doubloons, ships) beside what is here now, and while signed in, that it goes into the account too. Only "Use this code" puts it in place.
- **CODE-4** The save it replaces goes into the earlier saves first and stays there (SAFE-3). If the phone can't write, nothing changes.
- **CODE-5** Nothing can be moved while playtest mode is on (TEST-4).

## The Open Sea (1.4.13)

The other way to set sail (asked for by the owner on 2026-12-27): one long voyage with no legs. Everything not named here is as on the three legs. "A tide" is one of its three stretches of 10 minutes; wherever a rule speaks of leg 1, 2 or 3, on the Open Sea it means tide 1, 2 or 3.

- **OSEA-1** Set sail, on the title and on the island, asks which voyage: **Three Legs** (the run of RUN-1, unchanged) or the **Open Sea**, which asks for a strength next (OSEA-20). A run that is waiting comes first (MID-3).
- **OSEA-2** An Open Sea run uses the same ships, foes, weapons, crew and upgrades. Only the numbers under `openSea.change` and those of its strength (OSEA-22, OSEA-23) differ, and only in its own runs. The strength's are laid over `openSea.change`, and the Storm level's steps (DIAL-1) over both.
- **OSEA-3** It lasts three tides of 10 minutes (`openSea.change.leg.durationSec`). At 10:00 and 20:00 the tide turns: the map changes to the next look (`leg.palette`: Sunny, Moonlit, Dusk), and a banner says "Tides are changing: Moonlit" (`openSea.tides`). There is no storm, no port and no stop: the ship, the foes, the loot and the islands already near stay as they are.
- **OSEA-4** Foes that come have the tide's share of hit points (`leg.hpMult`), growing by `leg.hpGrowPerMin` of it each minute; both are the strength's (OSEA-22). Each tide has its own spawn tables of 10 minutes (`openSea.change.waves`), the same for every strength but for the shooters (OSEA-23), and the rate never falls when the tide turns. Levels take more XP than on the legs (`xp.curve`).
- **OSEA-5** Two whirlpools open each tide, each at a drawn time in its window (`whirl.windows`), and are as free to skip as ever. Only the chest of a sunk whirlpool boss can turn a weapon into its final form, one a boss; every other chest gives ordinary upgrades. The six bosses' hit points are `whirl.bossHp`, by whirlpool.
- **OSEA-6** Once a tide, at `openSea.market.atSec` (330), the **Floating Market** drops anchor `openSea.market.distPx` (150) from the ship, its whole dock clear of rocks and islands (`openSea.market.touchPx`). It is drawn under all that floats. A banner says so, and the arrow points to it.
- **OSEA-7** It stays `openSea.market.staySec` (45) seconds, then sails off. Missing it costs nothing. The clock stands still in a boss's arena, as for all the sea.
- **OSEA-8** Coming within `openSea.market.touchPx` (66, just past the ends of its piers) of it stops play and opens it. It is a port in everything (PORT, SHOP, TAV rules): the free repair, the Shipwright and the tavern, with fresh offers and limits each time.
- **OSEA-9** Cast Off goes back to the same sea at the same moment. Foes near the ship are pushed out of its way and nothing hurts it for a moment, as after a whirlpool (WHIRL-17). A wager taken there is on the next elite. It lasts over the turn of the tide, until the next market or the end of the run; WAGE-3's end of a leg doesn't lose it.
- **OSEA-10** At 30:00 Fort Barnacle comes, as at the end of leg 3. Sinking it wins the run. It has the strength's `boss.hp` hit points there (OSEA-22).
- **OSEA-11** The clock on the screen and in the results counts the whole voyage. It pays one doubloon for each `meta.goldPerDoubloon` gold of its strength (OSEA-22): 15 on Gentle and 14 on Medium, because a voyage finds far more gold than three legs do, and 10 on Hard, as on Three Legs (META-1), because fewer voyages there end in a win. Each tide passed counts as a leg cleared.
- **OSEA-12** The Captain's Log keeps the Open Sea's `logbook.bestRuns` best runs on a page of their own: wins first, then the harder strength, then the higher Storm level, then who lasted longest. Each names its strength. A run from before 1.4.43 had none: it shows as it did, with no strength, and comes after Gentle where strengths are compared. So does one whose strength is no longer in the list. Those with a strength are a part of the save of their own (`seaRuns`), and those without stay in the one they had (`openRuns`): a phone on an older version keeps a part it doesn't know as it is, but would drop the strengths out of `openRuns`. So each hands both on whole; an older one shows only the runs without.

- **OSEA-13** With no port to clear it, the sea fills with gems left behind. At the cap (XP-3) the gem furthest from the ship goes into the gem nearest to it, value and all, and the new one lies where the foe sank. If the new one would lie further off than all the rest, it joins its nearest instead. So foes near the ship always drop their gems, and no XP is lost. Coins do the same.
- **OSEA-14** Every `openSea.swarms.everySec` (180) seconds of the voyage a **swarm** comes: nine in all, from 3:00 to 27:00, each a kind and number of its own (`openSea.swarms.list`), more each time. `warnSec` (4) after its banner they start to come, evenly over `comeSec` (20), each at a point of its own on the spawn ring (WAVE-1). They come on top of the other foes. One the screen has no room for (CAP-1, CAP-3) waits its turn. They take the place of WAVE-13's swarms there; Three Legs keeps those.
- **OSEA-15** The banner names it ("Swarm! Sharks!") and says how many to sink. Until it is over, the count stands where the tide's name does ("Swarm 12/24").
- **OSEA-16** Sinking `beatShare` (80%, rounded up) of it within `beatSec` (50) seconds of the banner beats it: a chest floats up where the last of those sank, with ordinary upgrades only (OSEA-5). Otherwise nothing is lost, and those left are ordinary foes. For each one a whirlpool swallows (WHIRL-5) another comes in its place, so a whirlpool left alone never costs the chest. The swarm's clock stands still in a boss's arena and at the market.
- **OSEA-17** Rogue waves come at every captain level (the owner, 2026-12-28), by the voyage's clock instead of WILD-2's times: the first between 5:00 and 7:00, and each next one 5 to 7 minutes after the one before, at random (`openSea.wild.waveGapSec`, 300 to 420): four or five a voyage. One that is on the water when the tide turns rolls on, and the last is over before Fort Barnacle comes. Each has its banner. The rest is as WILD-2 and WILD-3 say.
- **OSEA-18** Spiky rocks come at every captain level from tide `openSea.wild.rocksFromTide` (2) on, so none before the first turn of the tide at 10:00 (the owner, 2026-12-28). From then on they are as WILD-4 to WILD-6 say, the tide counting as the leg.
- **OSEA-19** Tornadoes come at every captain level from 15:00 of the voyage on (`openSea.wild.tornadoFromSec`, 900; the owner, 2026-12-28): the first within `jitterSec` (30) of it, then one every `everySec` (110) as in WILD-8. After 20:00 the first comes `fromSec` (75) into the tide.

The strengths (1.4.43). The owner, 2027-01-02: "Open sea let's do an option when starting."

- **OSEA-20** Every new Open Sea voyage, from wherever it starts, first asks for its **strength**: those in `openSea.strengths`, in that order, each with its name and its line (`words`): Gentle, Medium, Hard. A tap on one sets sail. Nothing is chosen for the player: without a tap nothing sails, however long the question stands, and for the first `levelUp.inputLockSec` (0.4 seconds) a tap does nothing, so that a double tap on "Open Sea" doesn't pick one. Back goes to the question before it (OSEA-1). The one last sailed is marked (from when its run is banked); if there is none yet, or it is no longer in the list, none is. The save keeps it (`seaStrength`), as it keeps the Storm level: a choice, and nothing to lose (SAFE-3).
- **OSEA-21** All of them are open from the first voyage on, whatever the ship and the captain level, and none opens or closes anything. A win counts the same on each, for Storm levels (DIAL-2), captain XP (CPT-1), ship stars (LOG-4) and badges. If only one is left in the list, it is the one sailed, and nothing asks for it, marks it or names it.
- **OSEA-22** A strength is a set of numbers (`change`: `leg.hpMult`, `leg.hpGrowPerMin`, `leg.hitMult`, `leg.hitGrowPerMin`, `boss.hp`, `meta.goldPerDoubloon`) and its shooters (OSEA-23), the same keys in each. A harder one is never softer in its numbers: at every moment of the voyage foes have at least as much health and hit at least as hard, the fort has at least as much hull, and the same gold never pays fewer doubloons. Until 5:00 a voyage is tick for tick the same on all of them, and as it was before 1.4.43.
- **OSEA-23** **Shooters.** On every strength Pirate Sloops (FOE-12) and Bomb Barges (FOE-22) come from minute `openSea.shooters.fromMin` (5) of the voyage on and none before, so they may come from tide 1 on there (`openSea.change.foes`). `shooters.sloop` and `shooters.barge` say how many they are in 100 of the foes that come, one number for each minute from 5 to 29. The rest of that minute's row (`openSea.change.waves`) makes room:
  - A row that already has exactly these two shares stays as it is.
  - Otherwise every other foe of the row gets its share × (100 − the two new shares) ÷ (the sum of the other foes' shares in the row), rounded to a whole number, and at least 1.
  - The row keeps its order, then come the Sloops, then the Barges; a foe with a share of 0 isn't in it. Last, `openSea.shooters.makesUp` (the Rowboat Raider) gets or gives what is missing or too much, so that the row adds up to 100.
  - How many foes come, the elites and the swarms stay the same.
- **OSEA-24** **Harder hits.** What a foe does to the ship (its touch, its shot, its bomb) is multiplied by the tide's `leg.hitMult`, growing by `leg.hitGrowPerMin` of it each minute, by the clock at the moment it hits. That goes for elites, swarms and the Bounty Captain too. CREW-7 and the Storm level's harder hits (DIAL-1) multiply it as before. It doesn't count in a whirlpool's arena, from the moment Fort Barnacle comes, or for what isn't a foe: rogue waves, spiky rocks, tornadoes and a treasure's bite. Three Legs has none of it.
- **OSEA-25** A run keeps its strength: nothing changes it during the run, and a run put away and taken up again has the same (MID-1). A replay needs it (DET-7). It is named with the voyage ("Open Sea, Hard") in the results, won, lost or left, and where a waiting run is described (MID-3), and in the Captain's Log (OSEA-12).

What each strength should come out as, for measuring with the bot; these are targets, not rules. The ships are the three of `docs/PLAYTESTS.md` (2027-01-01): new (Sloop, no upgrades), middle (half upgraded) and strong (fully upgraded). Forty voyages are good to about 15 in 100.

| | Gentle | Medium | Hard |
|---|---|---|---|
| New ship | wins at least 1 in 4 (before 1.4.43: 2 in 3) | lasts 14 to 20 minutes (middle value) | lasts 12 to 15 minutes (middle value) |
| Middle ship wins | at least 19 in 20 | 45 to 75 in 100 | 5 to 20 in 100 |
| Strong ship wins | at least 19 in 20 | at least 9 in 10 | 55 to 77 in 100 |
| A middle or strong ship that stops for good at 5:00, 8:00, 12:00, 18:00 or 24:00 | at each time half of them sink within 2 minutes; over all five, 4 in 5 | the same | the same |
| Fort Barnacle, middle and strong ship (middle value) | 1 to 2 minutes | 2 to 4 minutes | 2 to 4 minutes |
| Doubloons a minute for the strong ship (give or take 1) | about 17 | no fewer than on Gentle, at most a quarter more | no fewer than on Medium, at most a quarter more than on Gentle |
| The one number to turn first | `shooters.sloop` from 10:00 to 19:59, all ten together, by 1 or 2 up or down | the third `leg.hitMult` (1.7), from 1.6 to 2.3, never above Hard's | the third `leg.hitMult` (2.3), from 2 to 2.6, never below Medium's |

## Playtest mode (0.4.6)

For the owner's own testing (asked for on 2026-12-23).

- **TEST-1** Tapping the version number on the title opens the Playtest screen. It can't be opened during a run.
- **TEST-2** "Can't sink": nothing takes hull from the ship. Time limits still count (the whirlpool's 105 seconds).
- **TEST-3** "Unlimited money": `playtest.doubloons` (99999) to spend in the Shipyard and on ships, and every port opens with at least `playtest.gold` (9999) gold. The other limits stay (4 buys and 1 reroll a port). Every badge is full (BDG-3).
- **TEST-4** While anything on it is on, the game uses a copy of the save kept in memory. The real save is never written: nothing is banked, bought or painted in it. Turning everything off, or closing the game, brings the real save back as it was. Switching "Unlimited money" on or off starts a fresh copy, so ships bought in the last copy are gone.
- **TEST-5** A run can start at leg 1, 2 or 3, or at Fort Barnacle, with the ship's starting guns. On the Open Sea those are minute 0, 10, 20 and 30.
- **TEST-7** "Everything open": the copy of the save is at the top captain level and has a won run (HULL-14), so every ship and upgrade can be bought. Every badge is full too (BDG-3), and a cave trip can start anywhere (CAVE-22). Switching it starts a fresh copy, like "Unlimited money".
- **TEST-6** While it is on, the title says so, and the results say "test run, not banked".

## Sound and music (0.9.0)

Asked for by the owner on 2026-12-24. The game makes every sound itself from the numbers in `web/data/sound.js`; there are no audio files, so it works offline and adds almost nothing to load.

- **SND-1** What happens is heard: shots, hits, foes going under, pickups, being hurt, a level, chests, bosses, the storm, and the same for the cave, the shop, the Shipyard and the tavern. Every event of the game has its sound or is silent on purpose. The Wheel is heard only when it stops, so it never gives the result away.
  - **The rogue wave** is heard twice: the water draws back when its path shows (`sound.sea.WAVE`), and it breaks at the moment the wave itself rolls (`sound.breaks`, WILD-2). A pause or a card pick in between moves both together, and a wave that never rolls doesn't break. A whirlpool has the whole sound in one.
  - **On foot in a cave** a blow, a weapon that gets sharper and a shot in the rock have sounds of their own, not the ship's. A shot that hits a creature, a crate or a door thuds as at sea (`sound.inRock`), at the moment it hits, also when it flies on. One that runs out in the open air is silent: it shows no hit, only a little dust where it falls. Which sounds these are, and the dust, is our reading and may change.
- **SND-2** Nothing sounds before the first touch (phones don't allow it). With the iPhone's silent switch on, it is silent too, and it plays along with your own music instead of stopping it, on phones new enough to be told so. It stops when the game is out of sight and goes on when you are back.
- **SND-3** "Sound" and "Music" are switched on and off apart, on the title and on both pause screens. Both start on. The phone remembers it. It isn't part of the progress, so it doesn't move with a code and playtest mode doesn't change it.
- **SND-4** Each place has its own music (`sound.turns`, 1.4.34 to 1.4.37). The owner picked the tunes of every place, and that the ghost ship always has its own. The rest is our reading and may change: that the port's earlier two are gone from it, the ghost ship being the Ghost Admiral, his tune counting as heard, the end of a run ending the visit, and what the shared screens play (`docs/DECISIONS.md`, 2026-12-30):
  - **The title:** the waltz and the steel drums. **The island:** the steel drums, always. Going from one to the other while they play, they go on.
  - **The port,** with its quick list, the shop, the tavern and its games, and the bottle: four songs the crew sings, "Yo ho, haul away", "Last round", "Fill the mugs" and "Two tables".
  - **The sea:** the jig, the fast fiddle, "Full sail" and "Surrounded".
  - **Bosses** (Fort Barnacle, the whirlpool's, and a cave boss that is awake): five tunes by chance. None comes back before all five were heard, and never the same one twice running. A boss keeps its tune for the whole fight: under a pause, a level, a chest, with the phone upright, and with the music switched off and on.
  - **The Ghost Admiral:** always the ghost ship's. It is one of the five as well, and counts there as heard.
  - **The caves:** three tunes; the next one every `sound.caveTuneLevels` levels, going round.
  - **At sea** the next tune also comes after about five minutes (`sound.seaTuneSec`), where the one that plays comes round. The time counts from when a tune starts. After a boss, a port or a cave it is the next one's turn, with its own five minutes. Under a pause, a card pick or a chest the tune doesn't change.
  - Where a place has more than one and nothing else is said, they take turns: each time you come there, the next one. The end of a run ends the visit, so "Sail again" brings the next one too. The turns and the bosses' draw aren't saved: they start over when the game is opened.
  - Screens that open from both the title and the island (the Ships, the Shipyard, the Voyage log and so on: `sound.screens.either`) keep what is playing there. From the results they count as the title.
  - Tunes go round without a gap, and one fades out (`sound.fadeSec`) before the next starts.
- **SND-5** The same sound never starts twice within its own short gap, and at most `sound.mostAtOnce` play at once, so a crowded sea isn't a roar. Being hurt, a level, a chest, a boss, the storm and the end of a run are always heard.
- **SND-6** Under a pause, a card pick, a chest or a question, the music goes down to `sound.quietTimes` of its volume.
- **SND-7** In the cave, what is further away is quieter, and nothing further than `sound.farPx` is heard.
- **SND-8** A run and a cave trip end with their own few notes, for a win or a loss, and no tune over them.
- **SND-9** Sounds and tunes are made on the phone, a little each frame (`sound.sliceMs`), so nothing stutters. A tune is made the first time it is needed, while the last one still fades out, so there is little or no silence between them. The sea's next one is made while the last one plays its last round. The port's next tune is made at sea, once the storm has come or the Floating Market is here. The sounds are made ahead, one after the other, as soon as the music is there; one needed before that is made at once. The last `sound.keepTunes` tunes are kept, and always the one that plays and those made ahead; an older one is made again when its turn comes. Some tunes, and the sound of a win, have a crew that sings "oh": three men, a little apart, made from numbers like every other voice. No sound lasts two seconds but one: the bell of a lost run rings for 2.6, because it is heard once and nothing follows it.
- **SND-10** Sound only listens. The same run plays out the same with it on or off. The game goes on if the browser has no sound or its sound fails; after a failure it stays silent until the game is opened again.

## Movement that is only drawn (0.9.2)

Asked for by the owner on 2026-12-24. The numbers are looks, not rules, and live in `web/js/motion.js`.

- **ANIM-1** The ship leaves a wake: two lines of foam that spread, break up and are gone in about a second. A ship at rest leaves none, and a jump to another place (a whirlpool, a new leg) draws no line across the sea.
- **ANIM-2** A shot pushes the ship back a pixel or two for a moment. Fast guns don't shake it: at most one push in 0.4 seconds.
- **ANIM-3** A foe that is hit flinches away from the ship. Bosses don't.
- **ANIM-4** Picking up shows: a glint for a gem, a doubloon or a heart that goes up from the ship, and a gold ring for a new level.
- **ANIM-5** A sunk boss, at a whirlpool or Fort Barnacle, breaks up in blasts and goes down.
- **ANIM-6** When the ship sinks or the fort falls you see it for 1.6 seconds before the results. Everything is banked and saved before that moment, so closing the game in it loses nothing. Quitting goes straight to the results.
- **ANIM-7** In the caves a beaten foe is thrown through the air, a chest throws gold, feet kick up dust, and a hit or a blast shakes the view a little.
- **ANIM-8** With "Reduce Motion" on in the phone's settings there is no shaking, no push, no flinch and no wait before the results.
- **ANIM-9** It is only drawn. The same run plays out the same with or without it.

## Captain levels

One level for the player, kept between runs (the owner's idea and go-ahead, 2026-12-23).

- **CPT-1** Every finished run earns captain XP, won, lost or quit: `captain.xpPerMinute` (10) for each full minute at sea, `captain.xpPerLeg` (50) for each leg finished, `captain.xpPerWhirl` (50) for each whirlpool boss sunk and `captain.xpForWin` (200) for sinking Fort Barnacle. A leg is finished when the ship reaches port. A test run earns none.
- **CPT-2** Everyone starts at level 1. Level 2 costs `captain.firstCost` (100) XP, level 3 `captain.costBase` (230), and each one after that `captain.costStep` (30) more than the last.
- **CPT-3** Each of the 20 levels has its own rank, from Castaway to Pirate Legend.
- **CPT-4** Each level opens something, listed in `captain.levels`. A ship can't be bought, sailed or levelled up before its level, and a Shipyard upgrade or a fitting can't be bought. The Bounty Captain stays away until its own. Levels never make a ship stronger by themselves.
- **CPT-9** Six levels open looks (`looks` in `captain.levels`, names in `badges.prizes`): the Anchor flag (4), three figureheads (13: a mermaid, a serpent, a swan), three sail patterns (15: stars, chevrons, lines), the larger Admiral's flag (17), golden sails (19) and the Legend's flag (20), the largest: a gold skull and crown on black. They go on any ship and come off again, free, in the "Captain's prizes" row on the Ships screen; one not open yet shows its level and can't be put on. Looks only, never power. A figurehead keeps its own colours; while the Iron Figurehead is aboard, its gilded one (LOOK-1) stands in its place. Golden sails cover any sail colour and are worn instead of a pattern. The save's `paint` holds `bow` only while one is on (as BDG-5).
- **CPT-5** A level whose prize isn't in the game yet says "Coming soon". Anyone past that level gets it when it arrives.
- **CPT-6** Level 20 is the top. XP earned after that is still counted.
- **CPT-8** The captain levels came with a fresh start for the whole family (the owner, 2026-12-23): in a save older than `save.freshFrom` (3) the bought ships, ship levels, Shipyard ranks and fittings are gone, with nothing paid back. Its doubloons, paint and won runs (`bossWins`, HULL-14) stay (Corvin's reading: the owner spoke of things bought). The title says so until the new save is first written, and the old save is kept on the phone, whole, under `save.asideKey`.
- **CPT-7** The Voyage log shows every level: its rank, what it opens, and which are open, next or still locked.

## Captains to choose, and keepsakes (1.3.0)

- **CAPN-1** Seven captains (`captains.list`). Captain Pip is there from the start and adds nothing and takes nothing; the others each give something and cost something. Their names stay as they are (the owner, 2027-01-01).
- **CAPN-2** The captain is chosen on the Captains screen, opened from the Ships screen, so never during a run, and sails whichever ship you take. The save's `skipper` holds the choice; one that isn't open yet can't be chosen, and doesn't sail.
- **CAPN-3** Each captain but Pip opens by a deed, counted over all finished runs, won, lost or quit: foes sunk, legs finished, whirlpool bosses beaten, gold earned at sea, the best level in one run, or runs won (a win from before 1.3.0 counts, HULL-14). The count starts with 1.3.0, shows on the card, and a captain who opens is named on the results screen. A test run counts nothing. Captain levels (CPT-4) don't matter here.
- **CAPN-4** What a captain gives and costs adds up with the crew's, the ship's and the fittings' bonuses (CREW-2). Three more rerolls means at the start of the run. A captain's weapon comes aboard at level 1 after the ship's own and the Armoury's, if a slot is free; one aboard already changes nothing.
- **KEEP-1** Message in a Bottle: once a run, in port, one thing aboard can be stowed for later runs. The ship keeps it. It is saved at once, whatever becomes of the run. A test run has no bottle.
- **KEEP-2** Any weapon (an evolved one as the weapon it was, a union as either of its two) or crew aboard that hasn't been stowed before.
- **KEEP-3** A stowed keepsake can be bought on the Captains screen, once, for `captains.keepsake.price` (120) doubloons. It is never lost from the save: one from a newer game waits, unseen, and a damaged price becomes the usual one.
- **KEEP-4** One bought keepsake at a time can be taken along, or left at home. It starts every run aboard at `captains.keepsake.level` (1), after the captain's weapon, if a slot is free; one aboard already changes nothing. A replay needs the captain and the keepsake, and the results name them.

| Captain | Gives | Costs | Opens by |
|---|---|---|---|
| Captain Pip | nothing | nothing | the start |
| Captain Polly | the Parrot Familiar | 10 hull | 1,000 foes sunk |
| Captain Nell | 12% speed | 4% damage | 5 legs finished |
| Captain Gus | the Powder Kegs | 3% speed | 3 whirlpool bosses beaten |
| Captain Penny | 20% more gold | 8 hull | 2,000 gold earned at sea |
| Captain Jo | 3 rerolls | guns load 2% slower | level 25 in one run |
| Captain Ironbeard | 25 hull | 10% speed | a win |

## The Storm level dial (1.3.1)

- **DIAL-1** A run can be sailed at a Storm level from 0 to 10. Level 0 is the usual run. Each level adds one step from `tempest.steps` and keeps the ones before it, by changing the run's own copy of the numbers. The level can't change during a run. "Foes" are all that come in the waves, big ones too. The Bounty Captain also gets level 6's extra hull but, like the bosses, keeps its speed. Shots fly as fast as ever.
- **DIAL-2** The first win opens level 1, and a win at the highest open level opens the next. The save's `stormWon` is the highest level won at, and `storm` the level chosen; one that isn't open can't be chosen. A test run opens nothing.
- **DIAL-3** Each level pays `tempest.doubloonPct` (15%) more doubloons, on top of the win's part (META-1), rounded down. The Bounty Captain's reward (BNTY-5) stays as it is. Captain XP is the same at every level.
- **DIAL-4** The dial opens from the title, once it has a level to offer, and shows what every step does. A replay needs the level, and the results name it.

| Level | What it adds |
|---|---|
| 1 | The Shipwright charges 20% more |
| 2 | One reroll fewer |
| 3 | Whirlpool bosses have 15% more hull |
| 4 | Foes are 5% faster |
| 5 | Fort Barnacle has 20% more hull |
| 6 | Foes have 5% more hull |
| 7 | One more big foe on every leg |
| 8 | Everything hits 5% harder |
| 9 | 10% more foes come |
| 10 | Everything hits another 10% harder |

## The Captain's Log (1.3.2)

- **LOG-1** The Captain's Log opens from the Voyage log and reads the save's `log`, which every finished run writes, won, lost or quit. It starts with 1.3.2, and a test run writes nothing. It moves with the progress (CODE-1).
- **LOG-2** Foes: how many of each kind were sunk, bosses and the Bounty Captain too. A boss's helpers (the Kraken's arms, the ghost boats) count among a run's foes sunk but have no entry.
- **LOG-3** Weapons, final forms (evolutions and unions), crew and cursed items count as found once a finished run had them aboard. What isn't found yet is a dark shape with no name. A final form's recipe shows once both its parts were found.
- **LOG-4** Ship mastery: each ship has five stars (`logbook.stars`): reach leg 3, beat a whirlpool boss, sink Fort Barnacle, sail 100 minutes (since 1.4.41, the owner; it was 240; in that ship, by the badge's own count, BDG-1), and win at Storm level 3. The stars are worked out from the save each time, so whoever had the minutes already has the star. Stars are for show only.
- **LOG-5** Best runs: this phone's `logbook.bestRuns` (10) best, a win before a loss, then the higher Storm level, the further leg, the more gold earned at sea, and the shorter time.
- **LOG-6** Nine pages: Ships, Captains, Weapons, Final forms, Crew, Cursed, Foes, Best runs and Open Sea (OSEA-12). Names, numbers and one line each; no story (the owner).

## Saving in the middle of a run (1.3.3)

- **MID-1** A run put away and taken up again is the same run: ship, foes, shots, gold, shop, chests, tavern games and luck, and it plays on exactly as it would have.
- **MID-2** It is written whenever the pause menu or the port opens, and when the app goes to the background, on any screen of the run. There is one, under its own key (`save.runKey`), so it isn't in the save and doesn't move with a progress code. A test run or playtest mode keeps none.
- **MID-3** While a run is waiting the title says so, and Set sail, there or on the island, asks: go on with it, or end it and start anew (then OSEA-1 asks which voyage). At sea it opens paused; in port it opens there, with a tavern game still going.
- **MID-4** Ending it is quitting it (RUN-7): it banks what it had earned when it was kept. A run that ends, any way, is no longer kept. The save remembers the last `save.runsPaid` (60) paid runs, written together with their pay, so none is ever banked twice into the same progress, not even with the game open in two windows. If the progress on the phone has been changed in between (another account, "Put back", a code), a run that is still open in a second window is banked into the one that is here when it ends as well; after "No, start new" it isn't (ACCT-9). If the phone can't keep a waiting run's pay, the game says so and the run goes on waiting. A run that ends at sea on such a phone is lost, and the results say "not saved" (RUN-8).
- **MID-5** (since 1.4.8 an update waits for the run, SAFE-1) After a game update a waiting run can't go on, because the rules it was sailed under are gone. It is ended and banked as in MID-4, and the title says how much. A damaged one is dropped.

## Updates never take progress away (1.4.8)

Asked for by the owner on 2026-12-26: "people to not lose their progress every time there's an update".

- **SAFE-1** An update waits for the run in progress. From Set sail until the run is over, also while it waits on the title (MID-3), the phone goes on opening the version it was sailed in. A newer version is fetched meanwhile, and the title says that it comes when the run is over. Then "Sail again", the title's button (SAFE-9) or opening the game starts it. A held version that fails to start three times in a row is let go, and the newest opens. One exception: if the phone's copy doesn't answer within 4 seconds (SAFE-6), the newest version may open from the internet, and the run is ended and banked as in MID-5. A run waiting under a version from before 1.4.8 still ends as in MID-5, and so does one whose files the phone has thrown away.
- **SAFE-2** The first time a version opens, the save is kept aside as it is, before anything reads or changes it, under `save.backupsKey`: the last `save.backups` (3), newest first. If there is no room for all, the oldest go.
- **SAFE-3** "Earlier saves" on the "Move progress" screen lists them, and every save that another took the place of: by a code, by "Put back", by an answer on the Account screen (ACCT-4, ACCT-9), or because the account held something newer. Each shows its level, doubloons and ships. Not in playtest mode.
  - "Put back" asks once more, then it is a swap: what is here goes into the list (`save.putAsideKey`), and what is put back leaves it, so it can be undone and the list doesn't grow. A backup stays a backup.
  - Nothing leaves the list for being old, or for whose it is. A copy goes only when another save is put aside that is proved to have overtaken it, and so lives on in that one. Proved means both: it goes on from the copy (up to the copy's newest run both remember the same runs in the same order, as far back as the new one reaches, and nobody has started new since, ACCT-9), and it has all that the copy has: levels, ships, ranks, looks and everything else that is counted or collected, and as many doubloons, counting what was paid for the things in it. What can't be proved stays: another progress however rich, a copy with no run in it, one of which only a single run is still remembered (59 or more runs back, `save.runsPaid`), as that run may have been paid into two people's progress (MID-4), or one with something in it that this game doesn't know. So one person who takes turns on two phones finds one or two copies on each, not one for every turn.
  - What an account got from this phone by "Yes, it's mine", "Use this one", "Put back" or a code, or held when it signed in here, and what was played on it since, stays for good where the account's next change replaces it unasked, even if that goes on from it.
  - The one save that the games before 1.4.40 kept in a place of its own (`save.replacedKey`) is listed too; nothing is written there any more.
  - What is replaced is put aside before anything is replaced, and what was put back leaves the list last. So if a write fails, or the game is closed in between, both are still on the phone; if there is no room, nothing changes.
- **SAFE-4** Every release opens the saves of the versions before it with everything in them, and a test proves it with saves written by those versions. The fresh start of CPT-8 was the last.
- **SAFE-5** The game asks the phone to keep its storage when space runs low. The phone may say no.
- **SAFE-6** If one of the game's files is cut off while it opens, so that it can't start, the page loads itself again, at most twice in a row. After that, or if the game hasn't started after 15 seconds, a "Try again" button shows and the page does nothing more by itself. These openings aren't counted against a run's version (SAFE-1), and a sign-in on its way back (ACCT-8) waits for the page that starts. A game that only starts slowly goes on, and the button goes away. If the phone's own copy of the game doesn't answer within 4 seconds, the page and all its files come from the internet instead; with no internet it goes on waiting. Nothing saved is touched.
- **SAFE-7** (1.4.36) The title has a button beside the version that says how it stands with updates: "Check for update", "Checking...", "Getting 1.4.37... 40%", "Update to 1.4.37" (gold, and without being tapped first), "You have the newest", "No internet, try later", "No answer, try later", or "It broke off, try again". "Checking..." never shows for longer than `update.checkMostSec` (10) seconds, and what a tap found is said for `update.saySec` (6). There is no button in a test run, in playtest mode, or where the browser has no service worker; the game opens as always.
- **SAFE-8** (1.4.36) The game asks its own site for a newer version by itself when it opens and whenever it comes back to the front, once in `update.askEverySec` (600) at most, and once in `update.askAgainSec` (20) after no answer or a download that broke off. Nothing waits for the answer, and nothing loads the game anew but a tap. A newer one is fetched while the game goes on.
- **SAFE-9** (1.4.36) One tap on "Update to" loads the new version. If a run is waiting, the game asks first: "Keep my run" (the update comes when it is over) or "End it and update" (paid as in MID-4, once). If its pay can't be kept, the game says so, the run goes on waiting, and nothing is updated. Only a version that the next opening would bring is offered: one with a higher number than the open one, and not one the site has gone back from. So no run is ended for an update that doesn't come.
- **SAFE-10** (1.4.36) A download that breaks off goes on where it stopped the next time. A version counts as arrived only when every file of it is there and the site still gives that version at the end; until then the one before goes on opening. While the game is open it keeps to the files of its own version, whatever arrives, and that version stays on the phone, so a run begun then is held as in SAFE-1. This also holds on the first visit, for a page that came from the internet, and for the jump from 1.4.35 or before. A new version takes over only when no page has been opened for 3 seconds. A file that is missing on the site, or an error page in its place, is never kept: the update comes once the file is there.
  Known limits: the same number sent again with other files changes the files of a game that is open in it, so every release has its own number. A bad release is replaced by one with a higher number: a phone follows the site back to a lower one too, but then the older game opens a save the newer one may have changed. Two windows open in two versions share the files of the one opened last.

## Accounts and the cloud save (1.4.9)

Asked for by the owner on 2026-12-26: people can sign in, and don't lose their progress. Open to anyone. Email and password first; Google next. How it is set up: `docs/ACCOUNTS.md`.

- **ACCT-1** "Account" on the title opens the screen: sign in, create an account, or forgot password. Nobody needs one: without it the game plays as before and sends nothing. What is typed is checked first; a new password has at least `account.passwordMin` (8) letters. The keyboard doesn't open by itself.
- **ACCT-2** Whatever goes wrong is said in plain words, and never costs progress. "Forgot password" sends a message from Firebase and doesn't tell whether that email has an account.
- **ACCT-3** The phone's save comes first and play never waits for the internet. While signed in, a change is sent `account.sendAfterSec` (3) seconds later, all of a moment's changes together: after a run, a purchase or a cave trip. It also looks when the game opens, comes back to the front, or gets internet again. After an error it doesn't go on trying by itself: the next change, the internet coming back, the game coming to the front or a tap on "Back up now" does. When the cloud itself fails, all but the tap wait at least `account.retrySec` (60) seconds, twice as long each time up to `account.retryMostSec` (3600), and `account.fullWaitSec` (4 hours) once the day's free limit is reached. A run in progress isn't part of it (MID-2). While the question of ACCT-9 waits for its answer, nothing is sent. Before the game uses or sends the save, and again after each answer from the cloud, it checks that the phone is still signed in to the same account: a window that stayed open while somebody else signed in in another one sends and takes nothing for the old account, and goes on as the new one. The password is never kept; the sign-in has a key of its own on the phone, outside the save, its codes and its backups.
- **ACCT-4** When the phone and the account differ: if only one of them changed since they last agreed, the other follows without a question; a phone where nothing was earned yet takes the account's. If both changed, or they never agreed, nothing is replaced until the player picks one, with level, doubloons and ships shown for both; the pick counts only for the account and the save that were shown. The one not picked is put aside first, under "Earlier saves" (SAFE-3), as is any save that is replaced; SAFE-3 says how long it stays. If the phone has no room for it, nothing is replaced, here or in the account. An account that holds no save is ACCT-9. A save is only written over the one last seen, so two phones can't wipe each other's. A save from a newer game is left alone.
- **ACCT-5** In a cave nothing is taken from the account until the trip is over. Playtest mode and test runs send and take nothing.
- **ACCT-6** Signing out, or being signed out (a changed password), leaves the progress on the phone; the title says so when it wasn't the player's doing. Whoever only played on after being signed out isn't asked anything when they sign in again; but once "Put back" or a code has brought another progress here meanwhile, signing in asks (ACCT-4, or ACCT-9 if the account holds no save). "Delete account" asks for the password and deletes the save and the account in the cloud; the progress on the phone stays. Another phone that was signed in to it is signed out and sends nothing back.
- **ACCT-7** Each account can reach its own save only (`docs/firestore.rules`). `web/js/cloud.js` is the one file with addresses on the internet.
- **ACCT-8** "Sign in with Google" (1.4.12) leaves the game for Google's page and comes back to the Account screen, signed in (held upright, once the phone is turned); the first time makes the account. An account made with the same email is the same account. The way back works once, within an hour, and only for a trip that began on this phone. "Delete account" then asks Google again instead of for a password, and deletes only if the same account comes back. When the game comes to the front it also follows a sign-in or sign-out that happened in another window of it, and so it does before it sends anything (ACCT-3). "Sign out" and "Delete account" in a window left open never touch somebody else who has signed in since.
- **ACCT-9** (1.4.40) What was earned on a phone goes into a new account only once the player has said that it is theirs. When somebody signs in to an account that holds no save, by email or with Google, on a phone where something has been earned, or where a run is waiting that would pay something, the Account screen says what is here (level, doubloons, ships, the run) and asks: "Yes, it's mine" or "No, start new".
  - Until the answer nothing is sent and nothing is replaced. Playing goes on, the title says that an answer is waited for, opening the game again asks again, and signing out leaves everything as it was.
  - "Yes" sends the progress; a waiting run goes on waiting. "No" puts the progress aside under "Earlier saves" (SAFE-3, `save.putAsideKey`), where nothing of the new player's takes its place, and the account begins with an empty save. A waiting run belongs to whoever sailed it: it is ended and paid as in MID-4 into the progress that is put aside, never into the new one. If the phone has no room, nothing changes and the run goes on waiting.
  - An answer counts only for the account that was asked: if somebody else has signed in in another window meanwhile, it does nothing, and the window shows their question. Both answers work without internet. In a cave nothing is replaced (ACCT-5), and not in playtest mode.
  - Nothing is asked where nothing has been earned; once this phone and the account have agreed, even if the save is gone from the cloud since (ACCT-6, but for what it says of "Put back" and a code); nor when the account that signed out last comes back and nothing has changed here meanwhile.

## Deferred (not in v1)

- (Moved into section 10 on 2026-12-22: the other six weapons, four crew and seven evolutions, legs 2 and 3's own waves with swarms and their night and dusk looks, hull classes, looks and paint.)
- A leaderboard between phones would need the internet, so there is none (LOG-5 keeps this phone's best).

## Open items (for the owner)

- The Open Sea's strengths (OSEA-20): does the choice stay, or does one of the three become the only one? The owner plays all three first (2027-01-02).

## Starting values

Every number above, its starting value and the file it will live in. Tern builds the files; Skua owns the numbers. Changing a value the owner has agreed to needs the owner's say-so.

| Key | Starting value | File |
|---|---|---|
| `run.legs` | 3 | `web/data/run.js` |
| `run.startWeapon` | "deckCannons" | `web/data/run.js` |
| `leg.durationSec` | [210, 270, 270] (by leg) | `web/data/run.js` |
| `leg.hpMult` | [1, 2.6, 3.2] (Corvin's pick, 2026-12-25, to go with six weapon levels; was [1, 2.1, 2.7]) | `web/data/run.js` |
| `leg.rateMult` | [1, 1.6, 1.7] (balance pass 2, 2026-12-22; was [1, 1.6, 1.8], from pass 1) | `web/data/run.js` |
| `leg.palette` | ["sunny", "moonlit", "dusk"] | `web/data/run.js` |
| `storm.buoyDistPx` | 400 | `web/data/run.js` |
| `storm.buoyRadiusPx` | 24 | `web/data/run.js` |
| `storm.wallBehindPx` | 250 | `web/data/run.js` |
| `storm.wallSpeedPxPerSec` | 30 | `web/data/run.js` |
| `storm.damagePerSec` | 10 | `web/data/run.js` |
| `storm.pullsChests` | true (balance pass 2, 2026-12-22; was false) | `web/data/run.js` |
| `port.freeRepairShare` | 0.2 | `web/data/run.js` |
| `ports.deck` | ["sunny", "lantern", "cove"] | `web/data/ports.js` |
| `ports.retrySec`, `ports.retryMostSec` | 2, 60 | `web/data/ports.js` |
| `ports.doorSec`, `ports.enterSec` | 0.25, 0.45 | `web/data/ports.js` |
| `ports.list` (each port's map, `start`, `ship` and `places`) | fitted to its picture | `web/data/ports.js` |
| `openSea.tides` | ["Sunny", "Moonlit", "Dusk"] | `web/data/opensea.js` |
| `openSea.market.atSec`, `openSea.market.distPx`, `openSea.market.staySec`, `openSea.market.touchPx` | 330, 150, 45, 66 | `web/data/opensea.js` |
| `openSea.swarms.everySec`, `openSea.swarms.warnSec`, `openSea.swarms.comeSec`, `openSea.swarms.beatSec`, `openSea.swarms.beatShare` | 180, 4, 20, 50, 0.8 | `web/data/opensea.js` |
| `openSea.change.leg.durationSec` | [600, 600, 600] | `web/data/opensea.js` |
| `openSea.change.xp.curve` | 0.46 | `web/data/opensea.js` |
| `openSea.change.foes.sloop.firstLeg`, `openSea.change.foes.barge.firstLeg` | 1, 1 | `web/data/opensea.js` |
| `openSea.shooters.fromMin` | 5 | `web/data/opensea.js` |
| `openSea.shooters.makesUp` | "raider" | `web/data/opensea.js` |
| `openSea.strengths.gentle.change.leg.hpMult` | [1, 2.1, 3.5] (as before 1.4.43) | `web/data/opensea.js` |
| `openSea.strengths.gentle.change.leg.hpGrowPerMin` | [0.12, 0.07, 0.06] (as before 1.4.43) | `web/data/opensea.js` |
| `openSea.strengths.gentle.change.leg.hitMult` | [1, 1, 1] | `web/data/opensea.js` |
| `openSea.strengths.gentle.change.leg.hitGrowPerMin` | [0, 0, 0] | `web/data/opensea.js` |
| `openSea.strengths.gentle.change.boss.hp`, `openSea.strengths.gentle.change.meta.goldPerDoubloon` | 60000, 15 (as before 1.4.43) | `web/data/opensea.js` |
| `openSea.strengths.gentle.shooters.sloop` | [3, 3, 3, 3, 3, 4, 4, 5, 5, 5, 6, 6, 7, 7, 8, 10, 12, 12, 12, 12, 13, 13, 14, 14, 14] | `web/data/opensea.js` |
| `openSea.strengths.gentle.shooters.barge` | [6, 6, 6, 6, 6, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7] | `web/data/opensea.js` |
| `openSea.strengths.medium.change.leg.hpMult` | [1, 2.3, 5] | `web/data/opensea.js` |
| `openSea.strengths.medium.change.leg.hpGrowPerMin` | [0.12, 0.11, 0.11] | `web/data/opensea.js` |
| `openSea.strengths.medium.change.leg.hitMult` | [1, 1.3, 1.7] | `web/data/opensea.js` |
| `openSea.strengths.medium.change.leg.hitGrowPerMin` | [0, 0.046, 0.032] | `web/data/opensea.js` |
| `openSea.strengths.medium.change.boss.hp`, `openSea.strengths.medium.change.meta.goldPerDoubloon` | 125000, 14 | `web/data/opensea.js` |
| `openSea.strengths.medium.shooters.sloop` | [5, 5, 6, 6, 7, 7, 7, 8, 8, 9, 9, 10, 11, 11, 12, 12, 12, 12, 13, 13, 13, 13, 14, 14, 14] | `web/data/opensea.js` |
| `openSea.strengths.medium.shooters.barge` | [4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6] | `web/data/opensea.js` |
| `openSea.strengths.hard.change.leg.hpMult` | [1, 2.4, 6] | `web/data/opensea.js` |
| `openSea.strengths.hard.change.leg.hpGrowPerMin` | [0.12, 0.15, 0.14] | `web/data/opensea.js` |
| `openSea.strengths.hard.change.leg.hitMult` | [1, 1.5, 2.3] | `web/data/opensea.js` |
| `openSea.strengths.hard.change.leg.hitGrowPerMin` | [0, 0.055, 0.04] | `web/data/opensea.js` |
| `openSea.strengths.hard.change.boss.hp`, `openSea.strengths.hard.change.meta.goldPerDoubloon` | 125000, 10 | `web/data/opensea.js` |
| `openSea.strengths.hard.shooters.sloop` | [5, 5, 5, 5, 5, 4, 4, 4, 5, 5, 5, 6, 6, 7, 7, 10, 12, 12, 12, 12, 13, 13, 14, 14, 14] | `web/data/opensea.js` |
| `openSea.strengths.hard.shooters.barge` | [4, 4, 4, 4, 4, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 0, 3, 3, 4, 4, 5, 5, 5, 5, 5] | `web/data/opensea.js` |
| `openSea.change.whirl.windows` | [[150, 210], [450, 510]] | `web/data/opensea.js` |
| `openSea.change.whirl.bossHp` | [1000, 2200, 4000, 6500, 9500, 13000] | `web/data/opensea.js` |
| `sim.tickHz` | 60 | `web/data/sim.js` |
| `view.refW`, `view.refH` | 420, 195 | `web/data/sim.js` |
| `spawn.ringMarginPx` | 34 | `web/data/sim.js` |
| `terrain.enabled` | true (false: open sea, for tests) | `web/data/terrain.js` |
| `terrain.cellPx`, `terrain.gapPx`, `terrain.clearStartPx` | 240, 72, 120 | `web/data/terrain.js` |
| `terrain.dropOutPx` | 4 | `web/data/terrain.js` |
| `terrain.leg1.seaweed`, `terrain.leg1.rocks`, `terrain.leg1.island` | 18, 12, 8 | `web/data/terrain.js` |
| `terrain.leg2.seaweed`, `terrain.leg2.rocks`, `terrain.leg2.island` | 28, 16, 6 | `web/data/terrain.js` |
| `terrain.leg3.seaweed`, `terrain.leg3.rocks`, `terrain.leg3.island` | 14, 22, 10 | `web/data/terrain.js` |
| `terrain.seaweed.radiiPx` | [32, 44] | `web/data/terrain.js` |
| `terrain.seaweed.slowPct` | 40 | `web/data/terrain.js` |
| `terrain.rocks.radiiPx` | [12] | `web/data/terrain.js` |
| `terrain.island.radiiPx` | [24, 40] | `web/data/terrain.js` |
| `bounty.enabled` | true | `web/data/bounty.js` |
| `bounty.legs` | [1, 2] | `web/data/bounty.js` |
| `bounty.fromSec` | 120 | `web/data/bounty.js` |
| `bounty.toSec` | [150, 200] (by leg) | `web/data/bounty.js` |
| `bounty.distPx` | 250 | `web/data/bounty.js` |
| `bounty.staySec` | 45 | `web/data/bounty.js` |
| `bounty.reward` | 25 | `web/data/bounty.js` |
| `bounty.captain.hp` | 450 | `web/data/bounty.js` |
| `bounty.captain.speedPxPerSec`, `bounty.captain.fleeSpeedPxPerSec`, `bounty.captain.fleeOverShip` | 45, 130, 1.25 | `web/data/bounty.js` |
| `bounty.captain.touchDamage`, `bounty.captain.shotDamage` | 12, 10 | `web/data/bounty.js` |
| `bounty.captain.holdRangePx`, `bounty.captain.escapePx` | 100, 300 | `web/data/bounty.js` |
| `bounty.captain.shotSec`, `bounty.captain.shotCount`, `bounty.captain.shotSpreadDeg` | 2.5, 3, 30 | `web/data/bounty.js` |
| `hazards.enabled` | true (false: calm seas, for tests) | `web/data/hazards.js` |
| `hazards.wave.fromSec`, `hazards.wave.everySec`, `hazards.wave.jitterSec`, `hazards.wave.warnSec` | 45, 70, 25, 3 | `web/data/hazards.js` |
| `hazards.wave.widePx`, `hazards.wave.lengthPx`, `hazards.wave.thickPx`, `hazards.wave.speedPxPerSec` | 120, 520, 22, 150 | `web/data/hazards.js` |
| `hazards.wave.shipShare`, `hazards.wave.keepShare`, `hazards.wave.foeDamage` | 0.45, 0.1, 130 | `web/data/hazards.js` |
| `hazards.rocks.fromSec`, `hazards.rocks.everySec`, `hazards.rocks.jitterSec` | 25, 40, 12 | `web/data/hazards.js` |
| `hazards.rocks.count` | [1, 2, 3] (by leg) | `web/data/hazards.js` |
| `hazards.rocks.minDistPx`, `hazards.rocks.maxDistPx` | 75, 130 | `web/data/hazards.js` |
| `hazards.rocks.riseSec`, `hazards.rocks.staySec`, `hazards.rocks.hitSec` | 1.5, 25, 0.5 | `web/data/hazards.js` |
| `hazards.rocks.shipDamage`, `hazards.rocks.foeDamage` | 8, 14 | `web/data/hazards.js` |
| `hazards.tornado.fromLeg` | 3 | `web/data/hazards.js` |
| `hazards.tornado.fromSec`, `hazards.tornado.everySec`, `hazards.tornado.jitterSec` | 75, 110, 30 | `web/data/hazards.js` |
| `hazards.tornado.distPx`, `hazards.tornado.reachPx`, `hazards.tornado.corePx` | 130, 72, 15 | `web/data/hazards.js` |
| `hazards.tornado.formSec`, `hazards.tornado.staySec`, `hazards.tornado.hitSec` | 2, 18, 0.5 | `web/data/hazards.js` |
| `hazards.tornado.speedPxPerSec`, `hazards.tornado.aimDeg`, `hazards.tornado.turnDegPerSec` | 28, 35, 14 | `web/data/hazards.js` |
| `hazards.tornado.foeSpinPxPerSec`, `hazards.tornado.foePullPxPerSec` | 150, 45 | `web/data/hazards.js` |
| `hazards.tornado.shipSpinPxPerSec`, `hazards.tornado.shipPullPxPerSec` | 24, 16 | `web/data/hazards.js` |
| `hazards.tornado.shipDamage`, `hazards.tornado.foeDamage` | 7, 16 | `web/data/hazards.js` |
| `hazards.spikyRock.hp`, `hazards.spikyRock.radiusPx` | 70, 11 | `web/data/hazards.js` |
| `fittings.slots` | 2 | `web/data/fittings.js` |
| `fittings.bowArcDeg` | 120 | `web/data/fittings.js` |
| `whirl.enabled` | true | `web/data/whirl.js` |
| `whirl.fromSec` | 60 | `web/data/whirl.js` |
| `whirl.toSec` (by leg) | 180, 180, 180 | `web/data/whirl.js` |
| `whirl.winSec` | 6 | `web/data/whirl.js` |
| `whirl.loseSec` | 3 | `web/data/whirl.js` |
| `whirl.lootWaitSec` | 1 | `web/data/whirl.js` |
| `whirl.distPx` | 140 | `web/data/whirl.js` |
| `whirl.openSec` | 30 | `web/data/whirl.js` |
| `whirl.pullPx` | 120 | `web/data/whirl.js` |
| `whirl.itemPullPxPerSec` | 60 | `web/data/whirl.js` |
| `whirl.foePullPxPerSec` | 90 | `web/data/whirl.js` |
| `whirl.shipPullPxPerSec` | 30 | `web/data/whirl.js` |
| `whirl.mouthPx` | 18 | `web/data/whirl.js` |
| `whirl.bossHp` | [1000, 2400, 3800] | `web/data/whirl.js` |
| `whirl.fightSec` | 105 (was 75) | `web/data/whirl.js` |
| `whirl.bossGems` | 5 | `web/data/whirl.js` |
| `whirl.bossGold` | 30 | `web/data/whirl.js` |
| `whirl.bossChests` | 1 | `web/data/whirl.js` |
| `whirl.clearPx` | 80 | `web/data/whirl.js` |
| `whirl.safeSec` | 2 | `web/data/whirl.js` |
| `arena.radiusPx` | 130 | `web/data/whirl.js` |
| `arena.startPx` | 95 | `web/data/whirl.js` |
| `whirlBosses.kraken.name` | "The Kraken" | `web/data/whirl.js` |
| `whirlBosses.kraken.firstLeg` | 1 | `web/data/whirl.js` |
| `whirlBosses.kraken.hpMult` | 1 | `web/data/whirl.js` |
| `whirlBosses.kraken.says.head` | "Hit the head!" | `web/data/whirl.js` |
| `whirlBosses.kraken.says.other` | "Sink the arms!" | `web/data/whirl.js` |
| `whirlBosses.kraken.touchDamage` | 10 | `web/data/whirl.js` |
| `whirlBosses.kraken.radiusPx` | 22 | `web/data/whirl.js` |
| `whirlBosses.kraken.coverRadiusPx` | 24 | `web/data/whirl.js` |
| `whirlBosses.kraken.sprite` | "krakenHead" | `web/data/whirl.js` |
| `whirlBosses.kraken.parts.krakenArm.name` | "Kraken Arm" | `web/data/whirl.js` |
| `whirlBosses.kraken.parts.krakenArm.touchDamage` | 8 | `web/data/whirl.js` |
| `whirlBosses.kraken.parts.krakenArm.radiusPx` | 9 | `web/data/whirl.js` |
| `whirlBosses.kraken.parts.krakenArm.coverRadiusPx` | 11 | `web/data/whirl.js` |
| `whirlBosses.kraken.parts.krakenArm.sprite` | "krakenArm" | `web/data/whirl.js` |
| `whirlBosses.kraken.damageMult` | [1, 1.2, 1.4] | `web/data/whirl.js` |
| `whirlBosses.kraken.arms` | [3, 4, 5] | `web/data/whirl.js` |
| `whirlBosses.kraken.armShare` | 0.15 | `web/data/whirl.js` |
| `whirlBosses.kraken.armRingPx` | 62 | `web/data/whirl.js` |
| `whirlBosses.kraken.riseSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.kraken.riseDamage` | 10 | `web/data/whirl.js` |
| `whirlBosses.kraken.risePx` | 14 | `web/data/whirl.js` |
| `whirlBosses.kraken.introSec` | 2 | `web/data/whirl.js` |
| `whirlBosses.kraken.firstSec` | 0.6 | `web/data/whirl.js` |
| `whirlBosses.kraken.gapSec` | 0.7 | `web/data/whirl.js` |
| `whirlBosses.kraken.restSec` | 2.6 | `web/data/whirl.js` |
| `whirlBosses.kraken.reachPx` | 105 | `web/data/whirl.js` |
| `whirlBosses.kraken.slamWarnSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.kraken.slamWidePx` | 16 | `web/data/whirl.js` |
| `whirlBosses.kraken.slamDamage` | 14 | `web/data/whirl.js` |
| `whirlBosses.kraken.downSec` | 1.5 | `web/data/whirl.js` |
| `whirlBosses.kraken.sweepLeg` | 2 | `web/data/whirl.js` |
| `whirlBosses.kraken.sweepEvery` | 3 | `web/data/whirl.js` |
| `whirlBosses.kraken.sweepWarnSec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.kraken.sweepPx` | 80 | `web/data/whirl.js` |
| `whirlBosses.kraken.sweepDeg` | 80 | `web/data/whirl.js` |
| `whirlBosses.kraken.sweepDamage` | 12 | `web/data/whirl.js` |
| `whirlBosses.kraken.headUpSec` | 8 | `web/data/whirl.js` |
| `whirlBosses.kraken.inkLeg` | 3 | `web/data/whirl.js` |
| `whirlBosses.kraken.inkAtSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.kraken.inkCount` | 3 | `web/data/whirl.js` |
| `whirlBosses.kraken.inkWarnSec` | 0.8 | `web/data/whirl.js` |
| `whirlBosses.kraken.inkPx` | 26 | `web/data/whirl.js` |
| `whirlBosses.kraken.inkSpreadPx` | 48 | `web/data/whirl.js` |
| `whirlBosses.kraken.inkSlowPct` | 40 | `web/data/whirl.js` |
| `whirlBosses.kraken.inkSec` | 5 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.name` | "The Ghost Admiral" | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.firstLeg` | 2 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.hpMult` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.says.fade` | "It fades!" | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.says.show` | "It fades!" | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.says.ram` | "It rams!" | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.says.daze` | "Hit it now!" | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.says.other` | "Hit the ghost!" | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.touchDamage` | 10 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.radiusPx` | 18 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.coverRadiusPx` | 22 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.sprite` | "ghostAdmiral" | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.moves` | "sail" | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.parts.ghostBoat.name` | "Ghost Boat" | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.parts.ghostBoat.touchDamage` | 6 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.parts.ghostBoat.radiusPx` | 6 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.parts.ghostBoat.coverRadiusPx` | 8 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.parts.ghostBoat.sprite` | "ghostBoat" | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.damageMult` | [1, 1.2, 1.4] | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.solidSec` | 9 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.fadeSec` | 2 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.showSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.clearPx` | 60 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.cruisePx` | 78 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.cruisePxPerSec` | 22 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.introSec` | 3 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.restSec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.laneCount` | 3 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.laneEveryPx` | 38 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.laneWidePx` | 14 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.laneWarnSec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.laneDamage` | 14 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.shellCount` | 4 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.shellEverySec` | 0.5 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.shellWarnSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.shellPx` | 24 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.shellDamage` | 12 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.boats` | [2, 2, 3] | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.boatMax` | 4 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.boatShare` | 0.02 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.boatPxPerSec` | 40 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.boatSpreadDeg` | 40 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.boatInPx` | 14 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.ramLeg` | 3 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.ramEvery` | 2 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.ramWarnSec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.ramPxPerSec` | 190 | `web/data/whirl.js` |
| `whirlBosses.ghostAdmiral.dazeSec` | 2 | `web/data/whirl.js` |
| `whirlBosses.davyJones.name` | "Davy Jones" | `web/data/whirl.js` |
| `whirlBosses.davyJones.firstLeg` | 2 | `web/data/whirl.js` |
| `whirlBosses.davyJones.hpMult` | 1.5 | `web/data/whirl.js` |
| `whirlBosses.davyJones.feature` | "davyJones" | `web/data/whirl.js` |
| `whirlBosses.davyJones.says.locker` | "Sail away from him!" | `web/data/whirl.js` |
| `whirlBosses.davyJones.says.dive` | "He dives! Keep moving!" | `web/data/whirl.js` |
| `whirlBosses.davyJones.says.daze` | "Hit him now!" | `web/data/whirl.js` |
| `whirlBosses.davyJones.says.other` | "Hit Davy Jones!" | `web/data/whirl.js` |
| `whirlBosses.davyJones.touchDamage` | 10 | `web/data/whirl.js` |
| `whirlBosses.davyJones.radiusPx` | 20 | `web/data/whirl.js` |
| `whirlBosses.davyJones.coverRadiusPx` | 24 | `web/data/whirl.js` |
| `whirlBosses.davyJones.sprite` | "davyJones" | `web/data/whirl.js` |
| `whirlBosses.davyJones.moves` | "sail" | `web/data/whirl.js` |
| `whirlBosses.davyJones.parts.drownedSailor.name` | "Drowned Sailor" | `web/data/whirl.js` |
| `whirlBosses.davyJones.parts.drownedSailor.touchDamage` | 6 | `web/data/whirl.js` |
| `whirlBosses.davyJones.parts.drownedSailor.radiusPx` | 6 | `web/data/whirl.js` |
| `whirlBosses.davyJones.parts.drownedSailor.coverRadiusPx` | 8 | `web/data/whirl.js` |
| `whirlBosses.davyJones.parts.drownedSailor.sprite` | "drownedSailor" | `web/data/whirl.js` |
| `whirlBosses.davyJones.parts.drownedSailor.pxPerSec` | 36 | `web/data/whirl.js` |
| `whirlBosses.davyJones.damageMult` | [1, 1.2, 1.4] | `web/data/whirl.js` |
| `whirlBosses.davyJones.order` | [["anchors", "locker", "dive"], ["anchors", "locker", "dive"], ["anchors", "dive", "locker"]] | `web/data/whirl.js` |
| `whirlBosses.davyJones.introSec` | 3 | `web/data/whirl.js` |
| `whirlBosses.davyJones.restSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.davyJones.dazeSec` | 2 | `web/data/whirl.js` |
| `whirlBosses.davyJones.wadePxPerSec` | 16 | `web/data/whirl.js` |
| `whirlBosses.davyJones.nearPx` | 60 | `web/data/whirl.js` |
| `whirlBosses.davyJones.crosses` | [1, 2, 3] | `web/data/whirl.js` |
| `whirlBosses.davyJones.chainWarnSec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.davyJones.chainWidePx` | 14 | `web/data/whirl.js` |
| `whirlBosses.davyJones.chainDamage` | 16 | `web/data/whirl.js` |
| `whirlBosses.davyJones.lockerSec` | 2.8 | `web/data/whirl.js` |
| `whirlBosses.davyJones.lockerPx` | 62 | `web/data/whirl.js` |
| `whirlBosses.davyJones.lockerPullPxPerSec` | 40 | `web/data/whirl.js` |
| `whirlBosses.davyJones.lockerDamage` | 18 | `web/data/whirl.js` |
| `whirlBosses.davyJones.underSec` | 1.8 | `web/data/whirl.js` |
| `whirlBosses.davyJones.riseSec` | 1.3 | `web/data/whirl.js` |
| `whirlBosses.davyJones.risePx` | 28 | `web/data/whirl.js` |
| `whirlBosses.davyJones.riseDamage` | 14 | `web/data/whirl.js` |
| `whirlBosses.davyJones.sailors` | [2, 2, 3] | `web/data/whirl.js` |
| `whirlBosses.davyJones.sailorMax` | 4 | `web/data/whirl.js` |
| `whirlBosses.davyJones.sailorShare` | 0.02 | `web/data/whirl.js` |
| `whirlBosses.davyJones.sailorSpreadDeg` | 40 | `web/data/whirl.js` |
| `whirlBosses.davyJones.sailorInPx` | 14 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.name` | "The Giant Squid" | `web/data/whirl.js` |
| `whirlBosses.giantSquid.firstLeg` | 1 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.hpMult` | 2 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.says.jet` | "It takes aim!" | `web/data/whirl.js` |
| `whirlBosses.giantSquid.says.ram` | "Out of its way!" | `web/data/whirl.js` |
| `whirlBosses.giantSquid.says.ink` | "Ink! It slows you!" | `web/data/whirl.js` |
| `whirlBosses.giantSquid.says.daze` | "Hit it now!" | `web/data/whirl.js` |
| `whirlBosses.giantSquid.says.other` | "Hit the squid!" | `web/data/whirl.js` |
| `whirlBosses.giantSquid.touchDamage` | 14 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.radiusPx` | 19 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.coverRadiusPx` | 23 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.sprite` | "giantSquid" | `web/data/whirl.js` |
| `whirlBosses.giantSquid.moves` | "sail" | `web/data/whirl.js` |
| `whirlBosses.giantSquid.damageMult` | [1, 1.2, 1.4] | `web/data/whirl.js` |
| `whirlBosses.giantSquid.order` | [["lash", "jet"], ["lash", "jet", "ink", "jet"], ["lash", "ink", "jet", "lash", "jet", "jet"]] | `web/data/whirl.js` |
| `whirlBosses.giantSquid.introSec` | 3 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.restSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.dazeSec` | 1.4 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.cruisePx` | 70 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.cruisePxPerSec` | 30 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.lashes` | [2, 2, 3] | `web/data/whirl.js` |
| `whirlBosses.giantSquid.lashEverySec` | 0.7 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.lashWarnSec` | 1.1 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.lashPx` | 112 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.lashDeg` | 40 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.lashDamage` | 15 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.inkCount` | 5 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.inkWarnSec` | 0.8 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.inkPx` | 24 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.inkSpreadPx` | 44 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.inkSlowPct` | 40 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.inkSec` | 5 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.jetWarnSec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.jetPxPerSec` | 210 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.trailEverySec` | 0.1 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.trailPx` | 14 | `web/data/whirl.js` |
| `whirlBosses.giantSquid.trailSec` | 4 | `web/data/whirl.js` |
| `whirlBosses.leviathan.name` | "The Leviathan" | `web/data/whirl.js` |
| `whirlBosses.leviathan.firstLeg` | 2 | `web/data/whirl.js` |
| `whirlBosses.leviathan.hpMult` | 2 | `web/data/whirl.js` |
| `whirlBosses.leviathan.says.lunge` | "It takes aim!" | `web/data/whirl.js` |
| `whirlBosses.leviathan.says.ram` | "Out of its way!" | `web/data/whirl.js` |
| `whirlBosses.leviathan.says.thrash` | "Keep off its body!" | `web/data/whirl.js` |
| `whirlBosses.leviathan.says.coil` | "It circles you! Get out!" | `web/data/whirl.js` |
| `whirlBosses.leviathan.says.daze` | "Hit it now!" | `web/data/whirl.js` |
| `whirlBosses.leviathan.says.other` | "Hit it anywhere!" | `web/data/whirl.js` |
| `whirlBosses.leviathan.touchDamage` | 12 | `web/data/whirl.js` |
| `whirlBosses.leviathan.radiusPx` | 15 | `web/data/whirl.js` |
| `whirlBosses.leviathan.coverRadiusPx` | 19 | `web/data/whirl.js` |
| `whirlBosses.leviathan.sprite` | "leviathanHead" | `web/data/whirl.js` |
| `whirlBosses.leviathan.moves` | "sail" | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanCoil.name` | "Leviathan" | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanCoil.touchDamage` | 8 | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanCoil.radiusPx` | 9 | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanCoil.coverRadiusPx` | 12 | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanCoil.sprite` | "leviathanCoil" | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanCoil.body` | true | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanCoil.bodyMult` | 0.5 | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanTail.name` | "Leviathan" | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanTail.touchDamage` | 8 | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanTail.radiusPx` | 7 | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanTail.coverRadiusPx` | 9 | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanTail.sprite` | "leviathanTail" | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanTail.body` | true | `web/data/whirl.js` |
| `whirlBosses.leviathan.parts.leviathanTail.bodyMult` | 0.5 | `web/data/whirl.js` |
| `whirlBosses.leviathan.damageMult` | [1, 1.2, 1.4] | `web/data/whirl.js` |
| `whirlBosses.leviathan.order` | [["lunge", "thrash", "coil"], ["lunge", "thrash", "coil"], ["lunge", "coil", "lunge", "thrash"]] | `web/data/whirl.js` |
| `whirlBosses.leviathan.introSec` | 3 | `web/data/whirl.js` |
| `whirlBosses.leviathan.restSec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.leviathan.dazeSec` | 1.6 | `web/data/whirl.js` |
| `whirlBosses.leviathan.coils` | 7 | `web/data/whirl.js` |
| `whirlBosses.leviathan.coilEveryPx` | 20 | `web/data/whirl.js` |
| `whirlBosses.leviathan.cruisePx` | 80 | `web/data/whirl.js` |
| `whirlBosses.leviathan.cruisePxPerSec` | 44 | `web/data/whirl.js` |
| `whirlBosses.leviathan.lungeWarnSec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.leviathan.lungePxPerSec` | 200 | `web/data/whirl.js` |
| `whirlBosses.leviathan.thrashWarnSec` | 1.3 | `web/data/whirl.js` |
| `whirlBosses.leviathan.thrashPx` | 27 | `web/data/whirl.js` |
| `whirlBosses.leviathan.thrashDamage` | 14 | `web/data/whirl.js` |
| `whirlBosses.leviathan.coilSec` | 1.5 | `web/data/whirl.js` |
| `whirlBosses.leviathan.coilPx` | 58 | `web/data/whirl.js` |
| `whirlBosses.leviathan.coilInPx` | 30 | `web/data/whirl.js` |
| `whirlBosses.leviathan.coilPxPerSec` | 240 | `web/data/whirl.js` |
| `whirlBosses.leviathan.coilDamage` | 18 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.name` | "The Skeleton Ship" | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.firstLeg` | 2 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.hpMult` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.says.crew` | "Its crew is coming!" | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.says.mend` | "Its crew mends it! Sink them!" | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.says.bones` | "Slip between the bones!" | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.says.skulls` | "Skulls! Keep moving!" | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.says.other` | "Hit the Skeleton Ship!" | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.touchDamage` | 10 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.radiusPx` | 21 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.coverRadiusPx` | 25 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.sprite` | "skeletonShip" | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.moves` | "sail" | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.parts.boneBoat.name` | "Bone Boat" | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.parts.boneBoat.touchDamage` | 6 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.parts.boneBoat.radiusPx` | 7 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.parts.boneBoat.coverRadiusPx` | 9 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.parts.boneBoat.sprite` | "boneBoat" | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.parts.boneBoat.pxPerSec` | 34 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.damageMult` | [1, 1.2, 1.4] | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.order` | [["crew", "bones", "skulls", "mend"], ["crew", "bones", "skulls", "mend"], ["crew", "skulls", "mend", "bones"]] | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.introSec` | 3 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.restSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.dazeSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.cruisePx` | 74 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.cruisePxPerSec` | 22 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.crew` | [3, 3, 4] | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.crewMax` | 6 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.crewShare` | 0.03 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.crewSpreadDeg` | 30 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.crewInPx` | 14 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.crewSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.mendSec` | 3 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.mendShare` | 0.03 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.boneLanes` | [5, 5, 7] | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.boneFanDeg` | 30 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.boneWidePx` | 12 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.boneWarnSec` | 1.3 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.boneDamage` | 15 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.skulls` | [4, 4, 5] | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.skullSalvos` | 3 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.skullEverySec` | 0.7 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.skullWarnSec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.skullPx` | 22 | `web/data/whirl.js` |
| `whirlBosses.skeletonShip.skullDamage` | 11 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.name` | "The Giant Mermaid" | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.firstLeg` | 1 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.hpMult` | 1.5 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.says.song` | "Find the quiet water!" | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.says.tail` | "Splashes! Sail aside!" | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.says.bubbles` | "Pop her bubbles!" | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.says.daze` | "She is out of breath! Hit her!" | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.says.other` | "Hit the Giant Mermaid!" | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.touchDamage` | 10 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.radiusPx` | 18 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.coverRadiusPx` | 24 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.sprite` | "giantMermaid" | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.moves` | "sail" | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.parts.songBubble.name` | "Song Bubble" | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.parts.songBubble.touchDamage` | 7 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.parts.songBubble.radiusPx` | 9 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.parts.songBubble.coverRadiusPx` | 10 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.parts.songBubble.sprite` | "songBubble" | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.parts.songBubble.pxPerSec` | 26 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.damageMult` | [1, 1.2, 1.4] | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.order` | [["song", "tail", "bubbles"], ["song", "tail", "bubbles"], ["song", "tail", "bubbles", "tail"]] | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.introSec` | 3 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.restSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.dazeSec` | 1.8 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.cruisePx` | 45 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.cruisePxPerSec` | 20 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.notes` | [2, 3, 4] | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.noteSec` | 1.7 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.quietDeg` | 70 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.songMovePx` | 30 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.songDamage` | 13 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.splashRows` | [1, 3, 3] | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.splashFanDeg` | 45 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.splashPx` | 21 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.splashStepPx` | 34 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.splashEverySec` | 0.15 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.splashWarnSec` | 1.1 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.splashDamage` | 14 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.bubbles` | [2, 3, 4] | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.bubbleMax` | 6 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.bubbleShare` | 0.025 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.bubbleSpreadDeg` | 35 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.bubbleInPx` | 14 | `web/data/whirl.js` |
| `whirlBosses.giantMermaid.bubbleSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.poseidon.name` | "Poseidon" | `web/data/whirl.js` |
| `whirlBosses.poseidon.firstLeg` | 3 | `web/data/whirl.js` |
| `whirlBosses.poseidon.hpMult` | 2 | `web/data/whirl.js` |
| `whirlBosses.poseidon.says.tide` | "The sea parts! Get in the gap!" | `web/data/whirl.js` |
| `whirlBosses.poseidon.says.trident` | "His trident! Dodge!" | `web/data/whirl.js` |
| `whirlBosses.poseidon.says.storm` | "Lightning! Keep moving!" | `web/data/whirl.js` |
| `whirlBosses.poseidon.says.tritons` | "Tritons are coming!" | `web/data/whirl.js` |
| `whirlBosses.poseidon.says.wrath` | "Poseidon is angry!" | `web/data/whirl.js` |
| `whirlBosses.poseidon.says.daze` | "He is spent! Hit him now!" | `web/data/whirl.js` |
| `whirlBosses.poseidon.says.other` | "Hit Poseidon!" | `web/data/whirl.js` |
| `whirlBosses.poseidon.touchDamage` | 12 | `web/data/whirl.js` |
| `whirlBosses.poseidon.radiusPx` | 20 | `web/data/whirl.js` |
| `whirlBosses.poseidon.coverRadiusPx` | 27 | `web/data/whirl.js` |
| `whirlBosses.poseidon.sprite` | "poseidon" | `web/data/whirl.js` |
| `whirlBosses.poseidon.moves` | "sail" | `web/data/whirl.js` |
| `whirlBosses.poseidon.parts.triton.name` | "Triton" | `web/data/whirl.js` |
| `whirlBosses.poseidon.parts.triton.touchDamage` | 6 | `web/data/whirl.js` |
| `whirlBosses.poseidon.parts.triton.radiusPx` | 7 | `web/data/whirl.js` |
| `whirlBosses.poseidon.parts.triton.coverRadiusPx` | 9 | `web/data/whirl.js` |
| `whirlBosses.poseidon.parts.triton.sprite` | "triton" | `web/data/whirl.js` |
| `whirlBosses.poseidon.parts.triton.pxPerSec` | 36 | `web/data/whirl.js` |
| `whirlBosses.poseidon.damageMult` | [1, 1.2, 1.4] | `web/data/whirl.js` |
| `whirlBosses.poseidon.order` | [["trident", "tide", "tritons", "storm", "tide"], ["trident", "tide", "tritons", "storm", "tide"], ["trident", "tide", "tritons", "storm", "tide"]] | `web/data/whirl.js` |
| `whirlBosses.poseidon.introSec` | 3 | `web/data/whirl.js` |
| `whirlBosses.poseidon.restSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.poseidon.dazeSec` | 1.8 | `web/data/whirl.js` |
| `whirlBosses.poseidon.cruisePx` | 50 | `web/data/whirl.js` |
| `whirlBosses.poseidon.cruisePxPerSec` | 24 | `web/data/whirl.js` |
| `whirlBosses.poseidon.tides` | [1, 2] | `web/data/whirl.js` |
| `whirlBosses.poseidon.tideSec` | 1.8 | `web/data/whirl.js` |
| `whirlBosses.poseidon.partPx` | 50 | `web/data/whirl.js` |
| `whirlBosses.poseidon.partMovePx` | 28 | `web/data/whirl.js` |
| `whirlBosses.poseidon.partInPx` | 40 | `web/data/whirl.js` |
| `whirlBosses.poseidon.tideDamage` | 18 | `web/data/whirl.js` |
| `whirlBosses.poseidon.throws` | [2, 3] | `web/data/whirl.js` |
| `whirlBosses.poseidon.throwEverySec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.poseidon.throwWarnSec` | 1.2 | `web/data/whirl.js` |
| `whirlBosses.poseidon.prongDeg` | 28 | `web/data/whirl.js` |
| `whirlBosses.poseidon.prongPx` | 16 | `web/data/whirl.js` |
| `whirlBosses.poseidon.prongDamage` | 16 | `web/data/whirl.js` |
| `whirlBosses.poseidon.rounds` | [3, 4] | `web/data/whirl.js` |
| `whirlBosses.poseidon.roundEverySec` | 0.7 | `web/data/whirl.js` |
| `whirlBosses.poseidon.boltWarnSec` | 1.1 | `web/data/whirl.js` |
| `whirlBosses.poseidon.bolts` | 6 | `web/data/whirl.js` |
| `whirlBosses.poseidon.boltPx` | 20 | `web/data/whirl.js` |
| `whirlBosses.poseidon.boltDamage` | 13 | `web/data/whirl.js` |
| `whirlBosses.poseidon.tritons` | 3 | `web/data/whirl.js` |
| `whirlBosses.poseidon.tritonMax` | 6 | `web/data/whirl.js` |
| `whirlBosses.poseidon.tritonShare` | 0.02 | `web/data/whirl.js` |
| `whirlBosses.poseidon.tritonSpreadDeg` | 32 | `web/data/whirl.js` |
| `whirlBosses.poseidon.tritonInPx` | 14 | `web/data/whirl.js` |
| `whirlBosses.poseidon.tritonSec` | 1 | `web/data/whirl.js` |
| `whirlBosses.poseidon.angryAt` | 0.6 | `web/data/whirl.js` |
| `whirlBosses.poseidon.wrathSec` | 1.5 | `web/data/whirl.js` |
| `whirlBosses.poseidon.angryRestSec` | 0.5 | `web/data/whirl.js` |
| `crowd.maxPushPx` | 1.0 (must stay below `ship.speedPxPerSec` ÷ `sim.tickHz`) | `web/data/sim.js` |
| `limits.shotHitMemory` | 12 (was 8; must be at least the highest `pierce`, 9) | `web/data/sim.js` |
| `limits.harpoons`, `limits.harpoonHitMemory` | 8, 12 | `web/data/sim.js` |
| `limits.boarders`, `limits.flares` | 8, 64 | `web/data/sim.js` |
| `pad.deadZonePx` | 8 (CSS px) | `web/data/input.js` |
| `pad.fullPx` | 48 (CSS px) | `web/data/input.js` |
| `gamepad.deadZone`, `gamepad.full`, `gamepad.menuAt` | 0.2, 0.9, 0.5 | `web/data/input.js` |
| `gamepad.repeatFirstSec`, `gamepad.repeatSec` | 0.4, 0.14 | `web/data/input.js` |
| `hud.buoyArrowInsetPx` | 16 (CSS px) | `web/data/hud.js` |
| `hud.foeBars.fadeSec`, `hud.foeBars.waitSec` | 0.2, 0.5 (1.4.39) | `web/data/hud.js` |
| `hud.foeBars.roomX`, `hud.foeBars.roomY` | 3, 2 (game px; 1.4.39) | `web/data/hud.js` |
| `ship.hull` | 100 | `web/data/ship.js` |
| `ship.speedPxPerSec` | 80 | `web/data/ship.js` |
| `ship.accelPxPerSec2` | 400 | `web/data/ship.js` |
| `ship.turnDegPerSec` | 360 | `web/data/ship.js` |
| `ship.steerDegPerSec` | 540 (0.4.0) | `web/data/ship.js` |
| `ship.radiusPx` | 8 | `web/data/ship.js` |
| `ship.pickupRadiusPx` | 28 | `web/data/ship.js` |
| `ship.hullRegenPerSec` | 0 | `web/data/ship.js` |
| `stats.minCooldownMult` | 0.4 | `web/data/ship.js` |
| `gun.mode` | "allAround" (owner's decision) | `web/data/weapons.js` |
| `gun.sideSpreadDeg` | 20 (unused alternate, sides only) | `web/data/weapons.js` |
| `gun.critDamagePct` | 50 | `web/data/weapons.js` |
| `gun.sideArcDeg` | 45 (unused alternate, sides only) | `web/data/weapons.js` |
| `slots.weapons` | 6 | `web/data/weapons.js` |
| `weapons.maxLevel` | 6 (the owner, 2026-12-25; was 8) | `web/data/weapons.js` |
| `weapons.deckCannons` | damage 10, cooldownSec 1.0, rangePx 140, shots 1, shotSpeedPxPerSec 220, pierce 1, levels as in section 3 | `web/data/weapons.js` |
| `weapons.powderKegs` | damage 25, cooldownSec 2.5, count 1, armSec 0.3, fuseSec 2, blastPx 24, levels as in section 3 | `web/data/weapons.js` |
| `weapons.parrot` | damage 6, count 1, orbitPx 36, orbitDegPerSec 180, bodyPx 6, hitIntervalSec 0.5, levels as in section 3 | `web/data/weapons.js` |
| `weapons.mortar` | damage 30, cooldownSec 3.0, rangePx 160, shells 1, flightSec 0.8, blastPx 28, levels as in section 3 | `web/data/weapons.js` |
| `weapons.swivelGun` | damage 8, cooldownSec 0.3, rangePx 130, arcDeg 20, shots 1, gapPx 5, shotSpeedPxPerSec 260, pierce 1, shotRadiusPx 2, levels as in the table | `web/data/weapons.js` |
| `weapons.grapeshot` | damage 5, cooldownSec 1.4, rangePx 75, coneDeg 50, shots 5, shotSpeedPxPerSec 240, pierce 1, shotRadiusPx 2, levels as in the table | `web/data/weapons.js` |
| `weapons.chainShot` | damage 14, cooldownSec 2.6, rangePx 160, shots 1, shotSpeedPxPerSec 130, pierce 5, shotRadiusPx 8, slowPct 40, slowSec 1.5, levels as in the table | `web/data/weapons.js` |
| `weapons.harpoonLine` | damage 30, cooldownSec 3.0, rangePx 150, hooks 1, pullPx 70, pullSec 0.5, stopPx 34, dragDamage 10, levels as in the table | `web/data/weapons.js` |
| `weapons.boardingCrew` | damage 5, cooldownSec 6, boarders 2, leapPx 80, aboardSec 4, hitIntervalSec 0.5, recallPx 170, levels as in the table | `web/data/weapons.js` |
| `weapons.signalFlares` | damage 5, cooldownSec 2.0, flares 1, distPx [35, 50, 65, 80], flightSec 0.5, burnSec 3, burnTickSec 0.5, patchPx 18, levels as in the table | `web/data/weapons.js` |
| `weapons.*.weight` | 1 | `web/data/weapons.js` |
| `evo.minLeg` | 2 | `web/data/weapons.js` |
| `evo.weaponLevel` | 6 (balance pass 2, 2026-12-22; was 8) | `web/data/weapons.js` |
| `evo.recipes` | [deckCannons + masterGunner = thunderBattery, powderKegs + powderMonkey = blackpowderWake, parrot + lookout = stormParrot, harpoonLine + sailmaker = tideTakerLine, chainShot + spyglass = mastBreaker, swivelGun + ironFigurehead = ramBattery, boardingCrew + shipsCook = boardingParty, grapeshot + salvager = scrapStorm, signalFlares + luckyDoubloon = starfall, mortar + carpenter = earthshaker] | `web/data/weapons.js` |
| `evo.thunderBattery.extraShots` | 1 (balance pass 2, 2026-12-22; was 2) | `web/data/weapons.js` |
| `evo.thunderBattery.ringEvery` | 4 | `web/data/weapons.js` |
| `evo.thunderBattery.ringShots` | 10 (balance pass 2, 2026-12-22; was 12) | `web/data/weapons.js` |
| `evo.blackpowderWake.cooldownMult` | 0.5 | `web/data/weapons.js` |
| `evo.blackpowderWake.chainPx` | 40 | `web/data/weapons.js` |
| `evo.stormParrot.boltSec`, `evo.stormParrot.boltDamage`, `evo.stormParrot.gatherSec` | 2, 70, 45 | `web/data/weapons.js` |
| `evo.tideTakerLine.extraHooks`, `evo.tideTakerLine.whipDamage`, `evo.tideTakerLine.whipPx` | 1, 40, 28 | `web/data/weapons.js` |
| `evo.mastBreaker.radiusMult`, `evo.mastBreaker.slowPct`, `evo.mastBreaker.holdSec` | 1.5, 100, 1.0 | `web/data/weapons.js` |
| `evo.ramBattery.ramDamage`, `evo.ramBattery.ramShots`, `evo.ramBattery.ramSpreadDeg`, `evo.ramBattery.ramEverySec` | 40, 8, 120, 0.5 | `web/data/weapons.js` |
| `evo.boardingParty.extraBoarders` | 2 | `web/data/weapons.js` |
| `evo.scrapStorm.cones` | 3 | `web/data/weapons.js` |
| `evo.earthshaker.hopPx`, `evo.earthshaker.hopShare` | 34, 0.5 | `web/data/weapons.js` |
| `evo.unionLevel` | 6 | `web/data/weapons.js` |
| `evo.unions` | [mortar + powderKegs = volcanoMortar, parrot + signalFlares = firebird] | `web/data/weapons.js` |
| `evo.volcanoMortar.kegShare` | 1 | `web/data/weapons.js` |
| `evo.firebird.trailSec`, `evo.firebird.trailBurnSec` | 0.8, 2.5 | `web/data/weapons.js` |
| `evo.starfall.extraFlares`, `evo.starfall.starDamage`, `evo.starfall.burnSec` | 1, 25, 2 (extra flares were 2 and star damage 35; `burnSec` is new in balance pass 2, 2026-12-22; it was the base weapon's 4 at level 8) | `web/data/weapons.js` |
| `slots.crew` | 6 | `web/data/crew.js` |
| `crew.maxLevel` | 5 | `web/data/crew.js` |
| `crew.masterGunner.damagePct` | 10 | `web/data/crew.js` |
| `crew.powderMonkey.cooldownCutPct` | 8 | `web/data/crew.js` |
| `crew.lookout.pickupPct` | 20 | `web/data/crew.js` |
| `crew.carpenter.hullPerSec` | 0.2 | `web/data/crew.js` |
| `crew.shipsCook.maxHull` | 20 | `web/data/crew.js` |
| `crew.sailmaker.speedPct` | 8 | `web/data/crew.js` |
| `crew.luckyDoubloon.rerollsPerLevel` | 1 | `web/data/crew.js` |
| `crew.salvager.hullPerSink` | 0.1 (per Salvager level; tried in the healing study; even steps per level are Skua's starting choice) | `web/data/crew.js` |
| `crew.spyglass.reachPct` | 8 | `web/data/crew.js` |
| `crew.ironFigurehead.hitCutPct` | 6 | `web/data/crew.js` |
| `crew.quartermaster.goldPct` | 8 | `web/data/crew.js` |
| `crew.shipsCat.xpPct` | 8 | `web/data/crew.js` |
| `crew.*.weight` | 1 | `web/data/crew.js` |
| `chest.fallbackGold` | 25 | `web/data/enemies.js` |
| `chest.prizeWeights` | { 1: 94, 3: 5, 5: 1 } | `web/data/enemies.js` |
| `chest.manyRevealSec` | 9 | `web/data/enemies.js` |
| `chest.driftPxPerSec` | 160 (0.4.9; was 140, and 0 before balance pass 2) | `web/data/enemies.js` |
| `foe.touchCooldownSec` | 0.5 | `web/data/enemies.js` |
| `foe.recycleDistPx` | 600 | `web/data/enemies.js` |
| `foes.raider`, `foes.shark`, `foes.fireShip`, `foes.seaHorse`, `foes.crab`, `foes.tuna`, `foes.squid`, `foes.mermaid`, `foes.sloop`, `foes.whale`, `foes.ghostShip`, `foes.gull`, `foes.moonJelly`, `foes.littleJelly`, `foes.drummer`, `foes.barge`, `foes.turtle`, `foes.crabNest`, `foes.seaSerpent`, `foes.greatWhite`, `foes.oldSnapper`, `foes.queenJelly` | hp, speedPxPerSec (not used by the squid, FOE-10), touchDamage, radiusPx, coverRadiusPx, gem, coinChance, coinValue, firstLeg: as in the foe table, section 4; move: "chase" (Raider, Shark, Fire Ship, Crab, both jellies, Sea Serpent), "fade" (Ghost Ship), "thief" (Gull), "shell" (Turtle), "nest" (Crab Nest), and "keepDistance" also for the Drummer and Barge, "wobble" (Sea Horse), "jet" (Squid), "dive" (Mermaid), "keepDistance" (Sloop), "charge" (Whale), "swimPast" (Tuna) | `web/data/enemies.js` |
| `foes.seaHorse.wobblePx`, `foes.seaHorse.wobbleHz` | 10, 1 | `web/data/enemies.js` |
| `foes.squid.jetSec`, `foes.squid.jetSpeedPxPerSec` | 0.5, 110 | `web/data/enemies.js` |
| `foes.squid.driftSec`, `foes.squid.driftSpeedPxPerSec` | 1.0, 15 | `web/data/enemies.js` |
| `foes.mermaid.diveEverySec`, `foes.mermaid.diveSec` | 5, 1.5 | `web/data/enemies.js` |
| `foes.ghostShip.solidSec`, `foes.ghostShip.fadeSec` | 4, 2.5 | `web/data/enemies.js` |
| `foes.gull.everySec`, `foes.gull.seekPx`, `foes.gull.carryMax`, `foes.gull.huntSec`, `foes.gull.shyPx`, `foes.gull.escapePx` | 40, 220, 6, 12, 50, 280 | `web/data/enemies.js` |
| `foes.drummer.holdRangePx`, `foes.drummer.auraPx`, `foes.drummer.hasteMult` | 95, 90, 1.2 | `web/data/enemies.js` |
| `foes.barge.holdRangePx`, `foes.barge.bombSec`, `foes.barge.bombRangePx`, `foes.barge.bombFlightSec`, `foes.barge.bombBlastPx`, `foes.barge.bombDamage` | 140, 4, 190, 1.6, 22, 16 | `web/data/enemies.js` |
| `foes.greatWhite.chargeEverySec`, `foes.greatWhite.chargeRangePx`, `foes.greatWhite.chargeSpeedMult`, `foes.greatWhite.chargeSec` | 5, 160, 3, 1 | `web/data/enemies.js` |
| `foes.oldSnapper.openSec`, `foes.oldSnapper.shutSec`, `foes.oldSnapper.shutDamageMult` | 4, 2, 0.5 | `web/data/enemies.js` |
| `foes.queenJelly.splitsInto` | "littleJelly" | `web/data/enemies.js` |
| `foes.queenJelly.splitCount`, `foes.queenJelly.splitPx` | 8, 18 | `web/data/enemies.js` |
| `foes.turtle.openSec`, `foes.turtle.shutSec`, `foes.turtle.shutDamageMult` | 3, 2, 0.5 | `web/data/enemies.js` |
| `foes.crabNest.everySec`, `foes.crabNest.nearPx`, `foes.crabNest.farPx`, `foes.crabNest.broodSec`, `foes.crabNest.broodRangePx` | 60, 250, 450, 4, 260 | `web/data/enemies.js` |
| `foes.crabNest.broods` | "crab" | `web/data/enemies.js` |
| `limits.bombs` | 40 | `web/data/sim.js` |
| `foes.moonJelly.splitsInto` | "littleJelly" | `web/data/enemies.js` |
| `foes.moonJelly.splitCount`, `foes.moonJelly.splitPx` | 3, 8 | `web/data/enemies.js` |
| `foes.sloop.holdRangePx` | 110 | `web/data/enemies.js` |
| `foes.sloop.shotSec`, `foes.sloop.shotRangePx` | 2.5, 200 | `web/data/enemies.js` |
| `foes.sloop.shotSpeedPxPerSec`, `foes.sloop.shotDamage` | 100, 10 (balance pass 1; the shot damage was 6) | `web/data/enemies.js` |
| `foes.sloop.shotRadiusPx` | 2 | `web/data/enemies.js` |
| `foes.whale.chargeEverySec`, `foes.whale.chargeRangePx` | 6, 150 | `web/data/enemies.js` |
| `foes.whale.chargeSpeedMult`, `foes.whale.chargeSec` | 3, 1 | `web/data/enemies.js` |
| `foes.tuna.everySec` | 50 | `web/data/enemies.js` |
| `healthPack.hull` | 20 | `web/data/enemies.js` |
| `flotsam.everySec` | 25 (tried in the healing study) | `web/data/flotsam.js` |
| `flotsam.minDistPx`, `flotsam.maxDistPx` | 48, 80 (Skua's starting choice; the max must stay below `view.refH` ÷ 2) | `web/data/flotsam.js` |
| `flotsam.maxOnSea` | 2 (Skua's starting choice) | `web/data/flotsam.js` |
| `flotsam.radiusPx` | 6 (Skua's starting choice; Heron updates it with the sprite) | `web/data/flotsam.js` |
| `boss.id` | "fortBarnacle" | `web/data/enemies.js` |
| `boss.hp` | 24000 (0.4.3; was 9000, and 6000 before balance pass 1) | `web/data/enemies.js` |
| `boss.speedPxPerSec` | 20 | `web/data/enemies.js` |
| `boss.touchDamage` | 25 | `web/data/enemies.js` |
| `boss.radiusPx`, `boss.coverRadiusPx` | 30, 32 | `web/data/enemies.js` |
| `boss.volleyShots` | 12 | `web/data/enemies.js` |
| `boss.shotSpeedPxPerSec` | 90 | `web/data/enemies.js` |
| `boss.shotRangePx` | 300 (farther than across the arena, BOSS-9) | `web/data/enemies.js` |
| `boss.shotRadiusPx` | 3 | `web/data/enemies.js` |
| `boss.shotDamage` | 12 (balance pass 1; was 8) | `web/data/enemies.js` |
| `boss.omenSec` | 12 (Corvin's pick, 2026-12-25) | `web/data/enemies.js` |
| `boss.riseRadiusPx` | 48 | `web/data/enemies.js` |
| `boss.introSec` | 3 (0.4.3, like every row down to `spiralDamage`; the draft said 2) | `web/data/enemies.js` |
| `boss.attackMaxDamage` | 30 | `web/data/enemies.js` |
| `boss.attackMaxShare` | 0.3 | `web/data/enemies.js` |
| `boss.stageAttacks` | as in the stage table, BOSS-19 | `web/data/enemies.js` |
| `boss.restSec` | [2.5, 2, 1.5] | `web/data/enemies.js` |
| `boss.stageRestSec` | 2 | `web/data/enemies.js` |
| `boss.stageSaySec` | 3 | `web/data/enemies.js` |
| `boss.chargeWarnSec` | 1.2 | `web/data/enemies.js` |
| `boss.chargeSpeedPxPerSec` | 240 | `web/data/enemies.js` |
| `boss.chargeDazeSec` | 1.5 | `web/data/enemies.js` |
| `boss.slamsWarnSec` | 1.2 | `web/data/enemies.js` |
| `boss.slamRadiusPx` | 26 | `web/data/enemies.js` |
| `boss.slamGapPx` | 78 | `web/data/enemies.js` |
| `boss.slamDamage` | 18 | `web/data/enemies.js` |
| `boss.slamCircles` | [1, 3, 5] | `web/data/enemies.js` |
| `boss.crabsWarnSec` | 1 | `web/data/enemies.js` |
| `boss.crabCount` | 4 | `web/data/enemies.js` |
| `boss.crabMax` | 8 | `web/data/enemies.js` |
| `boss.ringWarnSec` | 1 | `web/data/enemies.js` |
| `boss.spiralWarnSec` | 1 | `web/data/enemies.js` |
| `boss.spiralSec` | 4 | `web/data/enemies.js` |
| `boss.spiralEverySec` | 0.15 | `web/data/enemies.js` |
| `boss.spiralDegPerSec` | 40 | `web/data/enemies.js` |
| `boss.spiralDamage` | 8 | `web/data/enemies.js` |
| `boss.squallAfterSec` | 450 (0.9.6; was 420) | `web/data/enemies.js` |
| `boss.squallDamagePerSec` | 1 (0.3.1; also how much is added each step) | `web/data/enemies.js` |
| `boss.squallStepSec` | 15 (0.3.1) | `web/data/enemies.js` |
| `boss.squallWarnSec` | 10 (0.3.1) | `web/data/enemies.js` |
| `waves.leg1.ratePerMin` | [1.5, 2.4, 3.3, 4.1] (balance pass 2, 2026-12-22; was [1.5, 2.2, 3.0, 3.8, 4.5]) | `web/data/waves.js` |
| `waves.leg1.mixPerMin` | as in the wave table, section 4 | `web/data/waves.js` |
| `waves.leg1.elitesAtSec` | [130, 190] | `web/data/waves.js` |
| `waves.leg2.ratePerMin` | [1.5, 2.2, 3.0, 3.8, 4.5] | `web/data/waves.js` |
| `waves.leg2.mixPerMin` | as in the leg 2 table | `web/data/waves.js` |
| `waves.leg2.elitesAtSec` | [120, 200] | `web/data/waves.js` |
| `waves.leg2.elites` | ["seaSerpent", "greatWhite", "oldSnapper", "queenJelly"] | `web/data/waves.js` |
| `waves.leg2.swarm` | foe shark, count 12, gapPx 9, atSec [75, 135, 195, 255] | `web/data/waves.js` |
| `waves.leg3.ratePerMin` | [1.7, 2.4, 3.2, 4.0, 4.7] | `web/data/waves.js` |
| `waves.leg3.mixPerMin` | as in the leg 3 table | `web/data/waves.js` |
| `waves.leg3.elitesAtSec` | [70, 200] | `web/data/waves.js` |
| `waves.leg3.elites` | ["seaSerpent", "greatWhite", "oldSnapper", "queenJelly"] | `web/data/waves.js` |
| `waves.leg3.swarm` | foe fireShip, count 8, gapPx 14, atSec [90, 150, 210] | `web/data/waves.js` |
| `swarm.outPx` | 40 | `web/data/waves.js` |
| `wave.lullsEnabled` | true | `web/data/waves.js` |
| `wave.surgeSec` | 45 (owner agreed) | `web/data/waves.js` |
| `wave.lullSec` | 15 (owner agreed) | `web/data/waves.js` |
| `wave.lullRateMult` | 0.15 | `web/data/waves.js` |
| `caps.enabled` | true | `web/data/waves.js` |
| `caps.maxAlive` | [200, 220, 240] by leg (owner-approved 2026-12-21 following Petrel's playtest; was 200, 250, 300) | `web/data/waves.js` |
| `caps.maxCoverage` | 0.25 (owner agreed; keeping it fixed as foes grow is Skua's starting choice) | `web/data/waves.js` |
| `caps.lullTargetCoverage` | 0.10 | `web/data/waves.js` |
| `coverage.cellPx` | 5 | `web/data/waves.js` |
| `xp.first` | 3 (balance pass 1, 2026-12-21; was 6) | `web/data/xp.js` |
| `xp.growth` | 1 (balance pass 1; was 4) | `web/data/xp.js` |
| `xp.curve` | 0.3 (balance pass 1; was 0.35) | `web/data/xp.js` |
| `gems.value` | small 1, medium 5, large 25 | `web/data/xp.js` |
| `gems.max` | 400 | `web/data/xp.js` |
| `coins.max` | 200 | `web/data/xp.js` |
| `pickup.flySpeedPxPerSec` | 240 | `web/data/xp.js` |
| `rarity.fromSec` | [0, 120, 300, 420] | `web/data/rarity.js` |
| `rarity.weights` | [60, 25, 11, 4] | `web/data/rarity.js` |
| `rarity.chestWeights` | [0, 60, 30, 10] | `web/data/rarity.js` |
| `rarity.damagePct` | [0, 2, 4, 8] | `web/data/rarity.js` |
| `rarity.crewShare` | [0, 0.1, 0.25, 0.5] | `web/data/rarity.js` |
| `rarity.priceMult` | [1, 1.2, 1.5, 2] | `web/data/rarity.js` |
| `curses.fromSec` | 120 | `web/data/rarity.js` |
| `curses.chancePct` | 10 | `web/data/rarity.js` |
| `curses.max` | 2 | `web/data/rarity.js` |
| `curses.minHull` | 20 | `web/data/rarity.js` |
| `curses.items.*` | Widow's Powder: +30% damage, -30 hull; Bloody Sails: +25% speed, hits hurt 20% more; Miser's Purse: +60% gold, -15% XP; Cracked Hourglass: -20% cooldowns; Siren's Lantern: +10% damage; Last Plank: -30 hull, 30% of the hull back | `web/data/rarity.js` |
| `levelUp.inputLockSec` | 0.4 | `web/data/levelup.js` |
| `levelUp.cards` | 3 (owner agreed) | `web/data/levelup.js` |
| `levelUp.ownedWeightMult` | 3 (balance pass 2, 2026-12-22; was 1.5) | `web/data/levelup.js` |
| `levelUp.rerolls` | 3 | `web/data/levelup.js` |
| `levelUp.banishes` | 1 | `web/data/levelup.js` |
| `levelUp.skipGold` | 5 | `web/data/levelup.js` |
| `levelUp.patchHull` | 20 | `web/data/levelup.js` |
| `levelUp.goldPouch` | 15 | `web/data/levelup.js` |
| `shop.offers` | 4 | `web/data/shop.js` |
| `shop.price` | newWeapon 40, weaponLevel 25, newCrew 30, crewLevel 20 | `web/data/shop.js` |
| `shop.portPriceMult` | [1, 1.25] | `web/data/shop.js` |
| `shop.rerollBase` | 5 | `web/data/shop.js` |
| `shop.buysPerPort` | 4 (0.4.0) | `web/data/shop.js` |
| `shop.rerollsPerPort` | 1 (0.3.2; replaces `rerollStep`) | `web/data/shop.js` |
| `shop.repairHull` | 10 | `web/data/shop.js` |
| `shop.repairPrice` | 5 | `web/data/shop.js` |
| `bones.dice`, `bones.faces` | 3, 6 | `web/data/tavern.js` |
| `bones.regulars` | Salty Meg and Barnacle Ben, each `trust` 1 and `bluffPct` 5 | `web/data/tavern.js` |
| `kegs.playsPerPort`, `kegs.pays` | 1, 2 | `web/data/tavern.js` |
| `kegs.swaps`, `kegs.swapSec` | [7, 10], [0.5, 0.4] (the port after leg 1, after leg 2) | `web/data/tavern.js` |
| `wager.playsPerPort`, `wager.maxStake`, `wager.hullShare`, `wager.pays` | 1, 30, 0.5, 2 | `web/data/tavern.js` |
| `treasure.fromLeg`, `treasure.fromSec`, `treasure.jitterSec` | 2, 40, 60 | `web/data/treasure.js` |
| `treasure.distPx`, `treasure.staySec`, `treasure.touchPx` | 170, 40, 22 | `web/data/treasure.js` |
| `treasure.hullShare`, `treasure.keepShare`, `treasure.huntSec` | 0.35, 0.1, 90 | `web/data/treasure.js` |
| `save.runKey` | broadside.run | `web/data/meta.js` |
| `save.runsPaid`, `save.runsPaidLeast` | 60, 12 | `web/data/meta.js` |
| `save.backups` | 3 | `web/data/meta.js` |
| `update.askEverySec`, `update.askAgainSec` | 600, 20 | `web/data/meta.js` |
| `update.checkMostSec`, `update.saySec`, `update.startMostSec` | 10, 6, 3 | `web/data/meta.js` |
| `update.reloadMostSec`, `update.lookEverySec`, `update.lookMostSec`, `update.stepSec` | 10, 1, 2, 0.1 | `web/data/meta.js` |
| `account.sendAfterSec` | 3 | `web/data/account.js` |
| `account.retrySec`, `account.retryMostSec` | 60, 3600 | `web/data/account.js` |
| `account.fullWaitSec` | 14400 | `web/data/account.js` |
| `account.passwordMin` | 8 | `web/data/account.js` |
| `logbook.bestRuns` | 10 | `web/data/logbook.js` |
| `tempest.doubloonPct` | 15 | `web/data/tempest.js` |
| `captains.keepsake.price`, `captains.keepsake.level` | 120, 1 | `web/data/captains.js` |
| `tavern.games` | ["highTide", "wheel", "bones", "kegs", "wager"] | `web/data/tavern.js` |
| `tavern.playsPerPort` | 3 | `web/data/tavern.js` |
| `tavern.minStake` | 5 | `web/data/tavern.js` |
| `tavern.maxStakeShare` | 0.2 | `web/data/tavern.js` |
| `tavern.minReturn` | 1.00 | `web/data/tavern.js` |
| `tavern.maxReturn` | 1.15 | `web/data/tavern.js` |
| `tavern.botPlays` | 1,000,000 | `web/data/tavern.js` |
| `tavern.botToleranceSE` | 4 (standard errors) | `web/data/tavern.js` |
| `tavern.familyMode` | false (owner agreed) | `web/data/tavern.js` |
| `highTide.topCard` | 10 | `web/data/tavern.js` |
| `highTide.returnTarget` | 1.03 | `web/data/tavern.js` |
| `highTide.maxGuesses` | 4 | `web/data/tavern.js` |
| `wheel.fee` | 15 | `web/data/tavern.js` |
| `wheel.spinsPerPort` | 1 | `web/data/tavern.js` |
| `wheel.slices` | as in the Wheel table, section 7 (weights 40, 25, 15, 10, 10) | `web/data/tavern.js` |
| `wheel.patchFullHullGold` | 5 | `web/data/tavern.js` |
| `wheel.emptyUpgradeGold` | 5 | `web/data/tavern.js` |
| `meta.goldPerDoubloon` | 10 (owner agreed) | `web/data/meta.js` |
| `meta.winMult` | 1.5 (owner agreed) | `web/data/meta.js` |
| `meta.shipyard` | as in the Shipyard table, section 8 | `web/data/meta.js` |
| `hulls.sloop.price`, `hulls.brigantine.price`, `hulls.frigate.price` | 0, 150, 350 | `web/data/hulls.js` |
| `hulls.sloop.hull`, `hulls.brigantine.hull`, `hulls.frigate.hull` | 100, 150, 150 (balance pass 3, 2026-12-23; the Frigate was 175) | `web/data/hulls.js` |
| `hulls.sloop.speedPxPerSec`, `hulls.brigantine.speedPxPerSec`, `hulls.frigate.speedPxPerSec` | 80, 76, 70 | `web/data/hulls.js` |
| `hulls.sloop.turnDegPerSec`, `hulls.brigantine.turnDegPerSec`, `hulls.frigate.turnDegPerSec` | 360, 360, 240 | `web/data/hulls.js` |
| `hulls.sloop.radiusPx`, `hulls.brigantine.radiusPx`, `hulls.frigate.radiusPx` | 8, 9, 9 (balance pass 2, 2026-12-22; was 8, 9, 10) | `web/data/hulls.js` |
| `hulls.*.startWeapons` | sloop: deckCannons 1; brigantine: deckCannons 1, swivelGun 1; frigate: deckCannons 2; schooner: harpoonLine 3; bombKetch: mortar 1, powderKegs 1; junkyardRaft: none; turtleShip: deckCannons 1; galleon: deckCannons 1; flyingDutchman: deckCannons 1, boardingCrew 1 | `web/data/hulls.js` |
| `hulls.schooner.price`, `hulls.bombKetch.price` | 250, 400 | `web/data/hulls.js` |
| `hulls.schooner.hull`, `hulls.bombKetch.hull` | 80, 160 | `web/data/hulls.js` |
| `hulls.schooner.speedPxPerSec`, `hulls.bombKetch.speedPxPerSec` | 90, 72 | `web/data/hulls.js` |
| `hulls.schooner.turnDegPerSec`, `hulls.bombKetch.turnDegPerSec` | 360, 300 | `web/data/hulls.js` |
| `hulls.schooner.radiusPx`, `hulls.bombKetch.radiusPx` | 8, 9 | `web/data/hulls.js` |
| `hulls.schooner.special.pickupPct`, `hulls.bombKetch.special.blastPct` | 30, 25 | `web/data/hulls.js` |
| `hulls.sloop.top.rerolls`, `hulls.schooner.top.pickupPct`, `hulls.bombKetch.top.blastPct` | 1, 20, 15 | `web/data/hulls.js` |
| `hulls.junkyardRaft.price`, `hulls.turtleShip.price` | 0, 600 | `web/data/hulls.js` |
| `hulls.junkyardRaft.hull`, `hulls.turtleShip.hull` | 70, 170 | `web/data/hulls.js` |
| `hulls.junkyardRaft.speedPxPerSec`, `hulls.turtleShip.speedPxPerSec` | 78, 70 | `web/data/hulls.js` |
| `hulls.junkyardRaft.turnDegPerSec`, `hulls.turtleShip.turnDegPerSec` | 360, 200 | `web/data/hulls.js` |
| `hulls.junkyardRaft.radiusPx`, `hulls.turtleShip.radiusPx` | 8, 9 | `web/data/hulls.js` |
| `hulls.junkyardRaft.randomWeapon` | 3 (HULL-9: its level) | `web/data/hulls.js` |
| `hulls.junkyardRaft.special.goldPct`, `hulls.turtleShip.special.spikeDamage` | 30, 60 | `web/data/hulls.js` |
| `hulls.junkyardRaft.top.goldPct`, `hulls.turtleShip.top.spikeDamage` | 20, 30 | `web/data/hulls.js` |
| `hulls.galleon.price`, `hulls.flyingDutchman.price`, `hulls.flyingDutchman.needsWins` | 1000, 1200, 1 | `web/data/hulls.js` |
| `hulls.galleon.hull`, `hulls.flyingDutchman.hull` | 225, 80 | `web/data/hulls.js` |
| `hulls.galleon.speedPxPerSec`, `hulls.flyingDutchman.speedPxPerSec` | 70, 84 | `web/data/hulls.js` |
| `hulls.galleon.turnDegPerSec`, `hulls.flyingDutchman.turnDegPerSec` | 150, 360 | `web/data/hulls.js` |
| `hulls.galleon.radiusPx`, `hulls.flyingDutchman.radiusPx` | 9, 8 | `web/data/hulls.js` |
| `hulls.galleon.special.weaponSlots`, `hulls.flyingDutchman.special.ghostHull`, `hulls.flyingDutchman.top.hullPerSink` | 1, 1, 0.1 | `web/data/hulls.js` |
| `hulls.bombKetch.pushCutPct`, `hulls.frigate.pushCutPct`, `hulls.turtleShip.pushCutPct`, `hulls.galleon.pushCutPct` | 30, 30, 60, 75 (balance pass 3, 2026-12-23; the Frigate was 50) | `web/data/hulls.js` |
| `hulls.*.top.weapon` | brigantine: swivelGun; frigate: deckCannons; galleon: deckCannons | `web/data/hulls.js` |
| `hullLevels.costs` | [60, 120, 180, 240, 300] | `web/data/hulls.js` |
| `hullLevels.gives` | maxHull 10; speedPct 3; damagePct 5; maxHull 10 | `web/data/hulls.js` |
| `badges.haulCost` | 60 | `web/data/badges.js` |
| `badges.haulPick` | 120 | `web/data/badges.js` |
| `badges.flagMinutes` | 10, 20, 30, 40, 50, 60, 70, 85, 100, in the order the ships open (the owner, 2026-12-25; it was 100 for all) | `web/data/badges.js` |
| `badges.sailMinutes` | 20, 30, 40, 50, 60, 70, 80, 95, 100, in the same order (the owner, 2026-12-25; it was 240 for all) | `web/data/badges.js` |
| `captain.xpPerMinute` | 10 | `web/data/captain.js` |
| `captain.xpPerLeg` | 50 | `web/data/captain.js` |
| `captain.xpPerWhirl` | 50 | `web/data/captain.js` |
| `captain.xpForWin` | 200 | `web/data/captain.js` |
| `captain.cavesCardBelow` | 5 | `web/data/captain.js` |
| `captain.firstCost` | 100 | `web/data/captain.js` |
| `captain.costBase` | 230 | `web/data/captain.js` |
| `captain.costStep` | 30 | `web/data/captain.js` |
| `foot.viewWPx`, `foot.viewHPx`, `foot.tilePx` | 300, 138, 16 | `web/data/cave.js` |
| `foot.speedPxPerSec`, `foot.radiusPx`, `foot.reachPx` | 72, 5, 15 | `web/data/cave.js` |
| `foot.signNearPx` | 8 | `web/data/cave.js` |
| `island.doorSec` | 0.25 | `web/data/island.js` |
| `island.enterSec` | 0.45 | `web/data/island.js` |
| `island.retrySec`, `island.retryMostSec` | 2, 60 | `web/data/island.js` |
| `island.start`, `island.ship` | in tiles: as in the file | `web/data/island.js` |
| `island.map`, `island.places` | as in the file | `web/data/island.js` |
| `cat.gapPx`, `cat.startPx` | 20, 30 | `web/data/cat.js` |
| `cat.speedTimes` | 1.3 | `web/data/cat.js` |
| `cat.sitSec` | 1.2 | `web/data/cat.js` |
| `cat.things` | doubloons: Wool cap 40, Straw hat 40, Pirate hat 80, Crown 200; Red bow 20, Blue bow 20, Violet bow 30, Gold bow 60 | `web/data/cat.js` |
| `cave.levels`, `cave.bandLevels`, `cave.foeGapTiles`, `cave.wakeTiles` | 25, 5, 7, 8 | `web/data/cave.js` |
| `cave.size.w`, `cave.size.h`, `cave.size.each` | [28, 34], [18, 22], 0.3 | `web/data/cave.js` |
| `cave.smash.first`, `cave.smash.each` | 20, 0.3 | `web/data/cave.js` |
| `cave.foeCount.first`, `cave.foeCount.each` | 7, 0.55 | `web/data/cave.js` |
| `cave.layouts` | ["cavern", "rooms", "tunnels", "pillars", "ring", "cells", "river", "cross"] | `web/data/cave.js` |
| `cave.bands` | names, looks and foes in percent: as in the file | `web/data/cave.js` |
| `cave.foeHp.first`, `cave.foeHp.each`, `cave.foeHurt.first`, `cave.foeHurt.each` | 1, 0.12, 1, 0.13 | `web/data/cave.js` |
| `cave.wallPct`, `cave.smoothTimes`, `cave.minFloorPct` | 43, 4, 32 (how the rooms are dug) | `web/data/cave.js` |
| `cave.way.least`, `cave.way.pct`, `cave.way.pctEach`, `cave.way.holePct`, `cave.way.fallDamage` | 5, 5, 4, 20, 5 | `web/data/cave.js` |
| `cave.way.holeFalls` | [2, 3] | `web/data/cave.js` |
| `cave.health`, `cave.safeSec` | 60, 0.8 | `web/data/cave.js` |
| `cave.swords.0.level`, `cave.swords.0.damage`, `cave.swords.0.reachPx`, `cave.swords.0.arcDeg`, `cave.swords.0.everySec`, `cave.swords.0.pushPx` | 1, 10, 21, 150, 0.42, 9 | `web/data/cave.js` |
| `cave.swords.1.level`, `cave.swords.1.damage`, `cave.swords.1.reachPx`, `cave.swords.1.arcDeg`, `cave.swords.1.everySec`, `cave.swords.1.pushPx` | 10, 24, 23, 150, 0.36, 9 | `web/data/cave.js` |
| `cave.swords.2.level`, `cave.swords.2.damage`, `cave.swords.2.reachPx`, `cave.swords.2.arcDeg`, `cave.swords.2.everySec`, `cave.swords.2.pushPx` | 20, 42, 26, 190, 0.42, 14 | `web/data/cave.js` |
| `cave.gear.boots.pct`, `cave.gear.boots.most` | 8, 3 | `web/data/cave.js` |
| `cave.gear.coat.pct`, `cave.gear.coat.most` | 12, 3 | `web/data/cave.js` |
| `cave.gear.pouch.shots`, `cave.gear.pouch.most` | 4, 3 | `web/data/cave.js` |
| `cave.gear.charm.pct`, `cave.gear.charm.most` | 15, 3 | `web/data/cave.js` |
| `cave.smashHp.rock`, `cave.smashHp.crate`, `cave.smashHp.pot`, `cave.smashHp.ore`, `cave.smashHp.gem` | 18, 9, 1, 40, 40 | `web/data/cave.js` |
| `cave.smashMix.rock`, `cave.smashMix.crate`, `cave.smashMix.pot` | 45, 30, 25 | `web/data/cave.js` |
| `cave.shotsStart`, `cave.shotsMax`, `cave.fireGapSec` | 6, 10, 0.45 | `web/data/cave.js` |
| `cave.guns.swivel.damage`, `cave.guns.swivel.rangePx`, `cave.guns.swivel.pierce` | 26, 150, 1 | `web/data/cave.js` |
| `cave.guns.grape.damage`, `cave.guns.grape.count`, `cave.guns.grape.spreadDeg`, `cave.guns.grape.rangePx` | 9, 6, 55, 75 | `web/data/cave.js` |
| `cave.guns.keg.damage`, `cave.guns.keg.rangePx`, `cave.guns.keg.blastPx` | 24, 70, 32 | `web/data/cave.js` |
| `cave.foes.caveCrab.hp`, `cave.foes.caveCrab.touch`, `cave.foes.caveCrab.speedPxPerSec` | 16, 7, 52 | `web/data/cave.js` |
| `cave.foes.slime.hp`, `cave.foes.slime.touch`, `cave.foes.slime.speedPxPerSec`, `cave.foes.slime.splits` | 22, 8, 78, 2 | `web/data/cave.js` |
| `cave.foes.slimelet.hp`, `cave.foes.slimelet.touch`, `cave.foes.slimelet.speedPxPerSec` | 8, 4, 84 | `web/data/cave.js` |
| `cave.foes.snake.hp`, `cave.foes.snake.touch`, `cave.foes.snake.speedPxPerSec` | 18, 9, 30 | `web/data/cave.js` |
| `cave.foes.snake.strike.warnSec`, `cave.foes.snake.strike.speedPxPerSec`, `cave.foes.snake.strike.sec` | 0.55, 170, 0.38 | `web/data/cave.js` |
| `cave.foes.skeleton.hp`, `cave.foes.skeleton.touch`, `cave.foes.skeleton.speedPxPerSec` | 30, 8, 26 | `web/data/cave.js` |
| `cave.foes.skeleton.throws.warnSec`, `cave.foes.skeleton.throws.speedPxPerSec`, `cave.foes.skeleton.throws.damage` | 0.6, 85, 9 | `web/data/cave.js` |
| `cave.foes.bat.hp`, `cave.foes.bat.touch`, `cave.foes.bat.speedPxPerSec` | 10, 5, 74 | `web/data/cave.js` |
| `cave.foes.puffcap.hp`, `cave.foes.puffcap.touch`, `cave.foes.puffcap.speedPxPerSec` | 24, 4, 0 | `web/data/cave.js` |
| `cave.foes.puffcap.burst.warnSec`, `cave.foes.puffcap.burst.radiusPx`, `cave.foes.puffcap.burst.damage`, `cave.foes.puffcap.burst.everySec` | 0.75, 38, 10, 2.4 | `web/data/cave.js` |
| `cave.foes.ghost.hp`, `cave.foes.ghost.touch`, `cave.foes.ghost.speedPxPerSec` | 20, 8, 34 | `web/data/cave.js` |
| `cave.foes.golem.hp`, `cave.foes.golem.touch`, `cave.foes.golem.speedPxPerSec` | 52, 9, 22 | `web/data/cave.js` |
| `cave.foes.golem.burst.warnSec`, `cave.foes.golem.burst.radiusPx`, `cave.foes.golem.burst.damage`, `cave.foes.golem.burst.everySec` | 0.85, 42, 13, 2.8 | `web/data/cave.js` |
| `cave.lair.smash`, `cave.lair.foeCount` | 24, 5 | `web/data/cave.js` |
| `cave.foes.cinderbones.hp`, `cave.foes.cinderbones.touch`, `cave.foes.cinderbones.speedPxPerSec`, `cave.foes.cinderbones.goSec`, `cave.foes.cinderbones.angryPct`, `cave.foes.cinderbones.angryGoSec`, `cave.foes.cinderbones.gunPct`, `cave.foes.cinderbones.goldDrops` | 420, 6, 34, 1.1, 45, 0.6, 50, 8 | `web/data/cave.js` |
| `cave.foes.cinderbones.charge.warnSec`, `cave.foes.cinderbones.charge.speedPxPerSec`, `cave.foes.cinderbones.charge.sec`, `cave.foes.cinderbones.charge.dazedSec`, `cave.foes.cinderbones.charge.damage` | 0.8, 200, 0.7, 1.4, 9 | `web/data/cave.js` |
| `cave.foes.cinderbones.slam.warnSec`, `cave.foes.cinderbones.slam.radiusPx`, `cave.foes.cinderbones.slam.shutPx`, `cave.foes.cinderbones.slam.wallPx`, `cave.foes.cinderbones.slam.damage`, `cave.foes.cinderbones.slam.flames`, `cave.foes.cinderbones.slam.flameSec`, `cave.foes.cinderbones.slam.flameDamage` | 1.3, 50, 28, 14, 8, 8, 2.2, 4 | `web/data/cave.js` |
| `cave.foes.cinderbones.throws.warnSec`, `cave.foes.cinderbones.throws.count`, `cave.foes.cinderbones.throws.angryCount`, `cave.foes.cinderbones.throws.spreadDeg`, `cave.foes.cinderbones.throws.speedPxPerSec`, `cave.foes.cinderbones.throws.damage` | 0.7, 5, 8, 90, 90, 5 | `web/data/cave.js` |
| `cave.foes.cinderbones.calls.at`, `cave.foes.cinderbones.calls.count` | [66, 33], 3 | `web/data/cave.js` |
| `cave.den.smash`, `cave.den.foeCount`, `cave.den.w`, `cave.den.h` | 12, 2, [24, 27], [17, 19] | `web/data/cave.js` |
| `cave.spots.trader.from`, `cave.spots.trader.pct`, `cave.spots.trader.wares`, `cave.spots.shrine.pct` | 2, 65, 3, 60 | `web/data/cave.js` |
| `cave.wares.bomb.price`, `cave.wares.food.price`, `cave.wares.powder.price`, `cave.wares.whetstone.price`, `cave.wares.gear.price` | 8, 8, 9, 24, 36 | `web/data/cave.js` |
| `cave.wares.bomb.weight`, `cave.wares.food.weight`, `cave.wares.powder.weight`, `cave.wares.whetstone.weight`, `cave.wares.gear.weight` | 20, 25, 15, 20, 20 | `web/data/cave.js` |
| `cave.deals.greed.goldTimes`, `cave.deals.greed.hurtTimes`, `cave.deals.fury.bladeTimes`, `cave.deals.path.costPct` | 2, 1.5, 1.5, 25 | `web/data/cave.js` |
| `cave.mimic.from`, `cave.mimic.pct`, `cave.mimic.wakePx` | 3, 20, 17 | `web/data/cave.js` |
| `cave.thief.from`, `cave.thief.pct`, `cave.thief.takesPct`, `cave.thief.most`, `cave.thief.runSec`, `cave.thief.runPxPerSec`, `cave.thief.backTimes`, `cave.thief.coins` | 2, 22, 25, 15, 11, 63, 2, 4 | `web/data/cave.js` |
| `cave.foes.monkey.hp`, `cave.foes.monkey.touch`, `cave.foes.monkey.speedPxPerSec`, `cave.foes.monkey.goSec`, `cave.foes.monkey.restSec` | 26, 0, 108, 1, 0 | `web/data/cave.js` |
| `cave.parrot.rangePx`, `cave.parrot.speedPxPerSec`, `cave.parrot.waitSec`, `cave.parrot.restSec`, `cave.parrot.seeMorePx` | 120, 135, 0.7, 0.9, 20 | `web/data/cave.js` |
| `cave.relic.pct`, `cave.deep.growsTo`, `cave.deep.harderPct`, `cave.deep.most` | 45, 35, 10, 999 | `web/data/cave.js` |
| `cave.relics`, `cave.deep.foeMix` | as in the file | `web/data/cave.js` |
| `cave.puzzle.from`, `cave.puzzle.pct`, `cave.puzzle.stones`, `cave.puzzle.pushSec`, `cave.puzzle.backSec`, `cave.puzzle.gems`, `cave.puzzle.coins` | 2, 75, 2, 0.3, 6, 1, 3 | `web/data/cave.js` |
| `cave.puzzle.rooms`, `cave.puzzle.slide`, `cave.puzzle.kinds`, `cave.puzzle.signs` | as in the file | `web/data/cave.js` |
| `cave.sites.pct`, `cave.sites.reachPx`, `cave.sites.isleGems` | 65, 21, 2 | `web/data/cave.js` |
| `cave.sites.kinds.wreck.from`, `cave.sites.kinds.lake.from`, `cave.sites.kinds.mine.from`, `cave.sites.kinds.wreck.goldTimes` | 6, 2, 2, 1.5 | `web/data/cave.js` |
| `cave.sites.cart.speedPxPerSec`, `cave.sites.cart.widePx`, `cave.sites.cart.damage`, `cave.sites.cart.coins` | 190, 12, 40, 6 | `web/data/cave.js` |
| `cave.sites.kinds.wreck.foeMix`, `cave.sites.kinds.wreck.smashMix` | as in the file | `web/data/cave.js` |
| `cave.foes.mimic.hp`, `cave.foes.mimic.touch`, `cave.foes.mimic.speedPxPerSec`, `cave.foes.mimic.goSec`, `cave.foes.mimic.restSec`, `cave.foes.mimic.strike.rangePx`, `cave.foes.mimic.strike.warnSec`, `cave.foes.mimic.strike.speedPxPerSec`, `cave.foes.mimic.strike.sec`, `cave.foes.mimic.strike.everySec` | 40, 9, 46, 0.5, 0.6, 50, 0.5, 165, 0.32, 1.9 | `web/data/cave.js` |
| `cave.foes.pincers.hp`, `cave.foes.pincers.touch`, `cave.foes.pincers.speedPxPerSec`, `cave.foes.pincers.goSec`, `cave.foes.pincers.angryPct`, `cave.foes.pincers.angryGoSec`, `cave.foes.pincers.gunPct`, `cave.foes.pincers.feeds`, `cave.foes.pincers.goldTimes`, `cave.foes.pincers.goldDrops` | 140, 4, 36, 1.2, 40, 0.8, 60, 2, 2, 6 | `web/data/cave.js` |
| `cave.foes.pincers.charge.warnSec`, `cave.foes.pincers.charge.speedPxPerSec`, `cave.foes.pincers.charge.sec`, `cave.foes.pincers.charge.dazedSec`, `cave.foes.pincers.charge.damage` | 0.85, 170, 0.7, 1.6, 6 | `web/data/cave.js` |
| `cave.foes.pincers.slam.warnSec`, `cave.foes.pincers.slam.radiusPx`, `cave.foes.pincers.slam.shutPx`, `cave.foes.pincers.slam.wallPx`, `cave.foes.pincers.slam.damage`, `cave.foes.pincers.slam.flames` | 1.2, 42, 28, 14, 6, 0 | `web/data/cave.js` |
| `cave.foes.pincers.calls.at`, `cave.foes.pincers.calls.count` | [50], 2 | `web/data/cave.js` |
| `cave.foes.puffKing.hp`, `cave.foes.puffKing.touch`, `cave.foes.puffKing.speedPxPerSec`, `cave.foes.puffKing.goSec`, `cave.foes.puffKing.angryPct`, `cave.foes.puffKing.angryGoSec`, `cave.foes.puffKing.gunPct`, `cave.foes.puffKing.feeds`, `cave.foes.puffKing.goldTimes`, `cave.foes.puffKing.goldDrops` | 115, 3, 16, 1.2, 40, 0.8, 60, 2, 2, 6 | `web/data/cave.js` |
| `cave.foes.puffKing.slam.warnSec`, `cave.foes.puffKing.slam.radiusPx`, `cave.foes.puffKing.slam.shutPx`, `cave.foes.puffKing.slam.wallPx`, `cave.foes.puffKing.slam.damage`, `cave.foes.puffKing.slam.flames`, `cave.foes.puffKing.slam.flameSec`, `cave.foes.puffKing.slam.flameRadiusPx`, `cave.foes.puffKing.slam.flameDamage` | 1.3, 46, 28, 14, 6, 8, 2.4, 6, 2 | `web/data/cave.js` |
| `cave.foes.puffKing.throws.warnSec`, `cave.foes.puffKing.throws.count`, `cave.foes.puffKing.throws.angryCount`, `cave.foes.puffKing.throws.spreadDeg`, `cave.foes.puffKing.throws.speedPxPerSec`, `cave.foes.puffKing.throws.rangePx`, `cave.foes.puffKing.throws.damage`, `cave.foes.puffKing.throws.radiusPx` | 0.8, 7, 9, 360, 65, 110, 3, 3 | `web/data/cave.js` |
| `cave.foes.puffKing.calls.at`, `cave.foes.puffKing.calls.count` | [60, 30], 1 | `web/data/cave.js` |
| `cave.foes.boneBosun.hp`, `cave.foes.boneBosun.touch`, `cave.foes.boneBosun.speedPxPerSec`, `cave.foes.boneBosun.goSec`, `cave.foes.boneBosun.angryPct`, `cave.foes.boneBosun.angryGoSec`, `cave.foes.boneBosun.gunPct`, `cave.foes.boneBosun.feeds`, `cave.foes.boneBosun.goldTimes`, `cave.foes.boneBosun.goldDrops` | 250, 4, 32, 1.1, 40, 0.7, 60, 2, 2, 7 | `web/data/cave.js` |
| `cave.foes.boneBosun.charge.warnSec`, `cave.foes.boneBosun.charge.speedPxPerSec`, `cave.foes.boneBosun.charge.sec`, `cave.foes.boneBosun.charge.dazedSec`, `cave.foes.boneBosun.charge.damage` | 0.8, 185, 0.6, 1.5, 6 | `web/data/cave.js` |
| `cave.foes.boneBosun.throws.warnSec`, `cave.foes.boneBosun.throws.count`, `cave.foes.boneBosun.throws.angryCount`, `cave.foes.boneBosun.throws.spreadDeg`, `cave.foes.boneBosun.throws.speedPxPerSec`, `cave.foes.boneBosun.throws.rangePx`, `cave.foes.boneBosun.throws.damage`, `cave.foes.boneBosun.throws.radiusPx` | 0.7, 4, 6, 75, 90, 130, 3, 3 | `web/data/cave.js` |
| `cave.foes.boneBosun.calls.at`, `cave.foes.boneBosun.calls.count` | [60, 30], 1 | `web/data/cave.js` |
| `cave.foes.shatterhorn.hp`, `cave.foes.shatterhorn.touch`, `cave.foes.shatterhorn.speedPxPerSec`, `cave.foes.shatterhorn.goSec`, `cave.foes.shatterhorn.angryPct`, `cave.foes.shatterhorn.angryGoSec`, `cave.foes.shatterhorn.gunPct`, `cave.foes.shatterhorn.feeds`, `cave.foes.shatterhorn.goldTimes`, `cave.foes.shatterhorn.goldDrops` | 290, 4, 24, 1.2, 40, 0.8, 60, 2, 2, 8 | `web/data/cave.js` |
| `cave.foes.shatterhorn.charge.warnSec`, `cave.foes.shatterhorn.charge.speedPxPerSec`, `cave.foes.shatterhorn.charge.sec`, `cave.foes.shatterhorn.charge.dazedSec`, `cave.foes.shatterhorn.charge.damage` | 0.9, 180, 0.7, 1.6, 7 | `web/data/cave.js` |
| `cave.foes.shatterhorn.slam.warnSec`, `cave.foes.shatterhorn.slam.radiusPx`, `cave.foes.shatterhorn.slam.shutPx`, `cave.foes.shatterhorn.slam.wallPx`, `cave.foes.shatterhorn.slam.damage`, `cave.foes.shatterhorn.slam.flames` | 1.35, 52, 30, 14, 7, 0 | `web/data/cave.js` |
| `cave.foes.shatterhorn.throws.warnSec`, `cave.foes.shatterhorn.throws.count`, `cave.foes.shatterhorn.throws.angryCount`, `cave.foes.shatterhorn.throws.spreadDeg`, `cave.foes.shatterhorn.throws.speedPxPerSec`, `cave.foes.shatterhorn.throws.rangePx`, `cave.foes.shatterhorn.throws.damage`, `cave.foes.shatterhorn.throws.radiusPx` | 0.8, 9, 13, 360, 75, 120, 3, 3 | `web/data/cave.js` |
| `cave.foes.fireSlime.hp`, `cave.foes.fireSlime.touch`, `cave.foes.fireSlime.speedPxPerSec` | 22, 8, 76 | `web/data/cave.js` |
| `cave.foes.fireSlime.flame.sec`, `cave.foes.fireSlime.flame.radiusPx`, `cave.foes.fireSlime.flame.damage` | 1.8, 6, 6 | `web/data/cave.js` |
| `cave.special.infested.pct`, `cave.special.infested.foeTimes`, `cave.special.infested.smashTimes`, `cave.special.infested.goldTimes` | 100, 1.5, 1, 1 | `web/data/cave.js` |
| `cave.special.dark.pct`, `cave.special.dark.foeTimes`, `cave.special.dark.smashTimes`, `cave.special.dark.goldTimes` | 100, 1, 1, 2 | `web/data/cave.js` |
| `cave.special.treasure.pct`, `cave.special.treasure.foeTimes`, `cave.special.treasure.smashTimes`, `cave.special.treasure.goldTimes` | 35, 0, 1.4, 2 | `web/data/cave.js` |
| `cave.drops.treasure.gold`, `cave.drops.treasure.pack`, `cave.drops.treasure.powder`, `cave.mostDropPct` | 70, 8, 12, 90 | `web/data/cave.js` |
| `cave.drops.smash.gold`, `cave.drops.smash.pack`, `cave.drops.smash.powder`, `cave.drops.smash.bread`, `cave.drops.smash.bomb` | 25, 5, 9, 3, 4 | `web/data/cave.js` |
| `cave.drops.foe.gold`, `cave.drops.foe.pack`, `cave.drops.foe.powder`, `cave.drops.foe.bomb` | 44, 14, 18, 4 | `web/data/cave.js` |
| `cave.drops.snake.meat`, `cave.drops.snake.gold`, `cave.drops.snake.powder` | 35, 35, 15 | `web/data/cave.js` |
| `cave.goldEach.first`, `cave.goldEach.each` | 2, 0.3 | `web/data/cave.js` |
| `cave.keepPct`, `cave.startPrizes`, `cave.tripVersion` | 50, 2, 4 | `web/data/cave.js` |
| `cave.heals.pack`, `cave.heals.meat`, `cave.heals.bread`, `cave.powderShots`, `cave.pickupPx`, `cave.treasureGold` | 20, 12, 12, 2, 24, 500 | `web/data/cave.js` |
| `cave.arms.axe.damageTimes`, `cave.arms.axe.everyTimes`, `cave.arms.axe.pushTimes`, `cave.arms.axe.reachMorePx`, `cave.arms.axe.arcDeg` | 1.8, 1.75, 1.8, 1, 230 | `web/data/cave.js` |
| `cave.arms.pike.damageTimes`, `cave.arms.pike.everyTimes`, `cave.arms.pike.pushTimes`, `cave.arms.pike.reachMorePx`, `cave.arms.pike.arcDeg` | 1.05, 1, 1.3, 13, 50 | `web/data/cave.js` |
| `cave.traps.from`, `cave.traps.first`, `cave.traps.each`, `cave.traps.most`, `cave.traps.downSec`, `cave.traps.warnSec`, `cave.traps.upSec`, `cave.traps.damage`, `cave.traps.foeDamage` | 3, 1, 0.16, 4, 1.7, 0.6, 0.7, 7, 14 | `web/data/cave.js` |
| `cave.secret.pct`, `cave.secret.hp`, `cave.secret.gems`, `cave.secret.coins` | 50 (where a wall has room for it), 30, 1, 3 | `web/data/cave.js` |
| `cave.veins.ore.first`, `cave.veins.ore.each`, `cave.veins.gem.first`, `cave.veins.gem.each`, `cave.gemGold` | 1, 0.09, 0.4, 0.06, 4 | `web/data/cave.js` |
| `cave.sharpen.ore`, `cave.sharpen.pct`, `cave.sharpen.most` | 5, 6, 5 | `web/data/cave.js` |
| `cave.bombs.start`, `cave.bombs.most`, `cave.bombs.fuseSec`, `cave.bombs.blastPx`, `cave.bombs.damage`, `cave.bombs.gapSec` | 2, 5, 1.1, 42, 30, 0.4 | `web/data/cave.js` |
| `cave.food.most` | 3 | `web/data/cave.js` |
| `cave.chest.mix.health`, `cave.chest.mix.boots`, `cave.chest.mix.coat`, `cave.chest.mix.pouch`, `cave.chest.mix.charm`, `cave.chest.maxHealth` | 32, 14, 22, 18, 14, 15 | `web/data/cave.js` |
| `playtest.doubloons`, `playtest.gold` | 99999, 9999 | `web/data/meta.js` |
| `save.version`, `save.freshFrom` | 3, 3 (CPT-8; the version was 2) | `web/data/meta.js` |
| `look.gunsAtWeaponLevels`, `look.armourAtCrewLevels` | 10, 3 | `web/data/looks.js` |
| `look.stripesAtSailmaker`, `look.emblemAtSailmaker`, `look.fullSailsAtSailmaker` | 1, 3, 4 | `web/data/looks.js` |
| `look.waters` | swell, chop, clear, alive: the owner's four, one a run (2026-12-25) | `web/data/looks.js` |
| `look.paint` | sail "canvas", trim "blue" (the defaults) | `web/data/looks.js` |
| `sound.fxVol` | 0.5 | `web/data/sound.js` |
| `sound.musicVol` | 0.3 | `web/data/sound.js` |
| `sound.quietTimes` | 0.4 | `web/data/sound.js` |
| `sound.fadeSec` | 0.6 | `web/data/sound.js` |
| `sound.caveTuneLevels` | 5 | `web/data/sound.js` |
| `sound.seaTuneSec` | 300 | `web/data/sound.js` |
| `sound.keepTunes` | 4 | `web/data/sound.js` |
| `sound.mostAtOnce` | 14 | `web/data/sound.js` |
| `sound.sliceMs` | 3 | `web/data/sound.js` |
| `sound.nearPx` | 90 | `web/data/sound.js` |
| `sound.farPx` | 230 | `web/data/sound.js` |
