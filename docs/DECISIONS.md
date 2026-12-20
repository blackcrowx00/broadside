# Decisions

Newest first. Each entry: date, decision, reason.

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
