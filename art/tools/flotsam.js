// Flotsam crate (HEAL-2 to HEAL-7): a crate of ship's stores afloat, and the
// burst when the ship sails over it and it breaks open.
//
// Kept apart from the two other things afloat that the ship collects:
// the treasure chest (dark wood, gold bands, wider than tall) and the health
// pack (a round bubble with a heart). The crate is square and pale: a sun-
// bleached lid, a recessed front with a diagonal brace, and a strand of green
// weed over its corner, so it reads as something washed up from a wreck.
// Hand-drawn grids; pad() adds the clear margin and the ink outline.
import { fromRows, rows, outline, grid, set, get } from './pix.js';

function pad(g, skip = '') {
  const w = g[0].length, h = g.length;
  const out = grid(w + 2, h + 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] !== '.') out[y + 1][x + 1] = g[y][x];
  return rows(outline(out, 'O', { skip }));
}

// 12 x 10: lid (3 rows, lit), the lip's shadow, then the front: a frame and a
// brace in pale boards over a darker recessed panel, with the brace's shadow.
const CRATE = [
  'iiiiiiiiiiiT',
  'iVviiiiiiiiT',
  'tvGttttttttw',
  'iGTTTTTTTTTt',
  'iTiwwwwwwiTt',
  'iwwiTwwiTwwt',
  'iwwwwiTwwwwt',
  'iwwiTwwiTwwt',
  'iiTwwwwwwiTt',
  'ittttttttttw',
];

// Foam along the waterline, one pattern per frame so the water seems to move.
const FOAM = ['LLAAALLAAALL', 'LAALLLAALLAA', 'ALLAAALLLAAL', 'AALLLAALLAAA'];
const WL = 10; // the waterline row inside the 14 x 12 grid

function crateFrame(f) {
  const dy = [0, -1, 0, 1][f]; // rest, up, rest, low in the water
  const g = grid(14, 12);
  const src = fromRows(CRATE);
  for (let y = 0; y < src.length; y++) for (let x = 0; x < 12; x++) set(g, x + 1, y + 1 + dy, src[y][x]);
  if (f === 1) set(g, 2, 0, 'E'); // a glint on the lid as it rises
  if (f === 3) { set(g, 2, 2, 'E'); }
  // the waterline: foam laps at both sides, the crate's foot is under water
  for (let x = 0; x < 14; x++) if (get(g, x, WL) !== '.' || x === 0 || x === 13) {
    if (x <= 1 || x >= 12) set(g, x, WL, x === 0 || x === 13 ? 'L' : 'A');
  }
  const foam = FOAM[f];
  for (let x = 1; x <= 12; x++) set(g, x, WL + 1, foam[x - 1]);
  return pad(g, 'LA');
}

export const crate = () => [0, 1, 2, 3].map(crateFrame);

// ---------- breaking open, 20 x 20, 5 frames ----------
// A pale flash, the lid pops off, boards and splinters fly out and fall in a
// ring of foam. Built from a few hand-placed pieces moved frame by frame.
export function crateOpen() {
  const out = [];
  const C = 10; // centre
  // boards: [start x, start y, step x, step y, horizontal?]
  const boards = [[-4, -3, -2, -2, 1], [3, -4, 2, -2, 1], [-5, 1, -2, 0, 0], [4, 1, 2, 0, 0], [0, -5, 0, -2, 1]];
  const splinters = [[-2, -5], [5, -2], [-6, -1], [2, 3], [-3, 3], [6, 3], [0, -7], [-7, -4]];
  for (let f = 0; f < 5; f++) {
    const g = grid(20, 20);
    if (f === 0) {
      // the flash: a soft pale burst where the crate was
      for (let y = -3; y <= 3; y++) for (let x = -4; x <= 4; x++) {
        const d = Math.abs(x) / 4.5 + Math.abs(y) / 3.5;
        if (d <= 1) set(g, C + x, C + y, d < 0.45 ? 'E' : d < 0.75 ? 'i' : 'T');
      }
    }
    // the ring of foam on the water, growing
    if (f >= 1) {
      const rx = [0, 4, 6, 7.5, 8.5][f], ry = rx * 0.45;
      for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
        const e = Math.hypot((x + 0.5 - C) / rx, (y + 0.5 - (C + 3)) / ry);
        if (e <= 1 && e > 1 - 1.4 / rx) set(g, x, y, f >= 4 ? ((x + y) & 1 ? 'A' : '.') : (f === 3 ? 'A' : 'L'));
      }
    }
    // boards fly out; from frame 3 they fall back and tip into the water
    if (f >= 1 && f <= 3) {
      for (const [sx, sy, vx, vy, horiz] of boards) {
        const t = f - 1, x = C + sx + vx * t, y = C + sy + vy * t + (t * t); // a little gravity
        const len = 5 - f; // boards shrink as they tumble away
        for (let k = 0; k < len; k++) {
          const c = k === 0 ? 'i' : k === len - 1 ? 't' : 'T'; // lit end, shaded end
          if (horiz) set(g, x + k, y, c); else set(g, x, y + k, c);
        }
      }
    }
    // splinters and a few drops
    if (f >= 1) for (const [i, [sx, sy]] of splinters.entries()) {
      const k = f === 1 ? 1 : f === 2 ? 1.5 : 1.8;
      const x = Math.round(C + sx * k), y = Math.round(C + sy * k + (f - 1) * (f - 1) * 0.7);
      if (f <= 3) set(g, x, y, i % 3 === 0 ? 'h' : i % 3 === 1 ? 'T' : 'E');
      if (f >= 3 && i % 2) set(g, x, Math.min(19, y + 1), 'L');
    }
    out.push(rows(outline(g, 'O', { skip: 'LAE' })));
  }
  return out;
}
