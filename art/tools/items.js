// Pickups and effects: XP gems, doubloon, cannonball, health pack, muzzle flash, smoke, splash, hit flash,
// and the off-screen arrow and buoy that point the way to port.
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

// ---------- smoke puff, 10 x 10, 4 frames ----------
// Pass 2: smaller (16 -> 10 pixels), and it thins out to a dither by the last
// frame, so a crowd of puffs never hides the ship. The game draws smoke under
// the ships, on the water layer.
export function smoke() {
  const SM = ['c', 's', 'S', 'E'];
  const stages = [
    [[5, 5.5, 1.9]],
    [[4.6, 5.6, 2.6], [6.6, 4.2, 1.8]],
    [[3.8, 5.8, 2.6], [6.6, 4.2, 2.4], [6.4, 7.2, 1.7]],
    [[2.8, 6, 1.8], [7, 3.6, 1.9], [7, 7.6, 1.4]],
  ];
  return stages.map((blobs, f) => {
    const m = mask(10, 10);
    for (const [x, y, r] of blobs) ellipse(m, x, y, r, r * 0.9);
    const g = shade(m, SM, { base: f === 3 ? 1 : 2, rim: 1 });
    const out = outline(g, f >= 2 ? 'c' : 'M');
    return rows(f === 3 ? out.map((r, y) => r.map((c, x) => (c !== '.' && (x + y) & 1) ? '.' : c)) : out);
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

// ---------- health pack, 12 x 12, 4 frames: a heart in a bubble, bobbing ----------
// The tuna drops it. A heart, not a cross, so it never looks like a medical sign.
export function healthPack() {
  return [0, 1, 2, 3].map(f => {
    const g = grid(12, 12);
    const big = f === 1 ? 1 : 0, dy = f === 2 ? -1 : 0;
    // the bubble: a thin ring, lit on the top left
    const ring = mask(12, 12), hole = mask(12, 12);
    ellipse(ring, 6, 6 + dy, 5.6, 5.6); ellipse(hole, 6, 6 + dy, 4.6, 4.6);
    const rg = minus(ring, hole);
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (rg[y][x]) set(g, x, y, (x + y < 10) ? 'L' : 'A');
    // the heart
    const h = mask(12, 12);
    ellipse(h, 4.6, 5.2 + dy, 1.9 + big * 0.3, 1.8 + big * 0.3); ellipse(h, 7.4, 5.2 + dy, 1.9 + big * 0.3, 1.8 + big * 0.3);
    poly(h, [[2.6 - big * 0.3, 5.8 + dy], [9.4 + big * 0.3, 5.8 + dy], [6, 9.4 + dy + big * 0.4]]);
    paste(g, outline(shade(h, ['r', 'R', 'q'], { base: 1 }), 'O'));
    set(g, 4, 4 + dy, 'E');
    if (f === 3) { set(g, 3, 2 + dy, 'E'); }
    return rows(g);
  });
}

// ---------- the Floating Market (OSEA-6): a broad trader at anchor, lanterns lit ----------
// `ship(f)`: the hull's rows for frame f. Two strings of lanterns hang from the masts; they flicker in turn.
export function market(ship) {
  return [0, 1, 2].map(f => {
    const g = fromRows(ship(f)), h = g.length, w = g[0].length;
    let top = 0; while (!g[top].some(c => c !== '.')) top++;
    const cols = [...Array(w).keys()].filter(x => g.some((r, y) => y < h * 0.7 && r[x] !== '.')), x0 = cols[0], x1 = cols.at(-1), mid = Math.round((x0 + x1) / 2);
    const lamp = (x, y, k) => {
      const on = (k + f) % 3 !== 0;
      for (const [dx, dy, c] of [[0, -2, 'O'], [-1, -1, 'O'], [0, -1, 'r'], [1, -1, 'O'], [-2, 0, 'O'], [-1, 0, on ? 'F' : 'u'], [0, 0, 'F'], [1, 0, on ? 'F' : 'u'], [2, 0, 'O'], [-2, 1, 'O'], [-1, 1, on ? 'u' : 'Y'], [0, 1, on ? 'F' : 'u'], [1, 1, on ? 'u' : 'Y'], [2, 1, 'O'], [-1, 2, 'O'], [0, 2, 'r'], [1, 2, 'O'], [0, 3, 'O']]) set(g, x + dx, y + dy, c);
    };
    const y0 = top + 6, yEnd = Math.round(h * 0.56);
    let k = 0;
    for (const end of [x0 + 2, x1 - 2]) for (let i = 1; i <= 3; i++) {
      const t = i / 3, x = Math.round(mid + (end - mid) * t), y = Math.round(y0 + (yEnd - y0) * t + 5 * Math.sin(Math.PI * t));
      lamp(x, y, k++);
    }
    return rows(g);
  });
}

// ---------- off-screen arrow to the port buoy, 15 x 15, 16 directions x 2 frames ----------
// A long arrowhead with a shallow notch: a plain shape keeps its look at every angle.
// Sits at the screen edge and points at the buoy. Drawn for every 16th of a turn,
// so it never has to be rotated (rotation would blur or jag it). Frame 2 glows.
export function portArrow() {
  const dirs = [];
  for (let d = 0; d < 16; d++) {
    const a = d * Math.PI / 8; // 0 = east, clockwise on screen
    const R = (pts) => pts.map(([x, y]) => [7.5 + x * Math.cos(a) - y * Math.sin(a), 7.5 + x * Math.sin(a) + y * Math.cos(a)]);
    const fr = [];
    for (let f = 0; f < 2; f++) {
      const m = mask(15, 15);
      poly(m, R([[6.1, 0], [-4.4, -4.3], [-2.0, 0], [-4.4, 4.3]]));
      // brighter towards the tip, so the way it points reads at any angle
      const g = grid(15, 15);
      for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
        if (!m[y][x]) continue;
        const t = (x + 0.5 - 7.5) * Math.cos(a) + (y + 0.5 - 7.5) * Math.sin(a);
        g[y][x] = t > 2.2 ? (f ? 'F' : 'u') : t > -1.2 ? (f ? 'u' : 'Y') : 'y';
      }
      fr.push(rows(outline(g, 'O')));
    }
    dirs.push(fr);
  }
  return dirs;
}

// ---------- the port buoy, 16 x 16, 3 frames: bobs, and its lamp blinks ----------
export function buoy() {
  return [0, 1, 2].map(f => {
    const g = grid(16, 16);
    const dy = f === 1 ? -1 : 0;
    const m = mask(16, 16);
    poly(m, [[5, 12.5 + dy], [6.4, 5 + dy], [9.6, 5 + dy], [11, 12.5 + dy]]);
    ellipse(m, 8, 12.4 + dy, 3.6, 1.6);
    // gold and white bands, the colours of a safe harbour
    const sh = shade(m, ['y', 'Y', 'u'], { base: 1 });
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (m[y][x] && Math.floor((y - dy - 5) / 2.5) % 2 === 1) sh[y][x] = x < 7 ? 'E' : x < 9 ? 'S' : 's';
    paste(g, sh);
    // the lamp cage and the lamp
    for (const [x, y] of [[7, 4], [8, 4], [7, 3], [8, 3]]) set(g, x, y + dy, f === 2 ? 'o' : (y === 3 ? 'F' : 'u'));
    set(g, 7, 2 + dy, 'd'); set(g, 8, 2 + dy, 'd');
    const out = outline(g, 'O');
    if (f !== 2) for (const [x, y] of [[6, 2], [9, 2], [5, 4], [10, 4]]) if (get(out, x, y + dy) === '.') set(out, x, y + dy, 'F');
    // foam ring
    for (const [x, y] of [[3, 13], [4, 14], [12, 13], [11, 14], [6, 15], [9, 15]]) if (get(out, x, y) === '.') set(out, x, y, (x + f) % 2 ? 'L' : 'a');
    return rows(out);
  });
}
