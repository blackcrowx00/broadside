# Fort Barnacle's new fight (rules draft, not built yet)

Skua and Corvin, 2026-12-22, from the owner's playtest of 0.3.3. When it is built, these rules move into `docs/RULES.md` with one test per ID.

**In one line:** at the end of leg 3 you are swept into a round arena, alone with Fort Barnacle, and every attack lights up on the water before it lands.

**What the owner said:** you get teleported to another room and fight the boss there; it has different attack types: it lights up on the ground and charges forward, it shoots out circles as it does now, and other patterns. Everything else, and every number, is our starting choice. The ones most worth the owner's eye are marked (pick).

**Needs first:** the arena and the warn-then-land attacks from the whirlpool (`docs/whirlpool-rules.md`, being built on `agent/tern/whirlpool`). This fight uses those, not its own copies.

## Into the arena

- **BOSS-8** (replaces the spawn in BOSS-1) When leg 3's timer reaches `leg.durationSec`, play stops for `boss.introSec` (2) with the boss's name on screen. Then the ship and the boss are alone in the arena. Every gem, coin, pack, crate and chest left on the sea comes to the ship first, so nothing is lost. Foes still afloat are gone, with no drops.
- **BOSS-9** The arena has no rocks, islands or seaweed. Its storm ring stops the ship and the boss like a rock (TERR-4) and never hurts. (pick)
- **BOSS-10** No waves and no escorts. The only other foes are the crabs from BOSS-15, so `boss.escortRatePerSec` goes away.
- **BOSS-11** There is no time limit, unlike the whirlpool. Winning wins the run (RUN-5) and sinking ends it (RUN-6), as now.

## Attacks

One attack at a time. Each has a **warning** on the water in the exact shape that will be hit, then it **lands**, then a **rest** in which the boss only drifts toward the ship. A warning never moves once it shows. Every hit is a hit for CREW-7. The boss's attacks never hurt crabs.

| ID | Attack | Warning | What lands |
|---|---|---|---|
| **BOSS-12** | **Charge** | A red lane from the boss through where the ship is, as wide as the boss, 1.2 s | It rushes down the lane to its end, 25 damage on touch. Then it sits dazed for 1.5 s and can be hit freely. |
| **BOSS-13** | **Claw slams** | Red circles, radius 26, 1.2 s: one on the ship, the others beside it, always with a way out | 18 damage in each circle |
| **BOSS-14** | **Ring of shots** | The boss glows for 0.6 s, with the gap marked | Shots all round, as in BOSS-3, except for one gap at least 60 degrees wide. 12 damage a shot |
| **BOSS-16** | **Spiral** | The boss glows and turns for 0.8 s | Two arms of shots that turn slowly for 4 s; you sail round with them. 8 damage a shot |
| **BOSS-15** | **Call the crabs** | Bubbles at the edge, 1 s | 4 Crabs swim in from the edge. Never more than 8 at once. They drop gems as usual. |

## Three stages

- **BOSS-17** The stage goes by the boss's health and never goes back. A hit that crosses a line lets the attack under way finish first.

| Stage | Health | Attacks | Slams | Rest between attacks |
|---|---|---|---|---|
| 1 | 100% to 67% | Charge, slams, ring | 1 | 2.5 s |
| 2 | 66% to 34% | and the crabs | 3 | 2.0 s |
| 3 | 33% to 0 | and the spiral | 5 | 1.5 s |

- **BOSS-18** The next attack is drawn from the stage's list, never the same one twice running, from the boss's own random stream (as WHIRL-19), so nothing else in a run changes.
- **BOSS-19** At each new stage every shot in the air is cleared, a message says so ("Fort Barnacle is cracking!") and the boss can't attack for 2 s.

## What happens to today's rules

- **BOSS-4 (angry after 2 and a half minutes) goes away.** The stages do its job, and they go by how well you fight, not by the clock. (pick)
- **BOSS-6 (the squall) stays** as the thing that ends a fight that goes nowhere, since there is no time limit.
- BOSS-2, BOSS-3's shot numbers and BOSS-5 stay. BOSS-7's angry warnings are replaced by the stage messages; the squall's stay.

## Fair play (data checks, each a test)

- **BOSS-20** From a standstill, the slowest hull can leave the middle of a charge lane or a slam circle before it lands, with 0.2 s to spare. If a number breaks this, the number is wrong.
- **BOSS-21** A ship with full hull survives any three attacks in a row, on every hull. (The owner asked for no more one or two hit sinkings, 0.3.1.)
- **BOSS-22** Two warnings that overlap in time always leave open water within the ship's reach.

## Building it

1. Tern: the way in, the attacks and the stages, on the whirlpool's arena. The bot learns to leave lit water.
2. Heron: the glow, the daze, and three looks for the shell as it cracks.
3. Petrel: the wins for each ship (targets: Sloop 35% to 55%, Brigantine 55% to 60%, Frigate 60% to 65%), a fight of about 60 to 150 seconds, no stuck runs. `boss.hp` is tuned here: today's fights take 137 to 191 seconds on average when won.
4. The balance pass the Brigantine is waiting for (47% in 0.4.1).

## For the owner

1. Should touching the storm ring only stop you (the pick), or hurt a little?
2. Is it right that the angry timer goes away and the stages take over?
