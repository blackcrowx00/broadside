# The Schooner, the Bomb Ketch and ship levels (rules draft for 0.4.5, not built yet)

Skua and Corvin, 2026-12-23. The owner ticked all three on the ideas page, which showed these prices and starting guns. It moves into `docs/RULES.md` when it is built. Every number is a starting value for bot runs to settle.

## Two ships
| Ship | Price | Hull | Speed | Turning | Radius | Starts with | Special |
|---|---|---|---|---|---|---|---|
| Schooner | 250 | 80 | 90 (the fastest) | 360°/s | 8 | Harpoon Line, level 1 | Picks up from 30% further away |
| Bomb Ketch | 400 | 130 | 72 | 300°/s | 9 | Mortar and Powder Kegs, level 1 | Explosions are 25% bigger |

- **HULL-7** A ship can have a special: crew-style effects (CREW-2) that always apply while sailing it. The three older ships have none until level 5.
- **HULL-8** Both follow HULL-1 to HULL-6: bought once, kept for good, drawn from every heading, painted for free, and shown on the Ships screen, which must still fit an iPhone SE with five ships.
- **HULL-9** Neither ship has Deck Cannons at the start. They still turn up on level-up cards, like any gun. Data check: each ship's starting guns alone sink the first minute's foes in bot runs about as well as the Sloop's.

## Ship levels
- **SHIP-1** Every ship, the free Sloop too, has levels 0 to 5, bought with doubloons on the Ships screen. A level counts only while sailing that ship.
- **SHIP-2** Prices are 60, 120, 180, 240 and 300: 900 for a whole ship, about 9 runs at today's 100 a run.
- **SHIP-3** Levels 1 to 4 are the same for every ship: +10 hull, +3% speed, +5% damage, +10 hull. They add to Shipyard ranks.
- **SHIP-4** Level 5 makes the ship's special stronger, or gives it one:
  - Sloop: one more reroll on level-up cards each run.
  - Brigantine: the Swivel Gun starts at level 2.
  - Frigate: the Deck Cannons start at level 3.
  - Schooner: picks up from 50% further away, not 30%.
  - Bomb Ketch: explosions are 40% bigger, not 25%.
- **SHIP-5** Refund All gives back what was paid for levels too, as the ideas page said. The ships themselves stay owned (HULL-5).
- **SHIP-6** The save keeps each ship's level and what was paid for it. Older saves move over with every ship at level 0, and lose nothing.
- **SHIP-7** Results show the ship's level by its name, and a replay needs it too (HULL-6).

## With the same update (Jack's notes on 0.4.4)
- A test address with a word like `constructor` for the boss must be ignored, not crash the game.
- "It rams!" shows as soon as the Ghost Admiral's lane does.
- Tests: warnings are gone after the arena; the ring holds a ship pushed by a whirlpool boss, and the bosses themselves; odd boss names.

## For the owner
- **Should the sea get harder for a levelled-up ship?** Corvin's pick: no. The levels are the reward for the grind, and a harder mode can come later if the game gets too easy.
