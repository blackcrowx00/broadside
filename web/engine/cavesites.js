// Levels that are a place of their own (CAVE-40 to CAVE-42): a wrecked ship, a lake with a raft, a mine with a cart.
// Pure and seeded, like cave.js. The way down never needs the raft or the cart.
import { makeRng, streamSeed, rand, randInt } from './rng.js';
import { middle, moveBody, tileAt, WATER } from './walk.js';
import { rock, between, WALL } from './cavegen.js';

// At most one in a place, on a level with nothing else special about it: 'wreck', 'lake', 'mine' or ''.
export function siteOn(C, seed, level, specialAt) {
  const S = C.sites, place = Math.ceil(level / C.bandLevels), first = (place - 1) * C.bandLevels + 1, r = makeRng(streamSeed(seed, `cave site ${place}`)), is = rand(r) * 100 < S.pct, some = [];
  for (let l = Math.max(2, first); l < first + C.bandLevels - 1; l++) if (!specialAt(l)) some.push(l);
  const at = some[randInt(r, some.length || 1)], kinds = Object.keys(S.kinds).filter(k => at >= S.kinds[k].from);
  return is && at === level ? kinds[randInt(r, kinds.length)] : '';
}

const ring = (t, w) => [-1, 0, 1].flatMap(b => [t + b * w - 1, t + b * w, t + b * w + 1]);
// How each is dug: { block, keep, ... }. `keep` is tiles that nothing may lie on.
export const SITES = {
  // A ship on its side: a hull with a pointed bow, cut into cabins, each with a door or two.
  wreck(C, r, w, h) {
    const { g, open, shut } = rock(w, h), cy = (h + 1) / 2, bow = rand(r) < 0.5, half = Math.min(6, (h - 4) / 2);
    for (let x = 1; x < w - 1; x++) {
      const along = (bow ? x : w - 1 - x) / (w - 1), wide = half * (along < 0.6 ? 0.86 + along * 0.23 : Math.sqrt(Math.max(0, 1 - ((along - 0.6) / 0.4) ** 2)));
      if (wide >= 0.8) open(x, Math.ceil(cy - wide), 1, Math.max(2, Math.floor(wide * 2)));
    }
    for (let i = 1; i < 4; i++) { const x = Math.round(w * i / 4.4) + (bow ? 0 : 2) + randInt(r, 2); shut(x, 2, 1, h - 3); const y = Math.round(cy) - between(r, 1, 3); open(x, y, 1, 2); if (rand(r) < 0.7) open(x, y + 3, 1, 2); }
    return { block: g, keep: [] };
  },
  // A great cave round a lake, with an island in it. The lake counts as rock until the level is dug.
  lake(C, r, w, h) {
    const { g, open } = rock(w, h), cx = (w - 1) / 2 + randInt(r, 3) - 1, cy = (h + 1) / 2, water = [], isle = [], turn = rand(r) * 6.28;
    const far = (x, y, a, b) => Math.hypot((x - cx) / a, (y - cy) / b);
    for (let y = 2; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const wave = 1 + Math.sin(Math.atan2(y - cy, x - cx) * 3 + turn) * 0.07, t = y * w + x;
      if (far(x, y, 2.4, 1.5) <= 1) isle.push(t); else if (far(x, y, w * 0.27, h * 0.25) <= wave) water.push(t); else if (far(x, y, w / 2 - 1.2, h / 2 - 1.2) <= wave + 0.06) open(x, y);
    }
    return { block: g, keep: [], water, isle };
  },
  // Two galleries and a shaft between them, with rails all the way, and rooms on both sides.
  mine(C, r, w, h) {
    const { g, open } = rock(w, h), flip = rand(r) < 0.5, y1 = between(r, 4, 6), y2 = h - between(r, 5, 7), xm = between(r, Math.round(w * 0.4), Math.round(w * 0.6)), a = flip ? y2 : y1, b = flip ? y1 : y2, rails = [], rooms = [];
    open(2, a - 1, xm - 1 + 2, 3); open(xm - 1, Math.min(a, b) - 1, 3, Math.abs(a - b) + 3); open(xm - 1, b - 1, w - 2 - xm, 3);
    for (let x = 3; x <= xm; x++) rails.push(a * w + x);
    for (let y = a; y !== b;) { y += Math.sign(b - a); rails.push(y * w + xm); }
    for (let x = xm + 1; x <= w - 5; x++) rails.push(b * w + x);
    for (const [x0, x1, y] of [[2, xm - 3, a], [xm + 4, w - 3, b]]) { // a big room on the far side of each gallery
      const down = y < h / 2, y0 = down ? y + 3 : 2, y9 = down ? h - 2 : y - 3; if (x1 - x0 < 3 || y9 - y0 < 1) continue;
      open(x0, y0, x1 - x0 + 1, y9 - y0 + 1); rooms.push(((y0 + y9) >> 1) * w + ((x0 + x1) >> 1)); const x = between(r, x0, x1 - 2); open(x, down ? y : y9, 2, Math.abs(y - (down ? y0 : y9)) + 1); // from the room to the gallery
    }
    const ends = [rails[0], rails[rails.length - 1]].flatMap(t => ring(t, w)); // room to get in and out
    return { block: g, keep: [...rails, ...ends], rails, rooms };
  },
};
// The digger's last touch: the lake fills up, and its island comes out of the water.
export function flood(plan, block) { for (const t of plan.water || []) block[t] = WATER; for (const t of plan.isle || []) block[t] = 0; }

export function setSite(s, L) {
  s.site = L.site; s.raft = s.cart = null; s.aboard = '';
  const p = L.plan || {}, w = s.map.w;
  for (const t of [...(p.keep || []), ...(p.isle || [])]) s.keep.add(t);
  if (s.site === 'lake') {
    s.sea = { ...s.map, block: s.map.block.map(v => (v === WATER ? 0 : WALL)) };
    // The raft waits by the shore: a water tile with land beside it that isn't the island.
    // Nothing else with a button lies near the tile you board from.
    const isle = new Set(p.isle), used = [s.up, s.arm0?.t, s.spot?.t, ...(s.puzzle ? s.puzzle.levers.map(o => o.t) : [])], docks = [];
    for (const t of p.water) for (const n of [t - 1, t + 1, t - w, t + w]) if (s.map.block[n] === 0 && !isle.has(n)) docks.push({ t, n, clear: !ring(n, w).some(k => used.includes(k)) });
    const good = docks.filter(o => o.clear), from = good.length ? good : docks, { t: at, n: pier } = from[randInt(makeRng(streamSeed(s.seed, `cave raft ${s.level}`)), from.length)], [x, y] = middle(s.map, at);
    s.raft = { x, y, dock: at, pier, isle: p.isle };
    for (const t of ring(pier, w)) s.keep.add(t);
    return p.isle;
  }
  if (s.site === 'mine') s.cart = { rails: p.rails, at: 0, to: 0, hit: [], rides: 0 };
  return [];
}
export const cartSpot = s => { const { rails, at } = s.cart, i = Math.floor(at), [x0, y0] = middle(s.map, rails[i]), [x1, y1] = middle(s.map, rails[Math.min(rails.length - 1, i + 1)]), k = at - i; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]; };

// CAVE-41: the land beside the raft you could step onto, or -1.
export function shoreBy(s) {
  let best = -1, least = s.data.cave.sites.reachPx;
  const at = tileAt(s.map, s.me.x, s.me.y), w = s.map.w;
  for (const t of [at - 1, at + 1, at - w, at + w]) { const [x, y] = middle(s.map, t), d = Math.hypot(x - s.me.x, y - s.me.y); if (s.map.block[t] === 0 && d < least) { least = d; best = t; } }
  return best;
}
// What the button offers here: 'raft', 'shore', 'cart' or null.
export function siteNear(s) {
  const by = (x, y) => Math.hypot(x - s.me.x, y - s.me.y) <= s.data.cave.sites.reachPx;
  if (s.aboard === 'raft') return shoreBy(s) >= 0 ? 'shore' : null;
  if (s.aboard) return null;
  return s.raft && by(s.raft.x, s.raft.y) ? 'raft' : s.cart && by(...cartSpot(s)) ? 'cart' : null;
}
export function siteDo(s, what) {
  const m = s.me;
  s.near = -1;
  if (what === 'raft') { s.aboard = 'raft'; [m.x, m.y] = [s.raft.x, s.raft.y]; }
  else if (what === 'shore') { [m.x, m.y] = middle(s.map, shoreBy(s)); s.aboard = ''; }
  else { const c = s.cart, end = c.rails.length - 1; s.aboard = 'cart'; c.to = c.at > end / 2 ? 0 : end; c.hit = []; c.rides++; [m.x, m.y] = cartSpot(s); }
}
// Moving while aboard, in place of walking. `run` is called for each foe the cart runs into, once a ride.
export function sail(s, mx, my, v, run) {
  const m = s.me, d = Math.hypot(mx, my);
  if (s.aboard === 'raft') { m.moving = false; if (d > 0) { m.face = Math.atan2(my, mx); moveBody(s.sea, m, mx * v, my * v, true); s.raft.x = m.x; s.raft.y = m.y; } return; }
  const c = s.cart, K = s.data.cave.sites.cart, go = Math.sign(c.to - c.at) * K.speedPxPerSec / s.hz / s.map.px, was = [m.x, m.y];
  c.at = Math.abs(c.to - c.at) <= Math.abs(go) ? c.to : c.at + go;
  [m.x, m.y] = cartSpot(s); m.moving = false;
  if (m.x !== was[0] || m.y !== was[1]) m.face = Math.atan2(m.y - was[1], m.x - was[0]);
  for (const f of [...s.foes]) if (!c.hit.includes(f.id) && Math.hypot(f.x - m.x, f.y - m.y) <= f.r + K.widePx) { c.hit.push(f.id); run(f, K.damage); }
  if (c.at === c.to) { s.aboard = ''; s.near = -1; m.hurtAt = s.tick; }
}
