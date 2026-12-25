// The run, the legs, the Storm Front and the port. Skua owns these numbers
// (docs/RULES.md, "Starting values"); code never holds them.
export const run = {
  legs: 3,
  startWeapon: 'deckCannons',
};

export const leg = {
  durationSec: [210, 270, 270], // by leg (the owner, 2026-12-23: leg 1 is 3:30; was 270)
  hpMult: [1, 2.6, 3.2],   // 1.4.5, with six weapon levels: was [1, 2.1, 2.7]
  rateMult: [1, 1.6, 1.7], // balance pass 2 (2026-12-22): was [1, 1.6, 1.8]
  palette: ['sunny', 'moonlit', 'dusk'], // each leg's colours, by name in web/art/palettes.js (RUN-11)
};

// The Storm Front that ends every leg but the last (STORM rules).
export const storm = {
  buoyDistPx: 400,
  buoyRadiusPx: 24,
  wallBehindPx: 200,
  wallSpeedPxPerSec: 30,
  damagePerSec: 10,
  pullsChests: true, // STORM-2: chests fly in at storm start too
};

// The port between legs (PORT rules).
export const port = {
  freeRepairShare: 0.2,
};
