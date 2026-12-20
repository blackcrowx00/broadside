// The player's sloop as flat faces (see poly3d.js). 32 x 32, any heading.
import { draw, tone } from './poly3d.js';
import { hullShape } from './ships.js';

const WOOD = tone(['d', 'w', 'W', 'h'], [0.25, 0.5, 0.72]);
const DARKWOOD = tone(['o', 'd', 'w'], [0.3, 0.6]);
const BLUE = tone(['p', 'P', 'l'], [0.3, 0.62]);
const CLOTH = tone(['S', 'E'], [0.5]);
const CLOTH_LOW = tone(['s', 'S'], [0.4]);
const IRON = tone(['m', 'M', 'n'], [0.4, 0.75]);

const XS = -10.5, XB = 10.5;
const W = hullShape({ xs: XS, xb: XB, beam: 4.6 });
const RAIL = (x) => 5.2 + 0.9 * (x / XB) ** 2;
const DECK = (x) => RAIL(x) - 1.5;

function plan(inset = 0) {
  // outline seen from above, anticlockwise: starboard side stern -> bow, then port side bow -> stern
  const xs = [-10.5, -9.2, -7.5, -5.5, -3.5, -1.5, 0.5, 2.5, 4.5, 6.3, 7.9, 9.2, 10.1];
  const pts = [];
  for (const x of xs) pts.push([Math.min(x, XB - 0.4 - inset * 1.5), -(Math.max(0, W(x) - inset))]);
  pts.push([XB - inset * 1.8, 0]);
  for (const x of xs.slice().reverse()) pts.push([Math.min(x, XB - 0.4 - inset * 1.5), Math.max(0, W(x) - inset)]);
  if (inset) for (const p of pts) p[0] = Math.max(p[0], XS + inset);
  return pts;
}
const at = (pts, zf) => pts.map(([x, y]) => [x, y, typeof zf === 'function' ? zf(x) : zf]);

// a thin square beam from a to b
function beam(a, b, r, code, group, extra = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d);
  const u = d.map(v => v / l);
  let side = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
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

function brace(p, b = 0.55, mx = 0.6) {
  const c = Math.cos(b), s = Math.sin(b);
  return [(p[0] - mx) * c - p[1] * s + mx, (p[0] - mx) * s + p[1] * c, p[2]];
}

export function sloopFaces(frame) {
  const F = [];
  const outer = plan(0), inner = plan(0.9);
  // hull sides in three bands: dark wood, the player's blue stripe, wood
  const bands = [[0, 1.6, DARKWOOD], [1.6, null, WOOD]];
  for (let i = 0; i < outer.length; i++) {
    const p = outer[i], q = outer[(i + 1) % outer.length];
    for (const [z0, z1, tn] of bands) {
      const top = (x) => z1 ?? RAIL(x);
      F.push({ pts: [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], top(q[0])], [p[0], p[1], top(p[0])]], tone: tn, group: 'hull', layer: 0, hint: [(p[0] + q[0]) * 0.15, (p[1] + q[1]) / 2, 0] });
    }
  }
  // rail cap, the inside of the bulwark, then the deck seen through the opening
  F.push({ pts: at(outer, RAIL).reverse(), code: 'P', group: 'hull', layer: 1, hint: [0, 0, 1] });
  F.push({ pts: at(inner, RAIL).reverse(), code: 'd', group: 'hull', layer: 2, grow: 0, hint: [0, 0, 1] });
  F.push({ pts: at(inner, DECK).reverse(), code: 'W', group: 'hull', layer: 3, clip: at(inner, RAIL), grow: 0, hint: [0, 0, 1] });
  // a hatch on the deck
  F.push({ pts: [[3, -1, DECK(3) + 0.05], [5, -1, DECK(5) + 0.05], [5, 1, DECK(5) + 0.05], [3, 1, DECK(3) + 0.05]].reverse(), code: 'd', group: 'hull', layer: 4, clip: at(inner, RAIL), grow: 0, hint: [0, 0, 1] });
  // cabin at the stern
  const cx0 = -10.0, cx1 = -7.4, cw = 2.6, cz = RAIL(-8.7) + 0.9;
  const C = (x, y, z) => [x, y, z];
  F.push({ pts: [C(cx0, -cw, cz), C(cx1, -cw, cz), C(cx1, cw, cz), C(cx0, cw, cz)], code: 'h', group: 'cabin', hint: [0, 0, 1] });
  F.push({ pts: [C(cx1, -cw, 3), C(cx1, cw, 3), C(cx1, cw, cz), C(cx1, -cw, cz)], tone: WOOD, group: 'cabin', hint: [1, 0, 0] });
  F.push({ pts: [C(cx0, cw, 3), C(cx0, -cw, 3), C(cx0, -cw, cz), C(cx0, cw, cz)], tone: WOOD, group: 'cabin', hint: [-1, 0, 0] });
  F.push({ pts: [C(cx0, -cw, 3), C(cx1, -cw, 3), C(cx1, -cw, cz), C(cx0, -cw, cz)], tone: WOOD, group: 'cabin', hint: [0, -1, 0] });
  F.push({ pts: [C(cx1, cw, 3), C(cx0, cw, 3), C(cx0, cw, cz), C(cx1, cw, cz)], tone: WOOD, group: 'cabin', hint: [0, 1, 0] });
  // gun ports with iron muzzles: three a side, and chasers at bow and stern
  for (const gx of [-4.5, -0.5, 3.5]) for (const s of [1, -1]) {
    const y = s * (W(gx) + 0.06), z0 = 2.6, z1 = 3.9;
    const pts = [[gx - 0.6, y, z0], [gx + 0.6, y, z0], [gx + 0.6, y, z1], [gx - 0.6, y, z1]];
    F.push({ pts, code: 'o', group: 'hull', layer: 0, bias: 0.3, grow: 0.25, hint: [0, s, 0] });
    F.push(...beam([gx, s * (W(gx) - 0.2), 3.25], [gx, s * (W(gx) + 1.0), 3.25], 0.32, IRON, 'guns'));
  }
  F.push(...beam([8.4, 0, DECK(8.4) + 0.6], [10.9, 0, DECK(8.4) + 0.9], 0.36, IRON, 'guns'));
  F.push(...beam([-9.8, 0, cz + 0.4], [-11.6, 0, cz + 0.4], 0.36, IRON, 'guns'));
  // bowsprit and mast
  F.push(...beam([8.6, 0, 5.0], [13.8, 0, 6.6], 0.34, WOOD, 'spar'));
  F.push(...beam([0.6, 0, 3.2], [0.6, 0, 22.6], 0.42, WOOD, 'spar'));
  // the main sail: a curved sheet in a 4 x 4 mesh, with the blue stripe in the third row
  const zT = 20.0, zB = 7.2, NU = 4, NV = 4;
  const V = (iu, iv) => {
    const u = -1 + 2 * iu / NU, v = iv / NV;
    const hw = 6.0 + 1.0 * v;
    const bul = 3.4 * (1 - u * u) * Math.sin(Math.PI * (0.15 + 0.7 * v));
    return brace([1.2 + bul, u * hw, zT - v * (zT - zB)]);
  };
  for (let iv = 0; iv < NV; iv++) for (let iu = 0; iu < NU; iu++) {
    F.push({ pts: [V(iu, iv), V(iu + 1, iv), V(iu + 1, iv + 1), V(iu, iv + 1)], tone: iv === 2 ? BLUE : iv === 3 ? CLOTH_LOW : CLOTH, group: 'sail', twoSided: true, bias: 0 });
  }
  F.push(...beam(brace([1.0, -6.4, 20.2]), brace([1.0, 6.4, 20.2]), 0.3, WOOD, 'spar'));
  // jib
  F.push({ pts: [[12.8, 0, 6.4], [2.4, 0, 20.8], [6.4, 0, 5.8]], tone: CLOTH, group: 'jib', twoSided: true });
  // flag at the masthead, rippling
  const fl = [0, 0.5, -0.5][frame];
  F.push({ pts: [[0.8, 0, 21.0], [2.4, fl, 21.2], [2.4, fl, 22.8], [0.8, 0, 22.6]], tone: BLUE, group: 'flag', twoSided: true, grow: 0.3 });
  F.push({ pts: [[2.4, fl, 21.2], [4.0, -fl * 0.5, 21.5], [4.0, -fl * 0.5, 22.6], [2.4, fl, 22.8]], tone: BLUE, group: 'flag', twoSided: true, grow: 0.3 });
  return F;
}

const LINE = { hull: 'o', cabin: 'o', sail: 'c', jib: 'c', spar: 'd', guns: 'm', flag: 'p' };
export function renderSloop(frame, { w = 32, h = 32, ax = 16, ay = 20, heading = 0 } = {}) {
  const { code, grp, dep } = draw(sloopFaces(frame), { w, h, ax, ay, heading });
  // inner lines: the part behind gets its own dark line where a nearer part covers it
  const out = code.map(r => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (code[y][x] === '.') continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const yy = y + b, xx = x + a;
      if (yy < 0 || xx < 0 || yy >= h || xx >= w || code[yy][xx] === '.') continue;
      if (grp[yy][xx] === grp[y][x]) continue;
      if (grp[y][x] === 'guns' || grp[yy][xx] === 'guns' || grp[yy][xx] === 'flag') continue;
      if (dep[yy][xx] > dep[y][x] + 0.8) { out[y][x] = LINE[grp[y][x]] || 'o'; break; }
    }
  }
  // ink outline
  const fin = out.map(r => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (out[y][x] !== '.') continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => out[y + b]?.[x + a] && out[y + b][x + a] !== '.')) fin[y][x] = 'O';
  }
  return fin.map(r => r.join(''));
}
