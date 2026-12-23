// Davy Jones and his drowned sailors (DAVY rules).
import { ell, tube, chain, flat, sculpt, finish } from './sculpt.js';
import { set, get, rows } from './pix.js';

const SKIN = ['g', 'G', 'v', 'v', 'V'], COAT = ['O', 'r', 'r', 'R'], HAT = ['O', 'o', '4', '5'], WEED = ['g', 'g', 'G', 'v'], IRON = ['m', 'M', 'n', 'N'], GOLD = ['y', 'Y', 'u'], CORAL = ['r', 'R', 'q'];

export function foam(g, y, f, x0, x1) {
  for (let x = x0; x <= x1; x++) if ((x + f * 2) % 5 < 3 && (get(g, x, y) === '.' || x % 3)) set(g, x, y, 'L');
}

// ---------- Davy Jones, 80 x 72, 4 frames: up to his chest in the sea, an anchor over one shoulder, a lantern held out ----------
export function davyJones() {
  const WL = 62;
  return [0, 1, 2, 3].map(f => {
    const b = [0, -1, -1, 0][f], w = [0, 1.3, 0, -1.3][f], P = [];
    // coat, shoulders with gold epaulettes, arms
    P.push(ell('chest', [40, 56 + b, 2], [19, 18, 10], COAT));
    for (const s of [-1, 1]) { P.push(ell('sh' + s, [40 + s * 16, 45 + b, 3], [8, 7, 8], COAT)); P.push(ell('ep' + s, [40 + s * 17, 40 + b, 6], [6.5, 2.6, 6], GOLD)); }
    P.push(...chain('armL', [[23, 47 + b, 7], [13, 52 + b, 10], [11, 40 + b, 12]], 5.5, 4.5, COAT));
    P.push(...chain('armR', [[57, 47 + b, 7], [66, 53 + b, 10], [68, 45 + b, 12]], 5.5, 4.5, COAT));
    P.push(ell('hL', [11, 37 + b, 15], [4.4, 4.4, 4], SKIN)); P.push(ell('hR', [68, 41 + b, 15], [4.2, 4.2, 4], SKIN));
    // the anchor, standing up out of his fist
    P.push(tube('shank', [11, 46 + b, 18], [11, 11 + b, 18], 2, 1.8, IRON));
    P.push(...chain('fluke', [[1.5, 17 + b, 18], [4, 10 + b, 18], [11, 7 + b, 18], [18, 10 + b, 18], [20.5, 17 + b, 18]], 2, 2, IRON));
    P.push(tube('stock', [5, 30 + b, 19], [17, 30 + b, 19], 1.5, 1.5, ['w', 'W', 'h']));
    // the lantern
    P.push(ell('lamp', [70 + w * 0.5, 54 + b, 18], [4.6, 5.4, 4], ['f', 'F', 'F', 'E']));
    P.push(tube('lt', [66 + w * 0.5, 48.5 + b, 19], [74 + w * 0.5, 48.5 + b, 19], 1.2, 1.2, IRON)); P.push(tube('lb', [66 + w * 0.5, 59.5 + b, 19], [74 + w * 0.5, 59.5 + b, 19], 1.2, 1.2, IRON));
    // head and a beard of weed
    P.push(ell('head', [40, 33 + b, 9], [12, 12, 10], SKIN));
    P.push(ell('nose', [40, 34 + b, 19], [2.6, 3.4, 2.5], SKIN, { lift: 0.12 }));
    for (const [k, x, len] of [[0, 30, 14], [1, 34, 20], [2, 38, 24], [3, 42, 24], [4, 46, 20], [5, 50, 14]]) P.push(...chain('beard' + k, [[x, 38 + b, 15], [x + (x - 40) * 0.15 + w * (k % 2 ? 1 : -1), 38 + len * 0.55 + b, 17], [x + w * (k % 2 ? -1 : 1), 38 + len + b, 16]], 2.9, 1.2, WEED));
    P.push(...chain('lip', [[31, 40 + b, 18], [36, 38 + b, 20], [40, 39.5 + b, 20], [44, 38 + b, 20], [49, 40 + b, 18]], 1.8, 1.6, WEED));
    // the hat: a wide brim, a crown, coral growing out of it, a gold band
    P.push(ell('brim', [40, 23 + b, 12], [20, 5, 9], HAT));
    P.push(flat('hornL', [[20, 24 + b], [15, 14 + b], [30, 19 + b]], 15, [-0.4, -0.5, 1], HAT)); P.push(flat('hornR', [[60, 24 + b], [65, 14 + b], [50, 19 + b]], 15, [0.4, -0.2, 1], HAT));
    P.push(ell('crown', [40, 16 + b, 13], [12, 9, 8], HAT));
    P.push(tube('band', [30, 20 + b, 21], [50, 20 + b, 21], 1.3, 1.3, GOLD));
    P.push(...chain('c1', [[47, 12 + b, 18], [51, 6 + b, 18], [50, 2 + b, 18]], 1.6, 1, CORAL)); P.push(...chain('c2', [[50, 7 + b, 18], [56, 4 + b, 18]], 1.3, 1, CORAL)); P.push(...chain('c3', [[44, 9 + b, 18], [44, 3 + b, 18]], 1.4, 0.9, CORAL));
    const g = finish(sculpt(80, 72, P, { water: WL }), { gap: 1.4 });
    // eyes: one a live ember, one a barnacle
    for (let y = -1; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) + Math.abs(y) < 4) { set(g, 34 + x, 31 + b + y, Math.abs(x) < 2 && (y === 0 || y === 1) ? 'F' : 'O'); set(g, 46 + x, 31 + b + y, Math.abs(x) < 2 && (y === 0 || y === 1) ? 'N' : 'O'); }
    set(g, 34, 31 + b, 'E'); set(g, 46, 31 + b, 'm'); set(g, 46, 32 + b, 'm');
    for (let i = 0; i < 7; i++) { set(g, 30 + i, 27 + b + (i >> 2), 'O'); set(g, 50 - i, 27 + b + (i >> 2), 'O'); } // heavy brows
    // a skull on the crown, barnacles, buttons
    for (const [x, y] of [[39, 12], [40, 12], [41, 12], [38, 13], [40, 13], [42, 13], [38, 14], [39, 14], [40, 14], [41, 14], [42, 14], [39, 15], [41, 15]]) set(g, x, y + b, 'E');
    for (const [x, y] of [[27, 52], [30, 57], [53, 55], [56, 51], [24, 56]]) if (get(g, x, y + b) !== '.') { set(g, x, y + b, 'N'); set(g, x + 1, y + b, 'n'); set(g, x, y + b + 1, 'M'); }
    foam(g, WL, f, 17, 62); foam(g, WL + 1, f + 1, 21, 58); foam(g, WL, f + 2, 64, 75);
    return rows(g);
  });
}

// ---------- a drowned sailor, 24 x 24, 4 frames: head and arms out of the water, reaching ----------
export function drownedSailor() {
  const WL = 19;
  return [0, 1, 2, 3].map(f => {
    const b = [0, -1, 0, 0][f], w = [0, 1, 0, -1][f], P = [];
    P.push(ell('body', [12, 18 + b, 2], [6, 6, 5], ['p', 'P', 'l']));
    P.push(ell('head', [12, 9 + b, 6], [4.6, 4.8, 4], SKIN));
    P.push(ell('cap', [12, 5.6 + b, 7], [5, 2.6, 4], CORAL));
    P.push(...chain('aL', [[7, 16 + b, 5], [3, 12 + b + w, 8], [4, 7 + b + w, 9]], 1.9, 1.5, SKIN)); P.push(...chain('aR', [[17, 16 + b, 5], [21, 12 + b - w, 8], [20, 7 + b - w, 9]], 1.9, 1.5, SKIN));
    const g = finish(sculpt(24, 24, P, { water: WL }), { gap: 1.2 });
    for (const x of [10, 14]) { set(g, x, 9 + b, 'O'); set(g, x, 10 + b, 'F'); }
    for (let x = 10; x <= 14; x++) set(g, x, 12 + b, 'O');
    foam(g, WL, f, 3, 20); foam(g, WL + 1, f + 1, 6, 17);
    return rows(g);
  });
}
