// Three sketches of a better Sloop. Same length, same camera and the same blue trim as fleet.js's sloop.
import { Mesh, turned, render, noise, hash, fbm, Pic, hex } from './r3.js';
import { hullShape } from '../../tools/ships.js';

const WARM = ['#2b1520', '#46231f', '#6b3522', '#8f4c28', '#b56a34', '#d38d4a', '#ecb46c'], GREY = ['#231a24', '#3b2a2c', '#574037', '#745746', '#93725a', '#b19172', '#cfb28e'];
const CANVAS = ['#7c6a72', '#a08c86', '#c3ae98', '#dfcdac', '#f2e5c6', '#fdf6e0', '#ffffff'], OLDCLOTH = ['#6d5c5c', '#907c6e', '#b39d82', '#cfba96', '#e4d2ac', '#f2e5c6', '#fbf3dc'];
const BLUE = ['#141c50', '#1e2f86', '#2a49b8', '#3a66dc', '#5a88f4', '#8fb4ff'], TAR = ['#150d18', '#241620', '#38222a', '#4c3032'], COPPER = ['#1b3a3a', '#24564e', '#3a7a66', '#5d9f82'];
const IRON = ['#1a1c2a', '#2c3144', '#4a5268', '#79839a'], DECK = ['#3c221e', '#583426', '#754a2f', '#93623c', '#b07c4c', '#cc9a62'];

function materials(kind) {
  const wood = kind === 'C' ? GREY : WARM, cloth = kind === 'C' ? OLDCLOTH : CANVAS, plank = kind !== 'A';
  const seams = (u, v) => { // the cloth is sewn from strips, with a row of reef ties
    if (kind === 'A') return 0.12; const s = u * 6 % 1; let d = 0.12 - (s < 0.16 ? 0.09 : 0); d += (noise(u * 5, v * 6, 3) - 0.5) * (kind === 'C' ? 0.22 : 0.08); return d; };
  const band = (u, v) => v > 0.52 && v < 0.68;
  return {
    hull: { ramp: wood, edge: '#2a1620', tex: (u, v) => plank ? (Math.floor(v * 4.5) % 2 ? -0.06 : 0.05) + (hash(u * 7 + Math.floor(v * 4.5) * 3, v * 4.5) - 0.5) * 0.12 : 0 },
    tar: { ramp: kind === 'C' ? COPPER : TAR, edge: '#1a0f1c', tex: (u, v) => kind === 'C' ? (noise(u * 14, v * 9) - 0.5) * 0.4 : 0 },
    wood: { ramp: wood, edge: '#2a1620' }, spar: { ramp: wood, edge: '#3a2024', pri: 1.7 },
    deck: { ramp: DECK, tex: (u, v) => plank ? (Math.floor(v * 7) % 2 ? -0.05 : 0.05) + (hash(u * 5, v * 7) - 0.5) * 0.08 : 0 }, dark: { ramp: ['#1a0f1c', '#2c1a22'] },
    trim: { ramp: BLUE, edge: '#141c50', pri: 1.3 }, flag: { ramp: BLUE, edge: '#141c50', thru: 0.9, pri: 1.5 },
    sail: { ramp: cloth, edge: '#5b4a55', thru: 0.8, tex: (u, v) => band(u, v) ? { m: 'band', d: seams(u, v) } : (kind === 'C' && u > 0.62 && u < 0.86 && v > 0.2 && v < 0.38) ? { m: 'patch' } : seams(u, v) + (v > 0.94 ? -0.12 : 0) },
    jib: { ramp: cloth, edge: '#5b4a55', thru: 0.8, tex: (u, v) => seams(u * 0.7, v) },
    band: { ramp: BLUE, edge: '#141c50', thru: 0.8 }, patch: { ramp: ['#6b3b34', '#8f5540', '#b0724e', '#c98e62'], edge: '#5b4a55', thru: 0.8 },
    iron: { ramp: IRON, edge: '#1a1c2a', pri: 1.6 }, lamp: { ramp: ['#ffe58a'], glow: true, pri: 2.4, edge: '#8a4a1c' },
    shirt: { ramp: ['#7a1f30', '#b8384a', '#ef6a5a'], pri: 1.7 }, shirt2: { ramp: ['#7c8a9c', '#b6c3d0', '#f2f6fa'], pri: 1.7 }, skin: { ramp: ['#9c5a48', '#d08c6c', '#f6c49c'], pri: 2 }, barrel: { ramp: ['#4a2618', '#7c4424', '#b06c34', '#d8984c'], pri: 1.4 }, rope: { ramp: ['#8a6a44', '#b9935c', '#dcb87c'], pri: 1.4 },
    window: { ramp: ['#ffd76a'], glow: true, pri: 2 },
  };
}

function model(kind, frame, frames, heading) {
  const cosH = Math.cos(heading), brace = -0.62 * cosH, swing = (cosH > 0.01 ? -1 : 1) * (1 + 0.9 * Math.abs(Math.sin(heading))); // the crew trims the sails so they always show
  const M = new Mesh(), XS = -12, XB = 12, W = hullShape({ xs: XS, xb: XB, beam: 5, wide: -3, sternW: 3.7 }), rail = x => 5.4 + 1.3 * (x / XB) ** 2 + (x < -7 ? 0.9 : 0), wind = 2 * Math.PI * frame / frames;
  // hull: it flares out from the water to the rail, and the stem leans forward
  const side = s => (u, v) => { const x = XS + (XB - XS) * u; return [x + 1.5 * v * u ** 5 - 0.9 * v * (1 - u) ** 6, s * Math.max(0.02, W(Math.min(x, XB - 0.02))) * (0.74 + 0.26 * v ** 0.6), v * rail(x)]; };
  const part = (a, b, m) => { for (const s of [1, -1]) M.surf((u, v) => side(s)(u, a + (b - a) * v), 22, 3, m, (u, v) => [u, a + (b - a) * v]); };
  M.group(); part(0, 0.24, 'tar'); part(0.24, 0.8, 'hull'); part(0.8, 1, 'trim');
  M.surf((u, v) => { const a = side(-1)(0, v), b = side(1)(0, v); return a.map((q, i) => q + (b[i] - q) * u); }, 4, 5, 'hull');
  if (kind !== 'A') for (const y of [-1.6, 1.6]) M.box(-13.05, -12.75, y - 0.7, y + 0.7, 3, 4.4, 'window');
  M.surf((u, v) => { const x = XS + 0.4 + (XB - XS - 1.4) * u; return [x, (v * 2 - 1) * W(x) * 0.94, rail(x) - 1.7]; }, 20, 4, 'deck');
  if (kind !== 'A') for (const s of [1, -1]) M.tube(Array.from({ length: 20 }, (_, i) => { const p = side(s)(i / 19, 1); return [p[0], p[1], p[2] + 0.15]; }), 0.32, kind === 'C' ? 'wood' : 'trim');
  M.group().box(-11.4, -7.8, -2.9, 2.9, 4.2, 8, 'wood', 'deck'); M.box(-7.8, -7.7, -0.7, 0.7, 4.6, 7.2, 'dark');
  M.group().box(2.6, 5, -1.3, 1.3, 3.9, 4.6, 'wood', 'dark');
  // guns
  for (const x of [-5, -1, 3]) for (const s of [1, -1]) { M.group(); const w = W(x); M.box(x - 0.8, x + 0.8, s * w * 0.94 - 0.25, s * w * 0.94 + 0.25, 2.6, 4.1, 'dark'); M.tube([[x, s * w * 0.8, 3.4], [x, s * (w + 1.5), 3.5]], 0.5, 'iron'); }
  M.group().tube([[9.4, 0, 6], [17.2, 0, 8.4]], t => 0.5 - 0.2 * t, 'spar');
  M.group().tube([[-12.6, 0, 8], [-12.9, 0, 9.6]], 0.3, 'iron'); M.group().ball([-12.9, 0, 10], 0.8, 'lamp', 0, 0, 5);
  // rig
  const mx = kind === 'C' ? 2.2 : 0.6, top = kind === 'C' ? 29 : 26; M.group().tube([[mx, 0, 3], [mx - (kind === 'C' ? 0.8 : 0), 0, top]], t => 0.62 - 0.28 * t, 'spar');
  const puff = 1 + 0.12 * Math.sin(wind);
  const turn = ([x, y, z], a) => [mx + (x - mx) * Math.cos(a) - y * Math.sin(a), (x - mx) * Math.sin(a) + y * Math.cos(a), z];
  if (kind !== 'C') {
    const zB = 8, zT = 22.8, V = (u, v) => { const q = u * 2 - 1, hw = 6.4 + 1.3 * v; return turn([mx + 0.7 + 4.2 * puff * (1 - q * q) * Math.sin(Math.PI * (0.12 + 0.74 * v)), q * hw, zT - v * (zT - zB) + 0.9 * (1 - q * q) * (v > 0.5 ? (v - 0.5) * 2 : 0)], brace); };
    M.group().surf(V, 12, 12, 'sail'); M.group().tube([turn([mx + 0.5, -7.1, 23.1], brace), turn([mx + 0.5, 7.1, 23.1], brace)], 0.42, 'spar');
    if (kind === 'B') { for (const q of [-0.9, 0.9]) M.ropes.push({ a: V(q < 0 ? 0 : 1, 1), b: [mx - 7, q * 4.6, 6.6], c: '#5a3a34' }); }
  } else {
    // a true sloop: one big fore-and-aft mainsail on a boom and a gaff, a small topsail over it
    const P = { t: [mx - 0.9, 0, 21.5], T: [mx - 9.4 / (0.6 + 0.4 * Math.abs(swing)), 3.0 * swing, 26], b: [mx - 0.5, 0, 8.4], B: [mx - 13.4 / (0.6 + 0.4 * Math.abs(swing)), 4.4 * swing, 9.4] }, mixP = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    M.group().surf((u, v) => { const p = mixP(mixP(P.t, P.T, u), mixP(P.b, P.B, u), v); p[1] += 2.6 * Math.sign(swing) * puff * Math.sin(Math.PI * u ** 0.8) * Math.sin(Math.PI * (0.1 + 0.8 * v)); return p; }, 12, 12, 'sail');
    M.group().tube([P.t, [P.T[0] - 0.7, P.T[1] * 1.05, P.T[2] + 0.5]], 0.36, 'spar'); M.group().tube([P.b, [P.B[0] - 0.9, P.B[1] * 1.05, P.B[2]]], 0.4, 'spar');
    M.ropes.push({ a: P.B, b: [-11, 0, 8], c: '#5a3a34' });
  }
  const jib = (tip, zTop, foot, belly) => M.group().surf((u, v) => { const a = tip, b = [mx + 0.6, 0, zTop], c = [mx + 3.2, 1.1 * swing, foot], q = a.map((p, i) => p + (b[i] - p) * u), r = a.map((p, i) => p + (c[i] - p) * u), z = q.map((p, i) => p + (r[i] - p) * v); z[1] += belly * Math.sign(swing) * puff * Math.sin(Math.PI * u) * Math.sin(Math.PI * v * 0.9); return z; }, 10, 6, 'jib');
  jib([16.6, 0, 8.6], kind === 'C' ? 25 : 23.4, 8.2, 2.6); if (kind === 'C') jib([11.4, 0, 7.4], 19, 7.6, 1.8);
  // the flag streams and ripples
  M.group().surf((u, v) => [mx - 0.8 - 5.4 * u, Math.sin(u * 5 - wind) * 0.9 * u, top - 0.2 - 2.6 * v - u * 0.5], 8, 2, 'flag');
  if (kind !== 'A') {
    for (const s of [1, -1]) { for (const dx of [-2.4, 0, 2.4]) M.ropes.push({ a: [mx, 0, top - 5], b: [mx - 1 + dx, s * W(mx - 1 + dx), rail(mx)], c: '#4a2e2c' }); }
    M.ropes.push({ a: [mx, 0, top - 1], b: [16.8, 0, 8.6], c: '#6b4a40' }, { a: [mx, 0, top - 1], b: [-12, 0, 8.6], c: '#6b4a40' });
    const man = (x, y, z, shirt, r = 0) => { M.group().ball([x, y, z + 1.3], [0.95, 0.95, 1.4], shirt, 0, 0, 5); M.group().ball([x + 0.1 * r, y, z + 3.2], 0.85, 'skin', 0, 0, 5); };
    man(-9.6, 0.3 + 0.3 * Math.sin(wind), 8, 'shirt'); man(7.4, -1.1, 4.3, 'shirt2'); if (kind === 'C') man(5.8, 1.6, 4.2, 'shirt');
    for (const [x, y] of [[-6, -2.6], [-6, 2.6], ...(kind === 'C' ? [[-4.2, -3]] : [])]) M.group().tube([[x, y, 3.8], [x, y, 5], [x, y, 6.3]], t => 0.85 + 0.35 * Math.sin(Math.PI * t), 'barrel', 7);
    M.group().tube(Array.from({ length: 13 }, (_, i) => [8.8 + Math.cos(i / 2) * 0.8, 1.2 + Math.sin(i / 2) * 0.8, 4.8]), 0.3, 'rope');
  }
  return { M, W };
}

// foam along the waterline, two bow waves and a churned wake that fades out behind
function wake(pic, X, Y, cell, head, k, f, frames, strong) {
  const S = Math.sin(55 * Math.PI / 180), W = hullShape({ xs: -12, xb: 12, beam: 5, wide: -3, sternW: 3.7 }), c = Math.cos(head), s = Math.sin(head), ph = 2 * Math.PI * f / frames, white = hex('#effcff'), pale = hex('#a9e8f6'), teal = hex('#4fbfd8');
  for (let j = 0; j < cell; j++) for (let i = 0; i < cell; i++) {
    const wx = i + 0.5 - cell / 2, wy = (cell / 2 + 8 - j - 0.5) / S, x = (wx * c + wy * s) / k, y = (-wx * s + wy * c) / k, a = Math.abs(y), sd = y > 0 ? 1 : 2, put = (q, al) => pic.set(X + i, Y + j, q, al);
    if (x >= -12 && x <= 12.6) { const d = a - W(Math.min(x, 11.9)) * 0.8, n = Math.sin(x * 1.3 + ph + sd) + Math.sin(x * 2.9 + 2 * ph + sd * 2); if (d < 0.2) continue; if (d < 0.95 + 0.25 * n) put(white, 0.95); else if (d < 1.8 + 0.5 * n) put(pale, 0.6); }
    const t = 13.6 - x; // the bow wave peels away on both sides in one curling line
    if (t > 0 && t < 34) { const e = 1.3 + 4.6 * (1 - Math.exp(-t / 5)) + t * 0.16 + 0.3 * Math.sin(t * 0.55 - ph + sd), w = 0.9 - 0.018 * t, q = a - e; if (a > (x < -12 ? 0 : W(Math.min(x, 11.9)) * 0.9)) { if (Math.abs(q) < w && Math.sin(t * 0.55 - ph + sd) > -1.3 + t * 0.045) put(t < 13 ? white : pale, 0.95 - t * 0.02); else if (q < 0 && q > -w - 1.5 && Math.sin(t * 0.55 - ph + sd) > -0.4 + t * 0.03) put(teal, 0.55 - t * 0.008); } }
    const b = -11.6 - x; // long streaks of churned water behind the rudder
    if (b > 0 && b < 26) { const e = 2.7 - b * 0.03 + 0.6 * Math.sin(b * 0.6 - ph + sd * 2), n = Math.cos(y * 2.3 + 0.9 * Math.sin(b * 0.42 - ph)) + 0.5 * Math.sin(b * 0.42 - ph + y); if (a < e) { if (b < 3 + n) put(white, 0.95); else if (n > 0.55 + b * 0.028) put(b < 11 ? white : pale, 0.9 - b * 0.02); else put(teal, 0.5 - b * 0.018); } }
  }
}

export const CELL = { A: 80, B: 100, C: 100 }, SCALE = { A: 1, B: 1.25, C: 1.25 }, FRAMES = 6;
const LOOKS = {};
export function shipCell(pic, X, Y, kind, d, f, { sun, sailing = true } = {}) {
  const cell = CELL[kind], k = SCALE[kind], mats = LOOKS[kind] ||= materials(kind), heading = -d * Math.PI / 8, ph = 2 * Math.PI * f / FRAMES, rock = kind === 'A' ? 0.03 : 0.055;
  const m = turned(model(kind, f, FRAMES, heading).M, { heading, roll: (kind === 'C' ? 0.1 : 0.04) * (Math.cos(heading) > 0.01 ? 1 : -1) * (sailing ? 1 : 0.2) + rock * Math.sin(ph) * (sailing ? 1 : 0.5), pitch: 0.035 * Math.cos(ph), scale: k, at: [0, 0, -0.4 + 0.5 * Math.sin(ph)] });
  const img = render(m, { w: cell, h: cell, ax: cell / 2, ay: cell / 2 + 8, mats, outline: 1, lines: 1.5 * k, ...(sun ? { sun } : {}) });
  for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) { const xx = x + Math.round(1.3 * Math.sin(y * 0.9 + ph)); if (xx >= 0 && xx < cell && img.shadow[y * cell + xx]) pic.set(X + x, Y + y, [6, 26, 66], 0.34); } // soft, and broken by the waves
  if (sailing) wake(pic, X, Y, cell, heading, k, f, FRAMES, kind !== 'A');
  for (let o = 0; o < cell * cell; o++) if (img.col[o]) pic.set(X + o % cell, Y + Math.floor(o / cell), img.col[o]);
}
export function shipSheet(kind) {
  const cell = CELL[kind], pic = new Pic(cell * FRAMES, cell * 16);
  for (let d = 0; d < 16; d++) for (let f = 0; f < FRAMES; f++) shipCell(pic, f * cell, d * cell, kind, d, f);
  return pic;
}
