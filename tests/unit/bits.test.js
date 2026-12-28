// LOOK-10: the last of the older drawings in the new look: blasts, smoke, splashes, seaweed, the whirlpool, and the caves' water, rails, spikes and fires.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as SHOTS from '../../web/art/sprites/weapons.js';
import * as SPARKS from '../../web/art/sprites/effects.js';
import * as GROUND from '../../web/art/sprites/tiles.js';
import * as BIG from '../../web/art/sprites/boss.js';
import * as GRIDS from '../../web/art/sprites/foot.js';
import * as HARBOR from '../../web/art/sprites/port.js';
import * as LOOT from '../../web/art/sprites/pickups.js';
import { BIT_PICS, BITS_SHEET } from '../../web/art/bits.js';
import { cutFoes, whole } from '../../web/js/foe-pics.js';
import { FOOT } from '../../web/js/foot-art.js';
import { ARMS, BOSS, EFFECTS, PICKUPS, PORT, TILES, useBits } from '../../web/js/sea-art.js';
import { isRelit } from '../../web/js/relight.js';
import { DEEP_WATER, RIMS, rotateGrid, tintFor } from '../../web/js/sprites.js';
import { PALETTES } from '../../web/art/palettes.js';

const OLD = { ...SHOTS, ...SPARKS, ...GROUND, ...BIG, ...GRIDS, ...HARBOR, ...LOOT, parrotFly: SHOTS.parrot }; // two parrots: the one that flies, and the one that sits on the island

test('LOOK-10 LOOK-13 every picture lies inside the sheet and has the older drawing\'s frames and speed; only a fire\'s light makes one bigger', () => {
  const png = readFileSync(new URL('../../web/art/bits.png', import.meta.url)); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], BITS_SHEET); assert.ok(png.length < 80 * 1024);
  for (const n of ['whirlpool', 'smoke', 'splash', 'seaweed', 'kegBlast26', 'kegBlast34', 'shellBlast26', 'shellBlast34', 'starBlast18', 'starBlast22', 'flarePatch18', 'flarePatch22', 'caveWater', 'caveShore', 'rails', 'spikes', 'torch', 'flame', 'hole', 'crack']) assert.ok(BIT_PICS[n], n);
  for (const [n, p] of Object.entries(BIT_PICS)) {
    const o = OLD[n]; assert.ok(o, n); assert.deepEqual([p.at.length, p.fps, p.dirs], [o.frames.length, o.fps, o.dirs], n);
    if (n === 'marketShip') assert.ok(p.w > 2 * o.w && p.w <= 140, 'LOOK-13: a dock with piers, larger than the older ship'); else if (n !== 'torch' && n !== 'flame') assert.deepEqual([p.w, p.h, p.anchor], [o.w, o.h, o.anchor], n);
    for (const [x, y] of p.at) assert.ok(x >= 0 && y >= 0 && x + p.w <= BITS_SHEET[0] && y + p.h <= BITS_SHEET[1], n);
  }
});

test('LOOK-10 LOOK-13 without the sheet the older drawings stay; with it the new ones show, and how far a blast reaches stays the same', () => {
  assert.equal(useBits(null), false); assert.equal(TILES.seaweed, GROUND.seaweed); assert.equal(FOOT.rails, GRIDS.rails);
  const pics = cutFoes({ data: new Uint8Array(BITS_SHEET[0] * BITS_SHEET[1] * 4).fill(255), width: BITS_SHEET[0] }, BIT_PICS); assert.ok(whole(pics)); assert.equal(useBits(pics), true);
  for (const [set, was] of [[ARMS, SHOTS], [EFFECTS, SPARKS], [TILES, GROUND], [BOSS, BIG], [PORT, HARBOR], [PICKUPS, LOOT], [FOOT, GRIDS]]) for (const n in was) { const pic = pics[was === SHOTS && n === 'parrot' ? 'parrotFly' : n]; if (pic) assert.ok(set[n].frames === pic.frames, n); else assert.ok(set[n] === was[n], n); assert.equal(set[n].r, was[n].r, n); }
  assert.equal(ARMS.kegBlast26.r, 26);
});

test('LOOK-10 the small rest gets the new light: the arrow at the edge, small shot, the song bubble, opened crates and the caves\' signs', () => {
  for (const s of [BIG.songBubble, SHOTS.swivelBall, SHOTS.grapePellet, SPARKS.crateOpen, GRIDS.signs, GRIDS.plate, GRIDS.hatch, GRIDS.shard, GRIDS.caveMouth]) assert.ok(s.frames.every(f => isRelit(f)));
});

test('LOOK-10 RUN-11 the whirlpool\'s eye is dark and blue on every sea, never brown', () => {
  assert.equal(tintFor('sunny'), null); assert.deepEqual(Object.keys(DEEP_WATER).sort(), Object.keys(PALETTES).filter(n => n !== 'sunny').sort());
  for (const n of Object.keys(DEEP_WATER)) for (const c of [[4, 29, 51], [7, 48, 79], [11, 69, 112]]) { const [r, g, b] = tintFor(n)(...c); assert.ok(r < g && g < b && b < 50, `${n} ${c}`); }
});

test('LOOK-11 all that is seen while playing has a picture: treasure, the Floating Market, shots, lights, and what stands about in the caves', () => {
  for (const [set, extra] of [[HARBOR], [LOOT], [SHOTS, { parrot: 'parrotFly' }], [SPARKS], [BIG]]) for (const n in set) if (set[n]?.frames && !(set === BIG && n !== 'songBubble')) assert.ok(BIT_PICS[extra?.[n] || n], n);
  for (const n in GRIDS) if (/(Floor|Face|Top)$|^(cave(Chest|Crate|Gem|Ore|Pot|Rock)|sword|axe|pike|slash|hat[A-Z]|bow)|^(barrel|bomb|bone|bread|cart|coins|gem|hatch|ladderUp|lever|meat|ore|pier|pierPost|plate|powder|pushStone|raft|shard|shrine|signs|splinter|spore|sporeCloud|vaultDoor)$/.test(n)) assert.ok(BIT_PICS[n], n);
});

test('LOOK-11 the pictures the game turns in quarters turn the way the letter grids do', () => {
  const rows = ['OR.', '..B', 'G..'], of = c => (c === '.' ? 0 : c.charCodeAt(0)), data = new Uint8ClampedArray(5 * 5 * 4), pic = { data, sw: 5, x: 1, y: 2, w: 3, h: 3 };
  rows.forEach((r, y) => [...r].forEach((c, x) => data.fill(of(c), ((y + 2) * 5 + x + 1) * 4, ((y + 2) * 5 + x + 2) * 4)));
  for (let t = 0; t < 4; t++) { const g = rotateGrid(rows, t), p = rotateGrid(pic, t); g.forEach((r, y) => [...r].forEach((c, x) => assert.equal(p.data[((p.y + y) * p.sw + p.x + x) * 4], of(c), `${t} ${x} ${y}`))); }
});

// The sheet as art/review/sketches/r3.js writes it: one IDAT, no filters.
function pixels() {
  const png = readFileSync(new URL('../../web/art/bits.png', import.meta.url)), at = png.indexOf('IDAT'), raw = inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4))), [w, h] = BITS_SHEET, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) { assert.equal(raw[y * (w * 4 + 1)], 0); data.set(raw.subarray(y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1)), y * w * 4); }
  return cutFoes({ data, width: w }, BIT_PICS);
}
test('LOOK-11 RUN-11 on the later seas only what the foes throw has a red rim; treasure and your own shots stay dark', () => {
  const pics = pixels(), shades = n => { const out = new Set(); for (const f of pics[n].frames.flat()) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const o = ((f.y + y) * f.sw + f.x + x) * 4; if (f.data[o + 3]) out.add(f.data[o] << 16 | f.data[o + 1] << 8 | f.data[o + 2]); } return [...out]; };
  assert.deepEqual(Object.keys(RIMS).sort(), Object.keys(PALETTES).filter(n => n !== 'sunny').sort());
  for (const sea of Object.keys(RIMS)) {
    const to = tintFor(sea), seen = n => shades(n).filter(v => (v >> 16) + (v >> 8 & 255) + (v & 255) < 125).map(v => to(v >> 16, v >> 8 & 255, v & 255));
    for (const n of [...Object.keys(LOOT), ...Object.keys(HARBOR), 'powderKeg', 'chain8', 'chain12', 'harpoon', 'grapePellet', 'mortarShell', 'parrotFly', 'boarder', 'boarderLeap']) for (const c of seen(n)) assert.ok(c.every(v => v < 40), `${sea} ${n} ${c}`);
    assert.ok(seen('foeBall').some(([r, g]) => r > 230 && g > 90), `${sea}: a foe's shot glows`);
  }
});

test('CAVE-33 shut and asleep, the chest that bites is the real chest pixel for pixel; with its eyes out it is not', () => {
  const pics = pixels(), rows = f => { const out = []; for (let y = 0; y < f.h; y++) { const o = ((f.y + y) * f.sw + f.x) * 4, r = f.data.subarray(o, o + f.w * 4); if (r.some(v => v)) out.push([...r].join()); } return out.join('|'); }, foot = f => { let y = f.h - 1; while (!f.data.subarray(((f.y + y) * f.sw + f.x) * 4, ((f.y + y) * f.sw + f.x + f.w) * 4).some(v => v)) y--; return y; };
  const { mimic, caveChest } = pics; assert.ok(rows(mimic.frames[0]) === rows(caveChest.frames[0])); assert.ok(rows(mimic.frames[1]) !== rows(caveChest.frames[0])); assert.equal(mimic.w, caveChest.w); assert.equal(mimic.anchor[0], caveChest.anchor[0]);
  assert.equal(foot(mimic.frames[0]) - mimic.anchor[1] + 2, foot(caveChest.frames[0]) - caveChest.anchor[1], 'cave-render.js draws it 2 lower, so its foot is where a chest has it');
});
