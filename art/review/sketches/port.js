// Three sketches of a scene for behind the port screen's buttons: node art/review/sketches/port.js <folder> [a b c]
// Each is 480 x 222 game pixels, four frames under each other (4 a second), made with the game's own models and light.
// The owner liked all three, so the game's ports grew from them (art/tools/ports.js, which borrows the tools here); the sketches
// themselves stay as they were picked. The title and the buttons cover the middle (x 80 to 400, y 60 to 162), so what there is to see stands around it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mesh, turned, render, noise, hash, fbm, Pic, hex } from './r3.js';
import { materials as islandMats, SUN, barrel, bush, palm, house, door, win, lantern, coil } from './island.js';
import { person, LOOKS, PEOPLE, MATS } from './people.js';
import { CLASSES, model, materials as shipMats, PALETTE } from '../../tools/shipmodel.js';

let W = 480, H = 222; export const size = (w, h) => { W = w; H = h; }; // the game's ports are larger
const N = 4, PI = Math.PI, { sin, cos, max, min, floor, abs, hypot } = Math;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), code = c => '#' + c.map(v => Math.round(max(0, min(255, v))).toString(16).padStart(2, '0')).join(''), step = (r, v) => r[max(0, min(r.length - 1, floor(v * r.length)))];

// ---------- materials ----------
const PLASTER = ['#7a5a58', '#a07e70', '#c6a48a', '#e2c6a4', '#f2deba', '#fbf0d4', '#fffaea'], TILE = ['#5a1c22', '#842c28', '#ad4430', '#cc6038', '#e4824a', '#f4a86a'], SLAB = ['#4c4454', '#6a5f6a', '#8d7f80', '#ad9c92', '#c8b6a2', '#dfcfb6', '#f1e5cb'];
const at = (v, n, w) => v / n - floor(v / n) < w;
const own = {
  plaster: { ramp: PLASTER, tex: (u, v) => (fbm(u / 9, v / 7, 3) - 0.5) * 0.22 }, ochre: { ramp: ['#6a3e34', '#965c3c', '#bf8048', '#dba258', '#efc277', '#fadc9c'], tex: (u, v) => (fbm(u / 9, v / 7, 4) - 0.5) * 0.22 }, rose: { ramp: ['#6a3440', '#945050', '#bd7466', '#d99880', '#eebb9c', '#fad8bc'], tex: (u, v) => (fbm(u / 9, v / 7, 5) - 0.5) * 0.22 },
  tile: { ramp: TILE, tex: (u, v) => { const r = floor(v / 3.6), k = floor(u / 3.2); return (v / 3.6 - r < 0.28 ? -0.18 : 0) + (at(u, 3.2, 0.34) ? -0.13 : 0.05) + (hash(k, r, 5) - 0.5) * 0.2; } },
  pave: { ramp: SLAB, tex: (u, v) => { const r = floor(v / 13), s = u + (r % 2) * 9 + hash(r, 2) * 6, k = floor(s / 19); return (at(v, 13, 0.15) || at(s, 19, 0.06) ? -0.17 : 0) + (hash(k, r, 9) - 0.5) * 0.17 + (noise(u / 3, v / 7, 6) - 0.5) * 0.1; } }, cap: { ramp: SLAB, tex: u => (at(u, 15, 0.08) ? -0.25 : 0.07) },
  block: { ramp: SLAB, tex: (u, v) => { const r = floor(v / 6), s = u + (r % 2) * 6 + hash(r, 2) * 3, k = floor(s / 12); return (at(v, 6, 0.2) || at(s, 12, 0.09) ? -0.2 : 0) + (hash(k, r, 9) - 0.5) * 0.2; } },
  turf: { ramp: ['#1f5236', '#2c6b3c', '#3f8842', '#5ca24a', '#83bb58', '#aed270'], tex: (u, v, P) => (fbm(P[0] / 8 + 50, (P[1] + P[2]) / 9 + 50, 21) - 0.5) * 0.75 + (hash(P[0] / 1.2, P[1] / 2.5 + P[2]) > 0.88 ? 0.12 : 0) }, shore: { ramp: ['#1f5236', '#2c6b3c', '#3f8842', '#5ca24a', '#83bb58', '#aed270'], tex: (u, v, P) => (P[2] < -9 ? { cut: true } : P[2] < -2 + noise(P[0] / 5, P[1] / 5, 3) * 4 ? { m: 'sand', d: 0.12 + (noise(P[0] / 3, P[1] / 3) - 0.5) * 0.2 } : own.turf.tex(u, v, P)) },
  deck: { ramp: ['#33211f', '#523329', '#744a33', '#956441', '#b48152', '#cf9f6a', '#e6bf8a'], tex: (u, v) => { const r = floor(v / 7); return (at(v, 7, 0.17) ? -0.26 : 0) + (hash(r, 4) - 0.5) * 0.16 + (noise(u / 14, r * 2.3, 6) - 0.5) * 0.22 + (at(u + hash(r, 7) * 40, 40, 0.03) ? -0.22 : 0); } },
  board: { ramp: ['#432619', '#663c23', '#8a5630', '#ad7340', '#cb9356', '#e5b577', '#f6d49c'], tex: (u, v) => { const r = floor(u / 4); return (at(u, 4, 0.24) ? -0.2 : 0.02) + (hash(r, 3) - 0.5) * 0.18 + (noise(u, v / 6, 7) - 0.5) * 0.12; } }, sand: { ramp: ['#b98a58', '#d3a96e', '#e8c88c', '#f6e0ac'] },
  net: { ramp: ['#5a4a3a', '#8f7a58', '#c4ad7e'], tex: (u, v) => (at(u + v, 3, 0.34) || at(u - v + 300, 3, 0.34) ? 0 : { cut: true }) }, fish: { ramp: ['#42607a', '#7fa3b8', '#c6dde4', '#ffffff'], pri: 1.5 }, cream: { ramp: ['#8a7480', '#c3ae98', '#ecdcc0', '#fff8e4'], thru: 0.8 }, flagRed: { ramp: ['#5c1428', '#94233a', '#cc3a44', '#f06a58'], thru: 0.9, pri: 1.4 }, flagBlue: { ramp: ['#1e2f86', '#2a49b8', '#4a78ec', '#8fb4ff'], thru: 0.9, pri: 1.4 },
};
function allMats(grade, more = {}) { // grade: what the hour does to a colour; what glows keeps its own
  const out = {}, put = (k, m) => out[k] ||= { ...m, ramp: m.glow || !grade ? m.ramp : m.ramp.map(c => code(grade(hex(c)))), edge: grade ? code(grade(hex(m.edge || '#2a1826'))) : m.edge };
  for (const [k, m] of Object.entries({ ...islandMats('B'), ...own, ...more })) put(k, m); Object.defineProperty(out, 'people', { value: () => { for (const [k, m] of Object.entries(MATS)) put(k, m); } }); return out; // people bring their colours when they are drawn
}

// ---------- the ship: the player's own, moored, her sails furled ----------
function ship(name, heading, scale, { sails = false, bare = false } = {}) {
  const K = structuredClone(CLASSES[name]), real = c => PALETTE[parseInt(c.slice(5), 16)][0], mats = {};
  if (!sails) { K.jibs = []; for (const m of K.masts) for (const s of m.sails) Object.assign(s, s.type === 'square' ? { zB: s.zT - 2, foot: s.hw * 0.96, bulge: 1.3 } : { zT: s.zB + 3.4, peak: 0.2 }); }
  const M = model(K, {}, heading); M.t = M.t.filter(t => !['shirt', 'shirt2', 'skin'].includes(t.m)); for (const r of M.ropes) r.c = real(r.c); // her crew has gone to the tavern
  if (bare) { M.t = M.t.filter(t => !/^(spar|square|gaff|jib|iron|flag)/.test(t.m)); M.ropes = []; } // a wreck: no masts left
  if (name === 'galleon') { for (const y of [-4.3, -1.45, 1.45, 4.3]) { M.group().box(-19, -18.3, y - 1.15, y + 1.15, 12, 15, 'gold'); M.box(-19.2, -18.3, y - 0.8, y + 0.8, 12.4, 14.6, 'window'); } for (const z of [11.2, 15.8]) M.group().box(-19.2, -18.2, -6.2, 6.2, z, z + 0.6, 'gold'); } // her great cabin
  for (const [k, m] of Object.entries(shipMats(K, {}))) mats['ship ' + k] = { ...m, ramp: m.ramp.map(real), edge: m.edge && real(m.edge), tex: m.tex && ((u, v, P) => { const r = m.tex(u, v, P); return r && r.m ? { ...r, m: 'ship ' + r.m } : r; }) }; for (const t of M.t) t.m = 'ship ' + t.m;
  const pose = { heading, scale }, mast = K.masts.find(m => m.flag) || K.masts[0], R = p => turned({ t: [{ p: [p, p, p], n: [p, p, p] }], ropes: [] }, pose).t[0].p[0];
  return { M: turned(M, pose), mats, top: R([mast.x, 0, mast.top]) };
}
const flag = (M, [x, y, z], f, l, h, m, way = -1) => M.group().surf((u, v) => [x + way * l * u, y - 1 + sin(u * 5 - f / N * 2 * PI) * 2.6 * u, z - h * v * (1 - u * 0.25) - u * u * 2 + sin(u * 5 - f / N * 2 * PI) * 1.3 * u], 12, 3, m);

// ---------- sky and sea ----------
function sky(pic, ramp, y1, k = 1) { for (let y = 0; y < y1; y++) for (let x = 0; x < W; x++) pic.set(x, y, hex(step(ramp, y / y1 + (fbm(x / 60, y / 5, k) - 0.5) * 0.13))); }
function cloud(pic, x, y, s, k, ramp, sun = [-0.6, -0.75]) { // round puffs on a flat foot, lit from the sun's side
  const P = Array.from({ length: 11 }, (_, i) => { const t = i / 10 * 2 - 1, r = s * (0.2 + 0.24 * (1 - t * t) + 0.12 * hash(i, k, 1)); return [x + t * s * 1.5, y - r * 0.5 - (1 - t * t) * s * 0.3 * hash(i, k, 2), r]; });
  for (let j = floor(y - s * 1.3); j <= y; j++) for (let i = floor(x - s * 2.2); i < x + s * 2.2; i++) { let b = null; for (const [a, c, r] of P) { const d = hypot(i - a, j - c) / r; if (d < 1 && (!b || c + r * d < b.q)) b = { q: c + r * d, v: 0.56 + 0.34 * ((i - a) / r * sun[0] + (j - c) / r * sun[1]) - 0.26 * max(0, 1 - (y - j) / s / 0.45) }; } if (b) pic.set(i, j, hex(step(ramp, b.v + (noise(i / 5, j / 2.5, k) - 0.5) * 0.12))); }
}
// water from y0 (far) to y1 (near): flat dashes that grow toward us; frame 4 runs into frame 1 again
function sea(pic, f, { y0, y1 = H, far, ramp, glint, is = () => true, chop = 1, gleam = 0.8, tone = c => c }) {
  const ph = 2 * PI * f / N, C = cos(ph), D = sin(ph);
  for (let y = y0; y < y1; y++) { const t = (y - y0) / (H - y0), r = 1 / (5 + 13 * t), q = 26 * Math.log(1 + 5 * t); for (let x = 0; x < W; x++) { if (!is(x, y)) continue;
    const a = (x - 240) * r + 60, n = noise(a, q, 1) - 0.5, m = noise(a * 1.4 + 9, q * 1.2, 2) - 0.5, l = n * C + m * D, big = fbm(x / 90, y / 14, 7) - 0.5; let c = hex(step(ramp, t * 0.92 + big * 0.4 + l * 0.16 * chop)); if (far && t < 0.12) c = mix(c, hex(far), 0.55 * (1 - t / 0.12));
    c = tone(c, x, y); pic.set(x, y, c); const w = noise(a * 0.7 + 30, q * 1.1 + 5, 3) - 0.5 + l * 0.55; if (w > 0.45 - 0.05 * gleam) pic.set(x, y, hex(glint), 0.45 + 0.4 * gleam); else if (w < -0.4) pic.set(x, y, mix(c, [10, 30, 80], 0.25)); } }
}
// what stands in the water, upside down under its foot, broken up by the ripples
function mirror(pic, img, X, Y, f, { a = 0.4, long = 0.8, foot = Y, is = () => true, tint, wob = 1 } = {}) {
  for (let y = foot; y < H; y++) { const k = y - foot, j = Math.round(foot - k / long) - Y + img.ay; if (j < 0) break; if (j >= img.h) continue; const s = Math.round(sin(y * 1.7 + 2 * PI * f / N) * (0.6 + k * 0.035) * wob + sin(y * 0.61 - 2 * PI * f / N) * k * 0.03 * wob); 
    for (let i = 0; i < img.w; i++) { const c = img.col[j * img.w + i], x = X - img.ax + i + s; if (c && hash(y, (x + 17 * hash(y, 5)) / 26, 3) > 0.16 && is(x, y)) pic.set(x, y, tint ? mix(c, tint, 0.35) : c, a * max(0.25, 1 - k / 130)); } }
}
const gull = (pic, x, y, f, c = '#ffffff', d = '#8fa3bd') => [[[-3, -2], [-2, -2], [-1, -1], [0, 0], [1, -1], [2, -2], [3, -2]], [[-4, -1], [-3, -1], [-2, -1], [-1, 0], [0, 0], [1, 0], [2, -1], [3, -1], [4, -1]], [[-3, 1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 1]], [[-4, -1], [-3, -1], [-2, -1], [-1, 0], [0, 0], [1, 0], [2, -1], [3, -1], [4, -1]]][f % 4].forEach(([i, j]) => { pic.set(x + i, y + j, hex(c)); if (abs(i) < 2) pic.set(x + i, y + j + 1, hex(d)); });

// a layer of the scene: a mesh whose x is the picture's x; the world's zero lies on the picture's lower edge
const layer = (M, mats, view, o = {}) => (mats.people?.(), render(M, { w: W, h: H, ax: 0, ay: H, view, sun: SUN, mats, lines: 2.4, amb: 0.28, dif: 0.62, ...o }));
const stand = (M, m, x, y, z, o = {}) => M.add(turned(m, { ...o, at: [x, y, z] }));
const made = fn => { const M = new Mesh(); fn(M); return M; };
const post = (M, x, y, z0, z1, r = 2.2, m = 'beam') => { M.group().tube([[x, y, z0], [x, y, z1]], r, m, 8); };
const bollard = (M, x, y, z = 0) => { M.group().tube([[x, y, z], [x, y, z + 5], [x, y, z + 6], [x, y, z + 8]], t => (t > 0.6 ? 3.6 : 2.5), 'iron', 10); M.group().ball([x, y, z + 8], [3.5, 3.5, 1.4], 'iron', 0, 0, 7); };
const box = (M, x, y, z, w, h = w * 0.86) => { M.group().box(x, x + w, y, y + w, z, z + h, 'board'); const b = 1.7, F = y - 0.5; for (const [a, c, d, e] of [[0, b, 0, h], [w - b, w, 0, h], [0, w, 0, b], [0, w, h - b, h]]) M.group().box(x + a, x + c, F, y + 0.4, z + d, z + e, 'beam'); M.group().tube([[x + 1, F, z + 1.5], [x + w - 1, F, z + h - 1.5]], 0.8, 'beam', 4); for (const q of [0, w - b]) M.group().box(x + q, x + q + b, y, y + w, z + h - 0.2, z + h + 0.5, 'beam'); };
const stall = (M, cloth, goods) => { // a market stall with its striped roof
  for (const x of [-20, 20]) { post(M, x, 0, 0, 27, 1); post(M, x, 14, 0, 33, 1); } M.group().box(-19, 19, 0, 11, 0, 10, 'board'); M.group().box(-20.5, 20.5, -2, 12, 10, 11.6, 'beam'); M.group().surf((u, v) => [-23 + 46 * u, -5 + 22 * v, 26 + 9 * v - 1.6 * sin(PI * v) - 1.2 * (1 - v) * abs(sin(u * 46 / 6 * PI))], 46, 8, cloth, (u, v) => [u * 46, v]);
  goods.forEach(([m, r], k) => { const x = -14 + k * 28 / (goods.length - 1); M.group().box(x - 4.4, x + 4.4, 0, 8, 11.6, 13.2, 'wicker'); for (let i = 0; i < 7; i++) M.group().ball([x - 3 + (i % 3) * 3 , 1.4 + floor(i / 3) * 2.4, 14 + (i > 5 ? 2 : 0)], r, m, 0, 0, 6); });
};
const basket = (M, x, y, z = 0) => { M.group().surf((u, v) => { const a = u * 2 * PI, r = 4.6 + 1.4 * v; return [x + cos(a) * r, y + sin(a) * r, z + 6 * v]; }, 16, 3, 'wicker'); for (let i = 0; i < 6; i++) M.group().ball([x + (hash(i, x) - 0.5) * 7, y + (hash(i, x, 2) - 0.5) * 6, z + 6.2 + hash(i, 4)], [2.8, 1.2, 1.1], 'fish', 0, 0, 6); };

// ---------- A: a bright morning; we stand on the quay and look out over the bay ----------
function tavern(M, { walls = 'plaster', roof = 'tile' } = {}) { // two floors, the upper one leaning out over the street
  M.group().box(-27, 27, 0, 22, 0, 23, 'block'); M.group().box(-30, 30, -4, 24, 23, 25.4, 'beam'); const U = new Mesh(); house(U, { w: 58, d: 26, wall: 20, ridge: 40, roof, walls, base: 'beam', eave: 3.4 }); M.add(U, p => [p[0], p[1] - 3.4, p[2] + 24.6]);
  for (const x of [-19, -9.6, 9.6, 19]) M.group().box(x - 0.9, x + 0.9, -4.2, -3, 26, 44, 'beam'); for (const [a, b] of [[-28, -19], [28, 19]]) M.group().tube([[a, -4, 27], [b, -4, 43]], 0.8, 'beam', 4);
  const V = new Mesh(); for (const x of [-14.3, 0, 14.3]) win(V, x, 10.4); M.add(V, p => [p[0], p[1] - 3.4, p[2] + 24.6]); door(M, -8, 11, 19); win(M, 7, 12.4); win(M, 18.6, 12.4); win(M, -21, 12.4); lantern(M, 0.4, -1.6, 17);
  M.group().box(14, 21, 9, 16, 50, 74, 'block'); M.box(13, 22, 8, 17, 73, 75.6, 'block');
  M.group().tube([[21, -7, 45], [34, -9, 45]], 0.9, 'iron'); M.group().box(23.6, 34.4, -9.6, -8.4, 30.5, 43, 'beam'); M.group().box(24.8, 33.2, -10, -9, 31.6, 41.8, 'cream'); M.group().box(26.4, 30.6, -10.6, -9.6, 33, 38.4, 'gold'); M.group().box(26, 31, -10.7, -9.6, 38, 40, 'white'); M.group().box(30.8, 32.4, -10.6, -9.6, 34.2, 37.4, 'gold'); // its sign: a mug
}
function shed(M) { // the shipwright's: open in front, a new hull on the stocks inside
  M.group().box(-38, 38, 24, 26, 0, 34, 'board'); M.group().box(-38, -35, 0, 26, 0, 34, 'board'); M.group().box(35, 38, 0, 26, 0, 34, 'board'); for (const x of [-36, 0, 36]) { M.group().box(x - 1.7, x + 1.7, -1, 2, 0, 35, 'beam'); if (x) M.group().tube([[x, 0, 24], [x - Math.sign(x) * 9, 0, 34]], 1, 'beam', 5); }
  const U = new Mesh(); house(U, { w: 78, d: 26, wall: 3, ridge: 20, roof: 'blue', walls: 'board', base: 'beam', eave: 4 }); M.add(U, p => [p[0], p[1], p[2] + 33]);
}
const ribs = (M, X, Y, z, l, k = 1) => { // a hull being built: keel, stem, ribs and the first planks
  const w = t => 13 * k * Math.sqrt(max(0, 1 - abs(t) ** 2.6)), zz = t => 3 + 5 * abs(t) ** 3, P = (t, a) => [X + t * l, Y - cos(a) * w(t), z + zz(t) + (1 - sin(a)) * 15 * k];
  for (let i = -5; i <= 5; i++) M.group().tube(Array.from({ length: 13 }, (_, j) => P(i / 6, j / 12 * PI)), 0.95, 'rope', 5); M.group().surf((u, v) => P((u * 2 - 1) * 0.97, 0.75 + v * 0.8), 20, 5, 'deck', (u, v) => [u * l * 2, v * 22]);
  for (const a of [0, 0.36, PI - 0.05]) M.group().tube(Array.from({ length: 21 }, (_, j) => P((j / 10 - 1) * 0.98, a)), 1, 'trunk', 5); M.group().tube(Array.from({ length: 15 }, (_, j) => { const t = j / 7 - 1; return [X + t * l, Y, z + zz(t) - 0.6]; }), 1.5, 'beam', 6); for (const s of [-1, 1]) M.group().tube([[X + s * l * 0.98, Y, z + 7], [X + s * l * 1.07, Y, z + 24 * k]], 1.5, 'beam', 6);
  for (const s of [-0.6, 0.6]) { M.group().box(X + s * l - 2, X + s * l + 2, Y - 11, Y + 11, z, z + 2.6, 'beam'); for (const q of [-1, 1]) M.group().tube([[X + s * l, Y + q * 14, z], [X + s * l, Y + q * 10, z + 12]], 1, 'beam', 5); }
};
function harbor() {
  const V = 22, S = sin(V * PI / 180), mats = allMats(null, { glass: { ramp: ['#27486a', '#3f7396', '#6fb0c8', '#c4ecee'], pri: 1.2 } }), edge = 120, bg = new Pic(W, H), hor = 56;
  sky(bg, ['#2f86d6', '#3f97de', '#56a9e6', '#74bdec', '#97d1f1', '#bbe3f4', '#d8f0f3', '#eef7ea'], hor);
  for (const [x, y, s, k] of [[262, 47, 13, 1], [205, 50, 9, 2], [335, 50, 12, 4], [292, 22, 15, 3], [190, 13, 9, 5], [368, 14, 8, 7]]) cloud(bg, x, y, s, k, ['#8fb4dc', '#aecbe8', '#cfe2f2', '#ecf5fa', '#ffffff']);
  for (const [col, a, b, h, k] of [['#8cc0d8', 210, 400, 12, 3], ['#5fa3b8', 250, 352, 10, 5]]) for (let x = a; x < b; x++) { const t = (x - a) / (b - a), y = hor - h * sin(PI * t) ** 0.7 * (0.45 + 0.8 * fbm(x / 22, 0, k)); for (let j = Math.round(y); j < hor + 1; j++) bg.set(x, j, mix(hex(col), [255, 255, 255], j - y < 1 && k === 5 ? 0.3 : 0.12 * noise(x / 4, j / 3, k))); }
  const town = new Mesh(), low = new Mesh();
  // the hill behind the town, with houses climbing it
  const coast = x => 228 + max(0, x - 100) * 0.5 + max(0, x - 172) ** 2 * 0.075 + 12 * (noise(x / 14, 2, 8) - 0.5), hill = (x, y) => { const d = y - coast(x), up = 56 * Math.exp(-(((x + 6) / 110) ** 2)) + 24 * Math.exp(-(((x - 150) / 50) ** 2)); return min(d * 0.5, 8) - 10 + max(0, up - max(0, x - 185) * 0.6) * min(1, max(0, d / 85)) ** 0.8 + (fbm(x / 20, y / 20, 5) - 0.5) * 7 * min(1, max(0, d / 20)); };
  town.group().surf((u, v) => { const x = -20 + 260 * u, y = 222 + 190 * v; return [x, y, hill(x, y)]; }, 70, 60, 'shore');
  const home = (x, y, w, h, walls, roof, k = 0.8, hd = 0) => stand(town, made(M => { house(M, { w, d: 20, wall: h, ridge: h + 15, roof, walls }); door(M, -w * 0.2, 7, 15); win(M, w * 0.22, 11); if (h > 24) for (const s of [-1, 1]) win(M, s * w * 0.24, h - 7); }), x, y, hill(x, y - 2) - 1.5, { scale: k, heading: hd });
  home(116, 276, 30, 30, 'ochre', 'tile', 0.95); home(150, 296, 32, 19, 'plaster', 'blue', 0.9); home(92, 322, 30, 22, 'rose', 'blue', 0.85); home(128, 332, 28, 20, 'plaster', 'tile', 0.8); home(178, 302, 26, 18, 'ochre', 'tile', 0.8);
  for (const [x, y, s, w] of [[-2, 340, 1.1, 1], [164, 334, 0.95, 1], [108, 352, 0.85, -1], [78, 292, 0.9, -1], [42, 372, 0.9, 1]]) stand(town, palm(x + 9, 1.15, w), x, y, hill(x, y), { scale: s });
  for (let i = 0; i < 34; i++) { const x = hash(i, 61) * 215 - 6, y = 262 + hash(i, 62) * 110, z = hill(x, y); if (z > 2) bush(town, x, y, 3 + 3 * hash(i, 63), i); const t = town.t.slice(-1)[0]; if (z > 2 && t) for (const q of town.t.filter(r => r.m === 'bush' && !r.up && r.g === town.g)) { q.up = 1; q.p = q.p.map(p => [p[0], p[1], p[2] + z]); } }
  stand(town, made(M => { M.group().tube([[0, 0, -4], [0, 0, 3]], 9, 'block', 14); for (let i = 0; i < 5; i++) M.group().tube([[0, 0, 3 + i * 9], [0, 0, 12 + i * 9]], t => 6.6 - (i + t) * 0.5, i % 2 ? 'trimRed' : 'plaster', 14); M.group().tube([[0, 0, 48], [0, 0, 50]], 6.4, 'beam', 14); M.group().tube([[0, 0, 50], [0, 0, 57]], 3, 'lamp', 10); M.group().tube([[0, 0, 57], [0, 0, 63]], t => 5.4 - 5 * t, 'trimRed', 12); door(M, 0, 5, 12); }), 194, 352, hill(194, 352));
  // the upper street with the tavern, and the wall that holds it up
  town.group().box(-20, 92, 214, 270, -12, 34, 'block', 'pave'); town.group().box(-20, 93.5, 212.5, 217, 33, 36, 'cap');
  stand(town, made(tavern), 50, 228, 34); stand(town, palm(4, 1.5, 1), 4, 222, 34, { scale: 1.2 }); stand(town, made(M => { barrel(M, 0, 0); barrel(M, 10, 3, 0, 0.9); }), 82, 226, 34, { scale: 0.8 });
  // the quay: slabs, a lip of cut stone, steps up to the street
  low.group().box(-20, 500, -30, edge, -12, 0, 'pave'); low.group().box(-20, 101, edge, 215, -12, 0, 'pave'); low.group().box(-20, 500, edge - 5, edge + 1, -2, 2.4, 'cap'); low.group().box(97, 102, edge, 210, -2, 2.4, 'cap');
  for (let i = 0; i < 9; i++) low.group().box(78, 95, 206 - i * 6, 213, 0, 34 - i * 3.8, 'block', 'cap');
  stand(low, made(shed), 38, 140, 0, { scale: 0.92 }); ribs(low, 38, 134, 0, 30, 0.9);
  // the jetty beside the ship
  low.group().box(352, 376, edge, 250, -1, 2, 'beam', 'deck'); for (const y of [135, 165, 195, 225, 249]) for (const x of [352, 376]) post(low, x, y, -14, 8);
  // what lies about on the quay
  const P = (n, x, y, heading, o) => stand(low, person(LOOKS[n], o), x, y, 0, { heading });
  for (const x of [118, 206, 292, 388]) bollard(low, x, 106); stand(low, made(M => { barrel(M, 0, 0); barrel(M, 11, 3); barrel(M, 5, -8); barrel(M, 5.5, 0, 11, 0.95); }), 20, 60, 0, { scale: 1.25 }); stand(low, made(M => { box(M, 0, 0, 0, 15); box(M, 17, 3, 0, 12); box(M, 2, 2, 13.5, 10.5); }), 54, 52, 0, { scale: 1.1 });
  stand(low, made(M => { box(M, 0, 0, 0, 16); box(M, -13, -4, 0, 11); box(M, 3, 3, 14.4, 11); }), 440, 66, 0, { scale: 1.15 }); stand(low, made(M => { barrel(M, 0, 0); barrel(M, 10, -3); }), 416, 60, 0, { scale: 1.2 }); basket(low, 120, 66); basket(low, 134, 60); stand(low, made(M => coil(M, 0, 0)), 232, 64, 0, { scale: 1.5 }); stand(low, made(M => coil(M, 0, 0)), 330, 88, 0, { scale: 1.3 });
  low.group().surf((u, v) => { const x = 112 + 44 * u, y = 14 + 30 * v; return [x, y, 0.8 + 5 * sin(PI * u) * sin(PI * v) * (0.5 + noise(x / 7, y / 7, 3))]; }, 20, 14, 'net', (u, v) => [u * 44, v * 32]); for (const [x, y] of [[116, 18], [132, 12], [150, 20], [144, 40]]) low.group().ball([x, y, 2.4], 2.2, 'red2', 0, 0, 6);
  stand(low, made(M => stall(M, 'cloth2', [['gold', 1.8], ['red2', 1.8], ['bush', 2.2]])), 312, 26, 0); P('polly', 344, 36, -0.3, { armL: 2 });
  for (const [x, y, z] of [[0, 0, 0], [5, 0, 0], [2.5, 4, 0], [2.5, 1.4, 4]]) low.group().ball([386 + x, 40 + y, z + 2.6], 2.6, 'iron', 0, 0, 8);
  low.group().tube([[250, 30, 1.6], [276, 36, 1.6]], 1.3, 'iron', 7); low.group().tube([[246, 40, 1.4], [246, 33, 1.4], [250, 29, 1.4], [254, 23, 1.4], [260, 22, 1.4]], 1.5, 'iron', 7); low.group().tube([[271, 28, 2.6], [269, 42, 2.6]], 1.2, 'board', 6); low.group().tube(Array.from({ length: 13 }, (_, i) => [278 + 2.6 * cos(i / 6 * PI), 36 + 5 * sin(i / 6 * PI), 1.4]), 0.8, 'iron', 5); // an anchor
  P('gunner', 98, 74, 0.5, { armR: 2 }); P('nell', 156, 92, 2.6); P('boarder', 366, 74, -0.5, { step: 1 }); P('pirate', 200, 58, 0.25); stand(low, PEOPLE.catSit.m(0), 217, 54, 0, { heading: -0.2 });
  const F = ship('frigate', -2.2, 4.4), sm = { ...mats, ...F.mats }, X = 430, Y = 157, hull = layer(turned(F.M, { at: [X, 0, 0] }), sm, V, { ay: Y, lines: 3 }), A = layer(town, mats, V), B = layer(low, mats, V);
  const wet = (x, y) => !B.col[y * W + x] && y > hor, out = [];
  for (let f = 0; f < N; f++) {
    const p = new Pic(W, H); p.d.set(bg.d);
    sea(p, f, { y0: hor, y1: 190, far: '#d4eef0', ramp: ['#58b8dc', '#3fa9d6', '#2f9bd0', '#2a94c6', '#2fa3c4', '#3fb8c6', '#5accc8', '#7adccc'], glint: '#eefcff', is: wet, gleam: 1 });
    mirror(p, A, 0, H, f, { a: 0.3, foot: 102, is: (x, y) => wet(x, y) && x > 90 && x < 226, long: 0.7 }); p.put(A, 0, H); foam(p, A, f, (x, y) => wet(x, y) && x > 100);
    mirror(p, hull, 0, Y, f, { a: 0.42, foot: Y - 7, is: wet, long: 0.6 });
    p.put(hull, 0, Y); foam(p, hull, f, wet);
    const G = new Mesh(); flag(G, [X + F.top[0], F.top[1], F.top[2] + 2], f, 26, 13, 'flagBlue'); p.put(layer(G, mats, V, { ay: Y }), 0, Y);
    const T = new Mesh(); post(T, 95, 214, 34, 118, 1.1); flag(T, [95, 214, 117], f, 17, 10, 'flagRed', 1); p.put(layer(T, mats, V), 0, H);
    p.put(B, 0, H); for (const [x, y, k] of [[236, 28, 0], [250, 34, 2], [330, 30, 1]]) gull(p, x, y, f + k); out.push(p);
  }
  return out;
}
// a line of foam where a picture stands in the water: below its lowest pixels
function foam(p, img, f, is, c = '#f4feff', a = 0.8) { for (let x = 0; x < W; x++) { let y = H - 1; while (y > 0 && !img.col[y * W + x]) y--; if (!y) continue; for (const [d, k] of [[1, 0.35], [2, 0.75]]) if (is(x, y + d) && noise(x / 4 + d, f === 1 || f === 3 ? 5.5 : f / 2 * 3 + 0.5, 12) > k * 0.8) p.set(x, y + d, hex(c), a / d); } }

// ---------- light in the dark ----------
const GLOWS = { '#ffe9a0': 1, '#ffe58a': 1, '#ffd35a': 1, '#ff9a3a': 1, '#ffdf7e': 0.45, '#ffd76a': 0.45 };
function lamps(img) { // where a layer glows: the middle of every lit patch
  const seen = new Uint8Array(W * H), out = [], key = o => (img.col[o] ? GLOWS[code(img.col[o])] || 0 : 0); for (let o = 0; o < W * H; o++) { if (seen[o] || !key(o)) continue; const k = key(o), q = [o]; let n = 0, X = 0, Y = 0; seen[o] = 1; while (q.length) { const p = q.pop(), x = p % W; n++; X += x; Y += (p - x) / W; for (const d of [1, -1, W, -W, W + 1, W - 1, 2 * W, 2]) { const r = p + d; if (r >= 0 && r < W * H && !seen[r] && key(r)) { seen[r] = 1; q.push(r); } } } out.push({ x: X / n, y: Y / n, k, n }); } return out;
}
const reach = (L, i, f, r) => r * (0.55 + 0.6 * L.k) * (L.k === 1 ? 1 + 0.13 * sin(2 * PI * f / N + i * 2.1) : 1);
function warm(c, L, x, y, f, r, k = 1) { let s = 0; L.forEach((l, i) => { const R = reach(l, i, f, r), d = hypot(x - l.x, (y - l.y) * 1.15) / R; if (d < 1) s += (1 - d) * l.k; }); s = min(4, floor(s * 5 + 0.35)) / 4 * k; return s ? [c[0] * (1 + 0.95 * s) + 44 * s, c[1] * (1 + 0.95 * s) + 26 * s, c[2] * (1 - 0.22 * s)].map(v => min(255, v)) : c; }
const lightUp = (img, L, f, r, k) => ({ ...img, col: img.col.map((c, o) => (c && !GLOWS[code(c)] ? warm(c, L, o % W, floor(o / W), f, r, k) : c)) });

// ---------- B: dusk; we look across the water at a town of lamps ----------
function tall(M, w, floors, walls, roof, { h = 18, d = 20, lit = 1, k = 0 } = {}) { // a narrow town house, each floor leaning out a little over the last
  for (let i = 0; i < floors; i++) { const e = i * 0.9, z = i * h; M.group().box(-w / 2 - e, w / 2 + e, -e, d, z, z + h, i || k % 2 ? walls : 'block'); M.group().box(-w / 2 - e - 0.8, w / 2 + e + 0.8, -e - 1, d, z + h - 1.6, z + h, 'beam'); for (const s of [-1, 1]) M.group().box(s * (w / 2 + e) - 1, s * (w / 2 + e) + 1, -e - 0.7, 1, z, z + h, 'beam');
    const V = new Mesh(), n = floor(w / 12); for (let j = 0; j < n; j++) { const x = (j - (n - 1) / 2) * 12; if (!i && j === k % n) door(V, x, 7, 14); else { const m = V.t.length; win(V, x, h * 0.52); if (hash(i * 7 + j, k, 3) > lit) for (const t of V.t.slice(m)) if (t.m === 'glass') t.m = 'dark'; } } M.add(V, p => [p[0], p[1] - e, p[2] + z]); }
  const U = new Mesh(), e = floors * 0.9; house(U, { w: w + 2 * e, d: d + e, wall: 3, ridge: 3 + d * 0.72, roof, walls, base: 'beam' }); M.add(U, p => [p[0], p[1] - e, p[2] + floors * h - 0.6]); if (k % 3) { M.group().box(w * 0.2, w * 0.2 + 5, d * 0.3, d * 0.3 + 5, floors * h + 4, floors * h + 22, 'block'); }
}
const lampPost = (M, x, y, z, h = 40, way = 1) => { post(M, x, y, z, z + h, 1.3); M.group().tube([[x, y, z + h - 3], [x + way * 7, y, z + h - 1]], 0.8, 'beam', 5); M.group().tube([[x + way * 7, y, z + h - 1], [x + way * 7, y, z + h - 4]], 0.4, 'iron', 4); M.group().box(x + way * 7 - 2.4, x + way * 7 + 2.4, y - 2, y + 2, z + h - 5, z + h - 4, 'iron'); M.group().ball([x + way * 7, y, z + h - 7.6], [2, 2, 2.8], 'lamp', 0, 0, 7); M.group().box(x + way * 7 - 2, x + way * 7 + 2, y - 2, y + 2, z + h - 11.4, z + h - 10.4, 'iron'); };
const skiff = (M, x, y, z, l, { heading = 0, lamp = false, m = 'board' } = {}) => stand(M, made(B => { const w = t => 0.3 * l * Math.sqrt(max(0, 1 - abs(t) ** 2.4)); B.group().surf((u, v) => { const t = u * 2 - 1, a = v * PI; return [t * l * (1 + 0.06 * abs(cos(a))), -cos(a) * w(t), 0.36 * l - sin(a) * 0.36 * l + 2.4 * abs(t) ** 3]; }, 22, 10, m, (u, v) => [v * 22, u * l]);
  for (const s of [-1, 1]) B.group().tube(Array.from({ length: 21 }, (_, i) => { const t = i / 10 - 1; return [t * l * 1.06, s * w(t), 0.36 * l + 2.4 * abs(t) ** 3]; }), 0.8, 'trimBlue', 5); for (const t of [-0.45, 0.2]) B.group().box(t * l - 1.6, t * l + 1.6, -w(t), w(t), 0.27 * l, 0.32 * l, 'beam'); B.group().tube([[-l * 0.3, -w(0.3) - 3, 0.42 * l], [l * 0.7, 2, 0.42 * l]], 0.6, 'beam', 5); if (lamp) { post(B, l * 0.95, 0, 0.3 * l, 0.36 * l + 13, 0.7); B.group().ball([l * 0.95, 0, 0.36 * l + 14.6], [2, 2, 2.5], 'lamp', 0, 0, 7); } }), x, y, z, { heading });
function evening() {
  const V = 13, dusk = c => { const l = (c[0] + c[1] + c[2]) / 765; return mix([c[0] * 0.5 + 12, c[1] * 0.4 + 8, c[2] * 0.6 + 34], [236, 140, 128], max(0, l - 0.55) * 0.62); }, mats = allMats(dusk), bg = new Pic(W, H), O = { sun: [-1, -0.35, 0.75], amb: 0.24, dif: 0.6 }, shore = 112;
  sky(bg, ['#1b1746', '#251c55', '#352467', '#4d2d78', '#6f3a84', '#97498a', '#c05c80', '#e27a6c', '#f79e5e', '#ffc66c'], 104, 3);
  for (let i = 0; i < 60; i++) { const y = hash(i, 5) ** 1.6 * 42, b = hash(i, 6); bg.set(hash(i, 4) * W, y, [255, 240, 220], (b > 0.8 ? 0.95 : 0.5) * (1 - y / 52)); }
  for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) { const d = hypot(x, y); if (d < 12) bg.set(330 + x, 23 + y, hex(hypot(x + 4, y + 3) < 3.2 || hypot(x - 4, y - 1) < 2.3 || hypot(x + 1, y - 6) < 1.8 ? '#f0d8b0' : d > 10.4 && x + y > 5 ? '#e8c49c' : '#fff2cc')); else if (d < 13) bg.set(330 + x, 23 + y, [255, 220, 190], 0.25); }
  for (const [x, y, s, k] of [[258, 30, 9, 3], [372, 44, 11, 2], [170, 42, 11, 5], [224, 14, 7, 8], [346, 30, 6, 9]]) cloud(bg, x, y, s, k, ['#4a2c74', '#6a3880', '#954a86', '#c8647c', '#f09070'], [-0.7, 0.45]);
  const far = new Mesh(), left = new Mesh(), near = new Mesh();
  for (let x = 0; x < W; x++) for (let y = Math.round(84 - 20 * fbm(x / 40, 1, 4) - 10 * sin(x / W * PI)); y < shore; y++) bg.set(x, y, hex(y < 92 ? '#5a2f6c' : '#4a2a66')); // the dark hill behind
  // the row of houses across the bay, on a wharf of stone and posts
  const Y = 489; far.group().box(82, 398, Y - 4, Y + 60, -3, 7, 'block', 'pave'); for (let x = 90; x < 398; x += 11) post(far, x, Y - 6, -6, 9, 1.2);
  let x = 92; [[30, 2, 'plaster', 'tile'], [27, 3, 'ochre', 'blue'], [36, 1, 'wall', 'tile'], [27, 2, 'rose', 'blue'], [38, 2, 'plaster', 'tile'], [26, 3, 'ochre', 'tile'], [36, 1, 'plaster', 'blue'], [30, 2, 'rose', 'tile'], [26, 3, 'plaster', 'blue'], [34, 2, 'ochre', 'tile']].forEach(([w, n, a, b], k) => { w *= 0.92; stand(far, made(M => tall(M, w / 0.82, n, a, b, { k, lit: 0.8 })), x + w / 2, Y + 4 + (k % 3) * 3, 7, { scale: 0.82 }); x += w + 1.6; });
  stand(far, made(M => { M.group().box(-8, 8, 0, 16, 0, 62, 'block'); for (const z of [22, 40]) win(M, 0, z); M.group().box(-9.4, 9.4, -1.4, 17.4, 60, 63, 'beam'); for (const q of [-7, 7]) for (const y of [1, 15]) post(M, q, y, 62, 74, 1.1); M.group().ball([0, 6, 69], [3, 3, 3.4], 'gold', 0, 0, 8); M.group().tube([[0, 8, 74], [0, 8, 92]], t => 12 - 11.6 * t, 'blue', 4); }), 240, Y + 32, 7, { scale: 0.92 }); // the bell tower
  for (let i = 0; i < 6; i++) lampPost(far, 112 + i * 52, Y - 3, 7, 22, i % 2 ? 1 : -1);
  // on the left the tavern on its posts, with the old town piled up behind it
  const L = 216; left.group().box(-10, 92, L, L + 90, 11, 14, 'beam', 'deck'); for (const y of [L + 2, L + 40]) for (let x = 2; x < 96; x += 17.6) post(left, x, y, -8, 13, 1.9); for (const [a, b] of [[2, 37], [37, 55], [55, 90]]) left.group().tube([[a, L + 1, -2], [b, L + 1, 11]], 0.9, 'beam', 5);
  stand(left, made(M => tall(M, 38, 5, 'plaster', 'tile', { k: 1 })), 20, L + 56, 14, { scale: 1.05 }); stand(left, made(M => tall(M, 27, 4, 'ochre', 'blue', { k: 2 })), 66, L + 58, 14, { scale: 1.02 }); stand(left, made(M => tavern(M, { walls: 'rose', roof: 'blue' })), 44, L + 18, 14, { scale: 1.22 });
  lampPost(left, 88, L + 6, 14, 34, -1); lampPost(left, 6, L + 6, 14, 34, 1); stand(left, made(M => { barrel(M, 0, 0); barrel(M, 10, 2); }), 66, L + 8, 14); for (const [n, x, h] of [['gunner', 24, 0.3], ['jo', 52, -0.6]]) stand(left, person(LOOKS[n]), x, L + 7, 14, { heading: h });
  // our own pier along the lower edge
  near.group().box(-10, 232, 2, 62, -3, 3, 'beam', 'deck'); for (let x = 4; x < 236; x += 38) post(near, x, 60, -8, 11, 2.4); lampPost(near, 156, 56, 3, 50); lampPost(near, 14, 40, 3, 46);
  stand(near, made(M => { barrel(M, 0, 0); barrel(M, 11, 2); }), 40, 34, 3, { scale: 1.15 }); stand(near, made(M => { box(M, 0, 0, 0, 14); box(M, 16, 2, 0, 11); }), 66, 30, 3); basket(near, 108, 30, 3); stand(near, made(M => coil(M, 0, 0)), 212, 34, 3, { scale: 1.4 }); stand(near, person(LOOKS.pirate, { armR: 2 }), 180, 36, 3, { heading: 0.4 }); stand(near, PEOPLE.catSit.m(0), 198, 34, 3, { heading: 0.3 });
  const F = ship('galleon', 2.15, 4.3); for (const m of Object.values(F.mats)) if (!m.glow) m.ramp = m.ramp.map(c => code(mix(dusk(hex(c)), [26, 16, 52], 0.3))); const X = 424, SY = 182, sm = { ...mats, ...F.mats };
  const hull = layer(turned(F.M, { at: [X, 0, 0] }), sm, V, { ay: SY, ...O, lines: 3 }), A = layer(far, mats, V, O), B = layer(left, mats, V, O), C = layer(near, mats, V, O), [la, lh, lb, lc] = [A, hull, B, C].map(lamps), out = [];
  for (let f = 0; f < N; f++) {
    const p = new Pic(W, H), a = lightUp(A, la, f, 17), h = lightUp(hull, lh, f, 20), b = lightUp(B, lb, f, 27), c = lightUp(C, lc, f, 40), K = new Mesh(), wet = (x, y) => y >= shore && !C.col[y * W + x]; p.d.set(bg.d);
    skiff(K, 292, 0, 0, 24, { heading: 0.32, lamp: true }); const by = 206 + (f === 1 || f === 2 ? 1 : 0), k0 = layer(K, mats, V, { ay: by, ...O }), lk = lamps(k0), k = lightUp(k0, lk, f, 34);
    sea(p, f, { y0: shore, far: '#d87a78', ramp: ['#c0607c', '#8c4884', '#673a80', '#4c3078', '#3a2a6c', '#2c2460', '#221e54', '#1b1a48'], glint: '#f2a07c', is: wet, gleam: -0.3 });
    p.put(a, 0, H); mirror(p, a, 0, H, f, { a: 0.62, foot: shore, is: wet, long: 1.15, wob: 1.2 });
    mirror(p, h, 0, SY, f, { a: 0.7, foot: SY - 4, is: wet, long: 0.7, tint: [30, 20, 60] }); mirror(p, b, 0, H, f, { a: 0.66, foot: 175, is: wet, long: 0.8 });
    p.put(h, 0, SY); foam(p, hull, f, wet, '#c890b0', 0.6); p.put(b, 0, H); mirror(p, k, 0, by, f, { a: 0.7, foot: by - 1, is: wet, long: 0.8 }); p.put(k, 0, by);
    const G = new Mesh(); flag(G, [X + F.top[0], F.top[1], F.top[2] + 2], f, 26, 13, 'flagRed'); p.put(layer(G, mats, V, { ay: SY, ...O }), 0, SY);
    strings(p, f, [[47, 32, 133, 43, 9], [133, 43, 258, 44, 8], [258, 44, 347, 42, 8], [347, 42, 380, 52, 2]]);
    p.put(c, 0, H); for (const [L, r] of [[la, 9], [lh, 13], [lb, 14], [lc, 20], [lk, 16]]) halo(p, L, f, r); out.push(p);
  }
  return out;
}
// paper lanterns on a line, swaying
function strings(p, f, S) { S.forEach(([x0, y0, x1, y1, sag], q) => { const at = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)]; for (let i = 0; i <= 160; i++) p.set(...at(i / 160), hex('#1c1238')); const n = Math.round((x1 - x0) / 11); for (let i = 1; i < n; i++) { const [x, y] = at(i / n), s = Math.round(0.7 * sin(2 * PI * f / N + i)), [a, b] = [['#ff8a4a', '#ffd070'], ['#f0506a', '#ffa080'], ['#ffc04a', '#fff0a0']][(i + q) % 3].map(hex), X = Math.round(x) + s, Y = Math.round(y) + 1; [[0, 0], [-1, 1], [0, 1], [1, 1], [-1, 2], [0, 2], [1, 2], [0, 3]].forEach(([i, j]) => p.set(X + i, Y + j, j === 1 || (j === 2 && !i) ? b : a)); for (let j = -4; j <= 7; j++) for (let i = -5; i <= 5; i++) { const d = hypot(i, j - 1.5); if (d > 2 && d < 5) p.set(X + i, Y + j, a, 0.16); } } }); }
const halo = (p, L, f, r) => L.forEach((l, i) => { if (l.k < 1) return; const R = reach(l, i, f, r) * 0.8; for (let y = floor(-R); y <= R; y++) for (let x = floor(-R); x <= R; x++) { const d = hypot(x, y) / R; if (d < 1) p.set(l.x + x, l.y + y, [255, 170, 80], [0.24, 0.13, 0.06][floor(d * 3)]); } });

// ---------- C: a town of wrecks inside a sea cave ----------
const CAVE = ['#100d22', '#191733', '#252748', '#343c60', '#48577a', '#617897', '#84a1b5', '#b2ced2'];
function rockface(p, is, { ramp = CAVE, k = 0, cw = 17, ch = 13, base = 0.36, light = () => 0 } = {}) { // broken stone: tilted flats with cracks between them
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!is(x, y)) continue; const u = x / cw + (fbm(x / 13, y / 13, k) - 0.5) * 0.9, v = y / ch + (fbm(x / 13 + 40, y / 13, k) - 0.5) * 0.9, X = floor(u), Y = floor(v); let a = 9, b = 9, id = [0, 0];
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const d = hypot(X + i + hash(X + i, Y + j, k + 1) - u, Y + j + hash(X + i, Y + j, k + 2) - v); if (d < a) { b = a; a = d; id = [X + i, Y + j]; } else if (d < b) b = d; }
    const n = [hash(...id, k + 3) - 0.5, hash(...id, k + 4) - 0.5], t = base + n[0] * 0.16 + n[1] * 0.2 + ((u - id[0] - 0.5) * n[0] + (v - id[1] - 0.5) * n[1]) * 0.3 - (b - a < 0.07 ? 0.16 : b - a < 0.14 && n[1] > 0 ? -0.07 : 0) + (noise(x / 2.5, y / 2, k) - 0.5) * 0.07 + (is(x, y - 1) ? 0 : 0.2) - (is(x, y + 1) ? 0 : 0.12) + light(x, y);
    p.set(x, y, hex(step(ramp, max(0.01, min(0.99, t))))); }
}
const spikes = (x, k, n = 26, h = 30) => { let y = 0; for (let i = 0; i < n; i++) { const c = hash(i, k) * W, w = 5 + 9 * hash(i, k, 2), l = h * (0.35 + 0.65 * hash(i, k, 3)); y = max(y, l * (1 - (abs(x - c) / w) ** 0.8)); } return y; };
function shack(M, w, h, { roof = 'thatch', walls = 'board', k = 0 } = {}) { house(M, { w, d: 17, wall: h, ridge: h + 13, roof, walls, base: 'beam' }); door(M, (k % 2 ? 1 : -1) * w * 0.2, 7.4, 15); win(M, (k % 2 ? -1 : 1) * w * 0.22, 11.5); lantern(M, 0, -1.6, 16); }
const ladder = (M, x, y, z0, z1) => { for (const s of [-3, 3]) M.group().tube([[x + s, y, z0], [x + s, y, z1]], 0.8, 'beam', 5); for (let z = z0 + 2.5; z < z1; z += 4.2) M.group().tube([[x - 3, y - 0.4, z], [x + 3, y - 0.4, z]], 0.6, 'rope', 4); };
const crags = (M, list) => list.forEach(([x, y, z, a, b, c], i) => M.group().ball([x, y, z], [a, b, c], 'rock', 0.4, i + x, 16));
const planks = (M, x0, x1, y, d, z, legs) => { M.group().box(x0, x1, y, y + d, z - 2.4, z, 'beam', 'deck'); for (const [x, foot] of legs) { post(M, x, y + 1.6, foot, z - 1, 1.5); M.group().tube([[x, y + 1, z - 13], [x + (x > (x0 + x1) / 2 ? -9 : 9), y + 1, z - 2]], 0.8, 'beam', 5); } };
function cove() {
  const V = 18, grade = c => [c[0] * 0.62 + 6, c[1] * 0.66 + 8, c[2] * 0.76 + 24], mats = allMats(grade), O = { sun: [-0.8, -0.45, 1.3], amb: 0.25, dif: 0.62 }, shore = 116, hor = 96, bg = new Pic(W, H);
  mats.rock = { edge: '#120e22', ramp: ['#17162f', '#20213f', '#2c3252', '#3c4766', '#50607e', '#6a7f98', '#8fa9b8'], tex: (u, v, P) => { const x = P[0] / 11 + P[1] / 30, y = (P[2] + P[1] * 0.4) / 9, X = floor(x), Y = floor(y); let a = 9, b = 9, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const d = hypot(X + i + hash(X + i, Y + j, 1) - x, Y + j + hash(X + i, Y + j, 2) - y); if (d < a) { b = a; a = d; n = hash(X + i, Y + j, 3); } else if (d < b) b = d; } const g = fbm(P[0] / 9 + 40, P[2] / 7 + 40, 13); return g > 0.62 && P[2] > 6 ? { m: 'moss', d: (n - 0.8) * 0.3 } : (n - 0.5) * 0.3 - (b - a < 0.09 ? 0.2 : 0); } };
  // out there: the bay in the sun
  sky(bg, ['#2f86cc', '#4298d6', '#58aade', '#70bae4', '#8acaea', '#a4d8ee', '#c6e8f0'], hor, 2); cloud(bg, 292, 60, 15, 3, ['#a8cbe6', '#c6def0', '#e2f0f8', '#ffffff']); cloud(bg, 205, 44, 10, 5, ['#a8cbe6', '#c6def0', '#e2f0f8', '#ffffff']);
  for (let x = 236; x < 330; x++) { const y = hor - 9 * sin((x - 236) / 94 * PI) ** 0.6 * (0.6 + 0.7 * fbm(x / 14, 3, 1)); for (let j = Math.round(y); j < hor; j++) bg.set(x, j, hex(j - y < 1 ? '#9fd0c8' : '#7ab8c4')); }
  sea(bg, 0, { y0: hor, y1: shore + 4, far: '#dff4ee', ramp: ['#62c4dc', '#48b2d6', '#38a4d0', '#30a0cc'], glint: '#f4feff', gleam: 1.4 });
  const cx = 246, open = (x, y) => { const q = (x - cx - (y - 60) * 0.12) / (106 + 16 * (fbm(y / 17, 3, 9) - 0.5) * 2), w = (118 - y) / (106 - 16 * (fbm(x / 21, 7, 9) - 0.5) * 2); return Math.sqrt(q * q + max(0, w) ** 2.4) + (noise(x / 6, y / 6, 4) - 0.5) * 0.09; };
  const hole = (x, y) => hypot((x - 104 - y * 0.5) / 21, (y - 2) / 13) + (noise(x / 5, y / 4, 6) - 0.5) * 0.3;
  for (let y = 0; y < 16; y++) for (let x = 70; x < 145; x++) if (hole(x, y) < 1) bg.set(x, y, hex(step(['#8fd0f0', '#c0e6f4', '#f0f8e4'], 0.2 + y / 16)));
  const wall = (x, y) => y < shore + 2 && open(x, y) > 1 && hole(x, y) > 1, rim = (x, y) => 0.42 * Math.exp(-(open(x, y) - 1) * 5.5) + 0.3 * Math.exp(-(hole(x, y) - 1) * 2.4);
  rockface(bg, wall, { k: 3, base: 0.27, light: rim }); for (let i = 0; i < 26; i++) { const a = PI * (0.12 + 0.76 * i / 25), x0 = cx + cos(a) * 104 + 8; let y = 0; while (y < 100 && wall(x0 | 0, y)) y++; if (y > 3 && y < 90 && hash(i, 8) > 0.35) for (let j = -3; j < 5 + 12 * hash(i, 9); j++) { const x = x0 + sin(j / 3 + i); bg.set(x, y + j, hex(j % 3 ? '#2f7a4c' : '#5aa855')); if (j % 3 === 1) bg.set(x + (j % 2 ? 1 : -1), y + j, hex('#7cc45c')); } } // creepers round the mouth
  const seen = { w: W, h: H, ax: 0, ay: H, col: Array.from({ length: W * H }, (_, o) => (o < W * shore ? [...bg.d.subarray(o * 4, o * 4 + 3)] : null)) };

  // on the left: a galleon thrown up on the rocks long ago, now the tavern, with huts on her back
  const left = new Mesh(), right = new Mesh(), near = new Mesh(), wreck = ship('galleon', 2.55, 3.5, { bare: true }), cool = q => { for (const m of Object.values(q.mats)) if (!m.glow) { m.ramp = m.ramp.map(c => code(grade(hex(c)))); m.edge = '#120e22'; } return q; }; cool(wreck); const Y = 170, side = wreck.mats['ship hull'], planking = side.tex;
  side.tex = (u, v, P) => { const d = hypot((u - 0.5) / 0.17, (v - 0.52) / 0.3) + (noise(u * 34, floor(v * 9), 4) - 0.5) * 0.7; return d < 1 ? (at(u, 0.055, 0.24) ? -0.12 : { m: 'ship dark', d: -0.2 }) : planking(u, v, P); }; // stove in, her ribs showing
  crags(left, [[-4, Y + 40, 4, 40, 26, 46], [44, Y + 34, -4, 40, 24, 34], [84, Y + 20, -6, 22, 16, 22], [22, Y - 4, -8, 26, 14, 20], [62, Y - 12, -10, 18, 11, 17], [97, Y - 2, -8, 11, 9, 13]]);
  left.add(turned(wreck.M, { roll: 0.05, pitch: -0.05, at: [34, Y + 6, 26] })); planks(left, -10, 62, Y + 34, 26, 88, [[4, 50], [56, 40]]); stand(left, made(M => shack(M, 34, 21, { roof: 'thatch', k: 1 })), 24, Y + 42, 88); planks(left, 20, 100, Y + 40, 24, 116, [[92, 40]]);
  for (const x of [22, 58]) post(left, x, Y + 42, 88, 116, 1.5); stand(left, made(M => shack(M, 31, 18, { roof: 'cloth2', walls: 'wall' })), 46, Y + 48, 116, { scale: 0.94 }); ladder(left, 68, Y + 38, 78, 119); stand(left, made(M => { barrel(M, 0, 0); }), 72, Y + 46, 116, { scale: 0.8 });
  // on the right: a ledge with huts, one of them an upturned boat, and a crane
  crags(right, [[474, Y + 60, 20, 50, 30, 78], [432, Y + 64, 10, 38, 26, 66], [398, Y + 58, 0, 24, 20, 50], [480, Y + 26, -6, 34, 18, 38], [372, Y + 46, -8, 16, 12, 20]]); planks(right, 376, 500, Y + 32, 34, 86, [[384, 0], [414, 0], [446, 10]]);
  stand(right, made(M => shack(M, 34, 20, { roof: 'red', k: 1 })), 414, Y + 46, 86); { const B = new Mesh(); B.group().surf((u, v) => { const t = u * 2 - 1, a = v * PI, w = 13 * Math.sqrt(max(0, 1 - abs(t) ** 2.5)); return [t * 25, 9 - cos(a) * w, 15 + sin(a) * 14 * (1 - 0.25 * t * t)]; }, 24, 12, 'board', (u, v) => [v * 40, u * 40]); B.group().tube([[-26, 9, 25], [-15, 9, 28.6], [0, 9, 30], [15, 9, 28.6], [26, 9, 25]], 1.2, 'trimBlue', 6); B.group().box(-20, 20, 0, 18, 0, 17, 'board'); door(B, -8, 7.4, 14); win(B, 8, 9.6); lantern(B, 0, -1.4, 13); stand(right, B, 459, Y + 44, 86); }
  planks(right, 424, 500, Y + 50, 26, 118, [[430, 86], [470, 86]]); stand(right, made(M => shack(M, 32, 18, { roof: 'cloth', walls: 'wall' })), 452, Y + 58, 118, { scale: 0.94 }); ladder(right, 432, Y + 46, 86, 121);
  for (const [n, x, y, z, h] of [['jo', 392, Y + 36, 86, 0.4], ['gunner', 434, Y + 37, 86, -0.4]]) stand(right, person(LOOKS[n]), x, y, z, { heading: h });
  // the bridge from one to the other, under the arch
  const deck = t => [96 + 332 * t, Y + 50, 119.5 - 11 * 4 * t * (1 - t)], sway = f => 0.9 * sin(2 * PI * f / N), bridge = f => { const M = new Mesh(), P = (t, dy = 0, dz = 0) => { const p = deck(t); return [p[0], p[1] + dy, p[2] + dz + sway(f) * sin(PI * t * 2)]; }; for (let i = 0; i < 66; i++) { const [x, y, z] = P((i + 0.5) / 66); if (hash(i, 77) > 0.06) M.group().box(x - 1.9, x + 1.9, y - 6, y + 6, z - 1, z + 0.4, 'board'); }
    for (const s of [-6, 6]) { M.group().tube(Array.from({ length: 41 }, (_, i) => P(i / 40, s, 9 - 2.4 * sin(PI * (i / 40 * 5 % 1)))), 0.55, 'rope', 4); for (let i = 0; i <= 20; i++) M.ropes.push({ a: P(i / 20, s, 0), b: P(i / 20, s, 8), c: '#6e5a50' }); }
    for (const t of [0.16, 0.5, 0.84]) { const q = P(t, -6.4, -2); M.group().tube([q, [q[0], q[1], q[2] - 3]], 0.4, 'iron', 4); M.group().ball([q[0], q[1], q[2] - 5.4], [1.9, 1.9, 2.5], 'lamp', 0, 0, 7); } stand(M, person(LOOKS.nell, { step: f % 2 ? 1 : 0, armR: 2 }), ...P(0.3), { heading: 1.1, scale: 0.8 }); return M; };
  // our landing along the lower edge, and what the last raid brought in
  crags(near, [[-4, 34, -4, 40, 28, 26], [40, 14, -8, 30, 18, 20], [478, 30, -6, 40, 26, 30], [436, 10, -10, 30, 16, 20]]); near.group().box(52, 300, -14, 66, -3, 4, 'beam', 'deck'); for (let x = 60; x < 300; x += 40) post(near, x, 65, -10, 12, 2.3); lampPost(near, 112, 62, 4, 40); lampPost(near, 292, 62, 4, 38, 1);
  stand(near, made(M => { box(M, 0, 0, 0, 15); box(M, 17, 3, 0, 12); barrel(M, 38, 6, 0, 1.1); box(M, 3, 2, 13.6, 10); }), 66, 30, 4); stand(near, made(chest), 226, 36, 4, { scale: 1.15, heading: 0.15 }); stand(near, person(LOOKS.pirate), 196, 40, 4, { heading: 0.3 }); stand(near, PEOPLE.catSit.m(0), 252, 34, 4, { heading: -0.3 }); stand(near, person(LOOKS.boarder, { armR: 2 }), 150, 42, 4, { heading: 0.7 }); stand(near, made(M => coil(M, 0, 0)), 172, 32, 4, { scale: 1.4 });
  const F = cool(ship('sloop', -2.25, 4.5)), X = 414, SY = 178, hull = layer(turned(F.M, { at: [X, 0, 0] }), { ...mats, ...F.mats }, V, { ay: SY, ...O, lines: 3 }), lm = { ...mats, ...wreck.mats }, A = layer(left, lm, V, O), B = layer(right, mats, V, O), C = layer(near, mats, V, O);
  const front = (x, y) => y < 5 + spikes(x, 5) * (x > 130 && x < 415 ? 0.62 : 0) || x < 3 + 7 * noise(y / 13, 2, 3) - max(0, y - 90) * 0.4 || x > W - 3 - 7 * noise(y / 13, 5, 3) + max(0, y - 90) * 0.4, dark = new Pic(W, H); rockface(dark, front, { k: 8, base: 0.16, cw: 12, ch: 12 });
  const [la, lb, lc, lh] = [A, B, C, hull].map(lamps), out = [];
  for (let f = 0; f < N; f++) {
    const p = new Pic(W, H), a = lightUp(A, la, f, 24, 0.6), b = lightUp(B, lb, f, 24, 0.6), c = lightUp(C, lc, f, 34), h = lightUp(hull, lh, f, 18), wet = (x, y) => y >= shore && !C.col[y * W + x], K = layer(bridge(f), mats, V, O), lk = lamps(K), k = lightUp(K, lk, f, 16); p.d.set(bg.d);
    sea(p, f, { y0: shore, ramp: ['#50bcd6', '#3cb0c8', '#2a98b8', '#1f82a6', '#1a7296', '#186a8c', '#1a7090'], glint: '#c8f6f0', is: wet, gleam: 0.5, tone: (c, x, y) => mix(c, [16, 22, 58], min(0.8, max(0, abs(x - cx - (y - shore) * 0.25) - 74) / 150)) });
    mirror(p, seen, 0, H, f, { a: 0.4, foot: shore, is: wet, long: 1.2, wob: 1.3 }); mirror(p, a, 0, H, f, { a: 0.5, foot: 172, is: wet, long: 0.6 }); mirror(p, b, 0, H, f, { a: 0.4, foot: 146, is: (x, y) => wet(x, y) && x > 356, long: 0.6 });
    p.put(k, 0, H); p.put(a, 0, H); p.put(b, 0, H); foam(p, A, f, wet, '#a8e4e4', 0.6); mirror(p, h, 0, SY, f, { a: 0.5, foot: SY - 7, is: wet, long: 0.6 }); p.put(h, 0, SY); foam(p, hull, f, wet, '#a8e4e4', 0.7);
    const G = new Mesh(); flag(G, [X + F.top[0], F.top[1], F.top[2] + 2], f, 20, 11, 'flagBlue'); p.put(layer(G, mats, V, { ay: SY, ...O }), 0, SY);
    for (const [x0, w, sl, al] of [[92, 26, 0.95, 0.26], [128, 11, 0.95, 0.2]]) for (let y = 4; y < 176; y++) for (let x = floor(x0 + y * sl - y * 0.06); x < x0 + w + y * sl + y * 0.08; x++) if (!C.col[y * W + x]) p.set(x, y, [214, 244, 226], al * (1 - y / 215)); // the sun, through the roof
    for (let i = 0; i < 34; i++) { const y = (hash(i, 31) * 150 + 4 * f / N) % 160, x = 96 + y * 0.95 + hash(i, 32) * 34; if ((i + f) % 4) p.set(x, y, [244, 255, 226], 0.55); }
    p.put(c, 0, H); for (let o = 0; o < W * H; o++) if (dark.d[o * 4 + 3]) p.set(o % W, floor(o / W), dark.d.subarray(o * 4, o * 4 + 3)); for (const [L, r] of [[la, 12], [lb, 12], [lc, 18], [lk, 11], [lh, 12]]) halo(p, L, f, r); out.push(p);
  }
  return out;
}
function chest(M) { // open, and full
  M.group().box(-11, 11, -7, 7, 0, 9, 'door'); for (const x of [-11.4, -1, 9.4]) M.group().box(x, x + 2, -7.6, -6.6, 0, 9.4, 'gold'); M.group().box(-11.4, 11.4, -7.7, -6.7, 8, 9.6, 'gold'); M.group().surf((u, v) => { const a = v * PI * 0.55; return [-11 + 22 * u, 7 + 7 * sin(a), 9 + 9 * (1 - cos(a)) + 6 * v]; }, 6, 8, 'board', (u, v) => [u * 22, v * 14]);
  for (let i = 0; i < 26; i++) M.group().ball([(hash(i, 1) - 0.5) * 19, (hash(i, 2) - 0.5) * 11, 9 + 2.6 * hash(i, 3)], [1.7, 1.7, 1.2], 'gold', 0, 0, 6); for (let i = 0; i < 9; i++) M.group().ball([-15 + 34 * hash(i, 5), -9 - 5 * hash(i, 6), 0.6], [1.7, 1.7, 0.7], 'gold', 0, 0, 6); M.group().ball([3, -4, 13], [2, 2, 2.2], 'trimRed', 0, 0, 5); M.group().ball([-5, -3, 12.4], [1.9, 1.9, 2], 'trimBlue', 0, 0, 5);
}

export { mix, code, step, allMats, own, ship, flag, sky, cloud, sea, mirror, gull, layer, stand, made, post, bollard, box, stall, basket, tavern, ribs, foam, lamps, lightUp, halo, tall, lampPost, skiff, strings, rockface, spikes, shack, ladder, crags, planks, chest };

// ---------- out ----------
if (process.argv[1] === fileURLToPath(import.meta.url)) {
const SCENES = { a: harbor, b: evening, c: cove }, [dir, ...only] = process.argv.slice(2);
if (!dir) throw new Error('node art/review/sketches/port.js <folder> [a b c]');
fs.mkdirSync(dir, { recursive: true });
for (const k of only.length ? only : 'abc') { const strip = new Pic(W, H * N); SCENES[k]().forEach((p, f) => strip.d.set(p.d, f * W * H * 4)); strip.save(path.join(dir, `port-${k}.png`)); console.log(`port-${k}.png`); }
}
