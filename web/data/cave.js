// The test cave, on foot (CAVE rules, 0.7.0). Skua owns these numbers (docs/RULES.md, "Starting values").
export const foot = {
  viewWPx: 300, viewHPx: 138, // the patch of land that always fits on the screen
  tilePx: 16,
  speedPxPerSec: 72,          // CAVE-2
  radiusPx: 5,
  reachPx: 15,                // how near a ladder or a door must be for its button
};

export const cave = {
  levels: 5,
  // CAVE-3, by level: the size in tiles, how many things to smash and foes, and the look.
  size: [[28, 18], [32, 20], [34, 22], [38, 24], [40, 26]],
  smash: [20, 22, 24, 26, 26],
  foeCount: [7, 10, 13, 15, 18],
  look: ['sand', 'sand', 'crypt', 'crypt', 'crystal'],
  foeMix: [{ caveCrab: 60, slime: 40 }, { caveCrab: 40, slime: 40, snake: 20 }, { slime: 20, snake: 40, skeleton: 40 }, { caveCrab: 10, slime: 20, snake: 30, skeleton: 40 }, { slime: 25, snake: 30, skeleton: 45 }],
  foeHpMult: [1, 1.15, 1.3, 1.45, 1.6],
  wallPct: 43, smoothTimes: 4, minFloorPct: 38, // how the rooms are dug
  foeGapTiles: 7,  // no foe starts nearer than this many steps
  wakeTiles: 8,    // a foe this many steps away notices you
  way: { least: 5, pct: 5, pctEach: 4, holePct: 20, holeFalls: [2, 3], fallDamage: 5 }, // CAVE-6, CAVE-7
  health: 60, safeSec: 0.8, // CAVE-4
  sword: { damage: [9, 12, 16, 20, 25], reachPx: 21, arcDeg: 150, everySec: 0.42, pushPx: 9 }, // CAVE-5
  smashHp: { rock: 18, crate: 9, pot: 1 },
  smashMix: { rock: 45, crate: 30, pot: 25 },
  shotsStart: 6, shotsMax: 10, fireGapSec: 0.45, // CAVE-8
  guns: {
    swivel: { name: 'Swivel Gun', what: 'One heavy ball. It goes through two foes.', icon: 'swivelGun', damage: 26, count: 1, spreadDeg: 0, speedPxPerSec: 210, rangePx: 150, radiusPx: 3, pierce: 1 },
    grape: { name: 'Grapeshot', what: 'Six pellets in a fan. Best up close.', icon: 'grapeshot', damage: 9, count: 6, spreadDeg: 55, speedPxPerSec: 190, rangePx: 75, radiusPx: 2, pierce: 0 },
    keg: { name: 'Powder Keg', what: 'A thrown keg. It blows up foes and rocks around it.', icon: 'powderKegs', damage: 24, count: 1, spreadDeg: 0, speedPxPerSec: 120, rangePx: 70, radiusPx: 3, pierce: 0, blastPx: 32 },
  },
  foes: { // CAVE-9
    caveCrab: { name: 'Crab', hp: 16, touch: 7, speedPxPerSec: 52, radiusPx: 6, goSec: 0.8, restSec: 0.55 },
    slime: { name: 'Slime', hp: 22, touch: 8, speedPxPerSec: 78, radiusPx: 6, goSec: 0.35, restSec: 0.6, splits: 2, into: 'slimelet' },
    slimelet: { name: 'Slimelet', hp: 8, touch: 4, speedPxPerSec: 84, radiusPx: 4, goSec: 0.28, restSec: 0.45 },
    snake: { name: 'Snake', hp: 18, touch: 9, speedPxPerSec: 30, radiusPx: 5, goSec: 1, restSec: 0, strike: { rangePx: 66, warnSec: 0.55, speedPxPerSec: 170, sec: 0.38, everySec: 2.2 } },
    skeleton: { name: 'Skeleton', hp: 30, touch: 8, speedPxPerSec: 26, radiusPx: 5, goSec: 1, restSec: 0, throws: { rangePx: 100, warnSec: 0.6, speedPxPerSec: 85, damage: 9, radiusPx: 3, everySec: 2.6 } },
  },
  drops: { smash: { gold: 30, heart: 6, powder: 10 }, foe: { gold: 55, heart: 12, powder: 18 } }, // CAVE-10, in percent
  goldEach: [2, 3, 4, 5, 6], heartHeals: 12, powderShots: 2, pickupPx: 24,
  chest: { mix: { sword: 55, health: 25, powder: 20 }, maxHealth: 15 }, // CAVE-11
  treasureGold: 150,
};
