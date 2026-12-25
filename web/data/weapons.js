// Weapons, their level tables and evolutions. Skua owns these numbers
// (docs/RULES.md, section 3 and "Starting values").
//
// `levels` lists what levels 2 to 8 add, in order: { stat: amount } adds a
// flat amount; { statPct: n } changes that stat by n percent of its base.
// `kind` says which rule fires it: cannons (GUN-3, or GUN-S with gun.mode
// "sides"), kegs (GUN-6), parrot (GUN-7), mortar (GUN-8), swivel (GUN-12),
// grapeshot (GUN-13), chain (GUN-14), harpoon (GUN-15), boarders (GUN-16),
// flares (GUN-17).
export const gun = {
  mode: 'allAround', // owner's decision; "sides" is an unused alternate (GUN-S)
  sideSpreadDeg: 20, // unused alternate, sides only
  sideArcDeg: 45,    // unused alternate, sides only
  critDamagePct: 50, // GUN-18: how much more a critical hit does, before Heavy Shot (META-10)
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
  swivelGun: {
    name: 'Swivel Gun', kind: 'swivel',
    weight: 1,
    damage: 8, cooldownSec: 0.3, rangePx: 130, arcDeg: 20, shots: 1, gapPx: 5, shotSpeedPxPerSec: 260, pierce: 1, shotRadiusPx: 2,
    levels: [{ damage: 2 }, { cooldownSecPct: -15 }, { shots: 1 }, { damage: 2 }, { pierce: 1 }, { cooldownSecPct: -15 }, { shots: 1 }],
  },
  grapeshot: {
    name: 'Grapeshot', kind: 'grapeshot',
    weight: 1,
    damage: 5, cooldownSec: 1.4, rangePx: 75, coneDeg: 50, shots: 5, shotSpeedPxPerSec: 240, pierce: 1, shotRadiusPx: 2,
    levels: [{ shots: 1 }, { damage: 2 }, { rangePx: 15 }, { cooldownSecPct: -15 }, { shots: 2 }, { damage: 2 }, { pierce: 1 }],
  },
  chainShot: {
    name: 'Chain Shot', kind: 'chain',
    weight: 1,
    damage: 14, cooldownSec: 2.6, rangePx: 160, shots: 1, shotSpeedPxPerSec: 130, pierce: 5, shotRadiusPx: 8, slowPct: 40, slowSec: 1.5,
    levels: [{ damage: 4 }, { pierce: 2 }, { cooldownSecPct: -15 }, { shots: 1 }, { pierce: 2 }, { damage: 6 }, { shots: 1 }],
  },
  harpoonLine: {
    name: 'Harpoon Line', kind: 'harpoon',
    weight: 1,
    damage: 30, cooldownSec: 3.0, rangePx: 150, hooks: 1, pullPx: 70, pullSec: 0.5, stopPx: 34, dragDamage: 10,
    levels: [{ damage: 10 }, { pullPx: 20 }, { hooks: 1 }, { cooldownSecPct: -15 }, { dragDamage: 8 }, { damage: 20 }, { hooks: 1 }],
  },
  boardingCrew: {
    name: 'Boarding Crew', kind: 'boarders',
    weight: 1,
    damage: 5, cooldownSec: 6, boarders: 2, leapPx: 80, aboardSec: 4, hitIntervalSec: 0.5, recallPx: 170,
    levels: [{ damage: 1 }, { boarders: 1 }, { leapPx: 20 }, { aboardSec: 2 }, { boarders: 1 }, { damage: 2 }, { cooldownSecPct: -20 }],
  },
  signalFlares: {
    name: 'Signal Flares', kind: 'flares',
    weight: 1,
    damage: 5, cooldownSec: 2.0, flares: 1, distPx: [35, 50, 65, 80], flightSec: 0.5, burnSec: 3, burnTickSec: 0.5, patchPx: 18,
    levels: [{ damage: 2 }, { flares: 1 }, { patchPx: 4 }, { cooldownSecPct: -10 }, { burnSec: 1 }, { damage: 3 }, { flares: 1 }],
  },
};

export const evo = {
  minLeg: 2,
  weaponLevel: 6, // EVO-1: the level a recipe's weapon needs
  recipes: [
    { weapon: 'deckCannons', crew: 'masterGunner', becomes: 'thunderBattery' },
    { weapon: 'powderKegs', crew: 'powderMonkey', becomes: 'blackpowderWake' },
    { weapon: 'parrot', crew: 'lookout', becomes: 'stormParrot' },
    { weapon: 'harpoonLine', crew: 'sailmaker', becomes: 'tideTakerLine' },
    { weapon: 'chainShot', crew: 'spyglass', becomes: 'mastBreaker' },
    { weapon: 'swivelGun', crew: 'ironFigurehead', becomes: 'ramBattery' },
    { weapon: 'boardingCrew', crew: 'shipsCook', becomes: 'boardingParty' },
    { weapon: 'grapeshot', crew: 'salvager', becomes: 'scrapStorm' },
    { weapon: 'signalFlares', crew: 'luckyDoubloon', becomes: 'starfall' },
    { weapon: 'mortar', crew: 'carpenter', becomes: 'earthshaker' },
  ],
  // UNI rules: two weapons, both at unionLevel, become one, which keeps the first one's kind and level-8 stats.
  unionLevel: 6,
  unions: [
    { weapon: 'mortar', with: 'powderKegs', becomes: 'volcanoMortar' },
    { weapon: 'parrot', with: 'signalFlares', becomes: 'firebird' },
  ],
  // EVO-5, EVO-6, EVO-8 to EVO-14. An evolved weapon keeps its base weapon's kind and level-8 stats.
  thunderBattery: { name: 'Thunder Battery', extraShots: 1, ringEvery: 4, ringShots: 10 },
  blackpowderWake: { name: 'Blackpowder Wake', cooldownMult: 0.5, chainPx: 40 },
  stormParrot: { name: 'Storm Parrot', boltSec: 2, boltDamage: 70, gatherSec: 45 },
  tideTakerLine: { name: 'Tide-Taker Line', extraHooks: 1, whipDamage: 40, whipPx: 28 },
  mastBreaker: { name: 'Mast Breaker', radiusMult: 1.5, slowPct: 100, holdSec: 1.0 },
  ramBattery: { name: 'Ram Battery', ramDamage: 40, ramShots: 8, ramSpreadDeg: 120, ramEverySec: 0.5 },
  boardingParty: { name: 'Boarding Party', extraBoarders: 2 },
  scrapStorm: { name: 'Scrap Storm', cones: 3 },
  starfall: { name: 'Starfall', extraFlares: 1, starDamage: 25, burnSec: 2 },
  earthshaker: { name: 'Earthshaker', hopPx: 34, hopShare: 0.5 },      // EVO-15
  volcanoMortar: { name: 'Volcano Mortar', kegShare: 1 },              // UNI-4
  firebird: { name: 'Firebird', trailSec: 0.8, trailBurnSec: 2.5 },    // UNI-5
};
