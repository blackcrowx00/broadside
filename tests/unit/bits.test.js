// LOOK-10: the last of the older drawings in the new look: blasts, smoke, splashes, seaweed, the whirlpool, and the caves' water, rails, spikes and fires.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as SHOTS from '../../web/art/sprites/weapons.js';
import * as SPARKS from '../../web/art/sprites/effects.js';
import * as GROUND from '../../web/art/sprites/tiles.js';
import * as BIG from '../../web/art/sprites/boss.js';
import * as GRIDS from '../../web/art/sprites/foot.js';
import { BIT_PICS, BITS_SHEET } from '../../web/art/bits.js';
import { cutFoes, whole } from '../../web/js/foe-pics.js';
import { FOOT } from '../../web/js/foot-art.js';
import { ARMS, BOSS, EFFECTS, TILES, useBits } from '../../web/js/sea-art.js';
import { isRelit } from '../../web/js/relight.js';
import { DEEP_WATER, tintFor } from '../../web/js/sprites.js';
import { PALETTES } from '../../web/art/palettes.js';

const OLD = { ...SHOTS, ...SPARKS, ...GROUND, ...BIG, ...GRIDS };

test('LOOK-10 every picture lies inside the sheet and has the older drawing\'s frames and speed; only a fire\'s light makes one bigger', () => {
  const png = readFileSync(new URL('../../web/art/bits.png', import.meta.url)); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], BITS_SHEET); assert.ok(png.length < 80 * 1024);
  for (const n of ['whirlpool', 'smoke', 'splash', 'seaweed', 'kegBlast26', 'kegBlast34', 'shellBlast26', 'shellBlast34', 'starBlast18', 'starBlast22', 'flarePatch18', 'flarePatch22', 'caveWater', 'caveShore', 'rails', 'spikes', 'torch', 'flame', 'hole', 'crack']) assert.ok(BIT_PICS[n], n);
  for (const [n, p] of Object.entries(BIT_PICS)) {
    const o = OLD[n]; assert.ok(o, n); assert.deepEqual([p.at.length, p.fps], [o.frames.length, o.fps], n);
    if (n !== 'torch' && n !== 'flame') assert.deepEqual([p.w, p.h, p.anchor], [o.w, o.h, o.anchor], n);
    for (const [x, y] of p.at) assert.ok(x >= 0 && y >= 0 && x + p.w <= BITS_SHEET[0] && y + p.h <= BITS_SHEET[1], n);
  }
});

test('LOOK-10 without the sheet the older drawings stay; with it the new ones show, and how far a blast reaches stays the same', () => {
  assert.equal(useBits(null), false); assert.equal(TILES.seaweed, GROUND.seaweed); assert.equal(FOOT.rails, GRIDS.rails);
  const pics = cutFoes({ data: new Uint8Array(BITS_SHEET[0] * BITS_SHEET[1] * 4).fill(255), width: BITS_SHEET[0] }, BIT_PICS); assert.ok(whole(pics)); assert.equal(useBits(pics), true);
  for (const [set, was] of [[ARMS, SHOTS], [EFFECTS, SPARKS], [TILES, GROUND], [BOSS, BIG], [FOOT, GRIDS]]) for (const n in was) { if (BIT_PICS[n]) assert.equal(set[n].frames, pics[n].frames, n); else assert.equal(set[n], was[n], n); assert.equal(set[n].r, was[n].r, n); }
  assert.equal(ARMS.kegBlast26.r, 26);
});

test('LOOK-10 the small rest gets the new light: the arrow at the edge, small shot, the song bubble, opened crates and the caves\' signs', () => {
  for (const s of [BIG.songBubble, SHOTS.swivelBall, SHOTS.grapePellet, SPARKS.crateOpen, GRIDS.signs, GRIDS.plate, GRIDS.hatch, GRIDS.shard, GRIDS.caveMouth]) assert.ok(s.frames.every(f => isRelit(f)));
});

test('LOOK-10 RUN-11 the whirlpool\'s eye is dark and blue on every sea, never brown', () => {
  assert.equal(tintFor('sunny'), null); assert.deepEqual(Object.keys(DEEP_WATER).sort(), Object.keys(PALETTES).filter(n => n !== 'sunny').sort());
  for (const n of Object.keys(DEEP_WATER)) for (const c of [[4, 29, 51], [7, 48, 79], [11, 69, 112]]) { const [r, g, b] = tintFor(n)(...c); assert.ok(r < g && g < b && b < 50, `${n} ${c}`); }
});
