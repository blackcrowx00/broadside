// The caves' five bosses (LOOK-14), as rough and as rich as their smaller kin in creatures.js.
// Each model faces the reader (-y); x is to the right and z is up; one unit is one pixel.
// Frames, as ever: 0 stand, 1 step, 2 both arms up (the warning), 3 strike or charge, 4 dazed, 5 asleep. cave-render.js picks them.
import { Mesh, fbm, hash } from './r3.js';
import { mat, limb, ball, dome, glow, dot, GOLD, IRON, BONE, CRYSTAL, creature as S } from './people.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, max, min, floor } = Math, INK = glow('#1a1020'), TOOTH = mat('#fff6de', null, { pri: 1.5 }), MOSS = mat('#5f9e3a', 'fur'), SHELL = mat('#c8ccd2', 'stone');
const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const lump = (M, c, r, m, bump = 0.16, k = 1, n = 12) => M.group().ball(c, r, m, bump, k, n);
const lamp = (M, x, y, z, r, c, edge) => ball(M, [x, y, z], [r, r * 0.6, r * 1.05], glow(c, edge), 7);
const barnacle = (M, x, y, z, r = 1.8) => { limb(M, [[x, y, z - 0.8], [x, y - 0.3, z + 1]], r, r * 0.55, SHELL, 7); dot(M, x, y - r, z + 1, '#3a3450'); };
// The eyes: lit when awake, crosses when dazed, a line when asleep.
const eyes = (M, f, X, x, y, z, k, lit, edge) => { for (const s of [1, -1]) { const e = X + s * x; if (f === 4) { const q = k * 1.2; ball(M, [e, y + 1.2, z], [q * 1.45, 0.8, q * 1.45], INK, 8); dot(M, e - q, y, z + q, '#fff0b0', e + q, z - q); dot(M, e + q, y, z + q, '#fff0b0', e - q, z - q); } else if (f === 5) dot(M, e - k, y, z, '#1a1020', e + k); else { lamp(M, e, y + 0.6, z, k, lit, edge); dot(M, e, y - 0.8, z, '#fff8d8'); } } };
const chain = (M, pts, r = 0.95) => pts.forEach((p, i) => ball(M, p, i % 2 ? [r, r, r * 1.3] : [r * 1.3, r, r * 0.8], IRON, 5));

// ---------- Old Pincers: a wreck of a crab, one claw a boulder, a ship's anchor chain across his back and a sword still in it ----------
const pincers = f => {
  const M = new Mesh(), C = mat('#c0342c', 'stone'), D = mat('#84202e', 'stone'), P = mat('#efc08c', 'skin'), low = f === 5 ? 3.4 : f === 4 ? 1 : 0, Z = z => z - low, st = f === 1 ? 1 : f === 3 ? 0.6 : 0;
  for (const s of [1, -1]) for (const i of [0, 1, 2, 3]) { const y = i * 2.8 - 4, l = st * (i % 2 ? 1 : -1) * s, w = f === 5 ? 1.5 : 0; limb(M, [[s * 11, y, Z(9)], [s * (18.6 - i * 0.4 + w), y - 1 + l, Z(12.6)], [s * (22.4 - i * 1.5 + w), y - 2 + l * 2.4, 0.6]], 2.1, 0.4, i % 2 ? C : D, 7); }
  const top = (a, q) => { const r = cos(q) ** 0.66; return [cos(a) * r * 16.6 * (1 + 0.045 * cos(a * 9)), sin(a) * r * 11, Z(9 + sin(q) * (f === 5 ? 8.6 : 11) + 1.8 * (fbm(cos(a) * r * 2.4 + 4, sin(a) * r * 2.4 + 4, 2) - 0.5))]; };
  M.group().surf((u, v) => top(u * TAU, v * PI / 2), 44, 16, C); ball(M, [0, -2.4, Z(8.2)], [14, 9.6, 4.4], P, 12);
  for (let i = 0; i < 11; i++) { const a = -PI + i / 10 * PI; limb(M, [[cos(a) * 15.6, sin(a) * 10.4, Z(10)], [cos(a) * 19.4, sin(a) * 13, Z(11.6)]], 1.7, 0.1, P, 5); }
  for (const [a, q] of [[0.9, 0.7], [1.6, 0.9], [2.3, 0.7], [1.6, 0.4]]) { const p = top(a, q); limb(M, [p, [p[0] * 1.12, p[1] + 0.6, p[2] + 4.2]], 1.9, 0.1, D, 5); }
  for (const [a, q, r] of [[-2.5, 0.75, 2.2], [-2.1, 1, 1.7], [-0.7, 0.7, 2.1], [-1, 1.05, 1.6], [-1.75, 0.66, 1.5]]) { const p = top(a, q); barnacle(M, p[0], p[1] - 0.6, p[2], r); }
  for (const [a, q, r] of [[-1.3, 1.25, 3], [2.8, 0.8, 2.6], [-0.2, 0.9, 2.2]]) { const p = top(a, q); lump(M, p, [r, r * 0.8, 1], MOSS, 0.2, 3, 7); }
  chain(M, arc(15, t => { const p = top(-2.75 + t * 2.2, 0.98 - 0.72 * sin(t * PI)); return [p[0], p[1] - 0.8, p[2] + 0.6]; }), 1);
  { const p = top(0.3, 1.02); limb(M, [[p[0], p[1], p[2]], [p[0] + 2.8, p[1], p[2] + 7]], 1, 0.9, IRON, 5); limb(M, [[p[0] + 0.6, p[1] - 0.4, p[2] + 7.8], [p[0] + 5, p[1] - 0.4, p[2] + 6]], 0.9, 0.9, GOLD, 5); limb(M, [[p[0] + 2.9, p[1], p[2] + 7.2], [p[0] + 4, p[1], p[2] + 10]], 0.9, 0.9, mat('#5a3424'), 5); } // the sword
  for (const [s, k] of [[-1, 1.3], [1, 0.95]]) { const up = f === 2 ? 15 : f === 3 ? (s < 0 ? 9 : 2) : f === 5 ? -8 : f === 1 ? s : 0, w = (f === 2 ? 17.5 : 21) + k, c = [s * w, -7, max(4.4, Z(16 + up))]; limb(M, [[s * 12.4, -3.6, Z(13)], [s * 17, -6, Z(12.4 + up * 0.55)], [c[0], c[1] + 1, c[2] - 2]], 2.8 * k, 2.3 * k, D, 8); lump(M, c, [5.2 * k, 4.2 * k, 5 * k], C, 0.16, 3 + s, 12);
    for (const [q, r, m] of [[-1, 2.5, C], [1, 1.9, D]]) limb(M, [[c[0] + q * 2.7 * k, c[1] - 0.4, c[2] + 2.4 * k], [c[0] + q * 4.8 * k, c[1] - 0.6, c[2] + 6.6 * k], [c[0] + q * 1.2 * k, c[1] - 0.8, c[2] + 10 * k]], r * k, 0.3, m, 8); for (const [x, z] of [[-1.7, 5.4], [1.8, 6.6], [-1.2, 7.8]]) limb(M, [[c[0] + x * 1.9 * k, c[1] - 1.4, c[2] + z * k], [c[0] + x * 0.8 * k, c[1] - 1.6, c[2] + (z + 0.2) * k]], 0.8 * k, 0.1, TOOTH, 4);
    for (const [x, z] of [[-2, -0.6], [1.4, 1.2], [0.6, -2.4]]) ball(M, [c[0] + x * k, c[1] - 3.8 * k, c[2] + z * k], 0.9 * k, P, 5); if (s < 0) barnacle(M, c[0] - 2.6, c[1] - 3.2, c[2] + 2.2, 1.5); }
  for (const s of [1, -1]) { const h = f === 5 ? 14 : f === 4 ? 17 : 20; limb(M, [[s * 3.4, -8.4, Z(13)], [s * 4.6, -9.6, Z(h - 1.6)]], 1.3, 1.1, D, 6); ball(M, [s * 4.7, -9.8, Z(h)], [2.6, 2, 2.4], C, 8); if (f < 4) { lamp(M, s * 4.7, -11.2, Z(h), 1.9, '#ffd83a', '#4a1010'); dot(M, s * 4.5, -12.8, Z(h) + 0.8, '#1a1020', s * 4.5, Z(h) - 0.8); limb(M, [[s * 2.4, -11.6, Z(h + 1)], [s * 7, -11.2, Z(h + 3)]], 0.8, 0.8, D, 5); } }
  if (f > 3) eyes(M, f, 0, 4.7, -12.4, Z(f === 5 ? 14 : 17), 1.3);
  const wide = f === 2 || f === 3; ball(M, [0, -11.2, Z(9)], [wide ? 5 : 4, 0.9, wide ? 2.8 : 1.3], glow('#3a0c1c'), 9); for (const x of [-3, -1, 1, 3]) limb(M, [[x, -12, Z(9 + (wide ? 2.6 : 1.4))], [x * 0.9, -12.4, Z(9 + (wide ? 0.2 : -0.2))]], 0.8, 0.1, TOOTH, 4); for (const x of [-4.4, 4.4]) limb(M, [[x, -11, Z(10)], [x * 0.8, -12.6, Z(6)]], 1, 0.4, D, 5);
  return M;
};

// ---------- the Puff King: a rotten giant, his crown bent, his cap torn, a mouth full of splinters, and his court about his feet ----------
const puffKing = f => {
  const M = new Mesh(), stem = mat('#cdbb92', 'bone'), cap = mat('#9e2c46', 'skin'), gill = mat('#e6a890'), wart = mat('#f4e4b8', 'stone'), skirt = mat('#efe2c0', 'cloth'), rot = mat('#5a2038', 'stone'), low = f === 5 ? 4 : f === 4 ? 1.4 : 0, big = f === 2 || f === 3 ? 1.1 : 1, z = 19 - low, lean = f === 1 ? 0.8 : f === 3 ? -1 : 0;
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2, l = f === 1 ? sin(i * 2.4) * 1.4 : 0; limb(M, [[cos(a) * 7, sin(a) * 6, 4], [cos(a) * 11, sin(a) * 9, 2.4], [cos(a) * (14.6 + 1.6 * sin(i * 3)) + l, sin(a) * 11.6, 0.4]], 2.4, 0.4, stem, 6); }
  M.group().surf((u, v) => { const a = u * TAU, r = 9.8 - 2 * sin(v * PI * 0.85) + 0.6 * sin(a * 9); return [cos(a) * r + lean * v, sin(a) * r * 0.88, z * v]; }, 44, 12, stem);
  M.group().surf((u, v) => { const a = u * TAU, r = 7.8 + v * 5; return [lean + cos(a) * r, 0.6 + sin(a) * r * 0.86, z - 1 - v * (2.4 + 1.6 * max(0, sin(a * 7 + 1)))]; }, 56, 4, skirt);
  const R = 20 * big, H = 17.4 * big, C = (a, q) => { const r = cos(q) ** 0.78 * R * (1 + 0.045 * sin(a * 5 + 1) + 0.02 * sin(a * 11)); return [lean * 1.6 + cos(a) * r + sin(q) * 1.6, sin(a) * r * 0.86, z + sin(q) * H + (q < 0.14 ? -1.6 - 1.3 * sin(a * 6) - 0.8 * sin(a * 13) : 0)]; };
  M.group().surf((u, v) => C(u * TAU, v * PI / 2), 60, 20, cap); M.group().surf((u, v) => { const a = u * TAU, r = R * (1 - v * 0.66); return [lean * 1.6 + cos(a) * r, sin(a) * r * 0.86, z - 0.8 + v * 1.4 + (floor(u * 64) % 2) * 0.8]; }, 64, 4, gill);
  for (const [a, q, r] of [[-2, 0.45, 2.9], [-1.15, 0.7, 3.3], [-0.45, 0.35, 2.4], [-2.7, 0.75, 2.3], [-1.7, 1.02, 2.4], [-2.85, 0.22, 1.7], [-1.45, 0.24, 1.8], [-0.2, 0.85, 2.4], [-0.75, 1.1, 1.6], [-2.35, 0.2, 1.3]]) { lump(M, C(a, q), [r, r * 0.8, r * 0.7], wart, 0.34, r * 3, 9); }
  for (const [a, q] of [[-0.85, 0.42], [-1.62, 0.55], [-2.4, 0.98]]) { const p = C(a, q); ball(M, [p[0], p[1] - 0.3, p[2]], [1.8, 1, 1.3], rot, 7); } // the holes
  const t = z + H - 0.8, X = lean * 1.6 + 1.6, tilt = x => (x - X) * -0.16; M.group().tube(arc(24, u => { const x = X + cos(u * TAU) * 5.6; return [x, sin(u * TAU) * 4.6, t + 1 + tilt(x)]; }), 1.35, GOLD, 6); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU - PI / 2, x = X + cos(a) * 5.6, tall = i === 2 ? 2.4 : 6; limb(M, [[x, sin(a) * 4.6, t + 1 + tilt(x)], [X + cos(a) * 6.6, sin(a) * 5.4, t + tall + tilt(x)]], 1.5, 0.3, GOLD, 5); if (i !== 2) ball(M, [X + cos(a) * 6.7, sin(a) * 5.4, t + tall + 0.3 + tilt(x)], 0.8, mat('#e8323c', null, { pri: 1.6 }), 5); }
  const y = -8.6, k = low * 0.55, e = 10.8 - k, m = 5 - k * 0.8; for (const s of [1, -1]) { ball(M, [lean * 0.5 + s * 3.9, y + 1, e], [2.7, 1.2, 2.5], rot, 8); limb(M, [[lean * 0.5 + s * 1.4, y - 0.8, e + 1.5 + (f > 3 ? 0.8 : 0)], [lean * 0.5 + s * 6.6, y + 0.8, e + 3.6]], 1, 0.9, mat('#8a7450', 'wood'), 5); } eyes(M, f, lean * 0.5, 3.9, y - 1, e, 1.6, big > 1 ? '#ff9a3a' : '#e8f05a', '#5a6a1a');
  const o = big > 1 ? 3.4 : f === 5 ? 0.9 : 1.8; ball(M, [lean * 0.4, y - 0.2, m], [5, 1, o], INK, 10); if (f !== 5) for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) { limb(M, [[lean * 0.4 + x, y - 1, m + o * 0.9], [lean * 0.4 + x * 0.96, y - 1.3, m + o * 0.9 - 1.9]], 0.85, 0.1, TOOTH, 4); if (o > 3) limb(M, [[lean * 0.4 + x + 0.8, y - 1, m - o * 0.8], [lean * 0.4 + x + 0.8, y - 1.3, m - o * 0.8 + 1.7]], 0.8, 0.1, TOOTH, 4); }
  for (const [x, w, q] of [[-15.4, -5, 1.25], [14.6, -6.4, 1], [18.6, -1.6, 0.75], [-19.4, -1, 0.7]]) { limb(M, [[x, w, 0], [x + 0.4, w, 4.2 * q]], 1.7 * q, 1.2 * q, stem, 6); dome(M, [x + 0.4, w, 3.8 * q], [4 * q, 3.7 * q, 3.6 * q], cap, 0, 9); ball(M, [x - 0.6 * q, w - 3 * q, 5.4 * q], 0.9 * q, wart, 5); ball(M, [x + 1.8 * q, w - 2.4 * q, 6 * q], 0.7 * q, wart, 5); }
  if (big > 1) for (let i = 0; i < 15; i++) { const a = PI * (0.02 + i / 14 * 0.96), d = 2.6 + hash(i, 7) * 3; ball(M, [X + cos(a) * (R + d), -3, z + 2 + sin(a) * (H + d)], 0.8 + hash(i, 3) * 0.8, glow('#e8f08a', '#6a7a2a'), 5); } return M;
};

// ---------- the Bone Bosun and Captain Cinderbones: giants of bone in what is left of their coats ----------
const bones = o => f => {
  const M = new Mesh(), low = f === 5 ? 9 : 0, b = f === 4 ? -1 : 0, Z = z => z - low + b, coat = mat(o.coat, 'cloth'), dark = mat(o.dark, 'cloth'), old = o.fire ? mat('#8a6e68', 'stone') : mat('#d6c69c', 'bone'), bone = o.fire ? mat('#d0b49c', 'bone') : BONE, hat = mat(o.hat, 'cloth'), HOT = glow('#ff8a24', '#a83418'), CORE = glow('#ffe27a', '#ff9a2e'), wave = f * 2.1;
  const flame = (x, y, z, r, h, q = 0) => { const w = sin(wave + q * 2) * h * 0.18; limb(M, [[x, y, z - r * 0.4], [x + w * 0.5, y, z + h * 0.5], [x + w, y, z + h]], r, 0.1, HOT, 7); limb(M, [[x, y - r * 0.8, z], [x + w * 0.5, y - r * 0.7, z + h * 0.5]], r * 0.55, 0.1, CORE, 5); };
  if (f !== 5) for (const s of [1, -1]) { const st = f === 1 ? s * 2.4 : f === 3 ? -s * 1.8 : 0; limb(M, [[s * 4, 0, 13], [s * 4.8, -st * 0.5 - 0.6, 8], [s * 5, -st, 3]], 1.7, 1.5, old, 7); ball(M, [s * 4.8, -st * 0.5 - 1.2, 8], 2.1, bone, 7);
    if (s < 0 && !o.fire) { limb(M, [[-5, -st, 6.4], [-5.2, -st, 0.4]], 1.7, 1.2, mat('#7a4a2a', 'wood'), 7); M.group().tube(arc(12, t => [-5 + cos(t * TAU) * 1.8, -st + sin(t * TAU) * 1.8, 5.6]), 0.6, IRON, 5); } // a peg leg
    else { limb(M, [[s * 5, -st, 6.6], [s * 5.1, -st, 1.8]], 2.9, 2.4, dark, 8); M.group().tube(arc(14, t => [s * 5 + cos(t * TAU) * 3, -st + sin(t * TAU) * 3, 6.6]), 0.8, coat, 5); ball(M, [s * 5.4, -st - 2, 1.6], [2.9, 3.8, 1.8], dark, 8); ball(M, [s * 5.4, -st - 4.6, 2.4], [1.1, 0.7, 1], GOLD, 5); } }
  ball(M, [0, 0.6, Z(20)], [6, 3.6, 8], mat('#24162e'), 10); limb(M, [[0, -0.4, Z(12)], [0, -0.6, Z(29)]], 1.5, 1.3, old, 6); lump(M, [0, -0.6, Z(13.4)], [5.4, 3.4, 2.6], old, 0.1, 2, 9); if (o.fire) { ball(M, [0, -2.6, Z(20)], [3, 2, 4], HOT, 8); ball(M, [0, -3.6, Z(19.6)], [1.7, 1.4, 2.4], CORE, 7); }
  for (const [z, w] of [[17, 5], [20, 6.2], [23, 6.8], [26, 6.4]]) limb(M, [[-w, 0.8, Z(z + 1)], [-w * 0.75, -3.8, Z(z + 0.3)], [-0.8, -5, Z(z - 0.6)], [0.8, -5, Z(z - 0.6)], [w * 0.75, -3.8, Z(z + 0.3)], [w, 0.8, Z(z + 1)]], 1, 1, bone, 6);
  // the coat: open in front, in rags at the foot
  for (const s of [1, -1]) { M.group().surf((u, v) => { const a = -PI / 2 + s * (0.62 + u * 2.55), r = 7.8 + 4.4 * (1 - v) ** 1.2, rag = v < 0.12 ? 2.6 * sin(u * 17 + s * 2) + 1.6 * sin(u * 31) : 0; return [cos(a) * r, sin(a) * r * 0.68, Z(8 + 20.6 * v + rag)]; }, 40, 14, coat); limb(M, arc(8, t => { const a = -PI / 2 + s * 0.62, r = 7.9 + 4.4 * (1 - t) ** 1.2; return [cos(a) * r, sin(a) * r * 0.7 - 0.4, Z(9.6 + 18.6 * t)]; }), 1, 1.2, o.trim, 6); for (const z of [14, 18, 22]) ball(M, [s * (6.4 - (z - 14) * 0.12), -7.4 + (z - 14) * 0.22, Z(z)], [0.9, 0.6, 0.9], GOLD, 5); }
  for (const [x, z] of [[8.6, 12], [-9, 15]]) M.group().box(x - 1.6, x + 1.6, -6.4, -5.6, Z(z), Z(z + 3), dark); // patches
  M.group().tube(arc(26, t => [cos(t * TAU) * 9.4, sin(t * TAU) * 6.6, Z(14.4 + cos(t * TAU) * 1.2)]), 1.2, mat('#4a2a22'), 6); ball(M, [0, -7, Z(14.4)], [2.4, 1.1, 2], GOLD, 7); dot(M, 0, -8.4, Z(14.4), '#4a2a22');
  if (o.fire) { limb(M, [[7.8, -5.6, Z(15)], [11.6, -5, Z(6)]], 1, 0.8, IRON, 6); ball(M, [7.6, -6, Z(16)], [1.8, 1.6, 0.8], GOLD, 6); } else chain(M, arc(9, t => [-7.6 + t * 15, -5.4 - 1.6 * sin(t * PI), Z(25.6 - 9 * t)]), 1);
  for (const s of [1, -1]) {
    ball(M, [s * 8.8, 0, Z(27.4)], [4.2, 3.6, 2.4], coat, 9); M.group().tube(arc(14, t => [s * 8.9 + cos(t * TAU) * 3.9, sin(t * TAU) * 3.4, Z(26.8)]), 0.9, o.trim, 5); for (const q of [-2.4, 0, 2.4]) limb(M, [[s * 8.9 + q, -3.4, Z(26.6)], [s * 8.9 + q, -3.7, Z(24.4)]], 0.6, 0.4, o.trim, 4);
    const P = f === 2 ? [[s * 9, 0, 26], [s * 13.6, -1, 31.6], [s * 13.4, -1.6, 41]] : f === 3 && s > 0 ? [[9, 0, 26], [14.4, -3, 25], [20.4, -5, 28]] : [[s * 9, 0, 26], [s * 13.6, -0.6, 20], [s * 13.2, -3 - (f === 1 ? s : 0), 12.6]], Q = P.map(p => [p[0], p[1], Z(p[2])]), h = Q[2], out = f === 3 && s > 0;
    limb(M, Q.slice(0, 2), 3.1, 3, coat, 9); M.group().tube(arc(12, t => [Q[1][0] + cos(t * TAU) * 3, Q[1][1] + sin(t * TAU) * 2.8, Q[1][2]]), 0.9, o.trim, 5); limb(M, Q.slice(1), 1.5, 1.4, old, 7); ball(M, Q[1], 1.9, bone, 6);
    if (s < 0 && !o.fire) { const d = f === 2 ? 1 : -1; ball(M, h, [2.3, 2.1, 1.8], IRON, 7); limb(M, arc(8, t => [h[0] + 2.4 * sin(t * PI * 1.3) * -1, h[1] - 0.6, h[2] + d * (1.4 + 3 * (1 - cos(t * PI * 1.3)))]), 0.95, 0.3, IRON, 6); } // the hook
    else { ball(M, h, 2.5, bone, 8); for (const q of [-1.6, -0.2, 1.3]) limb(M, [[h[0] + q, h[1] - 0.8, h[2]], [h[0] + (out ? 3 : q * 1.5), h[1] - 1.4, h[2] + (f === 2 ? 2.6 : out ? q * 1.3 : -2.2)], [h[0] + (out ? 5 : q * 1.8), h[1] - 1.8, h[2] + (f === 2 ? 4.4 : out ? q * 1.8 - 0.6 : -4)]], 0.85, 0.4, bone, 5); if (o.fire && f !== 5) flame(h[0] + (out ? 2 : 0), h[1] - 1.2, h[2] + 1.6, f === 2 || out ? 2.6 : 1.7, f === 2 || out ? 7 : 4, s); }
  }
  const x = f === 4 ? 1 : 0, h = Z(35.4 - (f === 5 ? 2.4 : 0)), open = f === 2 || f === 3 ? 1.6 : 0; lump(M, [x, -0.6, h + 0.4], [7, 6, 6.4], bone, 0.06, 2, 14); for (const s of [1, -1]) ball(M, [x + s * 4.2, -3.4, h - 2.4], [2.2, 2, 1.7], bone, 7); // cheekbones
  ball(M, [x, -2.8, h - 6 - open], [4.6, 3.6, 2.2], bone, 9); if (open) ball(M, [x, -4.6, h - 5], [3.6, 1.8, 1.8], o.fire ? HOT : INK, 8); for (const q of [-2.7, -0.9, 0.9, 2.7]) { limb(M, [[x + q, -6.2, h - 3.2], [x + q, -6.6, h - 4.9]], 0.75, 0.6, TOOTH, 4); if (q !== 0.9) limb(M, [[x + q, -5.8, h - 6 - open], [x + q, -6.4, h - 4.9 - open]], 0.7, 0.55, TOOTH, 4); }
  for (const s of [1, -1]) { ball(M, [x + s * 3.2, -6.2, h + 0.4], [2.1, 1.4, 2.1], INK, 9); limb(M, [[x + s * 0.8, -7.2, h + 2], [x + s * 5.2, -5.8, h + 3.4]], 0.95, 0.8, bone, 5); } eyes(M, f, x + (f === 4 ? 0.5 : 0), f === 4 ? 3 : 3.2, -8.4, h + 0.4, f === 4 ? 1.6 : 1, o.eye, '#6a2418'); ball(M, [x, -6.8, h - 2.5], [0.6, 0.7, 0.8], INK, 5);
  for (const [a, c, d, e] of [[2.6, 3.4, 4.6, 0.8], [-4.4, 2.6, -5, 0.4]]) dot(M, x + a, -6.8, h + c, o.fire ? '#ffb03a' : '#7a6048', x + d, h + e); // cracks
  if (o.fire) { // a burning tricorn, and a beard of fire
    const R = a => 11 - 2 * cos(3 * (a + PI / 2)), L = a => 2.6 + 2.2 * cos(3 * (a + PI / 2)) + 0.4 * sin(a * 9); M.group().surf((u, v) => { const a = u * TAU, r = R(a) * v; return [x + cos(a) * r, sin(a) * r * 0.9, h + 3.4 + L(a) * v * v]; }, 40, 6, hat); M.group().tube(arc(40, t => { const a = t * TAU; return [x + cos(a) * R(a), sin(a) * R(a) * 0.9, h + 3.4 + L(a)]; }), 0.8, GOLD, 5); dome(M, [x, 0.4, h + 3.4], [7.2, 6.2, 7.6], hat, 0, 10); { const y = -8.6, z = h + 6.8; ball(M, [x, y, z], [1.9, 0.9, 1.8], TOOTH, 7); for (const s of [1, -1]) { dot(M, x + s * 0.7, y - 1.2, z + 0.2, '#1a1020'); limb(M, [[x - s * 2.8, y, z - 1.8], [x + s * 2.8, y, z - 0.4]], 0.5, 0.5, TOOTH, 4); } }
    if (f !== 5) { for (const [q, z, r, l] of [[-9.4, 6, 2.2, 6], [9.4, 6, 2.2, 6], [0, 9.8, 2.8, 7.4], [-4.8, 8.4, 2, 5], [4.8, 8.4, 2, 5]]) flame(x + q, 0, h + z, r, l, q); } for (const [q, l] of [[-5, 3.6], [-2.6, 6.4], [0, 8.4], [2.6, 6.8], [5, 3.8]]) { const w = f === 5 ? 0.6 : 1; limb(M, [[x + q, -5, h - 7 - open], [x + q * 0.8 + sin(wave + q) * 0.7, -5.8, h - 7 - open - l * w]], 1.5, 0.2, HOT, 6); limb(M, [[x + q, -6.2, h - 7 - open], [x + q * 0.8, -6.6, h - 7 - open - l * w * 0.5]], 0.8, 0.1, CORE, 5); }
  } else { // the scarf, with gulls' droppings of salt on it, and an ear-ring
    dome(M, [x, 0.2, h + 2.2], [7.6, 6.6, 6], hat, 0, 12); M.group().tube(arc(26, t => [x + cos(t * TAU) * 7.4, sin(t * TAU) * 6.4, h + 2.8 + 0.4 * sin(t * TAU * 4)]), 1.2, hat, 6); lump(M, [x + 7, 1.6, h + 2.6], [1.8, 1.6, 1.8], hat, 0.1, 2, 7); for (const [a, c] of [[11, -3.4], [8.6, -5.4]]) limb(M, [[x + 7, 2, h + 2.4], [x + a, 2.4, h], [x + a + 0.6, 2.4, h + c]], 1.6, 0.4, hat, 6); for (const [a, y, z] of [[-3.6, -5, 5.2], [0.4, -5.8, 4.8], [4, -4.6, 5.4], [-1.4, -3.4, 7.4], [2.2, -3, 7.6]]) ball(M, [x + a, y, h + z], 0.85, TOOTH, 4);
    limb(M, [[x - 6.6, -1, h - 2], [x - 7.4, -1.2, h - 3.6], [x - 6.4, -1.2, h - 4.6]], 0.7, 0.7, GOLD, 5); barnacle(M, x - 4.6, -4.8, h + 1.6, 1.3); barnacle(M, 10.4, -2.6, Z(28.8), 1.6); lump(M, [-9.6, -2, Z(29)], [3, 2.4, 1.1], MOSS, 0.2, 3, 7);
  }
  return M;
};

// ---------- Shatterhorn: a hill of boulders with horns of crystal, and the light showing through the cracks ----------
const ROCK = mat('#76829e', 'stone'), SLATE = mat('#56607c', 'stone'), SEAM = glow('#7af0ff', '#2a6a90');
const spike = (M, a, b, r) => limb(M, [a, a.map((v, i) => v + (b[i] - v) * 0.6), b], r, 0.1, CRYSTAL, 6);
const shatterhorn = f => {
  const M = new Mesh(), low = f === 5 ? 6 : f === 4 ? 1 : 0, Z = z => z - low, st = f === 1 ? 2.4 : 0, dim = f > 3 ? glow('#4a9cb8', '#2a4a68') : SEAM;
  if (f !== 5) for (const s of [1, -1]) { lump(M, [s * 8, -s * st - 1, 4], [6.6, 6.4, 4.6], SLATE, 0.24, 1 + s, 13); lump(M, [s * 7.2, -s * st * 0.5, 10], [5, 5, 4.4], ROCK, 0.22, 3 + s, 11); for (const q of [-2.6, 0.4, 3.2]) lump(M, [s * 8 + q, -s * st - 6.2, 1.8], [1.7, 1.6, 1.6], ROCK, 0.2, q + 5, 7); }
  for (const [x, y, z, tx, tz, r] of [[-9, 5, 28, -17, 45, 3.4], [9, 5, 28, 18, 44, 3.3], [0, 6, 32, 1.4, 50, 3.6], [-14, 3, 24, -24, 34, 2.6], [14, 3, 24, 24.6, 33, 2.5], [-5, 6, 31, -8, 44, 2.4], [6, 6, 31, 9.6, 42, 2.3]]) spike(M, [x, y, Z(z)], [tx, y + 2, Z(tz)], r);
  lump(M, [0, 0, Z(20)], [15.6, 10.8, f === 5 ? 10.6 : 11.4], ROCK, 0.26, 2, 20); lump(M, [1, -4.4, Z(14)], [10, 6.8, 6], SLATE, 0.22, 6, 14); lump(M, [-6, -6, Z(23.6)], [6, 4.4, 4.6], SLATE, 0.24, 9, 11); lump(M, [7, -6, Z(23)], [6, 4.4, 4.8], ROCK, 0.24, 12, 11);
  for (const s of [1, -1]) {
    lump(M, [s * 15, 0, Z(27)], [7.2, 6.6, 6.2], SLATE, 0.25, 8 + s, 14); const up = f === 2, hit = f === 3, e = up ? [s * 20.4, -1, 33] : hit ? [s * 20, -3.4, 22] : [s * 21, -1, 18.6], h = up ? [s * 18.4, -2.8, 43.6] : hit ? [s * 18.6, -8, 18] : [s * 21.6, -3.6, 9 + s * st * 0.5 + (f === 5 ? 3.4 : 0)]; lump(M, [e[0], e[1], Z(e[2])], [5, 4.8, 5.2], ROCK, 0.22, 5 + s, 12); lump(M, [h[0], h[1], Z(h[2])], [7.6, 6.8, 7], ROCK, 0.24, 11 + s, 15);
    for (const q of [-3.2, -0.2, 2.8]) lump(M, [h[0] + q, h[1] - 5.6, Z(h[2] - 1.6)], [1.7, 1.7, 2.8], SLATE, 0.18, q + 7, 7); spike(M, [h[0] + s * 4, h[1] - 1, Z(h[2] + 3)], [h[0] + s * 9.4, h[1] - 1.6, Z(h[2] + 8)], 1.9); if (f < 4) limb(M, [[h[0] - 3.4, h[1] - 6.6, Z(h[2] + 2)], [h[0], h[1] - 7.2, Z(h[2] + 3.4)], [h[0] + 3, h[1] - 6.6, Z(h[2] + 1.8)]], 0.6, 0.6, SEAM, 4);
  }
  const y = f === 3 ? -4 : 0, h = Z(33.4 - (f === 3 ? 3 : 0)); lump(M, [0, y - 3.8, h], [8.6, 7.2, 6.8], ROCK, 0.17, 4, 15); lump(M, [0, y - 6.4, h - 4.6], [6.8, 4.6, 3.2], SLATE, 0.2, 6, 11); lump(M, [0, y - 8.8, h + 3], [7.8, 3, 2.2], SLATE, 0.16, 7, 11);
  for (const s of [1, -1]) { spike(M, [s * 6, y - 2, h + 3.4], [s * 12, y - 2.4, h + 8.4], 2.9); spike(M, [s * 11.4, y - 2.4, h + 7.6], [s * 13.4, y - 3, h + 17], 2.3); ball(M, [s * 3.5, y - 9.6, h - 0.4], [2.4, 1, 1.9], INK, 8); } eyes(M, f, 0, 3.5, y - 11, h - 0.4, 1.5, f === 2 || f === 3 ? '#ffb03a' : '#9af6ff', '#1c4a78');
  const o = f === 2 || f === 3 ? 2.1 : 0.7; ball(M, [0, y - 10.4, h - 4.4], [4.4, 1, o], f > 3 ? INK : dim, 9); for (const x of [-3, -1, 1, 3]) limb(M, [[x, y - 11, h - 4.4 + o + 0.5], [x, y - 11.4, h - 5]], 0.9, 0.2, ROCK, 4);
  for (const P of [[[-11, -8.4, 23], [-6, -10.8, 20.6], [-3, -11, 22.6], [0, -11, 20]], [[3, -11.2, 21.6], [7, -10.8, 25], [11, -8.4, 22.6]], [[-1.6, -11.6, 16.6], [2, -11.6, 12.6], [1, -11, 9.6]], [[-13.6, -5, 28], [-15.4, -6.6, 25.4]], [[13.6, -5.4, 28.6], [16, -6.6, 25.8]]]) limb(M, P.map(p => [p[0], p[1], Z(p[2])]), 0.75, 0.6, dim, 5);
  for (const [a, b, r] of [[[0, -8, 21], [0.6, -15, 23.4], 3], [[-3, -8, 19.6], [-5.6, -13, 20], 1.9], [[3, -8, 19.6], [5.4, -13, 18.4], 1.9]]) spike(M, a.map((v, i) => (i < 2 ? v : Z(v))), b.map((v, i) => (i < 2 ? v : Z(v))), r); // the heart
  for (const [x, w, z, r] of [[-15, -2, 32.6, 4], [16, -2.4, 32.2, 3], [2, y - 4, h + 6 + low, 3.4], [-7, -8, 27.6, 2.6], [9, -9, 26.8, 2], [-6, -8, 9.6, 2.4]]) lump(M, [x, w, Z(z)], [r, r * 0.85, 1.3], MOSS, 0.2, 3, 8);
  return M;
};

export const BOSSES = {
  boneBosun: S(60, 64, 56, 6, 5, bones({ coat: '#2c58b8', dark: '#4a2e2a', hat: '#c8303c', eye: '#ff9a2e', trim: GOLD })), cinderbones: S(60, 72, 60, 6, 5, bones({ coat: '#7e1e38', dark: '#2e2030', hat: '#3e2038', eye: '#ffb03a', trim: GOLD, fire: true })),
  pincers: S(72, 58, 44, 6, 5, pincers, { view: 22 }), puffKing: S(64, 66, 54, 6, 5, puffKing), shatterhorn: S(72, 76, 62, 6, 5, shatterhorn),
};
