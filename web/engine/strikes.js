// What the whirlpool bosses from Davy Jones on share: a mind that takes its strikes in turn. A boss's data
// gives `order` (its strikes by leg, taken in turn), `introSec`, `restSec` and `dazeSec`; its own file gives
// one function for each strike, run every tick with t = 0, 1, 2 ... until it returns false (it rests, then
// starts the next), 'daze' (it lies open and harmless first) or 'ram' (it rushes: one touch at most, ADM-7). s.arena.mind:
//   phase 'solid' (between strikes) | 'daze' | the strike's name; `ticks` in it; `strikes` so far
//   next  the tick of 'solid' the next strike starts; sets, a, spots: for the strikes' own use
// s.arena.pull: how hard the water draws the ship to the boss (px a second), set each tick by a strike.
// The boss and its crew move by hx, hy (MOVE.sail); act 1 = under water. Every draw is from the whirl stream. Pure.
import { spawnFoe, stopShip, tickHz } from './sim.js';
import { warn } from './attacks.js';
import { holdIn } from './whirl.js';

export const ticksOf = (s, sec) => Math.round(sec * tickHz(s));
export const kindOf = s => s.defs[s.typeIndex[s.arena.boss]];
export const at = (s, t, sec) => t === ticksOf(s, sec);
const mult = s => kindOf(s).damageMult[s.leg - 1];

export function bossAt(s) {
  for (let i = 0; i < s.foes.n; i++) if (s.foes.uid[i] === s.arena.uid) return i;
  return -1;
}

// A warning of the boss's own; it is called off when the boss sinks. dmg is before the leg's damageMult.
export const strike = (s, w, sec) => warn(s, { ...w, dmg: (w.dmg || 0) * mult(s), uid: s.arena.uid }, sec);

export function startStriker(s) {
  s.arena.mind = { phase: 'solid', ticks: 0, sets: 0, strikes: 0, next: ticksOf(s, kindOf(s).introSec), a: 0, spots: [] };
  s.arena.pull = 0;
}

export function updateStriker(s, moves) {
  const A = s.arena, m = A.mind, k = kindOf(s), f = s.foes, i = bossAt(s);
  A.pull = 0;
  if (i < 0 || f.hp[i] <= 0) return;
  f.hx[i] = 0; f.hy[i] = 0;
  chaseShip(s, k, i);
  if (moves.always) moves.always(s, k, i);
  m.ticks++;
  if (m.phase === 'solid') {
    if (m.ticks < m.next) { if (moves.rest) moves.rest(s, k, i); return; }
    const list = k.order[s.leg - 1];
    m.phase = list[m.strikes++ % list.length]; m.ticks = 0;
  }
  const on = m.phase === 'daze' ? m.ticks < ticksOf(s, k.dazeSec) : moves[m.phase](s, k, i, m.ticks);
  if (typeof on === 'string') { m.phase = on; m.ticks = 0; m.touched = false; } else if (!on) { m.phase = 'solid'; m.ticks = 0; m.next = ticksOf(s, k.restSec); }
  if (A.pull) drawShip(s, i);
}

// The water draws the ship to the boss, never past it; the ring still holds it.
function drawShip(s, i) {
  const p = s.ship, dx = s.foes.x[i] - p.x, dy = s.foes.y[i] - p.y, d = Math.hypot(dx, dy);
  if (d < 1e-6) return;
  const go = Math.min(d, s.arena.pull / tickHz(s));
  p.x += dx / d * go; p.y += dy / d * go;
  stopShip(s); holdIn(s, s.arena);
}

// Its crew sail straight at the ship, each at its part's own `pxPerSec`.
function chaseShip(s, k, boss) {
  const f = s.foes, p = s.ship;
  for (let j = 0; j < f.n; j++) {
    if (j === boss || f.hp[j] <= 0) continue;
    const dx = p.x - f.x[j], dy = p.y - f.y[j], d = Math.hypot(dx, dy) || 1, v = s.defs[f.type[j]].pxPerSec || 0;
    f.hx[j] = dx / d * v; f.hy[j] = dy / d * v;
  }
}

// Bubbles for `sec` where up to `n` of its crew will rise: on the far side of the ring from the ship, `spreadDeg` apart, never more than `most` afloat.
export function crewSpots(s, n, most, spreadDeg, inPx, sec) {
  const A = s.arena, m = A.mind, f = s.foes, away = Math.atan2(A.y - s.ship.y, A.x - s.ship.x);
  let afloat = 0;
  for (let j = 0; j < f.n; j++) if (f.uid[j] !== A.uid && f.hp[j] > 0) afloat++;
  m.spots = [];
  for (let j = 0, c = Math.min(n, most - afloat); j < c; j++) {
    const a = away + (j - (c - 1) / 2) * spreadDeg * Math.PI / 180, x = A.x + Math.cos(a) * (A.r - inPx), y = A.y + Math.sin(a) * (A.r - inPx);
    m.spots.push([x, y]);
    warn(s, { shape: 'bubbles', x, y, r: 10, uid: A.uid }, sec);
  }
}

// And up they come, each with `share` of the boss's hit points.
export function raiseCrew(s, type, share) {
  const m = s.arena.mind, f = s.foes;
  for (const [x, y] of m.spots) {
    if (spawnFoe(s, type, x, y) < 0) continue;
    const j = f.n - 1;
    f.hp[j] = s.arena.maxHp * share; f.dmg[j] *= mult(s); f.hx[j] = 0; f.hy[j] = 0;
  }
  m.spots = [];
}

// Straight at (x, y) at v px a second, for this tick.
export function sailTo(s, i, x, y, v) {
  const f = s.foes, dx = x - f.x[i], dy = y - f.y[i], d = Math.hypot(dx, dy), go = Math.min(v, d * tickHz(s));
  if (d < 1e-6) return;
  f.hx[i] = dx / d * go; f.hy[i] = dy / d * go;
}

// How far the boss can sail along angle a before its edge meets the ring.
export function toRing(s, x, y, a) {
  const A = s.arena, r = A.r - kindOf(s).radiusPx, dx = x - A.x, dy = y - A.y, c = dx * Math.cos(a) + dy * Math.sin(a);
  return Math.max(0, -c + Math.sqrt(Math.max(0, c * c - (dx * dx + dy * dy) + r * r)));
}

// Round the arena at cruisePx from its middle.
export function cruise(s, k, i) {
  const A = s.arena, f = s.foes, dx = f.x[i] - A.x, dy = f.y[i] - A.y, d = Math.hypot(dx, dy), c = d > 1e-6 ? dx / d : 0, n = d > 1e-6 ? dy / d : -1;
  const out = Math.max(-1, Math.min(1, (k.cruisePx - d) / 20)), round = Math.sqrt(1 - out * out);
  f.hx[i] = (c * out - n * round) * k.cruisePxPerSec; f.hy[i] = (n * out + c * round) * k.cruisePxPerSec;
}

// The lane of a rush along angle a, from where the boss is to the ring (it hurts by its touch, so the lane does no damage of its own).
export function rushLane(s, k, i, a, sec) {
  const f = s.foes;
  s.arena.mind.a = a;
  strike(s, { shape: 'lane', x: f.x[i], y: f.y[i], a, len: toRing(s, f.x[i], f.y[i], a) + k.radiusPx, wide: 2 * k.radiusPx }, sec);
}

// One tick of the rush itself; false once it has reached the ring.
export function rush(s, i, pxPerSec) {
  const m = s.arena.mind, f = s.foes, left = toRing(s, f.x[i], f.y[i], m.a), v = Math.min(pxPerSec, left * tickHz(s));
  if (left <= 0.01) return false;
  f.hx[i] = Math.cos(m.a) * v; f.hy[i] = Math.sin(m.a) * v;
  return true;
}
