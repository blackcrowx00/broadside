// The player's ships in look B (LOOK-7): one file, web/art/ships.bin, laid out in web/art/ships.js. A pixel is a number,
// not a colour, so paint, patterns and golden sails only change what the numbers mean. The page waits for the file before
// it draws anything, but not for long: without it, the older letter-grid ships show, so the game always starts.
import { SHIPS, COLORS, WET, SAIL, TRIM, FLAG, GOLD, SAILS, TRIMS } from '../art/ships.js';
import { PATTERNS, shines } from './patterns.js';
import { pennantOf } from './looks.js';

const WAIT_MS = 2000; // after the code is in; index.html has the file on its way before that

// The pictures of one ship from its unpacked pixels: { ix, x, y, w, h }, (x, y) from the ship's anchor.
export function cutShip(px, { at }) {
  let from = 0; const cut = b => { if (!b) return null; const [x, y, w, h] = b, ix = px.subarray(from, from += w * h); return { ix, x, y, w, h }; }, each = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.map(cut)]));
  return { body: at.body.map(cut), water: at.water.map(f => f.map(cut)), flag: at.flag.map(f => f.map(cut)), parts: each(at.parts), bows: each(at.bows) };
}
// One file of ships: how they are laid out (`list`), and the pictures of those that are in. There are two, with the same
// numbers for the same colours: at sea (this one), and large at the dock (web/art/portships.js, PORT-7).
export function createFleet(list) {
  const arts = {};
  return {
    list, art: hull => arts[hull] || null,
    use(hull, px) { if (px && px.length === list[hull].size) arts[hull] = { ...cutShip(px, list[hull]), made: {} }; else delete arts[hull]; },
  };
}
export const AT_SEA = createFleet(SHIPS), shipArt = AT_SEA.art, useShip = AT_SEA.use;
// One ship's pixels, unpacked from its file.
export const unpackShip = async (file, { pack: [at, n] }) => new Uint8Array(await new Response(new Blob([file.subarray(at, at + n)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());

export async function loadShipPics() {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    const r = await fetch(new URL('../art/ships.bin', import.meta.url), { signal: stop.signal }); if (!r.ok) return;
    const file = new Uint8Array(await r.arrayBuffer());
    const got = await Promise.all(Object.entries(SHIPS).map(async ([hull, spr]) => [hull, await unpackShip(file, spr)]));
    if (got.every(([hull, px]) => px.length === SHIPS[hull].size)) for (const [hull, px] of got) useShip(hull, px); // all nine or none, so the fleet matches
  } catch { /* the older ships show */ } finally { clearTimeout(timer); }
}

// The smallest box around pictures that lie in the same drawing.
export function boxOf(list) {
  const on = list.filter(Boolean), x = Math.min(...on.map(p => p.x)), y = Math.min(...on.map(p => p.y));
  return [x, y, Math.max(...on.map(p => p.x + p.w)) - x, Math.max(...on.map(p => p.y + p.h)) - y];
}
// Pictures laid over each other, [picture, how far down], as one.
function stack(list) {
  const on = list.filter(l => l[0]).map(([p, down]) => ({ ...p, y: p.y + down })), [x, y, w, h] = boxOf(on), ix = new Uint8Array(w * h);
  for (const p of on) for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const v = p.ix[j * p.w + i]; if (v) ix[(p.y - y + j) * w + p.x - x + i] = v; }
  return { ix, x, y, w, h };
}

// What each number's colour is in this paint, and which numbers a pattern or gold turns into others.
function lookOf(paint, water) {
  const rgba = new Uint8Array(COLORS.flat()), put = ([at], shades) => shades.forEach((c, i) => { for (const k of [0, 1, 2]) rgba[(at + i) * 4 + k] = parseInt(c.slice(1 + 2 * k, 3 + 2 * k), 16); });
  put(SAIL, SAILS[paint.sail]); put(TRIM, TRIMS[paint.trim]); put(FLAG, TRIMS[pennantOf(paint)]); // LOOK-3, LOOK-5
  if (water !== 'sailing') for (let v = water === 'dry' ? 1 : 2; v <= WET; v++) rgba[v * 4 + 3] = 0;
  const [first, n] = SAIL, on = Object.hasOwn(PATTERNS, paint.pattern || '') ? PATTERNS[paint.pattern] : null, gold = paint.pattern === 'gold';
  const sew = (on || gold) && ((v, x, y) => { // BDG-3, CPT-9: on the sails only
    const i = v - first; if (i < 0 || i >= n) return v;
    if (gold) return GOLD[0] + Math.min(GOLD[1] - 1, i + (shines(x, y) ? 1 : 0));
    return on(x, y) ? TRIM[0] + Math.round(i * (TRIM[1] - 1) / (n - 1)) : v;
  });
  return { rgba, sew };
}

// The same as ship-sprites.js's dressShip, from the pictures. `flag`: a mast flag (BDG-4), in place of the pennant.
export function dressPics(hull, paint, water, flag, fleet = AT_SEA) {
  const { at, size, pack, ...spr } = fleet.list[hull], art = fleet.art(hull), [ax, ay] = spr.anchor, from = new Map(), jobs = [], look = lookOf(paint, water), { bob } = spr;
  const shift = p => p && { ...p, x: p.x + ax, y: p.y + ay }, key = flag ? 'bare' : 'own';
  // Kept per ship: every paint shares the white pictures of the hit flash, which leave the water out.
  const made = art.made[key] ||= art.body.map((b, d) => bob.map((down, f) => { const over = [[b, down], [flag ? null : art.flag[d][f], down]]; return { all: shift(stack([[art.water[d][f], 0], ...over])), dry: shift(stack(over)) }; }));
  const patches = art.made.patches ||= { parts: Object.fromEntries(Object.entries(art.parts).map(([p, l]) => [p, l.map(shift)])), bows: Object.fromEntries(Object.entries(art.bows).map(([p, l]) => [p, l.map(shift)])) };
  const coat = (p, white, down = 0) => { if (!p) return null; const mine = { ...p, rows: null, look: look.sew ? { ...look, sew: (v, x, y) => look.sew(v, x, y - down) } : look }; mine.rows = mine; from.set(mine, white); jobs.push([mine, false, false], [white, false, true]); return mine; };
  const frames = made.map(fs => fs.map(({ all, dry }, f) => coat(water === 'dry' ? dry : all, dry, bob[f])));
  const parts = Object.fromEntries(Object.entries(patches.parts).map(([p, l]) => [p, l.map(a => coat(a, a))]));
  const bow = Object.hasOwn(patches.bows, paint.bow || '') ? patches.bows[paint.bow].map(a => coat(a, a)) : null;
  if (flag) for (const rows of flag.frames) for (const flip of [false, true]) { from.set(rows, rows); jobs.push([rows, flip, false], [rows, flip, true]); }
  return { ...spr, frames, parts, jobs, flag, bow, white: p => from.get(p) };
}
