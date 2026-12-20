// Sculpted sprites: round shapes (ellipsoids and tubes) in a little 3D space
// facing the viewer, drawn into one pixel grid with a depth test and lit by
// ONE light from the top left. Everything a sprite is made of shares that
// light, that depth and one outline, so the parts read as one body.
//
// Screen space: x right, y down, z towards the viewer.

const L = (() => { const v = [-0.62, -0.78, 0.9]; const l = Math.hypot(...v); return v.map(a => a / l); })();

// ellipsoid: c [x, y, z], r [rx, ry, rz]
export const ell = (id, c, r, ramp, extra = {}) => ({ kind: 'ell', id, c, r, ramp, ...extra });
// tube from a to b, radius ra at a and rb at b (round ends)
export const tube = (id, a, b, ra, rb, ramp, extra = {}) => ({ kind: 'tube', id, a, b, ra, rb: rb ?? ra, ramp, ...extra });
// a tube along a list of points (a bent limb, a tentacle, a tail)
export const chain = (id, pts, ra, rb, ramp, extra = {}) => pts.slice(1).map((p, i) => tube(id, pts[i], p, ra + (rb - ra) * i / (pts.length - 1), ra + (rb - ra) * (i + 1) / (pts.length - 1), ramp, extra));
// flat shape (a fin, a flag): polygon at depth z with a fixed normal
export const flat = (id, pts, z, n, ramp, extra = {}) => ({ kind: 'flat', id, pts, z, n, ramp, ...extra });

function hitEll(p, x, y) {
  const [cx, cy, cz] = p.c, [rx, ry, rz] = p.r;
  const dx = (x - cx) / rx, dy = (y - cy) / ry, q = dx * dx + dy * dy;
  if (q > 1) return null;
  const s = Math.sqrt(1 - q);
  return { z: cz + rz * s, n: [dx / rx, dy / ry, s / rz], u: dx, v: dy, w: s };
}
function hitTube(p, x, y) {
  // the nearest point on the segment, in screen x and y; depth and radius run along it
  const [ax, ay, az] = p.a, [bx, by, bz] = p.b;
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-6;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
  const px = ax + dx * t, py = ay + dy * t, pz = az + (bz - az) * t;
  const r = p.ra + (p.rb - p.ra) * t;
  const ex = x - px, ey = y - py, d2 = ex * ex + ey * ey;
  if (d2 > r * r) return null;
  const s = Math.sqrt(r * r - d2);
  return { z: pz + s, n: [ex, ey, s], u: t, v: Math.sqrt(d2) / r * Math.sign(ex * dy - ey * dx || 1), w: s / r };
}
function hitFlat(p, x, y) {
  let inside = false;
  const pts = p.pts;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside ? { z: p.z, n: p.n, u: 0, v: 0, w: 1 } : null;
}
const HIT = { ell: hitEll, tube: hitTube, flat: hitFlat };

// Pick a code from a ramp (dark -> light) by the light on a normal.
// lift moves a part lighter (+) or darker (-) without changing its ramp.
export function lightCode(n, ramp, lift = 0) {
  const l = Math.hypot(...n) || 1;
  const d = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / l;
  const t = Math.max(0, Math.min(0.999, (d + 0.1) / 1.12 + lift));
  return ramp[Math.floor(t * ramp.length)];
}

// Draw the primitives. Returns per-pixel code, id, depth and surface info.
// A primitive with cut(x, y, hit) returning true leaves that pixel out.
export function sculpt(w, h, prims, { water = null } = {}) {
  const code = Array.from({ length: h }, () => Array(w).fill('.'));
  const id = Array.from({ length: h }, () => Array(w).fill(null));
  const zb = Array.from({ length: h }, () => Array(w).fill(-1e9));
  const info = Array.from({ length: h }, () => Array(w).fill(null));
  for (const p of prims) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (water != null && y >= water) continue;
      const hit = HIT[p.kind](p, x + 0.5, y + 0.5);
      if (!hit) continue;
      const z = hit.z + (p.bias || 0);
      if (z <= zb[y][x]) continue;
      if (p.cut && p.cut(x, y, hit)) continue;
      zb[y][x] = z; id[y][x] = p.id; info[y][x] = { ...hit, p };
      code[y][x] = p.paint ? p.paint(x, y, hit) ?? lightCode(hit.n, p.ramp, p.lift) : lightCode(hit.n, p.ramp, p.lift);
    }
  }
  return { code, id, zb, info, w, h };
}

// Finish a sculpted sprite: inner lines where a nearer part covers a farther
// one (the farther part gets its darkest shade), then the ink outline.
// lines: { id: code } for the line colour of each part (default: its ramp's darkest)
export function finish(S, { lines = {}, gap = 1.6, outlineCode = 'O', noLine = [] } = {}) {
  const { code, id, zb, info, w, h } = S;
  const out = code.map(r => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (code[y][x] === '.') continue;
    if (noLine.includes(id[y][x])) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const yy = y + b, xx = x + a;
      if (yy < 0 || xx < 0 || yy >= h || xx >= w || code[yy][xx] === '.') continue;
      if (id[yy][xx] === id[y][x] || noLine.includes(id[yy][xx])) continue;
      if (zb[yy][xx] > zb[y][x] + gap) { out[y][x] = lines[id[y][x]] ?? info[y][x].p.ramp[0]; break; }
    }
  }
  if (!outlineCode) return out;
  const fin = out.map(r => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (out[y][x] !== '.') continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => out[y + b]?.[x + a] && out[y + b][x + a] !== '.')) fin[y][x] = outlineCode;
  }
  return fin;
}

// foam where a body meets the water line (row wl): returns a list of [x, y]
export function waterline(g, wl, frame = 0) {
  const pts = [];
  const w = g[0].length;
  for (let x = 0; x < w; x++) {
    const above = g[wl - 1]?.[x];
    if (above && above !== '.' && g[wl][x] === '.') pts.push([x, wl, (x + frame) % 3 === 0 ? 'a' : 'L']);
  }
  return pts;
}
