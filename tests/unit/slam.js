// CAVE-19: how long you may wait before walking out of the boss's slam, from the worst places in its hall. For the tests.
import { createCave } from '../../web/engine/cave.js';
import { blocked } from '../../web/engine/walk.js';

const G = 2, NEAR = [[1, 0], [0, 1], [1, 1], [1, -1], [2, 1], [1, 2], [2, -1], [1, -2]].flatMap(([x, y]) => [[x, y], [-x, -y]]);
// The least time to spare, in seconds, over boss places `every` pixels apart and every spot from touching it to the ring's edge.
export function slamToSpare(data, { every = 16, seed = 1, off = every / 2, level = data.cave.levels } = {}) {
  const s = createCave(data, { seed, level }), F = data.cave.foes[data.cave.bosses[level]], R = s.me.r;
  const map = { ...s.map, block: s.map.block.slice() }; for (const o of s.things) map.block[o.t] = 0; // rocks can be smashed, walls can't
  const fits = (x, y, r) => [[-r, -r], [r, -r], [-r, r], [r, r]].every(([a, b]) => !blocked(map, x + a, y + b));
  const W = F.slam.wallPx, clear = (x, y) => [-W, 0, W].every(a => [-W, 0, W].every(b => !blocked(map, x + a, y + b)));
  const w = Math.floor(map.w * map.px / G), h = Math.floor(map.h * map.px / G), open = new Uint8Array(w * h), dist = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) open[i] = fits(i % w * G, Math.floor(i / w) * G, R) ? 1 : 0;
  const reach = F.slam.radiusPx + R, touch = F.radiusPx + R;
  let worst = { spare: Infinity };
  for (let by = off; by < map.h * map.px; by += every) for (let bx = off; bx < map.w * map.px; bx += every) {
    if (!fits(bx, by, F.radiusPx)) continue;
    dist.fill(Infinity);
    const lines = []; // walked back from the safe ground, nearest first
    const put = (i, d) => { if (d < dist[i] - 1e-9) { dist[i] = d; (lines[Math.floor(d / G)] ||= []).push(i); } };
    for (let y = by - reach - 6; y <= by + reach + 6; y += 1) for (let x = bx - reach - 6; x <= bx + reach + 6; x += 1) {
      const i = Math.round(y / G) * w + Math.round(x / G); if (i < 0 || i >= w * h || !open[i]) continue;
      if (Math.hypot(i % w * G - bx, Math.floor(i / w) * G - by) > reach) put(i, 0);
    }
    for (let k = 0; k < lines.length; k++) for (let n = 0; n < (lines[k] || []).length; n++) {
      const i = lines[k][n], x = i % w, y = Math.floor(i / w), d = dist[i]; if (Math.floor(d / G) < k) continue;
      for (const [ax, ay] of NEAR) {
        const j = i + ay * w + ax, px = (x + ax) * G - bx, py = (y + ay) * G - by, e = Math.hypot(px, py);
        if (open[j] && e <= reach && e > touch) put(j, d + Math.hypot(ax, ay) * G);
      }
    }
    for (let i = 0; i < w * h; i++) { const x = i % w * G, y = Math.floor(i / w) * G, e = Math.hypot(x - bx, y - by); if (open[i] && e > touch && e <= reach && !(e < F.slam.shutPx && !clear(x, y))) { const spare = F.slam.warnSec - dist[i] / data.foot.speedPxPerSec; if (spare < worst.spare) worst = { spare, boss: [bx, by], me: [x, y], away: e }; } }
  }
  return worst;
}
