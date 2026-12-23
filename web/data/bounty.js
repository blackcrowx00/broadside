// The Bounty Captain (BNTY rules), once a run. Skua owns these numbers (docs/RULES.md).
export const bounty = {
  enabled: true,
  legs: [1, 2],       // BNTY-1: which leg, each as likely
  fromSec: 120,       // of that leg
  toSec: [150, 200],  // latest, by leg: they are gone again before the leg ends
  distPx: 210,        // BNTY-2: how far from the ship they appear
  staySec: 45,        // BNTY-4
  reward: 25,         // BNTY-5: doubloons
  names: ['Mad Maudie', 'Gentleman Jock', 'Salty Sal', 'Two-Tooth Tam', 'Dread Dorothy', 'Ruthless Rufus', 'Merciless Meg', 'Lord Limpet'],
  captain: {
    name: 'Bounty Captain', hp: 450, speedPxPerSec: 45, touchDamage: 12, radiusPx: 11, coverRadiusPx: 15, gem: 'large', coinChance: 1, coinValue: 10, firstLeg: 1,
    move: 'bounty', holdRangePx: 100, shotSec: 2.5, shotRangePx: 200, shotSpeedPxPerSec: 100, shotDamage: 10, shotRadiusPx: 2, shotCount: 3, shotSpreadDeg: 30,
    fleeSpeedPxPerSec: 130, fleeOverShip: 1.25, // or this many times the ship's speed, if that is more
    escapePx: 300, sprite: 'bountyShip',
  },
};
