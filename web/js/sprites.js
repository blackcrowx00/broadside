// Turns Heron's text-grid sprites (web/art/sprites/) into small canvases, once,
// so drawing is just drawImage at whole game pixels. Each grid character is a
// palette code ('.' is clear); the colours come from web/art/palettes.js.
//
// Made on first use and cached: plain, flipped (enemies face right; flip for
// left), white (the hit flash: every coloured pixel set to white, as
// art/README.md describes) and quarter-turned (the muzzle flashes).
import { LEGEND, PALETTES } from '../art/palettes.js';
import { isRelit, relight } from './relight.js';

// The enemies' pictures (LOOK-6) are in true colours, drawn for the sunny sea. For another palette they are shifted the way its
// 57 colours are: for each of red, green and blue, the best fit of a * r + b * g + c * b + d over the palette,
// plus what the nearest palette colours do beyond that (fire still glows by moonlight). Gives a function of one colour.
export function tintOf(from, to) {
  const fit = [0, 1, 2].map(ch => {
    const m = Array.from({ length: 4 }, () => Array(5).fill(0));
    from.forEach((p, k) => { const v = [...p, 1, to[k][ch]]; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) m[i][j] += v[i] * v[j]; });
    for (let i = 0; i < 4; i++) { const r = m.slice(i).reduce((best, _, k) => (Math.abs(m[i + k][i]) > Math.abs(m[best][i]) ? i + k : best), i); [m[i], m[r]] = [m[r], m[i]]; for (let k = 0; k < 4; k++) if (k !== i) { const f = m[k][i] / m[i][i]; for (let j = i; j < 5; j++) m[k][j] -= f * m[i][j]; } }
    return m.map((row, i) => row[4] / row[i]);
  });
  const line = c => fit.map(r => r[0] * c[0] + r[1] * c[1] + r[2] * c[2] + r[3]), off = from.map((c, k) => line(c).map((v, i) => to[k][i] - v)), known = new Map();
  return (r, g, b) => {
    const key = r << 16 | g << 8 | b; let out = known.get(key); if (out) return out;
    let sum = 0; const add = [0, 0, 0];
    from.forEach((p, k) => { const w = 1 / ((p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2 + 20) ** 2; sum += w; for (let i = 0; i < 3; i++) add[i] += w * off[k][i]; });
    out = line([r, g, b]).map((v, i) => Math.max(0, Math.min(255, Math.round(v + add[i] / sum)))); known.set(key, out); return out;
  };
}

// LOOK-10: the whirlpool's three deepest blues. No palette colour is near them, so the tint would guess a brown.
export const DEEP_WATER = { moonlit: { 0x041d33: [2, 5, 13], 0x07304f: [5, 11, 23], 0x0b4570: [8, 17, 33] }, dusk: { 0x041d33: [5, 12, 18], 0x07304f: [9, 22, 30], 0x0b4570: [14, 32, 42] } };
// LOOK-11: the rim of treasure and of your own shots. It stays dark on every sea. The rim of the foes' shots glows on the later ones, as it always did (RUN-11).
export const RIMS = { moonlit: { 0x17122b: [4, 6, 14], 0x1f1224: [255, 106, 74] }, dusk: { 0x17122b: [28, 14, 34], 0x1f1224: [240, 96, 60] } };
// The tint of a picture for one palette; null for the sunny one, which it is drawn in.
export function tintFor(name) {
  if (name === 'sunny') return null;
  const tint = tintOf(...['sunny', name].map(n => PALETTES[n].colors.map(hexToRgb))), deep = { ...DEEP_WATER[name], ...RIMS[name] };
  return (r, g, b) => deep[r << 16 | g << 8 | b] || tint(r, g, b);
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Rotate a square grid a quarter turn clockwise, `turns` times.
export function rotateGrid(rows, turns) {
  if (rows.data) return turnPic(rows, ((turns % 4) + 4) % 4);
  let g = rows;
  for (let t = 0; t < ((turns % 4) + 4) % 4; t++) {
    const h = g.length, w = g[0].length, out = [];
    for (let x = 0; x < w; x++) {
      let line = '';
      for (let y = h - 1; y >= 0; y--) line += g[y][x];
      out.push(line);
    }
    g = out;
  }
  return g;
}

// The same for a square frame of a picture sheet.
function turnPic({ data, sw, x: X, y: Y, w, h }, turns) {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let i = x, j = y; for (let t = 0; t < turns; t++) [i, j] = [w - 1 - j, i]; // where this pixel ends up
    const s = ((Y + y) * sw + X + x) * 4; out.set(data.subarray(s, s + 4), (j * w + i) * 4);
  }
  return { data: out, sw: w, x: 0, y: 0, w, h };
}

// The white (hit flash) canvases are the same in every palette, so all banks share them.
const whites = new Map(); // grid -> { pw, fw }

// PORT-5: a picture in a coloured light: every pixel times that colour, and as see-through as it was.
function inLight(c, light) {
  const out = document.createElement('canvas'); out.width = c.width; out.height = c.height;
  const g = out.getContext('2d'); g.drawImage(c, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = light; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(c, 0, 0);
  c.width = c.height = 0; return out;
}

// `steady`: grids that keep the sunny colours whatever the palette (RUN-11: the ship and the gems).
// `light`: a colour everything is seen in, or null (the ports).
export function createSpriteBank(paletteName = 'sunny', steady = new WeakSet(), light = null) {
  const own = PALETTES[paletteName].colors.map(hexToRgb), sunny = PALETTES.sunny.colors.map(hexToRgb);
  const cache = new Map(); // grid -> { p, f } (plain, flipped)
  let painted = 0;
  const tint = tintFor(paletteName);

  // One frame of a picture (foe-pics.js). Its shadow and foam are see-through, and stay out of the white hit flash.
  function paintPic(frame, flip, white) {
    const { data, sw, x: X, y: Y, w, h } = frame, plain = steady.has(frame);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), px = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const s = ((Y + y) * sw + X + (flip ? w - 1 - x : x)) * 4, o = (y * w + x) * 4, a = data[s + 3];
      if (!a || (white && a < 255)) continue;
      const to = tint && !white && !plain ? tint(data[s], data[s + 1], data[s + 2]) : null;
      for (let i = 0; i < 3; i++) px[o + i] = white ? 255 : to ? to[i] : data[s + i];
      px[o + 3] = a;
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // One picture of the player's ship (ship-pics.js): its pixels are numbers, and `look` gives their colours (LOOK-7).
  function paintShip({ ix, w, h, look, x: X, y: Y }, white) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), px = img.data;
    for (let o = 0; o < ix.length; o++) {
      if (!ix[o]) continue;
      if (white) { px[o * 4] = px[o * 4 + 1] = px[o * 4 + 2] = px[o * 4 + 3] = 255; continue; }
      const v = look.sew ? look.sew(ix[o], X + o % w, Y + Math.floor(o / w)) : ix[o];
      for (let i = 0; i < 4; i++) px[o * 4 + i] = look.rgba[v * 4 + i];
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function paint(rows, flip, white) {
    if (rows.ix) return paintShip(rows, white);
    if (rows.data) return paintPic(rows, flip, white);
    const h = rows.length, w = rows[0].length, rgb = steady.has(rows) ? sunny : own;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const img = g.createImageData(w, h);
    const px = img.data;
    if (!white && isRelit(rows)) { // LOOK-9
      if (flip) { const p = light ? paint(rows, false, false) : get(rows); g.translate(w, 0); g.scale(-1, 1); g.drawImage(p, 0, 0); return c; } // the light stays with the thing
      relight(rows, rgb, (x, y, r, gg, b) => { const o = (y * w + x) * 4; px[o] = r; px[o + 1] = gg; px[o + 2] = b; px[o + 3] = 255; });
      g.putImageData(img, 0, 0); return c;
    }
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = row[flip ? w - 1 - x : x];
        if (ch === '.') continue;
        const idx = LEGEND[ch];
        if (idx === undefined) continue;
        const o = (y * w + x) * 4;
        const [r, gg, b] = white ? [255, 255, 255] : rgb[idx];
        px[o] = r; px[o + 1] = gg; px[o + 2] = b; px[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // The canvas for one frame grid.
  function get(rows, flip = false, white = false) {
    const m = white ? whites : cache;
    let e = m.get(rows);
    if (!e) { e = {}; m.set(rows, e); }
    const key = flip ? 'f' : 'p';
    if (!e[key]) { const c = paint(rows, flip, white); e[key] = light && !white ? inLight(c, light) : c; painted++; }
    return e[key];
  }

  // Gives up to n grids' canvases back (Safari is slow to free them by itself).
  // True once none are left. The bank still works afterwards: it paints again.
  function free(n = Infinity) {
    for (const [rows, e] of cache) {
      if (n-- <= 0) return false;
      for (const k in e) e[k].width = e[k].height = 0;
      cache.delete(rows);
    }
    return true;
  }

  // Give one grid's canvases back (the ship's old paint).
  function forget(rows) {
    const e = cache.get(rows);
    if (e) for (const k in e) e[k].width = e[k].height = 0;
    cache.delete(rows);
  }

  // Frame index for a sprite at a time (seconds), with a per-thing offset.
  function frameAt(sprite, time, offset = 0) {
    const n = sprite.dirs ? sprite.frames[0].length : sprite.frames.length;
    return Math.floor(time * (sprite.fps || 1) + offset) % n;
  }

  // Draw a sprite's frame with its anchor on (x, y), at whole game pixels.
  function draw(ctx, sprite, rows, x, y, flip = false, white = false) {
    const c = get(rows, flip, white);
    const [ax, ay] = sprite.anchor || [0, 0];
    const fx = flip ? sprite.w - 1 - ax : ax;
    ctx.drawImage(c, Math.round(x) - fx, Math.round(y) - ay);
  }

  return { get, frameAt, draw, free, forget, get painted() { return painted; } };
}
