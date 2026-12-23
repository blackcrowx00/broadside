// The Leviathan (LEV rules): its head, a hump of its body, and its tail.
import { ell, tube, chain, flat, sculpt, finish } from './sculpt.js';
import { set, get, rows } from './pix.js';
import { foam } from './davy.js';

const SCALE = ['p', 'p', 'P', 'P', 'l'], BELLY = ['t', 'T', 'i', 'S'], FIN = ['y', 'f', 'Y', 'u'], HORN = ['c', 's', 'S', 'E'], MOUTH = ['r', 'R'];

// ---------- the head, 68 x 64, 4 frames: a rearing neck, looking right, jaws open ----------
export function leviathanHead() {
  const WL = 55;
  return [0, 1, 2, 3].map(f => {
    const b = [0, -1, -1, 0][f], j = [0, 1, 2, 1][f], P = [];
    // neck, with a pale belly down its front and a crest down its back
    P.push(...chain('neck', [[24, 60, 2], [21, 46 + b, 4], [24, 32 + b, 6], [32, 22 + b, 8]], 12, 8.5, SCALE));
    P.push(...chain('belly', [[31, 60, 8], [28, 46 + b, 10], [31, 34 + b, 12]], 6.5, 4.5, BELLY));
    for (const [x, y, r] of [[9, 50, 6], [8, 39, 7], [11, 28, 7.5], [16, 18, 7]]) P.push(flat('fin' + y, [[x + 6, y - 4 + b], [x - r + 1, y - 5 + b], [x + 7, y + 6 + b]], 3, [-0.4, -0.3, 1], FIN));
    // skull and jaws
    P.push(ell('skull', [37, 18 + b, 10], [13, 10, 9], SCALE));
    P.push(tube('snout', [42, 19 + b, 12], [59, 20 + b, 12], 8, 4.6, SCALE));
    P.push(tube('jaw', [38, 29 + b, 9], [55, 31 + b + j, 9], 4.6, 2.6, SCALE)); P.push(tube('mouth', [40, 26 + b, 9], [55, 27 + b + j * 0.6, 9], 3, 2.4, MOUTH));
    // horns, ear fin, nostril, brow
    P.push(...chain('horn', [[32, 11 + b, 12], [24, 6 + b, 12], [16, 7 + b, 12]], 3, 1, HORN)); P.push(...chain('horn2', [[37, 9 + b, 6], [31, 4.5 + b, 6], [25, 4 + b, 6]], 2.4, 0.9, HORN));
    P.push(flat('ear', [[30, 20 + b], [17, 17 + b], [19, 25 + b], [16, 31 + b], [30, 28 + b]], 19, [-0.3, -0.2, 1], FIN));
    P.push(ell('eye', [43, 14.5 + b, 19], [4, 3.6, 2], ['F', 'E']));
    const g = finish(sculpt(68, 64, P, { water: WL }), { gap: 1.4 });
    for (let y = 12; y <= 17; y++) set(g, 44, y + b, 'O'); set(g, 45, 14 + b, 'O'); set(g, 45, 15 + b, 'O');
    for (let i = 0; i < 9; i++) set(g, 38 + i, 9 + b + (i >> 1), 'O'); // the brow
    for (const [x, y] of [[59, 17], [60, 17]]) set(g, x, y + b, 'O');
    for (const x of [45, 49, 53, 57]) { set(g, x, 25 + b, 'E'); set(g, x, 26 + b, 'E'); if (x < 54) set(g, x + 2, 28 + b + (j >> 1), 'E'); } // teeth
    for (const y of [36, 41, 46, 51]) for (let x = 24; x < 40; x++) if ('tTiS'.includes(get(g, x, y + b))) set(g, x, y + b, 't'); // belly plates
    foam(g, WL, f, 8, 42); foam(g, WL + 1, f + 1, 12, 38);
    return rows(g);
  });
}

// ---------- a hump of the body, 34 x 30, 4 frames ----------
export function leviathanCoil() {
  const WL = 23;
  return [0, 1, 2, 3].map(f => {
    const b = [0, -1, 0, 1][f], P = [];
    for (const [x, y, s] of [[8, 12, 5], [17, 8, 7], [26, 12, 5]]) P.push(flat('fin' + x, [[x - s, y + 5 + b], [x - s * 0.7, y - s + b], [x + s * 0.6, y + 5 + b]], 2, [-0.3, -0.4, 1], FIN));
    P.push(ell('hump', [17, 23 + b, 6], [15, 14, 10], SCALE));
    const g = finish(sculpt(34, 30, P, { water: WL }), { gap: 1.2 });
    for (let y = 11; y < WL; y++) for (let x = 3; x < 31; x++) if ('Pl'.includes(get(g, x, y)) && (y - b) % 4 === 0 && (x + ((y - b) >> 2) * 3) % 6 < 2) set(g, x, y, 'p'); // rows of scales
    for (let x = 7; x < 28; x++) for (let y = WL - 3; y < WL; y++) if (get(g, x, y) !== '.' && get(g, x, y) !== 'O' && Math.abs(x - 17) < 10 - (WL - 1 - y) * 2) set(g, x, y, x < 17 ? 'i' : 'T'); // the pale belly at the waterline
    foam(g, WL, f, 1, 32); foam(g, WL + 1, f + 1, 5, 28);
    return rows(g);
  });
}

// ---------- the tail, 28 x 30, 4 frames: a fluke standing out of the water ----------
export function leviathanTail() {
  const WL = 25;
  return [0, 1, 2, 3].map(f => {
    const w = [0, 1.6, 0, -1.6][f], P = [];
    P.push(...chain('tail', [[14, 29, 4], [13 + w * 0.3, 20, 5], [14 + w, 13, 6]], 4.6, 2.2, SCALE));
    P.push(flat('l', [[14 + w, 15], [3 + w * 1.4, 3], [13 + w * 1.4, 7]], 5, [-0.4, -0.5, 1], FIN)); P.push(flat('r', [[14 + w, 15], [25 + w * 1.4, 3], [15 + w * 1.4, 7]], 5, [0.4, -0.1, 1], FIN));
    const g = finish(sculpt(28, 30, P, { water: WL }), { gap: 1.2 });
    foam(g, WL, f, 5, 22); foam(g, WL + 1, f + 1, 8, 19);
    return rows(g);
  });
}
