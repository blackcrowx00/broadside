// The floating thumb pad. Skua owns these numbers (docs/RULES.md, MOVE-4).
export const pad = {
  deadZonePx: 8, // CSS px
  fullPx: 48,    // CSS px
};
// A gamepad (GPAD rules). Its stick goes from 0 to 1.
export const gamepad = {
  deadZone: 0.2, // GPAD-1: less than this is a stick at rest
  full: 0.9,     // GPAD-1: full speed from here on
  menuAt: 0.5,   // GPAD-3: this far moves to the next button
  repeatFirstSec: 0.4, repeatSec: 0.14, // GPAD-3: held, it goes on
};
