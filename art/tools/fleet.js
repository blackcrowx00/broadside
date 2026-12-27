// The ships as flat faces (see poly3d.js): the player's three hulls
// (sloop, brigantine, frigate, schooner, bomb ketch, junkyard raft, turtle ship, galleon, flying dutchman) and the enemy pirate sloop, from any heading.
//
// One parametric model draws every class. The upgrade parts (figurehead,
// armour plating, extra cannons, sail patterns) are switches on the model, so
// build.js can draw each part's pixels as a small overlay that sits on the bare
// ship. Sail and trim colours are code swaps on the finished pixels (see
// SAIL_DYES and TRIM_DYES in build.js), so no combination is drawn twice.
import { draw, tone } from './poly3d.js';
import { hullShape } from './ships.js';

// ---------- the classes ----------
// Units are game pixels. x runs stern -> bow, y to port, z up; z = 0 is the waterline.
export const CLASSES = {
  sloop: {
    size: 36, anchor: [18, 22],
    xs: -12, xb: 12, beam: 5.0, fb: 5.4, sheer: 1.0,
    guns: [-5, -1, 3], gunZ: 3.1,
    cabin: { x0: -11.4, x1: -8.2, w: 3.0, h: 1.0 },
    hatches: [[2.4, 4.6]],
    bowsprit: [[9.6, 5.4], [16.2, 7.6]],
    masts: [
      { x: 0.6, top: 25.4, sails: [{ type: 'square', zB: 8.2, zT: 22.4, hw: 6.4, foot: 7.4, bulge: 3.6 }], flag: true, brace: 0.5 },
    ],
    jibs: [{ from: 'tip', to: 0, zTop: 23.2, foot: 7.4 }],
    swivels: [[7.5, 1], [-8.0, 1]],
  },
  brigantine: {
    size: 44, anchor: [22, 27],
    xs: -14.5, xb: 14.5, beam: 6.0, fb: 6.2, sheer: 1.1,
    guns: [-7.5, -3.5, 0.5, 4.5], gunZ: 3.5,
    cabin: { x0: -13.8, x1: -9.6, w: 3.8, h: 1.2 },
    hatches: [[1.8, 4.0], [-6.8, -5.0]],
    bowsprit: [[11.6, 6.4], [19.6, 9.0]],
    masts: [
      { x: 5.6, top: 29.6, sails: [
        { type: 'square', zB: 9.4, zT: 18.0, hw: 7.2, foot: 7.8, bulge: 3.0 },
        { type: 'square', zB: 18.8, zT: 26.6, hw: 5.6, foot: 6.6, bulge: 2.4 },
      ], brace: 0.45 },
      { x: -4.0, top: 31.0, sails: [
        { type: 'gaff', zB: 8.4, zT: 25.6, len: 10.4, peak: 2.6 },
      ], flag: true },
    ],
    jibs: [{ from: 'tip', to: 0, zTop: 26.6, foot: 8.4 }],
    swivels: [[9.2, 1], [-10.2, 1]],
  },
  frigate: {
    size: 52, anchor: [26, 31],
    xs: -17, xb: 17, beam: 7.0, fb: 7.0, sheer: 1.3,
    guns: [-10.5, -6.5, -2.5, 1.5, 5.5, 9.5], gunZ: 3.9, gunRow2: [-8.5, -4.5, -0.5, 3.5, 7.5], gunZ2: 1.9,
    cabin: { x0: -16.2, x1: -10.6, w: 4.6, h: 1.6 },
    hatches: [[2.0, 4.4], [-5.0, -3.0], [10.0, 11.6]],
    bowsprit: [[13.6, 7.4], [22.4, 10.4]],
    masts: [
      { x: 8.6, top: 30.0, sails: [
        { type: 'square', zB: 10.0, zT: 18.6, hw: 7.6, foot: 8.2, bulge: 3.0 },
        { type: 'square', zB: 19.4, zT: 27.0, hw: 6.0, foot: 7.0, bulge: 2.4 },
      ], brace: 0.42 },
      { x: -0.6, top: 34.0, sails: [
        { type: 'square', zB: 10.4, zT: 20.0, hw: 8.4, foot: 9.0, bulge: 3.2 },
        { type: 'square', zB: 20.8, zT: 30.0, hw: 6.6, foot: 7.6, bulge: 2.6 },
      ], flag: true, brace: 0.42 },
      { x: -10.2, top: 27.0, sails: [
        { type: 'gaff', zB: 10.0, zT: 23.4, len: 7.0, peak: 2.0 },
      ] },
    ],
    jibs: [{ from: 'tip', to: 0, zTop: 27.6, foot: 9.0 }],
    swivels: [[11.6, 1], [-12.6, 1]],
  },
  // long, low and narrow, two raked fore-and-aft sails and two jibs
  schooner: {
    size: 44, anchor: [22, 27],
    xs: -14.5, xb: 15, beam: 4.5, fb: 4.8, sheer: 1.3,
    guns: [-5.5, -1.5, 2.5], gunZ: 2.7,
    cabin: { x0: -13.8, x1: -10.6, w: 2.6, h: 0.8 },
    hatches: [[0.6, 2.8]],
    bowsprit: [[12.0, 5.4], [21.2, 7.4]],
    masts: [
      { x: 4.6, top: 27.0, sails: [{ type: 'gaff', zB: 7.0, zT: 22.0, len: 7.4, peak: 2.6 }] },
      { x: -4.6, top: 29.6, sails: [{ type: 'gaff', zB: 7.0, zT: 24.4, len: 10.6, peak: 3.0 }], flag: true },
    ],
    jibs: [{ from: 'tip', to: 0, zTop: 23.6, foot: 6.6 }],
    swivels: [[8.6, 1], [-9.6, 1]],
  },
  // broad and heavy, no mast forward: a big mortar in its well there instead
  bombKetch: {
    size: 48, anchor: [24, 29],
    xs: -14.5, xb: 14.5, beam: 7.0, fb: 6.0, sheer: 1.0,
    guns: [-7.0, -2.5], gunZ: 3.4, mortar: 7.0,
    cabin: { x0: -13.8, x1: -10.4, w: 4.4, h: 1.2 },
    hatches: [[-5.0, -3.0]],
    bowsprit: [[11.8, 6.2], [19.4, 8.4]],
    masts: [
      { x: -0.6, top: 31.0, sails: [
        { type: 'square', zB: 11.4, zT: 20.0, hw: 7.6, foot: 8.4, bulge: 3.0 },
        { type: 'square', zB: 20.8, zT: 27.8, hw: 5.6, foot: 6.6, bulge: 2.2 },
      ], flag: true, brace: 0.5 },
      { x: -9.4, top: 23.0, sails: [{ type: 'gaff', zB: 9.0, zT: 20.0, len: 6.4, peak: 2.0 }] },
    ],
    jibs: [], // the mortar needs a clear sky
    swivels: [[10.6, 1], [-10.8, 1]],
  },
  // the biggest: high castles fore and aft, two gun decks, three tall masts
  galleon: {
    size: 60, anchor: [30, 37],
    xs: -19, xb: 18, beam: 8.8, fb: 8.0, sheer: 2.2,
    guns: [-12, -8, -4, 0, 4, 8], gunZ: 4.9, gunRow2: [-10, -6, -2, 2, 6, 10], gunZ2: 2.3,
    cabin: { x0: -18.4, x1: -10.4, w: 6.0, h: 3.6 }, castles: [[-18.4, -14.4, 5.2, 2.6], [10.2, 14.2, 3.4, 1.8]],
    hatches: [[1.0, 3.6], [-6.4, -4.0]],
    bowsprit: [[14.4, 9.4], [25.0, 13.4]],
    masts: [
      { x: 9.4, top: 33.0, sails: [
        { type: 'square', zB: 12.4, zT: 21.4, hw: 8.6, foot: 9.4, bulge: 3.8 },
        { type: 'square', zB: 22.2, zT: 30.0, hw: 6.6, foot: 7.8, bulge: 2.8 },
      ], brace: 0.42 },
      { x: -1.4, top: 38.0, sails: [
        { type: 'square', zB: 12.4, zT: 23.0, hw: 9.8, foot: 10.6, bulge: 4.0 },
        { type: 'square', zB: 23.8, zT: 34.0, hw: 7.4, foot: 8.8, bulge: 3.0 },
      ], flag: true, brace: 0.42 },
      { x: -12.4, top: 31.0, sails: [{ type: 'gaff', zB: 14.4, zT: 27.0, len: 7.4, peak: 2.2 }] },
    ],
    jibs: [{ from: 'tip', to: 0, zTop: 30.0, foot: 11.0 }],
    swivels: [[12.4, 1], [-14.0, 1]],
  },
  // a drowned ship: rotten green-grey timbers, lit from inside, its sails in rags
  flyingDutchman: {
    size: 48, anchor: [24, 29], torn: true,
    xs: -15.5, xb: 15.5, beam: 5.8, fb: 6.4, sheer: 1.9,
    guns: [-8.0, -4.0, 0.0, 4.0, 8.0], gunZ: 3.6,
    cabin: { x0: -14.8, x1: -9.8, w: 3.8, h: 2.0 },
    hatches: [[1.6, 4.0], [-6.4, -4.4]],
    bowsprit: [[12.4, 7.4], [21.2, 10.8]],
    masts: [
      { x: 6.4, top: 29.0, sails: [
        { type: 'square', zB: 9.6, zT: 18.0, hw: 7.0, foot: 7.8, bulge: 2.8 },
        { type: 'square', zB: 18.8, zT: 26.0, hw: 5.4, foot: 6.4, bulge: 2.2 },
      ], brace: 0.45 },
      { x: -3.6, top: 32.0, sails: [
        { type: 'square', zB: 10.0, zT: 19.4, hw: 7.6, foot: 8.4, bulge: 3.0 },
        { type: 'square', zB: 20.2, zT: 28.8, hw: 5.8, foot: 7.0, bulge: 2.4 },
      ], flag: true, brace: 0.45 },
    ],
    jibs: [{ from: 'tip', to: 0, zTop: 25.6, foot: 8.6 }],
    swivels: [[9.8, 1], [-10.8, 1]],
  },
  // whatever floated: logs and barrels, a crate for a cabin and a bedsheet for a sail (its own model, raftFaces)
  junkyardRaft: {
    size: 36, anchor: [18, 22], raft: true,
    xs: -10, xb: 10, beam: 6.0, fb: 2.4, sheer: 0,
  },
  // broad and low under a green iron shell with spikes, a dragon's head at the bow
  turtleShip: {
    size: 52, anchor: [26, 31],
    xs: -16, xb: 15, beam: 8.6, fb: 5.4, sheer: 0.6,
    guns: [-9.5, -5.0, -0.5, 4.0, 8.0], gunZ: 2.9, shell: 5.6,
    cabin: { x0: -15.4, x1: -13.4, w: 4.0, h: 0.4 },
    hatches: [],
    bowsprit: [[13.0, 5.6], [15.4, 6.0]],
    masts: [
      { x: 5.2, top: 25.0, sails: [{ type: 'square', zB: 13.0, zT: 22.4, hw: 6.4, foot: 6.8, bulge: 2.6 }], brace: 0.75 },
      { x: -6.4, top: 27.4, sails: [{ type: 'square', zB: 13.0, zT: 24.4, hw: 7.2, foot: 7.8, bulge: 2.8 }], flag: true, brace: 0.75 },
    ],
    jibs: [],
    swivels: [[10.4, 1], [-11.6, 1]],
  },
};

// ---------- looks: which palette codes each material uses ----------
export const PLAYER_LOOK = {
  wood: ['d', 'w', 'W', 'h'], tar: ['o', 'd', 'w'], deck: ['w', 'W', 'h'],
  sail: ['c', 's', 'S', 'E'], trim: ['p', 'P', 'l'], flag: ['H', 'I', 'Q'], iron: ['m', 'M', 'n'],
  gold: ['y', 'Y', 'u'], plate: ['m', 'M', 'n', 'N'], rope: 'd', glow: 'u',
  shell: ['g', 'G', 'v'], shell2: ['g', 'G', 'G'],
  emblem: 'Y', emblemDark: 'y',
};
// the enemy pirate sloop: tarred black hull, black sails, red trim, a white skull mark
// the Flying Dutchman: drowned timbers and a ghostly light; its sails and trim still take the paint
export const DUTCH_LOOK = {
  ...PLAYER_LOOK,
  wood: ['4', 'z', 'Z', 'Z'], tar: ['4', '4', 'z'], deck: ['z', 'Z', 'e'], rope: '4', glow: 'e', gold: ['z', 'Z', 'e'], line: '4',
};
export const PIRATE_LOOK = {
  ...PLAYER_LOOK,
  wood: ['O', '8', '8', 'd'], tar: ['O', 'O', '8'], deck: ['8', 'd', 'w'], // 8 = line in sunny, lighter on the dark seas
  sail: ['o', 'm', 'M', 'M'], trim: ['r', 'R', 'q'], flag: ['r', 'R', 'q'], rope: 'O', glow: 'f',
  emblem: 'E', emblemDark: 'O',
};

// the Bounty Captain (BNTY-2): the same black hull under blood-red sails, trimmed in stolen gold
export const BOUNTY_LOOK = { ...PIRATE_LOOK, sail: ['O', 'r', 'R', 'q'], trim: ['y', 'Y', 'u'], flag: ['y', 'Y', 'u'] };

// the Floating Market (OSEA-6): a trader in warm gold sails, trimmed in red
export const MARKET_LOOK = { ...PLAYER_LOOK, sail: ['y', 'Y', 'u', 'F'], trim: ['r', 'R', 'q'], flag: ['r', 'R', 'q'] };

const T = (ramp, cuts) => tone(ramp, cuts);

// ---------- model helpers ----------
const at = (pts, zf) => pts.map(([x, y]) => [x, y, typeof zf === 'function' ? zf(x) : zf]);

// a thin square beam from a to b
function beam(a, b, r, code, group, extra = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d);
  const u = d.map(v => v / l);
  const side = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const c1 = [u[1] * side[2] - u[2] * side[1], u[2] * side[0] - u[0] * side[2], u[0] * side[1] - u[1] * side[0]];
  const l1 = Math.hypot(...c1); const e1 = c1.map(v => v / l1 * r);
  const c2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
  const l2 = Math.hypot(...c2); const e2 = c2.map(v => v / l2 * r);
  const P = (p, s1, s2) => [p[0] + e1[0] * s1 + e2[0] * s2, p[1] + e1[1] * s1 + e2[1] * s2, p[2] + e1[2] * s1 + e2[2] * s2];
  const faces = [];
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let k = 0; k < 4; k++) {
    const [s1, s2] = corners[k], [t1, t2] = corners[(k + 1) % 4];
    faces.push({ pts: [P(a, s1, s2), P(a, t1, t2), P(b, t1, t2), P(b, s1, s2)], ...(typeof code === 'string' ? { code } : { tone: code }), group, grow: 0.3, twoSided: true, ...extra });
  }
  return faces;
}
// a box from its centre and half sizes, axis-aligned in model space
function box(c, hx, hy, hz, toneFn, group, extra = {}) {
  const [x, y, z] = c;
  const V = (a, b, d) => [x + a * hx, y + b * hy, z + d * hz];
  const quads = [
    [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1], [1, 0, 0]],
    [[-1, 1, -1], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 0, 0]],
    [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [0, -1, 0]],
    [[1, 1, -1], [-1, 1, -1], [-1, 1, 1], [1, 1, 1], [0, 1, 0]],
    [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [0, 0, 1]],
  ];
  return quads.map(([a, b, cc, d, n]) => ({ pts: [V(...a), V(...b), V(...cc), V(...d)], tone: toneFn, group, hint: n, ...extra }));
}
// The figureheads a captain level opens (CPT-9), from the stem at [x, y, z] out over the water. They keep off
// the sail and trim codes, so paint never changes them.
function bowFaces(kind, [x, , z]) {
  const o = { bias: 1.2, grow: 0.3 }, at = (a, b) => [x + a, 0, z + b], F = [];
  const limb = (pts, r, tone) => pts.slice(1).forEach((q, k) => F.push(...beam(at(...pts[k]), at(...q), r[k], tone, 'figb', o)));
  if (kind === 'mermaid') { // a green tail along the stem, arms back, long red hair
    const TAIL = tone(['G', 'v', 'V'], [0.35, 0.7]), SKIN = tone(['k', 'K'], [0.4]), HAIR = tone(['r', 'R', 'q'], [0.35, 0.75]);
    limb([[-1.6, -1.8], [0.4, -0.8], [1.8, 0.8]], [0.7, 0.95], TAIL);
    limb([[1.8, 0.8], [2.7, 2.6]], [0.8], SKIN);
    F.push(...box(at(3.1, 3.7), 0.8, 0.8, 0.8, SKIN, 'figb', o), ...box(at(2.4, 4.1), 0.8, 1.0, 0.9, HAIR, 'figb', { ...o, bias: 1.3 }));
    limb([[1.9, 3.8], [0.9, 2.0]], [0.7], HAIR);
  } else if (kind === 'serpent') { // a rearing sea serpent with gold eyes and an open red mouth
    const SCALE = tone(['G', 'v', 'V'], [0.35, 0.7]), GOLD = tone(['y', 'Y'], [0.4]);
    limb([[-1.6, -1.6], [1.0, -0.4], [2.2, 1.8], [1.6, 4.0]], [0.9, 0.95, 0.85], SCALE);
    F.push(...box(at(2.7, 4.7), 1.5, 0.9, 0.7, SCALE, 'figb', o), ...box(at(3.6, 3.7), 0.8, 0.5, 0.35, () => 'R', 'figb', o), ...box(at(2.4, 5.4), 0.4, 1.0, 0.35, GOLD, 'figb', { ...o, bias: 1.4 }));
    limb([[0.7, 1.4], [0.4, 3.2]], [0.4], GOLD);
  } else { // a white swan, its neck curved and its wings back along the bow
    const DOWN = tone(['n', 'N', 'i'], [0.25, 0.5]);
    limb([[-1.6, -1.4], [1.2, -0.2]], [1.2], DOWN);
    for (const s of [1, -1]) F.push(...beam([x + 0.8, s * 0.9, z + 0.4], [x - 2.8, s * 1.9, z + 1.6], 0.6, DOWN, 'figb', o));
    limb([[1.2, 0], [2.8, 1.4], [2.0, 3.2], [2.8, 4.6]], [0.75, 0.65, 0.65], DOWN);
    F.push(...box(at(3.1, 4.8), 0.8, 0.7, 0.65, DOWN, 'figb', o), ...beam(at(3.7, 4.7), at(5.0, 4.2), 0.45, () => 'f', 'figb', { ...o, bias: 1.4 }));
  }
  return F;
}
const rotZ = (p, b, mx) => {
  const c = Math.cos(b), s = Math.sin(b);
  return [(p[0] - mx) * c - p[1] * s + mx, (p[0] - mx) * s + p[1] * c, p[2]];
};

// the hull's half-width at x (also used for the foam and wake)
export const hullW = (K) => hullShape({ xs: K.xs, xb: K.xb, beam: K.beam, wide: K.xs * 0.28, sternW: K.beam * 0.78 });

// LOOK-4: the same ship under bigger sails: wider and rounder, the gaff sails longer.
const fullSails = K => ({ ...K, sailWide: 1.24, masts: K.masts && K.masts.map(M => ({ ...M, sails: M.sails.map(s => (s.type === 'square' ? { ...s, hw: s.hw * 1.24, foot: s.foot * 1.24, bulge: s.bulge * 1.5 } : { ...s, len: s.len * 1.22, peak: s.peak + 0.8 })) })) });

// ---------- the model ----------
// opt: { frame, look, pattern: 'band' | 'plain' | 'stripes' | 'emblem', figurehead, armour, cannons }
export function shipFaces(K, opt = {}) {
  if (opt.full) K = fullSails(K); // LOOK-4
  if (K.raft) return raftFaces(K, opt);
  const look = opt.look || PLAYER_LOOK;
  const frame = opt.frame || 0;
  const pattern = opt.pattern || 'band';
  const WOOD = T(look.wood, [0.25, 0.5, 0.72]);
  const TAR = T(look.tar, [0.3, 0.6]);
  const TRIM = T(look.trim, [0.3, 0.62]);
  const IRON = T(look.iron, [0.4, 0.75]);
  const GOLD = T(look.gold, [0.35, 0.7]);
  const PLATE = T(look.plate, [0.3, 0.55, 0.78]);
  const sail = look.sail;
  const CLOTH = T([sail[2], sail[3]], [0.5]);
  const CLOTH_LOW = T([sail[1], sail[2]], [0.45]);
  const CLOTH_DARK = T([sail[0], sail[1]], [0.4]);

  const { xs: XS, xb: XB } = K;
  const W = hullW(K);
  const RAIL = (x) => K.fb + K.sheer * (x / XB) ** 2 + (x < XS * 0.6 ? 0.5 : 0);
  const DECK = (x) => RAIL(x) - 1.5;
  const F = [];

  function plan(inset = 0) {
    const n = 14, pts = [];
    const xsArr = Array.from({ length: n }, (_, i) => XS + (XB - XS - 0.4) * (i / (n - 1)) ** 0.92);
    for (const x of xsArr) pts.push([Math.min(x, XB - 0.4 - inset * 1.5), -(Math.max(0, W(x) - inset))]);
    pts.push([XB - inset * 1.8, 0]);
    for (const x of xsArr.slice().reverse()) pts.push([Math.min(x, XB - 0.4 - inset * 1.5), Math.max(0, W(x) - inset)]);
    if (inset) for (const p of pts) p[0] = Math.max(p[0], XS + inset);
    return pts;
  }
  const outer = plan(0), inner = plan(1.0);
  // hull sides in bands: tarred bottom, a dark wale, planked wood, then the trim strake under the rail
  const wale = K.fb * 0.34, strake = (x) => RAIL(x) - 1.5;
  const bandsZ = [[0, wale, TAR], [wale, wale + 0.55, T([look.tar[0], look.tar[1]], [0.5])], [wale + 0.55, strake, WOOD], [strake, RAIL, TRIM]];
  for (let i = 0; i < outer.length; i++) {
    const p = outer[i], q = outer[(i + 1) % outer.length];
    for (const [z0, z1, tn] of bandsZ) {
      const Z = (v, x) => typeof v === 'function' ? v(x) : v;
      F.push({ pts: [[p[0], p[1], Z(z0, p[0])], [q[0], q[1], Z(z0, q[0])], [q[0], q[1], Z(z1, q[0])], [p[0], p[1], Z(z1, p[0])]], tone: tn, group: 'hull', layer: 0, hint: [(p[0] + q[0]) * 0.15, (p[1] + q[1]) / 2, 0] });
    }
  }
  // the rail cap, the inside of the bulwark, then the deck seen through the opening
  F.push({ pts: at(outer, RAIL).reverse(), code: look.trim[1], group: 'hull', layer: 1, hint: [0, 0, 1] });
  F.push({ pts: at(inner, RAIL).reverse(), code: look.wood[1], group: 'hull', layer: 2, grow: 0, hint: [0, 0, 1] });
  F.push({ pts: at(inner, DECK).reverse(), code: look.deck[1], group: 'hull', layer: 3, clip: at(inner, RAIL), grow: 0, hint: [0, 0, 1] });
  // deck planks: a darker seam every 2 pixels across the beam
  for (let y = -K.beam + 1; y < K.beam - 0.5; y += 2) {
    F.push({ pts: [[XS + 1, y, 0], [XB - 1, y, 0], [XB - 1, y + 0.2, 0], [XS + 1, y + 0.2, 0]].map(([x, yy]) => [x, yy, DECK(x) + 0.02]).reverse(), code: look.deck[0], group: 'hull', layer: 3, clip: at(inner, RAIL), grow: 0.12, hint: [0, 0, 1] });
  }
  // hatches with gratings
  for (const [a, b] of K.hatches) {
    const hw = Math.min(1.4, K.beam * 0.26);
    F.push({ pts: [[a, -hw, DECK(a) + 0.08], [b, -hw, DECK(b) + 0.08], [b, hw, DECK(b) + 0.08], [a, hw, DECK(a) + 0.08]].reverse(), code: look.wood[0], group: 'hull', layer: 4, clip: at(inner, RAIL), grow: 0, hint: [0, 0, 1] });
  }
  // a raised cabin at the stern, with lit windows in its front and in the transom
  const C = K.cabin, cz = RAIL((C.x0 + C.x1) / 2) + C.h, cb = RAIL(C.x1) - 1.2;
  F.push({ pts: [[C.x0, -C.w, cz], [C.x1, -C.w, cz], [C.x1, C.w, cz], [C.x0, C.w, cz]], code: look.wood[3], group: 'cabin', hint: [0, 0, 1] });
  F.push({ pts: [[C.x1, -C.w, cb], [C.x1, C.w, cb], [C.x1, C.w, cz], [C.x1, -C.w, cz]], tone: WOOD, group: 'cabin', hint: [1, 0, 0] });
  F.push({ pts: [[C.x0, C.w, cb], [C.x0, -C.w, cb], [C.x0, -C.w, cz], [C.x0, C.w, cz]], tone: WOOD, group: 'cabin', hint: [-1, 0, 0] });
  F.push({ pts: [[C.x0, -C.w, cb], [C.x1, -C.w, cb], [C.x1, -C.w, cz], [C.x0, -C.w, cz]], tone: WOOD, group: 'cabin', hint: [0, -1, 0] });
  F.push({ pts: [[C.x1, C.w, cb], [C.x0, C.w, cb], [C.x0, C.w, cz], [C.x1, C.w, cz]], tone: WOOD, group: 'cabin', hint: [0, 1, 0] });
  // a galleon's castles: more decks stacked on the stern and the bow, with a gold rail
  for (const [a, b, w, h] of K.castles || []) {
    const z0 = a < 0 ? cz : RAIL(a) - 0.4, mid = [(a + b) / 2, 0, z0 + h / 2];
    F.push(...box(mid, (b - a) / 2, w, h / 2, WOOD, 'cabin', { bias: 0.2 }), ...box([mid[0], 0, z0 + h - 0.5], (b - a) / 2 + 0.3, w + 0.3, 0.35, TRIM, 'cabin', { bias: 0.3 }),
      { pts: [[a, -w, z0 + h], [b, -w, z0 + h], [b, w, z0 + h], [a, w, z0 + h]], code: look.wood[3], group: 'cabin', hint: [0, 0, 1], bias: 0.9 });
  }
  // cabin door and stern windows glow
  F.push({ pts: [[C.x1 + 0.05, -0.6, cb + 0.2], [C.x1 + 0.05, 0.6, cb + 0.2], [C.x1 + 0.05, 0.6, cz - 0.2], [C.x1 + 0.05, -0.6, cz - 0.2]], code: look.wood[0], group: 'cabin', hint: [1, 0, 0], bias: 0.2, grow: 0.1 });
  for (const wy of [-C.w * 0.55, C.w * 0.55]) {
    F.push({ pts: [[XS - 0.06, wy + 0.6, 2.4], [XS - 0.06, wy - 0.6, 2.4], [XS - 0.06, wy - 0.6, 3.6], [XS - 0.06, wy + 0.6, 3.6]], code: look.glow, group: 'win', hint: [-1, 0, 0], layer: 0, bias: 0.3, grow: 0.12 });
  }
  // a stern lantern
  F.push(...box([XS - 0.3, 0, cz + 0.9], 0.3, 0.3, 0.4, () => look.glow, 'win', { grow: 0.15 }));
  // gun ports with iron muzzles along both sides
  const gunRow = (xsList, z0) => {
    for (const gx of xsList) for (const s of [1, -1]) {
      const y = s * (W(gx) + 0.06), z1 = z0 + 1.2;
      F.push({ pts: [[gx - 0.65, y, z0], [gx + 0.65, y, z0], [gx + 0.65, y, z1], [gx - 0.65, y, z1]], code: 'o', group: 'hull', layer: 0, bias: 0.3, grow: 0.22, hint: [0, s, 0] });
      F.push(...beam([gx, s * (W(gx) - 0.2), z0 + 0.6], [gx, s * (W(gx) + 1.0), z0 + 0.6], 0.32, IRON, 'guns'));
    }
  };
  gunRow(K.guns, K.gunZ);
  if (K.gunRow2) gunRow(K.gunRow2, K.gunZ2);
  // chasers at bow and stern
  F.push(...beam([XB - 2.2, 0, DECK(XB - 2.2) + 0.6], [XB + 0.4, 0, DECK(XB - 2.2) + 0.9], 0.36, IRON, 'guns'));
  // a bomb ketch's mortar: a timber bed on the foredeck and a fat barrel tipped up and forward
  if (K.mortar) {
    const mx = K.mortar, mz = RAIL(mx);
    F.push(...box([mx, 0, mz], 2.6, 2.6, 0.5, WOOD, 'mortar', { bias: 0.2 }));
    F.push(...beam([mx - 1.2, 0, mz + 0.6], [mx + 1.8, 0, mz + 4.0], 1.6, IRON, 'mortar', { bias: 0.4 }));
    F.push(...beam([mx + 1.6, 0, mz + 3.8], [mx + 1.9, 0, mz + 4.1], 1.0, () => 'o', 'mortar', { bias: 0.8 }));
  }
  // a turtle ship's shell: rows of green iron plates curving over the deck, rows of spikes, and a dragon's head
  if (K.shell) {
    const NX = 9, NY = 5, x0 = XS + 1.2, x1 = XB - 1.8;
    const S = (i, j) => { // i along, j across from side to side
      const u = i / NX, x = x0 + (x1 - x0) * u, a = Math.PI * j / NY, w = Math.max(0.4, W(x) - 0.2), h = K.shell * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 4));
      return [x, Math.cos(a) * w, RAIL(x) - 0.3 + Math.sin(a) * h];
    };
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
      const a = S(i, j), b = S(i + 1, j), c = S(i + 1, j + 1), d = S(i, j + 1), mid = [0, 1, 2].map(k => (a[k] + b[k] + c[k] + d[k]) / 4), out = [0, mid[1], mid[2] - RAIL(mid[0]) + 1];
      F.push({ pts: [a, b, c, d], tone: T((i + j) % 2 ? look.shell : look.shell2, [0.34, 0.62]), group: 'shell', hint: out, grow: 0.25 });
      if (i % 2 && j % 2 === 0) {
        const l = Math.hypot(...out), n = out.map(v => v / l);
        F.push(...beam(mid, mid.map((v, k) => v + n[k] * 2.3), 0.45, T([look.plate[2], look.plate[3]], [0.4]), 'spike', { bias: 0.5 }));
      }
    }
    const hx = XB - 0.6, hz = RAIL(XB);
    F.push(...beam([hx - 1.4, 0, hz - 1.6], [hx + 1.4, 0, hz + 2.4], 1.0, T(look.shell2, [0.34, 0.62]), 'dragon', { bias: 0.4 }));
    F.push(...box([hx + 2.4, 0, hz + 3.4], 1.7, 1.1, 0.95, T(look.shell2, [0.3, 0.6]), 'dragon', { bias: 0.6 }));
    for (const s of [1, -1]) {
      F.push(...beam([hx + 1.4, s * 0.8, hz + 4.2], [hx - 0.4, s * 1.3, hz + 6.0], 0.32, GOLD, 'dragon', { bias: 0.8 }));
      F.push(...box([hx + 2.6, s * 1.15, hz + 3.8], 0.35, 0.15, 0.35, () => look.glow, 'win', { bias: 1.2, grow: 0.2 }));
    }
  }
  // bowsprit
  const [bs0, bs1] = K.bowsprit;
  F.push(...beam([bs0[0], 0, bs0[1]], [bs1[0], 0, bs1[1]], 0.34, WOOD, 'spar'));

  // masts and sails
  const tipOf = () => [bs1[0] - 0.4, 0, bs1[1]];
  let flagTop = null;
  const NU = 4, NV = 6;
  // which sail rows carry the trim colour, by pattern
  const trimRow = (iv, si, nSails) => {
    if (pattern === 'plain') return false;
    if (pattern === 'stripes') return iv % 3 === 1;
    return iv === 3 && si === 0; // one band across the lowest sail
  };
  K.masts.forEach((M, mi) => {
    F.push(...beam([M.x, 0, DECK(M.x) - 0.5], [M.x, 0, M.top], 0.42, WOOD, 'spar'));
    // a fighting top on tall masts
    if (M.sails.length > 1) F.push(...box([M.x, 0, M.sails[0].zT + 0.4], 1.1, 1.3, 0.25, WOOD, 'spar'));
    const square = M.sails.filter(s => s.type === 'square');
    M.sails.forEach((sl, si) => {
      if (sl.type === 'square') {
        const b = M.brace ?? 0.5;
        const V = (iu, iv) => {
          const u = -1 + 2 * iu / NU, v = iv / NV;
          const hw = sl.hw + (sl.foot - sl.hw) * v;
          const bul = sl.bulge * (1 - u * u) * Math.sin(Math.PI * (0.15 + 0.7 * v));
          return rotZ([M.x + 0.6 + bul, u * hw, sl.zT - v * (sl.zT - sl.zB)], b, M.x);
        };
        const lowest = si === 0;
        for (let iv = 0; iv < NV; iv++) for (let iu = 0; iu < NU; iu++) {
          if (K.torn && TORN[mi + si].includes(iv * NU + iu)) continue;
          const isTrim = trimRow(iv, si, square.length);
          const tn = isTrim ? TRIM : iv === NV - 1 ? CLOTH_LOW : (iv === 0 && sl.zT > 24 ? CLOTH : CLOTH);
          F.push({ pts: [V(iu, iv), V(iu + 1, iv), V(iu + 1, iv + 1), V(iu, iv + 1)], tone: tn, group: 'sail' + mi + si, twoSided: true });
        }
        // the yard
        F.push(...beam(rotZ([M.x + 0.5, -sl.hw - 0.5, sl.zT + 0.2], b, M.x), rotZ([M.x + 0.5, sl.hw + 0.5, sl.zT + 0.2], b, M.x), 0.3, WOOD, 'spar'));
        // an emblem on the biggest sail
        if (pattern === 'emblem' && lowest) {
          const ring = (r, off) => Array.from({ length: 10 }, (_, k) => {
            const a = k / 10 * Math.PI * 2;
            const u = Math.cos(a) * r / sl.hw, v = 0.47 - Math.sin(a) * r / (sl.zT - sl.zB);
            const hw = sl.hw + (sl.foot - sl.hw) * v;
            const bul = sl.bulge * (1 - u * u) * Math.sin(Math.PI * (0.15 + 0.7 * v));
            return rotZ([M.x + 0.6 + bul + off, u * hw, sl.zT - v * (sl.zT - sl.zB)], b, M.x);
          });
          const R = Math.min(sl.hw, (sl.zT - sl.zB)) * 0.42;
          F.push({ pts: ring(R, 0.25), code: look.emblemDark, group: 'emblem' + mi, twoSided: true, bias: 0.6, grow: 0.15 });
          F.push({ pts: ring(R * 0.7, 0.35), code: look.emblem, group: 'emblem' + mi, twoSided: true, bias: 0.8, grow: 0.1 });
        }
      } else {
        // gaff sail: a fore-and-aft sail aft of the mast, a little to port
        const gx = M.x, y0 = 0.25;
        const pts = [[gx - 0.4, y0, sl.zB], [gx - sl.len, y0 + 1.2, sl.zB + 0.6], [gx - sl.len + 1.0, y0 + 1.0, sl.zT - 1.0 + sl.peak], [gx - 0.4, y0, sl.zT - 2.2]];
        // split in 3 rows so the trim band can sit in the middle
        const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
        for (let r = 0; r < 3; r++) {
          const t0 = r / 3, t1 = (r + 1) / 3;
          const quad = [lerp(pts[3], pts[0], t0), lerp(pts[2], pts[1], t0), lerp(pts[2], pts[1], t1), lerp(pts[3], pts[0], t1)];
          const isTrim = pattern === 'stripes' ? r === 1 : false;
          F.push({ pts: quad, tone: isTrim ? TRIM : r === 2 ? CLOTH_LOW : CLOTH, group: 'sail' + mi + si, twoSided: true });
        }
        // gaff and boom
        F.push(...beam([gx, 0, sl.zT - 2.0], [gx - sl.len + 0.8, 1.0, sl.zT - 0.9 + sl.peak], 0.28, WOOD, 'spar'));
        F.push(...beam([gx, 0, sl.zB - 0.2], [gx - sl.len - 0.6, 1.2, sl.zB + 0.4], 0.28, WOOD, 'spar'));
      }
    });
    if (M.flag) flagTop = [M.x, M.top];
  });
  // jibs from the bowsprit to the foremast
  const fore = K.masts[0];
  for (const J of K.jibs) {
    const tip = tipOf();
    F.push({ pts: [[tip[0] - 0.6, 0, tip[2] - 0.4], [fore.x + 1.8, 0, J.zTop], [fore.x + 5.2, 0, J.foot]], tone: CLOTH, group: 'jib', twoSided: true });
  }
  // a flag at the masthead, rippling: the trim colour
  if (flagTop) {
    const FLAG = T(look.flag, [0.3, 0.62]); // LOOK-5: a colour of its own
    const [fx, ft] = flagTop;
    const fl = [0, 0.5, -0.5][frame];
    const z0 = ft - 1.6, z1 = ft + 0.1;
    F.push({ pts: [[fx - 0.2, 0, z0], [fx - 2.0, fl, z0 + 0.2], [fx - 2.0, fl, z1], [fx - 0.2, 0, z1]], tone: FLAG, group: 'flag', twoSided: true, grow: 0.3 });
    F.push({ pts: [[fx - 2.0, fl, z0 + 0.2], [fx - 3.8, -fl * 0.5, z0 + 0.6], [fx - 3.8, -fl * 0.5, z1 - 0.2], [fx - 2.0, fl, z1]], tone: FLAG, group: 'flag', twoSided: true, grow: 0.3 });
  }

  // ---------- upgrade parts ----------
  if (opt.bow) F.push(...bowFaces(opt.bow, [XB - 0.4, 0, K.fb * 0.62]));
  if (opt.figurehead) {
    // a gilded figure under the bowsprit, with gold scrollwork along the bow
    const bx = XB - 0.2, bz = K.fb * 0.62;
    F.push(...beam([bx - 1.4, 0, bz - 1.4], [bx + 1.2, 0, bz + 0.8], 0.55, GOLD, 'fig', { bias: 0.4 }));
    F.push(...box([bx + 1.5, 0, bz + 1.4], 0.65, 0.6, 0.7, GOLD, 'fig', { grow: 0.3, bias: 0.4 }));
    F.push(...beam([bx + 0.6, 0, bz + 0.6], [bx + 2.4, 0, bz + 0.2], 0.3, GOLD, 'fig', { bias: 0.4 }));
    for (const s of [1, -1]) {
      const pts = [];
      for (let x = XB - 4.6; x <= XB - 0.4; x += 1.4) pts.push(x);
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], z = RAIL(a) - 0.45;
        F.push({ pts: [[a, s * (W(a) + 0.08), z - 0.45], [b, s * (W(b) + 0.08), z - 0.45], [b, s * (W(b) + 0.08), z + 0.45], [a, s * (W(a) + 0.08), z + 0.45]], tone: GOLD, group: 'fig', layer: 0, bias: 0.4, hint: [0, s, 0] });
      }
    }
  }
  if (opt.armour) {
    // riveted iron plates over the hull sides, from the waterline up to the gun ports
    const x0 = XS + 1.0, x1 = XB - 1.6, n = Math.round((x1 - x0) / 2.6);
    for (const s of [1, -1]) for (let k = 0; k < n; k++) {
      const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n - 0.25;
      const za = 0.2, zb = K.gunZ - 0.05;
      const off = 0.3;
      const tn = k % 2 ? T(look.plate, [0.2, 0.42, 0.66]) : T(look.plate, [0.28, 0.52, 0.76]);
      F.push({ pts: [[a, s * (W(a) + off), za], [b, s * (W(b) + off), za], [b, s * (W(b) + off), zb], [a, s * (W(a) + off), zb]], tone: tn, group: 'armour', layer: 0, bias: 0.35, hint: [0, s, 0] });
    }
    // an iron ram cap on the bow
    F.push(...beam([XB - 1.6, 0, 0.6], [XB + 0.9, 0, 1.2], 0.7, PLATE, 'armour', { bias: 0.4 }));
  }
  if (opt.cannons) {
    // swivel guns on posts at the four quarters, aimed out on the diagonals, and a heavy bow chaser
    for (const [sx] of K.swivels) for (const s of [1, -1]) {
      const y = s * (W(sx) - 0.4), z = RAIL(sx) + 0.2;
      const ang = sx > 0 ? 0.75 : 2.35;
      const dx = Math.cos(ang), dy = Math.sin(ang) * s;
      F.push(...beam([sx, y, z - 0.6], [sx, y, z + 0.8], 0.4, WOOD, 'guns2'));
      F.push(...beam([sx - dx * 1.0, y - dy * 1.0, z + 1.0], [sx + dx * 3.0, y + dy * 3.0, z + 1.3], 0.55, IRON, 'guns2'));
    }
    F.push(...beam([XB - 3.4, 0, DECK(XB - 3.4) + 0.9], [XB + 1.0, 0, DECK(XB - 3.4) + 1.3], 0.55, IRON, 'guns2'));
    F.push(...beam([XS + 2.0, 0, RAIL(XS + 2) + 0.9], [XS - 1.6, 0, RAIL(XS + 2) + 1.1], 0.5, IRON, 'guns2'));
  }

  // ---------- rigging (drawn as 1-pixel lines after the outline; see renderShip) ----------
  const ropes = [];
  const tip = tipOf();
  K.masts.forEach((M, mi) => {
    const top = M.sails[0].zT + (M.sails[0].type === 'square' ? 0.2 : 0);
    for (const s of [1, -1]) ropes.push([[M.x, 0, top], [M.x - 1.4, s * (W(M.x - 1.4) + 0.2), RAIL(M.x - 1.4)]]);
    if (mi === 0) ropes.push([[M.x, 0, M.top - 0.6], tip]);
    else ropes.push([[M.x, 0, M.top - 0.6], [K.masts[mi - 1].x, 0, K.masts[mi - 1].sails[0].zT + 0.6]]);
  });
  const last = K.masts[K.masts.length - 1];
  ropes.push([[last.x, 0, last.top - 1.0], [XS + 0.6, 0, RAIL(XS) + 0.6]]);
  return { faces: F, ropes, W };
}

// ---------- the junkyard raft ----------
// Logs lashed side by side on barrels, odd boards for a deck, a crate cabin with a tin chimney, a crooked
// mast and a patched bedsheet. It takes the same upgrade parts as the ships.
function raftFaces(K, opt) {
  const look = opt.look || PLAYER_LOOK, frame = opt.frame || 0, pattern = opt.pattern || 'band';
  const WOOD = T(look.wood, [0.25, 0.5, 0.72]), OLD = T(look.tar, [0.3, 0.6]), TRIM = T(look.trim, [0.3, 0.62]), IRON = T(look.iron, [0.4, 0.75]);
  const GOLD = T(look.gold, [0.35, 0.7]), PLATE = T(look.plate, [0.3, 0.55, 0.78]), CLOTH = T([look.sail[2], look.sail[3]], [0.5]), CLOTH_LOW = T([look.sail[1], look.sail[2]], [0.45]);
  const { xs: XS, xb: XB, beam: B, fb: Z } = K, F = [], W = x => (x < XS || x > XB ? -1 : B);
  // barrels under the corners, then the logs: their ends don't line up
  for (const x of [-6.4, 0, 6.4]) for (const s of [1, -1]) F.push(...box([x, s * (B - 0.6), 0.7], 1.9, 1.3, 0.9, OLD, 'barrel'), ...box([x, s * (B - 0.6), 0.7], 0.35, 1.4, 1.0, IRON, 'barrel', { bias: 0.1 }));
  const ends = [[-0.6, 0.4], [0.5, -0.7], [-0.2, 0.9], [0.7, -0.2], [-0.8, 0.5]];
  ends.forEach(([a, b], k) => F.push(...box([(a + b) / 2, (k - 2) * 2.4, Z - 0.5], (XB - XS + b - a) / 2, 1.1, 0.7, k % 2 ? OLD : WOOD, 'log' + k)));
  for (const x of [-7.4, 1.8, 7.6]) F.push(...box([x, 0, Z + 0.35], 0.7, B - 0.3, 0.25, WOOD, 'board', { bias: 0.3 })); // boards across
  F.push(...box([-6.0, 0.4, Z + 2.2], 2.6, 2.7, 2.0, WOOD, 'cabin')); // a crate with a door and a bent chimney
  F.push(...box([-6.0, 0.4, Z + 4.5], 3.1, 3.2, 0.3, TRIM, 'cabin', { bias: 0.3 }));
  F.push({ pts: [[-3.35, -0.4, Z + 0.6], [-3.35, 1.4, Z + 0.6], [-3.35, 1.4, Z + 3.0], [-3.35, -0.4, Z + 3.0]], code: look.glow, group: 'win', hint: [1, 0, 0], bias: 0.4 });
  F.push(...beam([-7.0, 1.6, Z + 4.6], [-7.3, 1.6, Z + 7.4], 0.5, IRON, 'pipe', { bias: 0.5 }));
  F.push(...box([4.6, -3.4, Z + 1.3], 1.1, 1.1, 1.1, OLD, 'crate')); // cargo
  // the mast leans, and so does everything on it
  const mx = 1.6, top = 23.5, lean = z => (z - Z) * 0.09, P = (u, v) => [mx + 0.6 + 2.4 * (1 - u * u) * Math.sin(Math.PI * (0.15 + 0.7 * v)), u * (5.8 + 0.8 * v) * (K.sailWide || 1) + lean(21 - v * 12.5) + u * v * 0.6, 21 - v * 12.5 + u * 0.9];
  F.push(...beam([mx, 0, Z], [mx, lean(top), top], 0.42, WOOD, 'spar'));
  const turn = p => rotZ(p, 1.0, mx), NU = 4, NV = 6;
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const at4 = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => turn(P(-1 + 2 * a / NU, b / NV)));
    const patch = (i === 0 && j === 1) || (i === 2 && j === 4), band = pattern === 'stripes' ? j % 3 === 1 : pattern !== 'plain' && j === 3;
    F.push({ pts: at4, tone: band ? TRIM : patch ? WOOD : j === NV - 1 ? CLOTH_LOW : CLOTH, group: 'sail00', twoSided: true });
  }
  F.push(...beam(turn(P(-1.08, -0.02)), turn(P(1.08, -0.02)), 0.3, WOOD, 'spar'));
  if (pattern === 'emblem') for (const [r, code, off] of [[2.3, look.emblemDark, 0.25], [1.6, look.emblem, 0.35]]) {
    F.push({ pts: Array.from({ length: 10 }, (_, k) => { const a = k / 5 * Math.PI, q = P(Math.cos(a) * r / 6, 0.47 - Math.sin(a) * r / 12.5); return turn([q[0] + off, q[1], q[2]]); }), code, group: 'emblem0', twoSided: true, bias: 0.6 + off, grow: 0.12 });
  }
  const fl = [0, 0.5, -0.5][frame], fy = lean(top);
  F.push({ pts: [[mx - 0.2, fy, top - 1.6], [mx - 3.6, fy + fl, top - 1.2], [mx - 3.4, fy - fl, top], [mx - 0.2, fy, top + 0.1]], tone: T(look.flag, [0.3, 0.62]), group: 'flag', twoSided: true, grow: 0.3 });
  // one iron gun a side
  for (const s of [1, -1]) F.push(...beam([2.4, s * (B - 1.8), Z + 1.0], [2.4, s * (B + 0.8), Z + 1.1], 0.5, IRON, 'guns'));
  // ---------- upgrade parts ----------
  if (opt.bow) F.push(...bowFaces(opt.bow, [XB - 0.6, 0, Z + 0.6]));
  if (opt.figurehead) { // a gilded duck
    F.push(...box([XB - 0.6, 0, Z + 1.3], 1.5, 1.1, 0.8, GOLD, 'fig', { bias: 0.4 }), ...box([XB + 0.5, 0, Z + 2.9], 0.8, 0.8, 0.8, GOLD, 'fig', { bias: 0.5 }), ...beam([XB + 1.0, 0, Z + 2.7], [XB + 2.3, 0, Z + 2.6], 0.35, () => 'f', 'fig', { bias: 0.6 }));
  }
  if (opt.armour) for (const s of [1, -1]) for (let k = 0; k < 5; k++) { // tin sheets nailed along the sides
    const a = XS + 1 + k * 3.7, up = k % 2 ? 0.5 : 0;
    F.push({ pts: [[a, s * (B + 0.4), 0.3], [a + 3.3, s * (B + 0.4), 0.3], [a + 3.3, s * (B + 0.4), Z + 0.9 + up], [a, s * (B + 0.4), Z + 0.9 + up]], tone: PLATE, group: 'armour', bias: 0.9, hint: [0, s, 0] });
  }
  if (opt.cannons) for (const [x, s] of [[7.6, 1], [7.6, -1], [-9.0, 1], [-9.0, -1]]) {
    const a = x > 0 ? 0.75 : 2.35, dx = Math.cos(a), dy = Math.sin(a) * s, y = s * (B - 1.4);
    F.push(...beam([x, y, Z + 0.2], [x, y, Z + 1.4], 0.4, WOOD, 'guns2'), ...beam([x - dx, y - dy, Z + 1.6], [x + dx * 3, y + dy * 3, Z + 1.9], 0.55, IRON, 'guns2'));
  }
  const ropes = [[[mx, lean(top), top - 1], [XB - 0.6, 0, Z + 0.3]], [[mx, lean(top), top - 1], [-3.2, 3.0, Z + 4.6]], [[mx, lean(20), 20], [mx - 1, B, Z]], [[mx, lean(20), 20], [mx - 1, -B, Z]]];
  return { faces: F, ropes, W };
}

// the holes in a torn sail (row × 4 + column), by mast and sail
const TORN = [[7, 20, 22, 9], [4, 21, 23], [6, 20, 23]];

const LINE = { spike: null, dragon: 'o', hull: 'o', cabin: 'o', spar: 'd', guns: 'm', guns2: 'm', mortar: 'o', flag: null, win: null, fig: 'y', armour: 'm', jib: 'c' };
const lineFor = (g, look) => look.line && (g === 'spar' || g === 'hull' || g === 'cabin') ? look.line : g.startsWith('sail') ? look.sail[0] : g.startsWith('emblem') ? null : (g in LINE ? LINE[g] : 'o');

// Draw one ship. Returns rows of codes: the ship only, no foam.
export function renderShip(K, { frame = 0, heading = 0, look = PLAYER_LOOK, ...opt } = {}) {
  const w = K.size, h = K.size, [ax, ay] = K.anchor;
  const { faces, ropes } = shipFaces(K, { frame, look, ...opt });
  const { code, grp, dep, cam } = draw(faces, { w, h, ax, ay, heading });
  // inner lines: the part behind gets a dark line where a nearer part covers it
  const out = code.map(r => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (code[y][x] === '.') continue;
    const mine = grp[y][x];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const yy = y + b, xx = x + a;
      if (yy < 0 || xx < 0 || yy >= h || xx >= w || code[yy][xx] === '.') continue;
      const other = grp[yy][xx];
      if (other === mine) continue;
      if (/^(guns|flag|win|emblem)/.test(other) || /^(guns|win|emblem)/.test(mine)) continue;
      if (mine.startsWith('sail') && other.startsWith('emblem')) continue;
      if (dep[yy][xx] > dep[y][x] + 0.8) { const l = lineFor(mine, look); if (l) { out[y][x] = l; } break; }
    }
  }
  // tidy: a lone pixel inside one material takes that material's colour
  const tidy = out.map(r => r.slice());
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const c = out[y][x];
    if (c === '.' || /^(guns|flag|win|emblem|fig)/.test(grp[y][x])) continue;
    const n = [out[y - 1][x], out[y + 1][x], out[y][x - 1], out[y][x + 1]];
    if (n.every(v => v === n[0]) && n[0] !== c && n[0] !== '.' && grp[y - 1][x] === grp[y][x]) tidy[y][x] = n[0];
  }
  // ink outline (4-way, so diagonals step cleanly)
  const fin = tidy.map(r => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (tidy[y][x] !== '.') continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => tidy[y + b]?.[x + a] && tidy[y + b][x + a] !== '.')) fin[y][x] = 'O';
  }
  // rigging: 1-pixel lines, drawn only where they pass in front, never outlined
  for (const [A, B] of ropes) {
    const P = cam.screen(A), Q = cam.screen(B);
    const n = Math.ceil(Math.max(Math.abs(Q[0] - P[0]), Math.abs(Q[1] - P[1]))) * 2;
    let prev = null;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = Math.floor(P[0] + (Q[0] - P[0]) * t), y = Math.floor(P[1] + (Q[1] - P[1]) * t), d = P[2] + (Q[2] - P[2]) * t;
      if (x < 0 || y < 0 || x >= w || y >= h || (prev && prev[0] === x && prev[1] === y)) continue;
      prev = [x, y];
      const here = fin[y][x];
      if (here === '.' || here === 'O' || d > dep[y][x] + 0.3) {
        if (here === '.') continue; // ropes over open sea are left out: they flicker at this size
        if (/^(guns|flag|win|emblem|fig)/.test(grp[y][x] || '')) continue;
        fin[y][x] = here === 'O' ? 'O' : look.rope;
      }
    }
  }
  return fin.map(r => r.join(''));
}
