// Pickups and effects: XP gems, doubloon, cannonball, muzzle flash, smoke, splash, hit flash.
import { grid, paste, rows, set, get, fromRows, clone, outline, mask, ellipse, stroke, poly, shade, fill, bands, union, minus } from './pix.js';

// ---------- XP gems: small 8, medium 12, large 16; 3 frames (sparkle) ----------
const GEM_S = [
  '........',
  '...OO...',
  '..OJjO..',
  '.OJJjXO.',
  '.OjjXxO.',
  '..OjxO..',
  '...OO...',
  '........',
];
const GEM_M = [
  '............',
  '....OOOO....',
  '...OJEjjO...',
  '..OJJJjjXO..',
  '.OJJJjjjXXO.',
  '.OxxxxxxxxO.',
  '.OjjjjXXxxO.',
  '..OjjjXxxO..',
  '...OjjXxO...',
  '....OjxO....',
  '.....OO.....',
  '............',
];
const GEM_L = [
  '................',
  '....OOOOOOOO....',
  '...OJEJJjjjjO...',
  '..OJJJJjjjjXXO..',
  '.OJJJJjjjjjXXxO.',
  '.OxxxxxxxxxxxxO.',
  '.OjjjjjjXXXxxxO.',
  '..OjjjjjXXXxxO..',
  '...OjjjjXXxxO...',
  '....OjjjXxxO....',
  '.....OjjXxO.....',
  '......OjxO......',
  '.......OO.......',
  '................',
  '................',
  '................',
];
function sparkle(g, x, y, big) {
  // a four-point twinkle in white
  set(g, x, y, 'E');
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(g, x + a, y + b, big ? 'E' : 'J');
  if (big) for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (get(g, x + a, y + b) === '.' || true) set(g, x + a, y + b, 'J');
}
function gemFrames(src, spots) {
  return spots.map(sp => {
    const g = fromRows(src);
    if (sp) sparkle(g, sp[0], sp[1], sp[2]);
    return rows(g);
  });
}
export const gemSmall = () => gemFrames(GEM_S, [null, [2, 2, false], null]);
export const gemMedium = () => gemFrames(GEM_M, [null, [3, 3, false], [4, 2, true]]);
export const gemLarge = () => gemFrames(GEM_L, [null, [4, 3, false], [4, 3, true]]);

// ---------- doubloon, 12 x 12, 4 frames (it spins) ----------
export function doubloon() {
  const widths = [5, 3.2, 1.3, 3.2];
  return widths.map((rx, f) => {
    const m = mask(12, 12);
    ellipse(m, 6, 6, rx, 5);
    const g = shade(m, ['y', 'Y', 'u'], { base: 1 });
    if (rx >= 3) {
      // a raised rim and a cross in the middle, stamped like a real coin
      const inner = mask(12, 12);
      ellipse(inner, 6, 6, rx - 1.6, 3.4);
      for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
        if (inner[y][x] && !(inner[y - 1]?.[x] && inner[y + 1]?.[x] && inner[y][x - 1] && inner[y][x + 1])) set(g, x, y, (x + y < 12) ? 'y' : 'u');
      }
      if (rx > 4) { set(g, 6, 4, 'y'); set(g, 6, 5, 'y'); set(g, 6, 6, 'y'); set(g, 5, 5, 'y'); set(g, 7, 5, 'y'); set(g, 6, 7, 'y'); }
      else { set(g, 6, 5, 'y'); set(g, 6, 6, 'y'); }
    }
    if (f === 0) set(g, 3, 3, 'E');
    if (f === 2) { set(g, 6, 2, 'E'); }
    return rows(outline(g, 'O'));
  });
}

// ---------- cannonball, 8 x 8 ----------
export function cannonball() {
  return [rows(fromRows([
    '........',
    '..OOOO..',
    '.OnNMMO.',
    '.ONnMmO.',
    '.OMMmmO.',
    '.OMmmmO.',
    '..OOOO..',
    '........',
  ]))];
}

// ---------- muzzle flash, 16 x 16, 3 frames; drawn facing east and north-east ----------
// The game turns these by quarter turns to cover all 8 directions without blurring.
function rot(pts, a, cx = 8, cy = 8) {
  const c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}
export function flash(diag = false) {
  const a = diag ? -Math.PI / 4 : 0;
  const sets = [
    { len: 12, w: 3.6, r: 2.8 },
    { len: 9, w: 2.8, r: 2.4 },
    { len: 5, w: 1.8, r: 1.8 },
  ];
  return sets.map(({ len, w, r }, f) => {
    const m = mask(16, 16);
    // a cone of fire leaving the muzzle (at x = 3) plus a round burst
    poly(m, rot([[3, 8 - w * 0.5], [3 + len * 0.55, 8 - w], [3 + len, 8], [3 + len * 0.55, 8 + w], [3, 8 + w * 0.5]], a));
    const [bx, by] = rot([[4.5, 8]], a)[0];
    ellipse(m, bx, by, r, r);
    // side jets
    if (f === 0) for (const sgn of [-1, 1]) poly(m, rot([[4.5, 8], [7, 8 + sgn * 4.6], [7.6, 8 + sgn * 1.6]], a));
    const g = bands(m, f === 2 ? ['f', 'u'] : ['f', 'u', 'F', 'E']);
    const out = outline(g, 'y');
    if (f === 2) for (const [x, y] of rot([[12, 5], [13, 11], [10, 3]], a)) set(out, Math.round(x), Math.round(y), 'u');
    return rows(out);
  });
}

// ---------- smoke puff, 16 x 16, 4 frames ----------
export function smoke() {
  const SM = ['c', 's', 'S', 'E'];
  const stages = [
    [[8, 9, 3]],
    [[7, 9, 4], [10, 7, 3]],
    [[6, 9, 4.2], [10, 7, 4], [10, 11, 3]],
    [[4, 10, 2.6], [11, 6, 2.8], [11, 12, 2.2]],
  ];
  return stages.map((blobs, f) => {
    const m = mask(16, 16);
    for (const [x, y, r] of blobs) ellipse(m, x, y, r, r * 0.9);
    const g = shade(m, SM, { base: f === 3 ? 1 : 2, rim: 1 });
    return rows(outline(g, f === 3 ? 'c' : 'M'));
  });
}

// ---------- splash, 16 x 16, 4 frames (a cannonball hits the water) ----------
export function splash() {
  const frames = [];
  for (let f = 0; f < 4; f++) {
    const g = grid(16, 16);
    // the ring on the water
    const rx = [2.5, 4.5, 6, 7.4][f], ry = rx * 0.45;
    const ring = mask(16, 16), hole = mask(16, 16);
    ellipse(ring, 8, 12, rx, ry); ellipse(hole, 8, 12, rx - 1.2, Math.max(0.1, ry - 0.9));
    paste(g, fill(minus(ring, hole), f === 3 ? 'a' : 'L'));
    if (f < 3) {
      // the water column and drops
      const col = mask(16, 16);
      const hgt = [6, 9, 5][f];
      poly(col, [[8 - (f + 1.5), 12], [8 - 1, 12 - hgt], [8 + 1, 12 - hgt], [8 + (f + 1.5), 12]]);
      const c = bands(col, ['A', 'L', 'E']);
      paste(g, outline(c, 'a', { skip: 'La' }));
      const drops = [[], [[5, 3], [11, 4]], [[3, 6], [13, 5], [6, 4], [10, 3]]][f];
      for (const [x, y] of drops) { set(g, x, y, 'E'); set(g, x, y + 1, 'L'); }
    }
    frames.push(rows(g));
  }
  return frames;
}

// ---------- hit flash, 16 x 16, 3 frames ----------
export function hit() {
  const frames = [];
  const star = (m, r, w) => {
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, l = k % 2 ? r * 0.6 : r;
      stroke(m, 8, 8, 8 + Math.cos(a) * l, 8 + Math.sin(a) * l, w);
    }
  };
  const m0 = mask(16, 16); star(m0, 6, 1.1); ellipse(m0, 8, 8, 2.6, 2.6);
  frames.push(rows(outline(bands(m0, ['u', 'E']), 'f')));
  const m1 = mask(16, 16); star(m1, 7.5, 0.9);
  const hole = mask(16, 16); ellipse(hole, 8, 8, 3.2, 3.2);
  frames.push(rows(outline(fill(minus(m1, hole), 'u'), 'f')));
  const g = grid(16, 16);
  for (const [x, y] of [[2, 3], [13, 2], [14, 12], [3, 13], [8, 1], [1, 8], [15, 8], [8, 15]]) set(g, x, y, 'u');
  for (const [x, y] of [[3, 4], [12, 3], [13, 11], [4, 12]]) set(g, x, y, 'f');
  frames.push(rows(g));
  return frames;
}
