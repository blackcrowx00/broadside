// Draws the Wheel of the Four Winds in chunky pixels: one coloured slice per
// data slice, its angle share its chance (WHL-2), with an icon on each slice, a
// wooden rim and a fixed pointer at the top. Drawing only; the angles come from tavern.js.
import * as ICONS from '../art/sprites/icons.js';
import { LEGEND, PALETTES } from '../art/palettes.js';
import { sliceAngles } from './tavern.js';
import { relight } from './relight.js';
import { FINE } from './menu-art.js';
import { createSpriteBank } from './sprites.js';

const COLORS = PALETTES.sunny.colors;
const rgb = code => { const n = parseInt(COLORS[LEGEND[code]].slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const SUNNY = COLORS.map(h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; });
// Slice id -> its two colours (palette codes) and its icon.
export const SLICE_LOOK = {
  fairWind: { fill: 'a', edge: 'B', icon: 'fairWind' },
  feeBack: { fill: 'y', edge: 'W', icon: 'goldPouch' },
  patch: { fill: 'R', edge: 'r', icon: 'patchHull' },
  freeUpgrade: { fill: '2', edge: '1', icon: 'freeUpgrade' },
  becalmed: { fill: 'n', edge: 'M', icon: 'becalmed' },
};
const PLAIN = { fill: 'W', edge: 'w', icon: '' };
export const lookOf = id => SLICE_LOOK[id] || PLAIN;
export const sliceColor = id => COLORS[LEGEND[lookOf(id).fill]];

export const WHEEL_SIZE = 90; // art pixels
let bank = null, small = null; // LOOK-12: the wheel at its own size, and the finer icons laid over it
export function drawWheel(canvas, slices, turn) {
  const N = WHEEL_SIZE, c = N / 2, top = 5, R = c - top;
  const fine = Object.hasOwn(FINE, 'fairWind'), W = fine ? 2 * N : N, over = [];
  if (canvas.width !== W) { canvas.width = W; canvas.height = W; }
  if (fine && !small) { small = document.createElement('canvas'); small.width = small.height = N; }
  const g = (fine ? small : canvas).getContext('2d'), img = g.createImageData(N, N), px = img.data, angles = sliceAngles(slices);
  const put = (x, y, code, own) => { const o = (y * N + x) * 4, [r, gg, b] = own || rgb2[code] || (rgb2[code] = rgb(code)); px[o] = r; px[o + 1] = gg; px[o + 2] = b; px[o + 3] = 255; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy);
    if (d > R) continue;
    if (d > R - 1.2) { put(x, y, 'O'); continue; }
    if (d > R - 5) { put(x, y, dx + dy < -R * 0.5 ? 'h' : dx + dy > R * 0.5 ? 'w' : 'W'); continue; }
    if (d > R - 6) { put(x, y, 'O'); continue; }
    if (d < 5) { put(x, y, d > 3.9 ? 'O' : dx + dy < 0 ? 'u' : 'Y'); continue; }
    let a = Math.atan2(dx, -dy) / (2 * Math.PI) - turn; // turns clockwise from the top
    a -= Math.floor(a);
    let k = angles.findIndex(s => a < s.to);
    if (k < 0) k = angles.length - 1;
    const look = lookOf(slices[k].id), near = Math.min(a - angles[k].from, angles[k].to - a) * 2 * Math.PI * d;
    put(x, y, near < 0.8 ? 'O' : near < 2 ? look.edge : look.fill);
  }
  // The icons stay upright, on the middle of each slice.
  slices.forEach((s, k) => {
    const spr = ICONS[lookOf(s.id).icon];
    if (!spr) return;
    const a = ((angles[k].from + angles[k].to) / 2 + turn) * 2 * Math.PI, r = R * 0.62;
    const ox = Math.round(c + Math.sin(a) * r - spr.w / 2), oy = Math.round(c - Math.cos(a) * r - spr.h / 2);
    if (fine) { over.push([FINE[lookOf(s.id).icon], 2 * ox, 2 * oy]); return; }
    relight(spr.frames[0], SUNNY, (x, y, ...lit) => put(ox + x, oy + y, '', lit)); // LOOK-9
  });
  // The pointer: a gold arrowhead over the rim, always at the top.
  for (let y = 0; y < 13; y++) { const w = Math.floor((13 - y) / 2); for (let x = -w; x <= w; x++) put(Math.floor(c) + x, y, y === 0 || Math.abs(x) === w ? 'O' : x < 0 ? 'u' : 'Y'); }
  g.putImageData(img, 0, 0);
  if (!fine) return;
  const dots = canvas.clientWidth * (globalThis.devicePixelRatio || 1) / W; canvas.style.imageRendering = dots % 1 ? 'auto' : ''; // LOOK-12: no uneven dots
  const big = canvas.getContext('2d'); bank ||= createSpriteBank('sunny'); big.imageSmoothingEnabled = false; big.drawImage(small, 0, 0, W, W);
  for (const [pic, x, y] of over) big.drawImage(bank.get(pic.frames[0]), x, y);
}
const rgb2 = {};
