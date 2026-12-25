// Fort Barnacle's fight (BOSS rules): the way into the arena, one attack at a time that shows on
// the water before it lands, and three stages by its health. s.boss holds its state:
//   arena { x, y, r }   the storm ring (BOSS-9)
//   phase 'intro' | 'rest' | 'warn' | 'attack' | 'daze', and `ticks` in it
//   attack   the attack under way (or the last one), stage 0 to 2, taken: hull lost since the last warning (BOSS-13)
// Every draw is from the boss stream (BOSS-20). Pure.
import { rand, randInt } from './rng.js';
import { buildGrid } from './grid.js';
import { hullBase } from './hulls.js';
import { warn } from './attacks.js';
import { emit, EV, tickHz, seaPools, spawnFoe, bossIndex, fireFoeShot, collectSea, legSec } from './sim.js'; // used only when called

const RAD = Math.PI / 180;
const ticksOf = (s, sec) => Math.round(sec * tickHz(s));

// BOSS-8: the sea is cleared, what floats on it is the ship's, and the two meet in the arena.
export function startBoss(s) {
  const d = s.data, b = d.boss, p = s.ship;
  collectSea(s);
  Object.assign(s, seaPools(d));
  s.terrain = { leg: -1, cx: 0, cy: 0, x0: 0, y0: 0, w: 0, cellPx: d.terrain.cellPx, grid: [], all: [] };
  s.warns = []; s.inks = [];
  s.phase = 'boss';
  s.pendingElites = 0; s.budget = 0;
  const x = p.x + d.arena.startPx, y = p.y;
  p.vx = 0; p.vy = 0; p.heading = 0; p.against = 0;
  s.boss = { uid: 0, maxHp: b.hp, born: s.tick, arena: { x, y, r: d.arena.radiusPx },
    phase: 'intro', ticks: 0, rest: 0, attack: '', stage: 0, stageAt: -1, taken: 0, a: 0, dir: 1, touched: false };
  s.boss.uid = spawnFoe(s, b.id, x, y); // BOSS-5: no cap stops it
  buildGrid(s.grid, s.foes.x, s.foes.y, s.foes.r, s.foes.n);
  emit(s, EV.BOSS, x, y);
}

// BOSS-8: is it still on its way up?
export const rising = s => !!s.boss && s.boss.phase === 'intro';
// BOSS-8: the swell over it keeps the ship off, so it never comes up under a hull.
export function holdOff(s) {
  if (!rising(s)) return;
  const A = s.boss.arena, p = s.ship, dx = p.x - A.x, dy = p.y - A.y, d = Math.hypot(dx, dy), r = s.data.boss.riseRadiusPx;
  if (d >= r) return;
  const ux = d > 0 ? dx / d : -1, uy = d > 0 ? dy / d : 0, into = p.vx * ux + p.vy * uy;
  p.x = A.x + ux * r; p.y = A.y + uy * r;
  if (into < 0) { p.vx -= into * ux; p.vy -= into * uy; } // it slides round
}
// BOSS-26: the seconds until it comes, once the sea stirs; else -1.
export function omenLeft(s) {
  const d = s.data, left = legSec(d, s.leg) - s.legTick / tickHz(s);
  return s.leg === d.run.legs && s.phase === 'waves' && s.mode !== 'over' && !s.arena && left <= d.boss.omenSec ? Math.max(0, left) : -1;
}

// BOSS-13: the most one attack and the fort's touch can take from this ship.
export const attackLimit = (data, hull) => Math.min(data.boss.attackMaxDamage, data.boss.attackMaxShare * hullBase(data, hull).hull);

// BOSS-13: what is left of a hit from the boss (`dmg` after CREW-7) under the limit for this attack.
export function bossHit(s, dmg) {
  const B = s.boss, d = Math.min(dmg, Math.max(0, attackLimit(s.data, s.hull) - B.taken));
  B.taken += d;
  return d;
}

// BOSS-19: 0, 1 or 2 by the share of its health left.
export const stageOf = (data, share) => { const n = data.boss.stageAttacks.length; return Math.min(n - 1, Math.max(0, n - Math.ceil(share * n - 1e-9))); };

// Where the boss's own touch does no harm: before the fight, dazed, or after the one touch of a charge.
export const bossHarmless = s => !s.boss || s.boss.phase === 'intro' || s.boss.phase === 'daze' || (s.boss.phase === 'attack' && s.boss.attack === 'charge' && s.boss.touched);
export const bossRushing = s => !!s.boss && s.boss.phase === 'attack' && s.boss.attack === 'charge';

// How far from (x, y) along angle a the boss's middle can go before its edge meets the ring.
function toRing(s, x, y, a) {
  const A = s.boss.arena, r = A.r - s.data.boss.radiusPx, dx = x - A.x, dy = y - A.y, c = dx * Math.cos(a) + dy * Math.sin(a);
  return Math.max(0, -c + Math.sqrt(Math.max(0, c * c - (dx * dx + dy * dy) + r * r)));
}

// One tick of its mind, before the foes move. Returns the way it sails, px a second.
export function bossMind(s, i, ux, uy) {
  const B = s.boss, b = s.data.boss, f = s.foes, still = [0, 0];
  if (!B || f.uid[i] !== B.uid) return still; // one a test placed: it lies there
  const t = ++B.ticks, to = phase => { B.phase = phase; B.ticks = 0; };
  const rest = () => { to('rest'); B.rest = ticksOf(s, b.restSec[B.stage]); };
  if (B.phase === 'intro') { if (t >= ticksOf(s, b.introSec)) { emit(s, EV.SLAM, f.x[i], f.y[i], f.r[i]); begin(s, i); } return still; }
  if (B.phase === 'rest') {
    const now = stageOf(s.data, f.hp[i] / B.maxHp);
    if (now > B.stage) { // BOSS-21
      B.stage = now; B.stageAt = s.tick;
      B.rest = Math.max(ticksOf(s, b.restSec[now]), ticksOf(s, b.stageRestSec)); B.ticks = 0;
      emit(s, EV.STAGE, f.x[i], f.y[i], now);
    } else if (t >= B.rest) { begin(s, i); return still; }
    return [ux * b.speedPxPerSec, uy * b.speedPxPerSec];
  }
  if (B.phase === 'warn') { if (t >= ticksOf(s, b[`${B.attack}WarnSec`])) { to('attack'); land(s, i); } return still; }
  if (B.phase === 'daze') { if (t >= ticksOf(s, b.chargeDazeSec)) rest(); return still; }
  // The attack is under way.
  if (B.attack === 'charge') {
    const left = toRing(s, f.x[i], f.y[i], B.a), v = Math.min(b.chargeSpeedPxPerSec, left * tickHz(s));
    if (left <= 0.01) { to('daze'); emit(s, EV.SLAM, f.x[i], f.y[i], f.r[i]); return still; }
    return [Math.cos(B.a) * v, Math.sin(B.a) * v];
  }
  if (B.attack === 'spiral' && t < ticksOf(s, b.spiralSec)) { arms(s, i, t); return still; }
  if (!s.foeShots.n) rest(); // BOSS-12: only once the last shot is gone
  return still;
}

// BOSS-12, BOSS-20: the next attack, drawn from the stage's list, never the last one again; its warning shows.
function begin(s, i) {
  const B = s.boss, b = s.data.boss, f = s.foes, p = s.ship, A = B.arena, r = s.rng.boss, x = f.x[i], y = f.y[i];
  const list = b.stageAttacks[B.stage].filter(k => k !== B.attack), at = Math.atan2(p.y - y, p.x - x);
  B.attack = list[randInt(r, list.length)];
  B.phase = 'warn'; B.ticks = 0; B.taken = 0; B.touched = false; B.a = at;
  const show = (w, sec) => warn(s, { uid: B.uid, ...w }, sec), sec = b[`${B.attack}WarnSec`];
  if (B.attack === 'charge') show({ shape: 'lane', x, y, a: at, len: toRing(s, x, y, at) + b.radiusPx, wide: 2 * b.radiusPx }, sec); // it hurts by its touch
  else if (B.attack === 'slams') {
    const spots = [];
    for (let k = 0; k < 6; k++) {
      const q = [p.x + Math.cos(k * Math.PI / 3) * b.slamGapPx, p.y + Math.sin(k * Math.PI / 3) * b.slamGapPx];
      if (Math.hypot(q[0] - A.x, q[1] - A.y) < A.r) spots.push(q);
    }
    const pick = [[p.x, p.y]];
    while (pick.length < b.slamCircles[B.stage] && spots.length) pick.push(spots.splice(randInt(r, spots.length), 1)[0]);
    for (const [cx, cy] of pick) show({ shape: 'circle', x: cx, y: cy, r: b.slamRadiusPx, dmg: b.slamDamage }, sec);
  } else if (B.attack === 'crabs') {
    for (const [cx, cy] of crabSpots(s)) show({ shape: 'bubbles', x: cx, y: cy, r: s.data.foes.crab.radiusPx + 3 }, sec);
  } else {
    B.dir = rand(r) < 0.5 ? -1 : 1;
    if (B.attack === 'ring') { B.a = at + B.dir * 2 * 2 * Math.PI / b.volleyShots; show({ shape: 'gap', x, y, a: B.a, r: A.r * 2, spread: 4 * Math.PI / b.volleyShots }, sec); }
    else show({ shape: 'spin', x, y, a: at, r: b.radiusPx + 10, dir: B.dir }, sec);
  }
}

// BOSS-16: evenly round the ring, just inside it.
function crabSpots(s) {
  const A = s.boss.arena, n = s.data.boss.crabCount, r = A.r - s.data.foes.crab.radiusPx - 3;
  return Array.from({ length: n }, (_, k) => { const a = (k + 0.5) * 2 * Math.PI / n; return [A.x + Math.cos(a) * r, A.y + Math.sin(a) * r]; });
}

const shot = (b, dmg) => ({ shotSpeedPxPerSec: b.shotSpeedPxPerSec, shotRangePx: b.shotRangePx, shotDamage: dmg, shotRadiusPx: b.shotRadiusPx });

function land(s, i) {
  s.boss.touched = false;
  const B = s.boss, b = s.data.boss, f = s.foes, x = f.x[i], y = f.y[i];
  if (B.attack === 'crabs') {
    const ti = s.typeIndex.crab;
    let alive = 0;
    for (let k = 0; k < f.n; k++) if (f.type[k] === ti && f.hp[k] > 0) alive++;
    for (const [cx, cy] of crabSpots(s)) if (alive < b.crabMax) { spawnFoe(s, 'crab', cx, cy); alive++; }
  } else if (B.attack === 'ring') { // BOSS-17: every place but the gap's middle
    for (let k = 1; k < b.volleyShots; k++) { const a = B.a + k * 2 * Math.PI / b.volleyShots; fireFoeShot(s, x, y, Math.cos(a), Math.sin(a), shot(b, b.shotDamage), f.type[i]); }
    emit(s, EV.VOLLEY, x, y);
  } else if (B.attack === 'spiral') arms(s, i, 0);
}

// BOSS-18: two arms, a quarter turn to each side of where the ship was, turning.
function arms(s, i, t) {
  const B = s.boss, b = s.data.boss, f = s.foes, every = ticksOf(s, b.spiralEverySec);
  if (t % every) return;
  const turn = B.a + B.dir * b.spiralDegPerSec * RAD * t / tickHz(s);
  for (const side of [Math.PI / 2, -Math.PI / 2]) fireFoeShot(s, f.x[i], f.y[i], Math.cos(turn + side), Math.sin(turn + side), shot(b, b.spiralDamage), f.type[i]);
}

// BOSS-9: is a point outside the boss's arena? Its shots end there.
export const outsideArena = (s, x, y) => !!s.boss && Math.hypot(x - s.boss.arena.x, y - s.boss.arena.y) > s.boss.arena.r;

// For the run's fingerprint (DET-2).
export function mixBoss(s, mix) {
  mix(s.rng.boss.s);
  const B = s.boss;
  if (!B) return;
  for (const v of [B.uid, B.born, B.phase.length, B.ticks, B.attack.length, B.stage, B.taken, B.a, B.arena.x, B.arena.y]) mix(v);
  for (const q of s.warns) { mix(q.x); mix(q.y); mix(q.age); }
}
