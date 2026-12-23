// Poseidon and his tritons (POS rules).
import { ell, tube, chain, flat, sculpt, finish } from './sculpt.js';
import { set, get, rows } from './pix.js';
import { foam } from './davy.js';

const SKIN = ['k', 'k', 'K', 'K', 'K'], BEARD = ['m', 'n', 'N', 'E', 'E'], GOLD = ['y', 'Y', 'Y', 'u'], ARMOR = ['O', 'p', 'P', 'P', 'l'], CLOTH = ['g', 'G', 'v', 'V'];

function trident(P, x, y0, y1, z, w, r) {
  P.push(tube('shaft', [x, y1, z], [x, y0 + w * 0.9, z], r, r, GOLD)); P.push(tube('mid', [x, y0 + w, z], [x, y0, z], r, r * 0.5, GOLD));
  for (const s of [-1, 1]) P.push(...chain('prong' + s, [[x, y0 + w * 1.15, z], [x + s * w * 0.62, y0 + w * 0.95, z], [x + s * w * 0.72, y0 + w * 0.5, z], [x + s * w * 0.66, y0 + w * 0.12, z]], r, r * 0.6, GOLD));
  P.push(ell('knot', [x, y0 + w * 1.25, z + 1], [r * 1.7, r * 1.3, r * 1.5], GOLD));
}

// ---------- Poseidon, 104 x 92, 4 frames: risen to the waist out of a swell, trident held high, beard and hair blowing ----------
export function poseidon() {
  const WL = 81;
  return [0, 1, 2, 3].map(f => {
    const b = [0, -1, -1, 0][f], w = [0, 1.5, 0, -1.5][f], P = [];
    // body: broad chest in blue scale armour, gold belt, a green cloak over one shoulder
    P.push(ell('waist', [50, 78 + b, 3], [19, 13, 10], ARMOR)); P.push(ell('chest', [50, 64 + b, 4], [25, 16, 12], ARMOR));
    P.push(tube('belt', [32, 76 + b, 14], [68, 76 + b, 14], 2.4, 2.4, GOLD)); P.push(ell('buckle', [50, 76 + b, 17], [4, 3.6, 3], GOLD));
    P.push(...chain('cloak', [[66, 50 + b, 9], [56, 60 + b, 16], [42, 70 + b, 15], [31, 74 + b, 12]], 4.6, 3, CLOTH));
    P.push(...chain('cloakB', [[72, 52 + b, -3], [84 + w, 62 + b, -4], [90 + w * 2, 74 + b, -4]], 8, 5, CLOTH));
    // arms: the left raised with the trident, the right open and calling the storm
    P.push(...chain('armL', [[27, 56 + b, 7], [14, 60 + b, 11], [13, 45 + b, 14]], 7, 5, SKIN)); P.push(...chain('armR', [[73, 56 + b, 7], [87, 58 + b, 11], [91, 43 + b + w * 0.6, 14]], 7, 4.6, SKIN));
    for (const s of [-1, 1]) { P.push(ell('sh' + s, [50 + s * 23, 53 + b, 8], [9, 7.5, 8], GOLD)); P.push(ell('sk' + s, [50 + s * 23, 48.5 + b, 9], [5, 3, 5], GOLD)); }
    P.push(ell('cuffL', [13, 48 + b, 16], [6, 2.6, 5], GOLD)); P.push(ell('cuffR', [90.5, 47 + b + w * 0.6, 16], [5.6, 2.4, 5], GOLD));
    P.push(ell('hL', [13, 40 + b, 18], [5.4, 5, 4.5], SKIN)); P.push(ell('hR', [92, 38 + b + w * 0.6, 16], [5, 5.2, 4], SKIN));
    trident(P, 13, 3 + b, 80, 16, 17, 1.8);
    // head, hair streaming, a great beard
    P.push(ell('hairB', [50, 31 + b, 0], [18, 17, 8], BEARD));
    for (const [k, x, x2, y2] of [[0, 34, 27, 48], [1, 66, 74, 47], [2, 37, 32, 53], [3, 63, 69, 53]]) P.push(...chain('hair' + k, [[x, 30 + b, 5], [(x + x2) / 2 + w, 41 + b, 9], [x2 + w * 1.6, y2 + b, 13]], 4.6, 1.8, BEARD));
    P.push(ell('head', [50, 32 + b, 9], [12.5, 13, 10], SKIN)); P.push(ell('nose', [50, 34 + b, 19], [2.7, 3.8, 3], SKIN, { lift: 0.15 }));
    for (const [k, x, len] of [[0, 39, 12], [1, 43, 19], [2, 47.5, 26], [3, 52.5, 26], [4, 57, 19], [5, 61, 12]]) P.push(...chain('beard' + k, [[x, 38 + b, 15], [x + (x - 50) * 0.1 + w * (k % 2 ? 1 : -1), 38 + len * 0.55 + b, 18], [50 + (x - 50) * 0.7 + w, 39 + len + b, 18]], 3.6, 1.5, BEARD));
    P.push(...chain('lip', [[40, 42 + b, 19], [45, 39.5 + b, 21], [50, 40.5 + b, 21], [55, 39.5 + b, 21], [60, 42 + b, 19]], 2.1, 1.9, BEARD));
    // the crown
    P.push(...chain('band', [[37, 22 + b, 18], [50, 19 + b, 22], [63, 22 + b, 18]], 2.8, 2.8, GOLD));
    for (const [k, x, h] of [[0, 38, 9], [1, 44, 12], [2, 50, 17], [3, 56, 12], [4, 62, 9]]) P.push(tube('sp' + k, [x, 20 + b, 17], [x + (x - 50) * 0.25, 20 - h + b, 17], 2.4, 0.8, GOLD));
    P.push(ell('gem', [50, 19 + b, 25], [2.8, 2.8, 2], ['x', 'X', 'j', 'J']));
    const g = finish(sculpt(104, 92, P, { water: WL }), { gap: 1.4 });
    // eyes that glow, under heavy white brows
    for (const s of [-1, 1]) {
      const x = 50 + s * 5.5 | 0;
      for (let u = -2; u <= 2; u++) { set(g, x + u, 29 + b, 'O'); set(g, x + u, 32 + b, 'O'); }
      for (let u = -1; u <= 1; u++) { set(g, x + u, 30 + b, 'F'); set(g, x + u, 31 + b, u ? 'F' : 'E'); }
      for (let u = -3; u <= 3; u++) { const y = 27 + b + (s * u < -1 ? 1 : 0); set(g, x + u, y, 'E'); set(g, x + u, y + 1, 'N'); }
    }
    // scales on the armour
    for (let y = 52; y < WL; y++) for (let x = 24; x < 78; x++) if ('Pl'.includes(get(g, x, y)) && (y - b) % 4 === 0 && (x + ((y - b) % 8 ? 2 : 0)) % 4 < 2) set(g, x, y, 'p');
    // sparks between his open fingers
    for (const [x, y] of [[[90, 28], [92, 26], [91, 24], [94, 22], [93, 20]], [[96, 30], [98, 28], [97, 26], [100, 25]], [[88, 30], [86, 28], [87, 26], [84, 24]], [[93, 29], [95, 27], [94, 25], [96, 23], [95, 21]]][f]) { set(g, x, y + b, 'F'); set(g, x, y + b + 1, 'E'); }
    foam(g, WL, f, 26, 76); foam(g, WL + 1, f + 1, 22, 82); foam(g, WL + 2, f + 2, 32, 70); foam(g, WL, f + 3, 8, 18);
    return rows(g);
  });
}

// ---------- a triton, 26 x 28, 4 frames: a finned sea soldier with a little trident ----------
export function triton() {
  const WL = 23;
  return [0, 1, 2, 3].map(f => {
    const b = [0, -1, 0, 0][f], w = [0, 1, 0, -1][f], P = [], FIN = ['g', 'G', 'v', 'V'];
    P.push(ell('body', [13, 21 + b, 2], [6.5, 7, 5], FIN)); P.push(ell('plate', [13, 18 + b, 5], [5, 4, 3], GOLD));
    P.push(ell('head', [13, 9 + b, 6], [5, 5.2, 4], FIN));
    P.push(flat('crest', [[9, 6 + b], [11 + w, 0 + b], [14, 3 + b], [18 + w, 2 + b], [17, 7 + b]], 11, [-0.3, -0.4, 1], ['r', 'R', 'q']));
    for (const s of [-1, 1]) P.push(flat('ear' + s, [[13 + s * 4, 8 + b], [13 + s * 9, 5 + b], [13 + s * 8, 9 + b], [13 + s * 4, 12 + b]], 11, [s * 0.4, -0.2, 1], ['r', 'R', 'q']));
    P.push(...chain('aL', [[8, 17 + b, 6], [4, 19 + b, 8], [4, 14 + b, 9]], 1.8, 1.5, FIN)); P.push(...chain('aR', [[18, 17 + b, 6], [22, 19 + b, 8], [22, 14 + b + w, 9]], 1.8, 1.5, FIN));
    trident(P, 4, 2 + b, 22, 12, 6, 0.9);
    const g = finish(sculpt(26, 28, P, { water: WL }), { gap: 1.2 });
    for (const x of [11, 15]) { set(g, x, 9 + b, 'F'); set(g, x, 8 + b, 'O'); } for (let x = 11; x <= 15; x++) set(g, x, 12 + b, 'O');
    foam(g, WL, f, 4, 22); foam(g, WL + 1, f + 1, 7, 19);
    return rows(g);
  });
}
