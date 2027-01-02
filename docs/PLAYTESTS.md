# Playtests

Petrel's reports, newest first. Seeds are `1000 + k × 7919` (k = 0 to 99, or more), so the first 6 are the ones `npm run simulate` uses. "Cover pass" = the bot with an unsinkable ship, so the whole leg is seen; "play pass" = the bot until it sinks. Coverage is CAP-2 on the 360 × 165 reference view, every tick.

## 2027-01-02: Gentle, Medium and Hard as they ship (1.4.43)

By Tern, with Petrel's players and scripts from the entry below, on the game's own engine and numbers. 40 voyages a ship on each strength (k 60 to 99), and 60 more (k 0 to 59) for the new ship on Medium: its first 40 lasted 20:47, over the limit of 20:00. In each voyage a copy of the ship also stopped for good at 5:00, 8:00, 12:00, 18:00 and 24:00, and was watched for five minutes. The targets are under OSEA-25 in `docs/RULES.md`. All are met but one, by a hair: the strong ship on Medium, once Jack's fresh voyages count too (see "One dial was turned").

| | Gentle | Medium | Hard |
|---|---|---|---|
| New ship | wins 22 of 40, lasts 31:22 | wins 5 of 100, lasts 18:22 | wins 0 of 40, lasts 14:20 |
| Middle ship | wins 39 of 40, lasts 31:09 | wins 20 of 40, lasts 31:51 | wins 5 of 40, lasts 27:27 |
| Strong ship | wins 40 of 40, lasts 31:16 | wins 36 of 40, lasts 32:40 | wins 27 of 40, lasts 32:02 |
| Fort Barnacle, when won: middle, strong | 1:09, 1:16 | 2:28, 2:47 | 2:32, 2:31 |
| Doubloons a minute: new, middle, strong | 12.6, 16.2, 16.3 | 6.8, 13.9, 15.9 | 6.5, 13.4, 19.2 |

"Lasts", the fort and the still ships below are middle values. **A ship that stops for good** lives this long; in brackets, how many of them all sink within two minutes:

| Stops at | Gentle: middle | strong | Medium: middle | strong | Hard: middle | strong |
|---|---|---|---|---|---|---|
| 5:00 | 0:32 | 0:24 | 0:33 | 0:24 | 0:33 | 0:24 |
| 8:00 | 1:10 | 0:54 | 0:49 | 0:49 | 1:10 | 1:13 |
| 12:00 | 0:27 | 0:32 | 0:19 | 0:22 | 0:19 | 0:23 |
| 18:00 | 1:16 | 1:49 | 0:19 | 0:34 | 0:22 | 0:29 |
| 24:00 | 0:42 | 1:18 | 0:12 | 0:20 | 0:09 | 0:13 |
| All five | (178 of 200) | (160 of 200) | (197 of 199) | (199 of 200) | (197 of 199) | (189 of 200) |

- **The new ship that stops** is sunk in about ten seconds on all three.
- **Gentle is where sitting still works longest:** of 80 that stopped at 18:00, 11 were still afloat five minutes later, and 6 of 80 at 24:00. None was on Medium or Hard.
- **One dial was turned:** Medium's third `leg.hitMult`, from 1.9 to 1.7. At 1.9 the middle ship won 14 of 40 and the strong one 33 of 40, both too few. At 1.6 the middle ship won 20 of 40, no more than at 1.7; the strong one wasn't measured there, and nobody tried 1.8.
- **That 1.7 was chosen on the same 40 voyages (k 60 to 99) it is judged by in the table,** so Jack sailed 40 fresh ones with each of the two ships (k 100 to 139):

| Medium at 1.7 | k 60 to 99 | Fresh, k 100 to 139 | Together | Target |
|---|---|---|---|---|
| Middle ship wins | 20 of 40 | 27 of 40 | 47 of 80 (59%) | 45 to 75 in 100 |
| Strong ship wins | 36 of 40 | 35 of 40 | 71 of 80 (89%) | at least 9 in 10: a hair under |
| Still middle ships sunk within 2 minutes | 197 of 199 | 199 of 200 | 396 of 399 | 4 in 5 |
| Still strong ships sunk within 2 minutes | 199 of 200 | 189 of 200 | 388 of 400 | 4 in 5 |

- **The new ship on Medium:** the 20:47 was at 1.9. At 1.7 the same 40 voyages lasted 20:54, and the 60 added later 15:14; all 100 together 18:22, within the 14 to 20 minutes. The dial only counts after 20:00, so it couldn't have brought those 40 under the limit.
- **The same as before where it should be:** until 5:00 all three go tick for tick as 1.4.41 (27 voyages), and Three Legs to the end (10 runs). Hard replays Petrel's last 60 voyages below (k 80 to 99) exactly. Petrel's k 60 to 79 part from it at 10:00: those were sailed with an earlier draft of the second tide's rows.
- **What the bot can't say:** it steers by rule and sees every shot. Whether a person on a phone does, late on Hard, only the owner can tell.

## 2027-01-01: why the Open Sea is too easy (1.4.39)

By Petrel, for Skua to decide from. Nothing in the game is changed. The owner: "I could literally sit and not [move] and kill things when I had my weapons upgrade." **They are right, and it is worse than it looks: a grown ship that stops for good between 8:00 and 18:00 lives about four to seven minutes more. The strong one stopped 24 times at 18:00 or 24:00, and three times it sat still to the end and won.**

**How it was played.** The repo's bot sails. Three players: **new** (Sloop, no ranks; cards picked at random, as the plain bot does), **middle** (Frigate at ship level 2, half the ranks) and **strong** (Galleon at level 5, every rank, two parts fitted, Swivel Gun and Mortar from the Armoury). The last two pick like someone who knows the recipes. Seeds are `1000 + k × 7919`. Today: 40 voyages a player (k 0 to 39), and 12 in which a copy of the ship also stops for good at five times. The set recommended below: 100 voyages a player (k 0 to 99), 40 of them (k 60 to 99) with exactly the numbers in the table. The other 60 had the fort at 110,000, 15 gold a doubloon and the rows of foes rounded a little differently, so what is said about the fort, pay and still ships comes from the 40. A ship that stops still gets its cards picked. The ± is the 95% margin.

### Today

| Player | Wins | Lasts (middle) | Sunk before 10:00 | Fort Barnacle (middle) |
|---|---|---|---|---|
| New | 68% ± 14 (27 of 40) | 31:39 | 3 of 40 | 1:48 |
| Middle | 98% (39 of 40) | 31:09 | 0 | 1:10 |
| Strong | 100% (40 of 40) | 31:03 | 0 | 1:06 |

**A ship that stops for good** (how long it lives: middle, then longest):

| Stops at | New | Middle | Strong |
|---|---|---|---|
| 5:00 | 0:06, 0:37 | 2:56, 6:16 | 0:58, 6:16 |
| 8:00 | 0:21, 3:14 | 4:25, 13:14 | 5:23, 16:35 |
| 12:00 | 0:11, 1:27 | 4:21, 9:13 | 7:17, 17:42 |
| 18:00 | 0:24, 4:38 | 3:41, 7:18 | 5:45, 12:35 (2 of 12 won) |
| 24:00 | 0:13, 0:28 | 1:13, 2:31 | 2:46, 6:31 (1 of 12 won) |

**What it loses.** The strong still ship loses 45% to 62% of its health a minute between 8:00 and 18:00, and mends 28% to 47%. What hurts it: Pirate Sloops' shots (15% of it at 8:00, 39% at 12:00, half from 18:00), Ghost Ships, the rogue wave, and bombs late on. Plain chasing foes hardly count.

**Why.** Foes' health grows, but the ship grows faster. "Can do" is the damage a second to a crowd of 40 foes around a still ship; "arrives" is the health of all foes that come in a second.

| Minute | Arrives | Strong ship can do | New | Middle | Strong |
|---|---|---|---|---|---|
| 2 | 44 | 202 | 0.9 times | 3.0 | 4.5 |
| 4 | 76 | 482 | 1.3 | 4.8 | 6.4 |
| 9 | 145 | 1,105 | 2.1 | 6.9 | 7.6 |
| 14 | 218 | 2,522 | 3.0 | 9.3 | 11.6 |
| 19 | 421 | 4,545 | 3.1 | 7.3 | 10.8 |
| 24 | 655 | 4,968 | 2.5 | 5.1 | 7.6 |
| 29 | 1,131 | 5,621 | 1.6 | 3.0 | 5.0 |

- **It tips over early:** before 2:00 for the middle and strong ships, about 4:00 for the new one. It is at its worst from 14:00 to 19:00.
- **The first final form (about 8:00) is a real jump:** in the two minutes around it the ship's damage grows 1.4 times; in other two minutes, 1.2 times.
- **Foes never get near.** From 7:00 to 26:00 an ordinary foe lives about a second once in cannon range (140 px) of the strong ship. Half of them come no closer than about 75 px; about 1 in 1,300 touches it. Until about 15:00 most sink at the first hit.
- **The sea gets easier when the tide turns:** at 10:00 a third less health arrives than the minute before, and at 20:00 a quarter less, because the new tide starts with many rowboats.

### The set I recommend

All in `web/data/opensea.js`. Three Legs plays tick for tick the same (3 whole runs), and so does the Open Sea up to 5:00 (12 of 12).

| Number | Today | New |
|---|---|---|
| `leg.hpMult` | 1, 2.1, 3.5 | 1, **2.4, 6** |
| `leg.hpGrowPerMin` | 0.12, 0.07, 0.06 | 0.12, **0.15, 0.14** (health at 10:00, 20:00, 30:00: 2.4, 6, 14.4; today 2.1, 3.5, 5.6) |
| `leg.hitMult` (a new key) | none | **1, 1.5, 2.3**: how much harder foes' touches, shots and bombs hit |
| `leg.hitGrowPerMin` (a new key) | none | **0, 0.055, 0.04** (at 20:00 2.3, at 30:00 3.2) |
| Pirate Sloops, in 100 foes | 5:00 to 14:59 none, then 2 to 4 | 5:00 to 9:59 **5**; from 10:00, by minute, **4, 4, 4, 5, 5, 5, 6, 6, 7, 7** |
| Bomb Barges, in 100 foes | none before 21:00 | 5:00 to 9:59 **4**; from 10:00 **3**, from 17:00 **4** |
| `foes.sloop.firstLeg`, `foes.barge.firstLeg` | 2, 3 | **1, 1**, under `openSea.change` |
| `boss.hp` | 60,000 | **125,000** |
| `meta.goldPerDoubloon` | 15 | **12** |

The other foes in those rows shrink in proportion, so that each row still adds up to 100. Minutes 0 to 4 and all of tide 3's table stay, and so do the swarms' list and the number of foes that come.

The two new keys need a small change in `web/engine/sim.js` (three places where a foe hurts the ship) and a rule. They don't count in a whirlpool's arena, against the fort, or for the sea's own dangers. In a scratch copy three of the 1,136 unit tests then want the new numbers: OSEA-2 (its list of what may differ), OSEA-4 (who may come in tide 1) and the one that compares `RULES.md` with the data.

| | New, today | New | Middle, today | Middle | Strong, today | Strong |
|---|---|---|---|---|---|---|
| Wins | 68% | 0 of 100 | 98% | 12% ± 6 | 100% | **66% ± 9** |
| Lasts (middle) | 31:39 | **13:30** | 31:09 | 27:27 | 31:03 | 31:43 |
| Worst tenth lasts | 11:24 | 9:11 | 30:57 | 24:20 | 30:44 | 28:07 |
| Sunk before 10:00 | 3 of 40 | 12 of 100 | 0 | 0 | 0 | 0 |
| Level at 10:00, 20:00 | 23, 38 | 24, 40 | 27, 41 | 28, 42 | 26, 40 | 27, 42 |
| Fort Barnacle (middle) | 1:48 | none got there | 1:10 | 2:59 (4 fights) | 1:06 | **2:25** |
| Doubloons, a voyage | 330 | 76 | 464 | 301 | 461 | 519 |

**A ship that stops for good, with the new numbers** (40 voyages a player; fewer new ones get far):

| Stops at | New | Middle | Strong |
|---|---|---|---|
| 5:00 | 0:07, 0:12 | 0:33, 1:33 | 0:23, 1:32 |
| 8:00 | 0:05, 1:14 | 1:10, 2:15 | 1:12, 3:11 |
| 12:00 | 0:06, 0:16 | 0:20, 1:41 | 0:21, 1:25 |
| 18:00 | 0:10, 0:24 | 0:20, 3:14 | 0:32, 2:19 |
| 24:00 | 0:05, 0:07 | 0:07, 0:28 | 0:12, 1:19 |

- **Who can still sit for over 2 minutes:** about 1 in 5 strong ships that stop at 8:00 (9 of 40). At the other times 1 in 40 at most.
- **Weapons stay strong.** An ordinary foe in range of the strong ship lives about a second until 20:00, 1.6 s at 24:00 and 2.9 s in the last minute (today 0.7, 0.8 and 1.1). In that last minute a quarter of them take about 6 s or more from the first hit.
- **Where ships sink now:** a middle ship from 21:00 on, a strong one from 25:00 on, most of them between 26:00 and 30:00. The fort itself sank 1 of the 30 strong ships that reached it.
- **Picks count more.** With cards picked at random the strong ship won 2 of 16, not 66%; the new player with good picks won none of 16 but lasted 24:52.
- **Pay.** Today's number would give a strong player about 15% less a voyage than now; 12 gives 6% to 13% more. A new player earns 5 doubloons a minute (today 12), because the voyage ends sooner.

**If it feels wrong in the hand, turn only the last tide:** softer, `hpGrowPerMin` 0.12 and `hitGrowPerMin` 0.025 there (strong 13 of 16, middle 3 of 16); harder, hits of 1, 1.4, 2.2 growing by 0, 0.06, 0.05 (strong 8 of 16, middle 1 of 16). Both were tried with a few more shooters and the fort at 110,000.

### How full the screen gets

Worst moment today: 31% covered (new, seed 222732, 28:02; middle, seed 183137, 27:39); for the strong ship 22% (seed 278165, 27:16). With the new numbers: **36% (strong, seed 784981, 29:39, 164 foes)**, and 20 of 100 strong voyages pass 25% at some time (today none of 40). On average 2.8% is covered (today 2.0%). Most foes at once: 222 for a grown ship (today 176) and 240 for the new one (today 248). In the last five minutes a tick costs half as much computer time again as today, which is as much as the first five minutes cost already. That is the game's rules alone, in Node; drawing on an older phone wasn't measured.

### What didn't work

| Tried | Still ship | Sailing ship |
|---|---|---|
| Health alone, 13% more each minute from 5:00 | At 8:00 the strong one still lives 3:53 | Strong 8 of 8, middle 6 of 8; foes live 15 s in range at the end: sponges |
| Shooters alone (Sloops 5 to 14, Barges 4 to 6 in 100) | Mostly fixed: 68 of 80 sink within 2 minutes | 16 of 16 win |
| Shooters and health 10% a minute | Fixed: 78 of 80 sink within 1:40 | 16 of 16 win |
| The set above without the harder hits | Not measured | Strong 12 of 12, middle 10 of 12 |
| Health 8%, hits up to 4 times by 30:00 | Not measured | Strong 9 of 10, middle 2 of 10; the new player lasts only 11:49 |
| No change to the engine: only foes that never come before 5:00 hit 1.6 to 2.5 times as hard | Mostly fixed (strong at 18:00: 3 of 32 live over 4 minutes) | Strong 30 of 32, middle 11 of 32 |

So the two halves of the complaint need two cures. **Shooters end the sitting still; health and harder hits together make sailing a contest.** Health alone does neither without turning foes into sponges. The last row is the fallback if the engine shouldn't change: it cures the sitting, but a strong player still nearly always wins. More foes, faster foes and bigger swarms were not tried: they cost speed and fill the screen.

### What the bot can't tell

- **How hard it feels.** The bot sees every shot and bomb at once and never tires, but it doesn't plan a way through a crowd. A person may do better or worse than 66%. The owner's ship, ranks and picks aren't known here; they decide whether the owner is nearer 12% or 66%.
- **Whether bombs and shots can be read on a small screen** in a full sea after 25:00.
- **Whether a short stop feels fair.** From 12:00 on a ship that stands still sinks in about 20 seconds, and after 24:00 in about 10.
- **Fun.** A new player no longer wins with no upgrades at all. That follows from making it hard for the others, but it is a big step: worth a question to the owner.
- Nothing here was tried on a real phone.

## 2026-12-24: full screen and moving progress (0.8.1)

By Corvin, in Chromium only: `npm run check:browser -- --only full`. The button goes full screen and back; with full screen taken away, as on an iPhone, it shows the steps; a code carried a save from one game to another and it was there after a reload. The new screens fit an iPhone SE and an iPhone 15, with and without the browser's bars. The game's play is unchanged. Not tried on a real iPhone: the icon, "Add to Home Screen" and the paste.

## 2026-12-23: the caves in full (0.8.0)

By Corvin, the cave bot, seeds 1 to 60 with each gun. From level 1 it is as in 0.7.5: 33, 36 and 45 of 60 trips came out with the treasure (Swivel Gun, Grapeshot, Powder Keg), none stuck.

Lower starts, 90 trips each (30 seeds, three guns):

| Start | Out with the treasure | Gold brought up (middle) | Time (middle, min) |
|---|---|---|---|
| 6 | 46 | 1,233 | 5.6 |
| 11 | 41 | 1,039 | 4.3 |
| 16 | 43 | 718 | 3.1 |
| 21 | 71 | 459 | 2.0 |

None stuck, and none lost on its first level. Every start pays about 220 to 240 gold a minute when it works. Level 21 works more often (71 of 90), so for the bot it is the best money by the minute: to watch.

- **To watch:** a good trip pays about 130 to 145 doubloons, more than a run at sea (80 to 110). The bot walks fast and never looks round, so a person takes a good deal longer. Not tried on a real iPhone.

## 2026-12-23: the boss, Cinderbones (0.7.5)

By Corvin, the cave bot, 60 trips with each gun (seeds 1 to 60): 33 came out with the treasure with the Swivel Gun, 36 with Grapeshot and 45 with the Powder Keg, in about 6:20. None got stuck. 6 trips ended on its level.

The fight by itself, 40 times with each gun, with the Kraken's Tooth, one coat and 105 health: the bot won 36, 39 and 35, in 39, 34 and 36 seconds. Before the slam was made fair (Jack found it couldn't be escaped with your back to a wall): 29, 34 and 34. Tried first: 25% more health and stronger hits, with guns at full damage (14, 30 and 23 won). Not tried on a real iPhone.

## 2026-12-23: special levels and new foes (0.7.4)

By Corvin, the cave bot, 60 trips with each gun (seeds 1 to 60): 36 came out with the treasure with the Swivel Gun, 36 with Grapeshot and 47 with the Powder Keg, in about 5:30. None got stuck, after one early trip did (a sleeping ghost in a wall, now fixed and tested). Not tried on a real iPhone.

## 2026-12-23: swords and gear (0.7.3)

By Corvin, the cave bot, 60 trips with each gun (seeds 1 to 60): 37 came out with the treasure with the Swivel Gun, 36 with Grapeshot and 49 with the Powder Keg, in about 4:50. None got stuck. That is a little easier than 0.7.2 (about half). Not tried on a real iPhone.

## 2026-12-23: the cave to 25 levels (0.7.2)

By Corvin, the cave bot, 80 trips with each gun (seeds 1 to 80). It knows where the chests are and never gets lost, so a person takes several times as long.

| Gun | Came out with the treasure | Usual trip, when it did |
|---|---|---|
| Swivel Gun | 38 of 80 | 5:18 |
| Grapeshot | 38 of 80 | 5:01 |
| Powder Keg | 46 of 80 | 4:35 |

- None got stuck. The first losses are on level 10, and from there they are spread over all the levels.
- Tried first: foes 8% tougher and hurting 3% more a level (95% came out: too easy); 14% and 9%, with fewer swords (4%); 18% and 10% (none).
- 1,500 levels dug: all eight layouts come up equally often, and every spot can be reached.
- Not tried on a real iPhone.

## 2026-12-23: the test cave (0.7.0)

By Corvin, the cave bot, 80 trips with each gun (seeds 1 to 80). Jack's 80 on other seeds: 69, 70 and 75 came out. It knows where the chest is and never gets lost, so a person will take several times as long.

| Gun | Came out with the treasure | Lost on level 4 | Lost on level 5 | Usual trip |
|---|---|---|---|---|
| Swivel Gun | 68 of 80 | 4 | 8 | 66 s |
| Grapeshot | 66 of 80 | 3 | 11 | 66 s |
| Powder Keg | 72 of 80 | 1 | 7 | 69 s |

- None got stuck. A usual trip brings up about 220 gold, 150 of it the treasure.
- Tried first: smaller levels with fewer foes (95% to 99% came out, in 50 seconds: too easy and too short), and tougher foes (50%, and 11% to 18%). Kept on the easy side on purpose, so the owner sees all five levels.
- Not tried on a real iPhone.

## 2026-12-23: the new whirlpool bosses (0.6)

By Corvin, the plain bot in the Sloop, no ranks: 24 whole runs for each boss in which every whirlpool held it. The number is fights won.

| Boss | Leg 1 | Leg 2 | Leg 3 | Mean fight |
|---|---|---|---|---|
| The Kraken | 16 of 24 | 10 of 23 | 7 of 10 | 57 to 70 s |
| The Ghost Admiral | (not drawn there) | 11 of 20 | 9 of 13 | 54 to 56 s |
| Davy Jones, 0.6.0 | (not drawn there) | 14 of 21 | 9 of 16 | 61 to 66 s |
| The Giant Squid, 0.6.1 | 17 of 24 | 15 of 22 | 12 of 14 | 55 to 59 s |
| The Leviathan, 0.6.2 | (not drawn there) | 12 of 21 | 12 of 14 | 41 to 53 s |
| The Skeleton Ship, 0.6.3 | (not drawn there) | 13 of 21 | 11 of 15 | 43 to 46 s |
| The Giant Mermaid, 0.6.4 | 19 of 24 | 11 of 19 | 9 of 14 | 48 to 55 s |
| Poseidon, 0.6.5 (48 runs) | (not drawn there) | (not drawn there) | 10 of 33 | 60 s |

- **Whole runs with each version's bosses in the draw** (Sloop, no ranks, 480 runs each): 0.6.2 41% won, 0.6.3 41%, 0.6.4 37%, 0.6.5 35%; doubloons a run 88, 88, 82, 80. The last is at the bottom edge of both targets (35% to 55%, 80 to 110). Jack then ran 240 new seeds on the first and the last: 41% and 42.5%, with 87 and 91 doubloons. Together (720 runs each) that is 41% and 38%, so nothing was changed for it. If the family finds the game too hard, look here first.
- **Davy Jones over 60 runs** (measured with 0.6.5): 29 of 52 on leg 2 and 18 of 40 on leg 3. So he is the next hardest after Poseidon on leg 3.
- Davy Jones was first tried with 1.2 times the hit points and softer strikes: 21 of 23 and 18 of 19, too easy.
- The bot dodges as soon as a warning shows, so a person may find any of them harder. Losing never sinks the ship (WHIRL-16).

## 2026-12-23: eight more Shipyard ranks (0.5.5)

By Corvin, the plain bot in the Sloop, 60 whole runs each on the same seeds, wild seas on, ship level 0.

| Ranks | Wins | Sunk by leg | Doubloons |
|---|---|---|---|
| None | 47% (28) | 0 / 16 / 16 | 96 |
| Some of the first eight (2 Hull Planks, 2 Gun Crew, 1 each of Sail Cloth, Long Glass and Spare Charts) | 57% (34) | 0 / 12 / 14 | 111 |
| Those, and some of the new ones (2 each of Iron Plating, Caulking, Dry Powder and Keen Eye, 1 each of Sea Stories, Deep Pockets and Heavy Shot) | 78% (47) | 0 / 7 / 6 | 148 |
| Every one of the first eight | 92% (55) | 0 / 0 / 5 | 150 |
| Every one of the new eight | 78% (47) | 0 / 7 / 6 | 158 |
| All sixteen | 97% (58) | 0 / 2 / 0 | 198 |
| Critical hits only, as first tried (3% and 25%) | 55% (33) | 0 / 21 / 6 | 112 |

- A captain with everything bought nearly always wins; it was so before too. Harder seas for them are for a later version.
- Not tried on a real iPhone.

## 2026-12-23: wild seas (0.5.2, 0.5.3)

By Corvin, the plain bot in the Sloop, 60 whole runs each on the same seeds, no ranks, ship level 0.

| | Wins | Sunk by leg | Doubloons |
|---|---|---|---|
| Calm seas (below captain level 12) | 42% (25) | 0 / 20 / 15 | 77 |
| Wild seas (rogue waves and spiky rocks), 0.5.2 | 38% (23) | 0 / 24 / 13 | 84 |
| The same with the tornado, 0.5.3 | 47% (28) | 0 / 16 / 16 | 96 |

- Two wins fewer or three more in 60 is within luck. The wave sinks foes too, which pays a little more. Nothing was tuned further.
- `npm run simulate`: 0 stuck. Not tried on a real iPhone.

## 2026-12-23: leg 1 at 3:30 (0.5.1)

By Corvin, the plain bot, 60 whole runs each on the same seeds, no ranks, ship level 0.

| | Wins | Sunk by leg | Level after leg 1 / leg 2 / at the boss | Doubloons |
|---|---|---|---|---|
| Sloop, 0.5.0 (leg 1 of 4:30) | 42% (25) | 0 / 16 / 19 | 15.8 / 25.2 / 36.4 | 95 |
| Sloop, 0.5.1 (leg 1 of 3:30) | 42% (25) | 0 / 20 / 15 | 13.8 / 22.1 / 34.5 | 77 |
| Flying Dutchman, 0.5.1 (80 hull) | 35% (21) | 0 / 16 / 23 | 14.7 / 22.1 / 33.3 | 71 |

- The bot wins as often as before, but more of its losses come on leg 2, about two levels lower. A run pays about 18 doubloons less, just under the 80 to 110 target. Nothing was changed for it: the owner asked to leave it for now.
- Two unsinkable runs (seeds 151461 and 444464) are listed as "never ended". They are weak builds (level 16 and 17) still wearing the fort down when the tool's time ran out; with a ship that can sink, the squall ends such a fight. Both finished in 0.5.0.

## 2026-12-23: balance pass 3 (0.5.0)

By Corvin, the plain bot, whole runs, no Shipyard ranks, ship level 0. Before: the first 60 seeds. After: the first 120.

| Ship | Wins before | Wins after | Doubloons a run | Minutes at sea |
|---|---|---|---|---|
| Junkyard Raft | 27% (16 of 60) | no change made | 84 | 12.5 |
| Sloop | 42% (25) | no change made | 95 | 16.2 |
| Brigantine | 58% (35) | no change made | 102 | 18.1 |
| Schooner | 37% (22) | no change made | 90 | 15.9 |
| **Frigate** | 83% (50) | **65% (78 of 120)** | 134 | 16.2 |
| Bomb Ketch | 58% (35) | no change made | 135 | 15.2 |
| Turtle Ship | 70% (42) | no change made | 126 | 17.6 |
| Galleon | 72% (43) | no change made | 139 | 17.5 |
| Flying Dutchman | 23% (14) | no change made | 68 | 13.9 |

- Frigate, also tried: 150 hull alone 78% and push cut 25 alone 70% (60 seeds each); 160 hull with push cut 30, 70%, and 155 with 25, 69% (120 each).
- **On 180 fresh seeds (Jack), the changes are smaller than the table says.** Frigate 69% before and 65% after (117 of 180). Flying Dutchman with 60 hull 31% (55 of 180) and with 80 hull 40% (72 of 180). The first 60 seeds were lucky for one and unlucky for the other.
- The Dutchman at 80 hull was not used: the owner agreed to 60, the lightest of all. It is a question for them.
- **Whirlpool bosses, no change made** (30 runs each in the Sloop, Brigantine and Frigate): on leg 1 the Kraken lost 24 of 29, 24 of 30 and 30 of 30 fights; on leg 2 the Ghost Admiral lost 17 of 25, 17 of 27 and 26 of 29. Fights last about 40 to 65 s, and losing one doesn't sink the ship.
- Not judged: how any of it feels on a real phone, and ship levels.

## 2026-12-23: a new captain on the raft (0.4.11)

By Corvin, the plain bot, 40 whole runs each, no ranks or ship levels, seeds 500 + k × 7919.

| Ship | Finished leg 1 | Won | Captain XP a run | Reached level 2 (100 XP) in one run |
|---|---|---|---|---|
| Junkyard Raft | 37 | 10 | 307 | 37 |
| Sloop (to compare) | 40 | 20 | 466 | 40 |

So most new captains have the Sloop after their first run.

## 2026-12-23: Galleon and Flying Dutchman (0.4.10)

By Corvin, the plain bot, whole runs, no Shipyard ranks, level 0, the first 24 seeds.

| Ship | Wins | Doubloons a run |
|---|---|---|
| Galleon | 79% (19 of 24) | 149 |
| Flying Dutchman | 29% (7) | 72 |
| Frigate, crowds push it half as much | 79% (19) | 154 |
| Turtle Ship, 60% less | 67% (16) | 121 |

- 24 runs are good to about 10 points either way. The Frigate is over its 60 to 65%: for the balance pass.
- The bot doesn't use islands with the Dutchman, so a person should do better. It is meant to be the hard one.

## 2026-12-23: Bounty Captain and Fittings (0.4.9)

By Corvin, the plain bot, whole runs, no Shipyard ranks, first seeds of the list.

| Sloop with | Wins | Doubloons a run |
|---|---|---|
| no fittings | 55% (22 of 40) | 115 |
| Ram Bow | 38% (15 of 40), at 80 damage | 90 |
| Copper Bottom | 45% (18 of 40) | 92 |
| Extra Sails | 38% (15 of 40), at 15 hull | 86 |
| Ram Bow and Extra Sails, final numbers (120 damage, 10 hull) | 53% (16 of 30) | 113 |

- With 40 runs a win rate is good to about 8 points either way, so these say "no part is a big help to the bot", not which is best. The bot never rams on purpose, or uses its speed. That is for people to judge.
- The bounty: the bot, which doesn't hunt, sank the captain in 28 of the 83 runs that saw one through (Sloop, Frigate and Schooner, 30 seeds each). In most of the rest it had taken off a third to nearly all of their health.
- `npm run simulate`: 0 stuck, 2 lull flags as before. The stall test passes. The Sloop's runs differ from 0.4.8, because a captain now comes.

## 2026-12-23: Junkyard Raft and Turtle Ship (0.4.8)

By Corvin, the plain bot, whole runs, no Shipyard ranks, first seeds of the list (40 at level 0, 30 at level 5).

| Ship | Level 0 | Level 5 | Doubloons a run, level 0 and 5 |
|---|---|---|---|
| Sloop (to compare) | 43% (17 of 40) | 60% (0.4.5) | 99, 118 |
| Junkyard Raft | 28% (11) | 50% (15 of 30) | 79, 134 |
| Turtle Ship | 63% (25) | 80% (24) | 105, 137 |

- The raft's luck decides a lot: with Deck Cannons it won 4 of 5 runs, with Mortar 0 of 4. Too few runs for each weapon to tune one.
- The Turtle Ship's spikes do only 2% of its damage. The bot keeps away from foes; a person who rams on purpose will see more.
- `npm run simulate`: 0 stuck, and the Sloop's six runs are the same as in 0.4.7. The stall test passes.

## 2026-12-23: Schooner, Bomb Ketch and ship levels (0.4.5)

By Corvin, the plain bot. Whole runs, `npm run playtest -- --setups caps --seeds <n> --passes play --hull <hull> --level <0 or 5>`, no Shipyard ranks. No stuck runs.

| Ship | Level 0 | Level 5 (30 runs) | Doubloons a run, level 0 and 5 |
|---|---|---|---|
| Sloop | 40% (0.4.4) | 60% (18 of 30) | 82, 118 |
| Brigantine | 60% (0.4.4) | 77% (23) | 98, 134 |
| Frigate | 67% (0.4.4) | 90% (27) | 134, 171 |
| Schooner | **45%** (27 of 60) | 77% (23) | 94, 127 |
| Bomb Ketch | **58%** (35 of 60) | 77% (23) | 111, 145 |

60 runs can be off by about 13 points either way, 30 runs by about 18.

What was tried first (24 to 30 runs each):

| Ship | Tried | Wins |
|---|---|---|
| Schooner | Harpoon Line level 1 (the draft) | 5 of 24 |
| Schooner | **Harpoon Line level 3 (kept)** | 16 of 30 |
| Schooner | Harpoon Line level 2, 95 hull, speed 94 | 11 of 30 |
| Bomb Ketch | 130 hull (the draft) | 9 of 24 |
| Bomb Ketch | **160 hull (kept)** | 18 of 30 |
| Bomb Ketch | 150 hull, both guns at level 2 | 22 of 30 |

- The Bomb Ketch sinks mostly on leg 2 (21 of 60), the Schooner on legs 2 and 3.
- For the balance pass: a Frigate with every level wins 9 of 10, before any Shipyard ranks. The owner wants levels to feel like a reward, so nothing is changed here.
- The bot doesn't use the Schooner's speed on purpose. A person may do better with it.

## 2026-12-23: The Ghost Admiral (0.4.4)

By Corvin, the plain bot. Whole runs, `npm run playtest -- --setups caps --seeds 60 --passes play --hull <hull>`:

| Ship | 0.4.3 (120 runs) | **0.4.4** (60 runs) | Target | Doubloons a run | Stuck runs |
|---|---|---|---|---|---|
| Sloop | 54% | **40%** (24 of 60) | 35% to 55% | 82 | 0 |
| Brigantine | 53% | **60%** (36) | 55% to 60% | 98 | 0 |
| Frigate | 69% | **67%** (40) | 60% to 65% | 134 | 0 |

60 runs can be off by about 13 points either way, so none of these changes is certain.

The Ghost Admiral's own fights, in whole runs where every whirlpool held it (28 runs with the Sloop, 14 with each other ship). The aim is about half for the Sloop on leg 2:

| Its health | Sloop, leg 2 | Sloop, leg 3 | Brigantine, legs 2 and 3 | Frigate, legs 2 and 3 |
|---|---|---|---|---|
| 1.5 times | 7 of 26 | 7 of 19 | 6 of 14, 5 of 13 | 11 of 14, 9 of 11 |
| **1.2 times (kept)** | **14 of 26** | 6 of 19 | 9 of 14, 6 of 12 | 14 of 14, 9 of 10 |

- Leg 3 is hard for the Sloop, and leg 2 easy for the Frigate. To look at in the balance pass, with the Kraken.
- The bot dodges as soon as a warning shows, so a person may find the fight harder.

## 2026-12-23: Fort Barnacle's new fight (0.4.3)

By Corvin, the plain bot, which now dodges what shows on the water; `npm run playtest -- --setups caps --seeds 120 --passes play --hull <hull>` with the numbers of 0.4.3. These are also the first runs with the whirlpool (0.4.2) in.

| Ship | 0.4.1 | **0.4.3** | Target | Sunk on leg 2 / leg 3 | Boss fight, mean (shortest to longest) | Doubloons a run | Stuck runs |
|---|---|---|---|---|---|---|---|
| Sloop | 52% | **54%** (65 of 120) | 35% to 55% | 27 / 28 | 141 s (52 to 404) | 97 | 0 |
| Brigantine, 150 hull | 47% | **53%** (63) | 55% to 60% | 37 / 20 | 150 s (60 to 374) | 96 | 0 |
| Frigate | 62% | **69%** (83) | 60% to 65% | 33 / 4 | 135 s (48 to 345) | 122 | 0 |

- Boss health tried (60 seeds a ship): 9,000 gave fights of 47 to 62 s; 22,000 gave 116 to 140 s.
- **The Brigantine is just under and the Frigate just over their targets.** 120 runs can be off by about 9 points either way, so both are left for the balance pass.
- **Ships reach the boss at about level 37, not 30,** and a run earns 96 to 122 doubloons, not 71 to 87. The likely cause is the whirlpool's loot. To look at in the balance pass, with ship prices.
- Bots tell us nothing about how the warnings feel. That needs a person on a phone.

## 2026-12-22: War Drummer, Bomb Barge, Snapper Turtle and Crab Nest (0.4.1)

By Corvin, the plain bot, `npm run playtest -- --setups caps --seeds 120 --passes play --hull <hull>`. The bot sails out of bomb rings.

| Ship | 0.4.0 | First numbers | **0.4.1**, softened | Target | Doubloons a run | Stuck runs |
|---|---|---|---|---|---|---|
| Sloop | 62% | 46% (55 of 120) | **52%** (63) | 35% to 55% | 77 | 0 |
| Brigantine | 59% | 52% (63) | **47%** (57) | 55% to 60% | 71 | 0 |
| Frigate | 68% | 53% (64) | **62%** (74) | 60% to 65% | 87 | 0 |

- Softened after the first runs: Snapper Turtle 45 to 36 hit points, the drum × 1.3 to × 1.2, a nest's crab every 4 s instead of 3.
- **The Brigantine is under its target**, and went down when the foes got weaker, so much of that is luck: 120 runs can be off by about 9 points either way. Left as it is, since the new boss fight (0.4.2) changes every number here.
- The Brigantine again wins less often than the free Sloop, the reason the Swivel Gun was doubled in 0.4.0. To be put right in the same pass.
- **Crab Nests are hardly ever sunk by the bot** (Jack: 0 of 67 in 12 unsinkable runs from leg 2, only 15 hurt), so these numbers hold their crabs but not their reward. Starting cannons aim at the nearer crab, so a nest wants cannons of level 4 or so, which sink one in 2 to 10 s.
- Since these runs, loot from a foe sunk on an island lies on the shore (TERR-8). It changes only a sunk nest or a gull caught over land.
- About a third of all runs sink on leg 2 (39 to 41 of 120), the most of any leg.
- Not checked: how the bomb rings and the crab nests feel to a person.

## 2026-12-22: three new foes, smoother turning, 4 buys a port, a stronger Swivel Gun (0.4.0)

By Corvin, the plain bot, `npm run playtest -- --setups caps --seeds 120 --passes play --hull <hull>`. Each column adds to the one before it, except the ghosts column, which was undone.

| Ship | 0.3.3 | + the foes | + turning and 4 buys | + weaker ghosts | **0.4.0**: first ghosts, stronger Swivel Gun | Target | Doubloons a run | Stuck runs |
|---|---|---|---|---|---|---|---|---|
| Sloop | 43% | 43% | 52% | 67% | **62%** (74 of 120) | 35% to 55% | 76 | 0 |
| Brigantine | 58% | 40% | 44% | 47% | **59%** (71) | 55% to 60% | 77 | 0 |
| Frigate | 64% | 60% | 68% | not run | **68%** (82) | 60% to 65% | 89 | 0 |

- **The Sloop and the Frigate are over their targets**, and the Sloop wins as often as the Brigantine. Left as it is for now: 120 runs can be off by about 9 points either way, and the new boss fight (0.4.2) changes every number here. To be put right in the balance pass, or sooner if people find it too easy. The owner, on 0.3.3, sank on leg 2.
- The Swivel Gun's share of the damage on the Brigantine went from 3.1% to 5.3%. The bot never aims the bow.
- With the ghosts at 35 hit points, 10 damage and fewer of them, the stronger gun gave 66%, 59% and 68%.
- Not checked: the swipe from an iPhone's edge (MOVE-12), and how turning feels under a thumb.

## 2026-12-22: seaweed, rocks and islands (0.3.3)

The bot (`npm run playtest -- --setups caps --seeds 120 --passes play --hull <hull>`), which steers round rocks and islands and mildly away from seaweed. Nothing was tuned: every ship is inside its target.

| Ship | Wins, 0.3.2 | Wins, 0.3.3 | Target | Doubloons a run | Stuck runs |
|---|---|---|---|---|---|
| Sloop | 54% | 43% (51 of 120) | 35% to 55% | 59 | 0 |
| Brigantine | 60% | 58% (70) | 55% to 60% | 74 | 0 |
| Frigate | 70% | 64% (77) | 60% to 65% | 84 | 0 |

- 120 runs a ship can be off by about 9 points either way, so "a little harder" is all this shows.
- The Frigate's stuck run (seed 539492) didn't come up this time. The seas are different now, so that doesn't mean the crowd problem is gone.
- `node tools/stall.js`: a ship that only flees still sinks, 339 s after the boss came at the latest; one no foe can hurt, by 521 s.
- Not checked: how the rocks and seaweed feel under a thumb. That needs a person on a phone.

## 2026-12-22: The boss's new anger (0.3.1)

By Corvin: `npm run playtest -- --setups caps --seeds 120 --passes play --hull <ship>`, the plain bot.

| Ship | Wins, 0.3.0 | Wins, 0.3.1 | With a volley every 2 s | Hull 2 s before sinking at the boss (mean, highest) | Biggest loss in any 0.5 s | Fights past 7:00 |
|---|---|---|---|---|---|---|
| Sloop | 64 (53%) | 65 (54%) | 66 | 26, 55 | 42 | 3 of 74 |
| Brigantine | 67 (56%) | 72 (60%) | 71 | 13, 31 | 30 | 6 of 77 |
| Frigate | 81 of 119 (68%) | 83 of 119 (70%) | 83 of 119 | 11, 11 | 15 | 0 of 85 |

- The 0.3.0 column is Jack's run of the released game on the same seeds. "Balance pass 2" below says 48%, 58% and 68%, because its runs were made before the chest drift went from 120 to 140.
- The one-hit sinkings are gone from these runs. The squall is reached now and then, and two ships still won in it.
- The Frigate with 160 hull and a volley every 2 s: 79 of 119 (66%). Not used.
- **Found, not fixed: a crowd can nearly stop the Frigate.** Seed 539492, leg 2: it sailed 9.7 px in one second at full steering, then sank; the playtest counts that as a stuck run (so 119). Foes may push a ship 1 px a tick (`crowd.maxPushPx`), 60 px a second, and the Frigate sails at 70. The live 0.3.0 does the same on that seed. Waiting for the owner's word.

## 2026-12-22: Playing the Content build (0.2.8 with balance pass 2), before 0.3.0

By Petrel. Played in Chromium with touch, sideways, at iPhone SE and iPhone 15 size (with the 15's notch and home bar). Screens were tapped for real; the sailing between them was speeded up with the bot's steering. Pictures are in `docs/shots/content-playtest/`.

**Verdict: fix the first two, then ship.** Four whole runs from the title (3 wins, 1 sinking), one more offline: no page errors, no dead buttons, no stuck screens, nothing asked of the internet.

### Fix before release

1. **The Wheel's odds list is covered up.** On every phone size the colour boxes lie over the first letters, so "Fair Wind" reads "ir Wind". Port, Tavern, Wheel of the Four Winds. The live 0.2.4 rule is fine; this came with the paint buttons in 0.2.8, which use the same CSS name (`.screen .swatch` in `web/styles.css`, min-width 44 px). Naming the new rules `#paints .swatch` fixes it (tried on a copy). `wheel-odds-se.png`
2. **An update can leave a phone on the old game until the next release.** If the browser still holds its own fresh copy of the old files, the service worker fills the new version's cache with them, and the phone then stays on the old game however often it is opened. Steps: serve 0.2.4 with `Cache-Control: max-age=600`, open it, swap in this build within 10 minutes, open four times: still 0.2.4, from a cache named 0.2.8. It needs a first visit or an update less than 10 minutes before a release, so it is rare, but a quick second release (0.3.0, then a fix) is just that case. The live 0.2.4 has the same code. GitHub Pages is known to send 10 minutes; I did not check our site. Fix: in `web/sw.js`, `cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))` (tried on a copy: it updates on the second visit).

New tests in `tests/e2e/phone.test.js` catch both. **Three of them fail until the fixes are in** (the Wheel at two sizes, the update with `max-age=600`); on a copy with both fixes that file passes 9 of 9.

### Fix soon

3. **A long boss fight ends in one or two hits, with no warning on screen.** Fort Barnacle's anger (BOSS-4) has no limit and nothing shows it. Seed 40595: hull 96 of 100 two seconds before sinking, 363 s into the fight; one touch did 149. Seed 88109: hull 168 of 180, 318 s in. Show the anger, or cap it (Skua's call). **Fixed in 0.3.1:** it gets angry once, with set limits, and the words and an angry face show it (BOSS-4, BOSS-6, BOSS-7).
4. **Picking sensibly wins far more than the bot's near-random picks.** Same steering, 0 ranks, Sloop, 16 seeds: 14 wins when the picks level up what is aboard and take the matching crew. The target of 35% to 55% is for the near-random bot. A person dodges differently, so watch the family's first runs before changing anything.
5. **On an iPhone SE, a kill count of 4 digits runs under the "Shipwright" heading** (leg 2's port), and just touches "Evolution!". `shipwright-kills-se.png`
6. **The storm and boss banners cover the top of the ship on an iPhone SE**, in a moment that needs steering. `storm-banner-se.png`, `boss-banner-se.png`

### Ideas

7. "The dockhands patched the hull (+0)" with a full hull: say the hull was sound.
8. The Brigantine and Frigate both say "Large target", though each is only 1 px wider than the "small" Sloop.

### Skua's questions

- **Starfall against level 8 Signal Flares: yes, better.** Each weapon alone, 6 seeds: 181 against 164 damage a second in leg 3's waves, and the boss sunk in 183 to 228 s against 380 to 595 s. On leg 2 they are level (90 and 87). The gold stars land on foes, so it also looks like an upgrade. `starfall-sunny.png`
- **Chests at 120 px/s: natural.** They glide in and speed up when near. 84 chests in 24 unsinkable bot runs were afloat 1.0 s (half of them), 2.0 s (nine in ten), 3.3 s at most. Two at once never happened. Three placed by hand came in one after the other, each with its own reveal and tap. `chest-drifting.png`
- **Swivel Gun: not worth picking. Ram Battery: only for a reckless player.** Weapon alone, leg 2 to 200 s, 5 seeds; "near-sinkings" is how often the hull fell to 25 and was refilled:

  | Damage a second (near-sinkings a run) | Bot | Bow at foes, backing off | Always charging |
  |---|---|---|---|
  | Swivel Gun, level 8 | 2 (0.2) | 5 (2.2) | 48 (134) |
  | Ram Battery | 3 (0) | 9 (1.2) | 85 (37) |
  | Deck Cannons, level 8 | 73 (0.6) | 76 (2.4) | 78 (111) |
  | Thunder Battery | 87 (0.6) | 88 (2.2) | 91 (41) |

  Foes chase, so to live you point the bow away from them. In whole runs the bow-first script won 4 of 16 in the Sloop and 6 of 16 in the Brigantine; plain steering with the same picks won 14 and 11. The script is not a person: a good player will do better than it.
- **Leg 3's waves: fair, not sudden.** 24 plain-bot Sloop runs: 5 sank in leg 3's waves (at 154 to 269 s). All 5 were already down to 31 hull or less 10 s before, worn down by several kinds of foe, enemy shots most often. 4 more sank at the boss, 2 of them suddenly (item 3). In this batch leg 2 sank more (6).
- **The Frigate: yes, too easy with every rank.** Sensible picks, 16 seeds: 16 wins with all ranks (15 with the bot's own picks), and in 9 of those 16 the hull never fell under 75% on legs 2 and 3. With some ranks (Planks 2, Gun Crew 2, the rest 1): 14. The Sloop with all ranks: 14. All ranks is a long way off for the family, so this can wait.

With 16 to 24 seeds, gaps of 3 or 4 wins can be luck.

### The rest

- **The live save is safe.** A save made by the live 0.2.4 game itself (its own code banked 1,000 doubloons, its own Shipyard sold 7 ranks) kept all 645 doubloons and every rank in this build. Refund All offers the right 355. Reload, buy the Brigantine, reload: 495 left, ranks and ship there.
- **Offline works:** with the server gone, a whole run through both ports to a win, banked and still there after a reload. After a release the first opening still shows the old game and the second the new one.
- **New weapons and looks read well** on all three seas in runs started with them (15 scenes, 3 weapons each): ropes, stars, flares, bolts, chains and boarders stand out, and the ship is easy to find. Weakest: Grapeshot's pellets and Swivel balls on the moonlit sea are small and dim. `crowd-moonlit.png`, `storm-parrot-dusk.png`
- **Most of the screen covered:** 32.7% at about 1:46 on leg 3, seed 40595, unsinkable, started on leg 3 (31.9% as the phone draws it). It is the busiest of 60 such starts and the new "busy" seed in `tests/e2e/phone.test.js`; the test now also fails if that screen stops being busy. `busiest-iphone15.png`
- **Speed, on this computer, not a phone:** 60 fps in that moment (slowest 1% of frames 18 ms) and with six evolved weapons against 240 foes. With the processor slowed 4 times: 20 and 28 fps. Chromium draws without a graphics chip here, so that is a warning to try it on the oldest phone, not a prediction.
- **Not checked:** a real iPhone or Safari, sound, how the thumb feels, and a person's play.
- `npm test` 400 of 400. `npm run simulate`: 0 stuck.

## 2026-12-22: Balance pass 2 (0.3.0)

Planned by Skua, run by Corvin with `npm run playtest`. 0 Shipyard ranks, no tavern, 0 stuck runs in every trial.

**One change at a time** (Sloop, play pass, 60 seeds; a gap under 8 wins can be luck):

| Trial | Wins | Sunk on leg 2 / 3 | Runs that evolved | Doubloons |
|---|---|---|---|---|
| 0.2.8 as built | 17 (28%) | 25 / 18 | 0 | 59 |
| `levelUp.ownedWeightMult` 3 | 19 | 23 / 18 | 2 | 61 |
| Softer legs 2 and 3 | 21 | 25 / 14 | 2 | 66 |
| Sea Serpent 300 hit points | 15 | 22 / 23 | 1 | 57 |
| All of these, a livelier middle of leg 1, weaker Thunder Battery and Starfall, evolve from level 6, chests that drift (40) and come with the storm | 27 (45%) | 17 / 16 | 24 | 78 |

No single change was enough; together they were.

**The final numbers** (play pass, 120 seeds; first row 60):

| Ship | Wins | Sunk on leg 2 / 3 | Runs that evolved | Unevolved runs that reached the boss | Doubloons | Worst coverage, leg 3; time at or over the cap |
|---|---|---|---|---|---|---|
| 0.2.8 Sloop, before | 17 (28%) | 25 / 18 | 0 | not counted | 59 | 35.3%; 1.3% |
| **Sloop** | **57 (48%)** | 22 / 41 | 42 (35%) | 25 of 38 won (66%) | 67 | 37.3%; 0.7% |
| **Brigantine** | **69 (58%)** | 26 / 25 | 59 (49%) | 17 of 30 won (57%) | 72 | 34.0%; 1.1% |
| **Frigate** | **82 (68%)** | 23 / 15 | 62 (52%) | 25 of 29 won (86%) | 87 | 36.2%; 0.4% |

- **All the Sloop's targets are met** (35% to 55% wins, 30% to 50% evolving, 50 to 70 doubloons). The Brigantine is in its aim (55% to 60%). The Frigate is a little over its own (60% to 65%), within luck at 120 seeds.
- **The recipe bot** (it goes for one evolution) won 44 of 60 and evolved in 43. That was one step before the final numbers (Sea Serpent 15 gold, Starfall stronger), so take it as close, not exact.
- **Boss time in wins, started evolved** (24 seeds): Thunder Battery 58 s, Starfall 70 s, Tide-Taker Line 80 s. With the final numbers the rest of the ship is stronger too, so these don't compare with the 0.2.7 table.
- **Evolving still helps a lot** (76% of evolved Sloop runs won), but part of that is that longer runs evolve more.
- **After these runs** the chest drift went from 120 to 140, so that no fully upgraded ship can outrun a chest. The runs were not repeated for it.
- **Not judged:** the Swivel Gun and Ram Battery (the bot never aims the bow), and any of it on a real phone.

## 2026-12-22: The three hulls (0.2.8)

By Tern, with the build. Ran `npm run playtest -- --seeds 60 --setups caps --hull <hull>` for each hull: the same 60 seeds, each a whole run twice (a play pass and an unsinkable cover pass), 360 runs in all, 0 Shipyard ranks, no tavern. The build has the six new weapons and four new crew, but not the seven new evolutions. Nothing was tuned.

| Play pass, 60 seeds | Wins | Sunk on leg 1 / 2 / 3 | Level at 1:00 / end of leg 1 / at the boss | Boss fight, in wins | Worst coverage, leg 3 | Doubloons (mean) | Stuck |
|---|---|---|---|---|---|---|---|
| Sloop | 17 (28%) | 0 / 25 / 18 | 6.0 / 14.1 / 26.8 | 206 s | 35.3% | 59 | 0 |
| Brigantine | 16 (27%) | 0 / 23 / 21 | 6.0 / 14.3 / 28.1 | 179 s | 33.0% | 63 | 0 |
| Frigate | 14 (23%) | 0 / 30 / 16 | 7.1 / 15.4 / 31.5 | 143 s | 34.2% | 64 | 0 |

- **The hulls are level for the bot:** 17, 16 and 14 wins. With 60 runs, a gap of under about 8 wins is luck, so none of them can be called better. The bought hulls are a choice, not a step up in wins; whether 150 and 350 doubloons should buy more than that is for Skua and the owner.
- **All three are under the 35% to 55% target.** The Sloop's 28% is not the hulls' doing: 0.2.4 won 44%, and the bigger card pool since then thins out the bot's picks (Skua's trial saw the same, 19 of 60). The new evolutions are still to come.
- **The Frigate levels fastest and sinks the boss fastest, but sinks most often on leg 2** (30 of 60).
- **Stuck runs: 0 of 360.** The least sailing in any 1 s was 13.9 px (Frigate, leg 3).

## 2026-12-22: The seven new evolutions (0.2.7)

**The main finding: the bot almost never sees an evolution. It evolved something in 1 of 120 runs, and only 7 of the 120 ended with a weapon at level 8.** An evolution needs a level 8 weapon, its crew member and a chest on leg 2 or 3, all at once. Two things stop it:

1. **Hardly any chests are opened after leg 1.** Sixty of the same seeds, counted closely:

   | Leg | Elites that came | Sunk by the ship | Chests opened |
   |---|---|---|---|
   | 1 (too early to evolve) | 120 | 96 | 38 |
   | 2 | 111 | 48 | 12 |
   | 3 | 68 | 54 | 33 |

   On leg 2 more than half the elites are never sunk (400 hit points × 2.4), and three in four of the chests they do drop are never picked up. The bot only goes for a pickup within 160 px, and the Storm Front pulls in gems, coins and packs but not chests (STORM-2). Over all 120 runs, 62 never opened a chest on leg 2 or 3.
2. **The upgrades are spread too thin.** A run ends at level 27 on average, so it gets about 26 cards and 5 or 6 buys in port. The bot fills almost every slot (5.9 weapons, 5.9 crew) and ends with 18.8 weapon levels in all, about 3 a weapon. One weapon at level 8 takes 7 picks of the same card. The best weapon aboard was level 4.4 on average when a leg 2 chest opened, and 5.3 for a leg 3 chest.

**Is it only the bot's picking? Partly.** A side test on the same 120 seeds used a bot that always raises one recipe weapon and takes its crew member (few other weapons). A full recipe was ready in 26 runs, and **12 of 120 evolved**. It won about as often (29). In 11 of the 26 the recipe was first ready in a storm, just after the leg's last elite. Most of the runs that aim for an evolution still miss it.

**`evo.minLeg` (2) is not what holds it back.** Neither bot opened a leg 1 chest with a full recipe ready. The elite times matter more: leg 2's come at 120 and 200 s, so a recipe finished late in leg 2 waits for leg 3, whose elites come at 70 and 200 s.

For the balance pass, the levers this points at: chests that come to the ship (or in with the storm), elite hit points on legs 2 and 3, when elites come, and how strongly cards favour what is aboard (`levelUp.ownedWeightMult`). Nothing was tuned.

### Whole runs

By Tern, with the build. `npm run playtest -- --seeds 120 --setups caps`: 120 seeds, each a play pass and an unsinkable cover pass (240 runs), 0 Shipyard ranks, no tavern.

| Play pass, 120 seeds | Wins | Sunk on leg 1 / 2 / 3 | Level, end of leg 2 / at the boss | Worst coverage, leg 1 / 2 / 3 | Doubloons | Stuck |
|---|---|---|---|---|---|---|
| 0.2.6 | 29 (24%) | 0 / 47 / 44 | 21.1 / 26.9 | 27.1% / 30.7% / 35.8% | 58 | 0 |
| **0.2.7** | **28 (23%)** | **0 / 47 / 45** | **21.1 / 26.8** | **27.1% / 30.7% / 35.8%** | **57** | **0** |

- **Almost the same runs as 0.2.6**, as expected when only one run evolves. Wins stay under the 35% to 55% target.
- **Unsinkable pass:** worst coverage 25.8%, 32.3% and 40.6% by leg. Lull misses (CAP-7): 210, as before.
- **Boss fight:** 239 s on average, 205 s in wins.

### Boss time, started already evolved

`npm run playtest -- --seeds 24 --setups caps --evolved all`: 24 seeds for each evolution, whole runs from leg 1, 432 runs, 0 stuck. The ship starts with the evolution, its crew member at level 1 and the usual Deck Cannons at level 1 (Thunder Battery takes their place). **Such a ship is evolved two legs earlier than a real one can be, so the win rates are far too high. Only compare them with each other.** The share is the evolution's part of an unsinkable run's damage.

| Started with | Wins of 24 | Boss fight in wins: mean (range) | Unsinkable: mean (range) | Share |
|---|---|---|---|---|
| Thunder Battery (old) | 22 | 63 s (35 to 96) | 62 s (33 to 104) | 63% |
| **Starfall** | 21 | **66 s (39 to 111)** | 72 s (42 to 108) | 66% |
| Tide-Taker Line | 20 | 104 s (55 to 187) | 115 s (49 to 199) | 58% |
| Blackpowder Wake (old) | 15 | 108 s (62 to 170) | 126 s (64 to 182) | 28% |
| Mast Breaker | 15 | 115 s (50 to 210) | 140 s (47 to 214) | 41% |
| Storm Parrot | 16 | 125 s (67 to 217) | 125 s (56 to 247) | 23% |
| Scrap Storm | 21 | 141 s (43 to 252) | 165 s (66 to 322) | 33% |
| Boarding Party | 19 | 163 s (40 to 285) | 168 s (70 to 294) | 28% |
| Ram Battery | 19 | 202 s (82 to 329) | 225 s (91 to 344) | 8% |
| Nothing evolved (same 24 seeds) | 8 | 188 s | 298 s (133 to 445) | |

- **Starfall is the only new one as fast as Thunder Battery** (54 to 90 s in the 0.1.9 report, 35 to 96 s here). Whatever is done to one should be weighed for the other.
- **Ram Battery does little for the bot**, which keeps away from foes and never aims the bow. Judge it with people, like the Swivel Gun.
- With 24 seeds each, gaps of 20 s or so in the boss time can be luck.

### Sim time a frame

Leg 3's foes held at a fixed number, unsinkable bot, 60 s each, on this computer (other work was running, so these are on the high side). A frame has 16.7 ms.

| Weapons | 240 foes: mean, slowest 1% | 600 foes: mean, slowest 1% |
|---|---|---|
| Deck Cannons level 8 | 0.34, 0.56 ms | 0.57, 0.81 ms |
| All six new weapons, level 8 | 0.31, 0.58 ms | 0.61, 1.06 ms |
| Starfall, Mast Breaker, Scrap Storm, Tide-Taker, Boarding Party, Storm Parrot | 0.37, 0.66 ms | 0.68, 1.10 ms |
| Starfall, Mast Breaker, Scrap Storm, Tide-Taker, Thunder Battery, Blackpowder Wake | 0.36, 0.51 ms | 0.65, 1.17 ms |

In the browser, six evolved weapons ran at 60 fps with 240 and 600 foes. This is a computer, not a phone.

## 2026-12-22: The six new weapons and four new crew (0.2.6)

By Tern, with the build. Ran `npm run playtest -- --seeds 120 --setups caps`: 120 seeds, each a whole run twice (a play pass and an unsinkable cover pass), 240 runs, 0 Shipyard ranks, no tavern. Nothing was tuned.

| Play pass, 120 seeds | Wins | Sunk on leg 1 / 2 / 3 | Level, end of leg 2 / at the boss | Worst coverage, leg 1 / 2 / 3 | Doubloons | Stuck |
|---|---|---|---|---|---|---|
| 0.2.4 | 53 (44%) | 0 / 33 / 34 | 21.0 / 28.7 | not listed / 29.1% / 42.8% | 70 | 0 |
| **0.2.6** | **29 (24%)** | **0 / 47 / 44** | **21.1 / 26.9** | **27.1% / 30.7% / 35.8%** | **58** | **0** |

- **The bot wins much less: 24%, under the 35% to 55% target.** The levels are about the same, so the likely cause is the one Skua expected: 10 weapons and 12 crew spread the picks thinner, and the average weapon ends at about level 3. For the balance pass.
- **Where it sank:** 47 in leg 2's waves, 18 in leg 3's waves, 26 at the boss. Boss fight 237 s on average (202 s in wins).
- **Unsinkable pass:** worst coverage 25.8%, 32.3% and 40.6% by leg. Leg 3 is at or over 25% for 1.2% of the time (1.4% in play); the longest spell is 3.8 s.
- **CAP-7 lull misses:** 210 (102 in play, 108 unsinkable); 0.2.4 had 170.
- **Stuck runs: 0 of 240.** The least sailing in any 1 s was 14.4 px (0.2.4: 22.9; stuck is under 10).

**Each weapon.** "Carried" is aboard when the run ended, with that weapon's share of the run's damage. Win rates rest on 55 to 73 runs each, so gaps of up to about 10 points can be luck. "Alone" is a rough side test: the weapon by itself at level 8 on an unsinkable ship through leg 2's sea phase, 6 seeds, no other upgrades.

| Weapon | Runs carried | Wins when carried | Share of the damage (lowest to highest) | Alone: damage a second |
|---|---|---|---|---|
| Swivel Gun | 64 | 15 (23%) | 1.8% (0.4% to 4.2%) | 2 (112 when steered at foes) |
| Grapeshot | 57 | 18 (32%) | 10.0% (5.0% to 37.3%) | 28 |
| Chain Shot | 55 | 12 (22%) | 18.4% (7.5% to 44.5%) | 97 |
| Harpoon Line | 65 | 18 (28%) | 19.2% (8.6% to 45.7%) | 58 |
| Boarding Crew | 67 | 13 (19%) | 11.3% (4.4% to 34.6%) | 29 |
| Signal Flares | 70 | 18 (26%) | 26.2% (8.2% to 64.7%) | 125 |
| Deck Cannons (old) | 120 | 29 (24%) | 23.8% | 82 |
| Powder Kegs (old) | 73 | 16 (22%) | 14.8% | 93 |
| Parrot (old) | 70 | 14 (20%) | 2.3% | 11 |
| Mortar (old) | 69 | 21 (30%) | 34.5% | 117 |

- **The Swivel Gun is useless to the bot, and that says more about the bot than the gun.** The bot steers away from foes, so the bow never points at them. Steered at the nearest foe it did 112 a second, more than the Deck Cannons steered the same way (97). So the bot's picks of it are wasted, and the win rate above is probably a little low for a player who aims. Judge this gun with people, or with a bot that aims.
- **Signal Flares is the strongest new weapon**, close to the Mortar, and needs no aiming at all. Worth a look, not a runaway: runs with it win about as often as the rest.
- **Boarding Crew and Grapeshot are the weakest of the rest** in damage. Grapeshot also suffers from a bot that keeps its distance.
- **The Parrot (an old weapon) is the weakest weapon of all** apart from the Swivel Gun in the bot's hands.
- No new weapon is far too strong.

## 2026-12-22: Legs 2 and 3 (0.2.4)

By Tern, with the build. Ran `npm run playtest -- --seeds 120 --setups caps`: 120 seeds, each a whole run twice (a play pass and an unsinkable cover pass), 240 runs, 0 Shipyard ranks, no tavern. Nothing was tuned.

| Play pass, 120 seeds | Wins | Sunk on leg 1 / 2 / 3 | Level, end of leg 2 / at the boss | Worst coverage, leg 2 / leg 3 | Doubloons | Stuck |
|---|---|---|---|---|---|---|
| 0.2.0 (from Skua's trial notes) | 67 (56%) | 0 / 20 / 33 | 21.5 / 28.7 | 33.2% / 35.3% | 74 | 0 |
| Skua's trial of these tables | 52 (43%) | 0 / 25 / 43 | 21.2 / 28.4 | 30.6% / 33.8% | 73 | 0 |
| **0.2.4, as built** | **53 (44%)** | **0 / 33 / 34** | **21.0 / 28.7** | **29.1% / 42.8%** | **70** | **0** |

- **Wins match the trial** and sit inside the 35% to 55% target. More runs sink on leg 2 than in the trial (33 against 25) and fewer on leg 3 (34 against 43). With 120 runs a gap that size can be luck.
- **Where it sank:** 32 in leg 2's waves, 1 in its storm, 20 in leg 3's waves, 14 at the boss. Boss fight 180 s on average (167 s in wins).
- **Coverage, for the balance pass:** leg 3's worst moment is higher than the trial's: 42.8% in play (seed 24757, 210.8 s) and 44.0% unsinkable (seed 222732, 268.0 s). These are short spikes. Leg 3 is at or over 25% for 0.8% of the time, the longest spell is 4.1 s, and half of all leg 3 runs never pass about 29%. In the 268 s one, 42% of the covered area was foes that sailed into view after the cap had already stopped new spawns.
- **Unsinkable pass:** worst coverage 26.9%, 30.4% and 44.0% by leg.
- **CAP-7 lull misses:** 170 (78 in play, 92 unsinkable), mostly at 180 s and 240 s on legs 2 and 3, as before.
- **Stuck runs: 0 of 240.** The least sailing in any 1 s was 22.9 px, so no crowd or swarm held the ship still.

## 2026-12-21: Slice playtest (0.1.9)

Ran: `npm run playtest -- --seeds 120 --setups caps` (120 seeds, each a whole run twice: a play pass and an unsinkable cover pass, so 240 runs through all three legs, both Storm Fronts, both ports and Fort Barnacle; caps on as in the data); `npm run test:e2e` with the new slice walk (`tests/e2e/slice.test.js`: one real run through every slice screen in sideways Chromium at iPhone SE 667 × 375, iPhone 15 852 × 393 and iPhone 15 Pro Max 932 × 430, the iPhone notch and home bar set as safe areas, 59 px each side and 21 px at the bottom; the SE has none); and the new saves test. Screenshots of each screen (iPhone 15, 2×): `art/review/shots/slice-*.png`, made with `SHOTS=1 npm run test:e2e`; I looked at every one.

### Blocks 0.2.0: none of the hard kind
No crash, no stuck run, no screen you can't use, and saves work: 0 stuck runs in 240, no page or console errors on any screen at any size, every button at least 44 px.

**But two layout problems break hard rule 7 (safe areas on both sides) and keep `npm run test:e2e` red (7 of 9 pass) until they're fixed.** Both are small fixes, for Tern or Heron. I'd fix them before 0.2.0; that's Corvin's call.

1. **The Shipwright reaches under the notch on an iPhone 15.** The four offer cards are 190 px wide each, so the row is 796 px, but the safe width is 734 (852 − 2 × 59). The first card starts at 34 px and the last ends at 818 px (the safe area runs from 59 to 793). The first Buy button (48 to 150 px), the last Lock button (748 to 804 px) and leg 2's Mortar text ("Lobs shells at the farthest foe", to 798 px) are inside the safe area. On a real iPhone 15 the Dynamic Island is about 11 to 48 px from the edge, so it sits right on the first card's border and next to "Buy". Every button can still be tapped. The SE (no notch) and the Pro Max (wider) fit.
   - Steps: `?seed=1000`, Set sail, reach the first port, tap Shipwright, iPhone 15 sideways (`slice-shipwright.png`).
   - Fix idea: let the offer cards shrink to the safe width (for example `flex: 1 1 0; min-width: 0` on `#shop .offer`).
2. **The Port Buoy arrow's tip goes about 3 px into the safe area on 3× phones** (iPhone 15 and 15 Pro Max at their real 3×). STORM-8 puts the arrow's centre `hud.buoyArrowInsetPx` (16 CSS px) inside the safe edge. At 3× the game draws 7 device px per game px, so the 15-px arrow is 35 CSS px wide, and half of it (17.5 px) is more than 16. Pro Max, buoy to the right: the arrow spans 841 to 876 px, and the safe edge is at 873. At 2× it just fits. In a screenshot the tip touches the safe edge, which is still well clear of the island itself.
   - Steps: Pro Max 932 × 430 at 3×, the Storm Front with the Port Buoy off to the right.
   - Fix idea: inset the arrow by its drawn half-size as well as `buoyArrowInsetPx` (`web/js/render.js` or `hud.js`), or Skua raises the inset to 20.

### After 0.2.0 (balance and polish)
3. **Thunder Battery makes the boss easy.** In the 4 play runs that reached Fort Barnacle with it, the boss sank in 54 to 90 s (mean 68 s) against 177 s for all wins, and all 4 won (seeds 1000, 56433, 270246, 468221). In the cover pass it took 47 to 54 s. It's rare: only 9 of 120 runs evolve anything, because chests evolve only from leg 2. Blackpowder Wake reached the boss once (80 s). For Skua: keep it as the big reward, or tone it down.
4. **The bot wins a little more than the target:** 67 of 120 (56%) against Skua's 35% to 55%. With 120 runs, that's at the edge of luck.
5. **Doubloons and first-port gold run high.** Doubloons: 74 a run on average (median 87; 17 to 126 for 8 runs in 10), against a target of 30 to 60. Gold at the first port: 117 on average (median 120; 46 to 176 for 8 in 10; 49 of 120 runs inside 100 to 150), against a target of 100 to 150. For Skua.
6. **Leg 3's worst coverage comes when the boss arrives.** Worst: 38.1% (seed 491978, leg 3, 272.4 s, unsinkable) and 35.3% in play (seed 911685, 291.8 s). Both are in the boss phase, where the boss and its escorts cover 17% to 19% of the screen. Leg 3 is at or over 25% for 0.4% (play) to 0.6% (unsinkable) of the time; the longest spell is 5.0 s (seed 713710, 640 s into a long unsinkable boss fight).
7. **The banner shows through the pause screen.** A Storm Front or Fort Barnacle banner opened in its 3 s stays above the sea under any screen, and its clock stops while paused, so "Paused" sits on the banner's lower edge (`slice-pause.png`). For Heron: hide the banner while a screen is open.
8. **CAP-7 lull misses: 172 of 2,800 lull ends** (play 89 of 1,360, unsinkable 83 of 1,440), mostly at 180 s and 240 s on legs 2 and 3. A miss is usually 12% to 14%. Worst: 24.5% (seed 626601, leg 3, 240 s, unsinkable) and 22.4% in play (seed 143542, leg 3, 240 s).
9. **Leg 1 is very gentle for the bot:** it loses 10 hull a minute, never sinks there, and 119 of 120 runs had a minute or more without a hit; seed 365274 wasn't hit for the whole leg (274.7 s). That's by design (Skua's targets), but a player may find leg 1 slow. The pace is 6.0 at 1:00 (8 runs were only at level 4) and 13.3 at the end of leg 1 (target 15; 29 of 120 reach it).

### Runaway builds: none
- No win stops taking damage. The longest finish without losing hull is 127 s (seed 887928), and the median is 25 s.
- The longest spell on leg 3 without losing hull is 211 s (seed 32676, a weak Deck Cannons build that did 94% of its damage with the cannon). That run then sank at the boss after 302 s, when the enrage (BOSS-4) caught it.
- Apart from Thunder Battery, no weapon or crew stands out. Of the runs that reach the boss carrying a given item, 84% to 93% win, against 87% of all runs that reach the boss. Where the Mortar is carried, it does 49% of the damage.

### Numbers (120 seeds, caps on)
| | Play pass | Unsinkable pass |
|---|---|---|
| Wins | 67 of 120 (56%) | 120 of 120 |
| Sunk on leg 1 / 2 / 3 | 0 / 20 / 33 | - |
| of leg 2: in waves / in the storm | 18 / 2 (seeds 159380 and 927523, at 4:30 and 4:31) | - |
| of leg 3: in waves / at the boss | 23 / 10 (2 within 4 s of the boss's arrival: seeds 816657 and 872090) | - |
| Level at 1:00 / end of leg 1 / end of leg 2 / at the boss | 6.0 / 13.3 / 21.5 / 28.7 | 6.1 / 13.1 / 19.8 / 25.5 |
| Worst coverage leg 1 | 28.7% (seed 294003, 257.9 s) | 26.9% (seed 222732, 256.8 s) |
| Worst coverage leg 2 | 33.2% (seed 198975, 265.1 s) | 30.6% (seed 571168, 184.1 s) |
| Worst coverage leg 3 | 35.3% (seed 911685, 291.8 s) | 38.1% (seed 491978, 272.4 s) |
| Boss fight | 186 s mean, 77 fights; wins 177 s mean, median 181 s, 108 to 253 s for 8 in 10 (54 to 313 s) | 243 s mean (47 to 554 s) |
| Doubloons a run | 74 mean (wins 109, losses 29) | 86 mean |
| Stuck runs | 0 | 0 |

- Stuck runs: none in 240. That means no exception, no NaN, no full pool, no foes over the cap, no picker, reveal or port without its contents, and every run ended in Victory or sinking. The least the ship sailed in any 1 s was 16.0 px (seed 56433, leg 3, unsinkable); full speed is 80.

### Phones and saves
- **Slice walk** (per screen: no errors, 44 px buttons, every text, icon, button, card, chip and bar inside the safe areas, no text cut off by its card, button or chip, no two texts overlapping):
  - **iPhone SE:** every screen passes.
  - **iPhone 15:** everything passes except the Shipwright (problem 1).
  - **iPhone 15 Pro Max:** everything passes except the buoy arrow (problem 2).
  - Screens covered: at sea, the level-up picker, a chest reveal, the Storm Front banner with the HUD, the Port Buoy arrow pointing to each notch side, both ports, the Shipwright (with an offer locked) after legs 1 and 2, the Fort Barnacle banner and boss bar, pause during the boss fight, the boss bar alone, and Victory with the results.
  - The text checks measure each line's real glyph box. I checked that they catch overlaps, clipping and small buttons by breaking the picker on purpose.
- **Saves: pass.**
  - A real run (seed 4242, 200 s of leg 1, then Quit) banks exactly floor(gold ÷ 10) and shows "+N" on the results.
  - The bank is still there after a reload, and the bank and a new run load offline after the first visit.
  - A `?god=1` run that earns gold says "test run, not banked" and leaves the bank as it was.
- `npm run check:browser` passes: 60 fps with 300 and 600 foes, in software drawing.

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
