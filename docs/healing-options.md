# Healing options (the owner picked 1 + 4)

**Decided 2026-12-21:** the owner picked options 1 and 4. The rules are in `docs/RULES.md` (HEAL-2 to HEAL-7, and CREW-5 in the crew table). When writing them, Skua narrowed option 1: crates stay where they appear (no drifting) and can't be shot open; you sail over them. The study below is kept as it was written, before the pick.

Skua, 2026-12-21. Asked by the owner after playing 0.1.4: "Healing can be an issue." (Before the pick:) Pick what you like, mix them, or add your own.

## The problem

- The bot sank in 28 of 30 whole runs (7% wins), and 18 of those 28 sank in leg 3 before the boss came, about 3½ minutes into the leg. That matches your run (leg 3, level 25, 13 minutes).
- In leg 3 the ship takes about **54 hull a minute** and repairs about **20** (19 of that is the Carpenter). Leg 1 is 14 taken a minute, leg 2 is 25. The hull falls from 90% at 1:00 of leg 3 to 66% at 3:20 and 32% at 4:20.
- Health packs barely help at sea: **under 1 hull a minute**. 7 tuna in 10 swim away before they're sunk, so only about 2 packs a run get used. Most real repairs come in port, where they don't help in leg 3.

## Options

Each was tried on 30 bot runs (the same seeds), with the data copied and one thing changed. With 30 runs, a difference under about 8 points is luck.

| | Option | Wins | Reach the boss | Leg 3 repairs a minute |
|---|---|---|---|---|
| | Today | 7% | 7% | 20 |
| 1 | Flotsam crates | **20%** | **37%** | 26 |
| 2 | Ration drops | 10% | 13% | 21 |
| 3 | Grog on level-up | 7% | 13% | 19 |
| 4 | Salvage (repair per sink) | 10% | 17% | 27 |
| 5 | Steady repairs (base regen) | 10% | 17% | 26 |
| 6 | Last Rations at the boss | 7% | 7% | 20 |
| | **1 + 4 together** | **27%** | **43%** | 31 |

1. **Flotsam crates.** A drifting crate of ship's stores bobs up near the ship every so often; sail over it (or shoot it open) for a health pack.
   - Touches: a new rule HEAL-2 and data (`flotsam.everySec`, tried at 25 s; packs on the sea stay HEAL-1). Needs a crate sprite from Heron.
   - Effect: the best single option. Hull at 3:20 of leg 3 goes from 66% to 81%. It also gives you a reason to steer, which is the fun part in this kind of game.
   - Cost: **medium** (spawning, a pickup, a sprite, tests).
2. **Ration drops.** A small share of the foes you sink drop a ration barrel (a health pack).
   - Touches: FOE-16 and HEAL-1, a new `healthPack.dropChance` (tried at 0.6%, about 1 barrel a minute in leg 3).
   - Effect: small at that rate. Raising it is easy, but packs then pile up in legs 1 and 2, where you don't need them.
   - Cost: **small**.
3. **Grog on level-up.** Every level-up repairs a little hull.
   - Touches: XP-5 or LVL-1, a new `levelUp.repairHull` (tried at 5).
   - Effect: little. Level-ups slow down in leg 3, just when you need the repairs.
   - Cost: **small** (data and one line of rules).
4. **Salvage** (a new crew member, the Salvager). Each foe you sink repairs a sliver of hull. More foes means more repairs, so it grows with the danger.
   - Touches: the crew table (CREW-2), a new key like `crew.salvager.hullPerSink` (tried at 0.1 per sink, about 12 hull a minute in leg 3).
   - Effect: as good as base regen on its own; best paired with 1.
   - Cost: **small** (one crew entry, one rule, a picker card).
5. **Steady repairs.** The ship mends a little all the time, Carpenter or not.
   - Touches: data only, `ship.hullRegenPerSec` (0 today; tried at 0.3).
   - Effect: a small gain, and it makes the Carpenter feel less special.
   - Cost: **smallest** (one number).
6. **Last Rations.** When Fort Barnacle arrives the ship repairs half its hull, and at half health the boss drops 3 health packs.
   - Touches: BOSS-1 and a new BOSS rule, `boss.arrivalRepairShare` and `boss.halfwayPacks`.
   - Effect: none measured, because the bot almost never reaches the boss. It would make the boss fight fairer, but it doesn't fix leg 3.
   - Cost: **small**.

Other ideas from the genre, not simulated:
- **A calm cove:** a patch of quiet water where you mend fast until it runs dry. It refills if you sail away.
- **Spare planks:** carried once per leg; when the hull drops below 25%, they patch 30% by themselves.
- **A bosun's whistle:** a rare pickup that pulls every gem, coin and pack on the sea to you.
- **Tuna that don't get away:** tuna that swim slower or stay longer, so today's packs actually land.

## What I'd pick

**Flotsam crates (1) with the Salvager crew (4).** One is something to chase on the sea, and the other is something to build. Together they took wins from 7% to 27% and getting to the boss from 7% to 43%.

Healing alone won't fix leg 3: it still deals about 58 a minute against about 31 repaired. So leg 3's damage should be part of my balance pass too.

Your list of options is still open. Tell me what you'd like to try, and I'll write it into `docs/RULES.md` for Tern to build.

How this was measured: 30 seeded bot runs per option (seeds 1000 + k × 7919, k = 0 to 29), whole runs on today's main (0.1.4). The engine was copied with counters added to count repairs by source, and the what-ifs were switched on in a copy of the data. Real numbers stay unchanged.
