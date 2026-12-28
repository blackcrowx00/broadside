// Wild seas (WILD rules): dangers of the sea itself, which hurt foes and the ship alike: the rogue wave,
// the spiky rocks and the tornado. All drawn from a random stream of their own, a leg at a time, so nothing else in
// the run changes. Pure.
//
// s.wild: { waves: [{ at, x, y, a }], rocks: [{ at, spots: [[a, dist]] }], wave: the one on the water or null,
//   twists: [{ at, a, aim, turn }], twister: the tornado on the water or null,
//   nextSec: on the Open Sea, when its next rogue wave comes, in seconds of the voyage (OSEA-17) }
// Spiky rocks live in the foe pool (MOVE.spikes), so every weapon can hit them; act 1 = still rising.
import { rand } from './rng.js';
import { hullBase } from './hulls.js';
import { foeMult, emit, EV, MOVE, spawnFoe, hitShip, legSec, isDiving, stopShip, tickHz } from './sim.js'; // used only when called
import { pushOut, solidAt } from './terrain.js';

const ticksOf = (s, sec) => Math.round(sec * tickHz(s));
const TURN = 2 * Math.PI;
const mult = s => foeMult(s);

// WILD-1: this leg's dangers, drawn at its start. `s.wildSec` (a test option): the first of each comes then.
export function planWild(s) {
  const h = s.data.hazards, r = s.rng.wild, end = legSec(s.data, s.leg);
  const open = s.openSea ? s.data.openSea.wild : null, was = open && s.wild; // OSEA-17: the last tide's
  s.wild = null;
  if (!h.enabled || !s.waves) return;
  const times = (d, takes) => {
    const out = [];
    for (let from = d.fromSec; from + d.jitterSec + takes <= end; from += d.everySec) out.push(from + rand(r) * d.jitterSec);
    if (s.wildSec != null && out.length) out[0] = s.wildSec;
    return out.map(sec => ticksOf(s, sec));
  };
  const W = h.wave, R = h.rocks, N = h.tornado;
  const takes = W.warnSec + (W.lengthPx + W.thickPx) / W.speedPxPerSec;
  let nextSec = null, waveTimes, start = 0; // when this leg began, in seconds of the voyage
  for (let k = 1; k < s.leg; k++) start += legSec(s.data, k);
  if (open) { // OSEA-17: by the voyage's clock, from one tide into the next
    const [least, most] = open.waveGapSec, gap = () => least + rand(r) * (most - least), last = s.leg >= s.data.run.legs;
    waveTimes = [];
    for (nextSec = was ? was.nextSec : start + (s.wildSec ?? gap()); nextSec - start + (last ? takes : 0) < end; nextSec += gap()) waveTimes.push(ticksOf(s, nextSec - start));
  } else waveTimes = times(W, takes);
  const waves = waveTimes.map(at => ({ at, a: rand(r) * TURN }));
  const rocks = (open && s.leg < open.rocksFromTide ? [] : times(R, R.riseSec)).map(at => {
    const a = rand(r) * TURN, n = R.count[s.leg - 1];
    return { at, spots: Array.from({ length: n }, (_, k) => [a + k * TURN / n, R.minDistPx + rand(r) * (R.maxDistPx - R.minDistPx)]) };
  });
  // WILD-8: from its leg on; OSEA-19: from its time in the voyage on.
  const windows = open ? { ...N, fromSec: Math.max(N.fromSec, open.tornadoFromSec - start) } : N;
  const twists = (!open && s.leg < N.fromLeg ? [] : times(windows, N.formSec + N.staySec)).map(at => ({ at, a: rand(r) * TURN, aim: (rand(r) * 2 - 1) * N.aimDeg * TURN / 360, turn: (rand(r) * 2 - 1) * N.turnDegPerSec * TURN / 360 }));
  s.wild = { waves, rocks, twists, wave: was ? was.wave : null, twister: null, nextSec }; // a wave on the water rolls on over the turn of the tide
}

// WILD-3, WILD-5: a hit by the sea itself. No weapon is credited with it.
function hitBySea(s, i, dmg) {
  const f = s.foes;
  f.hp[i] -= dmg; f.flash[i] = s.data.fx.hitFlashSec;
  emit(s, EV.HIT, f.x[i], f.y[i], dmg);
}
// What the sea can reach: not what is under water or faded, in the air, or on land.
const afloat = (s, i) => s.foes.hp[i] > 0 && !s.foes.gone[i] && !isDiving(s, i) && s.foes.mv[i] !== MOVE.thief && s.foes.mv[i] !== MOVE.nest;

// One tick at sea, after the foes have moved; not in an arena.
export function updateWild(s) {
  const w = s.wild;
  if (w && s.phase === 'waves') {
    if (w.waves.length && s.legTick >= w.waves[0].at) { const q = w.waves.shift(); if (!w.wave) startWave(s, q); }
    if (w.rocks.length && s.legTick >= w.rocks[0].at) for (const [a, d] of w.rocks.shift().spots) spawnFoe(s, 'spikyRock', s.ship.x + Math.cos(a) * d, s.ship.y + Math.sin(a) * d);
  }
  if (w && s.phase === 'waves' && w.twists.length && s.legTick >= w.twists[0].at) {
    const { a, aim, turn } = w.twists.shift(), N = s.data.hazards.tornado, p = s.ship; // WILD-8
    w.twister = { x: p.x + Math.cos(a) * N.distPx, y: p.y + Math.sin(a) * N.distPx, a: a + Math.PI + aim, turn, age: 0, touchedAt: -1e9 };
  }
  if (w && w.wave) updateWave(s, w);
  if (w && w.twister) updateTornado(s, w);
  updateRocks(s);
}

// WILD-2: its path, the middle of it where the ship is now.
function startWave(s, { a }) {
  const W = s.data.hazards.wave, p = s.ship;
  s.wild.wave = { x: p.x - Math.cos(a) * W.lengthPx / 2, y: p.y - Math.sin(a) * W.lengthPx / 2, a, len: W.lengthPx, wide: W.widePx, age: 0, born: s.tick, ticks: ticksOf(s, W.warnSec), at: -W.thickPx / 2, hit: [], hitShip: false };
  emit(s, EV.WAVE, p.x, p.y, a);
}

// Is a circle at (x, y) under the wave now?
export function underWave(W, q, x, y, r) {
  const dx = x - q.x, dy = y - q.y, c = Math.cos(q.a), n = Math.sin(q.a);
  return Math.abs(dx * c + dy * n - q.at) <= W.thickPx / 2 + r && Math.abs(dy * c - dx * n) <= q.wide / 2 + r;
}

function updateWave(s, w) {
  const W = s.data.hazards.wave, q = w.wave, p = s.ship, f = s.foes;
  if (q.age < q.ticks) { q.age++; return; }
  q.at += W.speedPxPerSec / tickHz(s);
  if (!q.hitShip && underWave(W, q, p.x, p.y, hullBase(s.data, s.hull).radiusPx)) { // WILD-3: never below keepShare
    q.hitShip = true;
    const least = Math.min(p.hull, W.keepShare * p.maxHull);
    hitShip(s, W.shipShare * p.maxHull, p.x, p.y);
    p.hull = Math.max(p.hull, least);
  }
  for (let i = 0; i < f.n; i++) {
    if (!afloat(s, i) || q.hit.includes(f.uid[i]) || !underWave(W, q, f.x[i], f.y[i], f.r[i])) continue;
    q.hit.push(f.uid[i]);
    hitBySea(s, i, W.foeDamage * mult(s));
  }
  if (q.at >= q.len + W.thickPx / 2) w.wave = null;
}

// WILD-8 to WILD-10: how strongly it takes hold at this distance, 1 at its core to 0 at the end of its reach.
const grip = (N, d) => Math.max(0, Math.min(1, (N.reachPx - d) / (N.reachPx - N.corePx)));
export const tornadoForming = (s, q) => q.age < ticksOf(s, s.data.hazards.tornado.formSec);

function updateTornado(s, w) {
  const N = s.data.hazards.tornado, q = w.twister, f = s.foes, p = s.ship, hz = tickHz(s), form = ticksOf(s, N.formSec), every = ticksOf(s, N.hitSec), R = hullBase(s.data, s.hull).radiusPx;
  if (tornadoForming(s, q)) { q.age++; return; }
  if (q.age >= form + ticksOf(s, N.staySec)) { w.twister = null; return; }
  const beat = (q.age - form) % every === 0;
  q.age++;
  q.a += q.turn / hz;
  q.x += Math.cos(q.a) * N.speedPxPerSec / hz; q.y += Math.sin(q.a) * N.speedPxPerSec / hz;
  // Round it (clockwise on the screen) and in toward it, never past its middle.
  const swept = (x, y, spin, pull) => {
    const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy), g = grip(N, d);
    if (!g || d < 1e-6) return null;
    const go = Math.min(d, pull * g / hz), round = spin * g / hz;
    return [x + dx / d * go + dy / d * round, y + dy / d * go - dx / d * round];
  };
  for (let i = 0; i < f.n; i++) {
    if (!afloat(s, i) || f.mv[i] === MOVE.spikes) continue;
    const to = swept(f.x[i], f.y[i], N.foeSpinPxPerSec, N.foePullPxPerSec);
    if (to && !solidAt(s, to[0], to[1], f.r[i])) [f.x[i], f.y[i]] = to;
    if (beat && Math.hypot(f.x[i] - q.x, f.y[i] - q.y) <= N.corePx + f.r[i]) hitBySea(s, i, N.foeDamage * mult(s));
  }
  const to = swept(p.x, p.y, N.shipSpinPxPerSec, N.shipPullPxPerSec);
  if (to) { p.x = to[0]; p.y = to[1]; stopShip(s); }
  if (s.tick - q.touchedAt >= every && Math.hypot(p.x - q.x, p.y - q.y) <= N.corePx + R) { q.touchedAt = s.tick; hitShip(s, N.shipDamage, p.x, p.y); }
}

// WILD-4 to WILD-6
function updateRocks(s) {
  const R = s.data.hazards.rocks, f = s.foes, p = s.ship, rise = ticksOf(s, R.riseSec), every = ticksOf(s, R.hitSec), stay = ticksOf(s, R.staySec), ship = hullBase(s.data, s.hull).radiusPx;
  for (let i = 0; i < f.n; i++) {
    if (f.mv[i] !== MOVE.spikes || f.gone[i] || f.hp[i] <= 0) continue;
    const age = Math.round(f.timer[i] * tickHz(s)), x = f.x[i], y = f.y[i];
    f.act[i] = age < rise ? 1 : 0;
    if (f.act[i]) continue;
    if (age >= rise + stay) { f.gone[i] = 1; continue; }
    const beat = (age - rise) % every === 0;
    for (let j = 0; j < f.n; j++) {
      if (f.mv[j] === MOVE.spikes || !afloat(s, j)) continue;
      const o = edge(x, y, f.r[i] + f.r[j], f.x[j], f.y[j]);
      if (!o) continue;
      [f.x[j], f.y[j]] = o;
      const b = pushOut(s, f.x[j], f.y[j], f.r[j]); // TERR-4
      if (b) { f.x[j] = b.x; f.y[j] = b.y; }
      if (beat) hitBySea(s, j, R.foeDamage * mult(s));
    }
    const o = edge(x, y, f.r[i] + ship, p.x, p.y);
    if (!o) continue;
    const [nx, ny] = [(o[0] - x) / (f.r[i] + ship), (o[1] - y) / (f.r[i] + ship)], into = p.vx * nx + p.vy * ny;
    p.x = o[0]; p.y = o[1]; p.against = 1;
    if (into < 0) { p.vx -= into * nx; p.vy -= into * ny; }
    stopShip(s);
    if (f.touchCd[i] <= 0) { hitShip(s, R.shipDamage, p.x, p.y); f.touchCd[i] = R.hitSec; }
  }
}
// A circle whose middle is within `reach` of the rock at (x, y), or just touching it, is put at its edge; else null.
function edge(x, y, reach, px, py) {
  const dx = px - x, dy = py - y, d = Math.hypot(dx, dy);
  if (d > reach + 1) return null;
  if (d >= reach) return [px, py];
  return d > 1e-9 ? [x + dx / d * reach, y + dy / d * reach] : [x + reach, y];
}

// For the run's fingerprint (DET-2).
export function mixWild(s, mix) {
  mix(s.rng.wild.s);
  const w = s.wild;
  if (w) { mix(w.waves.length); mix(w.rocks.length); mix(w.twists.length); if (w.twister) for (const v of [w.twister.x, w.twister.y, w.twister.age]) mix(v); if (w.wave) for (const v of [w.wave.x, w.wave.y, w.wave.age, w.wave.at, w.wave.hit.length]) mix(v); }
}
