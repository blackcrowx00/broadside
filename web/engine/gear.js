// The Harpoon Line, Boarding Crew and Signal Flares (docs/RULES.md: GUN-11,
// GUN-15 to GUN-17), what they evolve into (Tide-Taker Line EVO-9, Boarding
// Party EVO-12, Starfall EVO-14) and Storm Parrot's lightning (EVO-8). Pure,
// like sim.js, which calls the fire functions in slot order and then one update
// function each per tick. No random draws, and no foe looks at every other foe:
// a hook, a boarder or a patch each does at most a few grid lookups or one pass
// over the foes a tick.
//
// Hooks and boarders remember their foe by its uid, which no other foe in the run
// ever gets, so nothing carries over when a pool slot is used again. `at` is only
// where that foe was last found.
import { hitFoe, blast, isDiving, emit, removeAt, cooldownOf, targetable, tickHz, SPIRAL, EV } from './sim.js'; // used only when called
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

// GUN-11: the k toughest targetable foes, into s.best: most hit points left, then
// nearer, then lower uid. With `range`: within it, and not on a hook already (GUN-15).
// Without: inside the reference view (EVO-8, EVO-14).
function toughestTargets(s, k, range = 0) {
  const f = s.foes, p = s.ship, best = s.best, bestD = s.bestD, r2 = range * range;
  const hw = s.data.view.refW / 2, hh = s.data.view.refH / 2;
  k = Math.min(k, best.length);
  let n = 0;
  if (k <= 0) return 0;
  const before = (i, d2, j) => { // does foe i (at distance² d2) come before the j-th best?
    const e = best[j];
    return f.hp[i] !== f.hp[e] ? f.hp[i] > f.hp[e] : d2 !== bestD[j] ? d2 < bestD[j] : f.uid[i] < f.uid[e];
  };
  for (let i = 0; i < f.n; i++) {
    const dx = f.x[i] - p.x, dy = f.y[i] - p.y, d2 = dx * dx + dy * dy;
    if (range > 0 ? d2 > r2 || f.pull[i] > 0 : Math.abs(dx) > hw || Math.abs(dy) > hh) continue;
    if (!targetable(s, i)) continue;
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
  const n = toughestTargets(s, Math.min(g.hooks, h.cap - h.n), g.rangePx);
  if (n === 0) { g.timer = 0; return; } // GUN-1: stays ready
  for (let k = 0; k < n; k++) {
    const e = s.best[k];
    hitFoe(s, e, g.damage * s.stats.damageMult, g.code);
    const drag = f.hp[e] > 0 && !s.defs[f.type[e]].boss && s.defs[f.type[e]].move !== 'nest' && !s.defs[f.type[e]].hazard; // FOE-24, WILD-6: a nest or a rock stays put
    // k 1: a drag follows, so the drawing stays on the foe (one already within stopPx is only struck).
    emit(s, EV.HARPOON, f.x[e], f.y[e], 0, drag && Math.sqrt(s.bestD[k]) > g.stopPx ? 1 : 0);
    if (!drag) continue;
    f.pull[e] = g.pullPx / g.pullSec; // updateFoes moves it
    const i = h.n++;
    h.uid[i] = f.uid[e]; h.at[i] = e; h.since[i] = s.tick; h.end[i] = s.tick + ticksOf(s, g.pullSec);
    h.x[i] = f.x[e]; h.y[i] = f.y[e]; h.stop[i] = g.stopPx; h.dmg[i] = g.dragDamage * s.stats.damageMult; h.src[i] = g.code; h.nHit[i] = 0;
    h.whip[i] = (g.whipDamage || 0) * s.stats.damageMult; h.whipR[i] = g.whipPx || 0; // EVO-9
  }
  g.timer = cooldownOf(s, g);
}

// The harpoon step: the dragged foe hurts every other foe it overlaps, once a drag;
// then the drag ends if its time is up, the foe is close enough, or it sank or dived.
// EVO-9: Tide-Taker's drags end in a whip crack where the foe is, unless it dived.
export function updateHarpoons(s) {
  const h = s.harpoons, f = s.foes, p = s.ship, out = s.scratch, MEM = s.data.limits.harpoonHitMemory;
  for (let i = h.n - 1; i >= 0; i--) {
    const e = foeOf(s, h, i);
    if (e < 0) { crack(s, i); removeAt(h, i); continue; } // it sank after the last harpoon step (h.x, h.y: where)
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
    if (over) { f.pull[e] = 0; if (!isDiving(s, e)) crack(s, i); removeAt(h, i); }
  }
}
function crack(s, i) {
  const h = s.harpoons;
  if (h.whip[i] > 0) blast(s, h.x[i], h.y[i], h.whipR[i], h.whip[i], h.src[i], EV.WHIP);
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
    const done = !g.stay && s.tick >= b.left[i] + ticksOf(s, g.aboardSec); // EVO-12: Boarding Party has no limit
    if (!lost && !done) continue;
    if (e >= 0) f.boarded[e] = 0;
    if (!done && nearestFree(s, 1, b.x[i], b.y[i], g.leapPx, g.recallPx)) { land(s, g, i, s.best[0], b.x[i], b.y[i]); continue; }
    emit(s, EV.BOARDER_HOME, b.x[i], b.y[i]);
    removeAt(b, i);
  }
}

// EVO-12: everyone out comes home now (the Boarding Party has just formed).
export function recallBoarders(s) {
  const b = s.boarders;
  for (let i = b.n - 1; i >= 0; i--) {
    const e = foeOf(s, b, i);
    if (e >= 0) s.foes.boarded[e] = 0;
    emit(s, EV.BOARDER_HOME, b.x[i], b.y[i]);
  }
  b.n = 0;
}

// STORM-5, EVO-9: the storm wall has taken foe e: its hook goes with it, with no whip.
export function unhookFoe(s, e) {
  const h = s.harpoons, uid = s.foes.uid[e];
  for (let i = h.n - 1; i >= 0; i--) if (h.uid[i] === uid) removeAt(h, i);
}

// FOE-6: a foe about to be moved to the spawn ring sheds its hook and its boarder. The
// drag is over where the foe was, in this tick's harpoon step.
export function shedFoe(s, e) {
  const f = s.foes, h = s.harpoons, uid = f.uid[e];
  if (f.pull[e] > 0) { f.pull[e] = 0; for (let i = 0; i < h.n; i++) if (h.uid[i] === uid) h.uid[i] = 0; }
  if (f.boarded[e]) { f.boarded[e] = 0; for (let i = 0; i < s.boarders.n; i++) if (s.boarders.uid[i] === uid) s.boarders.uid[i] = 0; } // no foe has uid 0
}

// --- Signal Flares (GUN-17) ----------------------------------------------------

// Flare n of the run comes down n × 137.5° round from east, distPx[n mod 4] from here.
// EVO-14: Starfall's flares are aimed, one at each of the toughest foes in view; only
// the spares take (and move on) the spiral.
export function fireFlares(s, g, dt) {
  const p = s.ship, fl = s.flares;
  g.timer -= dt;
  if (g.timer > EPS) return;
  const aimed = g.aimed ? toughestTargets(s, g.flares) : 0;
  for (let k = 0; k < g.flares && fl.n < fl.cap; k++) {
    const i = fl.n++;
    fl.sx[i] = p.x; fl.sy[i] = p.y;
    if (k < aimed) { fl.num[i] = s.tick + k; fl.x[i] = s.foes.x[s.best[k]]; fl.y[i] = s.foes.y[s.best[k]]; } // num only varies the drawing
    else {
      const n = s.flareCount++, a = n * SPIRAL, d = g.distPx[n % g.distPx.length];
      fl.num[i] = n; fl.x[i] = p.x + Math.cos(a) * d; fl.y[i] = p.y + Math.sin(a) * d;
    }
    fl.star[i] = (g.starDamage || 0) * s.stats.damageMult;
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
    if (t === 0 && fl.star[i] > 0) blast(s, fl.x[i], fl.y[i], fl.r[i], fl.star[i], fl.src[i], EV.STAR); // EVO-14: before the first burn
    const m = queryCircle(s.grid, f.x, f.y, f.r, fl.x[i], fl.y[i], fl.r[i], out, out.length);
    for (let k = 0; k < m; k++) if (targetable(s, out[k])) hitFoe(s, out[k], fl.dmg[i], fl.src[i]);
  }
}

// UNI-5, Firebird: every trailSec each parrot (the last `count` in the pool) leaves a burning patch where it is.
export function trailFire(s, g, pp, count) {
  g.timer -= 1 / tickHz(s);
  if (g.timer > EPS) return;
  g.timer = g.trailSec;
  const fl = s.flares, k = g.patch;
  for (let j = pp.n - count; j < pp.n && fl.n < fl.cap; j++) {
    const i = fl.n++;
    fl.num[i] = s.tick + j; fl.sx[i] = fl.x[i] = pp.x[j]; fl.sy[i] = fl.y[i] = pp.y[j]; fl.star[i] = 0;
    fl.fired[i] = s.tick; fl.land[i] = s.tick + 1; fl.out[i] = fl.land[i] + ticksOf(s, g.trailBurnSec);
    fl.every[i] = ticksOf(s, k.burnTickSec); fl.r[i] = k.patchPx; fl.dmg[i] = k.damage * s.stats.damageMult * (1 + g.fine / 100); fl.src[i] = g.code;
  }
}

// --- Storm Parrot (EVO-8) --------------------------------------------------------

// In the parrot step, after the parrots' own hits: lightning on the toughest foe in the
// reference view every boltSec (ready until there is one), and every gatherSec every
// gem on the sea starts flying to the ship. Cooldown cuts don't change either clock.
export function stormBolt(s, g) {
  g.timer -= 1 / tickHz(s);
  if (g.timer <= EPS) {
    if (toughestTargets(s, 1)) {
      const e = s.best[0];
      hitFoe(s, e, g.boltDamage * s.stats.damageMult, g.code);
      emit(s, EV.BOLT, s.foes.x[e], s.foes.y[e]);
      g.timer = g.boltSec;
    } else g.timer = 0;
  }
  if (!s.arena && --g.gatherIn <= 0) { s.gems.pull.fill(1, 0, s.gems.n); g.gatherIn = ticksOf(s, g.gatherSec); }
}
