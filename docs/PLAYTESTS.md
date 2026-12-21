# Playtests

Petrel's reports, newest first. Seeds are `1000 + k × 7919` (k = 0 to 99), so the first 6 are the ones `npm run simulate` uses. "Cover pass" = the bot with an unsinkable ship, so the whole leg is seen; "play pass" = the bot until it sinks. Coverage is CAP-2 on the 360 × 165 reference view, every tick.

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
