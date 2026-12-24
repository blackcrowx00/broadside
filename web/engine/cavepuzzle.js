// Puzzle rooms (CAVE-39): a barred door with a vault behind it, opened by three levers in the right order or by
// pushing stones onto plates. Nothing on the way down ever depends on one. Pure and seeded, like cave.js.
import { makeRng, streamSeed, rand, randInt } from './rng.js';
import { middle, tileAt } from './walk.js';

export const STONE = 4, DOOR = 5; // tiles, with cavegen.js's WALL, THING and CRACK
const say = (s, k, x, y, more) => { if (s.ev.length < 200) s.ev.push({ k, x, y, ...more }); };

// At most one in a place, on a level you can look round in peace: which kind this level has, or ''.
// `specialAt(level)` is what is special about a level. The last level of a place is its boss's (CAVE-30).
export function puzzleOn(C, seed, level, specialAt) {
  const P = C.puzzle, place = Math.ceil(level / C.bandLevels), first = (place - 1) * C.bandLevels + 1, r = makeRng(streamSeed(seed, `cave puzzle ${place}`)), is = rand(r) * 100 < P.pct, some = [];
  for (let l = first; l < first + C.bandLevels - 1; l++) if (l >= P.from && !['dark', 'infested'].includes(specialAt(l))) some.push(l);
  const at = some[randInt(r, some.length)], kind = P.kinds[randInt(r, P.kinds.length)];
  return is && at === level ? kind : '';
}

// Lays it out on a level that is otherwise finished. `vault(taken)` finds a wall with solid rock behind it, or null.
// Every tile it needs is put in `taken`. Null if there is no room for one.
export function digPuzzle(C, r, map, kind, { floor, taken, take, vault }) {
  const P = C.puzzle, door = vault();
  if (!door) return null;
  taken.add(door.t + map.w);
  let stones = [], levers = [];
  if (kind === 'stones') { stones = laneStones(P, r, map, floor, taken); if (!stones.length) kind = 'levers'; }
  if (kind === 'levers') {
    const signs = shuffled(r, P.signs);
    levers = signs.map(sign => ({ sign, t: take(4) }));
    if (levers.some(o => o.t < 0)) return null;
  }
  map.block[door.t] = DOOR;
  for (const o of stones) map.block[o.home] = STONE;
  return { kind, door, stones, levers, order: levers.length ? shuffled(r, P.signs) : [] };
}
const shuffled = (r, all) => { const a = [...all]; for (let i = a.length - 1; i > 0; i--) { const j = randInt(r, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// A stone with open floor all round it, so it never shuts anything off, and a plate straight ahead of it.
function laneStones(P, r, map, floor, taken) {
  const out = [], { w, block } = map, free = t => block[t] === 0 && !taken.has(t);
  for (let n = 0; n < P.stones; n++) {
    const all = [];
    for (const t of floor) {
      if (![-w - 1, -w, -w + 1, -1, 0, 1, w - 1, w, w + 1].every(d => free(t + d))) continue;
      for (const d of [1, -1, w, -w]) for (let k = P.slide[0]; k <= P.slide[1]; k++) { let ok = true; for (let i = 2; i <= k; i++) ok &&= free(t + d * i); if (ok) all.push([t, d, k]); }
    }
    if (!all.length) break;
    const [t, d, k] = all[randInt(r, all.length)];
    out.push({ home: t, plate: t + d * k });
    for (let i = -1; i <= k; i++) taken.add(t + d * i);
    for (const e of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) taken.add(t + e);
  }
  return out;
}

export function setPuzzle(s, p) {
  s.puzzle = p && { kind: p.kind, door: p.door, order: p.order, pulled: 0, open: false, seen: false, saidAt: -999,
    levers: p.levers.map(o => ({ ...o, down: false })), stones: p.stones.map(o => ({ ...o, t: o.home, from: o.home, at: -999, down: false })) };
  s.lean = 0;
  s.keep = new Set(); // tiles the way down, and what falls out of nowhere, must leave alone
  if (!p) return;
  const w = s.map.w;
  s.keep.add(p.door.t + w);
  for (const o of p.levers) s.keep.add(o.t);
  for (const o of p.stones) { const far = o.plate - o.home, d = Math.abs(far) >= w ? Math.sign(far) * w : Math.sign(far); for (let t = o.home - d; t !== o.plate + d; t += d) s.keep.add(t); }
}

// Pulls a lever. True if that was the last one.
export function pullLever(s, o) {
  const P = s.puzzle, [x, y] = middle(s.map, o.t);
  if (o.sign !== P.order[P.pulled]) { for (const l of P.levers) l.down = false; P.pulled = 0; say(s, 'wrongLever', x, y); return false; }
  o.down = true; P.pulled++;
  say(s, 'lever', x, y, { n: P.pulled });
  return P.pulled === P.order.length;
}

// After walking: leaning on a stone pushes it one tile, if there is room. True if that was the last one.
export function pushStone(s, mx, my, free) {
  const P = s.data.cave.puzzle, m = s.me, across = Math.abs(mx) > Math.abs(my), main = across ? mx : my, side = across ? my : mx;
  const d = across ? Math.sign(mx) : Math.sign(my) * s.map.w, reach = m.r + 2, t = tileAt(s.map, m.x + (across ? Math.sign(mx) * reach : 0), m.y + (across ? 0 : Math.sign(my) * reach));
  const o = Math.abs(main) > 0.4 && Math.abs(side) < Math.abs(main) * 0.6 && s.puzzle.stones.find(q => !q.down && q.t === t);
  if (!o) { s.lean = 0; return false; }
  o.at = Math.max(o.at, s.tick - Math.round(P.backSec * s.hz) + 2); // it doesn't slide home while you lean on it
  if (++s.lean < P.pushSec * s.hz) return false;
  s.lean = 0;
  const to = t + d;
  if (s.map.block[to] !== 0 || !free(to)) return false;
  s.map.block[t] = 0; o.from = t; o.t = to; o.at = s.tick; s.near = -1;
  const [x, y] = middle(s.map, to), plate = s.puzzle.stones.find(q => q.plate === to && !q.filled);
  if (!plate) { s.map.block[to] = STONE; say(s, 'push', x, y); return false; }
  plate.filled = true; o.down = true; // it sinks into the floor, and can be walked over
  say(s, 'sunk', x, y);
  return s.puzzle.stones.every(q => q.down);
}
// A stone left alone slides home, so none is ever stuck and none shuts anything off for long.
export function stonesHome(s, clear) {
  for (const o of s.puzzle.stones) {
    if (o.down || o.t === o.home || s.tick - o.at < s.data.cave.puzzle.backSec * s.hz || !clear(o.home)) continue;
    s.map.block[o.t] = 0; const [x, y] = middle(s.map, o.t); say(s, 'home', x, y);
    o.t = o.from = o.home; o.at = -999; s.map.block[o.home] = STONE; s.near = -1;
  }
}
