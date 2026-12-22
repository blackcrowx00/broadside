// Tiles, 16 x 16: deep water, shallows, shore pieces, a palm and rocks.
import { grid, rows, set, get, fromRows, outline, mask, ellipse, stroke, poly, shade, fill, paste, bands } from './pix.js';

// ---------- deep water: 3 frames, tiles seamlessly in both directions ----------
// Each wave is a light crest with a darker trough under it. The waves drift
// one pixel right per frame and the crest highlight comes and goes.
const WAVES = [[1, 2, 5], [9, 5, 4], [4, 9, 4], [12, 12, 5], [0, 14, 3]];
function water(f, base, crest, trough, glint) {
  const g = grid(16, 16, base);
  for (const [x0, y, w] of WAVES) {
    const x = x0 + f;
    for (let i = 0; i < w; i++) {
      const cx = (x + i + 16) % 16;
      const edge = i === 0 || i === w - 1;
      g[y][cx] = edge ? trough : crest;
      if (!edge) g[(y + 1) % 16][cx] = trough;
    }
    if ((f + x0) % 3 !== 2) g[y][(x + 1 + 16) % 16] = glint;
  }
  return rows(g);
}
export const deep = () => [0, 1, 2].map(f => water(f, 'B', 'a', 'b', 'a'));
export const shallow = () => [0, 1, 2].map(f => water(f, 'A', 'L', 'a', 'E'));

// ---------- shore: 16 pieces chosen by which corners are land ----------
// Corner order for the index: 1 = top-left, 2 = top-right, 4 = bottom-left, 8 = bottom-right.
// Index 15 is all sand, 0 is all sea (clear, so the animated water shows).
// 2 frames: the foam line breathes in and out.
function pnoise(x, y) {
  // smooth noise that repeats every 16 pixels, so tiles join without seams
  const v = Math.sin((x / 16) * Math.PI * 2 * 2 + 1.3) * Math.cos((y / 16) * Math.PI * 2 + 0.4)
    + 0.6 * Math.sin((y / 16) * Math.PI * 2 * 3 + (x / 16) * Math.PI * 2 + 2.1);
  return v / 1.6;
}
const sstep = (t) => t * t * (3 - 2 * t);
export function shorePiece(idx, f) {
  const c = [idx & 1, (idx >> 1) & 1, (idx >> 2) & 1, (idx >> 3) & 1];
  const g = grid(16, 16);
  const val = (x, y) => {
    const u = sstep(Math.min(1, Math.max(0, x / 16))), v = sstep(Math.min(1, Math.max(0, y / 16)));
    const top = c[0] * (1 - u) + c[1] * u, bot = c[2] * (1 - u) + c[3] * u;
    return top * (1 - v) + bot * v + pnoise(x, y) * 0.07;
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = val(x + 0.5, y + 0.5);
    const foam = f ? 0.04 : 0;
    let code = '.';
    if (v > 0.6) {
      // which way the beach faces: sand facing down or right is in shade
      const dx = val(x + 1.5, y + 0.5) - val(x - 0.5, y + 0.5), dy = val(x + 0.5, y + 1.5) - val(x + 0.5, y - 0.5);
      const facesAway = dx + dy > 0.04 ? false : (dx + dy < -0.04);
      code = v < 0.68 ? (facesAway ? 't' : 'T') : 'T';
      if (v > 0.8 && ((x * 7 + y * 13) % 23 === 0)) code = 'i';
      if (v > 0.8 && ((x * 5 + y * 11) % 29 === 3)) code = 't';
    } else if (v > 0.52 - foam) code = 'L';
    else if (v > 0.47 - foam) code = 't' === 'x' ? '' : 'A';
    else if (v > 0.26) code = 'A';
    if (code === 'A' && v < 0.36 && ((x + y * 3 + f) % 7 === 0)) code = 'a';
    g[y][x] = code;
  }
  return rows(g);
}
export const shore = () => Array.from({ length: 16 }, (_, i) => [0, 1].map(f => shorePiece(i, f)));

// ---------- islands, drawn whole: a round beach of radius r with surf, 2 frames (TERR-4) ----------
// The simulation stops ships at the circle, so the sand ends there, give or take a pixel or two.
export function island(r) {
  const size = 2 * (r + 4), mid = size / 2;
  const edge = a => r - 1 + 0.9 * Math.sin(3 * a + 0.7) + 0.7 * Math.sin(5 * a + 2.1); // a slightly uneven shore
  return [0, 1].map(f => {
    const g = grid(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - mid, dy = y + 0.5 - mid, d = Math.hypot(dx, dy), out = d - edge(Math.atan2(dy, dx));
      let code = '.';
      if (out < 0) {
        code = out > -2 && dx + dy > 0 ? 't' : 'T'; // the far beach is in shade: the light comes from the top left
        if (out < -4 && (x * 7 + y * 13) % 23 === 0) code = 'i';
        if (out < -4 && (x * 5 + y * 11) % 29 === 3) code = 't';
      } else if (out < 1 + f * 0.6) code = 'L';
      else if (out < 3.2 - f * 0.4) code = 'A';
      g[y][x] = code;
    }
    return rows(g);
  });
}

// ---------- palm, 16 x 16 (drawn by hand) ----------
const PALM = [
  '.....OOO..OOO...',
  '...OOVVvO.OVVvO.',
  '..OVVvvGOOvVvvGO',
  '.OVvOOOGvvGOOOvGO'.slice(0, 16),
  'OVvO..OvGGGOO.OGO'.slice(0, 16),
  'OvO..OVvOwdOvO.O',
  'OO..OvGOdwwOGvO.',
  '...OvGO.OhwO.OGO',
  '...OGO..OhwO..O.',
  '....O...OhwdO...',
  '.........OhwO...',
  '.........OhwO...',
  '.........OWwdO..',
  '........OOhwdO..',
  '......OtTTTTTtO.',
  '.......OOOOOOO..',
];
export function palm() { return [PALM]; }

// ---------- seaweed, 13 x 11: a floating tuft, two shapes, each swaying in 2 frames (drawn by hand) ----------
const WEED = [
  [
    '...OO....OO..',
    '..OVvO..OVO..',
    '..OvO.O.OvvO.',
    '...OvOVOOvO..',
    '.OO.OvvOvO.O.',
    'OVvO.OvGvOOVO',
    '.OvvOOvGvOvvO',
    '..OGvvGGvvGO.',
    '...OOGGGGOO..',
    '.....OOOO....',
    '.............',
  ],
  [
    '..OO....OO...',
    '.OVvO..OVO...',
    '..OvO.O.OvO..',
    '..OvOOVOOvvO.',
    '.OO.OvvO.OvOO',
    'OVvOOvG.OvOVO',
    'OvvO.OvGvOvvO',
    '.OGvvvGGvvGO.',
    '...OOGGGGOO..',
    '.....OOOO....',
    '.............',
  ],
  [
    '.............',
    '....OO.......',
    '...OVvO..OO..',
    '.O..OvvOOVvO.',
    'OVO.OGvOvvO..',
    'OvvOOvGvvO.O.',
    '.OvvGvGvO.OVO',
    '..OGvGGvOOvvO',
    '...OOGGGvvGO.',
    '.....OOOOOO..',
    '.............',
  ],
  [
    '.............',
    '...OO....OO..',
    '..OVvO..OVvO.',
    'OO.OvvO.OvO..',
    'OVO.OGvOvvO..',
    '.OvOOvGvvOOO.',
    '.OvvGvGvO.OVO',
    '..OGvGGvOOvO.',
    '...OOGGGvvGO.',
    '.....OOOOOO..',
    '.............',
  ],
];
export function seaweed() { return WEED; }

// ---------- rocks, 16 x 16, two shapes ----------
export function rocks() {
  const out = [];
  for (const blobs of [
    [[7, 9, 5, 4], [10, 7, 3.5, 3.4], [4, 10, 3, 2.6]],
    [[8, 8, 4, 5], [5, 10, 2.6, 2.8], [11, 10, 3, 2.6]],
  ]) {
    const m = mask(16, 16);
    for (const [x, y, rx, ry] of blobs) ellipse(m, x, y, rx, ry);
    for (let y = 13; y < 16; y++) for (let x = 0; x < 16; x++) m[y][x] = false;
    const g = shade(m, ['m', 'M', 'n', 'N'], { base: 1, rim: 2 });
    // a crack and a bit of weed at the waterline
    const crack = blobs[0][0];
    set(g, crack, 8, 'm'); set(g, crack + 1, 9, 'm'); set(g, crack + 1, 10, 'm');
    for (let x = 0; x < 16; x++) if (get(g, x, 12) !== '.' && x % 3 === 0) set(g, x, 12, 'G');
    const o = outline(g, 'O');
    for (let x = 0; x < 16; x++) if (get(o, x, 13) === '.' && get(o, x, 12) !== '.') set(o, x, 13, 'L');
    for (let x = 1; x < 15; x++) if (get(o, x, 13) === 'L' && x % 4 === 1) { set(o, x - 1, 14, 'L'); }
    out.push(rows(o));
  }
  return out;
}
