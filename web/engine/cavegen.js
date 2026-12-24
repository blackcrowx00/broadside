// Digs one level of the cave (CAVE-3): the rooms, the ladder you arrive by, the things to smash, the foes and the chest.
import { makeRng, streamSeed, rand, randInt, pickWeighted } from './rng.js';
import { puzzleOn, digPuzzle } from './cavepuzzle.js';
import { siteOn, SITES, flood } from './cavesites.js';
import { steps, middle } from './walk.js';
import { spotOf, mimicOn, thiefOn, relicOn, bossAt } from './cavespots.js';

export const WALL = 1, THING = 2, CRACK = 3;

// CAVE-3, CAVE-13: what level `level` is like: its place, how many foes and things, and how strong the foes are.
export function levelNumbers(C, level) {
  const at = ({ first, each }) => first + each * (level - 1), many = ({ first, each }) => first + each * (Math.min(level, C.deep.growsTo) - 1);
  const more = 1 + Math.max(0, level - C.levels) * C.deep.harderPct / 100;
  const place = C.bands[(Math.ceil(level / C.bandLevels) - 1) % C.bands.length], band = level <= C.levels ? place : { ...C.deep, look: place.look }; // CAVE-37
  return { band, smash: Math.floor(many(C.smash)), foeCount: Math.floor(many(C.foeCount)), foeHp: at(C.foeHp) * more, foeHurt: at(C.foeHurt) * more, goldEach: Math.floor(C.goldEach.first + C.goldEach.each * (Math.min(level, C.levels) - 1)) };
}

// CAVE-14: the layout of a level, from the trip's seed: a shuffled round of all of them, then another,
// and never the same one on two levels running.
export function layoutOf(C, seed, level) {
  const r = makeRng(streamSeed(seed, 'cave layouts'));
  let last = '';
  for (let from = 1; ; from += C.layouts.length) {
    const round = [...C.layouts];
    for (let i = round.length - 1; i > 0; i--) { const j = randInt(r, i + 1); [round[i], round[j]] = [round[j], round[i]]; }
    if (round[0] === last) round.push(round.shift());
    if (level < from + round.length) return round[level - from];
    last = round.at(-1);
  }
}

// CAVE-17: what is special about a level, from the trip's seed: '', or a key of cave.special. Each place deals its
// kinds out to different levels, never the place's first level nor the bottom one.
export function specialOf(C, seed, level) {
  const place = Math.ceil(level / C.bandLevels), first = (place - 1) * C.bandLevels + 1, r = makeRng(streamSeed(seed, `cave special ${place}`));
  const free = [];
  for (let l = first + 1; l < first + C.bandLevels; l++) if (!bossAt(C, l)) free.push(l);
  for (const [kind, { pct }] of Object.entries(C.special)) {
    const at = free.splice(randInt(r, free.length), 1)[0];
    if (rand(r) * 100 < pct && at === level) return kind;
  }
  return '';
}

// Digging. Each layout starts from solid rock and opens floor; `open` never touches the edge.
export const between = (r, a, b) => a + randInt(r, b - a + 1);
export function rock(w, h) {
  const g = new Uint8Array(w * h).fill(WALL), inside = (x, y) => x >= 1 && y >= 2 && x < w - 1 && y < h - 1;
  const open = (x, y, a = 1, b = 1) => { for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) if (inside(i, j)) g[j * w + i] = 0; };
  const shut = (x, y, a = 1, b = 1) => { for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) if (inside(i, j)) g[j * w + i] = WALL; };
  // A passage two tiles wide with one bend.
  const path = (r, [x0, y0], [x1, y1]) => {
    const across = rand(r) < 0.5, bx = across ? x1 : x0, by = across ? y0 : y1;
    open(Math.min(x0, x1), by, Math.abs(x1 - x0) + 2, 2); open(bx, Math.min(y0, y1), 2, Math.abs(y1 - y0) + 2);
  };
  return { g, w, h, open, shut, path };
}
const LAYOUTS = {
  // CAVE-19: the boss's hall, one great oval with no corner to be caught in. Never dealt out; only the bottom level has it.
  lair(C, r, w, h) {
    const { g, open } = rock(w, h), cx = (w - 1) / 2, cy = h / 2;
    for (let y = 2; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (((x - cx) / (cx - 1)) ** 2 + ((y - cy) / (cy - 2)) ** 2 <= 1.12) open(x, y);
    return g;
  },
  // Random walls, smoothed into caves.
  cavern(C, r, w, h) {
    const { g, open } = rock(w, h);
    for (let y = 2; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (rand(r) * 100 >= C.wallPct) open(x, y);
    return smooth(g, w, h, C.smoothTimes);
  },
  // Square rooms, each joined to the one before it, and one short cut.
  rooms(C, r, w, h) {
    const { g, open, path } = rock(w, h), mid = [];
    for (let i = 0; i < 60 && mid.length < 8; i++) {
      const a = between(r, 5, 9), b = between(r, 4, 6), x = between(r, 1, w - 1 - a), y = between(r, 2, h - 1 - b);
      if (mid.some(m => Math.abs(m[0] - x - a / 2) < (a + m[2]) / 2 + 1 && Math.abs(m[1] - y - b / 2) < (b + m[3]) / 2 + 1)) continue;
      open(x, y, a, b); mid.push([x + (a >> 1), y + (b >> 1), a, b]);
    }
    for (let i = 1; i < mid.length; i++) path(r, mid[i - 1], mid[i]);
    if (mid.length > 3) path(r, mid[0], mid[mid.length - 1]);
    return g;
  },
  // A mole's tunnels, two tiles wide, that wander and cross.
  tunnels(C, r, w, h) {
    const { g, open } = rock(w, h), want = w * h * between(r, 40, 48) / 100;
    let x = w >> 1, y = h >> 1, dir = 0, n = 0;
    for (let i = 0; i < 4000 && n < want; i++) {
      if (rand(r) < 0.28) dir = randInt(r, 4);
      const nx = x + [1, 0, -1, 0][dir], ny = y + [0, 1, 0, -1][dir];
      if (nx < 1 || ny < 2 || nx > w - 3 || ny > h - 3) { dir = randInt(r, 4); continue; }
      x = nx; y = ny; open(x, y, 2, 2);
      if (i % 8 === 0) { n = 0; for (const v of g) if (!v) n++; }
    }
    return g;
  },
  // One great hall held up by pillars.
  pillars(C, r, w, h) {
    const { g, open, shut } = rock(w, h), sx = between(r, 5, 7), sy = between(r, 4, 6), ox = between(r, 3, 5), oy = between(r, 4, 5);
    open(1, 2, w - 2, h - 3);
    for (let y = oy; y < h - 3; y += sy) for (let x = ox; x < w - 3; x += sx) if (rand(r) < 0.85) shut(x, y, between(r, 1, 3), between(r, 1, 2));
    for (const [x, y] of [[1, 2], [w - 4, 2], [1, h - 4], [w - 4, h - 4]]) if (rand(r) < 0.6) shut(x, y, 3, 3);
    return g;
  },
  // A round passage about a chamber, with doors between them.
  ring(C, r, w, h) {
    const { g, open } = rock(w, h), cx = (w - 1) / 2, cy = h / 2, wide = between(r, 3, 4);
    const inside = (x, y, less) => ((x - cx) / (cx - 1 - less)) ** 2 + ((y - cy) / (cy - 2 - less)) ** 2 <= 1;
    for (let y = 2; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if ((inside(x, y, 0) && !inside(x, y, wide)) || inside(x, y, wide + 1.6)) open(x, y);
    const turn = randInt(r, 4), doors = between(r, 2, 4), mx = Math.floor(cx), my = Math.floor(cy);
    for (let i = 0; i < doors; i++) [() => open(mx, 3, 2, my - 3), () => open(mx, my, w - 3 - mx, 2), () => open(mx, my, 2, h - 3 - my), () => open(3, my, mx - 3, 2)][(turn + i * (doors === 2 ? 2 : 1)) % 4]();
    return g;
  },
  // A block of cells: a door leads into every one, and a few more doors make loops.
  cells(C, r, w, h) {
    const { g, open } = rock(w, h), nx = between(r, 3, 5), ny = 3, a = Math.floor((w - 1) / nx), b = Math.floor((h - 2) / ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) open(1 + i * a, 2 + j * b, a - 1, b - 1);
    const seen = new Set([randInt(r, nx * ny)]), door = (c, d) => {
      const i = c % nx, j = Math.floor(c / nx), x = 1 + i * a, y = 2 + j * b;
      if (d === 0) open(x + a - 1, y + randInt(r, Math.max(1, b - 2)), 1, 2); else open(x + randInt(r, Math.max(1, a - 2)), y + b - 1, 2, 1);
    };
    const next = c => [[c % nx < nx - 1, c + 1, c, 0], [c % nx > 0, c - 1, c - 1, 0], [c + nx < nx * ny, c + nx, c, 1], [c >= nx, c - nx, c - nx, 1]].filter(n => n[0]);
    while (seen.size < nx * ny) {
      const ways = [...seen].flatMap(next).filter(n => !seen.has(n[1])), [, to, from, d] = ways[randInt(r, ways.length)];
      door(from, d); seen.add(to);
    }
    for (let i = 0; i < 3; i++) { const ways = next(randInt(r, nx * ny)), [, , from, d] = ways[randInt(r, ways.length)]; door(from, d); }
    return g;
  },
  // An old river bed that winds from side to side, with a pool or two off it.
  river(C, r, w, h) {
    const { g, open } = rock(w, h), wide = between(r, 5, 7), swing = (h - wide - 4) / 2, turns = 1 + rand(r) * 1.2, from = rand(r) * 6.28;
    for (let x = 1; x < w - 1; x++) open(x, Math.round(2 + swing + Math.sin(from + x / w * turns * 6.28) * swing), 1, wide + randInt(r, 2));
    for (let i = 0; i < 3; i++) { const a = between(r, 5, 8), x = between(r, 1, w - 1 - a), y = rand(r) < 0.5 ? 2 : h - 7; open(x, y, a, 6); open(x + (a >> 1), 4, 2, h - 8); }
    return g;
  },
  // Four arms of different widths from a great room, with a small room in some corners.
  cross(C, r, w, h) {
    const { g, open } = rock(w, h), a = between(r, 9, 13), b = between(r, 7, 9), cx = between(r, 9, w - 10 - a + 1), cy = between(r, 4, h - 4 - b);
    open(cx, cy, a, b);
    open(1, cy + randInt(r, 3), w - 2, between(r, 3, 4)); open(cx + randInt(r, a - 4), 2, between(r, 3, 5), h - 3);
    for (const [x, y] of [[1, 2], [w - 8, 2], [1, h - 6], [w - 8, h - 6]]) if (rand(r) < 0.75) { open(x, y, 7, 5); open(x + 3, Math.min(y, cy + 1), 2, Math.abs(y - cy) + 3); }
    return g;
  },
};
function smooth(g, w, h, times) {
  for (let i = 0; i < times; i++) {
    const n = new Uint8Array(w * h).fill(WALL);
    for (let y = 2; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      let walls = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) walls += g[(y + b) * w + x + a];
      n[y * w + x] = walls >= 5 ? WALL : 0;
    }
    g = n;
  }
  return g;
}
// Only the biggest open part is kept, so every floor tile can be reached.
function dig(C, r, w, h, layout) {
  const plan = SITES[layout] ? SITES[layout](C, r, w, h) : null, g = plan ? plan.block : LAYOUTS[layout](C, r, w, h), map = { w, h, block: g };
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
  return { block: g, floor: most, plan };
}

export function makeLevel(data, seed, level) {
  const C = data.cave, r = makeRng(streamSeed(seed, `cave map ${level}`)), boss = bossAt(C, level), lair = !!boss, last = boss === C.boss, hall = last ? C.lair : C.den, is = { ...levelNumbers(C, level), ...(lair && hall) }, site = lair ? '' : siteOn(C, seed, level, l => specialOf(C, seed, l)), layout = lair ? 'lair' : site || layoutOf(C, seed, level), special = specialOf(C, seed, level), P = C.special[special] || C.sites.kinds[site], more = Math.floor(C.size.each * (Math.min(level, C.deep.growsTo) - 1));
  const den = lair && !last, w = den ? between(r, ...C.den.w) : between(r, ...C.size.w) + more, h = den ? between(r, ...C.den.h) : between(r, ...C.size.h) + Math.floor(more / 2);
  let dug;
  const good = o => o.floor >= w * h * C.minFloorPct / 100 && !(o.plan && o.plan.rails && o.plan.rails.some(t => o.block[t] !== 0)); // CAVE-42: never a mine with its rails in the rock
  // Nearly always right the first time; an open hall if 40 tries were all too small.
  for (let i = 0; i < 40; i++) { dug = dig(C, r, w, h, layout); if (good(dug)) break; }
  if (!good(dug)) dug = { block: Uint8Array.from({ length: w * h }, (_, t) => (t % w < 1 || t % w >= w - 1 || t < 2 * w || t >= (h - 1) * w ? WALL : 0)) };
  const map = { w, h, px: data.foot.tilePx, block: dug.block };
  const floor = [...map.block.keys()].filter(t => !map.block[t]);
  // The ladder stands against a wall, with room to step off it.
  const spots = floor.filter(t => map.block[t - w] === WALL && !map.block[t + w]);
  const up = (spots.length ? spots : floor)[randInt(r, (spots.length || floor.length))];
  const dist = steps(map, up);
  const taken = new Set([up, up + w, ...(dug.plan ? dug.plan.keep : [])]);
  const take = least => {
    const from = floor.filter(t => !taken.has(t) && dist[t] >= least);
    const t = from.length ? from[randInt(r, from.length)] : -1;
    if (t >= 0) taken.add(t);
    return t;
  };
  const deepest = Math.max(...floor.map(t => dist[t]));
  const chest = take(Math.floor(deepest * 0.7));
  const things = [], foes = [];
  let guard = null;
  if (lair) { // the boss sleeps by its treasure, nearer the middle than the chest is, and nothing stands there, or it wouldn't notice you
    const [x, y] = middle(map, chest), [mx, my] = [w * map.px / 2, h * map.px / 2], d = Math.hypot(mx - x, my - y), room = C.foes[boss].radiusPx + map.px / 2;
    guard = { kind: boss, x: x + (mx - x) / d * 34, y: y + (my - y) / d * 34 };
    for (const t of floor) { const [tx, ty] = middle(map, t); if (Math.max(Math.abs(tx - guard.x), Math.abs(ty - guard.y)) < room) taken.add(t); }
  }
  for (let i = 0; i < Math.floor(is.smash * ((P && P.smashTimes) || 1)); i++) {
    const t = take(2);
    if (t < 0) break;
    const kind = pickWeighted(r, (P && P.smashMix) || C.smashMix);
    things.push({ t, kind, hp: C.smashHp[kind], hitAt: -99 });
    map.block[t] = THING;
  }
  for (let i = 0; i < Math.floor(is.foeCount * (P ? P.foeTimes ?? 1 : 1)); i++) {
    const t = take(Math.min(C.foeGapTiles, Math.floor(deepest / 2)));
    if (t < 0) break;
    const [x, y] = middle(map, t);
    foes.push({ kind: pickWeighted(r, (P && P.foeMix) || is.band.foeMix), x, y });
  }
  if (guard) foes.push(guard);
  const more2 = extras(data, seed, level, { map, floor, taken, dist, up, things, lair, special, not: dug.plan ? [...(dug.plan.water || []), ...(dug.plan.isle || [])] : [] }); // no secret room in a lake
  if (dug.plan) flood(dug.plan, map.block); // last, so nothing else sees the island
  return { map, layout, special, up, chest, things, foes, site: dug.plan ? site : '', plan: dug.plan, ...more2 };
}

// CAVE-24: which level of each place has another kind of weapon lying about, and which kind.
export function armOf(C, seed, level) {
  const place = Math.ceil(level / C.bandLevels), r = makeRng(streamSeed(seed, `cave arms ${place}`)), at = (place - 1) * C.bandLevels + 1 + randInt(r, C.bandLevels - 1);
  const kinds = Object.keys(C.arms).filter(k => k !== 'sword'), first = randInt(makeRng(streamSeed(seed, 'cave arms')), kinds.length);
  return at === level ? kinds[(first + place) % kinds.length] : '';
}

// What 0.8.2 adds to a level, dealt after everything else with dice of its own: veins to dig (CAVE-27), a weapon
// (CAVE-24), a secret room (CAVE-26) and spikes (CAVE-25). The boss's hall has none of them.
function extras(data, seed, level, { map, floor, taken, dist, up, things, lair, special, not }) {
  const C = data.cave, r = makeRng(streamSeed(seed, `cave extras ${level}`)), out = { arm: null, secret: null, traps: [], spot: null, mimic: null, thief: null, relic: -1, puzzle: null };
  if (lair) return out;
  const some = ({ first, each }) => { const n = first + each * (Math.min(level, C.deep.growsTo) - 1); return Math.floor(n) + (rand(r) < n % 1 ? 1 : 0); };
  const take = least => {
    const from = floor.filter(t => !taken.has(t) && !map.block[t] && dist[t] >= least), t = from.length ? from[randInt(r, from.length)] : -1;
    if (t >= 0) taken.add(t);
    return t;
  };
  const kind = armOf(C, seed, level);
  if (kind) { const t = take(4); if (t >= 0) out.arm = { t, kind }; }
  for (const [k, n] of Object.entries(C.veins)) for (let i = some(n); i > 0; i--) { const t = take(4); if (t >= 0) { things.push({ t, kind: k, hp: C.smashHp[k], hitAt: -99 }); map.block[t] = THING; } }
  if (rand(r) * 100 < C.secret.pct) out.secret = hideRoom(C, r, map, up, C.secret.room, CRACK, new Set(), not);
  if (level >= C.traps.from && special !== 'treasure') for (let i = Math.min(C.traps.most, some(C.traps)); i > 0; i--) {
    const t = take(3), step = rand(r) < 0.5 ? 1 : map.w, phase = randInt(r, 1000) / 1000;
    if (t < 0) break;
    const row = [t];
    for (let n = between(r, ...C.traps.row), k = t + step; row.length < n && map.block[k] === 0 && !taken.has(k) && dist[k] >= 3; k += step) { row.push(k); taken.add(k); }
    for (const k of row) out.traps.push({ t: k, phase });
  }
  const meet = spotOf(C, seed, level, l => specialOf(C, seed, l)); // after the rest, so what 0.8.3 dug stays as it was
  if (meet) { const t = take(5); if (t >= 0) out.spot = { t, kind: meet }; }
  if (mimicOn(C, seed, level, special)) { const t = take(C.foeGapTiles); if (t >= 0) { const [x, y] = middle(map, t); out.mimic = { kind: 'mimic', x, y }; } }
  if (thiefOn(C, seed, level, special)) { const t = take(C.foeGapTiles); if (t >= 0) { const [x, y] = middle(map, t); out.thief = { kind: 'monkey', x, y }; } }
  if (relicOn(C, seed, level)) out.relic = take(6); // CAVE-36
  const riddle = puzzleOn(C, seed, level, l => specialOf(C, seed, l));
  if (riddle) out.puzzle = digPuzzle(C, makeRng(streamSeed(seed, `cave vault ${level}`)), map, riddle, { floor, taken, take, vault: () => { for (const size of C.puzzle.rooms) { const v = hideRoom(C, r, map, up, size, WALL, taken, [...not, ...(out.secret ? out.secret.room : [])]); if (v) return v; } return null; } }); // CAVE-39
  return out;
}
// A crack in a wall you can see the face of, with solid rock behind it for a room. The room stays rock until it is opened.
// `face` is the tile it leaves in the wall, `taken` and `not` the tiles to keep clear in front of it and behind it.
function hideRoom(C, r, map, up, size = C.secret.room, face = CRACK, taken = new Set(), not = []) {
  const { w, block } = map, [rw, rh] = size, half = rw >> 1, spots = [];
  for (let t = 0; t < block.length; t++) {
    const x = t % w, y = Math.floor(t / w);
    if (block[t] !== WALL || not.includes(t) || t === up - w || x < half + 2 || x > w - half - 3 || y < rh + 3 || y > map.h - 3 || block[t + w] !== 0 || taken.has(t + w)) continue;
    let solid = block[t - 1] === WALL && block[t + 1] === WALL;
    for (let b = 1; b <= rh + 1 && solid; b++) for (let a = -half - 1; a <= half + 1; a++) if (block[t - b * w + a] !== WALL || not.includes(t - b * w + a)) { solid = false; break; }
    if (solid) spots.push(t);
  }
  if (!spots.length) return null;
  const t = spots[randInt(r, spots.length)], room = [];
  for (let b = 1; b <= rh; b++) for (let a = -half; a <= half; a++) room.push(t - b * w + a);
  block[t] = face;
  return { t, hp: C.secret.hp, hitAt: -99, room };
}
