// The people and the cave's creatures in the look of the Green island (LOOK-9): small round figures, lit like the ships
// and the enemies. Each model faces the reader (-y); x is to the right and z is up; one unit is one pixel.
// The frames are in the order the game has always used (art/tools/foot.js), so only the drawing changes.
import { Mesh, turned, render, noise, fbm, hash, hex, Pic } from './r3.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, SUN = [-1, -0.75, 1.35];
const mixH = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const cool = h => { const [r, , b] = hex(h); return b >= r - 2; };
const ramp = base => [0.72, 0.52, 0.32, 0.14].map(t => mixH(base, '#2c1038', t)).concat([0, 0.14, 0.32].map(t => mixH(base, cool(base) ? '#e4f2ff' : '#fff0b8', t)));
const TEX = {
  skin: (u, v) => (fbm(u * 6, v * 6, 5) - 0.5) * 0.14, cloth: (u, v) => (noise(u * 7, v * 5, 3) - 0.5) * 0.2, strand: u => sin(u * 40) * 0.1, wood: (u, v) => (Math.floor(v * 5) % 2 ? -0.07 : 0.05) + (hash(u * 6, v * 5) - 0.5) * 0.12,
  fur: (u, v) => (hash(u * 26, v * 18) - 0.5) * 0.26, stone: (u, v) => (fbm(u * 9, v * 8, 4) - 0.5) * 0.6, bone: (u, v) => (noise(u * 9, v * 9, 6) - 0.5) * 0.2, scale: (u, v) => ((u * 16 + (Math.floor(v * 12) % 2) * 0.5) % 1 < 0.3 ? -0.14 : 0.04), soft: (u, v) => 0.1 - v * 0.04,
};
const MATS = {};
const mat = (c, tex, o = {}) => { const k = `${c}${tex || ''}${JSON.stringify(o)}`; MATS[k] ||= { ramp: o.glow ? [c] : ramp(c), edge: o.edge || (o.glow ? '#1a1020' : '#2a1230'), glow: o.glow, pri: o.pri || 1, thru: o.thru || 0, tex: TEX[tex] }; return k; };
const glow = (c, edge) => mat(c, null, { glow: true, edge, pri: 1.6 });
const GOLD = mat('#f2b22e', null, { pri: 1.7 }), IRON = mat('#7f8ca8', null, { pri: 1.3 }), BONE = mat('#f2e8cc', 'bone'), CRYSTAL = mat('#5cd0f0', null, { pri: 1.3 });
const dot = (M, x, y, z, c, x2 = x, z2 = z) => M.ropes.push({ a: [x, y, z], b: [x2, y, z2], c });
const limb = (M, pts, r0, r1, m, s = 7) => M.group().tube(pts, t => r0 + (r1 - r0) * t, m, s);
const ball = (M, c, r, m, n = 8) => M.group().ball(c, r, m, 0, 0, n);
const dome = (M, c, r, m, from = 0, n = 10) => M.group().surf((u, v) => { const a = u * 2 * PI, b = (from + (1 - from) * v) * PI / 2; return [c[0] + cos(a) * cos(b) * r[0], c[1] + sin(a) * cos(b) * r[1], c[2] + sin(b) * r[2]]; }, n * 2, n, m);
const disc = (M, z, f, m, n = 24, sag = () => 0) => M.group().surf((u, v) => { const a = u * 2 * PI, r = f(a) * v; return [cos(a) * r, sin(a) * r, z + sag(a) * v * v]; }, n, 4, m, (u, v) => [u, v]);

// ---------- people ----------
const SKIN = '#eeb088', TAN = '#c98a5c', DEEP = '#8e5a3c';
export const LOOKS = {
  pirate: { skin: SKIN, coat: '#2f62d8', vest: '#f4eee0', tie: '#cf2f3e', legs: '#e4d6b8', hat: 'tricorn', hatC: '#7a4a2a', trim: '#f2b22e', hair: '#8a4a28', beard: 'short' },
  polly: { skin: DEEP, coat: '#2f9a50', vest: '#f4eee0', tie: '#f2b22e', legs: '#6b4a34', hat: 'scarf', hatC: '#2f9a50', hair: '#3a2030', long: true, parrot: true },
  nell: { skin: SKIN, coat: '#3a6ce0', vest: '#f4eee0', legs: '#f4eee0', hat: 'scarf', hatC: '#f4f1ee', spots: '#3a6ce0', hair: '#34283c', long: true },
  gus: { skin: TAN, coat: '#efe0bc', vest: '#efe0bc', legs: '#4a4660', hat: 'tricorn', hatC: '#34324c', trim: '#8a90a8', hair: '#2b2436', beard: 'full', stout: 1.12 },
  penny: { skin: SKIN, coat: '#cf2f3e', vest: '#f4eee0', tie: '#f2b22e', legs: '#e4d6b8', hat: 'tricorn', hatC: '#e09a28', trim: '#fff0b8', hair: '#a8582c', long: true },
  jo: { skin: TAN, coat: '#c22c44', vest: '#f2cf6a', legs: '#4a3448', hat: 'tricorn', hatC: '#b82840', trim: '#fff0b8', hair: '#f0c050', long: true },
  ironbeard: { skin: SKIN, coat: '#6a7690', vest: '#3f4a64', legs: '#3f4a64', hat: 'helm', hatC: '#93a0ba', trim: '#f2b22e', hair: '#d8dce6', beard: 'long', stout: 1.12 },
  gunner: { skin: SKIN, coat: '#a8743c', vest: '#e8d8b0', legs: '#34509c', hat: 'scarf', hatC: '#cf2f3e', hair: '#f2f0f6', beard: 'long', stout: 1.1 },
  boarder: { skin: SKIN, coat: '#f4f1ee', stripes: '#3a6ce0', vest: null, legs: '#4a3a5a', hat: 'scarf', hatC: '#2f62d8', hair: '#8a4a28', beard: 'short', bare: true },
};
// step: -1, 0, 1 (which foot is forward); arms: extra lift of the right and the left hand
export function person(o, { step = 0, bob = 0, armR = 0, armL = 0, blink = false } = {}) {
  const M = new Mesh(), k = o.stout || 1, skin = mat(o.skin, 'skin'), coat = mat(o.coat, 'cloth'), hair = mat(o.hair, 'strand'), boot = mat('#5a3424'), legs = mat(o.legs, 'cloth'), z = bob;
  for (const s of [1, -1]) { const f = s * step * 1.9; limb(M, [[s * 2.2 * k, 0.2, 5.6 + z], [s * 2.3 * k, -f * 0.6, 3 + Math.max(0, f) * 0.3]], 1.7, 1.45, legs); limb(M, [[s * 2.3 * k, -f * 0.6, 3.4 + Math.max(0, f) * 0.3], [s * 2.4 * k, -f, 1.2 + Math.max(0, f) * 0.35]], 1.6, 1.5, boot); ball(M, [s * 2.5 * k, -f - 0.8, 1 + Math.max(0, f) * 0.35], [1.6, 2, 1.1], boot, 6); }
  // the coat: a bell from the shoulders to the knees, open at the front over the shirt
  M.group().surf((u, v) => { const a = u * 2 * PI, r = (3.4 + 1.7 * (1 - v) ** 1.2) * (v > 0.86 ? 1 - (v - 0.86) * 3 : 1); return [cos(a) * r * k, sin(a) * r * 0.76, 4.4 + 7.8 * v + z]; }, 20, 8, coat);
  if (o.stripes) for (const q of [6.2, 8.2, 10.2]) M.group().tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 2 * PI, r = 3.4 + 1.7 * (1 - (q - 4.4) / 7.8) ** 1.2 + 0.1; return [cos(a) * r * k, sin(a) * r * 0.76, q + z]; }), 0.42, mat(o.stripes), 4);
  if (o.vest) { M.group().surf((u, v) => { const x = (u * 2 - 1) * (1.5 + 0.5 * v), r = 3.55 + 1.7 * (1 - v) ** 1.2; return [x * k, -r * 0.78 * Math.sqrt(Math.max(0, 1 - (x / r) ** 2)) - 0.1, 5 + 7 * v + z]; }, 5, 6, mat(o.vest)); }
  M.group().tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 2 * PI; return [cos(a) * 4.6 * k, sin(a) * 3.6, 6.9 + z]; }), 0.6, mat('#4a2a22'), 5); ball(M, [0, -3.8, 6.9 + z], [1, 0.6, 0.9], GOLD, 5);
  if (o.tie) limb(M, [[0, -3.1, 11.4 + z], [0, -3.7, 9.4 + z]], 0.9, 0.7, mat(o.tie), 5);
  for (const [s, up] of [[1, armR], [-1, armL]]) { const f = -s * step * 1.6, el = [s * 5.4 * k, f * 0.5, 9 + up * 0.5 + z], ha = [s * (5.6 + up * 0.12) * k, f - 1, 6.6 + up + z]; limb(M, [[s * 3.5 * k, 0, 11.2 + z], el, [ha[0], ha[1] + 0.3, ha[2] + 0.8]], 1.55, 1.35, o.bare ? skin : coat, 7); ball(M, ha, 1.35, skin, 6); }
  const h = 15.4 + z; ball(M, [0, -0.2, h], [3.9, 3.5, 3.7], skin, 10); ball(M, [0, -3.7, h - 0.5], [0.8, 0.7, 0.7], skin, 5); // head and nose
  ball(M, [0, 1.1, h + 0.5], [4.1, 3.3, 3.8], hair, 9); if (o.long) { for (const s of [1, -1]) limb(M, [[s * 3.3, 0.6, h], [s * 3.9, 0.6, h - 4], [s * 3.3, 0.2, h - 6]], 1.4, 0.9, hair, 6); limb(M, [[0, 2.8, h], [0, 3.4, h - 6.4]], 3, 1.8, hair, 7); }
  if (o.beard) { const L = { short: 1.3, full: 2, long: 4.4 }[o.beard]; M.group().surf((u, v) => { const a = PI + u * PI, r = 4 * (1 - v * (o.beard === 'long' ? 0.75 : 0.45)); return [cos(a) * r, sin(a) * (3.75 - v * 0.5), h - 1.4 - v * (1.4 + L)]; }, 14, 6, hair); ball(M, [0, -3.7, h - 1.7], [2, 0.6, 0.6], hair, 5); }
  for (const s of [1, -1]) { const x = s * 1.8; dot(M, x, -4.4, h - 0.2, '#1a1020', x, h + (blink ? -0.2 : 0.9)); } if (!o.beard) dot(M, -0.6, -4.4, h - 2.2, '#b0504a', 0.6);
  const H = mat(o.hatC, 'cloth'), trim = o.trim && mat(o.trim, null, { pri: 1.5 });
  if (o.hat === 'tricorn') { const R = a => 6 - 1.1 * cos(3 * (a + PI / 2)), S = a => 1.5 + 1.3 * cos(3 * (a + PI / 2)); disc(M, h + 1.9, R, H, 30, S); M.group().tube(Array.from({ length: 31 }, (_, i) => { const a = i / 30 * 2 * PI; return [cos(a) * R(a), sin(a) * R(a), h + 1.9 + S(a)]; }), 0.48, trim, 5); dome(M, [0, 0.4, h + 1.8], [4.1, 3.7, 4.6], H, 0, 8); ball(M, [0, -4.9, h + 3.4], 0.8, trim, 5); }
  if (o.hat === 'scarf') { dome(M, [0, 0.1, h + 1.6], [4.4, 4, 3.6], H, 0, 8); M.group().tube(Array.from({ length: 21 }, (_, i) => { const a = i / 20 * 2 * PI; return [cos(a) * 4.3, 0.1 + sin(a) * 3.9, h + 2.1]; }), 0.7, H, 5); limb(M, [[3.8, 1.4, h + 1.4], [5.8, 1.8, h - 0.4], [6, 1.8, h - 2.4]], 0.9, 0.5, H, 5); if (o.spots) for (const [x, y, q] of [[-2, -3, 2.6], [1, -3.4, 2.4], [0, -2, 4], [3, -1.6, 3.2], [-3, 1, 3.2]]) ball(M, [x, y - 0.5, h + q + 0.6], 0.7, mat(o.spots, null, { pri: 1.6 }), 4); }
  if (o.hat === 'helm') { dome(M, [0, 0.1, h + 1.6], [4.5, 4.1, 4.4], mat(o.hatC, null, { pri: 1.2 }), 0, 9); M.group().tube(Array.from({ length: 21 }, (_, i) => { const a = i / 20 * 2 * PI; return [cos(a) * 4.6, 0.1 + sin(a) * 4.2, h + 2]; }), 0.75, trim, 5); for (const s of [1, -1]) limb(M, [[s * 4.2, 0, h + 2.4], [s * 6.2, -0.2, h + 3.4], [s * 6.6, -0.4, h + 6]], 1.1, 0.3, BONE, 6); }
  if (o.parrot) { ball(M, [5.2, 0.2, 14 + z], [1.5, 1.4, 2.3], mat('#e8323c'), 6); limb(M, [[5.6, 0.8, 13 + z], [6.4, 1.6, 9.8 + z]], 0.9, 0.4, mat('#3a6ce0'), 5); ball(M, [5, -0.8, 15.6 + z], 0.7, GOLD, 5); }
  return M;
}
const WALK = [{}, { step: 1, bob: 0.4 }, {}, { step: -1, bob: 0.4 }];
const trader = f => { // hooded, behind a rug with things to sell, a lantern in one hand
  const M = new Mesh(), cloak = mat('#2f8a4c', 'cloth'), b = f ? 0.3 : 0; M.group().box(-12.4, 12.4, -7, 3.4, 0, 0.7, mat('#b8304a', 'cloth')); for (let x = -11.4; x <= 11.6; x += 2.3) limb(M, [[x, -7, 0.6], [x, -8.2, 0.3]], 0.45, 0.4, GOLD, 4); for (const x of [-8, 8]) limb(M, [[x, -6.8, 0.8], [x, 3.2, 0.8]], 0.4, 0.4, GOLD, 4);
  M.group().surf((u, v) => { const a = u * 2 * PI, r = 7.6 - 3.2 * v ** 0.8; return [cos(a) * r, sin(a) * r * 0.75 + 1.2, 0.6 + 13 * v + b]; }, 22, 9, cloak); M.group().surf((u, v) => { const a = u * 2 * PI, r = 5.2 * (1 - v) ** 0.62 + 0.1; return [cos(a) * r, sin(a) * r * 0.92 + 0.8 + v * 1.4, 12.4 + 9.6 * v + b]; }, 22, 9, cloak);
  ball(M, [0, -2.5, 14.6 + b], [3.1, 2, 3], mat('#241a30'), 8); ball(M, [0, -3.7, 13.4 + b], [2, 1, 1.1], mat(TAN, 'skin'), 6); for (const s of [1, -1]) M.group().ball([s * 1.3, -4.5, 15.2 + b], [0.62, 0.3, 0.62], glow('#ffe066'), 0, 0, 5);
  limb(M, [[4, 0, 10.6 + b], [7.6, -1.6, 9.6 + b], [9.4, -2, 11.4 + b]], 1.7, 1.2, cloak, 7); ball(M, [9.8, -2.2, 12 + b], 1.2, mat(TAN, 'skin'), 5); limb(M, [[10, -2.4, 12], [10, -2.4, 10]], 0.4, 0.4, IRON, 4); ball(M, [10, -2.4, 7.9], [1.6, 1.6, 2.1], glow(f ? '#ffe58a' : '#ffd058', '#8a4a18'), 7); for (const q of [5.6, 10.2]) ball(M, [10, -2.4, q], [1.7, 1.7, 0.6], GOLD, 6);
  limb(M, [[-4, 0, 10], [-5.8, -2.8, 6.4]], 1.7, 1.3, cloak, 6); ball(M, [-5.8, -3.6, 5.6], 1.2, mat(TAN, 'skin'), 5); limb(M, [[-6.8, -5.4, 1.2], [-6.8, -5.4, 4.4]], 1.3, 0.7, mat('#58c060', null, { pri: 1.4 }), 6); ball(M, [-6.8, -5.4, 5], 0.6, mat('#8a5a34'), 4); ball(M, [-2.4, -5.8, 1.8], [1.6, 1, 1.2], GOLD, 6); limb(M, [[1, -6, 1.2], [4.4, -5, 1.4]], 0.7, 0.4, IRON, 5); ball(M, [6.4, -5.4, 2], 1.3, CRYSTAL, 4); return M;
};
const gunner = f => { // Old Gunner and his cannon
  const M = new Mesh(); M.add(person(LOOKS.gunner, { bob: f ? 0.3 : 0, armR: 1.6 }), p => [p[0] - 7, p[1], p[2]]);
  const wood = mat('#a8602c', 'wood'); M.group().box(3.4, 12, -3.4, 2.8, 2, 4.4, wood); for (const x of [4.6, 10.6]) for (const y of [-4, 3.2]) M.group().surf((u, v) => { const a = u * 2 * PI; return [x + cos(a) * 1.9 * v, y, 1.9 + sin(a) * 1.9 * v]; }, 12, 2, mat('#6b3a26')); for (const x of [4.6, 10.6]) M.group().tube([[x, -4.2, 1.9], [x, -3.2, 1.9]], 1.9, mat('#6b3a26'), 9);
  limb(M, [[2, -0.4, 6.2], [6, -0.4, 6.4], [14.6, -0.4, 7]], 2.6, 1.9, IRON, 9); limb(M, [[13.6, -0.4, 7], [15.2, -0.4, 7.05]], 2.4, 2.4, IRON, 9); limb(M, [[6.4, -0.4, 6.45], [7.2, -0.4, 6.5]], 2.75, 2.75, GOLD, 9); ball(M, [1.2, -0.4, 6.1], 1.1, IRON, 5); return M;
};
// the ship's cat, a calico: black, orange and white. dir: 'south' | 'east' | 'north' | 'sit'
const BLACK = mat('#4a3e58', 'fur'), ORANGE = mat('#e08a34', 'fur'), WHITE = mat('#f8f2e8');
const cat = (dir, f) => {
  const M = new Mesh(), sit = dir === 'sit', st = sit ? 0 : [0, 1, 0, -1][f], w = sin(f * 1.6);
  if (sit) { ball(M, [0, 1.4, 3.8], [3.2, 3, 4], BLACK, 8); ball(M, [0.9, 0.2, 5], [2.3, 2.2, 2.4], ORANGE, 7); ball(M, [0, -1.3, 4.2], [1.6, 1.2, 2.6], WHITE, 6); for (const s of [1, -1]) { limb(M, [[s * 1.3, -1.4, 4], [s * 1.4, -2.2, 0.9]], 0.95, 0.8, WHITE, 5); } limb(M, [[2, 2.6, 1.2], [5, 1.2, 1.4], [6.2, 0.4, 3 + f]], 1, 0.7, BLACK, 6); }
  else { for (const [x, y, q] of [[1.5, -2.6, 1], [-1.5, -2.6, -1], [1.5, 2.8, -1], [-1.5, 2.8, 1]]) { limb(M, [[x, y, 3.4], [x, y - q * st * 1.3, 1]], 0.95, 0.8, x * y < 0 ? BLACK : ORANGE, 5); ball(M, [x, y - q * st * 1.3 - 0.3, 0.7], [0.9, 1.1, 0.7], WHITE, 5); } ball(M, [0, 0.2, 4.6], [2.5, 4.6, 2.3], BLACK, 9); ball(M, [0.8, 1.6, 5.3], [1.9, 2, 1.8], ORANGE, 6); ball(M, [0, -2.4, 4], [1.7, 2, 1.9], WHITE, 6); limb(M, [[0, 4.4, 5], [0.3 + w * 0.5, 6.6, 7.4], [w, 6.8, 11]], 1, 0.7, BLACK, 6); ball(M, [w, 6.8, 11], 0.9, ORANGE, 5); }
  const y = sit ? -1 : -4.6, z = sit ? 10 : 9; ball(M, [0, y, z], [3.8, 3, 3.2], BLACK, 9); ball(M, [2.1, y - 0.7, z + 0.7], [1.9, 2.4, 2.4], ORANGE, 7); ball(M, [0, y - 1.9, z - 1.1], [1.7, 1.4, 1.3], WHITE, 6);
  for (const s of [1, -1]) { limb(M, [[s * 2.1, y, z + 1.6], [s * 2.6, y, z + 4.8]], 1.4, 0.2, s > 0 ? ORANGE : BLACK, 6); const shut = sit && f; if (dir !== 'east' || s > 0) dot(M, s * 1.6, y - 3.8, z + 0.3, shut ? '#2a2030' : '#c8f45a', s * 1.6, z + (shut ? 0.3 : 1.2)); } dot(M, 0, y - 3.4, z - 0.5, '#e87a88'); return M;
};

// The cave's creatures are in creatures.js (LOOK-13), its bosses in bosses.js (LOOK-14).
// The chest that bites (CAVE-33) is drawn with the real chest, in art/tools/things.js, so that they can't differ.

// name: { w, h, ax, ay, n frames, fps, m(f) } ; ax, ay: where its feet are
const FLAT = M => { const L = new Mesh(); L.add(M, p => [p[2] - 10, -p[0], 3.6 - p[1]]); return L; };
export const CAPTAINS = Object.keys(LOOKS).filter(k => k !== 'gunner' && k !== 'boarder'); // the pirate is Captain Pip
const walk = (o, heading, n = 4) => ({ w: 24, h: 30, ax: 12, ay: 25, n, fps: 8, m: f => turned(person(o, WALK[f]), { heading }) });
const S = (w, h, ay, n, fps, m, more) => ({ w, h, ax: w >> 1, ay, n, fps, m, ...more });
export const PEOPLE = {
  ...Object.fromEntries(CAPTAINS.flatMap(k => [[`${k}South`, walk(LOOKS[k], 0)], [`${k}East`, walk(LOOKS[k], PI / 2 - 0.35)], [`${k}North`, walk(LOOKS[k], PI)], [`${k}Flat`, S(32, 20, 13, 1, 1, () => FLAT(person(LOOKS[k], { blink: true })))]])),
  trader: S(40, 36, 27, 2, 2, trader, { cast: 0.28 }), oldGunner: S(48, 30, 24, 1, 1, gunner, { cast: 0.28 }),
  catSit: S(22, 22, 17, 2, 1, f => cat('sit', f)), catSouth: S(22, 24, 17, 4, 9, f => cat('south', f)), catEast: S(26, 24, 17, 4, 9, f => turned(cat('east', f), { heading: PI / 2 - 0.25 })), catNorth: S(22, 24, 17, 4, 9, f => turned(cat('north', f), { heading: PI })),
};
// the captains' portraits: 16 x 16, head and shoulders
export const FACES = Object.fromEntries(CAPTAINS.map(k => [k, { w: 16, h: 16, ax: 8, ay: 24, n: 1, fps: 1, m: () => turned(person(LOOKS[k]), { scale: 1.12 }) }]));
export const VIEW = 17;
export function figure(d, f, { shadow = d.cast || 0 } = {}) { const p = new Pic(d.w, d.h), img = render(d.m(f), { w: d.w, h: d.h, ax: d.ax, ay: d.ay, view: d.view || VIEW, sun: SUN, mats: MATS, outline: 1, lines: 1.2, amb: 0.36, dif: 0.64 }); p.put(img, d.ax, d.ay, { shadow: shadow || undefined, tint: [22, 24, 50] }); return p; }
export { mat, MATS, limb, ball, dome, disc, glow, dot, SUN, GOLD, IRON, BONE, CRYSTAL }; // for art/tools/things.js and menu.js
export const creature = S;
