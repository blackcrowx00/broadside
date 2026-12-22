// The run, the legs, the Storm Front and the port. Skua owns these numbers
// (docs/RULES.md, "Starting values"); code never holds them.
export const run = {
  legs: 3,
  startWeapon: 'deckCannons',
};

export const leg = {
  durationSec: 270,
  hpMult: [1, 2.4, 3.0],   // balance pass 1 (2026-12-21): was [1, 1.6, 2.4]
  rateMult: [1, 1.6, 1.8], // balance pass 1 (2026-12-21): was [1, 1.3, 1.6]
  palette: ['sunny', 'moonlit', 'dusk'], // each leg's colours, by name in web/art/palettes.js (RUN-11)
};

// The Storm Front that ends every leg but the last (STORM rules).
export const storm = {
  buoyDistPx: 400,
  buoyRadiusPx: 24,
  wallBehindPx: 200,
  wallSpeedPxPerSec: 30,
  damagePerSec: 10,
  pullsChests: false, // STORM-2: chests fly in at storm start too (neutral until Skua sets it)
};

// The port between legs (PORT rules).
export const port = {
  freeRepairShare: 0.2,
};
