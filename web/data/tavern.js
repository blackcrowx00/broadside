// The tavern: High Tide and the Wheel of the Four Winds. In-run gold only, odds
// shown, plays capped. Skua owns these numbers (docs/RULES.md, section 7 and
// "Starting values"); the odds on screen and the results both come from here (TAV-5).
export const tavern = {
  games: ['highTide', 'wheel', 'bones', 'kegs', 'wager'], // TAV-12
  playsPerPort: 3,              // TAV-3
  minStake: 5,                  // TAV-4
  maxStakeShare: 0.2,           // TAV-4
  minReturn: 1.00,              // TAV-8
  maxReturn: 1.15,              // TAV-8
  botPlays: 1000000,            // TAV-13
  botToleranceSE: 4,            // TAV-13
  familyMode: false,            // TAV-11 (owner agreed)
};

// Bones (BONE rules): the player and two regulars. `trust`: how much a regular
// prefers raising to calling; `bluffPct`: how often its raise is any raise at all.
export const bones = {
  name: 'Bones',
  dice: 3, faces: 6,
  regulars: [{ name: 'Salty Meg', trust: 1, bluffPct: 5 }, { name: 'Barnacle Ben', trust: 1, bluffPct: 5 }],
};

export const kegs = {
  name: 'Three Kegs',
  playsPerPort: 1,        // KEG-1
  pays: 2,                // KEG-3
  swaps: [7, 10],         // KEG-2: how many swaps, at the port after leg 1 and leg 2
  swapSec: [0.5, 0.4],    // KEG-2: how long each swap takes
};

export const wager = {
  name: 'Bounty Wager',
  playsPerPort: 1, maxStake: 30, // WAGE-1
  hullShare: 0.5,                // WAGE-2
  pays: 2,                       // WAGE-3
};

export const highTide = {
  name: 'High Tide',
  topCard: 10,        // HT-1
  returnTarget: 1.03, // HT-4
  maxGuesses: 4,      // HT-6
};

export const wheel = {
  name: 'Wheel of the Four Winds',
  fee: 15,             // WHL-1
  spinsPerPort: 1,     // WHL-1
  slices: [            // WHL-2: whole-number weights
    { id: 'fairWind', name: 'Fair Wind', weight: 40, gold: 30 },
    { id: 'feeBack', name: 'Fee Back', weight: 25, gold: 15 },
    { id: 'patch', name: 'Patch', weight: 15, hull: 20 },               // WHL-4
    { id: 'freeUpgrade', name: 'Free Upgrade', weight: 10, upgrade: true }, // WHL-3
    { id: 'becalmed', name: 'Becalmed', weight: 10 },
  ],
  patchFullHullGold: 5, // WHL-4
  emptyUpgradeGold: 5,  // WHL-3
  spinSec: 3,           // how long the wheel turns on screen (prototype value; the result is already decided, TAV-6)
  spinTurns: 4,         // whole turns it makes first (prototype value)
};
