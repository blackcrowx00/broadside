// Art pass 2 sea creatures, sculpted with one light (see sculpt.js).
// They face right; the game mirrors them to face left.
// Each builder returns an array of frames (arrays of row strings).
import { ell, tube, chain, flat, sculpt, finish } from './sculpt.js';
import { set, get, rows } from './pix.js';

const VIOLET = ['1', '2', '3'];
const RED = ['r', 'R', 'R', 'q'];
const SKIN = ['k', 'K', 'K'];
const TEAL = ['z', 'Z', 'e'];
const GOLD = ['y', 'Y', 'u'];
const AMBER = ['f', 'y', 'Y', 'u'];
const SLATE = ['4', '5', '6'];
const S = Math.sin, PI = Math.PI;

// sculpt with the creatures' shading: a touch darker than the boss, so their mid tones carry the body
const DARKER = -0.14;
function carve(w, h, P, water) {
  for (const p of P) p.lift = (p.lift ?? 0) + DARKER;
  return sculpt(w, h, P, { water });
}

function foamAt(g, wl, f, extra = []) {
  const w = g[0].length;
  for (let x = 0; x < w; x++) if (get(g, x, wl) === '.' && get(g, x, wl - 1) !== '.') set(g, x, wl, (x + f) % 3 === 0 ? 'a' : 'L');
  for (const [x, y] of extra) if (get(g, x, y) === '.') set(g, x, y, 'L');
  return g;
}

// ---------- squid, 24 x 24, 4 frames: tentacles lash, the mantle pulses ----------
export function squid() {
  const WL = 21;
  return [0, 1, 2, 3].map(f => {
    const ph = f * PI / 2, pulse = f === 1 ? 0.4 : f === 3 ? -0.3 : 0;
    const P = [];
    // mantle: a pointed tube leaning back, with two fins at the tip
    P.push(tube('mantle', [11.5, 15, 3], [9.5, 3.5, 2], 4.4 + pulse, 2.0, VIOLET));
    P.push(flat('fin', [[9.5, 2], [4.6, 5.4 - pulse], [8.2, 8.4]], 1, [-0.4, -0.5, 1], VIOLET));
    P.push(flat('fin', [[10, 2], [14.4, 4.4 + pulse], [11.8, 8]], 1, [0.5, -0.4, 1], VIOLET));
    // the head and its big eyes, looking right
    P.push(ell('head', [12.5, 16.5, 5], [4.6, 3.3, 4], VIOLET));
    for (const ex of [11.2, 15]) P.push(ell('eye', [ex, 15.8, 8], [1.7, 1.8, 1.2], ['E'], { paint: (x, y) => (x === Math.floor(ex + 0.6) && y >= 15) ? 'O' : 'E' }));
    // six tentacles: two long ones lash up high, the rest curl out over the water
    const roots = [[9, 19, -1, 0.9], [10.5, 19.8, -1, 0.5], [12, 20, -0.3, 0.3], [13.6, 20, 0.4, 0.35], [15, 19.8, 1, 0.55], [16.4, 19, 1, 1]];
    roots.forEach(([x0, y0, side, up], k) => {
      const pts = [];
      const reach = 4 + up * 3;
      for (let i = 0; i <= 5; i++) {
        const t = i / 5;
        const wave = S(ph + k * 1.7 + t * 3) * 1.2 * t;
        const x = x0 + side * reach * t + wave * (side ? 0.4 : 1);
        const y = y0 - up * 9 * S(t * PI * 0.75) + t * 1.5 + wave * 0.8;
        pts.push([x, y, 6 - t * 2 - (up > 0.8 ? 3 : 0)]);
      }
      P.push(...chain('arm' + k, pts, 1.35, 0.5, VIOLET));
    });
    const g = finish(carve(24, 24, P, WL), { gap: 1.4, noLine: ['eye'] });
    return rows(foamAt(g, WL, f));
  });
}

// ---------- crab, 20 x 16, 4 frames: scuttles and snips ----------
export function crab() {
  const WL = 14;
  return [0, 1, 2, 3].map(f => {
    const P = [];
    const step = f % 2, snip = f === 1 || f === 2 ? 1 : 0;
    // legs first, three a side, stepping in turn
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
      const lift = ((k + (s > 0 ? 1 : 0) + step) % 2) ? 0.9 : 0;
      const bx = 10 + s * (1.4 + k * 1.1), by = 10.5;
      P.push(...chain('leg', [[bx, by, 2], [bx + s * (2.4 + k * 0.4), by - 0.8 - lift, 2.5], [bx + s * (3.2 + k * 0.5), WL + 0.5 - lift, 2]], 0.8, 0.55, RED));
    }
    // body: a wide round shell
    P.push(ell('body', [10, 10, 5], [4.8, 3.2, 4], RED));
    // eyes on short stalks
    for (const ex of [8.6, 11.6]) {
      P.push(tube('stalk', [ex, 8, 6], [ex + 0.3, 5.8, 7], 0.7, 0.6, RED));
      P.push(ell('eye', [ex + 0.4, 5.2, 8], [1.2, 1.2, 1], ['O'], { paint: (x, y) => (x === Math.floor(ex + 0.2) && y === 4) ? 'E' : 'O' }));
    }
    // claws held up; the right one bigger, both snip
    for (const [s, cx, cy, r] of [[-1, 4.2, 6.6, 1.6], [1, 15.6, 6.2, 2.0]]) {
      P.push(tube('arm', [10 + s * 3.4, 9.5, 6], [cx, cy + 1.2, 7], 0.9, 0.9, RED));
      P.push(ell('claw', [cx, cy, 8], [r, r * 0.85, r], RED));
      P.push(tube('claw', [cx, cy - r * 0.6, 9], [cx + s * 0.4 - s * snip * 0.8, cy - r - 1.8, 8.5], r * 0.5, 0.4, RED));
      P.push(tube('claw', [cx + s * r * 0.6, cy - r * 0.3, 9], [cx + s * (1.8 + snip * 0.7), cy - r - 1.0 + snip * 0.4, 8.5], r * 0.45, 0.4, RED));
    }
    const g = finish(carve(20, 16, P, WL), { gap: 1.2, lines: { body: 'r', claw: 'r', arm: 'r', leg: 'r', stalk: 'r' }, noLine: ['eye'] });
    // a happy-angry little mouth
    set(g, 9, 11, 'r'); set(g, 10, 11, 'r');
    return rows(foamAt(g, WL, f));
  });
}

// ---------- mermaid, 24 x 24, 4 frames: hair sways, the tail flicks, the trident rises ----------
export function mermaid() {
  const WL = 21;
  return [0, 1, 2, 3].map(f => {
    const P = [];
    const flick = [0, 1.5, 2.5, 1][f], sway = [0, 0.6, 1, 0.4][f], lift = [0, 0, -1, -1][f];
    // tail arching out of the water behind her, with a fluke
    P.push(...chain('tail', [[9, 21, 1], [6.5, 17.5, 1], [4.6, 14.5 - flick * 0.4, 1]], 2.0, 1.1, TEAL));
    P.push(flat('fluke', [[4.6, 14.6 - flick * 0.4], [0.6, 11 - flick], [2.6, 12.8 - flick * 0.6], [3.2, 9.6 - flick], [5.6, 13.6 - flick * 0.4]], 1.5, [-0.4, -0.6, 1], TEAL));
    // hair down her back
    P.push(...chain('hair', [[12.2, 7.4, 3], [10.6 - sway, 11, 2.5], [10 - sway * 1.4, 15.5, 2], [10.8 - sway, 19, 2]], 2.4, 1.3, ['r', 'R', 'q']));
    // body rising from the water, the scales start at the waist
    P.push(tube('waist', [13.5, 21, 4], [13.4, 17.4, 4.2], 2.5, 2.3, TEAL));
    P.push(tube('body', [13.4, 17.6, 4.4], [13.6, 12, 4.6], 2.3, 2.2, SKIN));
    // a shell top
    for (const sx of [12.6, 14.8]) P.push(ell('shell', [sx, 13.6, 6.6], [1.3, 1.1, 0.8], VIOLET));
    // head with a fringe and an eye looking right
    P.push(ell('head', [13.9, 8.6, 5], [2.6, 2.8, 2.4], SKIN));
    P.push(ell('fringe', [13.2, 6.6, 6], [2.8, 1.6, 1.6], ['r', 'R', 'q'], { cut: (x, y) => y > 6 && x > 14 }));
    // the trident in her right hand
    const ty = lift;
    P.push(tube('trident', [18.6, 20 + ty, 7], [18.6, 4 + ty, 7], 0.55, 0.55, GOLD, { bias: 1 }));
    for (const dx of [-1.6, 0, 1.6]) P.push(tube('trident', [18.6 + dx, 6 + ty, 7], [18.6 + dx, 2.5 + ty, 7], 0.5, 0.45, GOLD, { bias: 1 }));
    P.push(tube('trident', [17, 6.2 + ty, 7], [20.2, 6.2 + ty, 7], 0.5, 0.5, GOLD, { bias: 1 }));
    P.push(tube('arm', [15.2, 13, 6], [18.2, 14.6 + ty, 8], 0.9, 0.85, SKIN));
    const g = finish(carve(24, 24, P, WL), { gap: 1.2, lines: { body: 'k', head: 'k', arm: 'k', hair: 'r', fringe: 'r' }, noLine: ['shell', 'trident'] });
    // eye and a small smile
    set(g, 15, 8, 'O'); set(g, 15, 10, 'k');
    return rows(foamAt(g, WL, f, [[1, 22], [21, 21]]));
  });
}

// ---------- sea horse, 16 x 24, 4 frames: bobs, its back fin flutters ----------
export function seaHorse() {
  const WL = 22;
  return [0, 1, 2, 3].map(f => {
    const P = [];
    const bob = [0, -1, -1, 0][f], fin = [0, 1, 0, -1][f];
    const Y = bob;
    // the curled tail dipping into the water
    P.push(...chain('tail', [[8.4, 15 + Y, 3], [7.4, 18.6 + Y, 3], [8.4, 21 + Y, 3], [10.4, 20.6 + Y, 3], [10.2, 18.8 + Y, 3]], 1.7, 0.7, AMBER));
    // back fin (behind)
    P.push(flat('fin', [[5.6, 9 + Y], [2.6 - fin, 10 + Y], [2.8 - fin * 0.5, 12.6 + Y], [5.4, 13.6 + Y]], 2, [-0.6, -0.3, 1], ['f', 'u']));
    // belly and neck in an S
    P.push(ell('belly', [8.4, 12 + Y, 4], [3.3, 4.2, 3.4], AMBER));
    P.push(...chain('neck', [[8, 9 + Y, 4.5], [7.4, 6.6 + Y, 4.5], [8.4, 4.8 + Y, 4.5]], 2.0, 2.2, AMBER));
    // head with a long snout and a little crown
    P.push(ell('head', [9, 4.4 + Y, 5], [2.6, 2.3, 2.2], AMBER));
    P.push(tube('snout', [10.6, 5 + Y, 5.4], [14.2, 5.8 + Y, 5.2], 1.1, 0.9, AMBER));
    P.push(tube('crown', [8, 2.6 + Y, 5], [7.4, 0.8 + Y, 5], 0.8, 0.5, ['f', 'u']));
    const g = finish(carve(16, 24, P, WL), { gap: 1.2, lines: { belly: 'y', neck: 'y', head: 'y', tail: 'y', snout: 'y' } });
    // eye, belly ridges
    set(g, 9, 3 + Y, 'O'); set(g, 10, 3 + Y, 'E');
    for (const y of [10, 12, 14]) if (get(g, 11, y + Y) !== '.' && get(g, 11, y + Y) !== 'O') set(g, 11, y + Y, 'y');
    return rows(foamAt(g, WL, f));
  });
}

// ---------- whale, 48 x 32, 4 frames: surfaces, lifts its tail, blows a spout ----------
export function whale() {
  const WL = 27;
  return [0, 1, 2, 3].map(f => {
    const P = [];
    const tail = [0, 4, 2, 0][f];
    // the tail stock and flukes, rising behind
    P.push(...chain('tail', [[12, 24, 2], [6.4, 23 - tail * 0.5, 2], [4.4, 20.4 - tail, 2]], 3.6, 1.8, SLATE));
    P.push(flat('fluke', [[4.4, 21 - tail], [0.2, 13.6 - tail * 1.2], [3.2, 17 - tail], [7.4, 12 - tail * 1.2], [6.6, 20 - tail]], 3, [-0.5, -0.6, 1], SLATE));
    // the long back, then the head
    P.push(ell('back', [24, 25, 3], [16, 8.4, 7], SLATE));
    P.push(ell('head', [35, 23.6, 5], [10, 8, 8], SLATE));
    // a pale belly at the water
    P.push(ell('belly', [34, 27.5, 9.5], [10, 2.6, 1.4], ['N', 'N', 'E'], { cut: (x, y) => y < 25 }));
    // pectoral fin
    P.push(flat('flipper', [[28, 25.4], [24.6, 28], [29.6, 27.4]], 11, [-0.3, 0.3, 1], SLATE));
    const g = finish(carve(48, 32, P, WL), { gap: 1.6, lines: { back: '4', head: '4', tail: '4', fluke: '4' } });
    // eye, mouth line, a few barnacles on the head
    set(g, 39, 22, 'O'); set(g, 38, 22, 'E');
    for (let x = 33; x <= 43; x++) set(g, x, 25 + (x < 36 ? 0 : x > 41 ? -1 : 0), '4');
    for (const [x, y] of [[36, 18], [40, 19], [33, 19]]) { set(g, x, y, 'N'); set(g, x + 1, y, '6'); }
    // the spout from the blowhole
    if (f >= 2) {
      const col = (f === 2 ? [[31, 18], [31, 17], [31, 16], [30, 15], [32, 15], [31, 14], [30, 13], [32, 13], [29, 12], [33, 12], [31, 12]]
        : [[31, 18], [31, 17], [30, 16], [32, 16], [29, 14], [33, 14], [28, 12], [34, 12], [27, 11], [35, 11], [30, 11], [32, 10]]).map(([x, y]) => [x, y - 2]);
      col.forEach(([x, y], i) => set(g, x, y, i < 3 ? 'A' : i % 3 ? 'L' : 'E'));
    }
    return rows(foamAt(g, WL, f, [[46, 27], [47, 26], [1, 28]]));
  });
}

// ---------- tuna, 24 x 16, 4 frames: hops happily; harmless (it drops a health pack) ----------
export function tuna() {
  const WL = 14;
  return [0, 1, 2, 3].map(f => {
    const P = [];
    const hop = [2, 0, -1, 0][f], wag = [0, 1, 0, -1][f];
    const Y = hop;
    // forked yellow tail
    P.push(flat('tail', [[5.4, 8 + Y], [1, 3.6 + Y - wag], [2.6, 8 + Y], [1, 12.4 + Y - wag], [5.4, 9.4 + Y]], 3, [-0.4, -0.4, 1], GOLD));
    // fins on top and below
    P.push(flat('fin', [[11, 5 + Y], [13.6, 1.8 + Y], [15, 5 + Y]], 2, [-0.2, -0.8, 1], GOLD));
    P.push(flat('fin', [[11, 11.6 + Y], [12.8, 13.4 + Y], [14.4, 11.2 + Y]], 2, [0, 0.6, 1], GOLD));
    // a chubby body: steel blue back, silver belly
    P.push(ell('body', [12.5, 8.4 + Y, 4], [8, 4.2, 4], SLATE, {
      paint: (x, y, hit) => (hit.v > 0.15 ? (hit.v > 0.6 ? 'n' : 'N') : null),
    }));
    // yellow finlets along the back and belly towards the tail
    const g = finish(carve(24, 16, P, WL), { gap: 1.2, lines: { body: '4' } });
    for (const [x, y] of [[7, 5], [9, 4], [7, 12], [9, 12]]) if (get(g, x, y + Y) !== '.') set(g, x, y + Y, 'Y');
    // a big friendly eye and a smile
    set(g, 17, 6 + Y, 'E'); set(g, 18, 6 + Y, 'E'); set(g, 17, 7 + Y, 'E'); set(g, 18, 7 + Y, 'O'); set(g, 17, 6 + Y, 'E');
    set(g, 19, 9 + Y, 'o'); set(g, 18, 10 + Y, 'o'); set(g, 17, 10 + Y, 'o');
    set(g, 16, 9 + Y, 'q'); // a rosy cheek
    // splash when it lands, sparkle at the top of the hop
    const extra = f === 0 ? [[4, 14], [20, 14], [3, 13], [21, 13]] : f === 2 ? [] : [[2, 15], [22, 15]];
    return rows(foamAt(g, WL, f, extra));
  });
}

// ---------- moon jelly, 18 x 20, 4 frames, and the little one, 10 x 11 (FOE-20): a pale bell that pulses ----------
const PALE = ['3', 's', 'E'];
export function jelly(big) {
  const w = big ? 18 : 10, h = big ? 20 : 11, cx = w / 2, R = big ? 7.4 : 4;
  return [0, 1, 2, 3].map(f => {
    const open = [0, 0.7, 0, -0.7][f] * (big ? 1 : 0.6), P = [], top = big ? 7.5 : 4.4;
    const arms = big ? [-4.6, -1.6, 1.6, 4.6] : [-1.8, 1.8];
    arms.forEach((dx, k) => {
      const sway = S(f * PI / 2 + k * 1.3) * (big ? 1.2 : 0.7), y0 = top + (big ? 2.5 : 1.4), y1 = h - 2 - (k % 2) * (big ? 1.6 : 0);
      P.push(...chain('arm' + k, [[cx + dx, y0, 1], [cx + dx + sway, (y0 + y1) / 2, 1], [cx + dx - sway * 0.6, y1, 1]], big ? 0.95 : 0.7, 0.5, VIOLET));
    });
    P.push(ell('bell', [cx, top, 5], [R + open, (big ? 5 : 3) - open * 0.5, 4], PALE));
    const g = finish(sculpt(w, h, P, { water: h }), { gap: 1.2 });
    const ey = Math.round(top + (big ? 0.6 : 0)), ex = big ? [cx - 3, cx + 2] : [cx - 2, cx + 1];
    for (const x of ex) { set(g, Math.floor(x), ey, 'O'); if (big) set(g, Math.floor(x), ey - 1, 'O'); }
    if (big) { set(g, cx - 4, ey + 1, 'q'); set(g, cx + 3, ey + 1, 'q'); }
    return rows(g);
  });
}

// ---------- thieving gull, 22 x 16, 4 frames: wings up, level, down, level; a sack in its feet (FOE-19) ----------
const GULL = ['n', 'S', 'E'];
export function gull() {
  return [0, 1, 2, 3].map(f => {
    const up = [-5.5, -1, 4, -1][f], P = [];
    P.push(flat('far', [[9, 7], [6.5, 7 + up * 0.8], [3.5, 6.6 + up * 0.9], [7, 8.4]], 1, [-0.2, -0.4, 1], ['M', 'n', 'N']));
    P.push(flat('tail', [[6, 7.4], [1.4, 6.6], [1.8, 9.4], [6, 9.2]], 2, [-0.2, -0.3, 1], GULL));
    P.push(ell('body', [10.4, 8.4, 4], [5.4, 2.6, 3], GULL));
    P.push(ell('head', [16, 6.8, 5], [2.6, 2.4, 2.6], GULL));
    P.push(flat('wing', [[8, 7], [9.6, 7 + up], [13, 6.6 + up * 0.95], [13, 8]], 8, [-0.3, -0.5, 1], ['M', 'n', 'N']));
    const g = finish(sculpt(22, 16, P, { water: 16 }), { gap: 1.2 });
    for (const [x, y, c] of [[17, 6, 'O'], [19, 7, 'f'], [20, 7, 'f'], [19, 8, 'y'], [16, 5, 'R'], [15, 5, 'R'], [14, 5, 'r']]) set(g, x, y, c); // an eye, a beak and a red bandana
    const sack = ['.OO.', 'OtTO', 'OTTO', '.OO.'];
    sack.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') set(g, 9 + i, 11 + j, c); }));
    return rows(g);
  });
}

// ---------- bomb barge, 32 x 24, 3 frames (FOE-22): a low flat barge with a fat mortar and a stack of bombs ----------
export function barge() {
  const WL = 20, IRON = ['m', 'M', 'n'], WOOD = ['d', 'w', 'W', 'h'];
  return [0, 1, 2].map(f => {
    const P = [];
    P.push(flat('hull', [[2, 13], [29, 13], [27, 20], [5, 20]], 2, [0, 0.35, 1], WOOD));
    P.push(flat('deck', [[2, 11.4], [29, 11.4], [29, 13.6], [2, 13.6]], 3, [0, -0.7, 1], ['W', 'h', 'h']));
    P.push(tube('mortar', [17, 11, 6], [22.4, 5, 7], 4, 4.4, IRON));
    P.push(ell('mouth', [23, 4.4, 10], [3, 2.4, 1], ['O']));
    for (const [x, y] of [[6, 9.4], [10.6, 9.4], [8.3, 5.8]]) P.push(ell('bomb' + x, [x, y, 6], [2.4, 2.4, 2.4], ['O', 'm', 'M']));
    const g = finish(sculpt(32, 24, P, { water: WL }), { gap: 1.4 });
    for (const x of [5, 14, 23]) set(g, x, 16, 'O');
    for (let x = 4; x < 28; x++) if (get(g, x, 15) !== '.' && get(g, x, 15) !== 'O') set(g, x, 15, 'R'); // a red stripe
    set(g, 9, 2, ['f', 'u', 'F'][f]); set(g, 9, 3, 'y'); set(g, 10, 1, ['u', '.', 'f'][f]); // a lit fuse
    return rows(foamAt(g, WL, f, [[1, 19], [30, 19]]));
  });
}

// ---------- snapper turtle, 26 x 18 (FOE-23): 4 frames swimming; shut, 2 frames of a rocking shell ----------
const SHELL = ['g', 'G', 'v', 'V'];
export function snapper(shut) {
  const WL = 15;
  return (shut ? [0, 1] : [0, 1, 2, 3]).map(f => {
    const P = [], paddle = shut ? 0 : [1.4, 0, -1.4, 0][f], bob = shut ? f * 0.6 : 0;
    if (!shut) {
      P.push(tube('neck', [18, 11, 2], [21.6, 8.6, 3], 1.8, 1.6, TEAL));
      P.push(ell('head', [22.2, 7.8, 5], [3, 2.6, 2.6], TEAL));
      P.push(tube('fin', [17, 13, 2], [19.4, 15.4 + paddle * 0.5, 3], 1.6, 1, TEAL));
      P.push(tube('fin', [6.6, 13, 2], [3.4, 15 - paddle * 0.5, 3], 1.5, 0.9, TEAL));
      P.push(tube('tail', [4.4, 11.6, 1], [1.6, 11.6, 1], 0.9, 0.5, TEAL));
    }
    P.push(ell('rim', [12, 12.6 + bob, 4], [8.8, 2.6, 4], AMBER));
    P.push(ell('shell', [12, 9.8 + bob, 5], [7.8, 5.8, 5], SHELL));
    const g = finish(sculpt(26, 18, P, { water: shut ? WL + 1 : WL }), { gap: 1.3 });
    for (const [x, y] of [[8, 7], [9, 6], [12, 8], [13, 8], [12, 5], [16, 7], [15, 6], [8, 10], [12, 11], [16, 10]]) if (get(g, x, Math.round(y + bob)) !== '.') set(g, x, Math.round(y + bob), 'g'); // plates
    if (!shut) { set(g, 23, 7, 'O'); set(g, 23, 6, 'E'); set(g, 24, 9, 'O'); set(g, 23, 9, 'O'); }
    else { for (let x = 17; x < 20; x++) set(g, x, Math.round(12 + bob), 'O'); }
    return rows(foamAt(g, WL, f));
  });
}

// ---------- crab nest, 30 x 24, 4 frames (FOE-24): a heap of driftwood and sand with eyes in the dark ----------
export function crabNest() {
  const MUD = ['d', 'w', 'W', 'h'];
  return [0, 1, 2, 3].map(f => {
    const P = [], snap = f % 2;
    P.push(ell('heap', [15, 17, 3], [12.5, 7, 6], MUD));
    P.push(ell('top', [15, 11, 4], [7.6, 5.4, 5], MUD));
    P.push(ell('hole', [15, 16, 9], [5.4, 4.4, 1], ['O']));
    for (const [x0, y0, x1, y1] of [[4, 19, 10, 8], [26, 20, 20, 7], [9, 6, 21, 10]]) P.push(tube('stick' + x0, [x0, y0, 8], [x1, y1, 9], 0.9, 0.7, ['w', 'h', 'i']));
    P.push(ell('claw', [5.4, 5.6, 8], [2.2, 2, 2], RED)); P.push(tube('arm', [8.6, 9, 7], [6, 6.8, 7], 0.9, 0.8, RED));
    P.push(tube('claw', [5, 4.4, 9], [4 - snap, 2, 9], 0.9, 0.4, RED)); P.push(tube('claw', [6.4, 4.4, 9], [7 + snap, 2.2, 9], 0.9, 0.4, RED));
    const g = finish(sculpt(30, 24, P, { water: 24 }), { gap: 1.3, noLine: ['hole'] });
    const blink = f === 3; // pairs of eyes in the hole
    for (const [x, y] of [[12, 15], [17, 14], [15, 18]]) for (const d of [0, 2]) set(g, x + d, y, blink && y === 14 ? 'o' : 'u');
    return rows(g);
  });
}
