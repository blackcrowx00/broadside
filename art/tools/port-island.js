// A sample for the owner (2026-12-31), not in the game: the Sunny harbor as an island seen from above, in the start island's
// look (ISLE-9), view, tiles and light: node art/tools/port-island.js <folder>
// It writes ground.png (the land, its shadows, the surf and what floats), things.png (what walkers can go behind, and the doors) and
// port.json: where each thing goes, and the map and places as web/data/ports.js would have them. port-island-look.js shows it in the real game.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mesh, turned, render, noise, hash, fbm, Pic, hex } from '../review/sketches/r3.js';
import { SAND, WET, GRASS, SUN, pick, barrel, bush, palm, boulders, house, door, win, lantern, openDoors } from '../review/sketches/island.js';
import { person, MATS as FOLK_MATS, VIEW as FOLK_VIEW, SUN as FOLK_SUN } from '../review/sketches/people.js';
import { allMats, made, bollard, box, stall, basket, tavern, ribs, skiff } from '../review/sketches/port.js';

// '#' can be walked on (the quay, and the landing stage from column 14 in rows 10 and 11), 'x' something stands there, ' ' grass and sand nobody walks on, '.' water.
const MAP = [
  '.............................',
  '.......         .............',
  '....              ...........',
  '...                ..........',
  '..                 ..........',
  '.                  ..........',
  '.  xxx########xx.............',
  '.  x############.............',
  '.  ##xxxxxxx#xx#.............',
  '...#############.............',
  '...xx#........##############.',
  '...xxx........##########xxxx.',
  '...xxx.......................',
  '.............................',
  '.............................',
];
const PX = 16, W = 29 * PX, H = 15 * PX, VIEW = 37, SV = Math.sin(VIEW * Math.PI / 180), CV = Math.cos(VIEW * Math.PI / 180), DEEP = 10; // DEEP: how far the water lies below the quay
const { sin, cos, max, min, floor, abs, hypot, PI } = Math, SHADE = [46, 22, 66];
export const PLACES = {
  shipwright: { at: [7, 6.9], near: 1.3, sign: [7, 3.1], base: 6, door: 7 }, tavern: { at: [12, 6.9], near: 1.3, sign: [12.4, 2.3], base: 6, door: 12 },
  bottle: { at: [13.9, 9.5], near: 1.3, sign: [13.9, 7.6] }, castOff: { at: [18.8, 10.9], near: 1.6, sign: [17.4, 7.3] },
};
const START = [21.2, 11.2], SHIP = [22.5, 8.875]; // the game's own large ship (PORT-7), whose quay lies 18 px below her anchor

// ---------- the land ----------
const blur = (a, R) => { for (let k = 0; k < 2; k++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let q = -R; q <= R; q++) { const X = x + dx * q, Y = y + dy * q; if (X >= 0 && Y >= 0 && X < W && Y < H) s += a[Y * W + X]; } b[y * W + x] = s / (2 * R + 1); } a = b; } return a; };
const away = is => { // how far each pixel is from the nearest one where `is` holds
  const d = new Float32Array(W * H).fill(999); for (let o = 0; o < W * H; o++) if (is[o]) d[o] = 0;
  const go = (x, y, dx, dy, c) => { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) d[y * W + x] = min(d[y * W + x], d[Y * W + X] + c); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { go(x, y, -1, 0, 1); go(x, y, 0, -1, 1); go(x, y, -1, -1, 1.41); go(x, y, 1, -1, 1.41); } for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { go(x, y, 1, 0, 1); go(x, y, 0, 1, 1); go(x, y, 1, 1, 1.41); go(x, y, -1, 1, 1.41); } return d;
};
const each = fn => Uint8Array.from({ length: W * H }, (_, o) => (fn(o % W, floor(o / W)) ? 1 : 0));
// The masonry has straight edges: the quay along the harbor and the mole with the lighthouse on its round end.
const QUAY = [44, 257, 88, 163], MOLE = [44, 98, 150, 198], inside = ([a, b, c, d], x, y) => x >= a && x < b && y >= c && y < d;
const masonry = each((x, y) => inside(QUAY, x, y) || inside(MOLE, x, y) || hypot((x - 71) / 31, (y - 196) / 18) < 1);
const earth = (() => { const a = blur(Float32Array.from({ length: W * H }, (_, o) => { const c = MAP[o / W >> 4][(o % W) >> 4]; return c === ' ' || ('#x'.includes(c) && o / W < 150) ? 1 : 0; }), 7); return each((x, y) => a[y * W + x] + (fbm(x / 17, y / 17, 5) - 0.5) * 0.3 > 0.47); })();
const wall = each((x, y) => { if (masonry[y * W + x]) return false; for (let k = 1; k <= DEEP * CV; k++) if (y - k >= 0 && masonry[(y - k) * W + x]) return !earth[y * W + x] || k < 3; return false; });
const dry = each((x, y) => masonry[y * W + x] || earth[y * W + x] || wall[y * W + x]);

const SLAB = ['#4c4454', '#6a5f6a', '#8d7f80', '#ad9c92', '#c8b6a2', '#dfcfb6', '#f1e5cb'], SHALLOWS = [['#9be8de', 0.84], ['#72d8de', 0.76], ['#52c6da', 0.66], ['#3eb2d4', 0.54], ['#34a2cc', 0.42], ['#2c94c2', 0.28]];
function ground() {
  const pic = new Pic(W, H), inland = away(each((x, y) => !earth[y * W + x] && !masonry[y * W + x])), toLand = away(dry), toEarth = away(each((x, y) => earth[y * W + x] && !masonry[y * W + x])), paved = away(masonry), lip = away(each((x, y) => !earth[y * W + x] && !masonry[y * W + x]));
  const hgt = (x, y) => fbm(x / 34, y / 22, 11) * 9 + fbm(x / 9, y / 7, 21) * 1.5;
  const basin = (x, y) => min(3, floor(max(0, 1 - hypot((x - 270) / 250, (y - 168) / 104)) * 7 + (fbm(x / 24, y / 15, 52) - 0.5) * 2.4)); // the harbor is shallow and bright, in steps
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, slope = (hgt(x - 1.5, y) - hgt(x + 1.5, y)) * -0.32 + (hgt(x, y + 1.5) - hgt(x, y - 1.5)) * -0.14;
    if (wall[o]) { // cut stone, with weed at the waterline
      let k = 1; while (!masonry[o - k * W]) k++; const r = floor((k - 2) / 3), s = x + (r % 2) * 5 + hash(r, 2) * 3, b = floor(s / 10), low = k > DEEP * CV - 2; let v = 0.36 + (hash(b, r, 9) - 0.5) * 0.16 - ((k - 2) % 3 === 0 || s % 10 < 1 ? 0.14 : 0);
      pic.set(x, y, k === 1 ? hex('#3a2c3c') : low ? pick(['#24483e', '#35604a', '#4c7c54'], noise(x / 3, y, 4)) : pick(SLAB, v)); continue;
    }
    if (masonry[o]) {
      const ragged = (fbm(x / 9, y / 7, 33) - 0.5) * 13, inner = inland[o], up = (y < 106 && y - 89 < ragged) || (x < 54 && y < 140 && x - 45 < ragged); // where it meets the land, its edge is worn away
      if (!up || inner < 6) {
        const edge = lip[o], r = floor(y / 6), s = x + (r % 2) * 7 + floor(hash(r, 2) * 5), b = floor(s / 14); let v;
        if (edge <= 4.5) v = edge < 1.2 ? 0.74 : 0.93 - ((abs(x - 44) < 5 || abs(x - 97) < 5 ? y : x) % 15 === 0 ? 0.24 : 0) + (hash(floor(x / 15), floor(y / 15), 6) - 0.5) * 0.08; else if (edge <= 5.5) v = 0.5;
        else v = 0.765 + (hash(b, r, 9) - 0.5) * 0.17 - (y % 6 === 0 || s % 14 === 0 ? 0.12 : 0) + (noise(x / 3, y / 2, 6) - 0.5) * 0.09 + (fbm(x / 30, y / 20, 14) - 0.5) * 0.16;
        pic.set(x, y, pick(SLAB, v)); continue;
      }
    }
    if (!earth[o] && !masonry[o]) { // the shallows
      const q = toLand[o] + (fbm(x / 11, y / 11, 31) - 0.5) * 9, b = basin(x, y), k = floor(max(0, q) / 40 * 6), C = k < 6 ? SHALLOWS[k] : ['#3ab6d6', 0]; if (k > 5 && b <= 0) continue;
      pic.set(x, y, hex(C[0]), max(C[1], [0, 0.2, 0.34, 0.47][max(0, b)])); continue;
    }
    const d = inland[o], dd = d + (fbm(x / 13, y / 13, 41) - 0.5) * 5;
    if (dd < 5 && paved[o] > 4) { pic.set(x, y, pick(WET.B, (dd + 1) / 6 + (noise(x / 5, y / 2, 3) - 0.5) * 0.3)); if (dd > 1 && dd < 3 && noise(x / 7, y / 3, 8) > 0.66) pic.set(x, y, hex('#d9c9b0'), 0.6); continue; }
    const g = hash(x, y, 7); let v = 0.56 + slope + (dd < 11 ? -0.13 : 0) + (g < 0.02 ? -0.16 : g > 0.985 ? 0.14 : 0), c = pick(SAND.B, v);
    const beach = max(0, 1 - hypot((x - 20) / 34, (y - 128) / 40)) * 30, n = (fbm(x / 15, y / 12, 61) - 0.5) * 22, G = min(d - 13 + n, (masonry[o] ? 2.5 : paved[o] - 1) + n * 0.1) - beach; // turf, but for the beach
    if (G > 0) { const blade = hash(x, y >> 1, 9); c = pick(GRASS, G < 1.6 ? 0.12 : 0.42 + slope * 0.8 + (fbm(x / 7, y / 6, 71) - 0.5) * 0.9 + (blade > 0.86 ? 0.17 : blade < 0.12 ? -0.17 : 0)); } else if (G > -2.2) c = pick(SAND.B, v - 0.2);
    pic.set(x, y, c);
    if (G > 3 && hash(x, y, 77) > 0.994) { const q = ['#ffffff', '#ffd94f', '#f07ab0', '#f45a46'][(x + y) % 4]; for (const [i, j] of [[0, -1], [-1, 0], [1, 0]]) pic.set(x + i, y + j, hex(q)); pic.set(x, y, hex('#ffe58a')); }
  }
  // the quay's own shadow on the water, and its edges where no wall shows
  for (let o = 0; o < W * H; o++) { const x = o % W, y = (o - x) / W; if (dry[o]) continue; let s = false; for (let t = 1; t <= 8 && !s; t++) { const X = x - t, Y = y - Math.round(t * 0.75); s = X >= 0 && Y >= 0 && !!masonry[Y * W + X]; } if (s) pic.set(x, y, [16, 40, 92], 0.34); if ((x && masonry[o - 1]) || (x < W - 1 && masonry[o + 1])) pic.set(x, y, hex('#3a2c3c')); }
  // the surf on the beach, and a thin line of foam along the stones
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x, d = earth[o] ? inland[o] : -toEarth[o]; if (masonry[o] || wall[o]) continue;
    if (y && wall[o - W] ) { if (noise(x / 5, 3, 12) > 0.36) pic.set(x, y, hex('#f4feff'), 0.9); } else if (y > 1 && wall[o - 2 * W] && noise(x / 4, 7, 12) > 0.6) pic.set(x, y, hex('#e6fbff'), 0.6);
    if (d > 7 || d < -20 || (!earth[o] && toLand[o] < toEarth[o] - 1)) continue; const e = 0.6 + (fbm(x / 9, y / 9, 91) - 0.5) * 5 + 1.7 * sin(noise(x / 50, y / 50, 4) * 5), q = d - e;
    if (q < 0 && d > 0) pic.set(x, y, hex('#9fe9ea'), 0.62); if (abs(q) < 0.95) pic.set(x, y, hex('#ffffff'), 0.96); else if (q < 0 && q > -4 && noise(x / 3, y / 3, 17) > 0.6) pic.set(x, y, hex('#e6fbff'), 0.8);
    const u = noise(x / 60, y / 60, 6) * 2 % 1, r = -15 + 12 * u; if (abs(d - r) < 0.8 && noise(x / 8, y / 8, 23) > 0.36) pic.set(x, y, hex('#e6fbff'), 0.85 * sin(PI * u)); }
  return pic;
}

// ---------- what stands there ----------
const MORE = {
  glass: { ramp: ['#27486a', '#3f7396', '#6fb0c8', '#c4ecee'], pri: 1.2 }, bottle: { ramp: ['#1c5a48', '#2f8a62', '#5cc48a', '#b4f0c4', '#f2fff0'], pri: 1.6, edge: '#123a34' }, cork: { ramp: ['#8a5a34', '#c08c54', '#e0b47c'], pri: 1.6 }, scroll: { ramp: ['#c9a878', '#f0dcb0', '#fff6dc'], pri: 1.8 },
  clay: { ramp: ['#5a3430', '#7c4a40', '#9f6552', '#bd8266', '#d3a080', '#e8c09c'], tex: (u, v) => { const r = floor(v / 3.6), k = floor(u / 3.2); return (v / 3.6 - r < 0.28 ? -0.14 : 0) + ((u / 3.2) % 1 < 0.34 ? -0.1 : 0.04) + (hash(k, r, 5) - 0.5) * 0.16; } }, // the other houses' quieter roofs: red and blue are the tavern's and the shipwright's
  ash: { ramp: ['#433a50', '#5b5168', '#786d82', '#968a9a', '#b4a8b2', '#d2c8cc'] }, stoneGrey: { ramp: ['#6a7488', '#98a2b4', '#c0c8d4'] },
  green: { ramp: ['#1d5a44', '#2f7f56', '#4aa468', '#7cc888'] }, tan: { ramp: ['#7a4a34', '#a86c46', '#cf9660', '#eabd84'], thru: 0.6 }, lamp: { ramp: ['#fff0b8'], glow: true, pri: 2, edge: '#8a4a1c' },
};
MORE.ash.tex = MORE.clay.tex;
const mats = allMats(null, MORE), LOOK = { mats, view: VIEW, sun: SUN, lines: 2, amb: 0.27, dif: 0.6 }, items = [];
const draw = (M, o = {}) => render(M, { w: 190, h: 170, ax: 95, ay: 130, ...LOOK, ...o });
// `y`: where it meets the ground, in px down the map. `under`: part of the ground, never in front of a walker. `afloat`: the same, in the water.
const put = (x, y, M, o = {}) => { const m = o.scale || o.heading ? turned(M, { scale: o.scale || 1, heading: o.heading || 0 }) : M; items.push({ x, y, img: draw(m, o.cell), ...o }); };
const FOLK = {
  grocer: { skin: '#8a5638', coat: '#e0963a', vest: '#f4eee0', legs: '#6b4a34', hat: 'scarf', hatC: '#d8483e', hair: '#3a2030', long: true }, fisher: { skin: '#c98a5c', coat: '#4c8a8c', vest: '#e8d8b0', legs: '#5a4a3a', hat: 'scarf', hatC: '#e6c25a', hair: '#8a8088', beard: 'long' },
  hand: { skin: '#f0b890', coat: '#e6e2da', stripes: '#c8463e', vest: null, legs: '#46506e', hat: 'scarf', hatC: '#3f7a56', hair: '#4a3020', beard: 'short', bare: true }, cook: { skin: '#f0b890', coat: '#9a5a8c', vest: '#f4eee0', legs: '#4a3a5a', hat: 'scarf', hatC: '#f4eee0', hair: '#a8582c', long: true },
};
const folk = (n, x, y, heading, o) => { const M = turned(person(FOLK[n], o), { heading }); items.push({ x, y, soft: true, img: render(M, { w: 40, h: 40, ax: 20, ay: 32, view: FOLK_VIEW, sun: FOLK_SUN, mats: FOLK_MATS, outline: 1, lines: 1.2, amb: 0.36, dif: 0.64 }) }); }; // drawn as the pirate is

const home = (w, h, walls, roof, k) => made(M => { house(M, { w, d: 20, wall: h, ridge: h + 15, roof, walls }); door(M, (k % 2 ? 1 : -1) * w * 0.2, 7, 15); win(M, (k % 2 ? -1 : 1) * w * 0.22, 11); if (h > 24) for (const s of [-1, 1]) win(M, s * w * 0.24, h - 7); if (k % 3) { M.group().box(w * 0.18, w * 0.18 + 5, 11, 16, h + 6, h + 21, 'block'); } });
const shop = M => { // the shipwright's: a blue roof, a wide door, a saw over it
  house(M, { w: 46, d: 23, wall: 27, ridge: 45, roof: 'blue', walls: 'board', base: 'block', eave: 3 }); door(M, 0, 15, 20); win(M, -15.4, 13.4); win(M, 15.4, 13.4); lantern(M, 9.8, -1.6, 17);
  M.group().tube([[-22, -2, 31], [-22, -11, 31]], 0.9, 'iron', 5); M.group().tube([[-31, -9, 31], [-20, -9, 31]], 0.9, 'iron', 5); M.group().box(-31.4, -20.4, -9.6, -8.4, 16.6, 29.4, 'beam'); M.group().box(-30.2, -21.6, -10, -9, 17.8, 28.2, 'cream'); M.group().box(-26.8, -25, -10.8, -9.8, 18.6, 25, 'door'); M.group().box(-29.2, -22.6, -11, -9.8, 23.6, 27.2, 'iron'); // its sign: a hammer
};
const inn = M => { tavern(M, { walls: 'plaster', roof: 'tile' }); for (const x of [-3, 24.5]) { M.group().tube([[x, -4, 24], [x, -4, 21]], 0.4, 'iron', 4); M.group().ball([x, -4, 19.4], [1.5, 1.5, 2], 'lamp', 0, 0, 6); } };
const stocks = M => { // a new hull on the slip, her ribs bare, under a hoist
  for (const q of [-7, 7]) M.group().box(-30, 30, q - 1.3, q + 1.3, 0, 1.6, 'beam'); ribs(M, 0, 0, 1, 24, 0.82);
};
const tub = (k, c) => M => { M.group().tube([[0, 0, 0], [0, 0, 6]], t => 4.4 + 0.8 * t, 'barrel', 12); bush(M, 0, 0, 4.4, k); M.t.forEach(t => { if (t.m === 'bush') t.p = t.p.map(p => [p[0], p[1], p[2] + 5]); }); for (let i = 0; i < 7; i++) M.group().ball([(hash(i, k) - 0.5) * 9, -3.4 + 2 * hash(i, k, 2), 7 + 5 * hash(i, k, 3)], 1, c, 0, 0, 5); };
const bottles = M => { // the message in a bottle: a great one on a barrel, and a small stand with more
  const B = (x, y, z, s) => { M.group().tube([[x, y, z], [x, y, z + 0.6 * s], [x, y, z + 6.4 * s], [x, y, z + 7.8 * s], [x, y, z + 8.6 * s], [x, y, z + 11 * s]], t => (t < 0.62 ? 3 : t < 0.8 ? 2.2 : 1.35) * s, 'bottle', 12); M.group().tube([[x, y, z + 11 * s], [x, y, z + 13 * s]], 1.1 * s, 'cork', 7); };
  barrel(M, -10, 0, 0, 1.2); B(-10.4, -0.6, 13, 1.35); M.group().tube([[-12.6, -5.2, 15.6], [-8.4, -5.2, 20.2]], 1.3, 'scroll', 7);
  M.group().box(-1, 20, -3, 6, 0, 8, 'board'); M.group().box(-2, 21, -4, 7, 8, 9.4, 'beam'); for (const [x, s] of [[2.4, 0.78], [9.4, 0.92], [16.4, 0.78]]) B(x, 1, 9.4, s);
};
const table = M => { M.group().tube([[0, 0, 0], [0, 0, 9]], 1.6, 'beam', 7); M.group().tube([[0, 0, 9], [0, 0, 10.6]], 8, 'board', 16); M.group().surf((u, v) => { const a = u * 2 * PI; return [cos(a) * 8 * v, sin(a) * 8 * v, 10.7]; }, 16, 2, 'board', (u, v) => [cos(u * 2 * PI) * v * 9, sin(u * 2 * PI) * v * 9]); for (const [a, b] of [[-3, -2], [3.5, 1]]) M.group().tube([[a, b, 10.6], [a, b, 14]], 1.5, 'gold', 8); };
const lighthouse = M => { M.group().tube([[0, 0, 0], [0, 0, 5]], 13, 'block', 18); M.group().surf((u, v) => [cos(u * 2 * PI) * 13 * v, sin(u * 2 * PI) * 13 * v, 5], 18, 2, 'cap'); for (let i = 0; i < 5; i++) M.group().tube([[0, 0, 5 + i * 10], [0, 0, 15 + i * 10]], t => 9 - (i + t) * 0.7, i % 2 ? 'trimRed' : 'white', 18); M.group().tube([[0, 0, 55], [0, 0, 57.4]], 8, 'beam', 16); M.group().surf((u, v) => [cos(u * 2 * PI) * 8 * v, sin(u * 2 * PI) * 8 * v, 57.4], 16, 2, 'beam'); M.group().tube([[0, 0, 57.4], [0, 0, 64]], 4, 'lamp', 12); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + 0.3; M.group().tube([[cos(a) * 4.2, sin(a) * 4.2, 57], [cos(a) * 4.2, sin(a) * 4.2, 64]], 0.6, 'iron', 4); } M.group().tube([[0, 0, 64], [0, 0, 71]], t => 6.4 - 6 * t, 'trimRed', 14); M.group().ball([0, 0, 71.6], 1.1, 'gold', 0, 0, 6); const D = new Mesh(); door(D, 0, 6, 12); M.add(D, p => [p[0], p[1] - 8.6, p[2] + 3.6]); };
const gull = M => { M.group().ball([0, 0, 2.4], [2.9, 1.5, 1.5], 'white', 0, 0, 8); M.group().ball([0.9, -0.3, 3], [2.4, 1.3, 0.9], 'stoneGrey', 0, 0, 7); M.group().ball([-2.2, 0, 4.3], [1.3, 1.1, 1.2], 'white', 0, 0, 6); M.group().box(-4.6, -3.2, -0.4, 0.4, 3.8, 4.5, 'gold'); };
const fishing = M => { // somebody's fishing boat, her tan sail rolled up
  const l = 25, w = t => 8.6 * Math.sqrt(max(0, 1 - abs(t) ** 2.6)) * (t > 0 ? 1 - 0.12 * t : 1), rail = t => 8 + 3.4 * abs(t) ** 2.6;
  M.group().surf((u, v) => { const t = u * 2 - 1, a = v * PI; return [t * l, -cos(a) * w(t), rail(t) - sin(a) * (rail(t) + 2)]; }, 28, 12, 'green', (u, v) => [v * 22, u * l]); M.group().surf((u, v) => { const t = (u * 2 - 1) * 0.94; return [t * l, (v * 2 - 1) * w(t) * 0.94, 6]; }, 20, 4, 'deck', (u, v) => [u * 50, v * 17]);
  for (const s of [-1, 1]) M.group().tube(Array.from({ length: 25 }, (_, i) => { const t = i / 12 - 1; return [t * l, s * w(t), rail(t)]; }), 0.9, 'cream', 5); M.group().tube([[4, 0, 5], [4, 0, 46]], 1.2, 'beam', 7); M.group().tube([[4, 0, 15], [-20, 0, 17]], 0.9, 'beam', 6); M.group().tube(Array.from({ length: 12 }, (_, i) => [3 - i * 2, 0, 17 + sin(i * 1.4) * 0.4]), t => 2.3 - t * 0.9, 'tan', 8);
  for (const e of [[24, 0, 12], [-23, 0, 12]]) M.ropes.push({ a: [4, 0, 45], b: e, c: '#5a4030' }); M.group().box(10, 17, -3, 3, 6, 9.6, 'board'); basket(M, -11, -1, 6);
};
const buoy = M => { M.group().tube([[0, 0, -1], [0, 0, 3]], t => 4 + sin(PI * t), 'trimRed', 12); M.group().tube([[0, 0, 3], [0, 0, 10]], t => 2.6 - 1.4 * t, 'white', 9); M.group().ball([0, 0, 11], 1.3, 'lamp', 0, 0, 6); };
const jetty = M => { // the landing stage: planks on posts, `L` long and two tiles deep
  const L = 14 * PX, D = 2 * PX / SV; M.group().box(0, L, 0, D, -2.4, 0, 'beam'); for (let i = 0; i < L / 4; i++) M.group().box(i * 4, i * 4 + 4, -0.6, D + 0.6, -1, 0.05 + 0.001 * (i % 2), 'quayplank');
  for (let i = 0; i <= 5; i++) for (const y of [0.4, D - 0.4]) { const x = 3 + i * (L - 6) / 5; if (!i && y > 1) continue; // that corner lies against the quay
    M.group().tube([[x, y, -DEEP - 3], [x, y, 5]], 2, 'beam', 8); M.group().ball([x, y, 5], [2.1, 2.1, 0.8], 'board', 0, 0, 7); }
};
mats.quayplank = { ramp: ['#3e2822', '#5c3c2e', '#7d5540', '#9c7050', '#b98d66', '#d0a97e', '#e6c69a'], tex: (u, v) => (u % 4 < 0.9 ? -0.2 : 0.02) + (hash(floor(u / 4), 3) - 0.5) * 0.13 + (noise(floor(u / 4) * 3.1, v / 7, 6) - 0.5) * 0.18 };

const line = (x0, y0, x1, y1, sag, each) => { for (let i = 0, n = Math.ceil(hypot(x1 - x0, y1 - y0) * 1.5); i <= n; i++) { const t = i / n; each(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)), t, i); } };
const drawn = (x, y, w, h, fn, o = {}) => { const col = Array(w * h).fill(null); fn((i, j, c) => { const X = i - x, Y = j - y; if (X > 0 && Y > 0 && X < w - 1 && Y < h - 1) col[Y * w + X] = hex(c); }); items.push({ x, y: o.sort, top: y, img: { w, h, ax: 0, ay: o.sort - y, col, shadow: new Uint8Array(w * h) }, ...o }); }; // lines and ropes, dot by dot

function scene() {
  // the town behind the harbor
  for (const [x, y, w, h, walls, roof, k] of [[70, 63, 32, 20, 'rose', 'clay', 4], [112, 46, 30, 20, 'plaster', 'ash', 2], [152, 84, 26, 28, 'ochre', 'clay', 2], [162, 53, 30, 20, 'rose', 'ash', 1], [214, 46, 30, 20, 'plaster', 'clay', 4], [251, 78, 30, 28, 'ochre', 'ash', 1]]) put(x, y, home(w, h, walls, roof, k));
  for (const [id, x, M] of [['shipwright', 112, shop], ['tavern', 200, inn]]) items.push({ id, x, y: 96, imgs: [0, 0.35, 0.7, 1].map(o => { openDoors(o); const img = draw(made(M)); openDoors(0); return img; }) });
  put(58, 106, made(stocks)); for (const [x, k, c] of [[143, 2, 'red2'], [160, 5, 'gold']]) put(x, 95, made(tub(k, c)));
  for (const [x, y, t, f] of [[40, 78, 1.1, -1], [186, 42, 1.1, 1], [284, 74, 1.15, 1], [27, 136, 0.95, -1]]) put(x, y, palm(x, t, f));
  for (const [x, y, r] of [[54, 73, 5], [92, 64, 4], [136, 62, 4], [234, 56, 5], [272, 84, 4.4], [238, 92, 3.6], [34, 104, 4], [276, 62, 4], [91, 40, 4], [189, 56, 4]]) put(x, y, made(M => bush(M, 0, 0, r, x)));
  put(292, 92, boulders(5, 3, 6), { afloat: true }); put(18, 108, boulders(11, 3, 6));
  // the market, the tables and what waits to be loaded
  put(99, 148, made(M => stall(M, 'cloth2', [['gold', 1.8], ['red2', 1.8], ['bush', 2.2]])), { scale: 0.9 }); put(164, 148, made(M => stall(M, 'cloth', [['fish', 2], ['cork', 1.9], ['fish', 2]])), { scale: 0.9 }); folk('grocer', 131, 142, -0.3, { armL: 2 }); put(135, 148, made(M => basket(M, 0, 0)));
  put(222, 148, made(bottles)); put(234, 107, made(table)); folk('cook', 248, 106, -1); put(53, 126, made(M => { barrel(M, -1, 2); barrel(M, 2, -8, 0, 0.95); }));
  for (const x of [120, 184]) put(x, 161, made(M => bollard(M, 0, 0)), { scale: 0.8 }); for (const x of [256, 438]) put(x, 163, made(M => bollard(M, 0, 0)), { scale: 1.1 }); put(64, 197, made(lighthouse));
  folk('fisher', 91, 184, 1.1, { armR: 2 }); drawn(94, 158, 30, 50, set => { line(97, 174, 110, 165, 0, (x, y) => set(x, y, '#5a3a28')); line(110, 166, 110, 190, 0, (x, y, t, i) => { if (i % 3) set(x, y, '#dfeaf0'); }); }, { sort: 185 });
  // the landing stage and the harbor
  items.push({ x: 224, y: 192, under: true, img: render(made(jetty), { w: 270, h: 90, ax: 20, ay: 60, ...LOOK, ground: -DEEP }) });
  put(416, 188, made(M => { box(M, 0, 0, 0, 13); box(M, 14.5, 2, 0, 11); box(M, 3, 1, 11.4, 9); barrel(M, -7, 3); })); folk('hand', 394, 184, 1, { armR: 1 });
  put(148, 204, made(fishing), { afloat: true, heading: -0.12 }); put(200, 184, made(M => skiff(M, 0, 0, 0, 12, { m: 'board' })), { afloat: true, heading: 0.1 }); put(276, 216, made(M => skiff(M, 0, 0, 0, 12, { m: 'rose' })), { afloat: true, heading: PI - 0.25 }); put(216, 224, made(buoy), { afloat: true, scale: 0.9 });
  drawn(110, 156, 100, 50, set => { line(122, 159, 125, 192, 0, (x, y) => set(x, y, '#c9a878')); line(186, 159, 189, 179, 0, (x, y) => set(x, y, '#c9a878')); }, { sort: 162 });
  for (const [x, y, z, w] of [[360, 193, 5, 1], [162, 161, 1, -1], [84, 206, 0, 1]]) put(x, y, made(M => { const G = new Mesh(); gull(G); M.add(G, p => [p[0] * w, p[1], p[2] + z]); }));
}

// ---------- put together ----------
export function portIsland() {
  scene(); const pic = ground(), shade = new Uint8Array(W * H);
  for (const it of items) { const img = it.img || it.imgs[0]; if (!it.soft) img.shadow.forEach((v, o) => { if (!v) return; const X = Math.round(it.x) - img.ax + o % img.w, Y = Math.round(it.y) - img.ay + floor(o / img.w); if (X >= 0 && Y >= 0 && X < W && Y < H) shade[Y * W + X] = 1; }); }
  for (let o = 0; o < W * H; o++) if (shade[o]) pic.set(o % W, floor(o / W), SHADE, dry[o] ? 0.34 : 0.26);
  const flat = items.filter(i => i.under || i.afloat).sort((a, b) => a.y - b.y);
  for (const it of flat) { const X = Math.round(it.x) - it.img.ax, Y = Math.round(it.y) - it.img.ay, { w, h, col } = it.img; pic.put(it.img, it.x, it.y); // foam where it stands in the water
    if (it.afloat) for (let x = 0; x < w; x++) { let y = h - 1; while (y >= 0 && !col[y * w + x]) y--; if (y > it.img.ay - 14 && noise((X + x) / 3, 2, 8) > 0.3) pic.set(X + x, Y + y + 1, hex('#eefcff'), 0.85); } }
  return { pic, things: items.filter(i => !flat.includes(i)) };
}
const land = { map: MAP.map(r => [...r].map(c => (c === '#' ? '#' : '.')).join('')), start: START, ship: SHIP, places: PLACES };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2]; if (!dir) throw new Error('node art/tools/port-island.js <folder>'); fs.mkdirSync(dir, { recursive: true });
  const { pic, things } = portIsland(), SHEET = 512, trim = img => { let x0 = img.w, y0 = img.h, x1 = 0, y1 = 0; img.col.forEach((c, o) => { if (!c) return; const x = o % img.w, y = floor(o / img.w); x0 = min(x0, x); x1 = max(x1, x + 1); y0 = min(y0, y); y1 = max(y1, y + 1); }); if (!x0 || !y0 || x1 === img.w || y1 === img.h) throw new Error('a picture runs out of its cell'); return { x0, y0, w: x1 - x0, h: y1 - y0 }; };
  const cells = things.flatMap((it, i) => (it.imgs || [it.img]).map(img => ({ i, img, t: trim(img) }))).sort((a, b) => b.t.h - a.t.h); let x = 0, y = 0, row = 0;
  for (const c of cells) { if (x + c.t.w > SHEET) { x = 0; y += row; row = 0; } c.x = x; c.y = y; x += c.t.w; row = max(row, c.t.h); }
  const sheet = new Pic(SHEET, y + row); for (const c of cells) for (let j = 0; j < c.t.h; j++) for (let i = 0; i < c.t.w; i++) { const q = c.img.col[(c.t.y0 + j) * c.img.w + c.t.x0 + i]; if (q) sheet.set(c.x + i, c.y + j, q); }
  const list = things.map((it, i) => ({ y: Math.round(it.sort ?? it.y), ...(it.id ? { door: it.id } : {}), frames: cells.filter(c => c.i === i).sort((a, b) => (it.imgs ? it.imgs.indexOf(a.img) - it.imgs.indexOf(b.img) : 0)).map(c => [c.x, c.y, c.t.w, c.t.h, Math.round(it.x) - c.img.ax + c.t.x0, Math.round(it.y) - c.img.ay + c.t.y0]) }));
  pic.save(path.join(dir, 'ground.png')); sheet.save(path.join(dir, 'things.png')); fs.writeFileSync(path.join(dir, 'port.json'), JSON.stringify({ size: [W, H], things: list, land }));
  console.log(`${things.length} things, sheet ${SHEET} x ${sheet.h}`);
}
