// Draws what LOOK-9 left in its old drawing (LOOK-10): node art/tools/bits.js
// The whirlpool, blasts, smoke, splashes and seaweed at sea; the water, rails, spikes, torches and flames in the caves.
// It writes one sheet, web/art/bits.png, and web/art/bits.js, which says where each frame lies in it. The size, the frames and
// how far a blast reaches are the older drawing's: only the look changes. At sea every pixel is solid (RUN-11's check counts on it).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pic, hex } from '../review/sketches/r3.js';
import * as FOOT from '../../web/art/sprites/foot.js';
import * as SHOTS from '../../web/art/sprites/weapons.js';
import * as EFFECTS from '../../web/art/sprites/effects.js';
import * as TILES from '../../web/art/sprites/tiles.js';
import * as BOSS from '../../web/art/sprites/boss.js';
import * as PICKUPS from '../../web/art/sprites/pickups.js';
import * as PORT from '../../web/art/sprites/port.js';
import { things } from './things.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../web/art'), SHEET = 512, TAU = Math.PI * 2, { sin, cos, hypot, abs, floor, max, min } = Math;
const roll = (a, b, c = 0) => { let n = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(c + 3, 974634777); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n, ease = t => t * t * (3 - 2 * t), clamp = v => max(0, min(1, v));
// soft noise that comes back after nx, ny cells (so a tile has no seam), and after nz steps of time (so a loop has no jump)
function noise(x, y, z = 0, nx = 1e6, ny = 1e6, nz = 1e6, s = 0) {
  const i = floor(x), j = floor(y), k = floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k), at = (a, b, c) => roll(mod(i + a, nx) + s * 101, mod(j + b, ny), mod(k + c, nz)), mix = (a, b, t) => a + (b - a) * t;
  const flat = c => mix(mix(at(0, 0, c), at(1, 0, c), u), mix(at(0, 1, c), at(1, 1, c), u), v); return mix(flat(0), flat(1), w);
}
const of = (ramp, t) => ramp[min(ramp.length - 1, floor(clamp(t) * ramp.length))]; // t: 0 the first colour, 1 the last
const FIRE = ['#fffdf0', '#fff2b0', '#ffdc62', '#ffb43a', '#f98328', '#e2502a', '#a83234', '#6a2a3c', '#43283e'], SMOKE = ['#eceef2', '#c9cedb', '#a0a8bd', '#767e98', '#525873'], FOAM = ['#ffffff', '#dcfaff', '#a2ecf4', '#5fd2e6', '#2fa9d2', '#1c80b4'], STAR = ['#ffffff', '#fff8d0', '#ffe884', '#ffcc48', '#eda02c'];

const bits = [];
// at(x, y, f): a colour, [a colour, how solid], or nothing. More: another size than the older drawing's.
const add = (name, old, at, more = {}) => { const d = { ...old, ...more }; bits.push({ name, d, cells: Array.from({ length: old.dirs || old.frames.length }, (_, f) => { const p = new Pic(d.w, d.h); for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const c = at(x, y, f); if (c) p.set(x, y, hex([].concat(c)[0]), [].concat(c)[1] ?? 1); } return p; }) }); };
// how far out and how far in the older drawing's frame reaches
const reach = (old, f) => { let far = 0, near = 1e9; old.frames[f].forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') { const d = hypot(x - old.anchor[0], y - old.anchor[1]); far = max(far, d); near = min(near, d); } })); return [far, near]; };

// ---------- blasts ----------
for (const [name, cold] of [['kegBlast26', 0], ['kegBlast34', 0], ['shellBlast26', 1], ['shellBlast34', 1]]) {
  const old = SHOTS[name], [cx, cy] = old.anchor, out = old.frames.map((_, f) => reach(old, f));
  add(name, old, (x, y, f) => {
    const [far, near] = out[f], dx = x - cx, dy = y - cy, d = hypot(dx, dy), a = Math.atan2(dy, dx), n = noise(x / 5.5, y / 5.5, f * 0.8, 1e6, 1e6, 1e6, cold) * 0.65 + noise(x / 2.4, y / 2.4, f, 1e6, 1e6, 1e6, 5) * 0.35, lobe = noise((a / TAU + 1) * 13, f * 0.6, 0, 13) * 0.6 + noise((a / TAU + 1) * 23, f, 0, 23) * 0.4, R = far + 0.4 - lobe * far * 0.13;
    if (d > R) return null; const t = d / R, lit = (-dx - dy) / R * 0.12; // lit from the upper left
    if (!cold) {
      if (f === 0) return of(FIRE, (t * 0.75 + (n - 0.5) * 0.3) * 0.42);
      if (f === 1) return of(FIRE, t * 0.6 + (n - 0.5) * 0.62 - lit);
      if (f === 2) return of(FIRE, 0.22 + t * 0.62 + (n - 0.5) * 0.95 - lit);
      const hole = near + (n - 0.5) * 5; if (d < hole) return null;
      if (f === 3) return n > 0.66 && t < 0.9 ? of(FIRE, 0.75 - n * 0.4) : n < 0.44 ? null : of(SMOKE, 0.95 - n * 0.75 - lit * 2.4);
      return n < 0.5 ? null : of(SMOKE, 0.85 - (n - 0.5) * 1.2 - lit * 2);
    }
    if (f === 0) return of(FOAM, (t * 0.7 + (n - 0.5) * 0.3) * 0.6);
    if (f === 1) return of(FOAM, abs(t - 0.86) < 0.13 ? 0.1 + n * 0.25 : 0.12 + t * 0.6 + (n - 0.5) * 0.9);
    const w = [0, 0, 0.18, 0.065, 0.05][f], rim = abs(t - (1 - w)) < w; // a ring that runs out over the water, and drops that fall in it
    if (rim) return f === 4 && n < 0.5 || f === 3 && n < 0.32 ? null : of(FOAM, n * 0.75 - lit * 1.5 + (f - 2) * 0.12);
    return f === 2 && n > 0.6 ? of(FOAM, 0.55 - (n - 0.6)) : f === 3 && n > 0.73 ? FOAM[3] : null;
  });
}
for (const name of ['starBlast18', 'starBlast22']) {
  const old = SHOTS[name], [cx, cy] = old.anchor, all = max(...old.frames.map((_, f) => reach(old, f)[0]));
  add(name, old, (x, y, f) => {
    const [far] = reach(old, f), dx = x - cx, dy = y - cy, d = hypot(dx, dy), a = Math.atan2(dy, dx) + Math.PI / 2, k = abs(mod(a / TAU * 5 + 0.5, 1) - 0.5) * 2, R = far + 0.5; // k: 0 on a point, 1 between two
    if (f < 3) { const edge = R / (1 + 1.55 * k ** 0.8), t = d / edge; if (t <= 1 && (f < 2 || t > 0.5)) return of(STAR, t * (f ? 0.95 : 0.6) + (dx + dy) / R * 0.12); if (f && d < R * 0.8 && abs(d - R * 0.62) < 0.8 && roll(x, y, f) > 0.35) return STAR[3]; return f === 1 && d < all && roll(x, y, 5) > 0.985 ? STAR[2] : null; }
    return d <= R && d > R * (f - 2) * 0.3 && roll(x, y, 9) > (f === 3 ? 0.94 : 0.975) ? of(STAR, roll(y, x)) : null;
  });
}
for (const name of ['flarePatch18', 'flarePatch22', 'flarePatchOut18', 'flarePatchOut22']) {
  const old = SHOTS[name], [cx, cy] = old.anchor, ink = (f, x, y) => (old.frames[f][y] || '')[x] || '.';
  add(name, old, (x, y, f) => { // the flames stand where they stood, on burning oil
    const n = noise(x / 2.6, y / 2.6, f * 0.9, 1e6, 1e6, 4), here = ink(f, x, y) !== '.', [far] = reach(old, f), d = hypot(x - cx, y - cy);
    if (here) { let up = 0; while (up < 6 && ink(f, x, y - up - 1) !== '.') up++; let down = 0; while (down < 6 && ink(f, x, y + down + 1) !== '.') down++; return of(FIRE, 0.52 - up * 0.13 + (down ? 0 : 0.06) + (n - 0.5) * 0.35 + (up + down < 2 ? 0.12 : 0)); }
    for (const [i, j] of [[1, 0], [-1, 0], [0, -1]]) if (ink(f, x + i, y + j) !== '.' && n > 0.45 && d < far) return n > 0.6 ? FIRE[5] : FIRE[6];
    return null;
  });
}

// ---------- at sea ----------
{
  const SEA = ['#041d33', '#07304f', '#0b4570', '#105d8f', '#1877ab', '#2a96c6', '#55bfdd', '#9fe6f0', '#e6fcff'], R = 42, c = 43.5, F = BOSS.whirlpool.frames.length;
  add('whirlpool', BOSS.whirlpool, (x, y, f) => {
    const dx = x - c, dy = y - c, d = hypot(dx, dy); if (d > R) return null;
    const turn = TAU / 3, u = mod((Math.atan2(dy, dx) - f / F * turn - 5.2 * Math.log(max(d, 3) / R)) / turn, 1), e = d / R; // u: across an arm; a loop is one arm's turn (WHIRL-2)
    const fine = noise(u * 12, d / 3.2, 0, 12), wide = noise(u * 5, d / 7, 0, 5, 1e6, 1e6, 2), crest = max(0, 1 - abs(u - 0.1) / 0.13), slope = u < 0.1 ? u / 0.1 : 1 - (u - 0.1) / 0.9; // each arm rises to its foam and falls away behind it
    if (e > 0.8 && crest < 0.25 && fine < (e - 0.8) * 5.2) return null; // the rim thins out into the open sea
    if (e > 0.94 && crest < 0.4) return null;
    const deep = clamp((d - 5) / 26), side = (-dx - dy) / R * 0.07 * (1 - deep * 0.4);
    return of(SEA, 0.03 + deep * 0.46 + slope * 0.2 * deep - (side > 0 ? side * 1.4 : side) + (wide - 0.5) * 0.16 + (crest > 0 && fine > 0.36 - crest * 0.3 ? crest * (0.2 + 0.42 * deep) : 0) + (fine > 0.84 && deep > 0.3 ? 0.13 : 0));
  });
}
{ // a puff that swells, breaks up and goes
  const balls = [[[5, 6, 2.2]], [[4, 6, 2.6], [6.5, 5, 2.2]], [[3.6, 6.4, 3], [6.8, 5.6, 2.8], [5, 3.6, 2.6]], [[3, 5.6, 2.6], [7.4, 5, 2.4], [5, 2.6, 2.2]]];
  add('smoke', EFFECTS.smoke, (x, y, f) => { let best = null, top = -1; for (const [a, b, r] of balls[f]) { const dx = (x + 0.5 - a) / r, dy = (y + 0.5 - b) / r, q = 1 - dx * dx - dy * dy; if (q > 0 && q > top) { top = q; best = 0.42 + (dx * 0.5 + dy * 0.75) * 0.5 - q * 0.2; } } return best === null || (f === 3 && roll(x, y, 4) < 0.45) ? null : of(SMOKE.slice(0, 4), best + (f === 3 ? 0.15 : 0)); });
}
add('splash', EFFECTS.splash, (x, y, f) => {
  const dx = x - 7.5, dy = y - 12, ring = (r, w) => abs(hypot(dx / r, dy / (r * 0.42)) - 1) < w / r;
  if (f === 0) return abs(dx) < 1.6 - (12 - y) * 0.1 && y > 5 && y <= 12 ? of(FOAM, (dx + 1.5) * 0.18 + (y - 5) * 0.05) : ring(3, 0.9) ? FOAM[3] : null;
  if (f === 1) { const h = 12 - y, k = abs(abs(dx) - h * 0.42); return h >= 0 && h < 11 && (k < 0.9 - h * 0.02 || (abs(dx) < 1.2 && h < 9)) ? of(FOAM, h < 3 ? 0.35 : 0.05 + (dx > 0 ? 0.25 : 0)) : ring(4.6, 0.9) ? FOAM[dy < 0 ? 3 : 1] : null; }
  if (f === 2) { const h = 12 - y, arc = [[-6, 5], [-3.4, 8.4], [0.4, 9.6], [3.8, 8], [6.4, 4.6]]; for (const [a, b] of arc) if (hypot(dx - a, h - b) < 1.15) return FOAM[dx - a + b - h < 0.4 ? 0 : 2]; return ring(6, 1.1) ? FOAM[dy < 0 ? 3 : dx < 2 ? 0 : 1] : abs(dx) < 2.4 && h >= 0 && h < 3.4 - abs(dx) ? FOAM[1] : null; }
  return ring(7.2, 0.8) && roll(x, y, 2) > 0.18 ? FOAM[dy < 0 ? 4 : 2] : ring(4.4, 0.6) && roll(x, y, 3) > 0.45 ? FOAM[4] : null;
});
{ // fronds that sway, darker where they are deeper
  const LEAF = ['#123c3c', '#17554a', '#1f7450', '#32954f', '#5cb850', '#9ad85e'], fronds = [[-4.6, 5.6, -0.5], [-2.6, 8.4, -0.24], [0, 9.6, 0.05], [2.4, 8, 0.3], [4.4, 5.4, 0.55]];
  const pics = TILES.seaweed.frames.map((_, f) => { const g = {}; for (const [bx, len, lean] of [fronds[0], fronds[4], fronds[1], fronds[3], fronds[2]]) for (let k = 0; k <= len * 2; k++) { const t = k / (len * 2), x = 6 + bx * 0.45 + lean * len * t * 0.9 + sin(t * 4.4 + bx + f * TAU / 4) * 0.95 * t, y = 10 - t * len * 0.98; const X = Math.round(x), Y = Math.round(y), wide = t < 0.72; if (Y < 0 || Y > 10) continue; for (const [i, s] of wide ? [[1, -1], [0, 1]] : [[0, 1]]) if (X + i >= 0 && X + i < 13) g[`${X + i},${Y}`] = LEAF[max(0, min(5, floor(1 + t * 4 + s * 0.6 + (k % 4 === 0 ? 0.6 : 0))))]; } return g; });
  add('seaweed', TILES.seaweed, (x, y, f) => pics[f][`${x},${y}`] || (y > 1 && (pics[f][`${x - 1},${y - 1}`] || pics[f][`${x},${y - 1}`]) && roll(x, y) > 0.5 ? LEAF[0] : null));
}

// ---------- in the caves ----------
{
  const DEEP = ['#0a2f4c', '#0d3c5e', '#114a71', '#165a85', '#2176a2', '#4fa9c8', '#a5e0ea'];
  // the bed is the same in all four frames, so tiles that are out of step still join; only the glints move
  add('caveWater', FOOT.caveWater, (x, y, f) => { const b = noise(x / 8, y / 4, 0, 2, 4, 4, 3) * 0.6 + noise(x / 4, y / 2, 0, 4, 8, 4, 8) * 0.4, k = [[3, 3], [11, 7], [5, 12]].findIndex(([a, c], n) => { const long = [1, 2.6, 3.4, 2][(f + n) % 4]; return abs(y - c - (abs(x - a) > long * 0.6 ? 1 : 0)) < 0.5 && abs(x - a) < long; }); return k >= 0 ? DEEP[(f + k) % 4 === 2 ? 5 : 4] : of(DEEP.slice(0, 4), 0.12 + b * 0.76); });
  add('caveShore', FOOT.caveShore, (x, y) => { const n = noise(x / 3.2, 0, 0, 5) * 2.4; return y < 3 ? ['#0b1626', 0.78 - y * 0.14] : y < 3.4 + n ? (y > 2.4 + n ? DEEP[6] : [DEEP[5], 0.85]) : y < 5.6 + n ? [DEEP[5], 0.3] : null; });
}
{
  const WOOD = ['#4a2a22', '#6a3c26', '#87502e', '#a3683a', '#bd8449'], STEEL = ['#eef4ff', '#aebbd2', '#5c6884'], ink = (f, x, y) => (FOOT.rails.frames[f][y] || '')[x] || '.', steel = c => c === 'm' || c === 'M' || c === 'n' || c === 'N';
  add('rails', FOOT.rails, (x, y, f) => { const c = ink(f, x, y), over = ink(f, x, y - 1); if (steel(c)) return STEEL[steel(over) && steel(ink(f, x, y + 1)) ? (x + y) % 5 ? 1 : 0 : 0]; if (c === '.') return over !== '.' && !steel(over) ? ['#1a1020', 0.45] : null; if (steel(over)) return WOOD[0]; const long = f === 1 ? noise(x / 6, y * 1.1, 0) : noise(x * 1.1, y / 6, 0); return WOOD[max(0, min(4, floor(long * 3.4 + (over === '.' || ink(f, x - 1, y) === '.' ? 1.5 : 0.3))))]; });
  const IRON = ['#ffffff', '#d3dcec', '#9aa6c0', '#66718e', '#3a4058'], spots = [[4, 9], [11, 9], [2, 16], [8, 16], [13, 16]];
  add('spikes', FOOT.spikes, (x, y, f) => {
    let got = null; for (const [a, b] of spots) { const h = [0, 3.4, 9][f], dx = x + 0.5 - a, up = b - y, hole = (dx / 2.6) ** 2 + ((y - b) / 1.3) ** 2 <= 1; if (hole) got = up < 0 ? '#5a5068' : '#17101f'; if (h) { const half = 2 * (1 - up / h) + 0.25; if (up >= 0 && up < h && abs(dx) <= half) got = abs(dx) > half - 0.55 && f === 2 && dx > 0 ? IRON[4] : up > h - 1.6 ? IRON[0] : dx < -0.4 ? IRON[1] : dx < 0.7 ? IRON[2] : IRON[3]; else if (!got && up >= 0 && up < h && dx > 0 && dx - half < 1.2 && f === 2) got = ['#1a1020', 0.4]; } } return got;
  });
}
{ // a flame that licks upward, hot at the heart, with light round it
  const lick = (x, y, f, w, h) => { const up = -y / h, sway = sin(up * 4 + f * TAU / 3) * 0.9 * up, r = abs(x - sway) / (w * (1 - clamp(up)) ** 0.7 * (up < 0.12 ? 0.8 : 1) + 0.01); return up < 0 || up > 1 || r > 1 ? null : of(FIRE.slice(0, 7), r * 0.55 + up * 0.42 + (noise(x / 1.6 + f * 3, y / 1.6 + f * 5) - 0.5) * 0.35); };
  const halo = (x, y, r) => { const d = hypot(x, y) / r; return d < 1 ? ['#ffb04a', d < 0.45 ? 0.26 : d < 0.72 ? 0.16 : 0.08] : null; };
  add('torch', FOOT.torch, (x, y, f) => { const dx = x - 13, dy = y - 13; return lick(dx, dy, f, 2.5, 7.6) || (dy >= 0 && dy < 6 && abs(dx) < (dy < 2 ? 2 : 1) ? (dy < 2 ? ['#7a4a2a', '#4a2a22'][dx > 0 ? 1 : 0] : dx < 0.5 ? '#8a5430' : '#5a3424') : halo(dx, dy + 3, 12)); }, { w: 27, h: 27, anchor: [13, 14] });
  add('flame', FOOT.flame, (x, y, f) => { const dx = x - 9, dy = y - 13; return lick(dx, dy, f, 3.6, 8) || lick(dx + 3, dy, f + 1, 1.8, 4.6) || lick(dx - 3, dy, f + 2, 1.8, 5) || halo(dx, dy + 3, 9); }, { w: 19, h: 19, anchor: [9, 11] });
}
{ // a pit with a broken rim, darker the deeper; the crack in a wall that hides a room
  const ink = (s, x, y) => (s.frames[0][y] || '')[x] || '.';
  add('hole', FOOT.hole, (x, y) => { const dx = (x + 0.5 - 9) / 9, dy = (y + 0.5 - 8) / 7.6, d = hypot(dx, dy) + (noise((Math.atan2(dy, dx) / TAU + 1) * 9, 0, 0, 9) - 0.5) * 0.26; return d > 1 ? null : d > 0.82 ? (dx + dy < 0 ? '#241a30' : '#a08c84') : d > 0.64 ? (dx + dy < 0 ? '#150c1c' : '#5e4c58') : dx + dy > 0.5 ? '#2c2036' : '#0c0712'; });
  add('crack', FOOT.crack, (x, y) => (ink(FOOT.crack, x, y) !== '.' ? '#140b1a' : ink(FOOT.crack, x - 1, y - 1) !== '.' || ink(FOOT.crack, x, y - 1) !== '.' ? ['#ffe9c0', 0.4] : ink(FOOT.crack, x + 1, y) !== '.' ? ['#140b1a', 0.35] : null));
}

things(add, { PICKUPS, PORT, SHOTS, EFFECTS, FOOT, BOSS }); // LOOK-11

let x = 0, y = 0, tall = 0; // the tallest first, row by row
for (const s of [...bits].sort((a, b) => b.d.h - a.d.h)) s.at = s.cells.map(() => { if (x + s.d.w > SHEET) { x = 0; y += tall; tall = 0; } const p = [x, y]; x += s.d.w; tall = max(tall, s.d.h); return p; });
const sheet = new Pic(SHEET, y + tall);
for (const s of bits) s.cells.forEach((p, i) => { for (let j = 0; j < p.h; j++) for (let k = 0; k < p.w; k++) { const a = (j * p.w + k) * 4, b = ((s.at[i][1] + j) * SHEET + s.at[i][0] + k) * 4; sheet.d.set(p.d.subarray(a, a + 4), b); } });
sheet.save(path.join(root, 'bits.png'));
fs.writeFileSync(path.join(root, 'bits.js'), `// Generated by art/tools/bits.js; never edit by hand. Where each frame lies in web/art/bits.png (LOOK-10).
// Names, frames and their order are the older drawings' in web/art/sprites/, and so is all that isn't here (how far a blast reaches).
export const BITS_SHEET = [${SHEET}, ${sheet.h}];
export const BIT_PICS = {\n${bits.map(s => `  ${s.name}: ${JSON.stringify({ w: s.d.w, h: s.d.h, dirs: s.d.dirs, anchor: s.d.anchor, fps: s.d.fps, at: s.at })},`).join('\n')}\n};\n`);
console.log(`${bits.length} sprites, sheet ${SHEET} x ${sheet.h}, ${Math.round(fs.statSync(path.join(root, 'bits.png')).size / 1024)} KB`);
if (process.argv[2]) { const p = new Pic(SHEET, sheet.h); for (let i = 0; i < p.d.length; i += 4) p.d.set([18, 114, 168, 255], i); for (let j = 0; j < sheet.h; j++) for (let i = 0; i < SHEET; i++) { const o = (j * SHEET + i) * 4; if (sheet.d[o + 3]) p.set(i, j, [...sheet.d.subarray(o, o + 3)], sheet.d[o + 3] / 255); } p.big(3).save(process.argv[2]); }
