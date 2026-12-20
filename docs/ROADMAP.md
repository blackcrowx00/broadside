# Roadmap

## Phase 1: foundations (current)
- [x] Team hired (broadside #1, merged 2026-12-20).
- [x] Heron: art pass 1, a much better Sunny Tropics sprite set (ship with turning angles, enemies, boss, pickups, tiles), shown on a page the owner can open next to the Lab concept.
  - Art pass 1 drawn 2026-12-20: palettes and sprites in `web/art/`, review page at `art/review/index.html` (serve the repo, then open it), notes in `art/README.md`. Jack approved (broadside #3). Pass 2 list: cleaner diagonal ship views, less smoke over the player in crowds, owner feedback.
  - Art pass 2 drawn 2026-12-20 (owner's review notes): 360 × 165 view on the review page, three player ship classes in 16 directions with upgrade parts and sail/trim colours, seven new enemies (squid, crab, mermaid, pirate sloop, sea horse, whale, harmless tuna), health pack, port buoy and off-screen arrow, Fort Barnacle redrawn as one creature, smaller smoke. Jack approved (broadside #5). Pass 3 list in `art/README.md`.
- [x] Skua: `docs/RULES.md` v1: the run (three legs, ports), cannons all around, level-ups, wave and screen-coverage limits, gold and doubloons.
  - 2026-12-20: owner's 8 answers written in (3 cards with Lucky Doubloon rerolls, caps agreed and growing by leg, all-around cannons, buoy arrow, wider 360 × 165 view, 7 new foe types and health packs); the last open item (ship variants) answered the same day (broadside #4). Jack approved (broadside #2).
- [ ] Tern: bring the Lab prototype in as the start of `web/engine/` and `web/js/`, set up `npm test` and `npm run simulate`, and the offline web app shell (service worker and version).
- [ ] Petrel: a playtest check for screen coverage and stuck runs.
- [ ] Name: parked; "Broadside" stays the working title for now (owner, 2026-12-20). The Lab's name list is in crows-nest-hq.

## Later phases (from the Lab build plan)
- Vertical slice: one full sea leg with real art, a port and a boss.
- After the vertical slice: ship upgrades (hull classes bought with doubloons, looks that change as upgrades stack, free paint and flags). Owner, 2026-12-20.
- Content: three legs, the full weapon and crew lists, the tavern games, meta upgrades.
- Polish: sound, animation, gamepad, Home Screen install, real-iPhone performance checks.
