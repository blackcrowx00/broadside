// The Skeleton Ship (BONE rules): it calls up a crew in bone boats, and they mend it for as long as they are
// afloat; it fires fans of bones and lobs burning skulls. Written as strikes (strikes.js). Pure.
import { rand } from './rng.js';
import { startStriker, updateStriker, strike, crewSpots, raiseCrew, cruise, ticksOf } from './strikes.js';

const RAD = Math.PI / 180;

// How many of its crew are afloat.
export function crewAfloat(s) {
  let n = 0;
  for (let j = 0; j < s.foes.n; j++) if (s.foes.uid[j] !== s.arena.uid && s.foes.hp[j] > 0) n++;
  return n;
}

const MOVES = {
  rest: cruise, // BONE-2

  // BONE-3
  crew(s, k, i, t) {
    if (t === 0) crewSpots(s, k.crew[s.leg - 1], k.crewMax, k.crewSpreadDeg, k.crewInPx, k.crewSec);
    if (t < ticksOf(s, k.crewSec)) return true;
    raiseCrew(s, 'boneBoat', k.crewShare);
    return false;
  },

  // BONE-4: the longer it lasts and the more of them are left, the more it gets back; with none left it stops at once.
  mend(s, k, i, t) {
    s.foes.hp[i] = Math.min(s.arena.maxHp, s.foes.hp[i] + s.arena.maxHp * k.mendShare * crewAfloat(s) / ticksOf(s, k.mendSec));
    return crewAfloat(s) > 0 && t < ticksOf(s, k.mendSec) - 1;
  },

  // BONE-5: lanes fanned out from it, the middle one through the ship.
  bones(s, k, i, t) {
    if (t === 0) {
      const n = k.boneLanes[s.leg - 1], x = s.foes.x[i], y = s.foes.y[i], a = Math.atan2(s.ship.y - y, s.ship.x - x);
      for (let j = 0; j < n; j++) strike(s, { shape: 'lane', x, y, a: a + (j - (n - 1) / 2) * k.boneFanDeg * RAD, len: 2 * s.arena.r, wide: k.boneWidePx, dmg: k.boneDamage }, k.boneWarnSec);
    }
    return t < ticksOf(s, k.boneWarnSec);
  },

  // BONE-6: salvos of skulls: one at the ship, the others anywhere in the arena.
  skulls(s, k, i, t) {
    const every = ticksOf(s, k.skullEverySec), A = s.arena;
    if (t % every === 0 && t / every < k.skullSalvos) for (let j = 0; j < k.skulls[s.leg - 1]; j++) {
      const a = rand(s.rng.whirl) * 2 * Math.PI, r = Math.sqrt(rand(s.rng.whirl)) * (A.r - k.skullPx);
      strike(s, { shape: 'circle', x: j ? A.x + Math.cos(a) * r : s.ship.x, y: j ? A.y + Math.sin(a) * r : s.ship.y, r: k.skullPx, dmg: k.skullDamage }, k.skullWarnSec);
    }
    return t < every * (k.skullSalvos - 1) + ticksOf(s, k.skullWarnSec);
  },
};

export const startSkeleton = startStriker;
export const updateSkeleton = s => updateStriker(s, MOVES);
