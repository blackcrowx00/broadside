// Flat-shaded polygon drawing for the player's ship: a tiny 3D model made of
// flat faces, drawn back to front into a pixel grid. Each face gets one shade
// from its angle to the light (top left), so every direction is lit the same
// way and the shapes stay crisp, the way a pixel artist would block them in.

const PHI = 55 * Math.PI / 180;
const CP = Math.cos(PHI), SP = Math.sin(PHI);
const VIEW = [0, -CP, SP];
const L = (() => { const v = [-1, 0.75, 1.35]; const l = Math.hypot(...v); return v.map(a => a / l); })();
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

export function camera(heading, ax, ay) {
  const c = Math.cos(heading), s = Math.sin(heading);
  const world = (p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
  const screen = (p) => { const w = world(p); return [ax + w[0], ay - (w[1] * SP + w[2] * CP), dot(w, VIEW)]; };
  return { world, screen };
}

function pointInPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function distToPoly(px, py, pts) {
  let d = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [x1, y1] = pts[j], [x2, y2] = pts[i];
    const dx = x2 - x1, dy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(px - x1 - dx * t, py - y1 - dy * t));
  }
  return d;
}

// faces: [{ pts: [[x,y,z]...] (model space), code | tone(lit, n) , group, twoSided, grow, bias }]
export function draw(faces, { w, h, ax, ay, heading }) {
  const cam = camera(heading, ax, ay);
  const items = [];
  for (const f of faces) {
    const W = f.pts.map(cam.world);
    let n = nrm(cross(sub(W[1], W[0]), sub(W[2], W[0])));
    if (f.hint) { const hw = cam.world(f.hint); if (dot(n, hw) < 0) n = n.map(v => -v); }
    else if (f.twoSided === undefined && f.beam) f.twoSided = true;
    if (dot(n, VIEW) < 0) {
      if (!f.twoSided) continue;
      n = n.map(v => -v);
    }
    const S = f.pts.map(cam.screen);
    const depth = S.reduce((a, p) => a + p[2], 0) / S.length + (f.bias || 0);
    const lit = Math.max(0, dot(n, L));
    const code = typeof f.code === 'string' ? f.code : f.tone(lit, n);
    const clip = f.clip ? f.clip.map(cam.screen).map(p => [p[0], p[1]]) : null;
    items.push({ S, depth, code, group: f.group || 'x', grow: f.grow ?? 0.18, clip, layer: f.layer ?? 5 });
  }
  items.sort((a, b) => a.layer - b.layer || a.depth - b.depth);
  const code = Array.from({ length: h }, () => Array(w).fill('.'));
  const grp = Array.from({ length: h }, () => Array(w).fill(null));
  const dep = Array.from({ length: h }, () => Array(w).fill(-1e9));
  for (const it of items) {
    const pts = it.S.map(p => [p[0], p[1]]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.max(0, Math.floor(Math.min(...xs) - 1)), x1 = Math.min(w - 1, Math.ceil(Math.max(...xs) + 1));
    const y0 = Math.max(0, Math.floor(Math.min(...ys) - 1)), y1 = Math.min(h - 1, Math.ceil(Math.max(...ys) + 1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      if (it.clip && !pointInPoly(px, py, it.clip)) continue;
      if (pointInPoly(px, py, pts) || distToPoly(px, py, pts) < it.grow) {
        code[y][x] = it.code; grp[y][x] = it.group; dep[y][x] = it.depth;
      }
    }
  }
  return { code, grp, dep, cam };
}

// pick from a ramp (dark -> light) by light value
export const tone = (ramp, cuts) => (lit) => { let i = 0; while (i < cuts.length && lit > cuts[i]) i++; return ramp[i]; };
