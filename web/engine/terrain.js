// Seaweed, rocks and islands (TERR rules). The sea has no edge, so nothing is
// stored: the sea is cut into squares, and what lies in one follows from the run
// seed, the leg and the square alone. That draws nothing from the run's own
// streams (DET-4), and a place looks the same when the ship comes back to it.
//
// Every one is a circle, kept gapPx / 2 inside its square, so two are never
// closer than gapPx: no pockets, and nothing can be shut in. It also means that a
// ship or foe can only ever touch the one in its own square (its radius is under
// gapPx / 2; a test checks), so each looks up one square, not the whole sea.
import { makeRng, streamSeed, rand, pickWeighted } from './rng.js';

const KINDS = ['seaweed', 'rocks', 'island'];
const EPS = 1e-9;

// What lies in square (cx, cy) on this leg, or null.
export function terrainAt(data, seed, leg, cx, cy) {
  const t = data.terrain, odds = t[`leg${leg}`];
  const r = makeRng(streamSeed((seed ^ Math.imul(cx, 0x9e3779b1) ^ Math.imul(cy, 0x85ebca77) ^ Math.imul(leg, 0xc2b2ae3d)) >>> 0, 'terrain'));
  const open = 100 - KINDS.reduce((a, k) => a + odds[k], 0);
  const kind = pickWeighted(r, { ...odds, open });
  if (!kind || kind === 'open') return null;
  const radii = t[kind].radiiPx, rad = radii[Math.floor(rand(r) * radii.length)];
  const room = t.cellPx / 2 - rad - t.gapPx / 2;
  const x = Math.round((cx + 0.5) * t.cellPx + (rand(r) * 2 - 1) * room);
  const y = Math.round((cy + 0.5) * t.cellPx + (rand(r) * 2 - 1) * room);
  if (Math.hypot(x, y) < rad + t.clearStartPx) return null; // TERR-2: every leg starts at (0, 0)
  return { kind, x, y, r: rad };
}

// Everything near enough to matter: foes live within foe.recycleDistPx of the ship.
// Worked out again only when the ship enters another square or leg.
export function refreshTerrain(s) {
  const t = s.data.terrain;
  if (!t.enabled) { if (!s.terrain || s.terrain.all.length) s.terrain = { leg: 0, cx: 0, cy: 0, x0: 0, y0: 0, w: 0, cellPx: t.cellPx, grid: [], all: [] }; return; }
  const cx = Math.floor(s.ship.x / t.cellPx), cy = Math.floor(s.ship.y / t.cellPx), had = s.terrain;
  if (had && had.cx === cx && had.cy === cy && had.leg === s.leg) return;
  const n = Math.ceil(s.data.foe.recycleDistPx / t.cellPx), grid = [];
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    // OSEA-3: on the Open Sea a square already near the ship keeps what lies in it when the tide turns.
    const a = cx + i, b = cy + j, x = s.openSea && had ? a - had.x0 : -1, y = s.openSea && had ? b - had.y0 : -1;
    grid.push(x >= 0 && y >= 0 && x < had.w && y < had.w ? had.grid[y * had.w + x] : terrainAt(s.data, s.seed, s.leg, a, b));
  }
  // grid: w × w squares, row by row, the first at square (x0, y0); all: what lies in them.
  s.terrain = { leg: s.leg, cx, cy, x0: cx - n, y0: cy - n, w: 2 * n + 1, cellPx: t.cellPx, grid, all: grid.filter(Boolean) };
}

// What lies in the square that (x, y) is in, or null.
function squareAt(s, x, y) {
  const t = s.terrain, i = Math.floor(x / t.cellPx) - t.x0, j = Math.floor(y / t.cellPx) - t.y0;
  return i >= 0 && j >= 0 && i < t.w && j < t.w ? t.grid[j * t.w + i] : null;
}

export function inWeed(s, x, y) {
  const w = squareAt(s, x, y);
  return !!w && w.kind === 'seaweed' && (x - w.x) ** 2 + (y - w.y) ** 2 < w.r * w.r;
}
// TERR-3: the part of its speed that something at (x, y) keeps.
export const weedMult = (s, x, y) => (inWeed(s, x, y) ? 1 - s.data.terrain.seaweed.slowPct / 100 : 1);

// The rock or island that a circle at (x, y) overlaps, or null.
export function solidAt(s, x, y, r) {
  const b = squareAt(s, x, y);
  if (!b || b.kind === 'seaweed') return null;
  const dx = x - b.x, dy = y - b.y, lim = b.r + r;
  return dx * dx + dy * dy < lim * lim - EPS ? b : null;
}

// The same for a circle too large for one square, such as the Floating Market's dock (OSEA-6): looks through every rock and island about.
export const solidAbout = (s, x, y, r) => s.terrain.all.find(b => b.kind !== 'seaweed' && (x - b.x) ** 2 + (y - b.y) ** 2 < (b.r + r) ** 2 - EPS) || null;

// TERR-4: a circle that overlaps a rock or island is put back at its edge, the nearest way.
export function pushOut(s, x, y, r) {
  const b = solidAt(s, x, y, r);
  if (!b) return null;
  let nx = x - b.x, ny = y - b.y;
  const d = Math.hypot(nx, ny);
  if (d < EPS) { nx = 1; ny = 0; } else { nx /= d; ny /= d; }
  return { x: b.x + nx * (b.r + r), y: b.y + ny * (b.r + r), nx, ny };
}

// TERR-5: a foe up against a rock or island whose way (vx, vy) leads into it goes along
// the edge instead, at the same speed, on the side it was already heading for (`side`
// decides dead ahead). Returns its new [vx, vy], or null: nothing in the way.
export function goRound(s, x, y, r, vx, vy, side) {
  const b = squareAt(s, x, y);
  if (!b || b.kind === 'seaweed') return null;
  const nx = b.x - x, ny = b.y - y, d = Math.hypot(nx, ny);
  if (d > b.r + r + 1 || d < EPS || vx * nx + vy * ny <= 0) return null;
  const v = Math.hypot(vx, vy), cross = (nx * vy - ny * vx) / (d * v || 1);
  const way = Math.abs(cross) > 0.02 ? Math.sign(cross) : side;
  return [-ny / d * v * way, nx / d * v * way];
}

// TERR-6: a point for something that appears off screen: moved straight away from the
// ship until a circle there is clear, so it never pops up nearer than it should.
export function clearAway(s, x, y, r, find = solidAt) {
  const p = s.ship;
  let ux = x - p.x, uy = y - p.y;
  const d = Math.hypot(ux, uy);
  if (d < EPS) { ux = 1; uy = 0; } else { ux /= d; uy /= d; }
  for (let k = 0; k < 8; k++) {
    const b = find(s, x, y, r);
    if (!b) break;
    const lim = b.r + r, ox = x - b.x, oy = y - b.y, along = ox * ux + oy * uy;
    const go = -along + Math.sqrt(Math.max(0, along * along - (ox * ox + oy * oy - lim * lim))) + 1e-6;
    x += ux * go; y += uy * go;
  }
  return [x, y];
}
