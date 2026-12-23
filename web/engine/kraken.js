// The Kraken (KRAK rules): arms rise round the arena's middle and strike; when a set is
// sunk the head comes up for a while; then the next set rises. s.arena.mind holds its state.
// An arm's `aux`: 0 upright, 1 striking (its warning shows), 2 lying where it slammed.
// `wob`: the time of its next strike on its own timer; `hx`: how many strikes it has made;
// `hy`: the angle of its last one. act 1 = still under water (it can't be hit or hit you).
import { spawnFoe, tickHz } from './sim.js';
import { rand } from './rng.js';
import { warn } from './attacks.js';

const EPS = 1e-9, RAD = Math.PI / 180;
const mult = (s, k) => k.damageMult[s.leg - 1];
const ticksOf = (s, sec) => Math.round(sec * tickHz(s));

export function startKraken(s) {
  const A = s.arena;
  A.mind = { phase: 'arms', ticks: 0, sets: 0, inked: false };
  s.foes.act[headIndex(s)] = 1;
  raiseArms(s);
}

export function headIndex(s) {
  for (let i = 0; i < s.foes.n; i++) if (s.foes.uid[i] === s.arena.uid) return i;
  return -1;
}

// KRAK-1: a set of arms, evenly round the middle, turned by a drawn angle. Each shows as a circle first.
function raiseArms(s) {
  const A = s.arena, k = s.defs[s.typeIndex[A.boss]], f = s.foes, n = k.arms[s.leg - 1], a0 = rand(s.rng.whirl) * 2 * Math.PI;
  A.mind.phase = 'arms'; A.mind.ticks = 0; A.mind.sets++;
  for (let j = 0; j < n; j++) {
    const a = a0 + j * 2 * Math.PI / n, x = A.x + Math.cos(a) * k.armRingPx, y = A.y + Math.sin(a) * k.armRingPx;
    const uid = spawnFoe(s, 'krakenArm', x, y);
    if (uid < 0) continue;
    const i = f.n - 1;
    f.hp[i] = A.maxHp * k.armShare / n; f.act[i] = 1; f.dmg[i] *= mult(s, k);
    f.wob[i] = k.riseSec + (A.mind.sets === 1 ? k.introSec : 0) + k.firstSec + j * k.gapSec; f.hx[i] = 0; f.hy[i] = 0;
    warn(s, { shape: 'circle', x, y, r: k.risePx, dmg: k.riseDamage * mult(s, k), uid }, k.riseSec);
  }
}

export function updateKraken(s) {
  const A = s.arena, m = A.mind, k = s.defs[s.typeIndex[A.boss]], f = s.foes, p = s.ship, h = headIndex(s);
  if (h < 0 || f.hp[h] <= 0) return;
  m.ticks++;
  if (m.phase === 'arms') {
    let arms = 0;
    for (let i = 0; i < f.n; i++) if (i !== h && f.hp[i] > 0) { arms++; moveArm(s, k, i); }
    if (arms) return;
    // KRAK-4: the set is sunk. The water boils where the head will come up.
    m.phase = 'rising'; m.ticks = 0;
    warn(s, { shape: 'circle', x: A.x, y: A.y, r: k.radiusPx + 6, dmg: k.riseDamage * mult(s, k), uid: A.uid }, k.riseSec);
  } else if (m.phase === 'rising') {
    if (m.ticks >= ticksOf(s, k.riseSec)) { m.phase = 'head'; m.ticks = 0; m.inked = false; f.act[h] = 0; }
  } else if (m.phase === 'head') {
    if (s.leg >= k.inkLeg && !m.inked && m.ticks >= ticksOf(s, k.inkAtSec)) { // KRAK-5
      m.inked = true;
      const a0 = rand(s.rng.whirl) * 2 * Math.PI;
      for (let j = 0; j < k.inkCount; j++) {
        const a = a0 + j * 2 * Math.PI / k.inkCount;
        warn(s, { shape: 'circle', x: p.x + Math.cos(a) * k.inkSpreadPx, y: p.y + Math.sin(a) * k.inkSpreadPx, r: k.inkPx, ink: { slowPct: k.inkSlowPct, sec: k.inkSec }, uid: A.uid }, k.inkWarnSec);
      }
    }
    if (m.ticks >= ticksOf(s, k.headUpSec)) { f.act[h] = 1; raiseArms(s); }
  }
}

function moveArm(s, k, i) {
  const f = s.foes, p = s.ship, t = f.timer[i];
  if (f.act[i]) { if (t >= k.riseSec - EPS) f.act[i] = 0; else return; }
  if (f.aux[i] === 0) {
    if (t < f.wob[i] - EPS || Math.hypot(p.x - f.x[i], p.y - f.y[i]) > k.reachPx) return; // out of reach: it waits
    const a = Math.atan2(p.y - f.y[i], p.x - f.x[i]), sweep = s.leg >= k.sweepLeg && (f.hx[i] + 1) % k.sweepEvery === 0;
    f.hx[i]++; f.hy[i] = a; f.aux[i] = 1;
    if (sweep) { // KRAK-3
      warn(s, { shape: 'arc', x: f.x[i], y: f.y[i], a, r: k.sweepPx, spread: k.sweepDeg * RAD, dmg: k.sweepDamage * mult(s, k), uid: f.uid[i] }, k.sweepWarnSec);
      f.wob[i] = t + k.sweepWarnSec;
    } else { // KRAK-2
      warn(s, { shape: 'lane', x: f.x[i], y: f.y[i], a, len: k.reachPx, wide: k.slamWidePx, dmg: k.slamDamage * mult(s, k), uid: f.uid[i] }, k.slamWarnSec);
      f.wob[i] = t + k.slamWarnSec;
    }
  } else if (t >= f.wob[i] - EPS) {
    const swept = (f.hx[i] % k.sweepEvery === 0) && s.leg >= k.sweepLeg;
    if (f.aux[i] === 1 && !swept) { f.aux[i] = 2; f.wob[i] = t + k.downSec; } // it lies still
    else { f.aux[i] = 0; f.wob[i] = t + k.restSec; }
  }
}
