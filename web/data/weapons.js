// Weapons, their level tables and evolutions. Skua owns these numbers
// (docs/RULES.md, section 3 and "Starting values").
//
// `levels` lists what levels 2 to 8 add, in order: { stat: amount } adds a
// flat amount; { statPct: n } changes that stat by n percent of its base.
// `kind` says which rule fires it: cannons (GUN-3, or GUN-S with gun.mode
// "sides"), kegs (GUN-6), parrot (GUN-7), mortar (GUN-8).
export const gun = {
  mode: 'allAround', // owner's decision; "sides" is an unused alternate (GUN-S)
  sideSpreadDeg: 20, // unused alternate, sides only
  sideArcDeg: 45,    // unused alternate, sides only
};

export const slots = {
  weapons: 6,
};

export const weapons = {
  maxLevel: 8,
  deckCannons: {
    name: 'Deck Cannons', kind: 'cannons',
    weight: 1,
    damage: 10, cooldownSec: 1.0, rangePx: 140, shots: 1, shotSpeedPxPerSec: 220, pierce: 1,
    shotRadiusPx: 3, // (prototype value; Skua confirmed 2026-12-21: the Lab's ball was 5 at a bigger pixel size)
    levels: [{ shots: 1 }, { damage: 3 }, { cooldownSecPct: -10 }, { pierce: 1 }, { shots: 1 }, { damage: 3 }, { shots: 1 }],
  },
  powderKegs: {
    name: 'Powder Kegs', kind: 'kegs',
    weight: 1,
    damage: 25, cooldownSec: 2.5, count: 1, armSec: 0.3, fuseSec: 2, blastPx: 24,
    radiusPx: 3,  // the keg's body, for "an armed keg touches a foe" (prototype value; Skua confirmed 2026-12-21)
    sternPx: 10,  // how far behind the ship's centre kegs drop (prototype value; Skua confirmed 2026-12-21)
    spreadPx: 8,  // gap between kegs dropped together (prototype value; Skua confirmed 2026-12-21)
    levels: [{ damage: 5 }, { count: 1 }, { blastPx: 4 }, { cooldownSecPct: -10 }, { count: 1 }, { blastPx: 6 }, { damage: 10 }],
  },
  parrot: {
    name: 'Parrot Familiar', kind: 'parrot',
    weight: 1,
    damage: 6, count: 1, orbitPx: 36, orbitDegPerSec: 180, bodyPx: 6, hitIntervalSec: 0.5,
    levels: [{ damage: 2 }, { orbitDegPerSec: 60 }, { count: 1 }, { damage: 3 }, { orbitPx: 8 }, { count: 1 }, { damage: 4 }],
  },
  mortar: {
    name: 'Mortar', kind: 'mortar',
    weight: 1,
    damage: 30, cooldownSec: 3.0, rangePx: 160, shells: 1, flightSec: 0.8, blastPx: 28,
    levels: [{ damage: 10 }, { shells: 1 }, { blastPx: 6 }, { cooldownSecPct: -15 }, { shells: 1 }, { damage: 10 }, { shells: 1 }],
  },
};

export const evo = {
  minLeg: 2,
  recipes: [
    { weapon: 'deckCannons', crew: 'masterGunner', becomes: 'thunderBattery' },
    { weapon: 'powderKegs', crew: 'powderMonkey', becomes: 'blackpowderWake' },
  ],
  // EVO-5, EVO-6. An evolved weapon keeps its base weapon's kind and level-8 stats.
  thunderBattery: { name: 'Thunder Battery', extraShots: 2, ringEvery: 4, ringShots: 12 },
  blackpowderWake: { name: 'Blackpowder Wake', cooldownMult: 0.5, chainPx: 40 },
};
