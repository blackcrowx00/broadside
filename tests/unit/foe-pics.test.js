// LOOK-6: the enemies' pictures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { foeTypes } from '../../web/engine/sim.js';
import { FOE_PICS, SHEET } from '../../web/art/foes.js';
import { PALETTES } from '../../web/art/palettes.js';
import { cutFoes, whole, foeSprite, sinkSprite } from '../../web/js/foe-pics.js';
import { tintOf } from '../../web/js/sprites.js';
import * as ENEMIES from '../../web/art/sprites/enemies.js';
import * as BOSS from '../../web/art/sprites/boss.js';

test('LOOK-6 every enemy has its new picture, with a shut shell, a way down and the broken fort where the game needs them', () => {
  for (const d of [...foeTypes(DATA).defs, DATA.hazards.spikyRock]) {
    if (d.sprite === 'songBubble') continue; // a bubble, not an enemy
    assert.ok(FOE_PICS[d.sprite], d.sprite); if (d.shutSprite) assert.ok(FOE_PICS[d.shutSprite], d.shutSprite);
    if (ENEMIES[d.sprite]) assert.equal(FOE_PICS[`${d.sprite}Sinks`].at.length, 6, `${d.sprite} goes down`);
    const was = ENEMIES[d.sprite] || BOSS[d.sprite]; assert.equal(FOE_PICS[d.sprite].dirs, was.dirs, `${d.sprite}: as many directions`);
  }
  assert.ok(FOE_PICS.fortBarnacle1 && FOE_PICS.fortBarnacle2);
  for (const k of [0, 1, 2, 3]) assert.equal(FOE_PICS[`armPiece${k}`].at.length, BOSS[`armPiece${k}`].frames.length, 'a Kraken arm that is down (KRAK-2)');
});

test('LOOK-6 every frame lies inside the sheet, and its spot on the water lies inside the frame', () => {
  const png = readFileSync(new URL('../../web/art/foes.png', import.meta.url)); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], SHEET);
  for (const [name, p] of Object.entries(FOE_PICS)) {
    for (const [x, y] of p.at) assert.ok(x >= 0 && y >= 0 && x + p.w <= SHEET[0] && y + p.h <= SHEET[1], name);
    assert.ok(p.anchor[0] > 0 && p.anchor[0] < p.w && p.anchor[1] > 0 && p.anchor[1] <= p.h + 8, name); assert.equal(p.at.length % (p.dirs || 1), 0, name);
  }
});

test('LOOK-6 a ship seen from every side has a row of frames for each, and the rest one row', () => {
  const cut = cutFoes({ data: [], width: SHEET[0] });
  assert.equal(cut.pirateSloop.frames.length, 8); assert.ok(cut.pirateSloop.frames.every(row => row.length === 4)); assert.equal(cut.shark.frames.length, 4);
  assert.deepEqual([cut.shark.frames[1].x, cut.shark.frames[1].y], FOE_PICS.shark.at[1]);
});

test('LOOK-6 a sheet that broke off on its way is not used', () => {
  const data = new Uint8Array(SHEET[0] * SHEET[1] * 4).fill(255), sheet = { data, width: SHEET[0] }; assert.ok(whole(cutFoes(sheet)));
  data.fill(0, SHEET[0] * Math.round(SHEET[1] * 0.6) * 4); assert.equal(whole(cutFoes(sheet)), false);
});

test('LOOK-6 without the sheet the older drawings show', () => {
  assert.equal(foeSprite('shark'), ENEMIES.shark); assert.equal(foeSprite('krakenHead'), BOSS.krakenHead); assert.ok(sinkSprite('shark').frames.length); assert.equal(sinkSprite('krakenHead'), null); assert.equal(foeSprite(undefined), null);
});

test('LOOK-6 the tint moves a colour the way the palette does (RUN-11), and leaves the sunny one alone', () => {
  const rgb = n => PALETTES[n].colors.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), sunny = rgb('sunny');
  for (const c of sunny) assert.deepEqual(tintOf(sunny, sunny)(...c), c);
  for (const name of ['moonlit', 'dusk']) {
    // a few sunny colours are nearly the same but part ways by moonlight, so it can only be close (10.5 when written)
    const to = rgb(name), t = tintOf(sunny, to), off = sunny.map((c, k) => Math.hypot(...t(...c).map((v, i) => v - to[k][i])));
    assert.ok(off.reduce((a, b) => a + b) / off.length < 12, `${name}: ${off.reduce((a, b) => a + b) / off.length}`);
  }
});
