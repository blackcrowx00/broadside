# Decisions

Newest first. Each entry: date, decision, reason.

## 2026-12-20
- **Cannons fire all around the ship, not only from the sides** (the owner's preference: "I prefer all sides I think"; Skua to confirm in the rules). Steering becomes dodging and positioning rather than aiming. The Lab demo already plays this way. Reason: owner's call after playing the demo and reading the pitch.
- **Waves must never bury the screen.** In the demo the screen filled with enemies; that demo ramped to 900 on purpose as a speed test. The real game caps how many enemies are on screen and how much of the screen they cover, with breathing gaps between surges. Skua sets the limits in `data/`; Petrel measures screen coverage in every playtest. Reason: owner's playtest note.
- **Name: "Broadside" is a working title.** The owner doesn't love it, and with all-around cannons it fits less. A name search and a check for similar existing games is running in the Lab. Reason: owner asked.
- **Greenlit, with its own room and repo.** Team: Skua, Heron, Tern, Petrel. Reason: owner's call after the pitches, demo and art options.
- **Pixel art, style A "Sunny Tropics"** as the base; B "Moonlit Curse" and D "Dusk Squall" could be used for different levels. The owner liked the Lab concept but wants much better pixel art: Heron's first job. Reason: owner's call.

## 2026-12-18
- **Solo game.** One player, one ship. Reason: owner's call.
- **Sideways only on phones.** Held upright, the game asks you to turn the phone. Reason: owner's call; PokéSurvivor plays this way and it works.
- **Floating thumb pad.** It appears wherever the thumb touches, anywhere on screen, drawn on top of everything; a tap on Pause still pauses. Reason: owner's description of how it should feel.
- **Computers: arrow keys and WASD now, gamepad in a later build.** Reason: owner's note.
- **Gambling with in-game gold only**, odds shown, plays capped, nothing to buy. Reason: family game.
- **Original game.** PokéSurvivor was studied for how it works, never copied (its code license is noncommercial). Reason: studio rule.

## Where the Lab work lives (`blackcrowx00/crows-nest-hq`)
- Design research: `lab/pitches/pirate-roguelike-design.md`
- Tech design and build plan: `lab/pitches/pirate-roguelike-tech.md`
- Visual pitch page: `lab/pitches/pirate-roguelike-pitch/`
- Playable prototype (our own code): `lab/prototypes/pirate-roguelike/`
- Mockups and pixel-art style options: `lab/mockups/pirate-roguelike/`, `lab/mockups/pirate-pixel-art/`
