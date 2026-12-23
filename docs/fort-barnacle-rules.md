# Fort Barnacle's new fight (rules draft, not built yet)

Skua and Corvin, 2026-12-22, from the owner's playtest of 0.3.3. When it is built, these rules move into `docs/RULES.md` with one test per ID.

**In one line:** at the end of leg 3 you are swept into a round arena, alone with Fort Barnacle, and every attack lights up on the water before it lands.

**What the owner said:** you get teleported to another room and fight the boss there; it has different attack types: it lights up on the ground and charges forward, it shoots out circles as it does now, and other patterns. The owner also settled that the storm ring only stops ships, and that the stages replace the angry timer (2026-12-22). Everything else, and every number, is our starting choice.

**Needs first:** the whirlpool (0.4.2: the WHIRL rules, `arena` in `web/data/whirl.js` and `web/engine/attacks.js`). This fight uses its arena and its warn-then-land attacks, not copies of them.

## Into the arena

- **BOSS-8** (replaces the spawn in BOSS-1) When leg 3's timer reaches `leg.durationSec`, in this order:
  1. Foes still afloat are gone, with no drops.
  2. Every gem, coin, pack, crate and chest left on the sea comes to the ship, with any level-up cards and chests, so nothing is lost.
  3. The ship and the boss are put in the arena, the boss in the middle and the ship `arena.startPx` (95) to its left. The boss's name shows for `boss.introSec` (2); nobody moves.
- **BOSS-9** The arena is the whirlpool's: `arena.radiusPx` (130), no rocks, islands or seaweed. The storm ring stops the ship and the boss and never hurts (the owner). Shots end at the ring.
- **BOSS-10** No waves, no escorts, no tuna, gulls, Crab Nests or new flotsam crates (exceptions to HEAL-2, FOE-15, FOE-19 and FOE-24). `boss.escortRatePerSec` goes away. The only other foes are the crabs of BOSS-16. Repairs from crew and level-ups work as usual, unlike in a whirlpool (WHIRL-13).
- **BOSS-11** There is no time limit, unlike the whirlpool. Winning wins the run (RUN-5) and sinking ends it (RUN-6), as now.

## Attacks

- **BOSS-12** One attack at a time: a **warning** on the water in the exact shape that will be hit, then it **lands**, then a **rest**. The boss holds still from the start of the warning until the attack is over; in the rest it drifts toward the ship at `boss.speedPxPerSec` (20). A warning never moves once it shows. The rest starts only when the attack's last shot has hit or reached the ring, so a new warning never shows while old shots are in the air.
- **BOSS-13** **The damage limit.** From the start of one warning to the start of the next, the attack and the boss's own touch together take at most `boss.attackMaxDamage` (30) hull, after CREW-7. Crabs are not counted.

| ID | Attack | Warning | What lands |
|---|---|---|---|
| **BOSS-14** | **Charge** | 1.2 s: a red lane as wide as the boss, from the boss through where the ship is, to the ring | It rushes down the lane at 240 px a second until it meets the ring. A touch does 25, once. Then it is dazed for 1.5 s: it doesn't move, and touching it does no harm. |
| **BOSS-15** | **Claw slams** | 1.2 s: red circles, radius 26 | 18 damage. The first circle is on the ship. The others are drawn from the six places evenly round it, `boss.slamGapPx` (78) away, whose middle lies inside the arena; if fewer fit, fewer come. |
| **BOSS-16** | **Call the crabs** | 1 s: bubbles at 4 places evenly round the ring | A Crab at each, but never more than 8 alive. They drop gems as usual. |
| **BOSS-17** | **Ring of shots** | 1 s: the boss glows and the gap is marked | 12 evenly spaced shots less one, so the gap is 60 degrees. The gap's middle is 60 degrees to one side of the ship, left or right drawn, so one shot comes straight at a ship that stays still. Speed 90, damage 12 a shot (BOSS-3's numbers). |
| **BOSS-18** | **Spiral** | 1 s: the boss glows and turns | For 4 s, two opposite arms, a shot from each every 0.15 s. They start 90 degrees to each side of the ship and turn at 40 degrees a second, in a drawn direction. Speed 90, damage 8 a shot. You sail round with them, close in. |

## Three stages

- **BOSS-19** The stage goes by the boss's health and never goes back. An attack under way finishes first.

| Stage | Health | Attacks | Slam circles | Rest |
|---|---|---|---|---|
| 1 | above two thirds | Charge, slams, ring | 1 | 2.5 s |
| 2 | above one third | and the crabs | 3 | 2.0 s |
| 3 | the rest | and the spiral | 5 | 1.5 s |

- **BOSS-20** The next attack is drawn from the stage's list, never the same one twice running. That draw, and the slam places, the gap's side and the spiral's direction, come from a new random stream, **boss** (DET-3 lists it), so nothing else in a run changes.
- **BOSS-21** At each new stage a message says so ("Fort Barnacle is cracking!") and the rest before the next attack is at least 2 s.

## What happens to today's rules

- **BOSS-4 (angry after 2 and a half minutes) goes away**, with BOSS-7's angry warnings. (The owner agreed.)
- **BOSS-6 (the squall) stays**, with its warnings, as the thing that ends a fight that goes nowhere.
- BOSS-1 keeps only its timing. BOSS-3's volley becomes BOSS-17. BOSS-2 and BOSS-5 stay.

## Fair play (data checks, each a test)

- **BOSS-22** From a standstill, the slowest hull can leave the middle of a charge lane, or every circle of a slam set, before it lands, with 0.2 s to spare.
  - Lane: the Frigate needs 0.64 s of 1.2.
  - Slams: `boss.slamGapPx` is at least two circles and two hulls wide (2 × 26 + 2 × 9 = 70), so circles never overlap, a ship fits between any two, and none can be hit by two.
- **BOSS-23** Three attacks in a row at the damage limit never sink a ship with full hull: 3 × 30 = 90, and the weakest hull has 100. (The owner asked for a limit on how hard the boss can hit, 0.3.1.)
- **BOSS-24** The slowest hull (70) can keep up with the spiral up to 100 px from the boss: 40 degrees a second there is 70 px a second.
- **BOSS-25** The ring of shots makes you move, and gives you time to: a ship that stays still is hit at any distance, and the slowest hull can reach the gap before the shots arrive.

## Building it

1. Tern: the way in, the attacks and the stages. The bot learns to leave lit water and to use the gap.
2. Heron: the glow, the daze, and three looks for the shell as it cracks.
3. Petrel: wins for each ship (targets: Sloop 35% to 55%, Brigantine 55% to 60%, Frigate 60% to 65%), a fight as long as today's target, no stuck runs. `boss.hp` is tuned here. The bot's won fights take 137 to 191 seconds on average today.
4. The balance pass the Brigantine is waiting for (47% in 0.4.1).
