// The Skeleton Ship and its bone boats (BONE rules).
import { ell, tube, chain, flat, sculpt, finish } from './sculpt.js';
import { set, get, rows } from './pix.js';
import { foam } from './davy.js';

const BONE = ['m', 'c', 's', 'S', 'E'], DARK = ['O', 'o', 'd', 'w'], SAIL = ['O', 'o', 'r', 'R'];

function skull(P, id, x, y, z, r) {
  P.push(ell(id, [x, y, z], [r, r * 0.92, r * 0.9], BONE)); P.push(ell(id + 'j', [x + r * 0.35, y + r * 0.85, z], [r * 0.62, r * 0.42, r * 0.7], BONE));
}

// ---------- the ship, 92 x 80, 4 frames: a rib-cage hull, a great skull for a bow, bone masts, torn sails ----------
export function skeletonShip() {
  const WL = 70;
  return [0, 1, 2, 3].map(f => {
    const b = [0, -1, -1, 0][f], w = [0, 1, 1, 0][f], P = [];
    // the dark inside of the hull, then its ribs over it
    P.push(flat('hold', [[9, 44 + b], [18, 48 + b], [62, 50 + b], [70, 47 + b], [66, 72], [16, 72]], 0, [0, 0, 1], ['O', 'o', 'o']));
    for (let j = 0; j < 8; j++) { const x = 14 + j * 7; P.push(...chain('rib' + j, [[x - 2, 45 + b + (j > 5 ? 1 : 0), 5], [x - 3.5, 54 + b, 8], [x - 1, 63 + b, 8], [x + 3, 71, 6]], 2, 1.7, BONE)); }
    P.push(...chain('rail', [[5, 41 + b, 8], [12, 45 + b, 9], [30, 48 + b, 9], [56, 49 + b, 9], [68, 46 + b, 8]], 2.4, 2.4, BONE));
    for (let x = 14; x <= 62; x += 6) P.push(ell('knob' + x, [x, 46.5 + b + Math.min(2, (x - 12) / 14), 12], [2.2, 2.2, 2], BONE)); // the spine's knobs along the rail
    // stern: a high hooked tailbone
    P.push(...chain('stern', [[8, 60 + b, 4], [4, 48 + b, 5], [5, 36 + b, 6], [11, 31 + b, 7]], 3, 1.6, BONE));
    // masts and yards of bone, dark red rags for sails
    for (const [x, top, wide, y0, y1] of [[22, 14, 11, 17, 37], [44, 4, 15, 8, 38]]) {
      P.push(tube('m' + x, [x, 48 + b, 2], [x, top + b, 2], 1.9, 1.5, BONE)); P.push(ell('t' + x, [x, top + b, 3], [2.8, 2.2, 2], BONE));
      const cx = x + 1 + w;
      P.push({ ...flat('s' + x, [[cx - wide, y0 + b], [cx + wide, y0 + b], [cx + wide + 3 + w, (y0 + y1) / 2 + b], [cx + wide, y1 + b], [cx + wide * 0.5, y1 - 5 + b], [cx + wide * 0.2, y1 + 1 + b], [cx - wide * 0.3, y1 - 4 + b], [cx - wide * 0.6, y1 + b], [cx - wide, y1 - 6 + b]], 6, [-0.2, -0.3, 1], SAIL), cut: (px, py) => Math.hypot(px - cx - wide * 0.55, (py - y1 + 10 - b) * 0.8) < 2.6 || Math.hypot(px - cx + wide * 0.6, py - y0 - 6 - b) < 1.8, paint: (px, py) => (px < cx - wide * 0.35 ? 'R' : px < cx + wide * 0.55 ? 'r' : 'o') });
      P.push(tube('y' + x, [x - wide - 2, y0 - 1 + b, 8], [x + wide + 3, y0 - 1 + b, 8], 1.4, 1.4, BONE));
    }
    // the figurehead: a great skull with burning eyes
    skull(P, 'big', 74, 46 + b, 14, 13);
    P.push(...chain('spr', [[78, 34 + b, 8], [85, 27 + b, 8], [90, 25 + b, 8]], 2, 1, BONE));
    const g = finish(sculpt(92, 80, P, { water: WL }), { gap: 1.2 });
    // the skull's face
    const eye = (x, y) => { for (let v = -3; v <= 3; v++) for (let u = -3; u <= 2; u++) if (u * u + v * v < 10) set(g, x + u, y + v + b, Math.abs(u) < 2 && Math.abs(v) < 2 ? (f % 2 ? 'f' : 'F') : 'O'); };
    eye(71, 45); eye(81, 45);
    for (const [x, y] of [[77, 50], [76, 51], [77, 51], [78, 51]]) set(g, x, y + b, 'O');
    for (let x = 72; x <= 84; x++) { set(g, x, 56 + b, 'O'); if (x % 2) { set(g, x, 55 + b, 'O'); set(g, x, 57 + b, 'O'); } }
    // skull and crossbones on the big sail
    for (const [x, y] of [[42, 17], [43, 17], [44, 17], [45, 17], [46, 17], [41, 18], [42, 18], [43, 18], [44, 18], [45, 18], [46, 18], [47, 18], [41, 19], [44, 19], [47, 19], [41, 20], [44, 20], [47, 20], [42, 21], [43, 21], [45, 21], [46, 21], [42, 22], [44, 22], [46, 22], [39, 24], [40, 25], [42, 26], [44, 26], [46, 25], [48, 24], [40, 28], [42, 27], [46, 27], [49, 28]]) set(g, x + w, y + b, 'E');
    foam(g, WL, f, 10, 80); foam(g, WL + 1, f + 1, 15, 74);
    return rows(g);
  });
}

// ---------- a bone boat, 26 x 26, 4 frames: two skeletons rowing a ribbed boat ----------
export function boneBoat() {
  const WL = 21;
  return [0, 1, 2, 3].map(f => {
    const b = [0, -1, 0, 0][f], o = [0, 2, 3, 1][f], P = [];
    P.push({ ...ell('boat', [13, 17 + b, 4], [11, 5.5, 5], DARK), cut: (x, y) => y < 16 + b });
    for (const x of [5, 9, 13, 17, 21]) P.push(tube('r' + x, [x, 15.5 + b, 9], [x + (13 - x) * 0.2, 21, 9], 1.2, 1, BONE));
    P.push(tube('rim', [2.5, 15.5 + b, 10], [23.5, 15.5 + b, 10], 1.3, 1.3, BONE));
    for (const x of [8, 17]) { P.push(ell('h' + x, [x, 7 + b, 6], [3.4, 3.4, 3], BONE)); P.push(tube('b' + x, [x, 10 + b, 4], [x, 15 + b, 4], 1.6, 2.2, BONE)); P.push(tube('oar' + x, [x + 1, 13 + b, 11], [x - 4 + o, 20 + b, 12], 0.9, 0.9, ['w', 'W', 'h'])); }
    const g = finish(sculpt(26, 26, P, { water: WL }), { gap: 1.2 });
    for (const x of [8, 17]) { set(g, x - 1, 7 + b, 'O'); set(g, x + 1, 7 + b, 'O'); set(g, x, 9 + b, 'O'); }
    foam(g, WL, f, 2, 23); foam(g, WL + 1, f + 1, 6, 19);
    return rows(g);
  });
}
