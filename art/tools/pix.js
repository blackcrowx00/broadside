// Small 2D pixel helpers for hand-built sprites: grids of one-character codes.
// '.' is clear. Light comes from the top left.

export function grid(w, h, fill = '.') { return Array.from({ length: h }, () => Array(w).fill(fill)); }
export function fromRows(rows) { return rows.map(r => r.split('')); }
export function rows(g) { return g.map(r => r.join('')); }
export function clone(g) { return g.map(r => r.slice()); }
export const W = (g) => g[0].length;
export const H = (g) => g.length;
export function get(g, x, y) { return (y < 0 || x < 0 || y >= g.length || x >= g[0].length) ? '.' : g[y][x]; }
export function set(g, x, y, c) { if (y >= 0 && x >= 0 && y < g.length && x < g[0].length) g[y][x] = c; }

// lay src over dst at (x, y); '.' in src stays see-through
export function paste(dst, src, x = 0, y = 0, { flip = false } = {}) {
  const s = Array.isArray(src[0]) ? src : fromRows(src);
  for (let j = 0; j < s.length; j++) for (let i = 0; i < s[0].length; i++) {
    const c = s[j][flip ? s[0].length - 1 - i : i];
    if (c !== '.') set(dst, x + i, y + j, c);
  }
  return dst;
}
export function flipX(g) { return g.map(r => r.slice().reverse()); }
export function shift(g, dx, dy) {
  const out = grid(W(g), H(g));
  for (let j = 0; j < H(g); j++) for (let i = 0; i < W(g); i++) set(out, i + dx, j + dy, g[j][i]);
  return out;
}
// replace codes using a map
export function recolor(g, map) { return g.map(r => r.map(c => map[c] ?? c)); }

// ---- masks: boolean grids built from shapes
export function mask(w, h) { return Array.from({ length: h }, () => Array(w).fill(false)); }
export function ellipse(m, cx, cy, rx, ry, on = true) {
  for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    if (dx * dx + dy * dy <= 1) m[y][x] = on;
  }
  return m;
}
export function rect(m, x0, y0, x1, y1, on = true) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (m[y] && x >= 0 && x < m[0].length) m[y][x] = on;
  return m;
}
export function poly(m, pts, on = true) {
  for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length; x++) {
    const px = x + 0.5, py = y + 0.5;
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) m[y][x] = on;
  }
  return m;
}
// thick line
export function stroke(m, x0, y0, x1, y1, r, on = true) {
  for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length; x++) {
    const px = x + 0.5, py = y + 0.5, dx = x1 - x0, dy = y1 - y0;
    const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(px - x0 - dx * t, py - y0 - dy * t) <= r) m[y][x] = on;
  }
  return m;
}
const on = (m, x, y) => y >= 0 && x >= 0 && y < m.length && x < m[0].length && m[y][x];

// Shade a mask with a ramp (dark -> light), lit from the top left:
// pixels near a top/left edge get the light shades, near a bottom/right edge the dark ones.
// rim: how many pixels deep the light and dark bands go.
export function shade(m, ramp, { rim = 1, base = null, dark = 1 } = {}) {
  const n = ramp.length;
  const mid = base ?? Math.min(n - 2, Math.max(1, Math.floor(n / 2)));
  const out = grid(m[0].length, m.length);
  for (let y = 0; y < m.length; y++) for (let x = 0; x < m[0].length; x++) {
    if (!m[y][x]) continue;
    let k = mid;
    let lit = 0, shd = 0;
    for (let r = 1; r <= rim; r++) {
      if (!on(m, x, y - r) || !on(m, x - r, y)) lit = Math.max(lit, rim - r + 1);
      if (!on(m, x, y + r) || !on(m, x + r, y)) shd = Math.max(shd, rim - r + 1);
    }
    if (lit && !shd) k = Math.min(n - 1, mid + 1 + (lit > 1 ? 1 : 0));
    else if (shd && !lit) k = Math.max(0, mid - dark - (shd > 1 ? 1 : 0));
    out[y][x] = ramp[k];
  }
  return out;
}
// fill a mask with one code
export function fill(m, code) { return m.map(r => r.map(v => v ? code : '.')); }

// outer outline: clear pixels touching a filled one (4 ways) get the ink code
export function outline(g, code = 'O', { diag = false, skip = '' } = {}) {
  const out = clone(g);
  const N = diag ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < H(g); y++) for (let x = 0; x < W(g); x++) {
    if (g[y][x] !== '.') continue;
    if (N.some(([a, b]) => { const c = get(g, x + a, y + b); return c !== '.' && !skip.includes(c); })) out[y][x] = code;
  }
  return out;
}
// a ring one pixel outside the current shape (for glows)
export function ring(g, code) { return outline(g, code); }

// keep only every other pixel in a checkerboard (a dithered fade)
export function dither(g, phase = 0, keep = '') {
  return g.map((r, y) => r.map((c, x) => (c !== '.' && !keep.includes(c) && ((x + y + phase) & 1)) ? '.' : c));
}

// how deep each filled pixel sits inside the mask (1 = on the edge)
export function depthIn(m) {
  const h = m.length, w = m[0].length;
  const d = m.map(r => r.map(v => (v ? 99 : 0)));
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y][x]) {
      const nb = [[x - 1, y], [x, y - 1], [x + 1, y], [x, y + 1]].map(([a, b]) => (b < 0 || a < 0 || b >= h || a >= w) ? 0 : d[b][a]);
      d[y][x] = Math.min(d[y][x], Math.min(...nb) + 1);
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (d[y][x]) {
      const nb = [[x - 1, y], [x, y - 1], [x + 1, y], [x, y + 1]].map(([a, b]) => (b < 0 || a < 0 || b >= h || a >= w) ? 0 : d[b][a]);
      d[y][x] = Math.min(d[y][x], Math.min(...nb) + 1);
    }
  }
  return d;
}
// colour a mask by depth: bands[0] on the edge, bands[1] one in, ...
export function bands(m, codes) {
  const d = depthIn(m);
  return d.map(r => r.map(v => v ? codes[Math.min(v - 1, codes.length - 1)] : '.'));
}
export function union(a, b) { return a.map((r, y) => r.map((v, x) => v || b[y][x])); }
export function minus(a, b) { return a.map((r, y) => r.map((v, x) => v && !b[y][x])); }
export function count(m) { return m.flat().filter(Boolean).length; }
