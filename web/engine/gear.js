// The Harpoon Line, Boarding Crew and Signal Flares (docs/RULES.md: GUN-11,
// GUN-15 to GUN-17). Pure, like sim.js, which calls the fire functions in slot
// order and then one update function each per tick. No random draws, and no foe
// looks at every other foe: a hook, a boarder or a patch each does at most one
// grid lookup or one pass over the foes a tick.
//
// Hooks and boarders remember their foe by its uid, which no other foe in the run
// ever gets, so nothing carries over when a pool slot is used again. `at` is only
// where that foe was last found.
import { hitFoe, emit, removeAt, cooldownOf, targetable, tickHz, SPIRAL, EV } from './sim.js'; // used only when called
import { queryCircle } from './grid.js';

const EPS = 1e-9;
const ticksOf = (s, sec) => Math.round(sec * tickHz(s));

// The foe pool index of a uid (-1: sunk or gone), looking first where it was last.
function foeOf(s, pool, i) {
  const f = s.foes, uid = pool.uid[i], at = pool.at[i];
  if (at < f.n && f.uid[at] === uid) return at;
  for (let e = 0; e < f.n; e++) if (f.uid[e] === uid) { pool.at[i] = e; return e; }
  return -1;
}

// --- Harpoon Line (GUN-15) ----------------------------------------------------

// GUN-11: the k toughest targetable foes within range that `free` (a foe field)
// doesn't rule out, into s.best: most hit points left, then nearer, then lower uid.
function toughestTargets(s, k, range, free) {
  const f = s.foes, p = s.ship, best = s.best, bestD = s.bestD, r2 = range * range;
  k = Math.min(k, best.length);
  let n = 0;
  if (k <= 0) return 0;
  const before = (i, d2, j) => { // does foe i (at distance² d2) come before the j-th best?
    const e = best[j];
    return f.hp[i] !== f.hp[e] ? f.hp[i] > f.hp[e] : d2 !== bestD[j] ? d2 < bestD[j] : f.uid[i] < f.uid[e];
  };
  for (let i = 0; i < f.n; i++) {
    const dx = f.x[i] - p.x, dy = f.y[i] - p.y, d2 = dx * dx + dy * dy;
    if (d2 > r2 || free[i] > 0 || !targetable(s, i)) continue;
    if (n === k && !before(i, d2, n - 1)) continue;
    let j = n < k ? n++ : n - 1;
    while (j > 0 && before(i, d2, j - 1)) { best[j] = best[j - 1]; bestD[j] = bestD[j - 1]; j--; }
    best[j] = i; bestD[j] = d2;
  }
  return n;
}

// Each hook hits at once; a foe that survives (never the boss) is dragged from the next tick.
export function throwHooks(s, g, dt) {
  const f = s.foes, h = s.harpoons;
  g.timer -= dt;
  if (g.timer > EPS) return;
  const n = toughestTargets(s, Math.min(g.hooks, h.cap - h.n), g.rangePx, f.pull);
  if (n === 0) { g.timer = 0; return; } // GUN-1: stays ready
  for (let k = 0; k < n; k++) {
    const e = s.best[k];
    hitFoe(s, e, g.damage * s.stats.damageMult, g.code);
    const drag = f.hp[e] > 0 && !s.defs[f.type[e]].boss;
    // k 1: a drag follows, so the drawing stays on the foe (one already within stopPx is only struck).
    emit(s, EV.HARPOON, f.x[e], f.y[e], 0, drag && Math.sqrt(s.bestD[k]) > g.stopPx ? 1 : 0);
    if (!drag) continue;
    f.pull[e] = g.pullPx / g.pullSec; // updateFoes moves it
    const i = h.n++;
    h.uid[i] = f.uid[e]; h.at[i] = e; h.since[i] = s.tick; h.end[i] = s.tick + ticksOf(s, g.pullSec);
    h.x[i] = f.x[e]; h.y[i] = f.y[e]; h.stop[i] = g.stopPx; h.dmg[i] = g.dragDamage * s.stats.damageMult; h.src[i] = g.code; h.nHit[i] = 0;
  }
  g.timer = cooldownOf(s, g);
}

// The harpoon step: the dragged foe hurts every other foe it overlaps, once a drag;
// then the drag ends if its time is up, the foe is close enough, or it sank or dived.
export function updateHarpoons(s) {
  const h = s.harpoons, f = s.foes, p = s.ship, out = s.scratch, MEM = s.data.limits.harpoonHitMemory;
  for (let i = h.n - 1; i >= 0; i--) {
    const e = foeOf(s, h, i);
    if (e < 0) { removeAt(h, i); continue; } // it sank after the last harpoon step (h.x, h.y: where)
    h.x[i] = f.x[e]; h.y[i] = f.y[e];
    let over = !targetable(s, e);
    if (!over && s.tick > h.since[i]) {
      const m = queryCircle(s.grid, f.x, f.y, f.r, f.x[e], f.y[e], f.r[e], out, out.length);
      for (let k = 0; k < m && h.nHit[i] < MEM; k++) {
        const o = out[k];
        if (o === e || !targetable(s, o)) continue;
        let seen = false;
        for (let j = 0; j < h.nHit[i] && !seen; j++) seen = h.hits[i * MEM + j] === f.uid[o];
        if (seen) continue;
        h.hits[i * MEM + h.nHit[i]++] = f.uid[o];
        hitFoe(s, o, h.dmg[i], h.src[i]);
      }
    }
    if (s.tick >= h.end[i] || Math.hypot(f.x[e] - p.x, f.y[e] - p.y) <= h.stop[i]) over = true;
    if (over) { f.pull[e] = 0; removeAt(h, i); }
  }
}

// --- Boarding Crew (GUN-16) ----------------------------------------------------

// The k nearest free foes (nobody aboard) within `leap` of (x, y) and within `recall` of the ship, into s.best.
function nearestFree(s, k, x, y, leap, recall) {
  const f = s.foes, p = s.ship, best = s.best, bestD = s.bestD, l2 = leap * leap, r2 = recall * recall;
  k = Math.min(k, best.length);
  let n = 0;
  if (k <= 0) return 0;
  for (let i = 0; i < f.n; i++) {
    const dx = f.x[i] - x, dy = f.y[i] - y, d2 = dx * dx + dy * dy;
    if (d2 > l2 || (n === k && d2 >= bestD[n - 1]) || f.boarded[i] || !targetable(s, i)) continue;
    if ((f.x[i] - p.x) ** 2 + (f.y[i] - p.y) ** 2 > r2) continue;
    let j = n < k ? n++ : n - 1;
    while (j > 0 && bestD[j - 1] > d2) { best[j] = best[j - 1]; bestD[j] = bestD[j - 1]; j--; }
    best[j] = i; bestD[j] = d2;
  }
  return n;
}

// Boarder i lands on foe e at once, from (x, y); the leap is only drawn.
function land(s, g, i, e, x, y) {
  const b = s.boarders, f = s.foes;
  f.boarded[e] = 1;
  b.uid[i] = f.uid[e]; b.at[i] = e; b.landed[i] = s.tick; b.hitAt[i] = s.tick + ticksOf(s, g.hitIntervalSec);
  b.fx[i] = x; b.fy[i] = y; b.x[i] = f.x[e]; b.y[i] = f.y[e];
  b.dmg[i] = g.damage * s.stats.damageMult; b.src[i] = g.code;
}

export function sendBoarders(s, g, dt) {
  const b = s.boarders, p = s.ship;
  g.timer -= dt;
  if (g.timer > EPS) return;
  const home = Math.min(g.boarders, b.cap) - b.n;
  const n = nearestFree(s, home, p.x, p.y, g.leapPx, Infinity);
  if (n === 0) { g.timer = 0; return; } // nobody at home, or no foe free: stays ready
  for (let k = 0; k < n; k++) { const i = b.n++; b.left[i] = s.tick; land(s, g, i, s.best[k], p.x, p.y); }
  g.timer = cooldownOf(s, g);
}

// The boarder step: a hit if one is due, then home if his time is up, or on to the
// next foe if his has sunk, dived, swum off or got too far from the ship.
export function updateBoarders(s) {
  const b = s.boarders, f = s.foes, p = s.ship;
  if (!b.n) return;
  const g = s.guns.find(x => x.kind === 'boarders');
  for (let i = b.n - 1; i >= 0; i--) {
    const e = foeOf(s, b, i);
    if (e >= 0) { b.x[i] = f.x[e]; b.y[i] = f.y[e]; }
    let lost = e < 0 || !targetable(s, e) || Math.hypot(f.x[e] - p.x, f.y[e] - p.y) > g.recallPx;
    if (!lost && s.tick >= b.hitAt[i]) {
      hitFoe(s, e, b.dmg[i], b.src[i]);
      b.hitAt[i] += ticksOf(s, g.hitIntervalSec);
      lost = f.hp[e] <= 0;
    }
    const done = s.tick >= b.left[i] + ticksOf(s, g.aboardSec);
    if (!lost && !done) continue;
    if (e >= 0) f.boarded[e] = 0;
    if (!done && nearestFree(s, 1, b.x[i], b.y[i], g.leapPx, g.recallPx)) { land(s, g, i, s.best[0], b.x[i], b.y[i]); continue; }
    emit(s, EV.BOARDER_HOME, b.x[i], b.y[i]);
    removeAt(b, i);
  }
}

// FOE-6: a foe about to be moved to the spawn ring sheds its hook and its boarder.
export function shedFoe(s, e) {
  const f = s.foes, uid = f.uid[e];
  if (f.pull[e] > 0) { f.pull[e] = 0; for (let i = s.harpoons.n - 1; i >= 0; i--) if (s.harpoons.uid[i] === uid) removeAt(s.harpoons, i); }
  if (f.boarded[e]) { f.boarded[e] = 0; for (let i = 0; i < s.boarders.n; i++) if (s.boarders.uid[i] === uid) s.boarders.uid[i] = 0; } // no foe has uid 0
}

// --- Signal Flares (GUN-17) ----------------------------------------------------

// Flare n of the run comes down n × 137.5° round from east, distPx[n mod 4] from here.
export function fireFlares(s, g, dt) {
  const p = s.ship, fl = s.flares;
  g.timer -= dt;
  if (g.timer > EPS) return;
  for (let k = 0; k < g.flares && fl.n < fl.cap; k++) {
    const n = s.flareCount++, a = n * SPIRAL, d = g.distPx[n % g.distPx.length], i = fl.n++;
    fl.num[i] = n; fl.sx[i] = p.x; fl.sy[i] = p.y; fl.x[i] = p.x + Math.cos(a) * d; fl.y[i] = p.y + Math.sin(a) * d;
    fl.fired[i] = s.tick; fl.land[i] = s.tick + ticksOf(s, g.flightSec); fl.out[i] = fl.land[i] + ticksOf(s, g.burnSec);
    fl.every[i] = ticksOf(s, g.burnTickSec); fl.r[i] = g.patchPx; fl.dmg[i] = g.damage * s.stats.damageMult; fl.src[i] = g.code;
  }
  emit(s, EV.LOB, p.x, p.y);
  g.timer = cooldownOf(s, g);
}

// The flare step: every patch burns at landing and every burnTickSec after, until burnSec.
export function updateFlares(s) {
  const fl = s.flares, f = s.foes, out = s.scratch;
  for (let i = fl.n - 1; i >= 0; i--) {
    const t = s.tick - fl.land[i];
    if (t < 0) continue;
    if (s.tick >= fl.out[i]) { emit(s, EV.FLARE_OUT, fl.x[i], fl.y[i], fl.r[i]); removeAt(fl, i); continue; }
    if (t % fl.every[i] !== 0) continue;
    const m = queryCircle(s.grid, f.x, f.y, f.r, fl.x[i], fl.y[i], fl.r[i], out, out.length);
    for (let k = 0; k < m; k++) if (targetable(s, out[k])) hitFoe(s, out[k], fl.dmg[i], fl.src[i]);
  }
}
