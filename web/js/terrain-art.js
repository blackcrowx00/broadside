// How seaweed patches, rock piles and islands are put together from tiles
// (TERR rules; web/art/sprites/tiles.js). Drawing only: the simulation knows each
// as a circle, and the picture fills that circle. No DOM, so Node tests it.
import * as TILES from '../art/sprites/tiles.js';
import { foeSprite } from './foe-pics.js';

export const ISLANDS = { 24: TILES.island24, 40: TILES.island40 }; // by radius (terrain.island.radiiPx; a test checks)
// LOOK-8: islands and rock piles in the start island's look, each a whole picture with its surf, in the enemies' sheet.
// Without the sheet the tiles below are put together instead.
export const PICTURES = { 12: ['rocksA', 'rocksB', 'rocksC'], 24: ['isle24a', 'isle24b', 'isle24c'], 40: ['isle40a', 'isle40b', 'isle40c'] };
export const OVERHANG = 24; // how far a picture may reach past its circle, in pixels (a test checks)
export const terrainSprites = () => [...new Set([...Object.values(PICTURES).flat().map(foeSprite).filter(Boolean), ...Object.values(ISLANDS), TILES.palm, TILES.rocks, TILES.seaweed])];

const WEED = { dx: 11, dy: 9, edge: 6, jitter: 2 };
const ROCKS = [[0, 1, 1], [-5, 6, 0], [4, 7, 0]]; // x, y, shape: back to front
const TREES = { small: [[1, 4]], big: [[-11, -4], [10, -8], [2, 13]] };
const BOULDER = [-14, 12];

// A steady number in [0, 1) for a place, so a patch always looks the same.
function noise(x, y, k) {
  let h = Math.imul(x | 0, 0x9e3779b1) ^ Math.imul(y | 0, 0x85ebca77) ^ Math.imul(k, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function make(t) {
  const out = [], names = t.kind === 'seaweed' ? null : PICTURES[t.r], pic = names && foeSprite(names[Math.floor(noise(t.x, t.y, 5) * names.length)]);
  if (pic) return [{ spr: pic, at: -1, x: 0, y: 0 }];
  if (t.kind === 'seaweed') {
    const tuft = (x, y) => {
      const px = Math.round(x + (noise(t.x + x, t.y + y, 1) * 2 - 1) * WEED.jitter), py = Math.round(y + (noise(t.x + x, t.y + y, 2) * 2 - 1) * WEED.jitter);
      out.push({ spr: TILES.seaweed, at: noise(px, py, 3) < 0.5 ? 0 : 2, sway: 1 + noise(px, py, 4) * 2, x: px, y: py });
    };
    const rim = t.r - WEED.edge, n = Math.round(2 * Math.PI * rim / WEED.dx); // a ring round the edge, rows inside it
    for (let k = 0; k < n; k++) tuft(Math.cos(k * 2 * Math.PI / n) * rim, Math.sin(k * 2 * Math.PI / n) * rim);
    for (let row = 0, y = -t.r; y <= t.r; y += WEED.dy, row++) for (let x = -t.r + (row % 2 ? WEED.dx / 2 : 0); x <= t.r; x += WEED.dx) if (Math.hypot(x, y) < rim - WEED.dy) tuft(x, y);
    out.sort((a, b) => a.y - b.y);
  } else if (t.kind === 'rocks') for (const [x, y, at] of ROCKS) out.push({ spr: TILES.rocks, at, x, y });
  else {
    out.push({ spr: ISLANDS[t.r], at: -1, x: 0, y: 0 });
    const big = t.r > 30;
    if (big) out.push({ spr: TILES.rocks, at: 0, x: BOULDER[0], y: BOULDER[1] });
    for (const [x, y] of big ? TREES.big : TREES.small) out.push({ spr: TILES.palm, at: 0, x, y });
  }
  return out;
}

// The pieces of one thing, back to front: { spr, at: frame (-1: it animates by itself), sway, x, y } from its middle.
const made = new WeakMap();
export function layout(t) {
  let l = made.get(t);
  if (!l) made.set(t, l = make(t));
  return l;
}
