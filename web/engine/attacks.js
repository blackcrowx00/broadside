// Attacks that show on the water first, then land (WHIRL-9, KRAK rules). Written for any
// boss: a boss adds a warning, and when its time is up everything under it is hit once.
//
// A warning: { shape, x, y, ... , age, ticks, dmg, uid, ink }
//   'lane'   from (x, y) along angle a, `len` long and `wide` across
//   'circle' round (x, y), radius r
//   'gap'    the safe slice of a ring of shots, 'spin' a spiral about to turn `dir`, 'bubbles' where a crab
//            comes up: these only tell (BOSS-16 to BOSS-18)
//   'arc'    a slice of the circle radius r round (x, y), `spread` radians wide, its middle at a
// uid: the foe that makes it (it is called off if that foe sinks first), or 0. Pure.
import { emit, EV, hitShip, hitByBoss, wrapAngle, tickHz } from './sim.js'; // used only when called, like gear.js
import { hullBase } from './hulls.js';

export function warn(s, w, sec) {
  s.warns.push({ a: 0, r: 0, len: 0, wide: 0, spread: 0, uid: 0, ink: null, dmg: 0, ...w, age: 0, ticks: Math.max(1, Math.round(sec * tickHz(s))) });
}

// Does a circle at (x, y) of radius r reach into this warning's shape?
export function under(w, x, y, r) {
  const dx = x - w.x, dy = y - w.y, d = Math.hypot(dx, dy);
  if (w.shape === 'circle' || w.shape === 'bubbles') return d <= w.r + r;
  const c = Math.cos(w.a), n = Math.sin(w.a);
  if (w.shape === 'lane') {
    const t = Math.max(0, Math.min(w.len, dx * c + dy * n));
    return Math.hypot(dx - c * t, dy - n * t) <= w.wide / 2 + r;
  }
  if (d > w.r + r) return false;
  if (d <= r) return true;
  return Math.abs(wrapAngle(Math.atan2(dy, dx) - w.a)) <= w.spread / 2 + Math.asin(Math.min(1, r / d));
}

// One tick: age each warning; the ones that are due land, in the order they were made.
export function updateWarnings(s) {
  const p = s.ship, R = hullBase(s.data, s.hull).radiusPx, f = s.foes, left = [];
  for (const w of s.warns) {
    if (w.uid) {
      let alive = false;
      for (let i = 0; i < f.n && !alive; i++) alive = f.uid[i] === w.uid && f.hp[i] > 0;
      if (!alive) continue;
    }
    if (++w.age < w.ticks) { left.push(w); continue; }
    emit(s, EV.SLAM, w.x, w.y, w.shape === 'lane' ? w.len : w.r);
    if (w.dmg > 0 && under(w, p.x, p.y, R)) (s.boss ? hitByBoss : hitShip)(s, w.dmg, p.x, p.y);
    if (w.ink) s.inks.push({ x: w.x, y: w.y, r: w.r, slowPct: w.ink.slowPct, left: Math.round(w.ink.sec * tickHz(s)) });
  }
  s.warns = left;
  if (s.inks.length) { for (const k of s.inks) k.left--; s.inks = s.inks.filter(k => k.left > 0); }
}

// KRAK-5: the part of its speed the ship keeps in ink (patches don't add up).
export function inkMult(s) {
  let m = 1;
  for (const k of s.inks) if (Math.hypot(s.ship.x - k.x, s.ship.y - k.y) < k.r) m = Math.min(m, 1 - k.slowPct / 100);
  return m;
}
