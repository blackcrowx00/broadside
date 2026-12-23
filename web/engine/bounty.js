// The Bounty Captain (BNTY rules): a named pirate who comes once a run. Sink them before they
// sail away and win doubloons. Drawn from a random stream of its own, so nothing else changes.
import { rand, randInt } from './rng.js';
import { spawnFoe, fireFoeShot, tickHz } from './sim.js'; // used only when called

const ticksOf = (s, sec) => Math.round(sec * tickHz(s));

// BNTY-1: which leg, when, where and who, at the start of the run. `sec` (a test option): this leg, at that second.
export function planBounty(s, sec = null) {
  const b = s.data.bounty, r = s.rng.bounty;
  s.bounty = null;
  if (!b.enabled || !s.waves) return;
  const leg = b.legs[randInt(r, b.legs.length)], at = ticksOf(s, b.fromSec + rand(r) * (b.toSec[leg - 1] - b.fromSec));
  const a = rand(r) * 2 * Math.PI, name = b.names[randInt(r, b.names.length)];
  // state: 'waiting', 'here', then 'sunk' or 'away'
  s.bounty = { leg: sec == null ? leg : s.leg, at: sec == null ? at : ticksOf(s, sec), a, name, state: 'waiting', uid: 0, until: 0, maxHp: 0 };
}

// One tick at sea in the leg's waves (BNTY-2).
export function updateBounty(s) {
  const B = s.bounty, b = s.data.bounty, p = s.ship;
  if (!B || B.state !== 'waiting' || s.leg !== B.leg || s.legTick < B.at) return;
  if (s.legTick >= B.at + ticksOf(s, b.staySec)) { B.state = 'away'; return; } // only when a test moves the clock
  const uid = spawnFoe(s, 'bountyCaptain', p.x + Math.cos(B.a) * b.distPx, p.y + Math.sin(B.a) * b.distPx);
  if (uid < 0) return; // the sea is full: the next tick
  Object.assign(B, { state: 'here', uid, until: s.legTick + ticksOf(s, b.staySec), maxHp: s.foes.hp[s.foes.n - 1] });
}

export const bountyHere = s => !!s.bounty && s.bounty.state === 'here';
// Play seconds before they sail away.
export const bountyLeft = s => Math.max(0, (s.bounty.until - s.legTick) / tickHz(s));
export function bountyIndex(s) {
  if (bountyHere(s)) for (let i = 0; i < s.foes.n; i++) if (s.foes.uid[i] === s.bounty.uid) return i;
  return -1;
}
// It ended: 'sunk' or 'away'.
export function bountyOver(s, state) { if (bountyHere(s)) s.bounty.state = state; }
// BNTY-5: the doubloons won, on top of what the gold makes.
export const bountyWon = s => (s.bounty && s.bounty.state === 'sunk' ? s.data.bounty.reward : 0);

// BNTY-3, BNTY-4: the way they sail this tick, [vx, vy]; they fire as they go.
export function bountyMind(s, i, def, dist, ux, uy) {
  const f = s.foes;
  if (s.legTick >= s.bounty.until) f.act[i] = 1;
  if (f.act[i]) {
    if (dist > def.escapePx) f.gone[i] = 1;
    const v = Math.max(def.fleeSpeedPxPerSec, s.stats.speedPxPerSec * def.fleeOverShip); // no ship keeps up
    return [-ux * v, -uy * v];
  }
  if (f.timer[i] >= def.shotSec - 1e-9 && dist <= def.shotRangePx) {
    f.timer[i] = 0;
    for (let k = 0; k < def.shotCount; k++) {
      const a = Math.atan2(uy, ux) + (k - (def.shotCount - 1) / 2) * def.shotSpreadDeg * Math.PI / 180;
      fireFoeShot(s, f.x[i], f.y[i], Math.cos(a), Math.sin(a), def, f.type[i]);
    }
  }
  const dir = Math.abs(dist - def.holdRangePx) < 1 ? 0 : dist > def.holdRangePx ? 1 : -1;
  return [ux * f.spd[i] * dir, uy * f.spd[i] * dir];
}
