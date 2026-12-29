// The simulation's clock, the reference view and crowd pushing.
// Skua owns these numbers (docs/RULES.md, "Starting values").
export const sim = {
  tickHz: 60,
};

export const view = {
  refW: 420,
  refH: 195,
};

export const spawn = {
  ringMarginPx: 34, // out of sight on every common iPhone (a test checks)
};

export const crowd = {
  maxPushPx: 1.0, // must stay below ship.speedPxPerSec / sim.tickHz (a test checks)

  // How foes space themselves out (from the Lab prototype's crowd spacing).
  feel: 1.0,        // how far a foe looks for neighbours, × its radius (prototype value; Skua confirmed 2026-12-21)
  space: 0.95,      // comfortable gap, × the two radii added (prototype value; Skua confirmed 2026-12-21)
  neighbours: 8,    // most neighbours a foe looks at per tick (prototype value; Skua confirmed 2026-12-21)
  strength: 120,    // push per second (prototype value; Skua confirmed 2026-12-21)
  foeMaxStepPx: 1.0, // most px a push moves a foe in one tick (prototype value 2.5, scaled to the smaller pixel size; Skua confirmed 2026-12-21)
  touchSlackPx: 1,  // a foe this close past touching still counts as touching, since foes stop at the ship's edge (prototype value; Skua confirmed 2026-12-21)
};

// Pool sizes and the spatial grid: engine limits, not game balance.
export const limits = {
  foes: 2048,       // (prototype value 4000, lowered: caps hold 240; Skua confirmed 2026-12-21)
  shots: 800,       // player cannonballs (prototype value; Skua confirmed 2026-12-21)
  bombs: 40,        // Bomb Barge bombs in the air (FOE-22)
  foeShots: 400,    // Pirate Sloop cannonballs (prototype value; Skua confirmed 2026-12-21)
  healthPacks: 256, // big enough that a pack is never lost (prototype value; Skua confirmed 2026-12-21)
  events: 2048,     // sim -> renderer messages per frame (prototype value 1024; Skua confirmed 2026-12-21)
  kegs: 128,        // Powder Kegs afloat (prototype value; Skua confirmed 2026-12-21)
  shells: 128,      // Mortar shells in flight (prototype value; Skua confirmed 2026-12-21)
  parrots: 8,       // most parrots at once; each foe remembers each parrot's last hit (prototype value; Skua confirmed 2026-12-21)
  chests: 32,       // chests on the sea at once; only elites drop them (prototype value; Skua confirmed 2026-12-21)
  shotHitMemory: 12, // most foes one shot remembers hitting, for GUN-5; at least the highest pierce, Chain Shot's 9 (a test checks)
  harpoons: 8,         // foes on a hook at once (GUN-15)
  harpoonHitMemory: 12, // most foes one drag hurts (GUN-15)
  boarders: 8,         // boarders away at once (GUN-16)
  flares: 64,          // flares in the air and burning at once (GUN-17)
};

// Looks that the simulation times.
export const fx = {
  hitFlashSec: 0.08, // how long a hit foe flashes white (prototype value; Skua confirmed 2026-12-21)
};

export const grid = {
  cellPx: 32, // (prototype value 40, scaled to the smaller pixel size; Skua confirmed 2026-12-21)
  bits: 6,    // 64 × 64 wrapping cells (prototype value; Skua confirmed 2026-12-21)
};
