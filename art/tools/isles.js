// The small islands and rock piles at sea (LOOK-8), drawn like the start island's Green look (ISLE-9), whole, with their surf.
// art/tools/foes.js puts them in its sheet. The simulation stops ships at the circle, so the sand ends there.
import { Mesh, render, Pic, noise, hash, fbm, hex } from '../review/sketches/r3.js';
import { SAND, WET, GRASS, SUN, pick, materials, palm, boulders, bush, crate, barrel } from '../review/sketches/island.js';

export const SURF = 6, ROOM = 10; // frames; the water drawn round the shore, in pixels
const mats = materials('B'), O = { mats, view: 37, sun: SUN, lines: 2, amb: 0.27, dif: 0.6 }, SHADE = [46, 22, 66];
const of = build => { const M = new Mesh(); build(M); return M; };
const tree = (k, tall, flip) => palm(k, tall, flip), stones = (k, n, r) => boulders(k, n, r), green = (r, k) => of(M => bush(M, 0, 0, r, k));
// What stands where, from the middle: [mesh, x, y]. The middle stays free: a Crab Nest comes up there (FOE-24).
const PLANS = {
  isle24a: { r: 24, things: [[tree(1, 0.8, 1), -5, -7], [green(3, 2), 8, -8], [stones(4, 2, 3), 10, 9]] },
  isle24b: { r: 24, things: [[tree(4, 0.84, -1), 7, -6], [green(3, 5), -9, -5], [stones(9, 2, 3), -11, 8]] },
  isle24c: { r: 24, things: [[stones(12, 3, 6), -4, -8], [green(3.4, 8), 9, -5], [green(2.4, 9), -11, 6]] },
  isle40a: { r: 40, things: [[tree(2, 1.05, -1), -12, -13], [tree(5, 0.9, 1), 13, -16], [green(4.4, 3), 0, -20], [green(3.6, 4), 23, -5], [stones(5, 3, 6), -23, 9], [tree(8, 0.8, 1), 14, 17]] },
  isle40b: { r: 40, things: [[stones(21, 4, 9), 3, -19], [tree(3, 1, 1), 17, -10], [tree(6, 0.9, -1), -18, -9], [green(4.4, 6), -10, -17], [green(3.4, 7), 24, 6], [stones(8, 2, 4), -21, 15]] },
  isle40c: { r: 40, things: [[tree(7, 1.05, 1), -15, -12], [green(4.6, 9), 4, -19], [green(3.6, 11), 20, -11], [of(M => crate(M, 0, 0, 7)), 11, 13], [of(M => barrel(M, 0, 0, 0, 0.8)), 23, 12], [stones(14, 2, 4), -22, 12]] },
  rocksA: { r: 12, rock: true, things: [[stones(31, 4, 6.4), 0, -1], [stones(33, 3, 4.8), -1, 4], [stones(35, 2, 3.6), 3, 8]] },
  rocksB: { r: 12, rock: true, things: [[stones(47, 4, 6.6), 0, -1], [stones(41, 3, 4.8), 1, 4], [stones(44, 2, 3.6), -2, 8]] },
  rocksC: { r: 12, rock: true, things: [[stones(52, 4, 6.2), 0, -1], [stones(58, 3, 5), 0, 4], [stones(61, 2, 3.6), 0, 8]] },
};

// How far inside the shore a point lies; the shore is a little uneven, as the circle allows a pixel or so.
const rim = (r, a, k) => r - 1 + 0.7 * Math.sin(3 * a + 0.7 + k) + 0.6 * Math.sin(5 * a + 2.1 + 2 * k);

function draw({ r, rock, things }, k) {
  const up = 26, S = 2 * (r + ROOM), mid = S / 2, H = S + up, all = things.map(([mesh, x, y]) => ({ x, y, img: render(mesh, { w: 90, h: 90, ax: 45, ay: 70, ...O }) })).sort((a, b) => a.y - b.y);
  const shade = new Uint8Array(S * H), under = new Uint8Array(S * H);
  for (const { x, y, img } of all) for (let j = 0; j < img.h; j++) for (let i = 0; i < img.w; i++) { const X = Math.round(mid + x) - img.ax + i, Y = Math.round(up + mid + y) - img.ay + j, o = j * img.w + i; if (X < 0 || Y < 0 || X >= S || Y >= H) { if (img.col[o]) throw new Error(`plan ${k}: out of its picture`); continue; } if (img.shadow[o]) shade[Y * S + X] = 1; if (img.col[o]) under[Y * S + X] = 1; }
  // for rocks the shore is their own waterline, so the surf follows the stones: how far each point is from the nearest one low down
  const wet = []; if (rock) for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) if (under[y * S + x] && Math.hypot(x + 0.5 - mid, y + 0.5 - up - mid) < r + 1 && (y + 3 >= H || !under[(y + 3) * S + x])) wet.push([x, y]);
  const shoreAt = (x, y) => { const dx = x + 0.5 - mid, dy = y + 0.5 - up - mid; if (!rock) return rim(r, Math.atan2(dy, dx), k) - Math.hypot(dx, dy); let d = 99; for (const [a, b] of wet) d = Math.min(d, Math.hypot(x - a, y - b)); return 1 - d; };
  const sd = new Float32Array(S * H); for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) sd[y * S + x] = shoreAt(x, y);
  const wx = k * 137, hgt = (x, y) => fbm((x + wx) / 22, y / 15, 11) * 7 + fbm((x + wx) / 7, y / 6, 21) * 1.5;
  return Array.from({ length: SURF }, (_, f) => {
    const pic = new Pic(S, H), ph = 2 * Math.PI * f / SURF;
    for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
      const d = sd[y * S + x], X = x + wx, dark = shade[y * S + x]; let c, a = 1;
      if (d <= 0 || rock) { // the shallows: the sand shows through less and less
        const q = -d + (fbm(X / 9, y / 9, 31) - 0.5) * 4, reach = rock ? 6 : 9; if (q > reach) continue;
        const C = [['#8fe3dc', 0.86], ['#66d3dc', 0.74], ['#48c0d8', 0.56], ['#36a9d0', 0.36]][Math.min(3, Math.floor(Math.max(0, q) / reach * 4))]; c = hex(C[0]); a = C[1] * (rock ? 0.75 : 1);
      } else {
        const dd = d + (fbm(X / 9, y / 9, 41) - 0.5) * 2.4, slope = (hgt(x - 1.5, y) - hgt(x + 1.5, y)) * -0.3 + (hgt(x, y + 1.5) - hgt(x, y - 1.5)) * -0.13;
        const G = d - r * 0.27 + (fbm(X / 8, y / 7, 61) - 0.5) * 13, low = x + y - mid * 2 - up > 0 ? -0.08 : 0.04; // the far beach is in shade
        if (dd < 2.4) c = pick(WET.B, dd / 3 + (noise(X / 5, y / 2, 3) - 0.5) * 0.3);
        else if (G > 0) { const blade = hash(X, y >> 1, 9); c = pick(GRASS, G < 1.4 ? 0.12 : 0.46 + slope * 0.8 + low + (fbm(X / 6, y / 5, 71) - 0.5) * 0.9 + (blade > 0.86 ? 0.17 : blade < 0.12 ? -0.17 : 0)); }
        else { const g = hash(X, y, 7); c = pick(SAND.B, 0.6 + slope + low + (dd < 4.5 ? -0.12 : 0) + (G > -1.6 ? -0.2 : 0) + (g < 0.025 ? -0.18 : g > 0.98 ? 0.14 : 0)); }
      }
      pic.set(x, y, c, a); if (dark) pic.set(x, y, SHADE, d > 0 ? 0.36 : 0.24);
      // the wash creeps up the sand and slides back, with a smaller wave behind it
      const n = (fbm(X / 7, y / 7, 91) - 0.5) * 1.6, e = (rock ? -0.9 : -0.5) + n + 0.9 * Math.sin(ph + noise(X / 20, y / 20, 4) * 5), q = d - e;
      if (d > 1.2 && !rock) continue;
      if (Math.abs(q) < 0.75) pic.set(x, y, [255, 255, 255], 0.94); else if (q < 0 && q > -2.6 && noise(X / 2.4, y / 2.4, 17) > 0.62) pic.set(x, y, hex('#e6fbff'), 0.7);
      const u = (f / SURF + noise(X / 30, y / 30, 6) * 2) % 1, w = -7.5 + 6 * u; if (Math.abs(d - w) < 0.6 && noise(X / 5, y / 5, 23) > 0.45) pic.set(x, y, hex('#e6fbff'), 0.75 * Math.sin(Math.PI * u));
    }
    // small plants in the grass: tufts and flowers
    if (!rock) for (let i = 0; i < r * 3; i++) {
      const a = hash(i, k, 1) * 7, l = Math.sqrt(hash(i, k, 2)) * r * 0.66, x = Math.round(mid + Math.cos(a) * l), y = Math.round(up + mid + Math.sin(a) * l), at = (dx, dy, c) => pic.set(x + dx, y + dy, hex(c)), t = hash(i, k, 3);
      const G = sd[y * S + x] - r * 0.27 + (fbm((x + wx) / 8, y / 7, 61) - 0.5) * 13; if (G < 2 || shade[y * S + x]) continue;
      if (t < 0.4) { at(0, 0, '#2f6a36'); at(1, 0, '#2f6a36'); at(-1, -1, '#2f6a36'); at(1, -1, '#9ccc62'); } else if (t < 0.52) { const q = ['#ffffff', '#ffd94f', '#f07ab0', '#f45a46'][i % 4]; at(0, -1, q); at(-1, 0, q); at(1, 0, q); at(0, 0, '#ffe58a'); at(0, 1, '#2f6a36'); }
    }
    for (const { x, y, img } of all) pic.put(img, mid + x, up + mid + y);
    return pic;
  });
}
export const islePics = () => Object.entries(PLANS).map(([name, plan], k) => ({ name, r: plan.r, cells: draw(plan, k + 1), fps: 4, ax: plan.r + ROOM, ay: plan.r + ROOM + 26 }));
