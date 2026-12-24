// Draws the Home Screen icons (FULL-4) from the game's own Sloop: node tools/icons.js
// writes web/art/icons/*.png. Run it again only if the ship or the colours change.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LEGEND, PALETTES } from '../web/art/palettes.js';
import { sloop } from '../web/art/sprites/player.js';

const OUT = fileURLToPath(new URL('../web/art/icons/', import.meta.url));
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const colours = PALETTES.sunny.colors.map(rgb);
const SEA = ['#1f93c4', '#1784b6', '#1272a8', '#0f649a', '#0a5482'].map(rgb), FOAM = rgb('#c4f7ff'), WAVE = rgb('#3fb4dc');

// The picture as a small square of game pixels: bands of sea, a few waves, and the ship in the middle.
function drawing(n) {
  const px = Array.from({ length: n }, (_, y) => Array.from({ length: n }, () => SEA[Math.min(SEA.length - 1, Math.floor(y * SEA.length / n))]));
  const dash = (x, y, w, c) => { for (let i = 0; i < w; i++) if (px[y] && x + i >= 0 && x + i < n) px[y][x + i] = c; };
  const rows = sloop.frames[1][0], ys = rows.flatMap((r, y) => (/[^.]/.test(r) ? [y] : [])), xs = rows.flatMap(r => [...r].flatMap((c, x) => (c !== '.' ? [x] : [])));
  const [t, b, l, r] = [Math.min(...ys), Math.max(...ys), Math.min(...xs), Math.max(...xs)];
  const ox = Math.round((n - (r - l + 1)) / 2) - l, oy = Math.round((n - (b - t + 1)) / 2) - t, foot = b + oy;
  for (const [x, y, w] of [[3, 6, 4], [n - 9, 10, 5], [2, n - 14, 3], [n - 6, n - 17, 4], [6, n - 4, 5], [n - 13, n - 5, 6]]) dash(x, y, w, WAVE);
  dash(l + ox - 1, foot - 2, 7, FOAM); dash(l + ox + 3, foot, 9, FOAM); dash(l + ox + 13, foot + 1, 8, FOAM);
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') px[y + oy][x + ox] = colours[LEGEND[c]]; }));
  return px;
}

const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = buf => { let c = 0xffffffff; for (const v of buf) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, body) {
  const out = Buffer.alloc(12 + body.length);
  out.writeUInt32BE(body.length, 0); out.write(type, 4, 'latin1'); body.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + body.length)), 8 + body.length);
  return out;
}
function png(px, size) { // no see-through pixels: an iPhone would paint them black
  const n = px.length, raw = Buffer.alloc(size * (1 + size * 3));
  for (let y = 0, at = 0; y < size; y++) {
    raw[at++] = 0;
    for (let x = 0; x < size; x++) for (const v of px[Math.floor(y * n / size)][Math.floor(x * n / size)]) raw[at++] = v;
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

mkdirSync(OUT, { recursive: true });
// `maskable` has more sea around the ship, for phones that cut icons into a circle.
for (const [name, size, n] of [['icon-180', 180, 36], ['icon-192', 192, 38], ['icon-512', 512, 38], ['maskable-512', 512, 44]]) {
  writeFileSync(`${OUT}${name}.png`, png(drawing(n), size));
  console.log(`web/art/icons/${name}.png`);
}
