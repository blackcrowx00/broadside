// The player's ships in look B (LOOK-7), from the file the game loads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { DATA } from '../../web/data/index.js';
import { SHIPS, COLORS, WET, SAIL, TRIM, FLAG, GOLD, SAILS, TRIMS } from '../../web/art/ships.js';
import { useShip, shipArt } from '../../web/js/ship-pics.js';
import { dressShip, drawShip, PARTS } from '../../web/js/ship-sprites.js';
import { PATTERNS } from '../../web/js/patterns.js';
import * as OLD from '../../web/art/sprites/player.js';
import * as FLAGS from '../../web/art/sprites/flags.js';

const HULLS = Object.keys(DATA.hulls), file = readFileSync(new URL('../../web/art/ships.bin', import.meta.url)), px = Object.fromEntries(HULLS.map(h => [h, new Uint8Array(inflateRawSync(file.subarray(SHIPS[h].pack[0], SHIPS[h].pack[0] + SHIPS[h].pack[1])))]));
const PLAIN = { sail: 'canvas', trim: 'blue' }, within = (v, [at, n]) => v >= at && v < at + n, share = (p, r) => p.ix.filter(v => within(v, r)).length;
const withPics = fn => () => { for (const h of HULLS) useShip(h, px[h]); try { fn(); } finally { for (const h of HULLS) useShip(h, null); } };
const colour = (p, v) => [...p.look.rgba.subarray(v * 4, v * 4 + 4)], rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

test('LOOK-7 every ship is in the file, in 16 directions, with every part and figurehead, a quarter larger than before', withPics(() => {
  assert.deepEqual(Object.keys(SHIPS).sort(), [...HULLS].sort());
  assert.equal(Object.values(SHIPS).reduce((n, s) => n + s.pack[1], 0), file.length);
  for (const h of HULLS) {
    const d = dressShip(h, PLAIN), art = shipArt(h); assert.equal(px[h].length, SHIPS[h].size); assert.equal(d.frames.length, 16); assert.ok(d.frames.every(f => f.length === d.bob.length));
    for (const p of PARTS) assert.ok(d.parts[p].filter(Boolean).length >= 12, `${h} ${p} shows from most sides`);
    for (const b of ['mermaid', 'serpent', 'swan']) assert.ok(art.bows[b].filter(Boolean).length >= 9, `${h} ${b}`);
    const width = rows => Math.max(...rows.map(r => r.replace(/[LA]/g, '.').search(/\.*$/))) - Math.min(...rows.map(r => r.replace(/[LA]/g, '.').search(/[^.]/)).filter(x => x >= 0)), k = art.body[0].w / width(OLD[h].frames[0][0]);
    assert.ok(k > 1.1 && k < 1.42, `${h}: ${k}`);
    const cloth = p => d.parts[p].reduce((n, a, i) => { const box = [...art.body[i].ix].map((v, o) => [v, o]).filter(([v]) => within(v, SAIL)).length; return n + box + (a ? share(a, SAIL) : 0); }, 0);
    assert.ok(cloth('fullSails') > 1.06 * cloth('emblem'), `LOOK-4 ${h}`);
  }
}));

test('LOOK-7 LOOK-3 LOOK-5 paint changes the sails, the trim and the flag, each to its own shades, and nothing else', withPics(() => {
  assert.deepEqual([Object.keys(SAILS), Object.keys(TRIMS)], [Object.keys(DATA.look.sails), Object.keys(DATA.look.trims)]);
  for (const l of Object.values(SAILS)) assert.equal(l.length, SAIL[1]); for (const l of Object.values(TRIMS)) assert.deepEqual([l.length, l.length], [TRIM[1], FLAG[1]]);
  for (const h of HULLS) {
    const p = dressShip(h, { sail: 'royal', trim: 'gold', pennant: 'red' }).frames[3][1];
    COLORS.forEach((c, v) => assert.deepEqual(colour(p, v), within(v, SAIL) ? [...rgb(SAILS.royal[v - SAIL[0]]), 255] : within(v, TRIM) ? [...rgb(TRIMS.gold[v - TRIM[0]]), 255] : within(v, FLAG) ? [...rgb(TRIMS.red[v - FLAG[0]]), 255] : c));
    for (const r of [SAIL, TRIM, FLAG]) assert.ok(share(p, r) > 4, `${h} shows ${r}`);
  }
}));

test('LOOK-7 BDG-3 CPT-9 a pattern takes the trim and gold covers the cloth, on sail pixels only, and it stays put as the ship bobs', withPics(() => {
  for (const h of HULLS) for (const pattern of [...Object.keys(PATTERNS), 'gold']) {
    const d = dressShip(h, { ...PLAIN, pattern }), seen = d.frames[3].map((p, f) => { const m = new Map(); p.ix.forEach((v, o) => { if (v <= WET) return; const to = p.look.sew(v, p.x + o % p.w, p.y + Math.floor(o / p.w)); if (!within(v, SAIL)) assert.equal(to, v); else { assert.ok(pattern === 'gold' ? within(to, GOLD) : to === v || within(to, TRIM)); m.set(`${p.x + o % p.w},${p.y + Math.floor(o / p.w) - d.bob[f]}`, to); } }); return m; });
    assert.ok([...seen[0].values()].filter(v => !within(v, SAIL)).length > 8, `${h} ${pattern}`); let same = 0; for (const [k, v] of seen[0]) { if (seen[1].has(k)) { same++; assert.equal(seen[1].get(k), v); } } assert.ok(same > 50);
  }
}));

test('LOOK-7 BDG-4 a mast flag takes the pennant\'s place; the figurehead gives way to the iron one; all of it is painted ahead', withPics(() => {
  for (const h of HULLS) {
    const d = dressShip(h, { ...PLAIN, flag: 'skull', bow: 'swan' }), plain = new Set(d.jobs.filter(j => !j[2]).map(j => j[0])), white = new Set(d.jobs.filter(j => j[2]).map(j => j[0])), seen = [], bank = { get: (rows, flip, w) => { assert.ok((w ? white : plain).has(rows)); return rows; } }, ctx = { drawImage: (...a) => seen.push(a) };
    for (let dir = 0; dir < 16; dir++) {
      assert.equal(share(d.frames[dir][0], FLAG), 0); const [x, y] = d.mast[dir]; assert.ok(x >= 0 && x < d.w && y >= -2 && y < d.h / 2, `${h} ${dir}: ${x},${y}`);
      for (let fr = 0; fr < d.bob.length; fr++) for (const w of [false, true]) { seen.length = 0; drawShip(ctx, bank, d, 100, 100, dir, fr, ['fullSails', 'armour', 'cannons', 'figurehead'], w); assert.equal(seen.at(-1)[0], FLAGS.skull.frames[fr % 3]); assert.ok(!seen.some(s => d.bow.includes(s[0]))); }
    }
    seen.length = 0; drawShip(ctx, bank, d, 100, 100, 0, 0, []); assert.ok(seen.some(s => s[0] === d.bow[0]));
  }
}));

test('LOOK-7 moored it leaves no wake, on a card no shadow, and the hit flash never whitens the water', withPics(() => {
  const d = w => dressShip('galleon', PLAIN, w).frames[2][0], clear = p => COLORS.map((_, v) => v).filter(v => v && !colour(p, v)[3]);
  assert.deepEqual(clear(d('sailing')), []); assert.deepEqual(clear(d('moored')), Array.from({ length: WET - 1 }, (_, i) => i + 2)); assert.ok(d('dry').ix.every(v => !v || v > WET));
  const ship = dressShip('galleon', PLAIN); for (const f of ship.frames.flat()) { const w = ship.white(f); assert.ok(w.ix.every(v => !v || v > WET)); }
  assert.equal(ship.white(ship.frames[0][0]), (e => e.white(e.frames[0][0]))(dressShip('galleon', { sail: 'storm', trim: 'red' })), 'one white picture for every paint');
}));

test('LOOK-7 without the file, or with a broken one, the older ships show', () => {
  useShip('sloop', px.sloop.subarray(9)); assert.equal(shipArt('sloop'), null); assert.equal(dressShip('sloop', PLAIN).frames[0][0], OLD.sloop.frames[0][0]);
});
