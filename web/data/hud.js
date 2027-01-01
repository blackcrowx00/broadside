// HUD numbers. Skua owns these (docs/RULES.md, "Starting values").
export const hud = {
  buoyArrowInsetPx: 16, // CSS px (STORM-8)
  noticeSec: 3,        // how long the "Storm Front" and "Fort Barnacle" banners show, in real time; play goes on under them (prototype value; Skua confirmed 2026-12-21)
  // FOE-26, CAVE-43: where two foes' bars have no room for both, one makes way, and takes `fadeSec` to go or come back. It comes back once
  // it has been `roomX` (sideways) or `roomY` (up and down) game pixels clear of the other for `waitSec`.
  foeBars: { fadeSec: 0.2, waitSec: 0.5, roomX: 3, roomY: 2 },
};
