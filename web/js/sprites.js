// Turns Heron's text-grid sprites (web/art/sprites/) into small canvases, once,
// so drawing is just drawImage at whole game pixels. Each grid character is a
// palette code ('.' is clear); the colours come from web/art/palettes.js.
//
// Made on first use and cached: plain, flipped (enemies face right; flip for
// left), white (the hit flash: every coloured pixel set to white, as
// art/README.md describes) and quarter-turned (the muzzle flashes).
import { LEGEND, PALETTES } from '../art/palettes.js';

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Rotate a square grid a quarter turn clockwise, `turns` times.
export function rotateGrid(rows, turns) {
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

export function createSpriteBank(paletteName = 'sunny') {
  const rgb = PALETTES[paletteName].colors.map(hexToRgb);
  const cache = new Map(); // grid -> { plain, flip, white, whiteFlip }

  function paint(rows, flip, white) {
    const h = rows.length, w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const img = g.createImageData(w, h);
    const px = img.data;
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
    let e = cache.get(rows);
    if (!e) { e = {}; cache.set(rows, e); }
    const key = (flip ? 'f' : 'p') + (white ? 'w' : '');
    return e[key] || (e[key] = paint(rows, flip, white));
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

  return { get, frameAt, draw };
}
