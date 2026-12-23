// The Giant Mermaid and her bubbles (MERM rules).
import { ell, tube, chain, flat, sculpt, finish } from './sculpt.js';
import { grid, set, get, rows } from './pix.js';
import { foam } from './davy.js';

const SKIN = ['k', 'k', 'K', 'K', 'K'], HAIR = ['r', 'r', 'R', 'R', 'q'], SCALE = ['x', 'X', 'j', 'j', 'J'], GOLD = ['y', 'Y', 'Y', 'u'], SHELL = ['y', 'T', 'i', 'E'];

// ---------- the mermaid, 92 x 80, 4 frames: up to her waist in the sea in scale armour, singing, her tail up behind her ----------
export function giantMermaid() {
  const WL = 70;
  return [0, 1, 2, 3].map(f => {
    const b = [0, -1, -1, 0][f], w = [0, 1.4, 0, -1.4][f], P = [];
    // the tail curling up out of the sea behind her, with a wide fluke
    P.push(...chain('tail', [[62, 76, -4], [73, 66, -4], [79, 54, -4], [77, 41 + w * 0.5, -4], [74, 31 + w, -4]], 8, 3, SCALE));
    P.push(flat('fl', [[74, 33 + w], [66, 27 + w], [57, 14 + w], [68, 16 + w], [74, 24 + w]], -2, [-0.5, -0.5, 1], ['X', 'j', 'J'])); P.push(flat('fr', [[74, 33 + w], [83, 27 + w], [91, 13 + w], [80, 16 + w], [74, 24 + w]], -2, [0.3, 0, 1], ['X', 'j', 'J']));
    // hair falling behind her shoulders
    P.push(ell('hairB', [38, 30 + b, 0], [17, 18, 7], HAIR));
    for (const [k, x, x2] of [[0, 25, 16], [1, 28, 23], [2, 50, 54], [3, 53, 61]]) P.push(...chain('lock' + k, [[x, 30 + b, 4], [x2 + w, 44 + b, 6], [(x + x2) / 2 - w, 56 + b, 6], [x2, 67 + b, 5]], 5, 2.2, HAIR));
    // scale armour to the neck, shell shoulder plates, a gold belt and collar
    P.push(ell('waist', [38, 68 + b, 4], [12, 12, 8], SCALE)); P.push(ell('chest', [38, 57 + b, 6], [13, 11, 9], SCALE));
    P.push(tube('belt', [27, 66 + b, 13], [49, 66 + b, 13], 1.8, 1.8, GOLD)); P.push(...chain('collar', [[31, 48 + b, 13], [38, 51 + b, 15], [45, 48 + b, 13]], 1.7, 1.7, GOLD));
    P.push(...chain('armL', [[25, 53 + b, 8], [13, 58 + b, 11], [8, 46 + b + w, 13]], 3.8, 2.8, SKIN)); P.push(...chain('armR', [[51, 53 + b, 8], [62, 57 + b, 11], [66, 45 + b - w, 13]], 3.8, 2.8, SKIN));
    P.push(ell('hL', [7, 42 + b + w, 14], [3.6, 4, 3], SKIN)); P.push(ell('hR', [67, 41 + b - w, 14], [3.6, 4, 3], SKIN));
    for (const [id, x, y] of [['bL', 11, 51 + b + w * 0.5], ['bR', 64, 51 + b - w * 0.5]]) P.push(ell(id, [x, y, 16], [3.8, 2, 3], GOLD));
    for (const s of [-1, 1]) P.push(ell('sh' + s, [38 + s * 14, 51 + b, 9], [6.5, 5.5, 7], SHELL));
    P.push(tube('neck', [38, 42 + b, 7], [38, 50 + b, 7], 4, 4.5, SKIN));
    // head, fringe, ear fins, crown of coral and pearls
    P.push(ell('head', [38, 32 + b, 9], [11, 12, 9], SKIN));
    P.push(...chain('frL', [[39, 20 + b, 15], [31, 23 + b, 16], [27, 31 + b, 14], [26, 38 + b, 12]], 3.4, 2.4, HAIR)); P.push(...chain('frR', [[37, 20 + b, 15], [45, 23 + b, 16], [49, 31 + b, 14], [50, 38 + b, 12]], 3.4, 2.4, HAIR));
    for (const s of [-1, 1]) P.push(flat('ear' + s, [[38 + s * 12, 35 + b], [38 + s * 21, 26 + b], [38 + s * 19, 33 + b], [38 + s * 21, 38 + b], [38 + s * 13, 38 + b]], 17, [s * 0.4, -0.3, 1], ['X', 'j', 'J']));
    P.push(...chain('band', [[27, 21 + b, 17], [38, 18 + b, 20], [49, 21 + b, 17]], 2, 2, GOLD));
    for (const [k, x, h] of [[0, 28, 7], [1, 33, 11], [2, 38, 15], [3, 43, 11], [4, 48, 7]]) P.push(tube('cr' + k, [x, 19 + b, 17], [x + (x - 38) * 0.3, 19 - h + b, 17], 1.9, 1, GOLD));
    P.push(ell('pearl', [38, 17.5 + b, 23], [2.6, 2.6, 2], ['n', 'N', 'E', 'E']));
    const g = finish(sculpt(92, 80, P, { water: WL }), { gap: 1.4 });
    // the face: glowing eyes with lashes, cheeks, a mouth open in song
    for (const s of [-1, 1]) {
      const x = 38 + s * 5;
      for (let u = -2; u <= 2; u++) set(g, x + u, 29 + b, 'O');
      set(g, x + s * 3, 28 + b, 'O');
      for (let u = -1; u <= 1; u++) { set(g, x + u, 30 + b, 'E'); set(g, x + u, 31 + b, u ? 'J' : 'x'); set(g, x + u, 32 + b, u ? 'j' : 'x'); }
      set(g, x + s * 2, 36 + b, 'q'); set(g, x + s * 3, 36 + b, 'q');
    }
    set(g, 38, 35 + b, 'k'); set(g, 39, 35 + b, 'k');
    const open = [2, 3, 3, 2][f];
    for (let v = 0; v <= open; v++) for (let u = -2; u <= 2; u++) if (Math.abs(u) < 2 || (v > 0 && v < open)) set(g, 38 + u, 38 + v + b, v === 0 || v === open || Math.abs(u) === 2 ? 'r' : 'O');
    // rows of scales on the armour and the tail
    for (let y = 0; y < WL; y++) for (let x = 0; x < 92; x++) if ('jJ'.includes(get(g, x, y)) && (x < 52 ? y > 50 : y > 34 + w) && (y - b) % 4 === 0 && (x + ((y - b) % 8 ? 2 : 0)) % 4 < 2) set(g, x, y, 'X');
    foam(g, WL, f, 20, 58); foam(g, WL + 1, f + 1, 24, 54); foam(g, WL, f + 2, 60, 80);
    return rows(g);
  });
}

// ---------- a song bubble, 24 x 24, 4 frames: a wobbling bubble with an angry little puffer inside ----------
export function songBubble() {
  return [0, 1, 2, 3].map(f => {
    const g = grid(24, 24), rx = [10, 10.6, 10, 9.4][f], ry = [10, 9.4, 10, 10.6][f];
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
      const d = Math.hypot((x - 11.5) / rx, (y - 11.5) / ry), e = Math.hypot(x - 11.5, (y - 12.5) * 1.1);
      if (d <= 1.1 && d > 0.99) set(g, x, y, 'O'); else if (d <= 0.99 && d > 0.86) set(g, x, y, x + y < 21 ? 'E' : 'J'); else if (d <= 0.86) set(g, x, y, e < 5.2 ? (y > 14 ? 'i' : x + y < 21 ? 'u' : 'Y') : e < 6.4 ? ((x + y) % 3 ? 'j' : 'y') : 'j');
    }
    for (const x of [9, 14]) { set(g, x, 11, 'E'); set(g, x, 12, 'O'); set(g, x + 1, 12, 'O'); set(g, x + 1, 11, 'E'); } // eyes
    set(g, 8, 10, 'O'); set(g, 9, 10, 'O'); set(g, 15, 10, 'O'); set(g, 16, 10, 'O'); set(g, 11, 14, 'O'); set(g, 12, 14, 'O');
    set(g, 5, 6, 'E'); set(g, 6, 5, 'E'); set(g, 6, 6, 'E');
    return rows(g);
  });
}
