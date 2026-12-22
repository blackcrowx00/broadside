// The whirlpool and the Kraken (WHIRL and KRAK rules).
import { ell, tube, chain, sculpt, finish } from './sculpt.js';
import { set, get, grid, rows } from './pix.js';

const VIOLET = ['1', '1', '2', '2', '3'];
const SUCK = ['s', 'S'];

// foam where a body meets the water, moving with the frame
function foam(g, y, f, x0, x1) {
  for (let x = x0; x <= x1; x++) if ((x + f * 2) % 5 < 3) { if (get(g, x, y) === '.' || (x % 3)) set(g, x, y, 'L'); }
}

// ---------- the whirlpool, 88 x 88, 8 frames: three foam arms winding into a dark throat ----------
export function whirlpool() {
  const n = 88, c = (n - 1) / 2, R = 42, F = 8;
  return Array.from({ length: F }, (_, f) => {
    const g = grid(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x - c, dy = y - c, d = Math.hypot(dx, dy);
      if (d > R) continue;
      const a = Math.atan2(dy, dx), turn = 2 * Math.PI / 3;
      let u = (a - f / F * turn - 5.2 * Math.log(Math.max(d, 3) / R)) / turn; // one frame loop = one arm's turn
      u -= Math.floor(u);
      const edge = d / R;
      let k;
      if (d < 9) k = u < 0.15 && d > 6 ? 'b' : 'O';
      else if (d < 18) k = u < 0.16 ? 'A' : u < 0.42 ? 'B' : 'b';
      else if (d < 30) k = u < 0.18 ? 'L' : u < 0.3 ? 'A' : u < 0.6 ? 'B' : 'b';
      else k = u < 0.16 ? 'L' : u < 0.32 ? 'A' : u < 0.62 ? 'a' : 'B';
      // the rim thins out into the open sea
      if (edge > 0.82 && k !== 'L' && ((x + y) & 1)) k = '.';
      if (edge > 0.93 && k !== 'L') k = '.';
      set(g, x, y, k);
    }
    return rows(g);
  });
}

// ---------- the Kraken's head, 64 x 56, 4 frames ----------
export function krakenHead() {
  const WL = 47;
  return [0, 1, 2, 3].map(f => {
    const P = [], b = [0, -1, -1, 0][f], w = [0, 1.4, 0, -1.4][f];
    P.push(ell('mantle', [32, 18 + b, 2], [15, 16.5, 12], VIOLET));
    P.push(ell('face', [32, 33 + b, 6], [17, 11, 11], VIOLET));
    for (const [x, y, r] of [[25, 9, 1.9], [37, 7, 1.5], [41, 15, 2.1], [30, 14, 1.4], [22, 18, 1.6]]) P.push(ell('spot' + x, [x, y + b, 13], [r, r * 0.8, 2], ['1']));
    for (const [sx, k] of [[1, 1], [-1, -1]]) {
      const X = v => 32 + sx * v;
      P.push(...chain('ten', [[X(8), 40 + b, 13], [X(15), 45, 12], [X(21), 42 + w * k, 11], [X(27), 44 - w * k, 10], [X(28), 38 + w * k, 9]], 3.6, 1.3, VIOLET));
      P.push(...chain('ten2', [[X(13), 36 + b, 8], [X(21), 36, 7], [X(26), 30 - w * k, 6], [X(24), 24 + w * k, 5]], 3, 1.1, VIOLET));
      P.push(ell('eye', [X(8.5), 32 + b, 17], [4.6, 3.8, 2], ['F']));
    }
    P.push(tube('beak', [32, 40 + b, 17], [32, 43 + b, 17], 2.6, 0.8, ['O', 'm', 'M']));
    const g = finish(sculpt(64, 56, P, { water: WL }), { gap: 1.4 });
    for (const x0 of [23, 40]) { // slit eyes under heavy, angry brows
      for (let j = -3; j <= 3; j++) set(g, x0, 32 + b + j, 'O');
      for (let j = -2; j <= 2; j++) set(g, x0 + 1, 32 + b + j, 'O');
      const s = x0 < 32 ? 1 : -1;
      for (let i = -5; i <= 5; i++) { const y = Math.round(29 + b + i * s * 0.35); set(g, x0 + i, y, 'O'); set(g, x0 + i, y - 1, '1'); }
    }
    foam(g, WL, f, 4, 59); foam(g, WL + 1, f + 1, 9, 54);
    return rows(g);
  });
}

// ---------- an arm standing out of the water, 30 x 46, 4 frames ----------
export function krakenArm() {
  const WL = 39;
  return [0, 1, 2, 3].map(f => {
    const s = [0, 1.6, 0, -1.6][f], P = [];
    P.push(...chain('arm', [[14, 41, 2], [12, 31, 3], [14 + s * 0.4, 21, 4], [19 + s, 13, 5], [18 + s * 1.5, 6, 6], [12 + s * 1.7, 5, 7], [11 + s * 1.8, 9, 8]], 6, 1.6, VIOLET));
    const pts = [[16, 34, 1.5], [15.5, 28, 1.4], [17 + s * 0.4, 22.5, 1.3], [20.5 + s * 0.8, 17, 1.1]];
    for (const [x, y, r] of pts) P.push(ell('cup' + y, [x, y, 14], [r, r, 1], SUCK));
    const g = finish(sculpt(30, 46, P, { water: WL }), { gap: 1.4 });
    foam(g, WL, f, 4, 24); foam(g, WL + 1, f + 2, 7, 21);
    return rows(g);
  });
}

// ---------- the pieces an arm lying on the water is made of, thick to thin ----------
export function armPiece(r) {
  const n = 2 * Math.ceil(r) + 4, c = (n - 1) / 2;
  const body = () => ell('p', [c, c, 0], [r, r, r], VIOLET), cup = ell('cup', [c, c + r * 0.4, r], [r * 0.34, r * 0.28, 1], SUCK);
  const bare = parts => { const S = sculpt(n, n, parts, { water: n }), g = finish(S, { gap: 9 }); return rows(g.map(row => row.map(ch => (ch === 'O' ? '.' : ch)))); };
  // frame 0: with its outline, all laid down first; 1: bare, laid over them so they join up; 2: bare, with a sucker
  return { n, frames: [rows(finish(sculpt(n, n, [body()], { water: n }), { gap: 9 })), bare([body()]), bare([body(), cup])] };
}
