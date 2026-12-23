// The whirlpool and the bosses that live in it (WHIRL and KRAK rules). Skua owns these
// numbers (docs/RULES.md, "Starting values").
export const whirl = {
  enabled: true,         // WHIRL-1: the data switch
  fromSec: 60,           // WHIRL-1: it opens at a drawn leg time between these
  toSec: 180,
  distPx: 140,           // WHIRL-2: how far from the ship
  openSec: 30,           // WHIRL-3
  pullPx: 120,           // WHIRL-4 to WHIRL-6: its reach
  itemPullPxPerSec: 60,  // WHIRL-4
  foePullPxPerSec: 90,   // WHIRL-5: at the middle, nothing at the edge
  shipPullPxPerSec: 30,  // WHIRL-6: the same way
  mouthPx: 18,           // WHIRL-5, WHIRL-7
  bossHp: [1000, 2400, 3800], // WHIRL-11: by leg (the bot won about 3 fights in 5, 2026-12-22)
  fightSec: 75,          // WHIRL-12
  bossGems: 5,           // WHIRL-14: large gems
  bossGold: 30,
  bossChests: 1,
  clearPx: 80,           // WHIRL-17
  safeSec: 2,
};

// The round arena a boss is fought in (WHIRL-9). Written for any boss.
export const arena = {
  radiusPx: 130,
  startPx: 95, // the ship starts this far to the left of the middle
};

// WHIRL-10: the bosses a whirlpool can hold, by id. `parts` are the foes a boss brings along.
export const whirlBosses = {
  kraken: {
    name: 'The Kraken', firstLeg: 1,
    touchDamage: 10, radiusPx: 22, coverRadiusPx: 24, sprite: 'krakenHead',
    parts: { krakenArm: { name: 'Kraken Arm', touchDamage: 8, radiusPx: 9, coverRadiusPx: 11, sprite: 'krakenArm' } },
    damageMult: [1, 1.2, 1.4], // every hit it does, by leg
    // KRAK-1: the arms
    arms: [3, 4, 5], armShare: 0.15, armRingPx: 62, riseSec: 1, riseDamage: 10, risePx: 14,
    // KRAK-2: the slam. `introSec`: the first set waits this much longer, until the banner has gone; `firstSec` and `gapSec` stagger the arms, so they don't all strike at once.
    introSec: 2, firstSec: 0.6, gapSec: 0.7, restSec: 2.6, reachPx: 105, slamWarnSec: 1, slamWidePx: 16, slamDamage: 14, downSec: 1.5,
    // KRAK-3: the sweep, every sweepEvery-th strike of an arm
    sweepLeg: 2, sweepEvery: 3, sweepWarnSec: 1.2, sweepPx: 80, sweepDeg: 80, sweepDamage: 12,
    // KRAK-4: the head
    headUpSec: 8,
    // KRAK-5: the ink
    inkLeg: 3, inkAtSec: 1, inkCount: 3, inkWarnSec: 0.8, inkPx: 26, inkSpreadPx: 48, inkSlowPct: 40, inkSec: 5,
  },
};
