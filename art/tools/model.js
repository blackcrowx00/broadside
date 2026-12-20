// Camera and water helpers shared by the art tools (Node only; not game code).
// The foam and wake around the player's ship are worked out where the camera's
// line of sight meets the sea.
//
// Camera: looking down at the sea from the south, 55 degrees above the horizon.
// World axes: X east (screen right), Y north (screen up), Z up.
// Model axes: x forward (bow), y port (left), z up. The waterline is z = 0.

import { LEGEND, SLOTS } from '../../web/art/palettes.js';

const PHI = 55 * Math.PI / 180; // the same camera as poly3d.js
const CP = Math.cos(PHI), SP = Math.sin(PHI);
const EY = [0, SP, CP]; // screen up, in world space
const V = [0, -CP, SP];  // towards the camera

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// codes in slot order (not Object.keys: digit codes would sort first)
const CODES = SLOTS.map(([code]) => code);
export function toRows(img) {
  const rows = [];
  for (let j = 0; j < img.h; j++) {
    let s = '';
    for (let i = 0; i < img.w; i++) { const c = img.slot[j * img.w + i]; s += c < 0 ? '.' : CODES[c]; }
    rows.push(s);
  }
  return rows;
}
export function fromRows(rows) {
  const h = rows.length, w = rows[0].length, slot = new Int16Array(w * h).fill(-1);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = rows[j][i]; if (c !== '.') slot[j * w + i] = LEGEND[c]; }
  return { w, h, slot };
}

// screen direction d (0 = east, then clockwise: SE, S, SW, W, NW, N, NE) -> world heading
export const headingFor = (d, dirs = 8) => -d * (2 * Math.PI / dirs);

// deterministic hash for patterns
export function hash(a, b = 0, c = 0) {
  let x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return x - Math.floor(x);
}

// Foam and wake only: where the camera ray meets the water, ask foam() for a colour.
export function renderFoam(foam, opt) {
  const { w, h, ax, ay, heading = 0, scale = 1 } = opt;
  const ch = Math.cos(heading), sh = Math.sin(heading);
  const slot = new Int16Array(w * h).fill(-1);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const sx = i + 0.5 - ax, up = ay - (j + 0.5);
    const O = [sx, up * EY[1] + 60 * V[1], up * EY[2] + 60 * V[2]];
    const tt = O[2] / V[2];
    const P = [O[0], O[1] - V[1] * tt, 0];
    const lp = [(P[0] * ch + P[1] * sh) / scale, (-P[0] * sh + P[1] * ch) / scale, 0];
    const c = foam({ wp: P, lp, i, j });
    if (c) slot[j * w + i] = LEGEND[c];
  }
  return { w, h, slot };
}

// lay img over base, moved by (dx, dy)
export function over(base, img, dx = 0, dy = 0) {
  const out = { w: base.w, h: base.h, slot: base.slot.slice() };
  for (let j = 0; j < img.h; j++) for (let i = 0; i < img.w; i++) {
    const c = img.slot[j * img.w + i];
    const x = i + dx, y = j + dy;
    if (c < 0 || x < 0 || y < 0 || x >= base.w || y >= base.h) continue;
    out.slot[y * base.w + x] = c;
  }
  return out;
}
