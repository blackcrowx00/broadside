// The player's nine ships in look B, "working ship" (LOOK-7), grown from the Sloop sketch the owner picked
// (art/review/sketches/sloop.js). Sizes and rig come from fleet.js's CLASSES, so each ship keeps its shape.
// Every colour is drawn as its number in PALETTE, so the game can dye the sails, the trim and the flag.
import { Mesh, turned, render, noise, hash } from '../review/sketches/r3.js';
import { hullShape } from './ships.js';
import { CLASSES, hullW } from './fleet.js';

export const SCALE = 1.25, FRAMES = 4, BOB = [0, -1, -1, 0], DIRS = 16; // a quarter larger than the letter-grid ships
export const headingOf = d => -d * 2 * Math.PI / DIRS;

// ---------- colours ----------
// [colour, alpha]. 0 is clear, 1 the shadow, up to WET the water; then the dyed ramps, then everything else.
export const PALETTE = [['#000000', 0], ['#061a42', 0.34], ['#effcff', 0.95], ['#effcff', 0.7], ['#a9e8f6', 0.6], ['#a9e8f6', 0.4], ['#4fbfd8', 0.5], ['#4fbfd8', 0.28]];
export const WET = PALETTE.length - 1;
const coded = n => '#0000' + n.toString(16).padStart(2, '0'), seen = new Map();
const own = ramp => { const at = PALETTE.length; for (const c of ramp) PALETTE.push([c, 1]); return { at, n: ramp.length, ramp: ramp.map((_, i) => coded(at + i)) }; };
const c = h => { if (!seen.has(h)) { seen.set(h, PALETTE.length); PALETTE.push([h, 1]); } return coded(seen.get(h)); };
const mat = (ramp, edge, o = {}) => ({ ramp: ramp.map(c), ...(edge ? { edge: c(edge) } : {}), ...o });
const BLUE = ['#141c50', '#1e2f86', '#2a49b8', '#3a66dc', '#5a88f4', '#8fb4ff'];
const SAIL = own(['#7c6a72', '#a08c86', '#c3ae98', '#dfcdac', '#f2e5c6', '#fdf6e0', '#ffffff']), TRIM = own(BLUE), FLAG = own(BLUE);
export const DYED = { sail: [SAIL.at, SAIL.n], trim: [TRIM.at, TRIM.n], flag: [FLAG.at, FLAG.n] };
const WOOD = ['#2b1520', '#46231f', '#6b3522', '#8f4c28', '#b56a34', '#d38d4a', '#ecb46c'], TAR = ['#150d18', '#241620', '#38222a', '#4c3032'], DECK = ['#3c221e', '#583426', '#754a2f', '#93623c', '#b07c4c', '#cc9a62'];
const SUNK = ['#10222e', '#183642', '#235056', '#336f6c', '#4f9384', '#7ab8a0', '#aadcc0'], WEED = ['#0b1820', '#12303a', '#1c4a48', '#2f6c58'], ROT = ['#122a32', '#1c4246', '#2c5e5c', '#438074', '#63a28e', '#8cc4a8'];
const GOLD = ['#6a3c12', '#a8691a', '#dca02c', '#f8cc4c', '#ffee9c'], PLATE = ['#262a3c', '#454d64', '#6c7890', '#98a5b8', '#c8d2dc'], IRON = ['#1a1c2a', '#2c3144', '#4a5268', '#79839a'];

const seams = (u, v, d = 0.12) => d - (u * 6 % 1 < 0.16 ? 0.09 : 0) + (noise(u * 5, v * 6, 3) - 0.5) * 0.08; // the cloth is sewn from strips
const HOLES = [[0.84, 0.3, 0.1], [0.2, 0.86, 0.12], [0.62, 0.95, 0.12], [0.12, 0.42, 0.07], [0.9, 0.9, 0.12], [0.42, 0.6, 0.06]];
function materials(K, o) {
  const sunk = !!K.torn, wood = sunk ? SUNK : WOOD, edge = sunk ? '#0c1822' : '#2a1620', lamp = sunk ? '#9dffd2' : '#ffe58a';
  const rag = (u, v, k) => sunk && HOLES.some(([a, b, r], i) => (i + k) % 3 && Math.hypot(u - a, (v - b) * 1.1) < r + 0.05 * noise(u * 20, v * 20, k)) || (sunk && v > 0.93 && hash(u * 9, k) < 0.5);
  const cloth = (kind, low, k) => (u, v) => {
    if (rag(u, v, k)) return { cut: true };
    const d = seams(u, v);
    if (o.emblem && low) { const q = Math.hypot((u - 0.5) * (kind === 'gaff' ? 0.95 : 1.05), (v - (kind === 'gaff' ? 0.5 : 0.29)) * 1.12); if (q < 0.17) return { m: 'gold', d: 0.12 }; if (q < 0.235) return { m: 'mark' }; }
    if (o.stripes ? (kind === 'gaff' ? v > 0.36 && v < 0.62 : v % 0.36 > 0.16 && v % 0.36 < 0.31) : low && kind === 'square' && v > 0.54 && v < 0.7) return { m: 'band', d };
    if (K.raft && ((u > 0.66 && u < 0.88 && v > 0.16 && v < 0.36) || (u > 0.14 && u < 0.32 && v > 0.74 && v < 0.92))) return { m: 'patch' };
    return d + (v > 0.94 ? -0.12 : 0);
  };
  const sail = (kind, low, k) => ({ ramp: SAIL.ramp, edge: SAIL.ramp[0], thru: 0.8, tex: cloth(kind, low, k) }), plank = (u, v) => (Math.floor(v * 4.5) % 2 ? -0.06 : 0.05) + (hash(u * 7 + Math.floor(v * 4.5) * 3, v * 4.5) - 0.5) * 0.12 - (sunk ? 0.05 + 0.2 * noise(u * 9, v * 5) : 0);
  return {
    hull: mat(wood, edge, { tex: plank }), tar: mat(sunk ? WEED : TAR, sunk ? '#0c1822' : '#1a0f1c', { tex: (u, v) => (sunk ? (noise(u * 14, v * 9) - 0.5) * 0.4 : 0) }), wood: mat(wood, edge), old: mat(['#241620', '#3f2422', '#5e3526', '#7e4a2c', '#9c623a'], edge), spar: mat(wood, sunk ? '#0c1822' : '#3a2024', { pri: 1.7 }),
    deck: mat(sunk ? ROT : DECK, null, { tex: (u, v) => (Math.floor(v * 7) % 2 ? -0.05 : 0.05) + (hash(u * 5, v * 7) - 0.5) * 0.08 }), dark: mat(['#1a0f1c', '#2c1a22']),
    trim: { ramp: TRIM.ramp, edge: TRIM.ramp[0], pri: 1.3 }, flag: { ramp: FLAG.ramp, edge: FLAG.ramp[0], thru: 0.9, pri: 1.5 }, band: { ramp: TRIM.ramp, edge: TRIM.ramp[0], thru: 0.8 },
    square0: sail('square', true, 0), square1: sail('square', false, 1), square2: sail('square', false, 2), square3: sail('square', false, 3), gaff0: sail('gaff', true, 1), gaff1: sail('gaff', false, 2),
    jib: { ramp: SAIL.ramp, edge: SAIL.ramp[0], thru: 0.8, tex: (u, v) => (rag(u, v, 2) && u > 0.3 ? { cut: true } : seams(u * 0.7, v)) }, patch: mat(['#6b3b34', '#8f5540', '#b0724e', '#c98e62'], '#5b4a55', { thru: 0.8 }),
    iron: mat(IRON, '#1a1c2a', { pri: 1.6 }), lamp: mat([lamp], sunk ? '#1c6a5c' : '#8a4a1c', { glow: true, pri: 2.4 }), window: mat([sunk ? '#7df5c4' : '#ffd76a'], null, { glow: true, pri: 2 }),
    shirt: mat(sunk ? ['#1c4a52', '#3c8a88', '#8fe0cc'] : ['#7a1f30', '#b8384a', '#ef6a5a'], null, { pri: 1.7 }), shirt2: mat(['#7c8a9c', '#b6c3d0', '#f2f6fa'], null, { pri: 1.7 }), skin: mat(sunk ? ['#5a8a88', '#8cc0b4', '#c8f4e0'] : ['#9c5a48', '#d08c6c', '#f6c49c'], null, { pri: 2 }),
    barrel: mat(['#4a2618', '#7c4424', '#b06c34', '#d8984c'], '#2a1620', { pri: 1.4 }), tube: mat(['#262a3c', '#3c4458', '#5c677e', '#8490a4', '#aeb8c6'], '#1a1c2a'), rope: mat(['#8a6a44', '#b9935c', '#dcb87c'], null, { pri: 1.4 }), tin: mat(IRON, '#1a1c2a'),
    shell: mat(['#0c2a24', '#12463a', '#1c6a4a', '#2f8f5a', '#58b872', '#98e094'], '#0a2420', { tex: (u, v) => { const a = u * 9 % 1, b = v * 5 % 1; return a < 0.1 || b < 0.12 ? -0.3 : (Math.floor(u * 9) + Math.floor(v * 5)) % 2 ? 0.06 : -0.02; } }), scale: mat(['#0c2a24', '#12463a', '#1c6a4a', '#2f8f5a', '#58b872', '#98e094'], '#0a2420', { pri: 1.4 }), spike: mat(PLATE.slice(2), '#262a3c', { pri: 2.6 }),
    gold: mat(GOLD, '#5a2c10', { pri: 1.3 }), mark: mat(['#5a2c10', '#7a4416']), plate: mat(PLATE, '#1a1c2a', { pri: 1.2, tex: (u, v) => { const a = u * 7 % 1; return a < 0.09 ? -0.34 : (a < 0.24 || a > 0.86) && (v < 0.3 || v > 0.72) ? 0.2 : Math.floor(u * 7) % 2 ? -0.05 : 0.05; } }),
    tail: mat(['#0c4a3c', '#16785a', '#34aa74', '#7ee0a0'], '#0a2a28', { pri: 2 }), hair: mat(['#7a1c1c', '#c03a28', '#f06a3c'], '#3a1018', { pri: 2 }), face: mat(['#b06a50', '#e0a07c', '#fbd4ac'], '#4a2024', { pri: 2.2 }), down: mat(['#8fa0b8', '#c4d2e0', '#eef4fa', '#ffffff'], '#3a4660', { pri: 2 }), beak: mat(['#d06a1c', '#ff9a34'], '#5a2c10', { pri: 2.4 }), red: mat(['#a02030', '#e84a48'], null, { pri: 2.4 }),
  };
}
const LINE = { sheet: c('#5a3a34'), shroud: c('#4a2e2c'), stay: c('#6b4a40'), wet: c('#2f5c5c') };

for (const K of Object.values(CLASSES)) materials(K, {}); // every colour gets its number now, whichever ship is drawn first

// ---------- the ship ----------
// o: { stripes, emblem, full, figurehead, armour, cannons, bow: 'mermaid' | 'serpent' | 'swan', flagOnly }
const bigger = K => ({ ...K, sailWide: 1.24, masts: K.masts && K.masts.map(M => ({ ...M, sails: M.sails.map(s => (s.type === 'square' ? { ...s, hw: s.hw * 1.24, foot: s.foot * 1.24, bulge: s.bulge * 1.4 } : { ...s, len: s.len * 1.22, peak: s.peak + 0.8 })) })), jibs: K.jibs && K.jibs.map(j => ({ ...j, belly: 1.6 })) });
const man = (M, x, y, z, shirt) => { M.group().ball([x, y, z + 1.3], [0.95, 0.95, 1.4], shirt, 0, 0, 5); M.group().ball([x, y, z + 3.2], 0.85, 'skin', 0, 0, 5); };
const cask = (M, x, y, z) => M.group().tube([[x, y, z], [x, y, z + 1.2], [x, y, z + 2.5]], t => 0.85 + 0.35 * Math.sin(Math.PI * t), 'barrel', 7);
const mixP = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function squareSail(M, m, turn, V, hw, top) { M.group().surf(V, 12, 12, m); M.group().tube([turn([0.5, -hw - 0.7, top + 0.3]), turn([0.5, hw + 0.7, top + 0.3])], 0.42, 'spar'); }
function figure(M, kind, [x, , z]) { // the figureheads a captain level opens (CPT-9), and the gilded one of LOOK-1
  const at = (a, b, y = 0) => [x + a, y, z + b], bar = (pts, r, m) => M.group().tube(pts.map(p => at(...p)), t => r[0] + (r[1] - r[0]) * t, m), ball = (a, b, r, m, y = 0) => M.group().ball(at(a, b, y), r, m, 0, 0, 6);
  if (kind === 'gilded') { bar([[-1.4, -1.6], [0.6, -0.2], [1.9, 1.4]], [0.5, 1], 'gold'); ball(2.3, 2.5, 0.95, 'gold'); bar([[1.4, 0.8], [3.2, 0.4]], [0.5, 0.3], 'gold'); }
  if (kind === 'mermaid') { bar([[-1.8, -2], [0.4, -1], [1.9, 0.8]], [0.6, 1.15], 'tail'); bar([[1.9, 0.8], [2.8, 2.5]], [0.95, 0.8], 'face'); ball(3.1, 3.7, 0.95, 'face'); bar([[2.7, 4.5], [1.8, 3.6], [1.0, 1.8]], [0.95, 0.6], 'hair'); }
  if (kind === 'serpent') { bar([[-1.8, -1.8], [1, -0.6], [2.4, 1.6], [1.8, 4.2]], [0.9, 1.1], 'tail'); M.group().ball(at(2.7, 5), [1.7, 1.05, 0.95], 'tail', 0, 0, 6); M.group().ball(at(3.7, 3.9), [0.9, 0.55, 0.4], 'red', 0, 0, 5); for (const s of [1, -1]) ball(2.9, 5.6, 0.45, 'gold', s * 0.8); bar([[0.7, 1.4], [0.3, 3.4]], [0.5, 0.3], 'gold'); }
  if (kind === 'swan') { bar([[-1.6, -1.6], [1.2, -0.2]], [1.2, 1.5], 'down'); for (const s of [1, -1]) M.group().tube([at(0.8, 0.4, s * 0.9), at(-1.2, 1.4, s * 1.7), at(-3, 2, s * 2.1)], t => 0.95 - 0.5 * t, 'down'); bar([[1.2, 0], [2.9, 1.4], [2.1, 3.3], [2.9, 4.8]], [0.95, 0.7], 'down'); ball(3.1, 5, 0.9, 'down'); bar([[3.8, 4.9], [5.2, 4.3]], [0.5, 0.25], 'beak'); }
}
const stemOf = K => (K.raft ? [K.xb + 0.6, 0, K.fb + 0.6] : K.shell ? [K.xb + 1.4, 0, K.fb * 0.2] : [K.xb + 1.4, 0, K.fb * 0.75]);
function pennant(M, [x, y, top], wind, len = 5.4) { M.group().surf((u, v) => [x - 0.4 - len * u, y + Math.sin(u * 5 - wind) * 0.9 * u, top - 0.2 - 2.6 * v - u * 0.5], 8, 2, 'flag'); }
const swivel = (M, x, s, y, z) => { const a = x > 0 ? 0.75 : 2.35, dx = Math.cos(a), dy = Math.sin(a) * s; M.group().tube([[x, y, z - 0.8], [x, y, z + 0.9]], 0.45, 'spar'); M.group().tube([[x - dx, y - dy, z + 1.1], [x + dx * 3.2, y + dy * 3.2, z + 1.5]], t => 0.85 - 0.2 * t, 'iron'); };

export const mastTop = K => (K.raft ? [1.6, 1.9, 24] : (m => [m.x, 0, m.top + 0.6])(K.masts.find(m => m.flag)));
function model(K, o, heading) {
  if (o.full) K = bigger(K);
  if (K.raft) return raft(K, o, heading);
  const M = new Mesh(), { xs: XS, xb: XB } = K, W = hullW(K), cosH = Math.cos(heading), brace = -(K.moored?.brace || 0.62) * cosH, sway = cosH > 0.01 ? -1 : 1, swing = sway * (1 + 0.9 * Math.abs(Math.sin(heading))), rope = K.torn ? { sheet: LINE.wet, shroud: LINE.wet, stay: LINE.wet } : LINE; // the crew trims the sails so they always show
  const rail = x => K.fb + K.sheer * 1.2 * (x / XB) ** 2 + (x < XS * 0.6 ? 0.8 : 0), len = XB - XS;
  // hull: it flares out from the water to the rail, and the stem leans forward
  const side = (s, off = 0) => (u, v) => { const x = XS + len * u; return [x + 1.5 * v * u ** 5 - 0.9 * v * (1 - u) ** 6, s * (Math.max(0.02, W(Math.min(x, XB - 0.02))) * (0.74 + 0.26 * v ** 0.6) + off), v * rail(x)]; };
  const strip = (a, b, m, u0 = 0, u1 = 1, off = 0) => { for (const s of [1, -1]) { const f = side(s, off); M.surf((u, v) => f(u0 + (u1 - u0) * u, a + (b - a) * v), 22, 3, m, off ? undefined : (u, v) => [u, a + (b - a) * v]); } };
  M.group(); strip(0, 0.24, 'tar'); strip(0.24, 0.8, 'hull'); strip(0.8, 1, 'trim');
  M.surf((u, v) => { const a = side(-1)(0, v), b = side(1)(0, v); return a.map((q, i) => q + (b[i] - q) * u); }, 4, 5, 'hull');
  const panes = K.beam > 7 ? [-4, 0, 4] : K.beam > 5.5 ? [-2.2, 2.2] : [-1.6, 1.6]; for (const y of panes) M.box(XS - 1.05, XS - 0.75, y - 0.7, y + 0.7, K.fb * 0.56, K.fb * 0.56 + 1.4, 'window');
  M.surf((u, v) => { const x = XS + 0.4 + (len - 1.4) * u; return [x, (v * 2 - 1) * W(x) * 0.94, rail(x) - 1.7]; }, 20, 4, 'deck');
  for (const s of [1, -1]) M.tube(Array.from({ length: 20 }, (_, i) => { const p = side(s)(i / 19, 1); return [p[0], p[1], p[2] + 0.15]; }), 0.32, 'trim');
  const C = K.cabin, cz = rail(C.x0) + C.h + 0.8; if (!K.shell) { M.group().box(C.x0 + 0.4, C.x1, -C.w, C.w, rail(C.x1) - 1.8, cz, 'wood', 'deck'); M.box(C.x1, C.x1 + 0.1, -0.7, 0.7, rail(C.x1) - 1.4, cz - 0.7, 'dark'); if (C.w > 3.5) for (const y of [-C.w * 0.62, C.w * 0.62]) M.box(C.x1, C.x1 + 0.1, y - 0.5, y + 0.5, cz - 1.9, cz - 0.8, 'window'); }
  let poop = cz; for (const [a, b, w, h] of K.castles || []) { // a galleon's castles, stacked on the stern and the bow, railed in the trim
    const z0 = a < 0 ? cz : rail(a) - 1.4, z1 = z0 + h + (a < 0 ? 0 : 1); if (a < 0) poop = z1; M.group().box(a, b, -w, w, z0, z1, 'hull', 'deck'); for (const s of [1, -1]) M.box(a, b, s * w - 0.25, s * w + 0.25, z1, z1 + 0.7, 'trim'); M.box(a < 0 ? a - 0.2 : b - 0.3, a < 0 ? a + 0.3 : b + 0.2, -w, w, z1, z1 + 0.7, 'trim'); }
  if (!K.shell) for (const [a, b] of K.hatches) { const w = Math.min(1.8, K.beam * 0.26); M.group().box(a, b, -w, w, rail(a) - 1.8, rail(a) - 0.9, 'wood', 'dark'); }
  for (const [row, z] of [[K.guns, K.gunZ + 0.3], [K.gunRow2 || [], K.gunZ2]]) for (const x of row) for (const s of [1, -1]) { const w = W(x); M.group().box(x - 0.8, x + 0.8, s * w * 0.95 - 0.25, s * w * 0.95 + 0.25, z - 0.8, z + 0.7, 'dark'); M.tube([[x, s * w * 0.8, z], [x, s * (w + 1.5), z + 0.1]], 0.5, 'iron'); }
  const [[bx, bz], [tx, tz]] = K.bowsprit, tip = [tx + 0.8, 0, tz + 0.7]; if (!K.shell) M.group().tube([[bx, 0, bz], tip], t => 0.5 - 0.2 * t, 'spar');
  M.group().tube([[XS - 0.6, 0, poop - 0.4], [XS - 0.9, 0, poop + 1.4]], 0.3, 'iron'); M.group().ball([XS - 0.9, 0, poop + 1.9], 0.85, 'lamp', 0, 0, 5);
  if (K.mortar) { const mx = K.mortar, z = rail(mx) - 1.4; M.group().box(mx - 2.8, mx + 2.4, -2.8, 2.8, z, z + 1.2, 'wood', 'dark'); M.group().tube([[mx - 1.4, 0, z + 1.6], [mx + 0.4, 0, z + 3.8], [mx + 1.9, 0, z + 5.6]], t => 2 + 0.3 * t, 'tube', 10); M.group().ball([mx + 2, 0, z + 5.7], [1.5, 1.5, 0.7], 'dark', 0, 0, 6); for (const [a, b] of [[-3.8, 1.8], [-3.8, 0], [-3.8, -1.8]]) M.group().ball([mx + a, b, z + 1.2], 0.85, 'iron', 0, 0, 5); }
  if (K.shell) { // rows of green iron plates curving over the deck, with spikes, and a dragon's head at the bow
    const x0 = XS + 1, x1 = XB - 1.6, S = (u, v) => { const x = x0 + (x1 - x0) * u, a = Math.PI * v, h = K.shell * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 4)); return [x, Math.cos(a) * Math.max(0.4, W(x) - 0.2), rail(x) - 0.4 + Math.sin(a) * h]; };
    M.group().surf(S, 24, 14, 'shell', (u, v) => [u, v]);
    for (let i = 1; i < 9; i += 2) for (let j = 0; j < 5; j++) { const u = (i + (j % 2)) / 9.6, v = (j + 0.5) / 5, p = S(u, v), n = [0, Math.cos(Math.PI * v), 0.35 + Math.sin(Math.PI * v)], l = Math.hypot(...n); M.group().tube([p, p.map((q, k) => q + n[k] / l * 3)], t => 1.05 - 0.6 * t, 'spike', 5); }
    const hx = XB - 0.6, hz = rail(XB); M.group().tube([[hx - 2, 0, hz - 2.4], [hx + 0.6, 0, hz + 0.6], [hx + 1.6, 0, hz + 3]], t => 1.7 - 0.5 * t, 'scale'); M.group().ball([hx + 2.9, 0, hz + 4], [2.2, 1.35, 1.15], 'scale', 0, 0, 8); M.group().ball([hx + 4, 0, hz + 3], [1.1, 0.9, 0.5], 'red', 0, 0, 5);
    for (const s of [1, -1]) { M.group().tube([[hx + 1.8, s * 0.8, hz + 4.8], [hx + 0.4, s * 1.4, hz + 6], [hx - 0.8, s * 1.6, hz + 7.2]], t => 0.55 - 0.35 * t, 'gold'); M.group().ball([hx + 3.3, s * 1.05, hz + 4.8], 0.5, 'lamp', 0, 0, 5); }
  }
  // rig
  let gaffs = 0; K.masts.forEach((m, i) => {
    const turn = ([x, y, z]) => [m.x + x * Math.cos(brace) - y * Math.sin(brace), x * Math.sin(brace) + y * Math.cos(brace), z], foot = m.sails[0], squares = m.sails.filter(s => s.type === 'square');
    M.group().tube([[m.x, 0, 3], [m.x, 0, m.top + 0.6]], t => 0.64 - 0.28 * t, 'spar'); if (squares.length > 1) M.group().tube([[m.x, 0, squares[0].zT + 0.5], [m.x, 0, squares[0].zT + 1.4]], t => 1.2 + 0.4 * t, 'wood', 8); // a fighting top
    squares.forEach((s, k) => {
      const V = (u, v) => { const q = u * 2 - 1, hw = s.hw + (s.foot - s.hw) * v; return turn([0.7 + s.bulge * 1.15 * (1 - q * q) * Math.sin(Math.PI * (0.12 + 0.74 * v)), q * hw, s.zT - v * (s.zT - s.zB) + 0.9 * (1 - q * q) * (v > 0.5 ? (v - 0.5) * 2 : 0) - (K.moored ? 0.9 * v * v * Math.abs(Math.sin(3 * Math.PI * u)) : 0)]); }; // at the quay her sails hang in swags, drawn up in their lines (portships.js)
      squareSail(M, `square${k ? i ? 2 : 1 : 0}`, turn, V, s.hw, s.zT);
      if (!k) for (const q of [0, 1]) M.ropes.push({ a: V(q, 1), b: [m.x - 7, (q * 2 - 1) * K.beam * 0.9, rail(m.x - 7)], c: rope.sheet });
    });
    for (const s of m.sails.filter(s => s.type === 'gaff')) { // fore and aft on a boom and a gaff, swung out to whichever side shows it
      const f = 0.72 + 0.28 * Math.abs(cosH), P = { t: [m.x - 0.7, 0, s.zT - 1.6], T: [m.x - s.len * 0.84 * f, s.len * 0.2 * swing, s.zT - 0.4 + s.peak], b: [m.x - 0.5, 0, s.zB], B: [m.x - s.len * f, s.len * 0.27 * swing, s.zB + 0.8] };
      M.group().surf((u, v) => { const p = mixP(mixP(P.t, P.T, u), mixP(P.b, P.B, u), v); p[1] += 0.16 * s.len * sway * (K.sailWide || 1) * Math.sin(Math.PI * u ** 0.8) * Math.sin(Math.PI * (0.1 + 0.8 * v)); return p; }, 12, 12, K.masts.some(q => q.sails[0].type === 'square') || !m.flag ? 'gaff1' : 'gaff0'); gaffs++;
      M.group().tube([P.t, [P.T[0] - 0.7, P.T[1] * 1.05, P.T[2] + 0.4]], 0.36, 'spar'); M.group().tube([P.b, [P.B[0] - 0.9, P.B[1] * 1.05, P.B[2]]], 0.4, 'spar'); M.ropes.push({ a: P.B, b: [Math.max(XS + 1, P.B[0] - 1), 0, rail(XS)], c: rope.sheet });
    }
    const z = foot.zT + (foot.type === 'square' ? 0 : -1); for (const s of [1, -1]) for (const dx of [-2.4, 0, 2.4]) M.ropes.push({ a: [m.x, 0, z], b: [m.x - 1 + dx, s * W(m.x - 1 + dx), rail(m.x)], c: rope.shroud });
    M.ropes.push({ a: [m.x, 0, m.top - 0.4], b: i ? [K.masts[i - 1].x, 0, K.masts[i - 1].sails[0].zT + 1] : tip, c: rope.stay }); if (i === K.masts.length - 1) M.ropes.push({ a: [m.x, 0, m.top - 0.6], b: [XS, 0, cz], c: rope.stay });
  });
  const fore = K.masts[0]; for (const [n, J] of K.jibs.entries()) for (const inner of len > 27 ? [0, 1] : [0]) { // the long ships carry a second, smaller one
    const a = inner ? [tip[0] - 0.42 * (tip[0] - fore.x), 0, bz + 1] : [tip[0] - 0.6, 0, tip[2] + 0.2], b = [fore.x + 0.6, 0, J.zTop - inner * 6], e = [fore.x + 3.2, 1.1 * swing, J.foot + 0.8];
    M.group().surf((u, v) => { const z = mixP(mixP(a, b, u), mixP(a, e, u), v); z[1] += (inner ? 1.8 : 2.6) * (J.belly || 1) * sway * Math.sin(Math.PI * u) * Math.sin(Math.PI * v * 0.9); return z; }, 10, 6, 'jib'); }
  // the crew and what they carry
  if (!K.shell) {
    const fz = rail(XB * 0.6) - 1.7; man(M, C.x0 + 2, 0.3, K.castles ? cz : poop, 'shirt'); man(M, XB * 0.62, K.mortar ? -4 : -1.1, fz, 'shirt2'); if (len > 28) man(M, K.masts[0].x - 4.5, K.beam * 0.45, rail(0) - 1.7, 'shirt'); if (len > 32) { man(M, -5, -K.beam * 0.5, rail(0) - 1.7, 'shirt2'); man(M, 2, -K.beam * 0.55, rail(0) - 1.7, 'shirt'); }
    for (const s of len > 28 ? [1, -1, 0.55] : [1, -1]) cask(M, C.x1 + 1.8 + (Math.abs(s) < 1 ? 1.6 : 0), s * K.beam * 0.52, rail(C.x1) - 1.7);
    M.group().tube(Array.from({ length: 13 }, (_, i) => [XB * 0.74 + Math.cos(i / 2) * 0.8, 1.2 + Math.sin(i / 2) * 0.8, fz + 0.5]), 0.3, 'rope');
  }
  // the upgrade parts (LOOK-1) and figureheads
  const stem = stemOf(K); if (o.bow) figure(M, o.bow, stem);
  if (o.figurehead) { figure(M, 'gilded', stem); M.group(); strip(0.78, 1.02, 'gold', 0.78, 0.98, 0.16); }
  if (o.armour) { M.group(); strip(0.03, 0.55, 'plate', 0.05, 0.93, 0.35); M.group().tube([[XB - 2, 0, 0.8], [XB + 1.4, 0, 1.5]], t => 1.1 - 0.4 * t, 'plate'); }
  if (o.cannons) { for (const [x] of K.swivels) for (const s of [1, -1]) swivel(M, x, s, s * (W(x) - 0.4), rail(x) + 0.2); const z = rail(XB - 3.4); M.group().tube([[XB - 4, 0, z - 0.6], [XB + 1.6, 0, z + 0.2]], t => 0.95 - 0.2 * t, 'iron'); M.group().tube([[XS + 2, 0, poop + 0.9], [XS - 2, 0, poop + 0.6]], t => 0.9 - 0.2 * t, 'iron'); }
  return M;
}

// whatever floated: logs on barrels, a crate for a cabin with a bent chimney, a crooked mast and a patched bedsheet
function raft(K, o, heading) {
  const M = new Mesh(), { xs: XS, xb: XB, beam: B, fb: Z } = K, cosH = Math.cos(heading), a0 = -(K.moored?.brace || 0.62) * cosH, mx = 1.6, lean = z => (z - Z) * 0.09, top = 23.5;
  for (const x of [-6.4, 0, 6.4]) for (const s of [1, -1]) { M.group().tube([[x - 2, s * (B - 0.5), 0.8], [x, s * (B - 0.5), 0.8], [x + 2, s * (B - 0.5), 0.8]], t => 1.25 + 0.35 * Math.sin(Math.PI * t), 'barrel', 9); for (const d of [-1.1, 1.1]) M.tube([[x + d - 0.2, s * (B - 0.5), 0.8], [x + d + 0.2, s * (B - 0.5), 0.8]], 1.62, 'tin', 9); }
  [[-0.6, 0.4], [0.5, -0.7], [-0.2, 0.9], [0.7, -0.2], [-0.8, 0.5]].forEach(([a, b], k) => { const y = (k - 2) * 2.4; M.group().tube([[XS + a, y, Z - 0.3], [XB + b, y, Z - 0.3]], 1.25, k % 2 ? 'old' : 'wood', 8); for (const [x, d] of [[XS + a, -1], [XB + b, 1]]) M.group().ball([x, y, Z - 0.3], [0.25, 1.05, 1.05], 'rope', 0, 0, 6); });
  for (const x of [-8.4, 1.8, 7.8]) M.group().box(x - 0.6, x + 0.6, -B + 0.1, B - 0.1, Z + 0.7, Z + 1.2, 'rope');
  M.group().box(-8.6, -3.4, -2.4, 3.2, Z + 0.8, Z + 5, 'hull', 'wood'); M.box(-3.4, -3.3, -0.5, 1.4, Z + 1, Z + 3.8, 'dark'); M.box(-6.8, -5.4, -2.5, -2.4, Z + 2.4, Z + 3.6, 'window'); M.box(-6.8, -5.4, 3.2, 3.3, Z + 2.4, Z + 3.6, 'window'); M.group().box(-9.2, -2.8, -3, 3.8, Z + 5, Z + 5.6, 'trim');
  M.group().tube([[-7, 1.8, Z + 5.4], [-7.1, 1.8, Z + 7.2], [-7.9, 1.8, Z + 8.4]], 0.6, 'tin'); M.group().ball([-9.6, -1.4, Z + 6.2], 0.85, 'lamp', 0, 0, 5);
  M.group().box(3.6, 5.8, -4.6, -2.4, Z + 0.8, Z + 2.8, 'old', 'deck'); cask(M, 5.2, 3.4, Z + 0.8); cask(M, 7.4, 3, Z + 0.8); man(M, -1, -3.2, Z + 0.8, 'shirt'); M.group().tube(Array.from({ length: 13 }, (_, i) => [7.6 + Math.cos(i / 2) * 0.8, -1.6 + Math.sin(i / 2) * 0.8, Z + 1.4]), 0.3, 'rope');
  M.group().tube([[mx, 0, Z], [mx, lean(top), top + 0.6]], t => 0.62 - 0.26 * t, 'spar');
  const turn = ([x, y, z]) => [mx + x * Math.cos(a0) - y * Math.sin(a0), x * Math.sin(a0) + y * Math.cos(a0) + lean(z) * 0.6, z], k = o.full ? 1.24 : 1;
  const V = (u, v) => { const q = u * 2 - 1; return turn([0.7 + 3 * k * (1 - q * q) * Math.sin(Math.PI * (0.15 + 0.7 * v)), q * (6 + 0.8 * v) * k + q * v * 0.6, 21.4 - v * 12.9 * (K.moored?.furl || 1) + q * 0.9]); };
  M.group().surf(V, 12, 12, 'square0'); M.group().tube([turn([0.5, -6.8 * k, 20.8]), turn([0.5, 6.8 * k, 22.6])], 0.42, 'spar');
  for (const [a, b] of [[[mx, lean(top), top], [XB - 0.6, 0, Z + 0.6]], [[mx, lean(top), top], [-3.2, 3, Z + 5.4]], [[mx, lean(20), 20], [mx - 1, B, Z]], [[mx, lean(20), 20], [mx - 1, -B, Z]]]) M.ropes.push({ a, b, c: LINE.stay });
  for (const q of [0, 1]) M.ropes.push({ a: V(q, 1), b: [-5, (q * 2 - 1) * B * 0.8, Z + 1], c: LINE.sheet });
  for (const s of [1, -1]) M.group().tube([[1.6, s * (B - 2), Z + 1.8], [1.6, s * (B + 1.2), Z + 1.9]], 0.65, 'iron');
  if (o.bow) figure(M, o.bow, stemOf(K));
  if (o.figurehead) { M.group().ball([XB - 0.4, 0, Z + 1.9], [1.8, 1.3, 1.1], 'gold', 0, 0, 7); M.group().ball([XB + 0.8, 0, Z + 3.7], 1.05, 'gold', 0, 0, 6); M.group().tube([[XB + 1.5, 0, Z + 3.6], [XB + 2.9, 0, Z + 3.4]], t => 0.5 - 0.2 * t, 'beak'); } // a gilded duck
  if (o.armour) for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const x = XS + 0.6 + i * 3.8, z = Z + 1 + (i % 2) * 0.5; M.group().quad([x, s * (B + 1.2), 0.2], [x + 3.4, s * (B + 1.2), 0.2], [x + 3.4, s * (B + 1.1), z], [x, s * (B + 1.1), z], 'plate', [[0.02, 0], [0.14, 0], [0.14, 1], [0.02, 1]]); }
  if (o.cannons) for (const x of [7.6, -9]) for (const s of [1, -1]) swivel(M, x, s, s * (B - 1.2), Z + 1.4);
  return M;
}

// ---------- drawing ----------
// One picture of the ship: numbers of PALETTE in a cell x cell square, its anchor at `spot`.
export const cellOf = K => 2 * Math.ceil((K.size * SCALE + 52) / 2), spotOf = K => [cellOf(K) / 2, cellOf(K) / 2 + Math.round(K.size * 0.14)];
const pose = (mesh, heading) => turned(mesh, { heading, roll: 0.04 * (Math.cos(heading) > 0.01 ? 1 : -1), scale: SCALE, at: [0, 0, -0.2] });
export function bodyOf(K, o, d) {
  const cell = cellOf(K), [ax, ay] = spotOf(K), img = render(pose(model(K, o, headingOf(d)), headingOf(d)), { w: cell, h: cell, ax, ay, mats: materials(K, o), outline: 1, lines: 1.5 * SCALE });
  const ix = Uint8Array.from(img.col, q => (q ? q[2] : 0)), kind = o.bow || (o.figurehead && !K.raft && 'gilded');
  if (kind && Math.sin(headingOf(d)) < 0.5) { // unless the ship sails away from us, its figurehead is never lost behind the jib
    const M = new Mesh(); figure(M, kind, stemOf(K)); render(pose(M, headingOf(d)), { w: cell, h: cell, ax, ay, mats: materials(K, o), outline: 1, shadows: false }).col.forEach((q, i) => { if (q) ix[i] = q[2]; });
  }
  return { ix, shadow: img.shadow };
}
export function flagOf(K, d, f) { // the pennant alone
  const M = new Mesh(), cell = cellOf(K), [ax, ay] = spotOf(K); pennant(M, mastTop(K), 2 * Math.PI * f / FRAMES);
  return Uint8Array.from(render(pose(M, headingOf(d)), { w: cell, h: cell, ax, ay, mats: materials(K, {}), outline: 1, shadows: false }).col, q => (q ? q[2] : 0));
}
export const mastAt = (K, d) => { const p = pose({ t: [{ p: [mastTop(K), [0, 0, 0], [0, 0, 0]], n: [[0, 0, 1], [0, 0, 1], [0, 0, 1]], uv: [], g: 0 }], ropes: [] }, headingOf(d)).t[0].p[0], f = 55 * Math.PI / 180; return [p[0], -(p[1] * Math.sin(f) + p[2] * Math.cos(f))].map(Math.round); };

// Under the ship: its shadow, broken by the waves, foam along the waterline, the bow waves and a churned wake.
export function waterOf(K, shadow, d, f) {
  const cell = cellOf(K), [ax, ay] = spotOf(K), out = new Uint8Array(cell * cell), S = Math.sin(55 * Math.PI / 180), h = headingOf(d), C = Math.cos(h), N = Math.sin(h), ph = 2 * Math.PI * f / FRAMES, { xs, xb } = K, W = K.raft ? x => (x < xs || x > xb ? 0 : K.beam + 0.8) : hullShape({ xs, xb, beam: K.beam, wide: xs * 0.28, sternW: K.beam * 0.78 }), T = xb - xs + 7, B = K.beam;
  for (let j = 0; j < cell; j++) for (let i = 0; i < cell; i++) {
    const o = j * cell + i, xx = i + Math.round(1.3 * Math.sin(j * 0.9 + ph)); if (xx >= 0 && xx < cell && shadow[j * cell + xx]) out[o] = 1;
    const wx = i + 0.5 - ax, wy = (ay - j - 0.5) / S, x = (wx * C + wy * N) / SCALE, y = (-wx * N + wy * C) / SCALE, a = Math.abs(y), sd = y > 0 ? 1 : 2, put = (k, strong) => { out[o] = 2 * k + (strong ? 0 : 1); }, w = q => Math.max(0, W(Math.min(q, xb - 0.1)));
    if (x >= xs && x <= xb + 0.6) { const e = a - w(x) * 0.8, n = Math.sin(x * 1.3 + ph + sd) + Math.sin(x * 2.9 + 2 * ph + sd * 2); if (e < 0.2) continue; if (e < 0.95 + 0.25 * n) put(1, true); else if (e < 1.8 + 0.5 * n) put(2, true); }
    const t = xb + 1.6 - x, e = 1.3 + B * 0.92 * (1 - Math.exp(-t / (B * 1.02))) + t * 0.16 + 0.3 * Math.sin(t * 0.55 - ph + sd), q = a - e; // the bow wave peels away on both sides in one curling line
    if (t > 0 && t < T && a > (x < xs ? 0 : w(x) * 0.9)) { const curl = Math.sin(t * 0.55 - ph + sd); if (Math.abs(q) < 0.9 - 0.4 * t / T && curl > -1.3 + 1.7 * t / T) put(t < 13 ? 1 : 2, t < T * 0.7); else if (q < 0 && q > -2.2 && curl > -0.4 + t / T) put(3, t < T * 0.6); }
    const b = xs + 0.4 - x; if (b > 0 && b < 13) { const e2 = B * 0.55 - b * 0.03 + 0.6 * Math.sin(b * 0.6 - ph + sd * 2), n = Math.cos(y * 2.3 + 0.9 * Math.sin(b * 0.42 - ph)) + 0.5 * Math.sin(b * 0.42 - ph + y); if (a < e2) { if (b < 3 + n) put(1, true); else if (n > 0.55 + b * 0.05) put(b < 8 ? 1 : 2, b < 6); else if (b < 9 + 3 * n) put(3, b < 7); } }
  }
  return out;
}
export { CLASSES, model, materials, figure, stemOf, pennant };
