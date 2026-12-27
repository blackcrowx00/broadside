// A small 3D-to-pixels drawer for the "more realistic" sketches (Node only; not shipped).
// Unlike poly3d.js it lights every pixel, not every face: curved sails and hulls shade smoothly, one part
// throws a shadow on another, and everything throws a shadow on the ground or the water. The light is then
// cut to a short ramp of colours per material, so the result is still real pixel art at the game's own size.
// Model axes as in fleet.js: x forward / east, y port / north, z up.
import zlib from 'node:zlib';
import fs from 'node:fs';

export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const hash = (a, b = 0, c = 0) => { let h = (Math.floor(a) * 374761393 + Math.floor(b) * 668265263 + Math.floor(c) * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, k = 0) { // smooth value noise, 0..1
  const X = Math.floor(x), Y = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), l = (a, b, t) => a + (b - a) * t;
  return l(l(hash(X, Y, k), hash(X + 1, Y, k), u), l(hash(X, Y + 1, k), hash(X + 1, Y + 1, k), u), v);
}
export const fbm = (x, y, k = 0) => (noise(x, y, k) * 4 + noise(x * 2, y * 2, k + 1) * 2 + noise(x * 4, y * 4, k + 2)) / 7;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

// ---------- building a mesh ----------
export class Mesh {
  constructor() { this.t = []; this.g = 0; this.ropes = []; }
  group() { this.g++; return this; }
  tri(p, m, n, uv = [[0, 0], [1, 0], [0, 1]]) { n ||= Array(3).fill(nrm(cross(sub(p[1], p[0]), sub(p[2], p[0])))); this.t.push({ p, n, uv, m, g: this.g }); }
  quad(a, b, c, d, m, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.tri([a, b, c], m, null, [uv[0], uv[1], uv[2]]); this.tri([a, c, d], m, null, [uv[0], uv[2], uv[3]]); return this; }
  // f(u, v) -> point, u and v in 0..1, shaded smoothly
  surf(f, nu, nv, m, uv = (u, v) => [u, v]) {
    const e = 1e-3, N = (u, v) => { const a = f(Math.min(1, u + e), v), b = f(Math.max(0, u - e), v), c = f(u, Math.min(1, v + e)), d = f(u, Math.max(0, v - e)); const n = cross(sub(a, b), sub(c, d)); return Math.hypot(...n) < 1e-12 ? null : nrm(n); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv]), P = q.map(([u, v]) => f(u, v)), mid = N((i + 0.5) / nu, (j + 0.5) / nv) || [0, 0, 1], n = q.map(([u, v]) => N(u, v) || mid), w = q.map(([u, v]) => uv(u, v));
      for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) this.t.push({ p: [P[a], P[b], P[c]], n: [n[a], n[b], n[c]], uv: [w[a], w[b], w[c]], m, g: this.g });
    }
    return this;
  }
  // a round bar along a list of points; r: a number or f(0..1)
  tube(pts, r, m, sides = 6) {
    const R = typeof r === 'function' ? r : () => r, n = pts.length;
    const ring = pts.map((p, i) => { const d = nrm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), s = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e1 = nrm(cross(d, s)), e2 = cross(d, e1); return Array.from({ length: sides + 1 }, (_, k) => { const a = k / sides * 2 * Math.PI, q = e1.map((v, j) => v * Math.cos(a) + e2[j] * Math.sin(a)); return { n: q, p: p.map((v, j) => v + q[j] * R(i / (n - 1))) }; }); });
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
      const a = ring[i][k], b = ring[i][k + 1], c = ring[i + 1][k + 1], d = ring[i + 1][k], U = [[k / sides, i / (n - 1)], [(k + 1) / sides, i / (n - 1)], [(k + 1) / sides, (i + 1) / (n - 1)], [k / sides, (i + 1) / (n - 1)]];
      this.t.push({ p: [a.p, b.p, c.p], n: [a.n, b.n, c.n], uv: [U[0], U[1], U[2]], m, g: this.g }, { p: [a.p, c.p, d.p], n: [a.n, c.n, d.n], uv: [U[0], U[2], U[3]], m, g: this.g });
    }
    return this;
  }
  // a box; uv runs in model units, so planks and stones keep their size
  box(x0, x1, y0, y1, z0, z1, m, top = m) {
    const u = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], m, u(x0, x1, z0, z1)); this.quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], m, u(x1, x0, z0, z1));
    this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], m, u(y0, y1, z0, z1)); this.quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], m, u(y1, y0, z0, z1));
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], top, u(x0, x1, y0, y1)); return this;
  }
  ball(c, r, m, bump = 0, k = 0, n = 10) {
    const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r];
    return this.surf((u, v) => { const a = u * 2 * Math.PI, b = (v - 0.5) * Math.PI, d = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)], q = 1 + bump * (fbm(d[0] * 1.7 + 9 + k * 5, d[1] * 1.7 + d[2] * 2.1 + 9, k) - 0.5) * 2; return [c[0] + d[0] * rx * q, c[1] + d[1] * ry * q, c[2] + d[2] * rz * q]; }, n * 2, n, m);
  }
  add(o, f = p => p, fn = f0 => f0) { const G = this.g + 1; for (const t of o.t) { this.t.push({ ...t, p: t.p.map(f), n: t.n.map(fn), g: t.g + G }); this.g = Math.max(this.g, t.g + G); } for (const r of o.ropes) this.ropes.push({ ...r, a: f(r.a), b: f(r.b) }); return this; }
}
export function turned(mesh, { heading = 0, roll = 0, pitch = 0, scale = 1, at = [0, 0, 0] }) {
  const [ch, sh, cr, sr, cp, sp] = [Math.cos(heading), Math.sin(heading), Math.cos(roll), Math.sin(roll), Math.cos(pitch), Math.sin(pitch)];
  const R = ([x, y, z]) => { [y, z] = [y * cr - z * sr, y * sr + z * cr]; [x, z] = [x * cp - z * sp, x * sp + z * cp]; return [x * ch - y * sh, x * sh + y * ch, z]; };
  return new Mesh().add(mesh, p => R(p).map((v, i) => v * scale + at[i]), R);
}

// ---------- drawing ----------
// mats: name -> { ramp: [hex, dark to light], tex?(u, v, P) -> lighter/darker by, or { d, m: another material, cut: true },
//   edge: outline colour, glow: ignores the light, thru: how much sun shines through (cloth), pri: small things that must not be lost }
export function render(mesh, { w, h, ax, ay, view = 55, sun = [-1, 0.75, 1.35], mats, ss = 4, amb = 0.3, dif = 0.72, ground = 0, lines = 1.6, outline = 1, shadows = true }) {
  const f = view * Math.PI / 180, S = Math.sin(f), C = Math.cos(f), V = [0, -C, S], L = nrm(sun);
  const X = nrm(cross([0, 0, 1], L)), Y = cross(L, X), names = Object.keys(mats), idx = Object.fromEntries(names.map((n, i) => [n, i]));
  const W = w * ss, H = h * ss, dep = new Float32Array(W * H).fill(-1e9), mat = new Int16Array(W * H).fill(-1), lit = new Float32Array(W * H), grp = new Int32Array(W * H);
  const fill = (pts, inside, bw, bh) => { // walk the pixels of a flat triangle with their weights
    const [[x0, y0], [x1, y1], [x2, y2]] = pts, A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(A) < 1e-9) return;
    for (let y = Math.max(0, Math.floor(Math.min(y0, y1, y2))); y <= Math.min(bh - 1, Math.ceil(Math.max(y0, y1, y2))); y++) for (let x = Math.max(0, Math.floor(Math.min(x0, x1, x2))); x <= Math.min(bw - 1, Math.ceil(Math.max(x0, x1, x2))); x++) {
      const px = x + 0.5, py = y + 0.5, b = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) / A, c = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) / A, a = 1 - b - c;
      if (a >= -1e-4 && b >= -1e-4 && c >= -1e-4) inside(x, y, a, b, c);
    }
  };
  // the sun's own view, for shadows
  let lo = [1e9, 1e9], hi = [-1e9, -1e9]; const T = mesh.t.map(t => t.p.map(p => [dot(p, X), dot(p, Y), dot(p, L)]));
  for (const t of T) for (const p of t) for (const i of [0, 1]) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); }
  const k = 3, mw = Math.ceil((hi[0] - lo[0]) * k) + 4, mh = Math.ceil((hi[1] - lo[1]) * k) + 4, sm = new Float32Array(mw * mh).fill(-1e9);
  const cutAt = (t, a, b, c) => { const m = mats[t.m]; if (!m.tex) return null; const u = t.uv[0][0] * a + t.uv[1][0] * b + t.uv[2][0] * c, v = t.uv[0][1] * a + t.uv[1][1] * b + t.uv[2][1] * c, P = [0, 1, 2].map(i => t.p[0][i] * a + t.p[1][i] * b + t.p[2][i] * c); return m.tex(u, v, P); };
  if (shadows) T.forEach((q, i) => { const t = mesh.t[i]; if (mats[t.m].glow) return; fill(q.map(p => [(p[0] - lo[0]) * k + 2, (p[1] - lo[1]) * k + 2]), (x, y, a, b, c) => { const r = cutAt(t, a, b, c); if (r && r.cut) return; const d = q[0][2] * a + q[1][2] * b + q[2][2] * c; if (d > sm[y * mw + x]) sm[y * mw + x] = d; }, mw, mh); });
  const shade = (P, bias = 0.7) => { const x = Math.floor((dot(P, X) - lo[0]) * k + 2), y = Math.floor((dot(P, Y) - lo[1]) * k + 2); return x >= 0 && y >= 0 && x < mw && y < mh && sm[y * mw + x] > dot(P, L) + bias ? 1 : 0; };
  const scr = p => [ax + p[0], ay - (p[1] * S + p[2] * C)];
  for (const t of mesh.t) fill(t.p.map(p => scr(p).map(v => v * ss)), (x, y, a, b, c) => {
    const P = [0, 1, 2].map(i => t.p[0][i] * a + t.p[1][i] * b + t.p[2][i] * c), d = dot(P, V), o = y * W + x; if (d <= dep[o]) return;
    let m = mats[t.m], mi = idx[t.m], r = cutAt(t, a, b, c), add = 0; if (r && r.cut) return; if (typeof r === 'number') add = r; else if (r) { add = r.d || 0; if (r.m) { m = mats[r.m]; mi = idx[r.m]; } }
    let n = nrm([0, 1, 2].map(i => t.n[0][i] * a + t.n[1][i] * b + t.n[2][i] * c)), back = dot(n, V) < 0; if (back) n = n.map(v => -v);
    let s = dot(n, L); if (m.thru && s < 0) s = -s * m.thru; s = Math.max(0, s); if (shadows && s > 0 && shade(P)) s *= m.thru ? 0.5 : 0.22;
    dep[o] = d; mat[o] = mi; grp[o] = t.g; lit[o] = m.glow ? 1 : amb + dif * s + 0.07 * n[2] + 0.08 * -n[1] + add;
  }, W, H);
  // down to game pixels: the material that covers most of a pixel wins
  const col = Array(w * h).fill(null), D = new Float32Array(w * h).fill(-1e9), G = new Int32Array(w * h), Lt = new Float32Array(w * h), Mt = new Int16Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const seen = new Map(); let n = 0;
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const o = (y * ss + j) * W + x * ss + i; if (mat[o] < 0) continue; n++; const e = seen.get(mat[o]) || { n: 0, l: 0, d: -1e9, g: 0 }; e.n += mats[names[mat[o]]].pri || 1; e.c = (e.c || 0) + 1; e.l += lit[o]; if (dep[o] > e.d) { e.d = dep[o]; e.g = grp[o]; } seen.set(mat[o], e); }
    if (n < ss * ss * 0.42) continue;
    const [mi, e] = [...seen].sort((p, q) => q[1].n - p[1].n)[0], o = y * w + x; Mt[o] = mi; Lt[o] = e.l / e.c; D[o] = e.d; G[o] = e.g;
  }
  const near = (x, y, fn) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + a, yy = y + b; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; if (fn(yy * w + xx, a, b)) return true; } return false; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x; if (Mt[o] < 0) continue; const m = mats[names[Mt[o]]], R = m.ramp; let i = Math.max(0, Math.min(R.length - 1, Math.floor(Lt[o] * R.length)));
    if (lines && !m.glow && near(x, y, q => Mt[q] >= 0 && G[q] !== G[o] && D[q] > D[o] + lines)) i = Math.max(0, i - 2);
    col[o] = hex(R[i]);
  }
  if (outline) { const out = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * w + x; if (Mt[o] >= 0) continue; let e = null; near(x, y, (q, a, b) => { if (Mt[q] < 0) return false; if (outline === 1 || b < 0 || a < 0) { e = mats[names[Mt[q]]].edge || '#2a1826'; return true; } return false; }); if (e) out.push([o, hex(e)]); } for (const [o, c] of out) col[o] = c; }
  for (const r of mesh.ropes) { const a = scr(r.a), b = scr(r.b), da = dot(r.a, V), db = dot(r.b, V), n = Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))) + 1; for (let i = 0; i <= n; i++) { const t = i / n, x = Math.floor(a[0] + (b[0] - a[0]) * t), y = Math.floor(a[1] + (b[1] - a[1]) * t), o = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || da + (db - da) * t < D[o] - 0.4) continue; if (r.every && i % r.every) continue; col[o] = hex(r.c); } }
  // the shadow it throws on the ground (height `ground`)
  const shadow = new Uint8Array(w * h); if (shadows) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0; for (const [i, j] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) n += shade([x + i - ax, (ay - (y + j) - ground * C) / S, ground], 0.3); shadow[y * w + x] = n >= 2 ? 1 : 0; }
  return { w, h, col, shadow, ax, ay };
}

// ---------- pictures ----------
export class Pic {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); }
  set(x, y, c, a = 1) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const o = (y * this.w + x) * 4, b = this.d[o + 3] / 255, n = a + b * (1 - a); if (!n) return; for (let i = 0; i < 3; i++) this.d[o + i] = Math.round((c[i] * a + this.d[o + i] * b * (1 - a)) / n); this.d[o + 3] = Math.round(n * 255); }
  put(img, x, y, { shadow = 0, tint = [24, 20, 52], only } = {}) { // x, y: where its anchor goes
    const X = Math.round(x) - img.ax, Y = Math.round(y) - img.ay;
    for (let j = 0; j < img.h; j++) for (let i = 0; i < img.w; i++) { const o = j * img.w + i; if (only !== 'body' && shadow && img.shadow[o]) this.set(X + i, Y + j, tint, shadow); if (only !== 'shadow' && img.col[o]) this.set(X + i, Y + j, img.col[o]); }
  }
  save(file) { fs.writeFileSync(file, this.png()); }
  png() {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h); for (let y = 0; y < this.h; y++) Buffer.from(this.d.buffer, y * this.w * 4, this.w * 4).copy(raw, y * (this.w * 4 + 1) + 1);
    const tab = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const v of b) c = tab[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
    const chunk = (t, b) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), q = Buffer.concat([Buffer.from(t), b]); l.writeUInt32BE(b.length); e.writeUInt32BE(crc(q)); return Buffer.concat([l, q, e]); }, head = Buffer.alloc(13); head.writeUInt32BE(this.w, 0); head.writeUInt32BE(this.h, 4); head[8] = 8; head[9] = 6;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  }
  big(k) { const p = new Pic(this.w * k, this.h * k); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const s = ((y / k | 0) * this.w + (x / k | 0)) * 4, o = (y * p.w + x) * 4; for (let i = 0; i < 4; i++) p.d[o + i] = this.d[s + i]; } return p; }
}
