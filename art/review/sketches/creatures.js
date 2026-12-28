// The cave's creatures (LOOK-13), drawn as rough and as rich as the enemies at sea: slime with bones in it, a pirate's skeleton,
// a drowned captain's ghost. Each model faces the reader (-y); x is to the right and z is up; one unit is one pixel.
// Frames mean what they always did (art/tools/foot.js); web/js/cave-render.js picks them.
import { Mesh, noise, fbm, hash } from './r3.js';
import { mat, limb, ball, dome, glow, dot, GOLD, IRON, BONE, CRYSTAL, creature as S } from './people.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, max, min, abs, floor, sqrt } = Math, INK = glow('#1a1020'), TOOTH = mat('#fff6de', null, { pri: 1.5 });
const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const stare = (M, x, y, z, r, c, edge = '#2a1020') => ball(M, [x, y, z], [r, r * 0.6, r * 1.05], glow(c, edge), 6);
const lump = (M, c, r, m, bump = 0.14, k = 1, n = 10) => M.group().ball(c, r, m, bump, k, n); // a rough ball
const skull = (M, [x, y, z], s, eye) => { ball(M, [x, y, z], [3.4 * s, 3 * s, 3.1 * s], BONE, 9); ball(M, [x, y - 1 * s, z - 2.6 * s], [2.1 * s, 1.9 * s, 1.3 * s], BONE, 7); for (const q of [-1, 1]) stare(M, x + q * 1.4 * s, y - 2.7 * s, z - 0.1 * s, 1.05 * s, '#221028'); if (eye) for (const q of [-1, 1]) dot(M, x + q * 1.4 * s, y - 3.8 * s, z - 0.1 * s, eye); dot(M, x, y - 3.4 * s, z - 1.5 * s, '#3a2038'); };

// ---------- slimes: a heap of goo that runs out at the foot, with what it has swallowed ----------
const slime = (k, f, fire) => {
  const M = new Mesh(), [a, b] = [[1, 1], [1.16, 0.76], [0.84, 1.24]][f], m = fire ? mat('#5a3a44', 'stone') : mat('#3f9e3c', 'skin'), hi = fire ? glow('#ffb03a', '#a03018') : mat('#8ee05a', null, { pri: 1.2 }), X = x => x * a * k, Z = z => z * b * k;
  M.group().surf((u, v) => { const t = u * TAU, q = v * PI / 2, foot = (1 - v) ** 6 * (1.5 + 1 * sin(t * 6 + 1) + 0.5 * sin(t * 3)), r = cos(q) ** 0.62 * (7.6 + 0.9 * (noise(cos(t) * 2 + 5, sin(t) * 2 + 5, 3) - 0.5) * 2) + foot; return [X(cos(t) * r), X(sin(t) * r * 0.8), Z(11.4 * sin(q) ** 0.92 + 0.8 * sin(t * 3 + 2) * v * (1 - v) * 3)]; }, 34, 14, m);
  if (fire) { for (const [x, z, x2, z2] of [[-6.4, 3, -3.6, 6.4], [-3.6, 6.4, -4, 9], [6, 2.6, 4, 5.6], [4, 5.6, 5, 8.4], [0, 1, 0.6, 2.8], [-3.6, 6.4, -0.6, 8]]) limb(M, [[X(x), X(-6.7 * sqrt(max(0.1, 1 - (x / 8.6) ** 2)) - 0.3), Z(z)], [X(x2), X(-6 * sqrt(max(0.1, 1 - (x2 / 8.6) ** 2)) * (1 - z2 / 26) - 0.2), Z(z2)]], 0.75 * k, 0.6 * k, hi, 5); for (const [x, h, w] of [[-4, 4.6, 1.8], [0, 7, 2.4], [4, 4, 1.7]]) { limb(M, [[X(x), 0, Z(9.6)], [X(x) + sin(f * 2 + x), 0, Z(10) + h * k]], w * k, 0.2, glow('#ff8a2a', '#8a2a1c'), 7); limb(M, [[X(x), -1.2, Z(9.6)], [X(x) + sin(f * 2 + x) * 0.6, -1.2, Z(10) + h * 0.55 * k]], w * 0.55 * k, 0.2, glow('#ffe88a', '#ff8a2a'), 6); } }
  else { // light through its back, bubbles, a skull and a coin inside
    for (const [x, y, z, r] of [[-3.6, -3.4, 9.6, 1.9], [-5.8, -4, 7.2, 0.8], [5.2, -3.6, 8.2, 0.9]]) ball(M, [X(x), X(y), Z(z)], [r * k, 0.7 * k, r * 0.7 * k], hi, 6);
    if (k > 0.8) { skull(M, [X(4.4), X(-5.6), Z(2.8)], 0.7); ball(M, [X(-4.6), X(-6), Z(1.6)], [1.4, 0.6, 1.4], GOLD, 7); } else ball(M, [X(2.6), X(-6.4), Z(1.8)], [1, 0.6, 1], GOLD, 7);
  }
  for (const s of [-1, 1]) { const x = X(s * 2.4 - (fire ? 0 : 1)), z = Z(fire ? 5.4 : 6.4), y = X(k < 0.8 ? -7.4 : -6.2); if (fire) stare(M, x, y, z, 1.35 * k, '#fff0a0', '#16301c'); else limb(M, [[x, y, z - 0.9 * k], [x, y, z + 1.1 * k]], 0.8 * k, 0.8 * k, INK, 6); if (fire) dot(M, x, y - 1.6, z - 0.2, '#1a1020'); else dot(M, x - 0.5, y - 1.4, z + 1 * k, '#eaffd0'); }
  if (!fire) limb(M, [[X(-2.6), X(-6.8), Z(3.7)], [X(-1), X(-7), Z(3.2)], [X(0.6), X(-6.8), Z(3.7)]], 0.5 * k, 0.5 * k, INK, 4);
  return M;
};

// ---------- the bat: ragged wings on long fingers, a mane, fangs ----------
const bat = f => {
  const M = new Mesh(), F = mat('#5e3a78', 'fur'), D = mat('#42264e', 'fur'), W = mat('#8a3a5e', 'cloth'), up = [6, -1, -5.4][f], wide = [11.6, 12.4, 6.6][f], h = 7;
  for (const s of [1, -1]) {
    const tip = u => [s * (1.6 + wide * u), 0.6 + u * 1.4, h + 1.8 + up * sin(u * PI * 0.6) + (u > 0.5 ? (0.5 - u) * 2 : 0)];
    M.group().surf((u, v) => { const p = tip(u), drop = (5.6 - 2.6 * u) * (0.72 + 0.28 * abs(cos(u * 3 * PI))); return [p[0], p[1], p[2] - v * drop]; }, 18, 5, W, (u, v) => [u * 3, v * 2]);
    limb(M, arc(6, tip), 0.85, 0.5, D, 6); for (const u of [0.33, 0.66, 0.98]) { const p = tip(u); limb(M, [p, [p[0], p[1] - 0.6, p[2] - (5.4 - 2.6 * u)]], 0.45, 0.3, D, 4); } const c = tip(0.98); limb(M, [c, [c[0] + s * 0.6, c[1] - 0.6, c[2] + 1.8]], 0.5, 0.1, TOOTH, 4);
    limb(M, [[s * 1.6, 0, h + 4], [s * 3.1, 0.4, h + 8.6]], 1.6, 0.2, F, 7); limb(M, [[s * 1.7, -1, h + 4.4], [s * 2.8, -0.6, h + 7.2]], 0.8, 0.1, mat('#d8788a'), 5); limb(M, [[s * 1, 0, h - 3], [s * 1.4, -1, h - 5.2]], 0.55, 0.3, D, 4);
  }
  lump(M, [0, 0.4, h - 0.6], [2.9, 2.4, 3.4], F, 0.12, 2, 9); for (let i = 0; i < 7; i++) { const a = PI + i / 6 * PI; limb(M, [[cos(a) * 2, -1.8, h + 1.4 + sin(a) * 1], [cos(a) * 3.1, -2, h + 0.6 + sin(a) * 2.8]], 0.9, 0.2, mat('#c89a6a', 'fur'), 4); }
  lump(M, [0, -1, h + 3], [2.9, 2.5, 2.5], F, 0.08, 1, 9); ball(M, [0, -3.1, h + 2.2], [1.2, 0.9, 0.9], mat('#a87890'), 6); for (const s of [1, -1]) { stare(M, s * 1.4, -3.2, h + 3.7, 0.8, '#ffd23a', '#7a1a1a'); limb(M, [[s * 0.8, -3.6, h + 1.4], [s * 0.8, -3.8, h - 0.4]], 0.45, 0.1, TOOTH, 4); }
  return M;
};

// ---------- the snake: a cobra with a banded back and a hood ----------
const snake = f => {
  const M = new Mesh(), m = mat('#cf8f2e', 'scale'), band = mat('#5c2c22', 'scale'), belly = mat('#f4e0a0');
  const pts = f < 2 ? arc(34, t => (t < 0.8 ? [-13 + 18 * t, sin(t * 4.2 * PI + f * PI) * 5.4 * (1 - t * 0.35) + 1, 1.4] : [1.4 + (t - 0.8) * 10, sin(0.8 * 4.2 * PI + f * PI) * 3.9 * (1 - (t - 0.8) * 5) + 1 - (t - 0.8) * 5, 1.4 + ((t - 0.8) * 5) ** 0.8 * 8])) : f === 2 ? arc(40, t => (t < 0.8 ? [cos(t * 16.4) * (8.4 - t * 5), sin(t * 16.4) * (7 - t * 4.2) + 1, 1.3 + t * 3.4] : [1.2 - (t - 0.8) * 14, -0.6 + (t - 0.8) * 4, 4 + (t - 0.8) * 42])) : arc(30, t => [-13 + 21 * t, sin(t * 9) * 3.6 * (1 - t) ** 0.7, 1.4 + max(0, t - 0.6) * 12]);
  const thick = t => 0.35 + 1.15 * min(1, t * 2.2); M.group().tube(pts, thick, m, 9); for (let i = 3; i < pts.length - 6; i += 4) M.group().tube([pts[i], pts[i + 1]], () => thick(i / pts.length) + 0.1, band, 9);
  const e = pts.at(-1), y = e[1];
  if (f < 3) { // reared up, the hood spread toward you
    M.group().surf((u, v) => { const a = (u * 2 - 1) * 1.35, w = 5 * sin(min(1, 0.12 + v) * PI * 0.94) ** 0.7; return [e[0] + sin(a) * w, y - 0.6 - cos(a) * 1.5, e[2] - 6.4 + v * 8]; }, 14, 10, m); M.group().surf((u, v) => { const x = u * 2 - 1; return [e[0] + x * (1.5 - v * 0.4), y - 2.5, e[2] - 6 + v * 6]; }, 4, 8, belly); for (const s of [-1, 1]) ball(M, [e[0] + s * 3, y - 1.8, e[2] - 1.6], [0.8, 0.5, 1.1], band, 6);
    ball(M, [e[0], y - 1.8, e[2] + 1.6], [2.5, 2.7, 1.7], m, 9); for (const s of [-1, 1]) stare(M, e[0] + s * 1.5, y - 3.8, e[2] + 2.2, 0.7, '#ff4a24', '#3a1010'); if (f === 2) { ball(M, [e[0], y - 4, e[2] + 0.7], [1.5, 0.8, 0.9], INK, 6); for (const s of [-1, 1]) dot(M, e[0] + s, y - 5.4, e[2] + 0.9, '#fff6de'); } if (f) { dot(M, e[0], y - 5.6, e[2] - 0.4, '#e8323c', e[0], e[2] - 1.8); dot(M, e[0] - 1, y - 5.6, e[2] - 2.6, '#e8323c'); dot(M, e[0] + 1, y - 5.6, e[2] - 2.6, '#e8323c'); }
  } else { // the strike: flat out, jaws wide
    for (const s of [-1, 1]) ball(M, [e[0] - 2.4, y + s * 1.8, e[2] - 0.6], [3, 1.7, 1.2], m, 7); ball(M, [e[0] + 2, y, e[2] + 1.4], [3, 2.2, 1.2], m, 8); ball(M, [e[0] + 1.4, y, e[2] - 1.4], [2.6, 1.8, 0.8], belly, 7); ball(M, [e[0] + 1.4, y - 0.4, e[2]], [2, 1.7, 1], glow('#8a1c30'), 6); stare(M, e[0] + 2, y - 2.1, e[2] + 1.9, 0.7, '#ff4a24', '#3a1010'); limb(M, [[e[0] + 3.8, y - 1.6, e[2] + 0.8], [e[0] + 4, y - 1.7, e[2] - 1.2]], 0.5, 0.1, TOOTH, 4); dot(M, e[0] + 4.4, y - 1, e[2] - 0.2, '#e8323c', e[0] + 7);
  } return M;
};

// ---------- the skeleton: a pirate long dead, in what is left of his clothes; he throws bones ----------
const skeleton = f => {
  const M = new Mesh(), st = f === 1 ? 1 : 0, rag = mat('#7a3048', 'cloth'), pants = mat('#46506e', 'cloth'), old = mat('#d8caa0', 'bone');
  for (const s of [1, -1]) { limb(M, [[s * 2, 0, 9], [s * 2.6, -s * st * 1.8 - 0.4, 5], [s * 2.5, -s * st * 2.2, 1.4]], 1, 0.9, old, 6); ball(M, [s * 2.6, -s * st * 1.8 - 0.6, 5.2], 1.25, BONE, 6); limb(M, [[s * 1.9, 0, 9.4], [s * 2.4, -s * st * 1.2 - 0.2, 6.2]], 2, 2.3, pants, 7); ball(M, [s * 2.9, -s * st * 2.2 - 1.4, 0.9], [1.4, 2.3, 0.9], old, 6); }
  ball(M, [0, 0, 9.4], [3.4, 2.3, 1.7], pants, 8); limb(M, [[-3.2, -1.6, 10.2], [0, -2.6, 10], [3.2, -1.6, 10.2]], 0.8, 0.8, mat('#4a2a22'), 5); ball(M, [0, -3.1, 10], [1.1, 0.6, 1], GOLD, 5);
  ball(M, [0, 1, 14], [3.3, 1.5, 4], mat('#2a1a34'), 8); limb(M, [[0, 0, 9.6], [0, 0.2, 18]], 0.9, 0.8, old, 5); for (const [z, w] of [[11.8, 2.9], [13.8, 3.6], [15.8, 3.7]]) limb(M, [[-w, 0.6, z + 0.4], [-w * 0.6, -1.9, z], [0, -2.3, z - 0.3], [w * 0.6, -1.9, z], [w, 0.6, z + 0.4]], 0.62, 0.62, BONE, 5);
  for (const s of [1, -1]) M.group().surf((u, v) => { const a = -PI / 2 + s * (0.62 + u * 1.7), r = 4.3 + 0.7 * (1 - v); return [cos(a) * r, sin(a) * r * 0.68, 10.4 + v * 7.4 + (v < 0.1 ? 1.5 * sin(u * 9 + s) : 0)]; }, 12, 7, rag);
  for (const s of [1, -1]) { const th = f === 2 && s < 0, A = th ? [[-3.6, 0, 17], [-7.4, 1, 18.6], [-7.6, 0.4, 23]] : [[s * 3.7, 0, 17], [s * 6, 0.4, 13.4], [s * 5.6, -2.2 + s * st * 1.2, 10]]; ball(M, A[0], [1.9, 1.8, 1.6], rag, 6); limb(M, A, 0.95, 0.85, old, 6); ball(M, A[1], 1.2, BONE, 5); const h = A[2]; ball(M, h, 1.4, BONE, 6); if (s < 0) { const d = th ? [[-3, 0], [3, 1.6]] : [[-1.6, -2.6], [1, 3]]; const P = d.map(([x, z]) => [h[0] + x, h[1] - 1.4, h[2] + z + (th ? 1 : 0)]); limb(M, P, 0.8, 0.8, TOOTH, 5); for (const q of P) for (const o of [-0.7, 0.7]) ball(M, [q[0] + o, q[1], q[2] + o * 0.6], 1, TOOTH, 5); } }
  const h = 22.6; ball(M, [0, 0, h], [4.6, 4, 4.2], BONE, 11); ball(M, [0, -2, h - 3.4], [2.9, 2.2, 1.7], BONE, 8); for (const s of [1, -1]) { stare(M, s * 1.9, -3.7, h - 0.7, 1.35, '#241028'); dot(M, s * 1.9, -5.2, h - 0.7, '#ff8a3a'); } dot(M, 0, -4.4, h - 2.2, '#4a2a40'); for (const x of [-1.6, 0, 1.6]) dot(M, x, -4.6, h - 4, '#5a3a44', x, h - 4.8);
  const red = mat('#c8303c', 'cloth'); dome(M, [0, 0.5, h + 1.9], [4.4, 3.8, 2.7], red, 0, 10); M.group().tube(arc(22, t => [cos(t * TAU) * 4.4, 0.3 + sin(t * TAU) * 3.9, h + 2]), 0.6, red, 6); limb(M, [[4.2, 1.4, h + 1.8], [6.4, 1.8, h + 0.2], [6.8, 1.8, h - 2.6]], 0.9, 0.3, red, 6); return M;
};

// ---------- the ghost: a drowned captain, rags for feet, his lantern still lit ----------
const ghost = f => {
  const M = new Mesh(), E = { edge: '#17505c' }, coat = mat('#4fb8ae', 'cloth', E), pale = mat('#a8f2dc', 'cloth', E), hat = mat('#2f7f88', 'cloth', E), b = f ? 1 : 0, w = f ? PI : 0;
  M.group().surf((u, v) => { const a = u * TAU, r = 5.2 + 2.2 * (1 - v) ** 0.8 - (v > 0.9 ? (v - 0.9) * 18 : 0), rag = v < 0.3 ? (0.3 - v) / 0.3 : 0; return [cos(a) * r + rag * sin(a * 2 + w) * 0.6, sin(a) * r * 0.74 + 0.4, 2.8 + 13.4 * v + b - rag * 2.8 * max(0, sin(a * 6 + w))]; }, 42, 14, coat);
  M.group().surf((u, v) => { const x = (u * 2 - 1) * (2 + 0.6 * (1 - v)); return [x, -4.1 - 1.4 * (1 - v), 5.4 + 9.6 * v + b]; }, 5, 6, pale); for (const z of [7.4, 10, 12.6]) ball(M, [2.2, -5.6 + (z - 7) * 0.16, z + b], 0.6, mat('#e8f8b8', null, { pri: 1.5 }), 4);
  for (const s of [1, -1]) { const hnd = s > 0 ? [8.6, -3.4, 11.4 + b] : [-7.6, -3.6, 9.4 + b]; limb(M, [[s * 4.4, 0, 14.4 + b], [s * 7, -1, 12 + b], hnd], 2.1, 1.6, coat, 7); ball(M, hnd, 1.4, pale, 6); }
  { const x = 9.4, y = -4, z = 6.6 + b; limb(M, [[x - 0.4, y, z + 4.4], [x, y, z + 2.4]], 0.4, 0.4, IRON, 4); ball(M, [x, y, z], [1.7, 1.6, 2.1], glow(f ? '#fff6a8' : '#ffe07a', '#4a6a3a'), 7); for (const q of [-2.1, 2.1]) ball(M, [x, y, z + q], [1.8, 1.7, 0.6], IRON, 6); } // the lantern
  limb(M, [[-7.6, -3.8, 9 + b], [-8.2, -3.9, 6 + b], [-7.2, -3.9, 3 + b], [-8.4, -3.9, 0.6 + b]], 0.6, 0.6, mat('#6a9aa8', null, E), 5);
  const h = 19.4 + b; ball(M, [0, -0.6, h], [4.4, 3.8, 4.2], pale, 11); for (const s of [1, -1]) stare(M, s * 1.8, -4.1, h + 0.2, 1.35, '#103040', '#103040'); for (const s of [1, -1]) dot(M, s * 1.8, -5.4, h + 0.2, '#f4ffb0'); for (const x of [-2.6, -1.2, 0.2, 1.6, 2.9]) limb(M, [[x, -3.2, h - 2], [x * 1.1 + sin(x + w) * 0.5, -4, h - 6 + abs(x) * 0.7]], 1.3, 0.3, coat, 5);
  const R = a => 7.2 - 1.3 * cos(3 * (a + PI / 2)), L = a => 1.8 + 1.6 * cos(3 * (a + PI / 2)); M.group().surf((u, v) => { const a = u * TAU; return [cos(a) * R(a) * v, sin(a) * R(a) * v * 0.9, h + 2.4 + L(a) * v * v]; }, 30, 4, hat); M.group().tube(arc(30, t => { const a = t * TAU; return [cos(a) * R(a), sin(a) * R(a) * 0.9, h + 2.4 + L(a)]; }), 0.6, mat('#d8f0a0', null, { ...E, pri: 1.4 }), 5); dome(M, [0, 0.4, h + 2.2], [4.8, 4.2, 5], hat, 0, 9); skull(M, [0, -5.4, h + 4.6], 0.5);
  return M;
};

// ---------- the crystal golem: piled boulders held together by light, crystals out of its back ----------
const ROCK = mat('#76829e', 'stone'), SLATE = mat('#56607c', 'stone'), MOSS = mat('#5f9e3a', 'fur'), SEAM = glow('#7af0ff', '#2a6a90');
const spike = (M, a, b, r) => { limb(M, [a, a.map((v, i) => v + (b[i] - v) * 0.6), b], r, 0.1, CRYSTAL, 5); };
const golem = f => {
  const M = new Mesh(), st = f === 1 ? 1.6 : 0, up = f === 2;
  for (const s of [1, -1]) { lump(M, [s * 4.6, -s * st - 0.6, 2.8], [3.8, 3.9, 3], SLATE, 0.24, 1 + s, 10); lump(M, [s * 4.2, -s * st * 0.5, 6.4], [3, 3, 2.6], ROCK, 0.22, 3 + s, 9); }
  for (const [x, y, z, tx, tz, r] of [[-5, 3, 16, -10, 27, 2.4], [5, 3, 16, 10.6, 26, 2.3], [0, 4, 18, 1, 31, 2.7], [-8, 2, 14, -15, 20, 1.7], [8, 2, 14, 15, 19, 1.6]]) spike(M, [x, y, z], [tx, y + 1.6, tz], r);
  lump(M, [0, 0, 12], [8.8, 6.2, 6.6], ROCK, 0.26, 2, 14); lump(M, [0, -2.6, 8.6], [5.6, 4, 3.6], SLATE, 0.22, 6, 10);
  for (const s of [1, -1]) { lump(M, [s * 8.6, 0, 16.4], [4.2, 3.9, 3.7], SLATE, 0.24, 8 + s, 10); const e = up ? [s * 12.4, -0.6, 20] : [s * 12, -0.6, 11.4], h = up ? [s * 11.6, -1.6, 26.4] : [s * 12.6, -2, 5.6 + s * st * 0.6]; lump(M, e, [3, 2.9, 3.2], ROCK, 0.2, 5 + s, 9); lump(M, h, [4.6, 4.2, 4.4], ROCK, 0.24, 11 + s, 11); for (const q of [-1.6, 0.2, 2]) limb(M, [[h[0] + q, h[1] - 3.4, h[2] + 0.6], [h[0] + q, h[1] - 3.8, h[2] - 2]], 1.1, 0.9, SLATE, 5); }
  lump(M, [0, -2.4, 20], [5, 4.4, 4], ROCK, 0.16, 4, 11); lump(M, [0, -5, 21.8], [4.8, 2, 1.4], SLATE, 0.16, 7, 8); for (const s of [1, -1]) stare(M, s * 2, -6.4, 19.8, 1.05, '#9af6ff', '#1c4a78'); limb(M, [[-2.2, -6.3, 17.6], [0, -6.8, 17.2], [2.2, -6.3, 17.6]], 0.5, 0.5, INK, 4);
  for (const P of [[[-6.4, -5, 14], [-3, -6.4, 12.4], [-1.6, -6.6, 13.6]], [[1.4, -6.6, 13], [4, -6, 15], [6.2, -4.8, 13.4]], [[-1, -6.9, 10], [1.2, -7, 7.6]]]) limb(M, P, 0.55, 0.55, SEAM, 4); spike(M, [0, -5, 13], [0, -8.2, 14.4], 1.9);
  for (const [x, y, z, r] of [[-8.6, -1.6, 19.6, 2.8], [3.4, -2.4, 23.4, 2], [8.4, -2, 19.4, 1.8], [-4.6, -4.4, 5, 1.6]]) lump(M, [x, y, z], [r, r * 0.9, 1], MOSS, 0.2, 3, 7); return M;
};

// ---------- the crab: a rough shell with barnacles and spines, one claw far larger than the other ----------
const caveCrab = f => {
  const M = new Mesh(), t = f ? 1 : -1, C = mat('#c83a30', 'stone'), D = mat('#8e2430', 'stone'), P = mat('#f0c090');
  for (const s of [1, -1]) for (const i of [0, 1, 2, 3]) { const y = i * 1.9 - 2.2, l = t * (i % 2 ? 1 : -1) * s; limb(M, [[s * 5, y, 4.6], [s * (9 - i * 0.3), y - 0.6 + l * 0.5, 6.4], [s * (11.4 - i * 0.9), y - 1.4 + l * 1.4, 0.4]], 1.15, 0.25, i % 2 ? C : D, 6); }
  M.group().surf((u, v) => { const a = u * TAU, q = v * PI / 2, r = cos(q) ** 0.7; return [cos(a) * r * 7.6 * (1 + 0.05 * cos(a * 8)), sin(a) * r * 5, 3.8 + sin(q) * 4.6 + 0.8 * (fbm(cos(a) * r * 2 + 4, sin(a) * r * 2 + 4, 2) - 0.5)]; }, 30, 10, C); ball(M, [0, -1, 3.6], [6.4, 4.6, 1.9], P, 9);
  for (let i = 0; i < 7; i++) { const a = -PI + i / 6 * PI; limb(M, [[cos(a) * 7, sin(a) * 4.6, 4.6], [cos(a) * 8.8, sin(a) * 5.8, 5.2]], 0.8, 0.1, P, 4); } for (const [x, y, z] of [[-3, -1, 8], [1.6, 0.6, 8.6], [3.8, -1.4, 7.4], [-0.6, -2.4, 7.6]]) { limb(M, [[x, y, z - 0.6], [x, y, z + 0.8]], 1.3, 0.7, mat('#c8ccd2', 'stone'), 6); dot(M, x, y - 1, z + 1, '#3a3450'); }
  for (const [s, k] of [[-1, 1.35], [1, 0.95]]) { const o = s * t * 0.5; limb(M, [[s * 5.6, -2, 5], [s * 9, -4, 6]], 1.5 * k, 1.3 * k, C, 7); const c = [s * 10.4, -5, 7.4 + o]; lump(M, c, [2.9 * k, 2.2 * k, 2.8 * k], C, 0.14, 3, 9); for (const [q, r] of [[-1, 1.3], [1, 0.95]]) limb(M, [[c[0] + q * 1.4 * k, c[1] - 0.2, c[2] + 1.4 * k], [c[0] + q * 2.4 * k, c[1] - 0.3, c[2] + 3.8 * k], [c[0] + q * 0.7 * k, c[1] - 0.4, c[2] + 5.4 * k]], r * k, 0.2, q < 0 ? C : D, 6); for (const q of [-0.4, 0.6]) dot(M, c[0] + q, c[1] - 3, c[2] + 2.6 * k, '#fff0d0'); }
  for (const s of [1, -1]) { limb(M, [[s * 1.8, -3.8, 6], [s * 2.2, -4.6, 9]], 0.6, 0.5, D, 5); stare(M, s * 2.2, -4.8, 9.8, 1.15, '#ffe45a', '#3a1010'); dot(M, s * 2.2, -6, 9.6, '#1a1020'); } for (const x of [-1.4, 0, 1.4]) limb(M, [[x, -5, 4.6], [x * 1.2, -5.8, 3]], 0.5, 0.3, D, 4); return M;
};

// ---------- the puffcap: a warty old mushroom with gills, a ragged skirt, roots, and young ones at its foot ----------
const puffcap = f => {
  const M = new Mesh(), k = f ? 1.16 : 1, stem = mat('#d8c8a0', 'bone'), cap = mat('#a83248', 'skin'), gill = mat('#e8b0a0'), wart = mat('#f4e4b8', 'stone');
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3; limb(M, [[cos(a) * 3, sin(a) * 2.6, 1.8], [cos(a) * 6 + sin(i * 3), sin(a) * 5, 0.3]], 1.4, 0.3, stem, 5); }
  M.group().surf((u, v) => { const a = u * TAU, r = 4.6 - 1.3 * sin(v * PI * 0.8) + 0.3 * sin(a * 7); return [cos(a) * r, sin(a) * r * 0.9, 10.6 * v]; }, 28, 8, stem); M.group().surf((u, v) => { const a = u * TAU, r = 3.6 + v * 2.6; return [cos(a) * r, sin(a) * r * 0.9, 9.4 - v * (2 + 0.9 * sin(a * 8))]; }, 32, 3, mat('#f0e4c4', 'cloth'));
  const z = 10.4, R = 9.8 * k, H = 9.2 * k, C = (a, q) => { const r = cos(q) ** 0.8 * R * (1 + 0.05 * sin(a * 5 + 1)); return [cos(a) * r + sin(q) * 0.8, sin(a) * r * 0.86, z + sin(q) * H + (q < 0.12 ? -0.9 - 0.6 * sin(a * 5) : 0)]; };
  M.group().surf((u, v) => C(u * TAU, v * PI / 2), 34, 12, cap); M.group().surf((u, v) => { const a = u * TAU, r = R * (1 - v * 0.68); return [cos(a) * r, sin(a) * r * 0.86, z - 0.5 + v * 0.8 + (floor(u * 40) % 2) * 0.5]; }, 40, 3, gill);
  for (const [a, q, r] of [[-1.9, 0.5, 1.7], [-1.1, 0.75, 2], [-0.4, 0.4, 1.4], [-2.6, 0.8, 1.3], [-1.5, 1.2, 1.5], [-2.8, 0.25, 1.1], [-1.35, 0.2, 1.1], [0.2, 0.9, 1.4]]) lump(M, C(a, q), [r, r * 0.8, r * 0.75], wart, 0.3, r * 3, 7);
  for (const s of [1, -1]) { stare(M, s * 1.9, -3.6, 5.6, 1.1, f ? '#ffe45a' : '#2a1428'); if (!f) dot(M, s * 1.9, -5, 6, '#ffd23a'); limb(M, [[s * 0.7, -4, 6.6], [s * 3.2, -3.4, 7.6]], 0.5, 0.5, mat('#8a7450'), 4); } ball(M, [0, -3.9, 2.9], f ? [1.7, 0.7, 1.4] : [1.5, 0.6, 0.6], INK, 6);
  for (const [x, y, s] of [[-7, -2.6, 0.9], [6.6, -3.4, 0.7], [8.4, -0.6, 0.55]]) { limb(M, [[x, y, 0], [x, y, 3.6 * s]], 1.1 * s, 0.9 * s, stem, 6); dome(M, [x, y, 3.2 * s], [3 * s, 2.8 * s, 2.8 * s], cap, 0, 8); ball(M, [x - 0.6 * s, y - 2 * s, 4.8 * s], 0.7 * s, wart, 5); }
  if (f) for (let i = 0; i < 9; i++) { const a = PI * (0.05 + i / 8 * 0.9); ball(M, [cos(a) * (R + 2.6), -2, z + 1 + sin(a) * (H + 2)], 0.6 + hash(i, 3) * 0.6, glow('#e8f08a', '#6a7a2a'), 5); } return M;
};

// ---------- the monkey: a thieving ship's monkey in a vest and a red scarf, with an ear-ring; sitting, running, running with its loot ----------
const monkey = f => {
  const M = new Mesh(), F = mat('#7a4a2c', 'fur'), S = mat('#e0a878', 'skin'), vest = mat('#2f6a9e', 'cloth'), red = mat('#d8303c', 'cloth'), bag = mat('#c8a060', 'cloth'), run = f && (f - 1) % 2, loot = f > 2;
  const head = (x, y, z) => { for (const s of [1, -1]) { ball(M, [x + s * 4.1, y + 0.6, z], [1.8, 1, 1.9], F, 7); ball(M, [x + s * 4.1, y - 0.2, z], [1.1, 0.6, 1.2], S, 6); } limb(M, [[x + 4.6, y - 0.6, z - 1.6], [x + 4.6, y - 0.6, z - 2.6]], 0.6, 0.6, GOLD, 5); lump(M, [x, y, z], [3.9, 3.5, 3.6], F, 0.08, 2, 10); ball(M, [x, y - 2.4, z - 1.6], [2.6, 1.8, 1.9], S, 8); for (const s of [1, -1]) { ball(M, [x + s * 1.5, y - 2.8, z + 0.5], [1.6, 0.9, 1.5], S, 7); stare(M, x + s * 1.4, y - 3.7, z + 0.4, 0.75, '#1a1020'); dot(M, x + s * 1.4 - 0.4, y - 4.8, z + 0.9, '#ffffff'); } limb(M, [[x - 1.7, y - 4, z - 1.8], [x, y - 4.4, z - 2.5], [x + 1.7, y - 4, z - 1.8]], 0.4, 0.4, INK, 4); dome(M, [x, y + 0.2, z + 1.4], [4.1, 3.7, 3.1], red, 0, 9); M.group().tube(arc(18, t => [x + cos(t * TAU) * 4.1, y + 0.2 + sin(t * TAU) * 3.7, z + 1.7]), 0.65, red, 5); limb(M, [[x - 3.8, y + 1, z + 1.6], [x - 6, y + 1.2, z + 0.4], [x - 6.4, y + 1.2, z - 1.8]], 1, 0.3, red, 5); };
  if (!f) {
    limb(M, [[2, 3, 1.4], [6.8, 2.4, 1.6], [9, 1.6, 5.4], [7.6, 1, 9], [9.4, 1, 10.6]], 0.95, 0.6, F, 6); lump(M, [0, 1, 5.4], [4.2, 3.6, 5.2], F, 0.12, 3, 10); ball(M, [0, -2, 4.8], [2.6, 1.4, 3], S, 7); for (const s of [1, -1]) { M.group().surf((u, v) => { const a = -PI / 2 + s * (0.6 + u * 1.7), r = 4.6 - v * 0.7; return [cos(a) * r, 1 + sin(a) * r * 0.86, 3.4 + v * 6.4]; }, 10, 5, vest); limb(M, [[s * 2.8, 0.4, 2.6], [s * 5, -2.4, 3.8], [s * 4, -3.8, 0.9]], 1.6, 1.1, F, 7); ball(M, [s * 4.2, -4.8, 0.9], [1.3, 1.9, 0.9], S, 6); limb(M, [[s * 3.8, 0.4, 9], [s * 5.6, -1.6, 6.4], [s * 2, -4.2, 5.6]], 1.3, 1, F, 6); ball(M, [s * 1.4, -4.6, 5.6], 1.2, S, 5); } ball(M, [0, -5.6, 6], [1.6, 0.8, 1.6], GOLD, 7); head(0, -0.8, 13.4);
  } else {
    limb(M, [[-5.4, 0.6, 8], [-9, 0.8, 9.6], [-10.4, 0.8, 13.4], [-8, 0.8, 15], [-6.8, 0.8, 13.4]], 0.95, 0.6, F, 6); M.group().surf((u, v) => { const a = v * TAU, r = 2.9 + sin(u * PI) * 0.9; return [-6 + u * 11, cos(a) * r * 0.9 + 0.4, 6.8 + u * 1 + sin(a) * r]; }, 12, 14, F); M.group().surf((u, v) => { const a = v * TAU, r = 3.4 + sin(u * PI) * 0.8; return [-2.6 + u * 6.4, cos(a) * r * 0.9 + 0.4, 7.2 + u * 0.6 + sin(a) * r]; }, 8, 14, vest);
    for (const [x, y, q] of [[4, -2.2, 1], [3.4, 2, -1], [-4.6, -2.2, -1], [-5, 2, 1]]) { const d = q * (run ? -1.6 : 3.4); limb(M, [[x, y, 6], [x + d * 0.5 + 0.6, y, 3.2], [x + d, y, 1]], 1.5, 1, F, 6); ball(M, [x + d + 0.7, y - 0.3, 0.8], [1.5, 1, 0.8], S, 5); }
    if (loot) { lump(M, [-2.4, 0, 12.4], [4, 3.4, 3.6], bag, 0.12, 4, 10); limb(M, [[-1.6, -0.2, 15.4], [-1, -0.2, 17.4]], 1.1, 2, bag, 7); limb(M, [[-2.8, -0.4, 15.6], [-0.4, -0.4, 15.6]], 0.7, 0.7, red, 5); for (const [x, z] of [[-3.6, 12.6], [-1.4, 11.4]]) ball(M, [x, -3.3, z], [1, 0.5, 1], GOLD, 6); limb(M, [[2, -1.4, 10], [0, -2.4, 14]], 1, 0.9, F, 5); } head(7.4, -0.8, 10.8);
  } return M;
};
const T = { view: 26 }; // seen a little more from above, as the enemies at sea are
export const COMMON = {
  slime: S(32, 30, 22, 3, 1, f => slime(1, f), T), fireSlime: S(32, 32, 24, 3, 1, f => slime(1, f, true), T), slimelet: S(22, 20, 14, 3, 1, f => slime(0.62, f), T), bat: S(34, 28, 20, 3, 10, bat), snake: S(40, 34, 24, 4, 6, snake, { view: 34 }), skeleton: S(28, 38, 32, 3, 5, skeleton), ghost: S(30, 40, 33, 2, 3, ghost),
  golem: S(44, 48, 40, 3, 4, golem), caveCrab: S(36, 28, 20, 2, 8, caveCrab, T), puffcap: S(34, 38, 28, 2, 1, puffcap), monkey: S(34, 32, 26, 5, 10, monkey),
};
