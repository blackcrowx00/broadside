// The Ghost Admiral (ADM rules): it sails round the arena and strikes, fades out, and comes back
// somewhere else with ghost boats, or (leg 3) ramming. s.arena.mind holds its state:
//   phase 'solid' | 'fade' | 'show' (its way back shows) | 'ram' | 'daze', and `ticks` in it
//   next  the tick of this phase the next strike starts, left: shells still to call in this strike
//   strikes, sets: how many strikes and returns so far (they take turns); a: the way it rams
// It and its boats move by hx, hy (px a second, MOVE.sail); act 1 = faded. Every draw is from the whirl stream. Pure.
import { spawnFoe, tickHz } from './sim.js';
import { rand } from './rng.js';
import { warn } from './attacks.js';

const RAD = Math.PI / 180, TURN = 2 * Math.PI;
const ticksOf = (s, sec) => Math.round(sec * tickHz(s));
const kind = s => s.defs[s.typeIndex[s.arena.boss]];
const mult = s => kind(s).damageMult[s.leg - 1];

function bossAt(s) {
  for (let i = 0; i < s.foes.n; i++) if (s.foes.uid[i] === s.arena.uid) return i;
  return -1;
}

export function startAdmiral(s) {
  s.arena.mind = { phase: 'solid', ticks: 0, sets: 0, strikes: 0, next: ticksOf(s, kind(s).introSec), left: 0, a: 0 };
}

// ADM-8: how far it can sail along angle a before its edge meets the ring.
function toRing(s, x, y, a) {
  const A = s.arena, r = A.r - kind(s).radiusPx, dx = x - A.x, dy = y - A.y, c = dx * Math.cos(a) + dy * Math.sin(a);
  return Math.max(0, -c + Math.sqrt(Math.max(0, c * c - (dx * dx + dy * dy) + r * r)));
}

export function updateAdmiral(s) {
  const A = s.arena, m = A.mind, k = kind(s), f = s.foes, i = bossAt(s);
  if (i < 0 || f.hp[i] <= 0) return;
  const t = ++m.ticks, to = phase => { m.phase = phase; m.ticks = 0; };
  f.hx[i] = 0; f.hy[i] = 0;
  sailBoats(s, k, i);
  if (m.phase === 'solid') {
    if (m.left > 0) { if (t >= m.next) shell(s, k); return; }
    if (t >= ticksOf(s, k.solidSec)) { to('fade'); f.act[i] = 1; return; } // ADM-2
    const shells = m.strikes % 2 === 1, busy = shells ? k.shellEverySec * (k.shellCount - 1) + k.shellWarnSec : k.laneWarnSec;
    if (t >= m.next && t + ticksOf(s, busy) <= ticksOf(s, k.solidSec)) { // only a strike it can finish
      m.strikes++;
      if (shells) { m.left = k.shellCount; shell(s, k); } else broadside(s, k, i);
      m.next = shells ? m.next : t + ticksOf(s, k.laneWarnSec + k.restSec);
    }
    if (!s.warns.some(w => w.uid === A.uid)) cruise(s, k, i); // it lies still while it aims
  } else if (m.phase === 'fade') {
    if (t >= ticksOf(s, k.fadeSec - k.showSec)) { to('show'); comeBack(s, k, i); }
  } else if (m.phase === 'show') {
    if (t < ticksOf(s, m.ramming ? k.ramWarnSec : k.showSec)) return;
    f.act[i] = 0; f.touchCd[i] = 0;
    launch(s, k);
    if (m.ramming) { m.touched = false; to('ram'); rush(s, k, i); } else { f.touchCd[i] = s.data.foe.touchCooldownSec; solid(s, k); } // the circle was its one hit
  } else if (m.phase === 'ram') rush(s, k, i);
  else if (t >= ticksOf(s, k.dazeSec)) solid(s, k);
}

function solid(s, k) { const m = s.arena.mind; m.phase = 'solid'; m.ticks = 0; m.next = ticksOf(s, k.restSec); }

// ADM-3: round the arena at cruisePx from its middle.
function cruise(s, k, i) {
  const A = s.arena, f = s.foes, dx = f.x[i] - A.x, dy = f.y[i] - A.y, d = Math.hypot(dx, dy), c = d > 1e-6 ? dx / d : 0, n = d > 1e-6 ? dy / d : -1;
  const out = Math.max(-1, Math.min(1, (k.cruisePx - d) / 20)), round = Math.sqrt(1 - out * out);
  f.hx[i] = (c * out - n * round) * k.cruisePxPerSec; f.hy[i] = (n * out + c * round) * k.cruisePxPerSec;
}

// ADM-4: lanes side by side, the middle one through the ship, with room for a ship between them.
function broadside(s, k, i) {
  const f = s.foes, p = s.ship, a = Math.atan2(p.y - f.y[i], p.x - f.x[i]);
  for (let j = 0; j < k.laneCount; j++) {
    const off = (j - (k.laneCount - 1) / 2) * k.laneEveryPx;
    warn(s, { shape: 'lane', x: f.x[i] - Math.sin(a) * off, y: f.y[i] + Math.cos(a) * off, a, len: 2 * s.arena.r, wide: k.laneWidePx, dmg: k.laneDamage * mult(s), uid: s.arena.uid }, k.laneWarnSec);
  }
}

// ADM-5: one shell after another, each at where the ship is when its circle shows.
function shell(s, k) {
  const m = s.arena.mind;
  warn(s, { shape: 'circle', x: s.ship.x, y: s.ship.y, r: k.shellPx, dmg: k.shellDamage * mult(s), uid: s.arena.uid }, k.shellWarnSec);
  m.next += ticksOf(s, --m.left > 0 ? k.shellEverySec : k.shellWarnSec + k.restSec);
}

// ADM-2, ADM-6, ADM-7: where it comes back, and where its boats will.
function comeBack(s, k, i) {
  const A = s.arena, m = A.mind, f = s.foes, p = s.ship, a0 = rand(s.rng.whirl) * TURN;
  m.sets++;
  m.ramming = s.leg >= k.ramLeg && m.sets % k.ramEvery === 0;
  // The first of 16 even turns of the drawn angle that is far enough from the ship; or the farthest.
  let best = null, far = -1;
  for (let j = 0; j < 16; j++) {
    const a = a0 + j * TURN / 16, back = m.ramming ? toRing(s, p.x, p.y, a + Math.PI) : 0;
    const x = m.ramming ? p.x - Math.cos(a) * back : A.x + Math.cos(a) * k.cruisePx, y = m.ramming ? p.y - Math.sin(a) * back : A.y + Math.sin(a) * k.cruisePx;
    const d = Math.hypot(x - p.x, y - p.y);
    if (d > far) { far = d; best = { x, y, a }; }
    if (d >= k.clearPx) break;
  }
  f.x[i] = best.x; f.y[i] = best.y; m.a = best.a;
  if (m.ramming) warn(s, { shape: 'lane', x: best.x, y: best.y, a: best.a, len: toRing(s, best.x, best.y, best.a) + k.radiusPx, wide: 2 * k.radiusPx, uid: A.uid }, k.ramWarnSec); // it hurts by its touch
  else warn(s, { shape: 'circle', x: best.x, y: best.y, r: k.radiusPx + 4, dmg: k.touchDamage * mult(s), uid: A.uid }, k.showSec);
  // ADM-6: the boats come up on the far side of the arena from the ship.
  let afloat = 0;
  for (let j = 0; j < f.n; j++) if (j !== i && f.hp[j] > 0) afloat++;
  const n = Math.min(k.boats[s.leg - 1], k.boatMax - afloat), away = Math.atan2(A.y - p.y, A.x - p.x);
  m.spots = [];
  for (let j = 0; j < n; j++) {
    const a = away + (j - (n - 1) / 2) * k.boatSpreadDeg * RAD, r = A.r - k.boatInPx, x = A.x + Math.cos(a) * r, y = A.y + Math.sin(a) * r;
    m.spots.push([x, y]);
    warn(s, { shape: 'bubbles', x, y, r: 10, uid: A.uid }, m.ramming ? k.ramWarnSec : k.showSec);
  }
}

function launch(s, k) {
  const m = s.arena.mind, f = s.foes;
  for (const [x, y] of m.spots || []) {
    if (spawnFoe(s, 'ghostBoat', x, y) < 0) continue;
    const j = f.n - 1;
    f.hp[j] = s.arena.maxHp * k.boatShare; f.dmg[j] *= mult(s); f.hx[j] = 0; f.hy[j] = 0;
  }
  m.spots = [];
}

function sailBoats(s, k, boss) {
  const f = s.foes, p = s.ship;
  for (let j = 0; j < f.n; j++) {
    if (j === boss || f.hp[j] <= 0) continue;
    const dx = p.x - f.x[j], dy = p.y - f.y[j], d = Math.hypot(dx, dy) || 1;
    f.hx[j] = dx / d * k.boatPxPerSec; f.hy[j] = dy / d * k.boatPxPerSec;
  }
}

// ADM-7: down its lane to the ring, one touch at most; then it lies still and harmless.
function rush(s, k, i) {
  const m = s.arena.mind, f = s.foes, left = toRing(s, f.x[i], f.y[i], m.a), v = Math.min(k.ramPxPerSec, left * tickHz(s));
  if (left <= 0.01) { m.phase = 'daze'; m.ticks = 0; return; }
  f.hx[i] = Math.cos(m.a) * v; f.hy[i] = Math.sin(m.a) * v;
}

// Where its touch does no harm: dazed, or after the one touch of a ram. (Faded, it isn't there at all.)
export const admiralHarmless = s => { const m = s.arena && s.arena.mind; return !!m && (m.phase === 'daze' || (m.phase === 'ram' && m.touched)); };
export const admiralRushing = s => !!s.arena && s.arena.mind.phase === 'ram';
