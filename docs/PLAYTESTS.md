# Playtests

Petrel's reports, newest first. Seeds are `1000 + k × 7919` (k = 0 to 99), so the first 6 are the ones `npm run simulate` uses. "Cover pass" = the bot with an unsinkable ship, so the whole leg is seen; "play pass" = the bot until it sinks. Coverage is CAP-2 on the 360 × 165 reference view, every tick.

## 2026-12-21: Balance pass 1 (Skua, build 0.1.9)

Ran: `npm run playtest -- --seeds 60 --setups caps` on 0.1.7 (before) and 0.1.9 (after), 60 seeds × 2 passes each, plus about 20 what-ifs on 30 or 60 seeds with the new `--patch` option (a what-if merged into a copy of the data; the data is never changed). The bot stands in for a decent family player: it dodges well and never rerolls or banishes, so a person may do better or worse. With 60 runs, a difference of under about 8 wins is luck.

**Targets I chose** (Skua's starting choice): the bot wins 35% to 55% of whole runs, with losses spread over legs 2 and 3 (leg 1 stays a gentle first leg); leg 3's worst coverage nearer 30%; the boss fight 2 to 4 minutes; level 6 by about 1:00 (RULES Balance targets).

| | Before (0.1.7) | After (0.1.9) |
|---|---|---|
| Bot wins (play pass) | 26 of 60 (43%) | 32 of 60 (53%) |
| Sunk on leg 1 / 2 / 3 | 0 / 5 / 29 | 0 / 9 / 19 |
| of leg 3: before the boss / at the boss | 18 / 11 | 14 / 5 |
| Level at 1:00 | 3.8 (none of 60 at level 6) | 6.2 (46 of 60 at level 6 or more, 13 at 5, 1 at 4) |
| Level at the end of leg 1 / leg 2 / at the boss | 9.1 / 16.0 / 21.8 | 13.2 / 21.2 / 28.7 (targets 15, 25, about 30) |
| Worst coverage by leg, play pass | 28.4% / 29.4% / 39.5% | 28.7% / 33.2% / 34.0% |
| Worst coverage by leg, unsinkable pass | 26.5% / 29.8% / 41.6% | 26.9% / 28.9% / 35.5% |
| Leg 3: median worst moment, time at 25% or more (unsinkable) | 32.6%, 2.66% of the leg | 27.2%, 0.52% |
| Leg 3: longest spell at 25% or more | 6.5 s | 2.6 s |
| Leg 3 hull lost / mended a minute at sea (play) | 54 / 41 | 65 / 56 |
| Boss fight, play pass (all fights; wins) | 172 s; 152 s | 189 s; 169 s (wins: median 185 s, 90 to 240 s for 8 in 10) |
| Boss fight, unsinkable | 264 s (61 to 577) | 231 s (51 to 554) |
| Doubloons a run (mean) | 59 | 72 |
| Stuck runs | 0 | 0 |

### What I found
- **The pace was the XP curve, not the waves.** The bot had about 34 XP at 1:00 (one kill a second with the starting cannon), and level 6 cost 79. Lowering the curve to 3, 1, 0.3 makes level 6 cost 32. The faster levels made the ship much stronger: with the curve alone the bot won 27 of 30, so legs 2 and 3 were made harder to match.
- **Whales made leg 3's coverage spikes.** In moments over 30% coverage on leg 3, whales were 50% to 68% of the covered area (12 to 15 whales in view): at 600 hit points (the old leg 3 multiplier; 750 after this pass) on leg 3 they outlive everything else and pile up. Whale weight 4 → 1 took leg 3's time at or over the cap from about 2.5% to about 0.5%.
- **A lower leg 3 foe cap doesn't help now.** What-if `caps.maxAlive` 200, 200, 200 on the new data: leg 3 worst 35.6% (play) and 34.9% (unsinkable), the same as 240. The remaining peaks come from a herd below the cap swinging into view, which only a rule change (CAP-2 measured over a larger area) would catch.
- **Leg 2 was too safe.** Damage and healing were level there (about 30 a minute each), so the bot almost never sank in leg 2. Tougher leg 2 foes (hit points × 2.4, rate × 1.6) and harder-hitting newcomers (squid and mermaid 12, sloop shot 10) move about a third of the losses to leg 2.
- **Healing alone can't hold leg 3, by design.** It now takes 65 a minute against 56 mended (was 54 against 41), so leg 3 is a real fight that a good run survives.

## 2026-12-21: screen coverage and stuck runs (build 0.1.0)

Ran: `npm run playtest` (100 seeds × 3 legs × 3 setups × 2 passes = 1,800 runs: caps on as in the data, `caps.enabled` off, `wave.lullsEnabled` off), two what-ifs on 30 seeds, and `npm run test:e2e` (Chromium, three phone sizes). This build has no level-up cards, other weapons or port, so every leg is played with the starting Deck Cannons. Legs 2 and 3 are the "preview" legs, so their numbers are a worst case.

### 1. Leg 3 coverage goes well past the quarter-screen cap (worst problem)
- Worst: **44.7%** (seed 602844, leg 3, 2:46, cover pass). Worst in a normal run: **36.6%** (seed 476140, leg 3, 2:04).
- Leg 3, cover pass: 41 of 100 runs pass 30%, 24 pass a third. Median worst moment 29.0%. Leg 1 never passes 26.4% (seed 729548, 3:13); leg 2 never passes 29.7% (seed 539492, 2:16).
- Short spikes, though: coverage is at or over 25% for 1.2% of leg 3's time, 0.1% of leg 2's, and almost never on leg 1. Longest spell: 8.2 s (leg 3), 4.2 s (leg 2), 0.7 s (leg 1).

**Why it gets past the cap.** The coverage cap (CAP-3) only stops new spawns. It can't stop foes that are already alive.
- In leg 3 the foe cap (CAP-1, 300) is full **50%** of the time (leg 2: 44%, leg 1: 22%), so spawning has already stopped. The coverage gate is shut only 1.2% of the time.
- The starting cannon sinks only about 43 foes in a whole leg 3 (hit points ×2.4), so the 300 stay alive and follow the ship as a herd, mostly off screen: when coverage reaches the cap, on average 178 of 276 foes are outside the view.
- When the bot's circle turns back into the herd, 100 to 140 foes come into view at once. In the worst 10 moments, 36% to 67% of the covered screen is foes that sailed in after the cap was reached.
- Not the cause: elites and tuna (CAP-5) make up only about 1% of the covered screen at the peaks. Cover radii are fine: the screen an iPhone 15 actually draws (366 × 169) shows coverage within about 1.5 points of the reference view.
- Comparison: with caps off, leg 3 reaches 63.2% (seed 507816, 4:01), is at or over 25% for 14.6% of the time, and has up to 974 foes. With lulls off, leg 3 reaches 41.2% (seed 64352), the same as with lulls on.

**What-ifs (30 seeds, cover pass; the data was not changed):**

| Setup | Leg 1 worst | Leg 2 worst | Leg 3 worst | Leg 3 time at 25% or more |
|---|---|---|---|---|
| As now | 24.7% | 28.9% | 36.8% | 1.0% |
| Coverage gate at 20% | 24.7% | 28.9% | 40.6% | 1.3% |
| Foe cap × 0.6 (120, 150, 180) | 22.0% | 25.6% | 26.9% | 0.0% |

**Options for Skua** (no rule or data is changed here):
1. Lower the foe cap for legs 2 and 3 (data only). 180 on leg 3 keeps it at about 27% at worst.
2. Measure coverage over a bigger area than the view (for example, the view plus the spawn ring), so the herd waiting just off screen counts (a CAP-2 change).
3. Cap the total cover area of every foe alive, on screen or off, instead of only what's on screen (a new rule).
4. Keep the rules and call the cap a spawn gate: spikes last 8 s at most. Test again once level-ups exist, because a ship with upgrades will thin the herd.

A lower coverage gate (20%) doesn't help, because in leg 3 the foe cap has already stopped the spawning.

### 2. Lulls often end with the screen still busy (CAP-7 balance flags)
- 207 of 1,200 lull ends miss the 10% target (cover pass, caps on): leg 1 22 of 400, leg 2 77 of 400, leg 3 108 of 400. A miss is usually about 13% to 15% coverage. Worst: 36.4% (seed 436545, leg 3, 3:00) and 30.6% (seed 278165, leg 3, 2:00).
- Why: a lull slows spawning but sinks nothing, and the starting cannon can't clear the herd in 15 s. With the foe cap × 0.6, leg 3 still misses 16 of 120. Every miss is listed by `npm run playtest -- --list-misses`.

### 3. The same seed plays differently in the browser than in Node
- Chromium and Node round `Math.atan2` (18% of test inputs), `Math.sin` and `Math.cos` (3%) differently in the last digit. The difference grows until seed 602844, leg 3 parts from Node's run at 1:36. Safari will likely differ again.
- So a seed from `npm run simulate` can't be watched exactly in the browser (`?seed=`), and later replays (DET-7) would break. Each engine still repeats its own runs (DET-2 passes).
- For Tern and Skua: the engine could use its own sine, cosine and angle code built only from `+ − × ÷`, which give the same answer on every engine. `npm run test:e2e` reports when the two runs part.

### 4. The pace is slower than the target
- Leg 1: level 3.3 at 1:00 (target 6) and 6.8 at 4:30 (target 15). Level 6 needs 79 XP, but the first minute spawns only about 71 raiders at 1 XP each, so even a perfect player can't hit the target. This is a wave-table and XP-curve question for Skua; level-up cards won't change it.
- Bot sinkings, play pass: leg 1 28 of 100 sink, leg 2 55, leg 3 95 (median 1:48). That's expected while there are no upgrades.

### 5. Stuck runs: none
- 0 of 1,800 runs got stuck: no errors, no NaN, no full pool, no normal foes over the cap, and every run ended. The ship was never held still: the least it sailed in any second was 20.7 px (seed 270246, leg 2, caps off), against a full speed of 80.

### 6. Phones: all pass
- Sideways at iPhone SE 667 × 375, iPhone 15 852 × 393 and iPhone 15 Pro Max 932 × 430, with the iPhone's notch and home bar set as safe areas (59 px each side, 21 px at the bottom). On the title, at sea, pause, sunk and leg-survived screens: no errors, every button at least 44 px, and nothing under the notch on either side or off the screen.
- Busy leg 3 in Chromium at 3×: 60 fps with 300 foes. This is software drawing, so it's only a rough guide; a real iPhone check is still needed.
