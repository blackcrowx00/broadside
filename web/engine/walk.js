// Walking on land: a map of tiles, a body that bumps into them, and the way from tile to tile.
// Shared by the cave (cave.js) and the island. Pure (CLAUDE.md, hard rules 1 and 2).
//
// A map is { w, h, px, block }: `block` has one number a tile, row by row; 0 can be walked on.

export const WATER = 6; // a tile nobody walks on, but you see and shoot across it (CAVE-41)
export const tileAt = (map, x, y) => {
  const tx = Math.floor(x / map.px), ty = Math.floor(y / map.px);
  return tx < 0 || ty < 0 || tx >= map.w || ty >= map.h ? -1 : ty * map.w + tx;
};
export const blocked = (map, x, y) => { const t = tileAt(map, x, y); return t < 0 || map.block[t] !== 0; };
export const middle = (map, t) => [(t % map.w + 0.5) * map.px, (Math.floor(t / map.w) + 0.5) * map.px];
const fits = (map, x, y, r) => !blocked(map, x - r, y - r) && !blocked(map, x + r, y - r) && !blocked(map, x - r, y + r) && !blocked(map, x + r, y + r);

// Moves a body (x, y, r) by (dx, dy), one axis at a time so it slides along walls. A body that runs
// straight into a corner is eased round it when `ease` is on. True if it moved at all.
export function moveBody(map, o, dx, dy, ease = false) {
  const x0 = o.x, y0 = o.y, far = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(far / 4)); // never through a wall, however fast
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps, sy = dy / steps;
    if (sx && fits(map, o.x + sx, o.y, o.r)) o.x += sx;
    else if (sx && ease && Math.abs(dy) < Math.abs(dx) * 0.5) round(map, o, 'y', sx, 0, Math.abs(sx));
    if (sy && fits(map, o.x, o.y + sy, o.r)) o.y += sy;
    else if (sy && ease && Math.abs(dx) < Math.abs(dy) * 0.5) round(map, o, 'x', 0, sy, Math.abs(sy));
  }
  return o.x !== x0 || o.y !== y0;
}
// A gap within a few pixels to the side: shift toward it.
function round(map, o, axis, sx, sy, step) {
  for (let off = 1; off <= o.r + 1; off++) for (const sign of [-1, 1]) {
    const x = o.x + (axis === 'x' ? sign * off : 0), y = o.y + (axis === 'y' ? sign * off : 0);
    if (!fits(map, x + sx, y + sy, o.r)) continue;
    const nx = axis === 'x' ? o.x + sign * Math.min(step, off) : o.x, ny = axis === 'y' ? o.y + sign * Math.min(step, off) : o.y;
    if (fits(map, nx, ny, o.r)) { o.x = nx; o.y = ny; }
    return;
  }
}

// How many steps every tile is from tile `from` (-1: no way there). `open(t)` says what can be walked on.
export function steps(map, from, open = t => map.block[t] === 0) {
  const dist = new Int16Array(map.w * map.h).fill(-1), line = [from];
  dist[from] = 0;
  for (let i = 0; i < line.length; i++) {
    const t = line[i], x = t % map.w;
    for (const n of [x > 0 ? t - 1 : -1, x < map.w - 1 ? t + 1 : -1, t - map.w, t + map.w]) {
      if (n < 0 || n >= dist.length || dist[n] >= 0 || !open(n)) continue;
      dist[n] = dist[t] + 1;
      line.push(n);
    }
  }
  return dist;
}

// The direction from (x, y) to the next tile nearer to where `dist` was measured from, as [dx, dy] of length 1.
export function downhill(map, dist, x, y) {
  const t = tileAt(map, x, y);
  if (t < 0) return [0, 0];
  let best = t;
  const cx = t % map.w;
  for (const n of [cx > 0 ? t - 1 : -1, cx < map.w - 1 ? t + 1 : -1, t - map.w, t + map.w]) {
    if (n >= 0 && n < dist.length && dist[n] >= 0 && (dist[best] < 0 || dist[n] < dist[best])) best = n;
  }
  const [mx, my] = middle(map, best), d = Math.hypot(mx - x, my - y);
  return d < 1e-6 ? [0, 0] : [(mx - x) / d, (my - y) / d];
}

// Nothing solid on the straight line between two points.
export function clearLine(map, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (blocked(map, x, y) && map.block[tileAt(map, x, y)] !== WATER) return false; }
  return true;
}
