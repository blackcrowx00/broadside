// The Swivel Gun, Grapeshot and Chain Shot (docs/RULES.md: GUN-11 to GUN-14), and
// what they evolve into: Ram Battery (EVO-11), Scrap Storm (EVO-13) and Mast Breaker
// (EVO-10, which is only bigger numbers here).
// Pure, like sim.js, which calls these in slot order. All three send ordinary
// shots (GUN-4, GUN-5: updateShots in sim.js moves them); what differs is when
// they fire and where the shots go. No random draws, and each looks at every foe
// at most once a volley.
import { fireBall, hitFoe, emit, cooldownOf, targetable, nearestTargets, farthestTargets, wrapAngle, EV } from './sim.js'; // used only when called

const EPS = 1e-9, DEG = Math.PI / 180;

// Is any targetable foe within `range` and within ± arc of the heading (to its centre)?
function foeAhead(s, range, arc) {
  const f = s.foes, p = s.ship, r2 = range * range;
  for (let i = 0; i < f.n; i++) {
    const dx = f.x[i] - p.x, dy = f.y[i] - p.y;
    if (dx * dx + dy * dy > r2 || !targetable(s, i)) continue;
    if (Math.abs(wrapAngle(Math.atan2(dy, dx) - p.heading)) <= arc + EPS) return true;
  }
  return false;
}

// GUN-12: `shots` balls straight ahead, side by side gapPx apart, centred on the ship.
export function fireSwivel(s, g, dt) {
  const p = s.ship;
  if (g.ramShots) ramFan(s, g, dt);
  g.timer -= dt;
  if (g.timer > EPS) return;
  if (!foeAhead(s, g.rangePx, g.arcDeg * DEG)) { g.timer = 0; return; } // GUN-1: stays ready
  const nx = -Math.sin(p.heading), ny = Math.cos(p.heading);
  for (let k = 0; k < g.shots; k++) {
    const side = (k - (g.shots - 1) / 2) * g.gapPx;
    fireBall(s, g, p.heading, nx * side, ny * side, k > 0);
  }
  g.timer = cooldownOf(s, g);
}

// EVO-11: foe e has just done touch damage to the ship: it is hurt on the spot. The
// first such foe this tick is where the next fan goes.
export function ramFoe(s, g, e) {
  if (s.touched < 0) s.touched = e;
  hitFoe(s, e, g.ramDamage * s.stats.damageMult, g.code);
}

// EVO-11: the fan, at most one every ramEverySec, only on a tick with a touch. It has
// its own clock, so the normal shots neither wait for it nor are used up by it.
function ramFan(s, g, dt) {
  const p = s.ship, f = s.foes, t = s.touched;
  g.ramWait = Math.max(0, g.ramWait - dt);
  if (t < 0 || g.ramWait > EPS) return;
  fireCone(s, g, Math.atan2(f.y[t] - p.y, f.x[t] - p.x), g.ramShots, g.ramSpreadDeg);
  g.ramWait = g.ramEverySec;
}

// `shots` balls evenly over `deg`, edge to edge, their middle at angle a (GUN-13, EVO-11).
function fireCone(s, g, a, shots, deg) {
  const cone = deg * DEG;
  for (let k = 0; k < shots; k++) fireBall(s, g, a + (shots > 1 ? (k / (shots - 1) - 0.5) * cone : 0), 0, 0, true);
  emit(s, EV.FIRE, s.ship.x, s.ship.y, wrapAngle(a)); // one puff for the whole blast
}

// GUN-13: a cone at the nearest foe in range. EVO-13: Scrap Storm's `cones` full cones,
// evenly turned around the ship, the first at that foe.
export function fireGrapeshot(s, g, dt) {
  const p = s.ship, f = s.foes;
  g.timer -= dt;
  if (g.timer > EPS) return;
  if (nearestTargets(s, 1, g.rangePx) === 0) { g.timer = 0; return; }
  const t = s.best[0], a = Math.atan2(f.y[t] - p.y, f.x[t] - p.x), cones = g.cones || 1;
  for (let c = 0; c < cones; c++) fireCone(s, g, a + c * 2 * Math.PI / cones, g.shots, g.coneDeg);
  g.timer = cooldownOf(s, g);
}

// GUN-14: one chain at each of the farthest foes in the reference view and in range
// (as the Mortar picks, GUN-8); spare chains aren't fired.
export function fireChains(s, g, dt) {
  const p = s.ship, f = s.foes;
  g.timer -= dt;
  if (g.timer > EPS) return;
  const n = farthestTargets(s, g.shots, g.rangePx);
  if (n === 0) { g.timer = 0; return; }
  for (let k = 0; k < n; k++) { const t = s.best[k]; fireBall(s, g, Math.atan2(f.y[t] - p.y, f.x[t] - p.x)); }
  g.timer = cooldownOf(s, g);
}

// GUN-14: slow foe e by pct % for sec. Slows don't add up: a hit replaces the old
// slow only if it is at least as strong. The boss is never slowed.
export function slowFoe(s, e, pct, sec) {
  const f = s.foes;
  if (s.defs[f.type[e]].boss || (f.slowLeft[e] > EPS && f.slowPct[e] > pct)) return;
  f.slowPct[e] = pct; f.slowLeft[e] = sec;
}
