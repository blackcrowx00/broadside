// Poseidon (POS rules), the hardest of the whirlpool bosses, on the last leg only: he parts the sea, throws
// his trident, calls down lightning and raises tritons; hurt enough, he grows angry. Written as
// strikes (strikes.js). s.arena.mind.angry: once he has. Pure.
import { rand } from './rng.js';
import { startStriker, updateStriker, strike, crewSpots, raiseCrew, cruise, ticksOf } from './strikes.js';

const RAD = Math.PI / 180;
const count = (s, list) => list[s.arena.mind.angry ? 1 : 0]; // [calm, angry]

const MOVES = {
  // POS-7: between two strikes, once he is down to angryAt of his hit points.
  always(s, k, i) {
    const m = s.arena.mind;
    if (!m.angry && m.phase === 'solid' && s.foes.hp[i] <= s.arena.maxHp * k.angryAt) { m.angry = true; m.phase = 'wrath'; m.ticks = 0; }
  },
  wrath(s, k, i, t) { return t < ticksOf(s, k.wrathSec); },

  // POS-2, and shorter rests when angry.
  rest(s, k, i) {
    const m = s.arena.mind;
    if (m.angry) m.next = Math.min(m.next, ticksOf(s, k.angryRestSec));
    cruise(s, k, i);
  },

  // POS-3: the sea crashes down on both sides of one open lane, whose edge is partMovePx from the ship; then again, the lane turned. He is spent after it.
  tide(s, k, i, t) {
    const n = count(s, k.tides), every = ticksOf(s, k.tideSec), A = s.arena, m = A.mind;
    if (t % every === 0 && t / every < n) {
      m.a = t === 0 ? rand(s.rng.whirl) * 2 * Math.PI : m.a + (60 + rand(s.rng.whirl) * 60) * RAD;
      const c = Math.cos(m.a), q = Math.sin(m.a), half = k.partPx / 2, off = -q * (s.ship.x - A.x) + c * (s.ship.y - A.y), go = half + k.partMovePx, far = A.r + k.radiusPx;
      let mid = off + (rand(s.rng.whirl) < 0.5 ? -go : go);
      if (Math.abs(mid) > A.r - k.partInPx) mid = off - Math.sign(off) * go; // never against the ring
      for (const side of [-1, 1]) {
        const d = mid + side * (half + A.r);
        strike(s, { shape: 'lane', x: A.x - q * d - c * far, y: A.y + c * d - q * far, a: m.a, len: 2 * far, wide: 2 * A.r, dmg: k.tideDamage }, k.tideSec);
      }
    }
    return t < every * n || 'daze';
  },

  // POS-4: three prongs, the middle one through the ship; each throw aims anew.
  trident(s, k, i, t) {
    const n = count(s, k.throws), every = ticksOf(s, k.throwEverySec), x = s.foes.x[i], y = s.foes.y[i], a = Math.atan2(s.ship.y - y, s.ship.x - x);
    if (t % every === 0 && t / every < n) for (const j of [-1, 0, 1]) strike(s, { shape: 'lane', x, y, a: a + j * k.prongDeg * RAD, len: 2 * s.arena.r, wide: k.prongPx, dmg: k.prongDamage }, k.throwWarnSec);
    return t < every * (n - 1) + ticksOf(s, k.throwWarnSec);
  },

  // POS-5: lightning: in each round one bolt at the ship, the others anywhere in the arena.
  storm(s, k, i, t) {
    const n = count(s, k.rounds), every = ticksOf(s, k.roundEverySec), A = s.arena;
    if (t % every === 0 && t / every < n) for (let j = 0; j < k.bolts; j++) {
      const a = rand(s.rng.whirl) * 2 * Math.PI, r = Math.sqrt(rand(s.rng.whirl)) * (A.r - k.boltPx);
      strike(s, { shape: 'circle', x: j ? A.x + Math.cos(a) * r : s.ship.x, y: j ? A.y + Math.sin(a) * r : s.ship.y, r: k.boltPx, dmg: k.boltDamage, bolt: true }, k.boltWarnSec);
    }
    return t < every * (n - 1) + ticksOf(s, k.boltWarnSec);
  },

  // POS-6
  tritons(s, k, i, t) {
    if (t === 0) crewSpots(s, k.tritons, k.tritonMax, k.tritonSpreadDeg, k.tritonInPx, k.tritonSec);
    if (t < ticksOf(s, k.tritonSec)) return true;
    raiseCrew(s, 'triton', k.tritonShare);
    return false;
  },
};

export function startPoseidon(s) { startStriker(s); s.arena.mind.angry = false; }
export const updatePoseidon = s => updateStriker(s, MOVES);
