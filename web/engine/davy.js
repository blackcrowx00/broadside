// Davy Jones (DAVY rules): he throws crossed anchor chains, opens his Locker, which draws the ship in,
// and sinks to come up under it with drowned sailors. Written as strikes (strikes.js). Pure.
import { rand } from './rng.js';
import { startStriker, updateStriker, strike, crewSpots, raiseCrew, sailTo, ticksOf, at } from './strikes.js';
import { keepIn } from './whirl.js';

const MOVES = {
  // DAVY-2: he wades toward the ship, but not onto it.
  rest(s, k, i) { if (Math.hypot(s.ship.x - s.foes.x[i], s.ship.y - s.foes.y[i]) > k.nearPx) sailTo(s, i, s.ship.x, s.ship.y, k.wadePxPerSec); },

  // DAVY-3: two chains cross on the ship, right across the arena; on the last leg a second cross, turned.
  anchors(s, k, i, t) {
    const n = k.crosses[s.leg - 1], every = ticksOf(s, k.chainWarnSec);
    if (t % every === 0 && t / every < n) {
      const m = s.arena.mind, r = 2 * s.arena.r, x = s.ship.x, y = s.ship.y;
      m.a = t === 0 ? rand(s.rng.whirl) * Math.PI / 2 : m.a + Math.PI / 4;
      for (const a of [m.a, m.a + Math.PI / 2]) strike(s, { shape: 'lane', x: x - Math.cos(a) * r, y: y - Math.sin(a) * r, a, len: 2 * r, wide: k.chainWidePx, dmg: k.chainDamage }, k.chainWarnSec);
    }
    return t < every * n;
  },

  // DAVY-4: the Locker opens: the water runs to him, and slams shut.
  locker(s, k, i, t) {
    if (t === 0) strike(s, { shape: 'circle', x: s.foes.x[i], y: s.foes.y[i], r: k.lockerPx, dmg: k.lockerDamage }, k.lockerSec);
    s.arena.pull = k.lockerPullPxPerSec;
    return t < ticksOf(s, k.lockerSec);
  },

  // DAVY-5, DAVY-6: down he goes; a circle shows where he comes up, his sailors with him; then he is open.
  dive(s, k, i, t) {
    const f = s.foes, up = ticksOf(s, k.underSec) + ticksOf(s, k.riseSec);
    if (t === 0) { f.act[i] = 1; crewSpots(s, k.sailors[s.leg - 1], k.sailorMax, k.sailorSpreadDeg, k.sailorInPx, k.underSec + k.riseSec); }
    if (at(s, t, k.underSec)) {
      const [x, y] = keepIn(s, s.ship.x, s.ship.y, k.radiusPx);
      f.x[i] = x; f.y[i] = y;
      strike(s, { shape: 'circle', x, y, r: k.risePx, dmg: k.riseDamage }, k.riseSec);
    }
    if (t < up) return true;
    f.act[i] = 0;
    raiseCrew(s, 'drownedSailor', k.sailorShare);
    return 'daze';
  },
};

export const startDavy = startStriker;
export const updateDavy = s => updateStriker(s, MOVES);
