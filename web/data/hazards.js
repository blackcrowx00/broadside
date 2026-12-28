// Wild seas (WILD rules): dangers of the sea itself, which hurt foes and the ship alike. The wave and
// the rocks come at every captain level, the tornado from level 10 (WILD-1); the Open Sea has its own times for the wave and the rocks (openSea.wild in opensea.js). Skua owns these numbers (docs/RULES.md).
export const hazards = {
  enabled: true,
  // WILD-2, WILD-3: the rogue wave
  wave: {
    fromSec: 45,      // of each leg: the first one shows from here on
    everySec: 70,     // the next one's window opens this much later
    jitterSec: 25,    // and each shows somewhere in this much of its window
    warnSec: 3,       // its path shows this long before it rolls
    widePx: 120,      // its path, across
    lengthPx: 520,    // and along, the middle where the ship was
    thickPx: 22,      // the wave itself, front to back
    speedPxPerSec: 150,
    shipShare: 0.45,  // of the ship's most hull
    keepShare: 0.1,   // it never takes the ship below this much of it
    foeDamage: 130,   // times the leg's leg.hpMult
  },
  // WILD-4 to WILD-6: spiky rocks
  rocks: {
    fromSec: 25,
    everySec: 40,
    jitterSec: 12,
    count: [1, 2, 3], // by leg
    minDistPx: 75,    // how far from the ship they come up
    maxDistPx: 130,
    riseSec: 1.5,     // the water boils this long first
    staySec: 25,
    hitSec: 0.5,      // they hurt what touches them this often
    shipDamage: 8,
    foeDamage: 14,    // times the leg's leg.hpMult
  },
  // WILD-8 to WILD-10: the tornado
  tornado: {
    fromSec: 75,
    everySec: 110,
    jitterSec: 30,
    distPx: 130,      // how far from the ship it forms
    formSec: 2,       // it turns on the spot and does nothing this long
    staySec: 18,      // then it wanders
    speedPxPerSec: 28,
    aimDeg: 35,       // it sets off for the ship, up to this much to one side
    turnDegPerSec: 14, // and bends at most this fast
    reachPx: 72,      // it spins what is this near
    corePx: 15,       // and hurts what touches this
    foeSpinPxPerSec: 150, // at the core, less and less to nothing at reachPx
    foePullPxPerSec: 45,
    shipSpinPxPerSec: 24, // with the pull and its own speed, well under the slowest ship's (WILD-9)
    shipPullPxPerSec: 16,
    hitSec: 0.5,
    shipDamage: 7,
    foeDamage: 16,    // times the leg's leg.hpMult
  },
  spikyRock: {
    name: 'Spiky Rocks', hp: 70, speedPxPerSec: 0, touchDamage: 0, radiusPx: 11, coverRadiusPx: 13, gem: null, coinChance: 0, coinValue: 0, firstLeg: 1,
    move: 'spikes', hazard: true, sprite: 'spikyRock',
  },
};
