// The Leviathan (LEV rules): a great sea serpent whose long body follows wherever its head has been. It
// lunges, thrashes its whole body, and dives to coil round the ship and crush it. Its coils are foes of their
// own that pass what hits them on to it (`body`, sim.js hitFoe). mind.path is where its head has been, newest
// first, a point every STEP px. Written as strikes (strikes.js). Pure.
import { spawnFoe, tickHz } from './sim.js';
import { startStriker, updateStriker, strike, kindOf, cruise, rush, rushLane, ticksOf } from './strikes.js';
import { keepIn } from './whirl.js';

const STEP = 2;

export function startLeviathan(s) {
  startStriker(s);
  const k = kindOf(s), f = s.foes, m = s.arena.mind, x = f.x[0], y = f.y[0];
  m.path = [];
  for (let j = 0; j <= (k.coils + 1) * k.coilEveryPx / STEP; j++) { const a = j * STEP / k.cruisePx; m.path.push([x + k.cruisePx * Math.sin(a), y + k.cruisePx * (1 - Math.cos(a))]); } // it starts already curled
  for (let j = 1; j <= k.coils; j++) {
    const [cx, cy] = m.path[j * k.coilEveryPx / STEP];
    if (spawnFoe(s, j === k.coils ? 'leviathanTail' : 'leviathanCoil', cx, cy) < 0) continue;
    f.hp[f.n - 1] = s.arena.maxHp; f.dmg[f.n - 1] *= k.damageMult[s.leg - 1]; f.hx[f.n - 1] = 0; f.hy[f.n - 1] = 0;
  }
}

// LEV-2: the coils along the way its head came. Under water, they are too.
function follow(s, k, i) {
  const f = s.foes, path = s.arena.mind.path, hx = f.x[i], hy = f.y[i];
  for (;;) {
    const [px, py] = path[0], d = Math.hypot(hx - px, hy - py);
    if (d < STEP) break;
    path.unshift([px + (hx - px) / d * STEP, py + (hy - py) / d * STEP]);
  }
  path.length = Math.min(path.length, (k.coils + 1) * k.coilEveryPx / STEP + 1);
  const part = Math.hypot(hx - path[0][0], hy - path[0][1]) / STEP;
  for (let j = 0, n = 0; j < f.n; j++) {
    if (j === i || !s.defs[f.type[j]].body) continue;
    const q = Math.min(path.length - 1, ++n * k.coilEveryPx / STEP), [ax, ay] = path[q], [bx, by] = path[q - 1];
    f.hx[j] = (ax + (bx - ax) * part - f.x[j]) * tickHz(s); f.hy[j] = (ay + (by - ay) * part - f.y[j]) * tickHz(s);
    f.act[j] = f.act[i];
  }
}

const MOVES = {
  always: follow,
  rest: cruise,

  // LEV-3 ('ram' is the rush itself, which the engine knows).
  lunge(s, k, i, t) {
    if (t === 0) rushLane(s, k, i, Math.atan2(s.ship.y - s.foes.y[i], s.ship.x - s.foes.x[i]), k.lungeWarnSec);
    return t < ticksOf(s, k.lungeWarnSec) || 'ram';
  },
  ram: (s, k, i) => rush(s, i, k.lungePxPerSec) || 'daze',

  // LEV-4: the water round every other coil and its head breaks at once.
  thrash(s, k, i, t) {
    if (t === 0) for (let j = 0, n = 0; j < s.foes.n; j++) if (j === i || (s.defs[s.foes.type[j]].body && n++ % 2)) strike(s, { shape: 'circle', x: s.foes.x[j], y: s.foes.y[j], r: k.thrashPx, dmg: k.thrashDamage }, k.thrashWarnSec);
    return t < ticksOf(s, k.thrashWarnSec);
  },

  // LEV-5: it dives and circles the ship; when the circle is full, it squeezes.
  coil(s, k, i, t) {
    const f = s.foes, m = s.arena.mind;
    if (t === 0) {
      m.spots = [keepIn(s, s.ship.x, s.ship.y, k.coilInPx)]; f.act[i] = 1;
      strike(s, { shape: 'circle', x: m.spots[0][0], y: m.spots[0][1], r: k.coilPx, dmg: k.coilDamage }, k.coilSec);
    }
    if (t >= ticksOf(s, k.coilSec)) { f.act[i] = 0; return false; }
    const [cx, cy] = m.spots[0], dx = f.x[i] - cx, dy = f.y[i] - cy, d = Math.hypot(dx, dy) || 1, r = k.coilPx - k.radiusPx, out = Math.max(-1, Math.min(1, (r - d) / 12)), round = Math.sqrt(1 - out * out);
    f.hx[i] = (dx / d * out - dy / d * round) * k.coilPxPerSec; f.hy[i] = (dy / d * out + dx / d * round) * k.coilPxPerSec;
    return true;
  },
};

export const updateLeviathan = s => updateStriker(s, MOVES);
