// The moving sea (SEA rules): four looks the owner chose, one after the other, a run each. Drawn in game
// pixels, under everything. Only looks: the simulation never reads any of it.
// The waves' shapes take too long for one frame on a phone, so `prepare` works them out a few rows at a
// time; until a sea is ready the plain old water shows. Only `make` (a canvas) touches the DOM, so Node tests the rest.
export const SIZE = 192, FRAMES = 24, FPS = 6; // a tile's side, and its loop
const TAU = 2 * Math.PI, WORK = SIZE * FRAMES; // in rows
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (p, q, k) => rgb(p).map((v, i) => Math.round(v + (rgb(q)[i] - v) * k));
const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wave = (x, y, kx, ky, p) => Math.sin(TAU * (kx * x + ky * y) / SIZE + p);

// tile: the shape of the waves; caps and glints: how many breaking crests and sparkles; fish, clouds: they pass now and then.
export const STYLES = {
  swell: { tile: 'swell', caps: 0.25, glints: 0.1 },
  chop: { tile: 'chop', caps: 1, glints: 0 },
  clear: { tile: 'net', caps: 0, glints: 1 },
  alive: { tile: 'swell', caps: 0.6, glints: 0.4, fish: true, clouds: true },
};
// How light the water is at a pixel, -2 (dark) to 2 (light), at phase f of the loop. Every wave fits the tile, so it has no seams.
export const levels = {
  swell(x, y, f) { const u = TAU * (x + 4 * y) / SIZE + 1.2 * wave(x, y, 2, 1, f) + 0.7 * wave(x, y, -3, 2, -f), v = Math.sin(u - f), a = 0.62 + 0.38 * wave(x, y, 2, -2, f); return v * a > 0.86 ? 2 : v * a > 0.68 ? 1 : v < -0.8 ? -2 : v < -0.45 ? -1 : 0; },
  chop(x, y, f) { const u = TAU * (2 * x + 11 * y) / SIZE + 1.3 * wave(x, y, 4, 2, f) + 0.9 * wave(x, y, -7, 3, -f), v = Math.sin(u - 2 * f), a = 0.5 + 0.5 * wave(x, y, 5, -4, f); return v * a > 0.85 ? 2 : v * a > 0.66 ? 1 : v * a < -0.72 ? -1 : 0; },
  net(x, y, f) { const wx = x + 5 * wave(x, y, 1, 4, f), wy = y + 5 * wave(x, y, 4, -1, -f), v = Math.min(Math.abs(wave(wx, wy, 6, 4, f)), Math.abs(wave(wx, wy, -5, 6, -f)), Math.abs(wave(wx, wy, 2, -9, f))); return v < 0.05 ? 2 : v < 0.12 ? 1 : 0; },
};

// SEA-1: which sea run number `n` (counted from 0) is sailed on.
export const waterOf = (data, save) => { const all = data.look.waters, n = save && save.voyages; return all[(Number.isInteger(n) && n > 0 ? n : 0) % all.length]; };

export function createWater(make, now) {
  const maps = {}; // tile -> { cells, row: rows done }
  return {
    ready: style => !!maps[STYLES[style].tile] && maps[STYLES[style].tile].row >= WORK,
    // Works on `style` for up to budgetMs. True once it is ready.
    prepare(style, budgetMs) {
      const kind = STYLES[style].tile, m = maps[kind] ||= { cells: new Int8Array(SIZE * WORK), row: 0 }, end = now() + budgetMs, at = levels[kind];
      while (m.row < WORK) {
        const y = m.row % SIZE, f = TAU * Math.floor(m.row / SIZE) / FRAMES, from = m.row * SIZE;
        for (let x = 0; x < SIZE; x++) m.cells[from + x] = at(x, y, f);
        m.row++;
        if (now() >= end) break;
      }
      return m.row >= WORK;
    },
    // `col`: the palette's colours; `tiles`: the palette's own store, freed with it (RUN-11).
    // `calm`: Reduce Motion, a quarter of the speed (SEA-3). Returns the sea's own time.
    draw(g, cx, cy, w, h, time, style, col, tiles, calm = false) {
      const t = calm ? time / 4 : time;
      const S = STYLES[style], k = Math.floor(t * FPS) % FRAMES, T = (tiles[S.tile] ||= [])[k] ||= paint(make, maps[S.tile].cells, k, col);
      for (let y = -(((cy % SIZE) + SIZE) % SIZE); y < h; y += SIZE) for (let x = -(((cx % SIZE) + SIZE) % SIZE); x < w; x += SIZE) g.drawImage(T, x, y);
      life(g, cx, cy, w, h, t, S, col);
      return t;
    },
  };
}
function paint(make, cells, frame, col) {
  const shade = [mix(col.B, col.b, 0.55), mix(col.B, col.b, 0.28), rgb(col.B), mix(col.B, col.a, 0.4), mix(col.B, col.a, 0.85)];
  const c = make(SIZE, SIZE), g = c.getContext('2d'), im = g.createImageData(SIZE, SIZE), from = frame * SIZE * SIZE;
  for (let i = 0; i < SIZE * SIZE; i++) { const s = shade[cells[from + i] + 2]; im.data[4 * i] = s[0]; im.data[4 * i + 1] = s[1]; im.data[4 * i + 2] = s[2]; im.data[4 * i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
// What comes and goes on the water: clouds' shadows, fish, crests and sparkles, each at a place worked out from its square of sea.
function life(g, cx, cy, w, h, t, S, col) {
  // `past`: how far outside its own square a thing can reach, so nothing pops up or vanishes inside the view.
  const cells = (size, n, each, past = 20, x0 = cx) => { for (let j = Math.floor((cy - past) / size); j * size < cy + h + past; j++) for (let i = Math.floor((x0 - past) / size); i * size < x0 + w + past; i++) each(i, j, hash(i, j, n), size); };
  if (S.clouds) { // the shadow of a cloud, now and then
    g.fillStyle = col.b; g.globalAlpha = 0.28;
    const x0 = cx - t * 9; // they all drift the same way: the view slides over a sky that stands still
    cells(260, 7, (i, j, r, z) => { if (r > 0.45) return; const rows = new Map(); for (let k = 0; k < 5; k++) blob(rows, i * z + hash(i, j, 8) * 120 + k * 17 - x0, j * z + hash(i, j, 9) * 120 + 9 * Math.sin(k * 2 + r * 9) - cy, 20 + 7 * Math.sin(k * 1.7 + 1)); fillRows(g, rows); }, 30, x0);
    g.globalAlpha = 1;
  }
  if (S.fish) { // a school passes under the keel
    g.fillStyle = col.b;
    cells(190, 3, (i, j, r, z) => { if (r > 0.6) return; const a = r * 40 + 0.25 * Math.sin(t * 0.4 + r * 9), run = ((t * 16 + r * 500) % 260) - 130, fade = 1 - Math.abs(run) / 130;
      g.globalAlpha = 0.7 * Math.min(1, fade * 2);
      for (let k = 0; k < 7; k++) { const off = (hash(k, i, 5) - 0.5) * 34, back = -(k * 7) - hash(k, j, 6) * 8, X = Math.round(i * z + z / 2 + Math.cos(a) * (run + back) - Math.sin(a) * off - cx), Y = Math.round(j * z + z / 2 + Math.sin(a) * (run + back) + Math.cos(a) * off - cy), tail = Math.sin(t * 9 + k) > 0 ? 1 : 0, d = Math.cos(a) > 0 ? -1 : 1; g.fillRect(X - 2, Y, 5, 2); g.fillRect(X + d * 4, Y - 1 + tail, 2, 2); } }, 110);
    g.globalAlpha = 1;
  }
  if (S.caps) cells(38, 1, (i, j, r, z) => { // a crest rises, runs a little and breaks into foam
    if (hash(i, j, 11) > S.caps) return;
    const life = 2.6 + 1.6 * r, turn = t / life + r * 10, n = Math.floor(turn), u = turn - n, X = Math.round(i * z + hash(i, j, n) * z + u * 7 - cx), Y = Math.round(j * z + hash(j, i, n + 99) * z + u * 3 - cy);
    const half = Math.round((u < 0.3 ? u / 0.3 : 1) * (4 + 3 * r));
    if (u < 0.65) { g.fillStyle = col.A; for (let k = -half; k <= half; k++) g.fillRect(X + k, Y + Math.round(k * k / (half + 2) * 0.5), 1, 1); if (u > 0.2) { g.fillStyle = col.L; const c = half - 2; for (let k = -c; k <= c; k++) g.fillRect(X + k, Y - 1 + Math.round(k * k / (half + 2) * 0.5), 1, 1); } }
    else { g.fillStyle = u < 0.82 ? col.L : col.A; for (let k = -half; k <= half; k += 2) if (hash(k + 20, i, j) > (u - 0.6) * 2.2) g.fillRect(X + k, Y + (k & 2 ? 1 : 0), 1, 1); }
  });
  if (S.glints) cells(26, 2, (i, j, r, z) => { // the sun on the water
    if (hash(i, j, 12) > S.glints * 0.6) return;
    const turn = t / 1.4 + r * 10, n = Math.floor(turn), u = turn - n; if (u > 0.35) return;
    const X = Math.round(i * z + hash(i, j, n) * z - cx), Y = Math.round(j * z + hash(j, i, n + 9) * z - cy); g.fillStyle = col.L;
    g.fillRect(X, Y, 1, 1); if (u > 0.1 && u < 0.25) { g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); }
  });
}
// A cloud is a few flat ovals. Their rows are gathered first and each pixel is laid once, or the thin shade would show stripes.
function blob(rows, x, y, r) {
  const X = Math.round(x), Y = Math.round(y), n = Math.floor(r * 0.6);
  for (let k = -n; k <= n; k++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - (k / 0.6) ** 2))); if (w) rows.set(Y + k, [...(rows.get(Y + k) || []), [X - w, X + w]]); }
}
function fillRows(g, rows) {
  for (const [y, spans] of rows) {
    let [a, b] = spans.sort((p, q) => p[0] - q[0])[0];
    for (const [c, d] of spans) if (c <= b) b = Math.max(b, d); else { g.fillRect(a, y, b - a, 1); [a, b] = [c, d]; }
    g.fillRect(a, y, b - a, 1);
  }
}
