// Art pass 3: the slice's world sprites. Powder kegs and their blast, the
// parrot, mortar shells and their blast, the chest, the storm wall, the boss's
// volley shots and the pirate sloop's cannonballs, and a sinking animation for
// every foe. Small sprites are hand-drawn grids (tight: pad() adds the clear
// margin and the ink outline). Blasts, the storm and the sinking frames are
// built from shapes, with a fixed hash for the ragged edges (no randomness).
import { fromRows, rows, outline, grid, set } from './pix.js';

// a clear 1-pixel border, then the ink outline (codes in `skip` get none: foam, glow)
function pad(src, skip = '') {
  const w = src[0].length, h = src.length;
  if (src.some(r => r.length !== w)) throw new Error('rows of different widths: ' + src.join('|'));
  const g = grid(w + 2, h + 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src[y][x] !== '.') g[y + 1][x + 1] = src[y][x];
  return rows(outline(g, 'O', { skip }));
}
const hash = (x, y, k) => { let n = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// ---------- Powder keg, 12 x 14: floats and bobs; once armed its fuse sparks and its band glows ----------
const KEG = [
  '..........',
  '....hw....',
  '..hhWWhh..',
  '.hWWWWWWw.',
  '.nNNNNNNM.',
  'hWhWWWWwwd',
  'hWhrRRrwwd',
  'hWhWWWWwwd',
  '.nNNNNNNM.',
  'LAwwwwwwAL',
  '.LLAAAALL.',
];
const kegFrame = (bob, armed, spark) => {
  const g = KEG.map(r => r.split(''));
  if (armed) { g[6] = 'hWhqFFqwwd'.split(''); g[0][4] = spark ? 'F' : 'u'; g[0][5] = spark ? 'u' : 'F'; }
  if (bob) { g[9] = 'ALwwwwwwLA'.split(''); g[10] = '.AALLLLAA.'.split(''); }
  return pad(g.map(r => r.join('')), 'LAuF');
};
export const powderKeg = () => [kegFrame(0, false), kegFrame(1, false), kegFrame(0, true, 0), kegFrame(1, true, 1)];

// ---------- Parrot, 18 x 12, faces right: wing up, level, down, level ----------
const PARROT = {
  up: [
    '..lP............',
    '...lPP..........',
    '....lPP...qRq...',
    '.....pPvvqRoRuY.',
    '..GGvvvVVRRRYy..',
    '.Gv..vvVvRr.....',
    'Gv....Gvvr......',
    '.......GG.......',
    '................',
    '................',
  ],
  level: [
    '................',
    '................',
    '..........qRq...',
    '..lPPPPPvqRoRuY.',
    '.GGpppPPVRRRYy..',
    'Gv...vvVvRr.....',
    'v.....Gvvr......',
    '.......GG.......',
    '................',
    '................',
  ],
  down: [
    '................',
    '................',
    '..........qRq...',
    '........vqRoRuY.',
    '..GGvvvVVRRRYy..',
    '.Gv..vpPPRr.....',
    'Gv...pPPvr......',
    '....pPP.G.......',
    '...pP...........',
    '................',
  ],
};
export const parrot = () => [PARROT.up, PARROT.level, PARROT.down, PARROT.level].map(g => pad(g));

// ---------- Mortar shell, 7 x 7: an iron ball, its fuse spitting ----------
export const mortarShell = () => [
  ['...F.', '.nNw.', 'nNnM.', 'nnMm.', '.mm..'],
  ['..Fu.', '.nNw.', 'nNnM.', 'nnMm.', '.mm..'],
].map(g => pad(g, 'Fu'));

// ---------- Fort Barnacle's volley shot, 10 x 10: a red-hot stone, flickering ----------
export const bossShot = () => [
  ['..ffff..', '.fqRRqf.', 'fqFuRRrf', 'fRuFRRrf', 'fRRRRrrf', 'fqRRrrrf', '.frrrrf.', '..ffff..'],
  ['..fFff..', '.FqRRqf.', 'fqFuRRrF', 'fRuFRRrf', 'FRRRRrrf', 'fqRRrrrf', '.frrrrF.', '..ffFf..'],
  ['...ff...', '.fqRRqf.', '.qFuRRrf', 'fRuFRRrf', 'fRRRRrr.', '.qRRrrrf', '.frrrrf.', '...ff...'],
].map(g => pad(g, 'fF'));

// ---------- The pirate sloop's cannonball, 7 x 7: tarred iron with a red-hot glint ----------
// Its outline is slot 7: ink on the sunny sea, a hot red rim on the dark seas, where ink can't be seen.
export const foeBall = () => [pad(['.ooo.', 'oqRoo', 'oRooo', 'ooooo', '.ooo.']).map(r => r.replace(/O/g, '7'))];

// ---------- Chest, 16 x 12: banded, locked, afloat; a glint runs over the lid ----------
const CHEST = [
  '.hhhhhhhhhhhh.',
  'hWWYYWWWWYYWWw',
  'hWWYYWWWWYYWWw',
  'wwwyywuuwyywww',
  'dddyydYydyyddd',
  'hWWYYWyyWYYWWw',
  'hWWYYWWWWYYWWw',
  'wwwyywwwwyywwd',
  'LAwyywwwwyywAL',
  '.LLAAALLAAALL.',
];
export const chest = () => [null, [2, 1], [6, 1], [10, 1]].map((spot, f) => {
  const g = CHEST.map(r => r.split(''));
  if (spot) { g[spot[1]][spot[0]] = 'E'; g[spot[1] - 1][spot[0]] = 'E'; g[spot[1]][spot[0] + 1] = 'u'; }
  if (f % 2) { g[8] = 'ALwyywwwwyywLA'.split(''); g[9] = '.AALLLAALLLAA.'.split(''); }
  return pad(g.map(r => r.join('')), 'LAE');
});

// ---------- Blasts: kegs burn (fire and smoke, splinters); mortar shells throw up the sea ----------
// Built for a blast radius r; the game picks the nearest size. 5 frames.
function blastFrames(r, kind) {
  const S = 2 * r + 3, c = r + 1;
  const out = [];
  for (let f = 0; f < 5; f++) {
    const g = grid(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x - c, dy = y - c, d = Math.hypot(dx, dy) / r, ang = Math.atan2(dy, dx);
      const n = hash(x >> 1, y >> 1, f + (kind === 'keg' ? 0 : 9)); // colour picked per 2 x 2 cell: chunky, not speckled
      const e = d + (Math.sin(ang * 5 + f * 1.3) * 0.5 + Math.sin(ang * 9 - f) * 0.3) * 0.07; // a scalloped edge
      let code = '.';
      if (kind === 'keg') {
        if (f === 0) code = e < 0.32 ? 'E' : e < 0.5 ? 'F' : e < 0.6 ? 'u' : '.';
        else if (f === 1) code = e < 0.25 ? 'E' : e < 0.5 ? 'F' : e < 0.72 ? (n < 0.5 ? 'u' : 'f') : e < 0.86 ? 'f' : e < 0.94 ? 'R' : '.';
        else if (f === 2) code = e < 0.3 ? 'F' : e < 0.62 ? (n < 0.55 ? 'f' : 'u') : e < 0.88 ? (n < 0.3 ? 'o' : n < 0.65 ? 'R' : 'f') : e < 1.0 ? (n < 0.5 ? 'r' : 'o') : '.';
        else if (f === 3) code = e > 0.55 && e < 1.02 ? (n < 0.35 ? 'M' : n < 0.62 ? 'o' : n < 0.7 ? 'f' : '.') : '.';
        else code = e > 0.78 && e < 1.06 ? (n < 0.2 ? 'n' : n < 0.36 ? 'M' : '.') : '.';
      } else {
        if (f === 0) code = e < 0.3 ? 'E' : e < 0.42 ? 'L' : e < 0.5 ? 'F' : '.';
        else if (f === 1) code = e < 0.22 ? 'E' : e < 0.4 ? 'L' : e < 0.55 ? (n < 0.5 ? 'A' : 'L') : e > 0.62 && e < 0.76 ? (n < 0.7 ? 'L' : 'E') : '.';
        else if (f === 2) code = e < 0.35 ? (n < 0.3 ? 'A' : '.') : e > 0.78 && e < 0.95 ? (n < 0.45 ? 'L' : n < 0.75 ? 'E' : 'A') : e < 0.6 && n < 0.12 ? 'L' : '.';
        else if (f === 3) code = e > 0.9 && e < 1.05 ? (n < 0.4 ? 'L' : n < 0.65 ? 'A' : '.') : '.';
        else code = e > 0.98 && e < 1.08 ? (n < 0.3 ? 'A' : '.') : '.';
      }
      g[y][x] = code;
    }
    if (kind === 'keg' && f >= 1 && f <= 3) { // splinters flying out
      for (let k = 0; k < 7; k++) {
        const a = k * 2.4 + 0.5, rr = r * (0.45 + 0.22 * f);
        const x = Math.round(c + Math.cos(a) * rr), y = Math.round(c + Math.sin(a) * rr);
        set(g, x, y, 'h'); set(g, x + (Math.cos(a) > 0 ? 1 : -1), y, 'w');
      }
    }
    if (kind === 'shell' && f >= 1 && f <= 3) { // drops thrown up and falling back
      for (let k = 0; k < 9; k++) {
        const a = k * 0.7 + 0.3, rr = r * (0.35 + 0.25 * f);
        set(g, Math.round(c + Math.cos(a) * rr), Math.round(c + Math.sin(a) * rr - (2 - f) * 2), 'E');
      }
    }
    out.push(rows(g));
  }
  return out;
}
export const BLAST_SIZES = [26, 34];
export const kegBlast = r => blastFrames(r, 'keg');
export const shellBlast = r => blastFrames(r, 'shell');

// ---------- The storm wall ----------
// stormCloud: a 32 x 32 tile that repeats seamlessly, 3 frames (the rain falls).
// Laid behind the wall line at part opacity, so foes under the storm still show.
export function stormCloud() {
  const P = 32, T = (x, y) => Math.sin(2 * Math.PI * x / P) + Math.sin(2 * Math.PI * (y + x) / P * 2) * 0.6 + Math.cos(2 * Math.PI * (y * 2 - x) / P) * 0.5;
  const out = [];
  for (let f = 0; f < 3; f++) {
    const g = grid(P, P);
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
      const v = T(x, y) + (hash(x, y, 77) - 0.5) * 0.5;
      g[y][x] = v > 1.1 ? '5' : v > 0.15 ? '4' : '1';
    }
    // rain: slanted streaks, moving down a third of the tile each frame
    for (let k = 0; k < 10; k++) {
      const x0 = (k * 7 + 3) % P, y0 = (k * 13 + f * 11) % P;
      for (let j = 0; j < 4; j++) g[(y0 + j * 2) % P][(x0 - j + P) % P] = j < 2 ? '6' : '5';
    }
    out.push(rows(g));
  }
  return out;
}
// stormPuff: the billowing front of the storm, 16 x 16, 3 frames (it churns). Laid along the wall line.
export function stormPuff() {
  const out = [];
  for (let f = 0; f < 3; f++) {
    const g = grid(16, 16);
    const blobs = [[6 + f % 2, 6, 4.5], [10 - (f === 2 ? 1 : 0), 8, 4], [5, 10 + (f === 1 ? 1 : 0), 3.6]];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let best = 9;
      for (const [bx, by, br] of blobs) best = Math.min(best, Math.hypot(x + 0.5 - bx, y + 0.5 - by) / br);
      if (best > 1) continue;
      const ny = y + 0.5 - 4; // light on top: pale crowns, dark undersides
      g[y][x] = best > 0.78 ? (ny < 3 ? '6' : ny < 7 ? '5' : '4') : ny < 2 ? '6' : ny < 6 ? '5' : '4';
    }
    out.push(rows(outline(g, '4')));
  }
  return out;
}
// lightning: a bolt that strikes along the wall now and then, 9 x 26, 2 frames (strike, afterglow).
export function lightning() {
  const BOLT = ['....Eu..', '...Eu...', '..EuF...', '..Eu....', '...EuF..', '....Eu..', '....EuF.', '...Eu...', '..EuF...', '..Eu....', '...Eu...', '....EuF.', '...Eu...', '..Eu....', '.Eu.....', '.Eu.....', 'Eu......', 'u.......', '........', '........', '........', '........', '........', '........'];
  const glow = BOLT.map(r => r.replace(/E/g, 'u').replace(/F/g, '.'));
  return [pad(BOLT, 'EuF'), pad(glow, 'EuF')];
}

// ---------- Sinking: built from each foe's first frame ----------
// The body above the waterline slides under, tipping and darkening, with a
// ring of foam and bubbles; 6 frames.
const DARKER = {
  E: 'S', S: 's', s: 'c', c: 'M', h: 'W', W: 'w', w: 'd', d: 'o', q: 'R', R: 'r', r: 'o', u: 'Y', Y: 'y', y: 'w', F: 'f', f: 'R',
  V: 'v', v: 'G', G: 'g', g: 'o', N: 'n', n: 'M', M: 'm', m: 'o', J: 'j', j: 'X', X: 'x', x: 'o', K: 'k', k: 'w', l: 'P', P: 'p', p: 'o',
  3: '2', 2: '1', 1: 'o', 6: '5', 5: '4', 4: 'o', i: 'T', T: 't', t: 'w', e: 'Z', Z: 'z', z: 'o', L: 'A', A: 'a', a: 'B', B: 'b', b: 'b', o: 'O', O: 'O', 8: 'O', 9: 'O',
};
const FOAM = 'LAaBb';
export function sinking(sprite) {
  const src = sprite.dirs ? sprite.frames[0][0] : sprite.frames[0];
  const w = sprite.w, h = sprite.h, [ax, ay] = sprite.anchor;
  // the body: everything above the waterline that isn't foam
  let top = ay, left = w, right = -1;
  for (let y = 0; y < ay; y++) for (let x = 0; x < w; x++) if (!FOAM.includes(src[y][x]) && src[y][x] !== '.') { top = Math.min(top, y); left = Math.min(left, x); right = Math.max(right, x); }
  const tall = ay - top, out = [];
  for (let f = 0; f < 6; f++) {
    const g = grid(w, h), t = (f + 1) / 6, drop = Math.round(t * t * (tall + 2)), steps = Math.floor(f / 2);
    for (let y = 0; y < ay; y++) for (let x = 0; x < w; x++) {
      let c = src[y][x];
      if (c === '.' || FOAM.includes(c)) continue;
      const lean = Math.round(((ay - y) / Math.max(1, tall)) * f * 0.6); // tips forward as it goes
      const ny = y + drop, nx = x + lean;
      if (ny >= ay) continue; // under the sea
      for (let k = 0; k < steps; k++) c = DARKER[c] || c;
      set(g, nx, ny, c);
    }
    // foam ring at the waterline, wider as the hull goes under; bubbles rise after
    const half = Math.max(3, Math.round((right - left + 1) / 2 * (0.7 + 0.25 * t)));
    for (let x = ax - half; x <= ax + half; x++) {
      const n = hash(x, f, 31);
      if (n < 0.75 - 0.08 * f) set(g, x, ay, n < 0.4 ? 'L' : 'A');
      if (f < 4 && n < 0.3) set(g, x, ay + 1, 'A');
    }
    if (f >= 2) for (let k = 0; k < 3 + f; k++) {
      const bx = ax - half + Math.floor(hash(k, f, 5) * (2 * half + 1)), by = ay - 1 - Math.floor(hash(k, f, 6) * (2 + f));
      if (g[by] && g[by][bx] === '.') set(g, bx, by, k % 2 ? 'L' : 'E');
    }
    out.push(rows(g));
  }
  return out;
}
