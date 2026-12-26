# CLAUDE.md

Broadside (working title): a solo, sideways pirate survivors-style roguelike for the family's phones. Your ship sails through waves of enemies while its cannons fire on their own; level up, pick upgrades, stop in port between sea legs. Pixel art. Free, offline, no ads, nothing to buy. An original game: never copy another game's code, art, names or levels.

**Before any task: read `docs/DECISIONS.md` and `docs/ROADMAP.md`, and `docs/RULES.md` once it exists.** The Lab research this game grew from is in `blackcrowx00/crows-nest-hq`, under `lab/` (paths are in `docs/DECISIONS.md`).

## Stack
- Plain JavaScript ES modules, Canvas 2D, no framework and no build step. Served as-is from GitHub Pages as an offline web app (PWA), added to the Home Screen.
- Tests: `node:test`. Browser checks: Playwright (dev dependency only, pinned to the preinstalled version).
- No runtime dependencies. Any new dependency needs a `docs/DECISIONS.md` entry first.

## Layout (target, from the Lab tech plan)
Only `web/` is served to players (GitHub Pages deploys that folder). Everything else stays in the repo.
- `web/`: the game: `index.html`, `styles.css`, `manifest.webmanifest`, `sw.js`, `version.js`
- `web/engine/`: the pure simulation core (no DOM, timers, `Math.random`, `Date`, network or storage)
- `web/data/`: every number: weapons, crew, enemies, waves, XP curve, tavern odds, as `.js` modules of plain JSON-shaped data
- `web/art/`: palettes, sprites and fonts the game loads
- `web/js/`: browser side: game loop, rendering, input (thumb pad, keyboard, gamepad), screens, audio, saves
- `art/`: art work files and owner review pages (not shipped)
- `tools/`: dev scripts (local server, bot simulation)
- `tests/unit/`, `tests/e2e/`
- `docs/`: decisions, roadmap, rules, playtest reports

## Commands (to be set up by Tern; keep them working once they exist)
- `npm ci`, `npm test`, `npm run simulate`, `npm start`

## Hard rules
1. The simulation is pure and seeded: a fixed-timestep `step(state, input)`, so the same seed and inputs give the same run (a test checks). Randomness only from the seeded generator.
2. `web/engine/` runs unchanged in Node and Safari: relative imports ending in `.js`, no package or `node:` imports.
3. Nothing hard-coded: numbers live in `web/data/`.
4. Works with no internet: no CDN, web fonts, remote images or analytics; relative URLs only. A test fails on any `http(s)://` in `web/`, except the three Firebase addresses in `web/js/cloud.js` for the optional accounts (the owner, 2026-12-26), which must never hold up play.
5. Every rule in `docs/RULES.md` has an ID and a test whose name includes it. Write the test first.
6. Don't change rules, decisions or data defaults the owner set without asking.
7. Phone first, sideways only: tap targets of at least 44px, no hover-only controls, safe areas on both sides.
8. Gambling uses in-game gold only: odds shown, plays capped, nothing purchasable, ever.
9. A change is done when `npm test` and `npm run simulate` pass. Never delete, skip or weaken a test to get there.
10. Stay inside the current roadmap phase; ask before starting the next one.
11. The service worker pre-caches every file under `web/` (a test checks the list). Every release bumps the version in `package.json`, `web/version.js` and `web/sw.js`.

## End of every session
- Update `docs/ROADMAP.md` and add decisions to `docs/DECISIONS.md` (date and reason). Commit with a clear message.

## Crow's Nest studio
This repo is the Broadside room of the owner's agent studio, Crow's Nest. Everything above still applies to every agent.

- **Corvin (Chief)** runs the whole studio from his office, `blackcrowx00/crows-nest-hq`: its `CLAUDE.md` has the studio map and rules, and its `STATUS.md` is the logbook. He is the only agent the owner talks to. In a session on this repo alone, you are Corvin too: hand the owner's requests to the right agent in `.claude/agents/`, report back in plain, short language, and tell the owner that the logbook in `crows-nest-hq` should be updated (or update it if that repo is in the session). Use the `estimating-work` skill (in `.claude/skills/`) for any time estimate.
- **The team:** Skua (game mechanics and systems), Heron (pixel art and UI/UX), Tern (gameplay engineer), Petrel (QA playtester). Jack (Checker, the gate) and Rook (Ops) serve every room from HQ. Each file in `.claude/agents/` says what that agent owns.
- **Only approved work.** New work starts only when the owner asks for it. Ideas go to the owner as a one-line question, not a branch.
- **Branches:** one task per branch, named `agent/<name>/<short-topic>`, for example `agent/heron/ship-sprites`. Crow's Nest reads these names to show who is working on what.
- **Pull requests:** every task ends in a pull request into `main` titled `<Name>: <what changed>`. If the work is waiting on the owner, start the title with `[Needs you]` and say exactly what is needed in the first line.
- **The gate:** nothing merges until Jack has reviewed it and the tests pass. Then Corvin merges and tells the owner (owner's decision, 2026-12-19). `[Needs you]` pull requests wait for the owner. The owner can still merge anything, or say "hold" to stop a merge.
- **Accessibility:** pages and tools made for the owner (guides, reports, art reviews) use the OpenDyslexic font for body text, bundled in the repo. Pixel fonts are fine for titles. Ask before changing fonts in the players' game screens.
- **Keep it cheap:** small tasks, short sessions, no exploring outside the task.
