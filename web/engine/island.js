// The start island (ISLE rules): a small map to walk on, and the places on it. Pure, like cave.js.
import { moveBody } from './walk.js';
import { createCat, catStep } from './cat.js';

const LAND = new Set('#=Tob'), FULL = 'Tob';
export function createIsland(data) {
  const I = data.island, px = data.foot.tilePx, h = I.map.length, w = I.map[0].length;
  const kind = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : I.map[y][x]);
  // A corner is land if all four tiles round it are; a tile's four corners pick its piece of shore (0 sea to 15 land).
  const corner = (x, y) => LAND.has(kind(x - 1, y - 1)) && LAND.has(kind(x, y - 1)) && LAND.has(kind(x - 1, y)) && LAND.has(kind(x, y));
  const shore = [], block = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = y * w + x, c = kind(x, y);
    // The pier isn't land: the beach runs on under it only where there is land beside it.
    shore[t] = corner(x, y) | corner(x + 1, y) << 1 | corner(x, y + 1) << 2 | corner(x + 1, y + 1) << 3;
    block[t] = c === '=' || (shore[t] === 15 && !FULL.includes(c)) ? 0 : 1;
    for (const p of Object.values(I.places)) if (p.solid) { const [a, b, pw, ph] = p.solid; if (x + 0.5 > a && x + 0.5 < a + pw && y + 0.5 > b && y + 0.5 < b + ph) block[t] = 1; }
  }
  const me = { x: I.start[0] * px, y: I.start[1] * px, r: data.foot.radiusPx, face: Math.PI / 2, moving: false };
  return { data, tick: 0, map: { w, h, px, block }, shore, kind, me, cat: createCat(me), enter: null, inside: '' };
}

// ISLE-2: one tick of walking, as in the cave.
export function islandStep(s, { mx = 0, my = 0 }) {
  if (s.enter) { s.cat.moving = false; s.cat.still++; return walkIn(s); } // the cat waits outside
  const m = s.me, d = Math.hypot(mx, my), v = s.data.foot.speedPxPerSec / s.data.sim.tickHz / Math.max(1, d);
  s.tick++;
  m.moving = d > 0;
  if (!m.moving) { catStep(s); return s; }
  m.face = Math.atan2(my, mx);
  moveBody(s.map, m, mx * v, my * v, true);
  catStep(s); // CAT-1
  return s;
}

// ISLE-7: the pirate walks to the door and through it; then `inside` names the place. False where there is no door.
export function islandEnter(s, id) {
  const p = s.data.island.places[id];
  if (s.enter || !p.door) return false;
  s.enter = { id, t: 0, x: s.me.x, y: s.me.y };
  return true;
}
function walkIn(s) {
  const E = s.enter, p = s.data.island.places[E.id], px = s.map.px, k = Math.min(1, ++E.t / (s.data.island.enterSec * s.data.sim.tickHz)), m = s.me;
  const go = (from, to, u) => from + (to - from) * Math.max(0, Math.min(1, u));
  s.tick++; m.moving = true; m.face = -Math.PI / 2;
  m.x = go(E.x, p.door * px, k * 2); m.y = go(E.y, p.base * px - 7, k * 1.5 - 0.5); // to the front of it, then in
  if (k === 1) { s.inside = E.id; s.enter = null; m.moving = false; }
  return s;
}
// Out again: before the door, looking at the beach.
export function islandLeave(s) {
  const id = s.inside || (s.enter && s.enter.id); s.enter = null; s.inside = '';
  if (!id) return s;
  const p = s.data.island.places[id]; [s.me.x, s.me.y] = [p.door * s.map.px, p.at[1] * s.map.px]; s.me.face = Math.PI / 2; s.me.moving = false;
  return s;
}
// ISLE-6: how far each door is open, 0 to 1, moved on by dt seconds: open while the pirate is near it or in it.
export function islandDoors(s, open, dt, shut = () => false) {
  const near = s.enter ? s.enter.id : s.inside || islandNear(s), step = dt / s.data.island.doorSec;
  for (const [id, p] of Object.entries(s.data.island.places)) if (p.door) open[id] = Math.max(0, Math.min(1, (open[id] || 0) + (id === near && !shut(id) ? step : -step)));
  return open;
}

// ISLE-3: the place whose button shows, or null.
export function islandNear(s) {
  let best = null, least = Infinity;
  for (const [id, p] of Object.entries(s.data.island.places)) {
    const d = Math.hypot(p.at[0] * s.map.px - s.me.x, p.at[1] * s.map.px - s.me.y);
    if (d <= p.near * s.map.px && d < least) { least = d; best = id; }
  }
  return best;
}
