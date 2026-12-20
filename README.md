# Broadside (working title)

A solo, sideways pirate survivors-style game for the family's phones, by the Crow's Nest studio. Pixel art, offline web app.

## Play it

1. `npm ci` (once), then `npm start`.
2. Open the address it prints (on a phone on the same Wi-Fi, use the "on your network" address) and hold the phone sideways.
3. Tap **Set sail**. Put your thumb anywhere on the sea and drag to steer (or use the arrow keys / WASD). The cannons fire on their own. P or Esc pauses.

## For the team

- `npm test`: unit tests (each rule ID from `docs/RULES.md` that is built has a test named with it).
- `npm run simulate`: seeded bot runs; fails on a stuck run, reports screen coverage.
- `npm run check:browser`: a Chromium smoke check (`-- --shots <folder>` saves screenshots).
- After adding a file under `web/`, run `node tools/update-sw.js` so the offline cache lists it.
