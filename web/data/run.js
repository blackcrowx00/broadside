// The run, the legs, the Storm Front and the port. Skua owns these numbers
// (docs/RULES.md, "Starting values"); code never holds them.
export const run = {
  legs: 3,
  startWeapon: 'deckCannons',
};

export const leg = {
  durationSec: 270,
  hpMult: [1, 1.6, 2.4],
  rateMult: [1, 1.3, 1.6],
};

// Not used yet (the Storm Front comes with the vertical slice).
export const storm = {
  buoyDistPx: 400,
  buoyRadiusPx: 24,
  wallBehindPx: 200,
  wallSpeedPxPerSec: 30,
  damagePerSec: 10,
};

// Not used yet (the port comes with the vertical slice).
export const port = {
  freeRepairShare: 0.2,
};
