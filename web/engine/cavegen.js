// Digs one level of the cave (CAVE-3): the rooms, the ladder you arrive by, the things to smash, the foes and the chest.
import { makeRng, streamSeed, rand, randInt, pickWeighted } from './rng.js';
import { steps, middle } from './walk.js';

export const WALL = 1, THING = 2;

// The rooms: random walls, smoothed into caves; only the biggest is kept, so every floor tile can be reached.
function dig(C, r, w, h) {
  let g = new Uint8Array(w * h);
  const edge = (x, y) => x < 1 || y < 2 || x >= w - 1 || y >= h - 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = edge(x, y) || rand(r) * 100 < C.wallPct ? WALL : 0;
  for (let i = 0; i < C.smoothTimes; i++) {
    const n = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let walls = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) walls += x + a < 0 || y + b < 0 || x + a >= w || y + b >= h ? 1 : g[(y + b) * w + x + a];
      n[y * w + x] = edge(x, y) || walls >= 5 ? WALL : 0;
    }
    g = n;
  }
  const map = { w, h, block: g };
  let best = null, most = 0;
  const seen = new Uint8Array(w * h);
  for (let t = 0; t < g.length; t++) {
    if (g[t] || seen[t]) continue;
    const d = steps(map, t);
    let n = 0;
    for (let k = 0; k < d.length; k++) if (d[k] >= 0) { seen[k] = 1; n++; }
    if (n > most) { most = n; best = d; }
  }
  if (best) for (let t = 0; t < g.length; t++) if (best[t] < 0) g[t] = WALL;
  return { block: g, floor: most };
}

export function makeLevel(data, seed, level) {
  const C = data.cave, r = makeRng(streamSeed(seed, `cave map ${level}`)), [w, h] = C.size[level - 1];
  let dug;
  // Nearly always right the first time; an open hall if 40 tries were all too small.
  for (let i = 0; i < 40; i++) { dug = dig(C, r, w, h); if (dug.floor >= w * h * C.minFloorPct / 100) break; }
  if (dug.floor < w * h * C.minFloorPct / 100) dug = { block: Uint8Array.from({ length: w * h }, (_, t) => (t % w < 1 || t % w >= w - 1 || t < 2 * w || t >= (h - 1) * w ? WALL : 0)) };
  const map = { w, h, px: data.foot.tilePx, block: dug.block };
  const floor = [...map.block.keys()].filter(t => !map.block[t]);
  // The ladder stands against a wall, with room to step off it.
  const spots = floor.filter(t => map.block[t - w] === WALL && !map.block[t + w]);
  const up = (spots.length ? spots : floor)[randInt(r, (spots.length || floor.length))];
  const dist = steps(map, up);
  const taken = new Set([up, up + w]);
  const take = least => {
    const from = floor.filter(t => !taken.has(t) && dist[t] >= least);
    const t = from.length ? from[randInt(r, from.length)] : -1;
    if (t >= 0) taken.add(t);
    return t;
  };
  const deepest = Math.max(...floor.map(t => dist[t]));
  const chest = take(Math.floor(deepest * 0.7));
  const things = [], foes = [];
  for (let i = 0; i < C.smash[level - 1]; i++) {
    const t = take(2);
    if (t < 0) break;
    const kind = pickWeighted(r, C.smashMix);
    things.push({ t, kind, hp: C.smashHp[kind], hitAt: -99 });
    map.block[t] = THING;
  }
  for (let i = 0; i < C.foeCount[level - 1]; i++) {
    const t = take(Math.min(C.foeGapTiles, Math.floor(deepest / 2)));
    if (t < 0) break;
    const [x, y] = middle(map, t);
    foes.push({ kind: pickWeighted(r, C.foeMix[level - 1]), x, y });
  }
  return { map, up, chest, things, foes };
}
