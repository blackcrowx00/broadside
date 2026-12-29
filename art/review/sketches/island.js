// Three sketches of a better start island, on the real map (web/data/island.js) at the game's own pixel size.
// Buildings stand where they stand today; only the look changes.
import { Mesh, turned, render, noise, hash, fbm, Pic, hex } from './r3.js';
import { island as I } from '../../../web/data/island.js';
import { DATA } from '../../../web/data/index.js';
import { createIsland } from '../../../web/engine/island.js';
import { steps, tileAt } from '../../../web/engine/walk.js';
import * as FOOT from '../../../web/art/sprites/foot.js';
import { LEGEND, PALETTES } from '../../../web/art/palettes.js';

export const PX = 16, W = I.map[0].length * PX, H = I.map.length * PX, FRAMES = 8, SUN = [-1, -0.42, 1.3];
const VIEW = 37, SV = Math.sin(VIEW * Math.PI / 180);
const at = (tx, ty) => (I.map[ty] || '')[tx] || '.', land = (tx, ty) => { const c = at(tx, ty); return c === '=' ? ty <= 11 : c !== '.'; };
export const spritePic = (rows, flip) => { const col = [], C = PALETTES.sunny.colors; for (const r of rows) for (const c of (flip ? [...r].reverse() : r)) col.push(c === '.' || LEGEND[c] === undefined ? null : hex(C[LEGEND[c]])); return { w: rows[0].length, h: rows.length, col, shadow: new Uint8Array(col.length) }; };

// ---------- the shoreline: the map's blocky edge, rounded and roughened; sd > 0 is land, in pixels ----------
function shore(rough) {
  let a = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = land(x >> 4, y >> 4) ? 1 : 0;
  const R = 7; for (let k = 0; k < 2; k++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let q = -R; q <= R; q++) { const X = x + dx * q, Y = y + dy * q; if (X >= 0 && Y >= 0 && X < W && Y < H) s += a[Y * W + X]; } b[y * W + x] = s / (2 * R + 1); } a = b; }
  const inn = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) inn[y * W + x] = a[y * W + x] + (fbm(x / 17, y / 17, 5) - 0.5) * rough > 0.47 ? 1 : 0;
  const dist = v => { const d = new Float32Array(W * H).fill(999); for (let i = 0; i < W * H; i++) if (inn[i] === v) d[i] = 0; const go = (x, y, dx, dy, c) => { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) d[y * W + x] = Math.min(d[y * W + x], d[Y * W + X] + c); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { go(x, y, -1, 0, 1); go(x, y, 0, -1, 1); go(x, y, -1, -1, 1.41); go(x, y, 1, -1, 1.41); } for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { go(x, y, 1, 0, 1); go(x, y, 0, 1, 1); go(x, y, 1, 1, 1.41); go(x, y, -1, 1, 1.41); } return d; };
  const out = dist(0), into = dist(1); return Float32Array.from(out, (v, i) => inn[i] ? v : -into[i]);
}

// ---------- the ground ----------
export const SAND = { A: ['#a8713f', '#c08a50', '#d3a062', '#e2b375', '#edc48a', '#f6d6a0', '#fde8bd'], B: ['#a67545', '#bd8d57', '#d0a46b', '#dfb77f', '#ebc994', '#f4d9ab', '#fcebc9'], C: ['#8f7358', '#a68a6b', '#baa080', '#cbb394', '#d9c4a6', '#e6d5ba', '#f3e7d2'] };
export const WET = { A: ['#8a5c3c', '#9c6c46', '#b07e54'], B: ['#8a6040', '#9c704c', '#b08460'], C: ['#6f5c4e', '#80705e', '#948470'] };
export const GRASS = ['#2c5f35', '#3b7a3c', '#4f9343', '#69aa4c', '#8abf5a', '#b0d472'], DIRT = ['#9c7044', '#b08452', '#c49a64', '#d4ae78', '#e2c08c'];
const paths = [[[104, 118], [150, 124], [214, 126], [250, 122], [296, 118]], [[214, 126], [216, 160], [214, 196]], [[250, 124], [300, 140], [330, 164]], [[104, 118], [108, 106]], [[184, 122], [184, 106]], [[240, 124], [240, 108]], [[296, 118], [296, 106]]];
const toPath = (x, y) => { let d = 999; for (const p of paths) for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return d; };
export const pick = (r, v) => hex(r[Math.max(0, Math.min(r.length - 1, Math.floor(v * r.length)))]);

function ground(kind, sd) {
  const pic = new Pic(W, H), grass = new Float32Array(W * H), hgt = (x, y) => fbm(x / 34, y / 22, 11) * 9 + fbm(x / 9, y / 7, 21) * 1.5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, d = sd[o];
    if (d <= 0) { // the shallows: the sand shows through less and less
      const q = -d + (fbm(x / 11, y / 11, 31) - 0.5) * 9, reach = kind === 'C' ? 20 : 30; if (q > reach) continue;
      const s = Math.floor(Math.max(0, q) / reach * 6), C = [['#8fe3dc', 0.86], ['#66d3dc', 0.8], ['#48c0d8', 0.7], ['#36a9d0', 0.56], ['#2c98c6', 0.4], ['#2488b8', 0.24]][Math.min(5, s)]; pic.set(x, y, hex(C[0]), C[1]); continue;
    }
    const wob = (fbm(x / 13, y / 13, 41) - 0.5) * 5, dd = d + wob;
    if (dd < 5) { pic.set(x, y, pick(WET[kind], (dd + 1) / 6 + (noise(x / 5, y / 2, 3) - 0.5) * 0.3)); if (dd > 1 && dd < 3 && noise(x / 7, y / 3, 8) > 0.66) pic.set(x, y, hex('#d9c9b0'), 0.6); continue; }
    const slope = (hgt(x - 1.5, y) - hgt(x + 1.5, y)) * -0.32 + (hgt(x, y + 1.5) - hgt(x, y - 1.5)) * -0.14; // dunes, lit from the left
    let v = 0.56 + slope + (dd < 11 ? -0.13 : 0);
    const rip = noise(x / 40, y / 30, 51); if (rip > 0.48) { const r = Math.sin((y + 3.2 * Math.sin(x / 11 + noise(x / 20, y / 20, 5) * 6)) * 1.25); v += r > 0.6 ? 0.1 : r < -0.75 ? -0.1 : 0; } // the wind's ripples, in patches
    const g = hash(x, y, 7); v += g < 0.02 ? -0.16 : g > 0.985 ? 0.14 : 0;
    let c = pick(SAND[kind], v);
    if (kind !== 'A') { // turf inland, worn through where people walk
      const p = toPath(x, y), n = (fbm(x / 15, y / 12, 61) - 0.5) * 30, edge = kind === 'B' ? d - 25 + n : d - 40 + n * 1.5, G = Math.min(edge, p - 9 + n * 0.3 + (noise(x / 3, y / 3, 66) - 0.5) * 3.5);
      grass[o] = G;
      if (G > 0) { const blade = hash(x, y >> 1, 9), t = 0.42 + slope * 0.8 + (fbm(x / 7, y / 6, 71) - 0.5) * 0.9 + (blade > 0.86 ? 0.17 : blade < 0.12 ? -0.17 : 0); c = pick(GRASS, G < 1.6 ? 0.12 : t); }
      else if (G > -2.2 && G < 0) c = pick(SAND[kind], v - 0.2);
      else if (p < 11 && edge > -4) c = pick(DIRT, 0.55 + slope + (noise(x / 4, y / 3, 81) - 0.5) * 0.5);
    }
    pic.set(x, y, c);
  }
  // what the tide left, pebbles, tracks and plants
  const put = (x, y, rows, map) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (map[c]) { const [q, al] = [map[c]].flat(); pic.set(x + i, y + j, hex(q), al ?? 1); } }));
  const free = (x, y) => Object.values(I.places).every(p => !p.solid || x < p.solid[0] * PX - 8 || x > (p.solid[0] + p.solid[2]) * PX + 8 || y < p.solid[1] * PX || y > p.base * PX + 5);
  const sh = ['#6b4a32', 0.45];
  for (let k = 0; k < 900; k++) {
    const x = Math.floor(hash(k, 1) * W), y = Math.floor(hash(k, 2) * H), d = sd[y * W + x], r = hash(k, 3), g = grass[y * W + x]; if (d < 4 || !free(x, y)) continue;
    if (d < 13 && d > 7) { if (r < 0.3) put(x, y, ['ab.', '.ba'], { a: '#5c6b34', b: '#7d8a44' }); else if (r < 0.36) put(x, y, ['.a.', 'aba', 'a.a'], { a: '#d8603c', b: '#f09058' }); else if (r < 0.5) put(x, y, ['ab', 'bc'], { a: '#fff6e6', b: '#f0cdb8', c: sh }); continue; }
    if (g > 2) { if (r < 0.34) put(x, y, ['a.b', 'aab', '.a.'], { a: '#2f6a36', b: '#9ccc62' }); else if (kind === 'B' && r < 0.42) put(x, y, ['.a.', 'aba', '.g.'], { a: ['#ffffff', '#ffd94f', '#f07ab0', '#f45a46'][k % 4], b: '#ffe58a', g: '#2f6a36' }); continue; }
    if (r < 0.09) put(x, y, ['.ab.', 'abbc', '.ccs'], { a: '#e0dcd6', b: '#a49c98', c: '#756c70', s: sh }); else if (r < 0.2) put(x, y, ['ab', '.s'], { a: '#c9beb0', b: '#8a7c74', s: sh }); else if (r < 0.24 && kind !== 'C') put(x, y, ['b.b.b', '.bab.', '..a.s'], { a: '#3b7a3c', b: '#7fb552', s: sh });
  }
  if (kind !== 'C') for (const p of paths) for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let k = 0; k < n; k++) { const t = k / n, s = k % 2 ? 2 : -2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), x = a[0] + dx * t - dy / l * s, y = a[1] + dy * t + dx / l * s; if (free(x, y) && hash(k, i, 5) > 0.25) { pic.set(x, y, hex('#8f6238'), 0.55); pic.set(x + 1, y, hex('#8f6238'), 0.55); pic.set(x, y + 1, hex('#fff0cc'), 0.5); } } } // footprints
  return pic;
}
// the wash: a line of foam that creeps up the sand and slides back, and a smaller wave coming in behind it
function wash(kind, sd) {
  const sheet = new Pic(W * 2, H * FRAMES / 2);
  for (let f = 0; f < FRAMES; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = sd[y * W + x], X = (f % 2) * W + x, Y = (f >> 1) * H + y; if (d > 7 || d < -20) continue;
    const ph = 2 * Math.PI * f / FRAMES, n = (fbm(x / 9, y / 9, 91) - 0.5) * 5, e = 0.6 + n + 1.7 * Math.sin(ph + noise(x / 50, y / 50, 4) * 5), q = d - e;
    if (q < 0 && d > 0) sheet.set(X, Y, hex('#9fe9ea'), 0.62);
    if (Math.abs(q) < 0.95) sheet.set(X, Y, hex('#ffffff'), 0.96); else if (q < 0 && q > -4 && noise(x / 3, y / 3 + f * 0.0, 17) > 0.6) sheet.set(X, Y, hex('#e6fbff'), 0.8);
    const u = ((f / FRAMES + noise(x / 60, y / 60, 6) * 2) % 1), r = -15 + 12 * u + n * 0.8; if (Math.abs(d - r) < 0.8 && noise(x / 8, y / 8, 23) > 0.36) sheet.set(X, Y, hex('#e6fbff'), 0.85 * Math.sin(Math.PI * u));
  }
  return sheet;
}

// ---------- materials for buildings ----------
const lines = (v, n, w) => { const f = v / n - Math.floor(v / n); return f < w ? 1 : 0; };
const boards = (across, soft = 1) => (u, v) => { const a = across ? v : u, b = across ? u : v, r = Math.floor(a / 3); return (lines(a, 3, 0.34) ? -0.17 : 0.03) * soft + (hash(r, 3) - 0.5) * 0.16 + (noise(b / 5, r * 3.1, 7) - 0.5) * 0.2; };
const shingles = (u, v) => { const r = Math.floor(v / 3.2), s = u + (r % 2) * 2.4 + hash(r, 8) * 1.2, k = Math.floor(s / 4.8); return (v / 3.2 - r < 0.3 ? -0.2 : 0.02) + (lines(s, 4.8, 0.2) ? -0.12 : 0) + (hash(k, r, 5) - 0.5) * 0.26; };
const stones = (u, v) => { const r = Math.floor(v / 3.4), s = u + (r % 2) * 3 + hash(r, 2) * 2, k = Math.floor(s / 6); return (v / 3.4 - r < 0.26 || lines(s, 6, 0.16) ? -0.2 : 0.02) + (hash(k, r, 9) - 0.5) * 0.24; };
const thatch = (u, v) => (noise(u * 1.1, v / 9, 5) - 0.5) * 0.5 + (lines(v + noise(u / 2, 0, 3) * 3, 6.5, 0.22) ? -0.13 : 0);
const ROOF = { blue: ['#16234f', '#213674', '#2f4e9c', '#4269bd', '#6189d6', '#8fb0ea'], red: ['#4c1524', '#74202c', '#9c3134', '#bd4a3e', '#d86c50', '#ee9a72'], slate: ['#20283c', '#303c54', '#44526c', '#5c6c86', '#7a8aa2', '#a2b0c2'], thatch: ['#5a4020', '#7c5a2a', '#a07a38', '#c09a4c', '#d9b866', '#efd68c'] };
const TIMBER = ['#3a2018', '#573020', '#77452a', '#965e38', '#b57b4a', '#d39c64', '#ecc08a'], PALE = ['#4a3a34', '#675248', '#856c5c', '#a28872', '#bca48a', '#d5c0a4', '#ebdcc2'], ROCK = ['#282c40', '#3b4258', '#535b72', '#6f778c', '#8e95a6', '#b0b5c0', '#d2d5d9'], MARBLE = ['#7a6f78', '#9c9090', '#bcb0a6', '#d6cbba', '#eae1cf', '#f8f2e4', '#ffffff'];
const LEAF = ['#12382f', '#1b5136', '#2a703c', '#439046', '#6cb04e', '#a4d064'];
export function materials(kind) {
  const wall = kind === 'A' ? TIMBER : PALE;
  return {
    wall: { ramp: wall, tex: boards(true) }, plank: { ramp: wall, tex: boards(false) }, beam: { ramp: kind === 'C' ? TIMBER.slice(0, 6) : wall }, pier: { ramp: kind === 'A' ? TIMBER : PALE, tex: (u, v) => { const r = Math.floor(v / 4); return (lines(v, 4, 0.36) ? -0.3 : 0.02) + (hash(r, 4) - 0.5) * 0.2 + (noise(u / 6, r * 2.3, 6) - 0.5) * 0.2 + (Math.abs(Math.abs(u) - 13) < 0.6 && lines(v + 2, 4, 0.26) ? -0.2 : 0); } },
    blue: { ramp: ROOF.blue, tex: shingles }, red: { ramp: ROOF.red, tex: shingles }, slate: { ramp: ROOF.slate, tex: (u, v) => { const n = noise(u / 7, v / 5, 14); return n > 0.68 ? { m: 'moss', d: shingles(u, v) } : shingles(u, v); } }, moss: { ramp: GRASS },
    thatch: { ramp: ROOF.thatch, tex: thatch, edge: '#4a2e1c' }, cloth: { ramp: ROOF.blue, tex: u => lines(u, 6, 0.5) ? { m: 'white' } : 0 }, cloth2: { ramp: ROOF.red, tex: u => lines(u, 6, 0.5) ? { m: 'white' } : 0 }, white: { ramp: MARBLE },
    trimBlue: { ramp: ROOF.blue }, trimRed: { ramp: ROOF.red }, stone: { ramp: ROCK, tex: stones },
    rock: { ramp: ROCK, tex: (u, v, P) => { const n = fbm(P[0] / 7 + 40, (P[1] + P[2] * 1.4) / 6 + 40, 13), c = Math.abs(noise(P[0] / 6 + 9, P[2] / 9 + P[1] / 11, 15) - 0.5); if (kind !== 'A' && n > 0.6 && P[2] > 9) return { m: 'moss', d: (n - 0.7) * 0.8 }; return (n - 0.5) * 0.45 + (c < 0.025 ? -0.2 : 0); } },
    marble: { ramp: MARBLE, tex: (u, v) => (noise(u / 5, v / 8, 25) - 0.5) * 0.1 }, step: { ramp: MARBLE, tex: () => -0.06 },
    door: { ramp: ['#2c1614', '#4a261c', '#6c3a26', '#8a5030', '#a8683e'], tex: boards(false) }, dark: { ramp: ['#120a18', '#1c1022', '#2a1828'] }, glass: { ramp: ['#ffdf7e', '#ffdf7e'], glow: true, pri: 1.2 }, lamp: { ramp: ['#ffe9a0'], glow: true, pri: 2.4, edge: '#8a4a1c' }, flame: { ramp: ['#ff9a3a', '#ffd35a'], glow: true, pri: 2 },
    gold: { ramp: ['#8a5210', '#c08420', '#ecb23c', '#ffe07a'], pri: 1.8 }, iron: { ramp: ['#1c2032', '#343b50', '#59627a', '#8d96aa', '#c4cad4'], pri: 1.3 }, barrel: { ramp: TIMBER, tex: (u, v) => Math.abs(v - 0.22) < 0.07 || Math.abs(v - 0.78) < 0.07 ? { m: 'iron' } : lines(u, 0.125, 0.2) ? -0.12 : 0 }, lid: { ramp: TIMBER, tex: u => lines(u, 0.25, 0.2) ? -0.14 : 0 },
    paper: { ramp: ['#b59a78', '#e2cfa8', '#fbf0d2'], pri: 1.2, tex: (u, v) => lines(v, 0.25, 0.4) && u > 0.15 && u < 0.85 ? -0.4 : 0.2 }, rope: { ramp: ['#7a5a38', '#b08a58', '#d8b67e'], pri: 1.3 }, hull: { ramp: ['#1e3350', '#2f5680', '#4c80b0', '#86b2d4'], tex: (u, v) => v > 0.8 ? { m: 'white' } : 0 },
    trunk: { ramp: ['#46301f', '#694a2e', '#8e683f', '#b38a58', '#d6b07c'], edge: '#3a2418', tex: (u, v) => lines(v, 0.09, 0.4) ? -0.2 : 0.05 }, nut: { ramp: ['#3a2016', '#6b4026', '#9a6238'], pri: 1.5 },
    leaf: { ramp: LEAF, edge: '#0e3028', thru: 0.75, tex: (u, v) => { const e = Math.abs(v - 0.5) * 2; if (e > 0.3 && lines(u + e * 0.12, 0.13, 0.36)) return { cut: true }; return (e < 0.2 ? 0.2 : v < 0.5 ? 0.04 : -0.12) - (u < 0.2 ? 0.14 : 0); } }, bush: { ramp: LEAF, edge: '#0e3028', tex: (u, v, P) => (noise(P[0] / 1.8 + 50, (P[2] + P[1]) / 1.6 + 50, 35) - 0.5) * 0.75 },
    red2: { ramp: ['#6c1c2c', '#a02c38', '#cc4a48', '#ec7a66'] }, wicker: { ramp: TIMBER, tex: (u, v) => (Math.floor(u * 26) + Math.floor(v * 7)) % 2 ? -0.1 : 0.08 },
  };
}

// ---------- the buildings: the middle of the front wall stands at the origin ----------
function house(M, { w, d, wall, ridge, roof, walls, eave = 2.6, base = 'stone', trim = 'beam' }) {
  const h = w / 2, E = h + eave, sag = roof === 'thatch' ? 1.6 : 0.7;
  M.group().box(-h - 0.8, h + 0.8, -0.8, d + 0.8, 0, 2.2, base); M.group().box(-h, h, 0, d, 2, wall, walls);
  for (const s of [1, -1]) { M.tri([[s * h, 0, wall], [s * h, d, wall], [s * h, d / 2, ridge]], walls, null, [[0, 0], [d, 0], [d / 2, ridge - wall]]); M.group().box(s * h - 1.1, s * h + 1.1, -0.9, 1, 1.5, wall, trim); }
  M.group().box(-h, h, -0.7, 0.2, wall - 2, wall, trim);
  ridge += 1.8; const low = wall + 1.8 - eave * (ridge - wall) / (d / 2) * 0.75, L = Math.hypot(d / 2 + eave, ridge - low);
  for (const s of [-1, 1]) M.group().surf((u, v) => [(-E + 2 * E * u) * (1 - 0.03 * v), d / 2 + s * (d / 2 + eave) * (1 - v), low + (ridge - low) * v - sag * Math.sin(Math.PI * u) - 0.9 * Math.sin(Math.PI * v) + (roof === 'thatch' ? 1.4 * Math.sin(Math.PI * Math.min(1, v * 1.5)) : 0)], 16, 10, roof, (u, v) => [u * 2 * E + 100, v * L]);
  M.group().surf((u, v) => [-E + 2 * E * u, -eave - 0.05, low - sag * Math.sin(Math.PI * u) - 1.6 * (1 - v)], 12, 1, roof === 'thatch' ? 'thatch' : trim, (u, v) => [u * 2 * E, v]);
  M.group().tube([[-E + 0.6, d / 2, ridge + 0.2], [0, d / 2, ridge + 0.2 - sag], [E - 0.6, d / 2, ridge + 0.2]], roof === 'thatch' ? 1.5 : 0.9, roof === 'thatch' ? 'thatch' : trim);
}
let OPEN = 0; // 0 to 1: how far the doors stand open (ISLE-6); each leaf folds back to its own side
const door = (M, x, w, h, m = 'door', trim = 'beam') => {
  M.group().box(x - w / 2 - 1.2, x + w / 2 + 1.2, -1, 0.2, 2, h + 1.4, trim); const k = 1 - 0.82 * OPEN, right = x > 0;
  if (OPEN) M.group().box(x - w / 2, x + w / 2, -1.1, 0, 2, h, 'dark');
  M.group().box(right ? x + w / 2 - w * k : x - w / 2, right ? x + w / 2 : x - w / 2 + w * k, -1.2 - 1.6 * OPEN, 0, 2, h, m);
};
const win = (M, x, z, trim = 'beam') => { M.group().box(x - 3.6, x + 3.6, -1, 0, z - 3.6, z + 3.6, trim); M.group().box(x - 2.6, x + 2.6, -1.15, 0, z - 2.6, z + 2.6, 'glass'); M.group().box(x - 0.45, x + 0.45, -1.4, 0, z - 2.6, z + 2.6, trim); M.box(x - 2.6, x + 2.6, -1.4, 0, z - 0.45, z + 0.45, trim); M.group().box(x - 4, x + 4, -2, 0, z - 4.6, z - 3.6, trim); };
export const barrel = (M, x, y, z = 0, k = 1) => { M.group().surf((u, v) => { const r = (4.4 + 1.1 * Math.sin(Math.PI * v)) * k, a = u * 2 * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z + v * 11 * k]; }, 16, 6, 'barrel'); M.surf((u, v) => [x + Math.cos(u * 2 * Math.PI) * 4.3 * k * v, y + Math.sin(u * 2 * Math.PI) * 4.3 * k * v, z + 10.6 * k], 12, 1, 'lid'); };
export const crate = (M, x, y, s, z = 0) => { M.group().box(x, x + s, y, y + s, z, z + s * 0.9, 'plank'); for (const q of [0, s - 1.2]) M.group().box(x + q, x + q + 1.2, y - 0.4, y + 0.2, z, z + s * 0.9, 'beam'); };
const lantern = (M, x, y, z) => { M.group().tube([[x, y + 2, z + 2], [x, y - 0.6, z + 2]], 0.35, 'iron'); M.group().ball([x, y - 0.8, z], 1.1, 'lamp', 0, 0, 5); };
const coil = (M, x, y) => M.group().tube(Array.from({ length: 40 }, (_, i) => [x + Math.cos(i / 2) * 3, y + Math.sin(i / 2) * 3, 0.6 + i * 0.05]), 0.6, 'rope', 5);
export const bush = (M, x, y, r, k = 0) => { M.group(); for (let i = 0; i < 4; i++) M.ball([x + (hash(i, k, 1) - 0.5) * r * 1.6, y + (hash(i, k, 2) - 0.5) * r, r * 0.55], [r * 0.8, r * 0.7, r * 0.75], 'bush', 0.25, k + i, 8); };
const awning = (M, x0, x1, z, m) => { M.group().surf((u, v) => [x0 + (x1 - x0) * u, -0.6 - 8 * v, z - 3.6 * v - 0.5 * Math.sin(Math.PI * v)], 8, 4, m, u => [u * (x1 - x0), 0]); for (const x of [x0 + 0.5, x1 - 0.5]) M.group().tube([[x, -8.2, 0], [x, -8.2, z - 3.8]], 0.5, 'beam'); };

const BUILD = {
  boatShed(M, k) {
    const o = { A: { roof: 'blue', walls: 'plank' }, B: { roof: 'thatch', walls: 'plank', trim: 'beam' }, C: { roof: 'slate', walls: 'stone' } }[k];
    house(M, { w: 47, d: 21, wall: 26, ridge: 43, ...o }); door(M, -9.5, 15, 20.5); door(M, 9.5, 15, 20.5);
    for (const x of [-16, -3, 3, 16]) M.group().box(x - 0.7, x + 0.7, -1.5, 0, 2, 19, 'iron'); M.group().ball([-3.6, -1.8, 10], 0.8, 'gold', 0, 0, 5); M.group().ball([3.6, -1.8, 10], 0.8, 'gold', 0, 0, 5); lantern(M, 0, -1.6, 17);
    if (k !== 'A') for (const x of [-9.5, 9.5]) M.group().box(x - 7.5, x + 7.5, -1.7, -1, 17.6, 20.4, 'trimBlue');
    // a skiff pulled up beside it, and its oars against the wall
    if (k !== 'A') { M.group().surf((u, v) => { const x = u * 2 - 1, a = v * Math.PI; return [-34 + Math.cos(a) * 4.6 * (1 - x * x * 0.75), 4 + x * 12, 5.4 - Math.sin(a) * 5 * (1 - x * x * 0.4)]; }, 10, 8, 'hull'); M.group().box(-38, -30, 0, 1.4, 4, 4.8, 'beam'); M.box(-38, -30, 7, 8.4, 4, 4.8, 'beam'); }
    M.group().tube([[21, -3.6, 0], [19.6, -0.8, 21]], 0.6, 'beam'); M.group().tube([[23.2, -3.4, 0], [22.4, -0.8, 20]], 0.6, 'beam'); coil(M, 27, -3);
  },
  yardHut(M, k) {
    const o = { A: { roof: 'red', walls: 'wall' }, B: { roof: 'thatch', walls: 'wall' }, C: { roof: 'slate', walls: 'wall', base: 'stone' } }[k];
    house(M, { w: 41, d: 21, wall: 26, ridge: 44, ...o }); door(M, 0, 9, 19); win(M, -12.8, 14); win(M, 12.8, 14); M.group().ball([3, -1.8, 9.5], 0.7, 'gold', 0, 0, 5); lantern(M, 7.4, -1.4, 17);
    M.group().box(10, 16, 11, 17, 30, 51, 'stone'); M.box(9.2, 16.8, 10.2, 17.8, 50, 52.4, 'stone'); M.box(11.2, 14.8, 12.2, 15.8, 52, 52.8, 'dark');
    if (k === 'B') awning(M, -8, 8, 22, 'cloth2'); if (k === 'C') for (const x of [-18, -7.6, 7.6, 18]) M.group().box(x - 1.3, x + 1.3, -1.5, 0, 10.4, 17.6, 'trimRed');
    M.group().tube([[-23, -3, 1.4], [-23, -3, 5], [-23, -3, 5.6]], t => t > 0.5 ? 3 : 2, 'iron'); M.group().tube([[-27, -3, 6.6], [-19, -3, 6.6]], t => 1 + 0.8 * t, 'iron'); // the anvil
    crate(M, 22, 3, 8); if (k !== 'A') crate(M, 23.4, 4, 5.6, 7.2);
  },
  noticeBoard(M, k) {
    for (const x of [-10.5, 10.5]) M.group().box(x - 1.2, x + 1.2, 1, 3.2, 0, 24, 'beam'); M.group().box(-12, 12, 0.4, 1.6, 8, 22.5, 'wall'); M.group().surf((u, v) => [-14 + 28 * u, -2.5 + 8 * v, 23 + 3.4 * Math.sin(Math.PI * v)], 6, 8, { A: 'beam', B: 'thatch', C: 'slate' }[k], (u, v) => [u * 28, v * 10]);
    for (const [x, z, a, b] of [[-8.6, 10.4, 6.4, 9], [0.8, 12.4, 7, 6.4]]) M.group().quad([x, 0.2, z], [x + a, 0.2, z], [x + a, 0.2, z + b], [x, 0.2, z + b], 'paper'); M.group().ball([-5.4, 0, 19], 0.7, 'red2', 0, 0, 4); M.group().ball([4.2, 0, 18.4], 0.7, 'red2', 0, 0, 4);
  },
  caveMouth(M, k) {
    const R = (x, y, z, r, q, b = 0.36) => M.ball([x, y, z], r, 'rock', b, q, 16); M.group(); R(0, 17, 9, [27, 17, 30], 1); R(-15, 14, 5, [15, 13, 22], 2); R(16, 14, 4, [14, 13, 20], 3); if (k !== 'A') { R(-24, 10, 1, [8, 8, 9], 4); R(25, 9, 1, [8, 7, 9], 5); } if (k === 'C') { R(8, 25, 20, [18, 14, 27], 6); R(-12, 28, 12, [20, 14, 26], 7); }
    // the way in: a dark arch, edged with set stones
    M.group().surf((u, v) => { const a = Math.PI * u; return [Math.cos(a) * 9.5 * v, -1.6, Math.max(0, Math.sin(a) * 19 * v)]; }, 12, 3, 'dark'); M.group().tube(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [Math.cos(a) * 10.6, -1.4, Math.sin(a) * 20.4]; }), 1.7, 'stone', 6);
    for (const x of [-13.6, 13.6]) { M.group().tube([[x, -3, 7], [x, -3.4, 13]], 0.8, 'beam'); M.group().ball([x, -3.6, 15], [1.5, 1.4, 2.3], 'flame', 0, 0, 5); }
    for (const [x, y, r, q] of [[-19, -2, 3, 8], [18, -3, 2.6, 9], [23, -1, 1.8, 10]]) { M.group(); R(x, y, 1, [r * 1.3, r, r], q, 0.3); } if (k !== 'A') { bush(M, -21, -2, 4, 3); bush(M, 26, -1, 3.4, 4); }
  },
  museum(M, k) {
    for (let i = 0; i < 3; i++) M.group().box(-21 + i * 1.3, 21 - i * 1.3, -5 + i * 1.6, 18, i * 1.3, i * 1.3 + 1.3, 'step'); M.group().box(-16, 16, 4.4, 17, 3.6, 24, 'marble'); const from = M.t.length; door(M, 0, 9, 18, 'door', 'marble'); for (const t of M.t.slice(from)) { t.p = t.p.map(p => [p[0], p[1] + 4.4, p[2] + 1.6]); }
    for (const x of [-15, -8, 8, 15]) { M.group().tube([[x, 0.6, 4], [x, 0.6, 14], [x, 0.6, 24]], t => 2.3 - 0.35 * t, 'marble', 10); M.group().box(x - 2.8, x + 2.8, -2.2, 3.4, 3.8, 5.2, 'marble'); M.group().box(x - 2.8, x + 2.8, -2.2, 3.4, 23, 24.6, 'marble'); }
    M.group().box(-19.4, 19.4, -3, 17, 24.4, 27.4, 'marble'); M.group().tri([[-19.6, -3, 27.4], [19.6, -3, 27.4], [0, -3, 37]], 'step'); for (const s of [-1, 1]) M.group().quad([0, -4, 38.2], [s * 21, -4, 27.6], [s * 21, 18, 27.6], [0, 18, 38.2], { A: 'marble', B: 'thatch', C: 'slate' }[k], [[0, 0], [22, 0], [22, 29], [0, 29]].map(([a, b]) => [b, a])); M.group().ball([0, -3.4, 30.6], [2.6, 0.8, 1.7], 'gold', 0, 0, 6); for (const s of [-1, 1]) M.group().ball([s * 3.6, -3.4, 32.4], [1, 0.7, 1.2], 'gold', 0, 0, 5);
    if (k === 'B') { bush(M, -22, -4, 3.6, 7); bush(M, 22, -4, 3.6, 8); }
  },
  catBasket(M) { M.group().surf((u, v) => { const a = u * 2 * Math.PI, r = 0.78 + 0.22 * v; return [Math.cos(a) * 11.6 * r, 7 + Math.sin(a) * 7.8 * r, 5.4 * v]; }, 20, 3, 'wicker'); M.group().tube(Array.from({ length: 25 }, (_, i) => [Math.cos(i / 12 * Math.PI) * 11.6, 7 + Math.sin(i / 12 * Math.PI) * 7.8, 5.4]), 1, 'wicker', 6); M.group().ball([0, 7, 2.6], [9.8, 6.4, 3], 'red2', 0.12, 3, 10); },
};
export function palm(k, tall = 1, flip = 1) {
  const M = new Mesh(), h = 27 * tall, bend = 7 * flip, P = t => [bend * t * t, -1 * t, h * t]; M.group().tube(Array.from({ length: 12 }, (_, i) => P(i / 11)), t => 1.9 - 0.8 * t, 'trunk', 7);
  const c = P(1), N = 8; for (let i = 0; i < N; i++) { const a = (i + 0.35 * (hash(i, k, 6) - 0.5)) / N * 2 * Math.PI + k * 0.7, l = 16 + 4 * hash(i, k, 2), up = 6 + 3 * hash(i, k, 3), dx = Math.cos(a), dy = Math.sin(a); M.group().surf((u, v) => { const q = (v - 0.5) * 5.6 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)) ** 0.8, r = l * Math.sin(u * 1.5); return [c[0] + dx * r - dy * q, c[1] + dy * r + dx * q, c[2] + up * Math.sin(Math.PI * u * 0.8) - 10 * u * u * u - Math.abs(v - 0.5) * 4.4]; }, 10, 4, 'leaf'); }
  for (const [x, y] of [[1.4, -1.2], [-1.2, -1.4], [0.2, -2]]) M.group().ball([c[0] + x, c[1] + y, c[2] - 1.6], 1.25, 'nut', 0, 0, 5); return M;
}
export function boulders(k, n, r) { const M = new Mesh(); for (let i = 0; i < n; i++) { M.group().ball([(hash(k, i, 1) - 0.5) * r * 2.6, (hash(k, i, 2) - 0.5) * r * 1.3, r * 0.2], [r * (0.55 + 0.5 * hash(k, i, 3)), r * (0.5 + 0.3 * hash(k, i, 4)), r * (0.5 + 0.6 * hash(k, i, 5))], 'rock', 0.4, k * 7 + i, 12); } return M; }

// `parts`: for the game, everything that stands on the island by itself (art/tools/islands.js)
// Extra scenery stands only where nobody can walk (ISLE-2): a spot the pirate can reach moves outward, off the edge of his ground.
const WALK = createIsland(DATA).map, canWalk = steps(WALK, tileAt(WALK, I.start[0] * PX, I.start[1] * PX));
export const offPath = (x, y) => { while ((canWalk[tileAt(WALK, x, y)] ?? -1) >= 0) { if (y < 60) y--; else x += x < W / 2 ? -1 : 1; } return [x, y]; };
export function islandLayers(kind, parts = false) {
  const top = new Pic(W, H), sd = shore(kind === 'C' ? 0.42 : 0.3), pic = ground(kind, sd), mats = materials(kind), items = [], O = { mats, view: VIEW, sun: SUN, lines: 2, amb: 0.27, dif: 0.6 };
  const add = (mesh, x, y, w = 100, h = 96, heading = 0) => items.push({ x, y, img: render(heading ? turned(mesh, { heading }) : mesh, { w, h, ax: w / 2, ay: h - 16, ...O }) });
  for (const [id, p] of Object.entries(I.places)) if (BUILD[p.sprite]) { const M = new Mesh(); BUILD[p.sprite](M, kind); add(M, (p.solid[0] + p.solid[2] / 2) * PX, p.base * PX - (id === 'cat' ? 2 : 1), 116, 112);
    if (parts && p.door && id !== 'cave') { const it = items.at(-1); it.id = id; it.imgs = [it.img, ...[0.35, 0.7, 1].map(o => { OPEN = o; const N = new Mesh(); BUILD[p.sprite](N, kind); OPEN = 0; return render(N, { w: 116, h: 112, ax: 58, ay: 96, ...O }); })]; } }
  I.map.forEach((row, ty) => [...row].forEach((c, tx) => { const x = (tx + 0.5) * PX, y = (ty + 0.5) * PX; if (c === 'T') add(palm(tx, 1 + 0.1 * (tx % 3), tx < 12 ? 1 : -1), x, y + 6); else if (c === 'o') add(boulders(3, kind === 'A' ? 1 : 3, 8), x, y + 4); else if (c === 'b') { const M = new Mesh(); barrel(M, 0, 4); if (kind !== 'A' && tx > 12) { barrel(M, 9, 7, 0, 0.86); } add(M, x, y + 7); } }));
  const scene = (mesh, x, y) => add(mesh, ...offPath(x, y));
  if (kind === 'B') { for (const [x, y, t] of [[74, 62, 1.25], [366, 62, 1.2], [214, 52, 1.1], [396, 96, 1]]) scene(palm(x, t, x < 200 ? 1 : -1), x, y); for (const [x, y, r] of [[92, 58, 5], [150, 54, 6], [212, 58, 5], [262, 56, 6], [344, 66, 6], [386, 104, 5], [58, 100, 5], [330, 60, 4]]) { const M = new Mesh(); bush(M, 0, 0, r, x); scene(M, x, y); } }
  if (kind === 'C') { // cliffs along the north shore, and rocks in the shallows
    for (let i = 0; i < 17; i++) { const x = 84 + i * 17 + (hash(i, 3) - 0.5) * 8, y = 47 + (i < 2 || i > 14 ? 12 : 0) + hash(i, 4) * 7; scene(boulders(20 + i, 3, 11 + 5 * hash(i, 5)), x, y); }
    for (const [x, y, r] of [[62, 178, 8], [84, 198, 6], [392, 180, 8], [366, 202, 6], [30, 104, 8], [420, 130, 7], [40, 124, 5], [138, 220, 5], [330, 222, 5]]) add(boulders(x, 3, r), x, y);
    for (const [x, y] of [[62, 86], [380, 86]]) scene(palm(x, 1.15, x < 200 ? 1 : -1), x, y);
  }
  // the pier, with posts down into the water
  { const M = new Mesh(), S = Math.sin(VIEW * Math.PI / 180), y0 = 0, L = (15 - 10) * PX / S; M.group().box(-16, 16, y0, L, 1.6, 3.4, 'plank', 'pier'); for (const x of [-16, 16]) for (let q = 0; q < 4; q++) M.group().tube([[x, y0 + 1 + q * 17, -4], [x, y0 + 1 + q * 17, 8]], 1.8, 'beam', 8); M.group().tube([[-13, 6, 3.4], [-13, 6, 9]], 1.1, 'iron'); const img = render(M, { w: 90, h: 130, ax: 40, ay: 110, ...O }); items.push({ x: 13 * PX, y: 15 * PX - 1, z: -99, img, sea: true }); }
  const shade = new Uint8Array(W * H); // every shadow once, so they don't pile up where they cross
  for (const { x, y, img } of items) for (let j = 0; j < img.h; j++) for (let i = 0; i < img.w; i++) if (img.shadow[j * img.w + i]) { const X = Math.round(x) - img.ax + i, Y = Math.round(y) - img.ay + j; if (X >= 0 && Y >= 0 && X < W && Y < H) shade[Y * W + X] = 1; }
  for (let i = 0; i < W * H; i++) if (shade[i]) pic.set(i % W, i / W | 0, [46, 22, 66], sd[i] > 0 ? 0.36 : 0.26);
  if (parts) return { pic, items, wash: wash(kind, sd) };
  for (const { x, y, img } of items.filter(q => q.z)) top.put(img, x, y);
  const stand = (spr, k, x, y, flip) => { const img = { ...spritePic(spr.frames[k], flip), ax: spr.anchor[0], ay: spr.anchor[1] }; items.push({ x, y, img, soft: true }); };
  stand(FOOT.pirateSouth, 0, I.start[0] * PX, I.start[1] * PX + 8); stand(FOOT.catSit, 0, I.start[0] * PX - 15, I.start[1] * PX + 10);
  { const g = I.places.gunner; if (g) stand(FOOT.oldGunner, 0, (g.solid[0] + g.solid[2] / 2) * PX, g.base * PX - 4); } // people keep today's drawings
  for (const q of items.filter(v => !v.z).sort((p, r) => p.y - r.y)) { if (q.soft) for (let j = 0; j < 5; j++) for (let i = 0; i < 15 - j * 2; i++) top.set(q.x - 3 + i + j, q.y + 1 - j, [46, 22, 66], 0.34); top.put(q.img, q.x, q.y); }
  return { pic, top, wash: wash(kind, sd) };
}
export const openDoors = v => { OPEN = v; };
export { house, door, win, lantern, coil }; // for port.js and art/tools/ports.js
