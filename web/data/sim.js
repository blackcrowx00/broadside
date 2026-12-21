// The simulation's clock, the reference view and crowd pushing.
// Skua owns these numbers (docs/RULES.md, "Starting values").
export const sim = {
  tickHz: 60,
};

export const view = {
  refW: 360,
  refH: 165,
};

export const spawn = {
  ringMarginPx: 24,
};

export const crowd = {
  maxPushPx: 1.0, // must stay below ship.speedPxPerSec / sim.tickHz (a test checks)

  // How foes space themselves out (from the Lab prototype's crowd spacing).
  feel: 1.0,        // how far a foe looks for neighbours, × its radius (prototype value, Skua to confirm)
  space: 0.95,      // comfortable gap, × the two radii added (prototype value, Skua to confirm)
  neighbours: 8,    // most neighbours a foe looks at per tick (prototype value, Skua to confirm)
  strength: 120,    // push per second (prototype value, Skua to confirm)
  foeMaxStepPx: 1.0, // most px a push moves a foe in one tick (prototype value 2.5, scaled to the smaller pixel size; Skua to confirm)
  touchSlackPx: 1,  // a foe this close past touching still counts as touching, since foes stop at the ship's edge (prototype value, Skua to confirm)
};

// Pool sizes and the spatial grid: engine limits, not game balance.
export const limits = {
  foes: 2048,       // (prototype value 4000, lowered: caps hold 300; Skua to confirm)
  shots: 800,       // player cannonballs (prototype value, Skua to confirm)
  foeShots: 400,    // Pirate Sloop cannonballs (prototype value, Skua to confirm)
  healthPacks: 256, // big enough that a pack is never lost (prototype value, Skua to confirm)
  events: 2048,     // sim -> renderer messages per frame (prototype value 1024; Skua to confirm)
  kegs: 128,        // Powder Kegs afloat (prototype value, Skua to confirm)
  shells: 128,      // Mortar shells in flight (prototype value, Skua to confirm)
  parrots: 8,       // most parrots at once; each foe remembers each parrot's last hit (prototype value, Skua to confirm)
  chests: 32,       // chests on the sea at once; only elites drop them (prototype value, Skua to confirm)
  shotHitMemory: 8, // most foes one cannonball remembers hitting, for GUN-5 (prototype value, Skua to confirm; pierce stays far below it)
};

// Looks that the simulation times.
export const fx = {
  hitFlashSec: 0.08, // how long a hit foe flashes white (prototype value, Skua to confirm)
};

export const grid = {
  cellPx: 32, // (prototype value 40, scaled to the smaller pixel size; Skua to confirm)
  bits: 6,    // 64 × 64 wrapping cells (prototype value, Skua to confirm)
};
