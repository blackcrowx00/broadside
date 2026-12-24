// Plays the cave by itself, for tests, `npm run simulate` and ?auto=1. It fights what comes near, opens the
// chest, smashes things until the way down shows, and climbs out once it has the treasure. Pure.
import { leverNear, caveNear, caveCommand, bossOf, trapNow, canEat, hidden } from './cave.js';
import { steps, downhill, tileAt, middle } from './walk.js';
import { siteNear, cartSpot } from './cavesites.js';
import { THING } from './cavegen.js';

// It eats when it is hurt, and drops a bomb when it is crowded.
// With `deep` it goes on past the treasure (CAVE-37).
export function caveBot(s, deep = false) {
  const C = s.data.cave, m = s.me, go = think(s, deep);
  if (s.mode !== 'walk') return go;
  if (canEat(s) && m.maxHp - m.hp >= C.heals.meat) go.eat = true;
  if (s.bombs && s.lit.length === 0 && s.foes.filter(f => f.awake && Math.hypot(f.x - m.x, f.y - m.y) < C.bombs.blastPx).length >= (bossOf(s) ? 1 : 3)) go.bomb = true;
  // It waits at the edge of spikes that are up or about to be.
  const at = tileAt(s.map, m.x, m.y), on = t => s.traps.find(o => o.t === t), hot = o => o && (trapNow(s, o) !== 'down' || trapNow(s, o, 0.25 * s.hz) !== 'down');
  if (!on(at) && [6, 12].some(d => hot(on(tileAt(s.map, m.x + go.mx * d, m.y + go.my * d))))) { go.mx = 0; go.my = 0; }
  return go;
}
function think(s, deep) {
  if (s.aboard === 'cart') return { mx: 0, my: 0 };
  const m = s.me, near = caveNear(s), trip = lakeTrip(s, near);
  const boss = bossOf(s);
  const out = s.treasure && !deep, goal = out ? s.up : boss ? tileAt(s.map, boss.x, boss.y) : !s.chest.open && s.chest.t >= 0 ? s.chest.t : s.relic ? s.relic.t : s.spot && !s.spot.met ? s.spot.t : s.way ? s.way.t : -1;
  if (out && near === 'up') { caveCommand(s, 'leave'); return { mx: 0, my: 0 }; }
  if (s.chest.open && (near === 'down' || near === 'hole')) { caveCommand(s, 'down'); return { mx: 0, my: 0 }; }
  if (s.spot && !s.spot.met && near === s.spot.kind) { // it buys what it can, and takes a deal while it is well
    if (near === 'trader') s.spot.wares.forEach((w, i) => caveCommand(s, 'buy', i)); else if (m.hp > m.maxHp * 0.7) caveCommand(s, 'deal');
    caveCommand(s, 'met');
  }
  if (!foe0(s) && trip && trip.mx !== undefined) return trip;
  if (s.cart && s.cart.rides === 0 && near === 'cart' && s.chest.open) { caveCommand(s, 'cart'); return { mx: 0, my: 0 }; }
  const riddle = trip || (!out && !boss && s.chest.open && s.tick - s.levelAt < 90 * s.hz ? solve(s) || (s.cart && s.cart.rides === 0 ? { t: tileAt(s.map, ...cartSpot(s)) } : null) : null); // CAVE-39: for a while, not for ever
  let foe = null, fd = Infinity;
  for (const f of s.foes) { const d = Math.hypot(f.x - m.x, f.y - m.y); if (f.awake && d < fd) { fd = d; foe = f; } }
  const G = s.data.cave.guns[s.gun], fire = fd < G.rangePx * 0.8 && (fd > 24 || s.shots > 4);
  // Out of the way of a strike or a flying bone.
  for (const b of s.balls) if (!b.mine && Math.hypot(b.x - m.x, b.y - m.y) < 45) { const v = Math.hypot(b.vx, b.vy); return { mx: -b.vy / v, my: b.vx / v, fire }; }
  // The boss: out of its slam, across its charge and its bones.
  if (boss && boss.awake) {
    const dx = m.x - boss.x, dy = m.y - boss.y, d = Math.hypot(dx, dy) || 1, S = s.data.cave.foes[boss.kind].slam, side = dx * boss.dy - dy * boss.dx < 0 ? 1 : -1;
    if (S && boss.phase === 'warn' && boss.move === 'slam' && d < S.radiusPx + 14) return { mx: dx / d, my: dy / d, fire };
    if ((boss.phase === 'warn' && boss.move !== 'slam' && d < 170) || boss.phase === 'charge') return { mx: -boss.dy * side, my: boss.dx * side, fire };
  }
  // Out of a ring, or off a fire.
  const B = foe && s.data.cave.foes[foe.kind].burst, away = o => { const d = Math.hypot(m.x - o.x, m.y - o.y) || 1; return { mx: (m.x - o.x) / d, my: (m.y - o.y) / d, fire }; };
  if (B && foe.phase === 'warn' && fd < B.radiusPx + 12) return away(foe);
  const hot = s.flames.find(o => Math.hypot(o.x - m.x, o.y - m.y) < o.r + 10);
  if (hot) return away(hot);
  if (foe && !B && foe.phase === 'warn' && fd < 80) return { mx: -foe.dy, my: foe.dx, fire };
  if (foe && fd < (s.data.cave.foes[foe.kind].boss ? 26 : 16)) return { mx: (m.x - foe.x) / (fd || 1), my: (m.y - foe.y) / (fd || 1), fire }; // a step back while the sword loads
  // The nearest thing to smash, or a sleeping foe, if there is nowhere to go yet. Things in the way are smashed.
  const open = t => s.map.block[t] === 0 || s.map.block[t] === THING;
  if (riddle && riddle.mx !== undefined) return { ...riddle, fire };
  let to = riddle ? riddle.t : goal;
  if (to < 0) {
    const d = steps(s.map, tileAt(s.map, m.x, m.y), open);
    for (const t of [...(s.special === 'infested' && s.foes.length ? [] : s.things.map(o => o.t)), ...s.foes.map(f => tileAt(s.map, f.x, f.y))]) if (d[t] >= 0 && (to < 0 || d[t] < d[to])) to = t;
  }
  if (to < 0) return { mx: 0, my: 0, fire };
  if (tileAt(s.map, m.x, m.y) === to) { const [x, y] = middle(s.map, to), d = Math.hypot(x - m.x, y - m.y); return d < 1 ? { mx: 0, my: 0, fire } : { mx: (x - m.x) / d, my: (y - m.y) / d, fire }; }
  const [mx, my] = downhill(s.map, steps(s.map, to, open), m.x, m.y);
  return { mx, my, fire };
}
// The next thing to do for a puzzle: { t }, a tile to go to, { mx, my }, a push, or null.
function solve(s) {
  const P = s.puzzle, m = s.me;
  if (!P) return null;
  if (P.open) { const o = s.drops.find(d => P.door.room.includes(tileAt(s.map, d.x, d.y)) && (d.kind === 'gift' || d.kind === 'gem')); return o ? { t: tileAt(s.map, o.x, o.y) } : null; }
  if (P.kind === 'levers') { const o = P.levers.find(l => l.sign === P.order[P.pulled]); if (leverNear(s) === o) caveCommand(s, 'lever'); return { t: o.t }; }
  const o = P.stones.find(q => !q.down), far = o.plate - o.home, w = s.map.w, up = Math.abs(far) >= w, d = Math.sign(far) * (up ? w : 1), behind = o.t - d, [x, y] = middle(s.map, behind);
  if (Math.sign(o.plate - o.t) !== Math.sign(far)) return null;
  return (up ? Math.abs(m.x - x) : Math.abs(m.y - y)) < 3 && tileAt(s.map, m.x, m.y) === behind ? { mx: up ? 0 : Math.sign(far), my: up ? Math.sign(far) : 0 } : { t: behind };
}
// A shot on its way or a foe right here comes first, except out on the water, where nothing walks.
const foe0 = s => s.aboard !== 'raft' && s.foes.some(f => f.awake && Math.hypot(f.x - s.me.x, f.y - s.me.y) < 60);
// CAVE-41: out to the island for what lies on it, and back. { t }, { mx, my } or null.
function lakeTrip(s, near) {
  if (!s.raft) return null;
  const m = s.me, w = s.map.w, isle = new Set(s.raft.isle), here = tileAt(s.map, m.x, m.y), left = s.drops.filter(o => o.isle && isle.has(tileAt(s.map, o.x, o.y))), out = left.length > 0 && s.chest.open && !bossOf(s) && s.tick - s.levelAt < 90 * s.hz;
  if (s.aboard === 'raft') {
    const ends = t => [t - 1, t + 1, t - w, t + w].some(n => s.map.block[n] === 0 && isle.has(n) === out), d = steps(s.sea, here); let to = -1;
    for (let t = 0; t < d.length; t++) if (d[t] >= 0 && ends(t) && (to < 0 || d[t] < d[to])) to = t;
    if (to !== here) { const [mx, my] = downhill(s.sea, steps(s.sea, to), m.x, m.y); return { mx, my }; }
    const [x, y] = middle(s.map, here), k = Math.hypot(x - m.x, y - m.y);
    if (k < 2 && siteNear(s) === 'shore') { caveCommand(s, 'shore'); return { mx: 0, my: 0 }; }
    return k ? { mx: (x - m.x) / k, my: (y - m.y) / k } : { mx: 0, my: 0 };
  }
  if (isle.has(here) && left.length) return { t: tileAt(s.map, left[0].x, left[0].y) };
  if (!isle.has(here) && !out) return null;
  if (near === 'raft') { caveCommand(s, 'raft'); return { mx: 0, my: 0 }; }
  const rt = tileAt(s.map, s.raft.x, s.raft.y), by = [rt - 1, rt + 1, rt - w, rt + w].find(n => s.map.block[n] === 0 && isle.has(n) === isle.has(here));
  return by === undefined ? null : { t: by };
}
