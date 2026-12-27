// Draws the player's nine ships for the game (LOOK-7): node art/tools/shippics.js
// It writes web/art/ships.bin: ship by ship, every picture's pixels one after the other, one byte each, a number of
// PALETTE, each ship packed with deflate. web/art/ships.js says where each picture lies, and holds the colours and dyes.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { CLASSES, PALETTE, DYED, WET, DIRS, FRAMES, BOB, cellOf, spotOf, bodyOf, flagOf, waterOf, mastAt } from './shipmodel.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../web/art'), HULLS = ['junkyardRaft', 'sloop', 'schooner', 'brigantine', 'bombKetch', 'frigate', 'turtleShip', 'galleon', 'flyingDutchman'];
const PARTS = { stripes: { stripes: 1 }, emblem: { emblem: 1 }, fullSails: { full: 1, emblem: 1 }, armour: { armour: 1 }, cannons: { cannons: 1 }, figurehead: { figurehead: 1 } }, BOWS = ['mermaid', 'serpent', 'swan'];
const SAILS = { // seven shades each, dark to light
  canvas: ['#7c6a72', '#a08c86', '#c3ae98', '#dfcdac', '#f2e5c6', '#fdf6e0', '#ffffff'], crimson: ['#3d0d1e', '#65142a', '#8f1d30', '#b92f38', '#d94c48', '#ee7361', '#f9a184'],
  sunflower: ['#6b3a12', '#935816', '#bd7d1c', '#dfa42a', '#f3c544', '#fbdf72', '#fff1a8'], emerald: ['#0c3a32', '#125444', '#1a7354', '#279564', '#43b877', '#74d692', '#b0efb4'],
  royal: ['#161f5c', '#1f3188', '#2a49b4', '#3b68d8', '#5b8cf0', '#8ab2fa', '#bcd6ff'], violet: ['#2c1650', '#45227a', '#6236a0', '#8250c2', '#a172dc', '#c09af0', '#ddc6fc'], storm: ['#1e2230', '#2f3648', '#454f64', '#606c82', '#7f8ca0', '#a3afbf', '#c9d3dc'],
}, TRIMS = { // six shades each
  blue: ['#141c50', '#1e2f86', '#2a49b8', '#3a66dc', '#5a88f4', '#8fb4ff'], red: ['#4a0f22', '#7a182a', '#b02a34', '#d94740', '#f06a55', '#ff9c80'], gold: ['#5a3210', '#8a5414', '#c0841e', '#e6b034', '#f8d25c', '#ffec9c'],
  green: ['#0c3a30', '#145440', '#1f7a52', '#34a066', '#5cc47e', '#98e4a4'], violet: ['#2c1650', '#482480', '#6a3aac', '#8c58d0', '#ae80ea', '#d2b2fc'], white: ['#565f78', '#7f8aa4', '#aab4c8', '#cdd6e2', '#e8eef4', '#ffffff'],
}, GOLD = ['#6a3c12', '#96591a', '#c4841f', '#e8b030', '#fad050', '#ffe88c', '#fffbd8'];

function build(hull) {
  const K = CLASSES[hull], cell = cellOf(K), [ax, ay] = spotOf(K), bytes = [], blanks = new Uint8Array(cell * cell);
  // one picture, cropped: [x, y, w, h], the corner counted from the ship's anchor; null when there is nothing in it
  const keep = px => {
    let x0 = cell, y0 = cell, x1 = -1, y1 = -1; px.forEach((v, o) => { if (v) { const x = o % cell, y = (o - x) / cell; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }); if (x1 < 0) return null;
    if (!x0 || !y0 || x1 === cell - 1 || y1 === cell - 1) throw new Error(`${hull}: a picture runs out of its ${cell} px cell`);
    for (let y = y0; y <= y1; y++) bytes.push(...px.subarray(y * cell + x0, y * cell + x1 + 1)); return [x0 - ax, y0 - ay, x1 - x0 + 1, y1 - y0 + 1];
  };
  const patch = (base, px) => px.map((v, o) => (v === base[o] ? 0 : v)); // only what the part adds or changes
  const bodies = Array.from({ length: DIRS }, (_, d) => bodyOf(K, {}, d));
  const at = { body: bodies.map(b => keep(b.ix)), water: bodies.map((b, d) => Array.from({ length: FRAMES }, (_, f) => keep(waterOf(K, b.shadow, d, f)))), flag: bodies.map((_, d) => Array.from({ length: FRAMES }, (_, f) => keep(flagOf(K, d, f)))), parts: {}, bows: {} };
  for (const [p, o] of Object.entries(PARTS)) at.parts[p] = bodies.map((b, d) => keep(patch(b.ix, bodyOf(K, o, d).ix)));
  for (const bow of BOWS) at.bows[bow] = bodies.map((b, d) => keep(patch(b.ix, bodyOf(K, { bow }, d).ix)));
  let x = 0, y = 0; for (const b of at.body) { x = Math.max(x, -b[0], b[0] + b[2]); y = Math.max(y, b[1] + b[3]); } const top = Math.max(...at.body.map(b => -b[1]));
  const file = zlib.deflateRawSync(Buffer.from(bytes), { level: 9 });
  const spr = { w: 2 * x, h: top + y, anchor: [x, top], fps: 6, dirs: DIRS, bob: BOB, size: bytes.length, mast: Array.from({ length: DIRS }, (_, d) => { const m = mastAt(K, d); return [m[0] + x, m[1] + top]; }), at };
  console.log(hull, `${spr.w} x ${spr.h}`, `${Math.round(file.length / 1024)} KB of ${Math.round(bytes.length / 1024)}`); return [spr, file];
}
if (!isMainThread) parentPort.postMessage(build(workerData));
else {
const out = Object.fromEntries(HULLS.map(h => [h, null])), queue = [...HULLS]; // three at a time
await Promise.all([1, 2, 3].map(async () => { for (let h; (h = queue.shift());) out[h] = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: h }); w.on('message', ok); w.on('error', no); }); }));
let from = 0; const files = []; for (const h of HULLS) { const [spr, file] = out[h]; files.push(file); out[h] = { pack: [from, file.length], ...spr }; from += file.length; }
fs.writeFileSync(path.join(root, 'ships.bin'), Buffer.concat(files));
if (PALETTE.length + GOLD.length > 256) throw new Error('too many colours');
const gold = PALETTE.length; for (const c of GOLD) PALETTE.push([c, 1]);
fs.writeFileSync(path.join(root, 'ships.js'), `// Generated by art/tools/shippics.js; never edit by hand. The player's ships in look B (LOOK-7); the pixels are in web/art/ships.bin.
// [red, green, blue, alpha] of each number a pixel can be. 0 is clear, up to WET the shadow and the water, then the ship.
export const COLORS = ${JSON.stringify(PALETTE.map(([c, a]) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).concat(Math.round(a * 255))))};
export const WET = ${WET};
// [first, how many]: the numbers paint changes. GOLD is where golden sails lie (CPT-9), seven shades like SAIL.
export const SAIL = [${DYED.sail}], TRIM = [${DYED.trim}], FLAG = [${DYED.flag}], GOLD = [${gold}, ${GOLD.length}];
export const SAILS = ${JSON.stringify(SAILS)};
export const TRIMS = ${JSON.stringify(TRIMS)};
// pack: where the ship's pixels start in the file, and their packed length; size: the length unpacked.
// Each picture is [left, top, width, height] from the ship's anchor, in the order they lie in the file: the ship by direction;
// the water under it and its pennant by direction and frame; then the parts (LOOK-1) and figureheads (CPT-9) by direction.
export const SHIPS = {\n${Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
}
