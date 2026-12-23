// The player's ship. Skua owns these numbers (docs/RULES.md, "Starting values").
export const ship = {
  hullId: 'sloop', // HULL-3: the hull these numbers belong to
  hull: 100,
  speedPxPerSec: 80,
  accelPxPerSec2: 400,
  turnDegPerSec: 360,
  steerDegPerSec: 540, // MOVE-11: how fast its course swings round; a U-turn takes a third of a second
  radiusPx: 8,
  pickupRadiusPx: 28,
  hullRegenPerSec: 0,
};

export const stats = {
  minCooldownMult: 0.4,
};
