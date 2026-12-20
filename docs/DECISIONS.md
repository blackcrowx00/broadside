# Decisions

Newest first. Each entry: date, decision, reason.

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
- **Floating thumb pad.** It appears wherever the thumb touches, anywhere on screen, drawn on top of everything; Reason: owner's description of how it should feel. (Lab design adds: a tap on Pause still pauses.)
- **Computers: arrow keys now, a plugged-in controller in a later build.** Reason: owner's note. (Lab design adds WASD.)
- **Gambling with in-game gold only**, odds shown, plays capped, nothing to buy. Reason: Lab design and studio choice for a family game (not an owner decision; the owner hasn't objected).
- **Original game.** PokéSurvivor was studied for how it works, never copied (its code license is noncommercial). Reason: studio rule.

## Where the Lab work lives (`blackcrowx00/crows-nest-hq`)
- Design research: `lab/pitches/pirate-roguelike-design.md`
- Tech design and build plan: `lab/pitches/pirate-roguelike-tech.md`
- Visual pitch page: `lab/pitches/pirate-roguelike-pitch/`
- Playable prototype (our own code): `lab/prototypes/pirate-roguelike/`
- Mockups and pixel-art style options: `lab/mockups/pirate-roguelike/`, `lab/mockups/pirate-pixel-art/`
