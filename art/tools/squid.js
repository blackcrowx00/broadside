// The Giant Squid (SQUID rules), 72 x 76, 4 frames: a tall red mantle with fins, two great eyes, arms at the waterline.
import { ell, tube, chain, flat, sculpt, finish } from './sculpt.js';
import { set, rows } from './pix.js';
import { foam } from './davy.js';

const RED = ['r', 'r', 'R', 'R', 'q'], CUP = ['s', 'S'];

export function giantSquid() {
  const WL = 66;
  return [0, 1, 2, 3].map(f => {
    const b = [0, -1, -1, 0][f], w = [0, 1.6, 0, -1.6][f], P = [];
    // mantle: a tall pointed cone, a pair of arrow fins at its tip
    P.push(tube('mantle', [36, 12 + b, 4], [36, 40 + b, 6], 5, 14, RED));
    P.push(tube('tip', [36, 5 + b, 4], [36, 14 + b, 4], 1.4, 6, RED));
    P.push(flat('finL', [[33, 4 + b], [14 - w * 0.6, 17 + b], [19, 24 + b], [30, 24 + b]], 3, [-0.5, -0.5, 1], RED)); P.push(flat('finR', [[39, 4 + b], [58 + w * 0.6, 17 + b], [53, 24 + b], [42, 24 + b]], 3, [0.5, 0, 1], RED));
    for (const [x, y, r] of [[30, 22, 1.8], [40, 18, 1.5], [43, 29, 2.2], [33, 32, 1.5], [37, 25, 1.3]]) P.push(ell('sp' + x, [x, y + b, 20], [r, r, 2], ['r']));
    // head with two great round eyes
    P.push(ell('head', [36, 48 + b, 8], [14, 9, 9], RED));
    for (const sx of [-1, 1]) {
      const X = v => 36 + sx * v;
      P.push(ell('eye' + sx, [X(10), 47 + b, 16], [6, 6, 4], ['Y', 'u', 'F', 'E'])); P.push(ell('pup' + sx, [X(10), 47.5 + b, 21], [2.6, 3.6, 1], ['O']));
      // short arms curl in front; the two long ones reach out, ending in paddles
      P.push(...chain('a' + sx, [[X(4), 54 + b, 14], [X(6), 62, 15], [X(11 + w * 0.3 * sx), 61 + w * 0.5, 16]], 3, 1.5, RED));
      P.push(...chain('b' + sx, [[X(9), 54 + b, 12], [X(15), 62, 13], [X(20), 58 - w * 0.6, 14]], 3, 1.4, RED));
      P.push(...chain('long' + sx, [[X(12), 52 + b, 9], [X(23), 56, 10], [X(28), 44 + w * sx, 11], [X(27), 32 + w * sx, 12]], 2.4, 1.7, RED));
      P.push(ell('pad' + sx, [X(27), 27 + w * sx, 13], [4, 7, 3], RED));
      for (const y of [23, 27, 31]) P.push(ell('c' + sx + y, [X(27), y + w * sx, 17], [1.3, 1.1, 1], CUP));
    }
    const g = finish(sculpt(72, 76, P, { water: WL }), { gap: 1.4 });
    for (const x of [26, 46]) { set(g, x - 1, 45 + b, 'E'); set(g, x - 1, 46 + b, 'E'); }
    for (let i = 0; i < 8; i++) { set(g, 19 + i, 40 + b + (i >> 1), 'O'); set(g, 53 - i, 40 + b + (i >> 1), 'O'); } // angry lids
    foam(g, WL, f, 10, 62); foam(g, WL + 1, f + 1, 16, 56);
    return rows(g);
  });
}
