// The start island (ISLE rules): a small map to walk on, and the places on it. Pure, like cave.js.
import { moveBody } from './walk.js';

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
  return { data, tick: 0, map: { w, h, px, block }, shore, kind, me: { x: I.start[0] * px, y: I.start[1] * px, r: data.foot.radiusPx, face: Math.PI / 2, moving: false } };
}

// ISLE-2: one tick of walking, as in the cave.
export function islandStep(s, { mx = 0, my = 0 }) {
  const m = s.me, d = Math.hypot(mx, my), v = s.data.foot.speedPxPerSec / s.data.sim.tickHz / Math.max(1, d);
  s.tick++;
  m.moving = d > 0;
  if (!m.moving) return s;
  m.face = Math.atan2(my, mx);
  moveBody(s.map, m, mx * v, my * v, true);
  return s;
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
