// LOOK-12: the menus' pictures and the mast flags in the new look, from web/art/menu.png.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as ICONS from '../../web/art/sprites/icons.js';
import * as FLAGS from '../../web/art/sprites/flags.js';
import { caveMouth } from '../../web/art/sprites/foot.js';
import { FLAG_PICS, ICON_PICS, MENU_SHEET, RELIC_PICS } from '../../web/art/menu.js';
import { cutFoes, whole } from '../../web/js/foe-pics.js';
import { FINE, FLAG_ART, MENU_TABLE, RELIC_ART, useMenu } from '../../web/js/menu-art.js';
import { iconFor } from '../../web/js/icons.js';
import { SLICE_LOOK } from '../../web/js/wheel.js';
import { DATA } from '../../web/data/index.js';

const png = readFileSync(new URL('../../web/art/menu.png', import.meta.url));

test('LOOK-12 every icon has a picture twice as fine, every relic a small one too, and every flag its own, with the older one\'s frames, size and speed', () => {
  assert.deepEqual(Object.keys(ICON_PICS).filter(k => k !== 'caveMouth').sort(), Object.keys(ICONS).sort());
  for (const [k, p] of Object.entries(ICON_PICS)) { const o = ICONS[k] || caveMouth; assert.deepEqual([p.w, p.h, p.at.length], [2 * o.w, 2 * o.h, 1], k); }
  assert.deepEqual(Object.keys(RELIC_PICS).sort(), Object.keys(DATA.cave.relics).sort()); for (const [k, p] of Object.entries(RELIC_PICS)) assert.deepEqual([p.w, p.h], [ICONS[k].w, ICONS[k].h], k);
  assert.deepEqual(Object.keys(FLAG_PICS).sort(), Object.keys(FLAGS).sort()); for (const [k, p] of Object.entries(FLAG_PICS)) assert.deepEqual([p.w, p.h, p.anchor, p.fps, p.at.length], [FLAGS[k].w, FLAGS[k].h, FLAGS[k].anchor, FLAGS[k].fps, FLAGS[k].frames.length], k);
  for (const id of [DATA.weapons, DATA.crew].flatMap(t => Object.keys(t).filter(k => t[k].name))) assert.ok(ICON_PICS[iconFor({ id })], id); for (const s of Object.values(SLICE_LOOK)) assert.ok(ICON_PICS[s.icon], s.icon);
});

test('LOOK-12 every picture lies inside the sheet, is drawn, and no two are alike', () => {
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], MENU_SHEET); assert.ok(png.length < 80 * 1024);
  const at = png.indexOf('IDAT'), raw = inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4))), [w, h] = MENU_SHEET, row = w * 4 + 1, seen = new Map(); assert.equal(raw.length, row * h);
  const px = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) { const how = raw[y * row]; for (let i = 0; i < w * 4; i++) { const a = i > 3 ? px[y * w * 4 + i - 4] : 0, b = y ? px[(y - 1) * w * 4 + i] : 0, c = i > 3 && y ? px[(y - 1) * w * 4 + i - 4] : 0, p = a + b - c, [pa, pb, pc] = [a, b, c].map(v => Math.abs(p - v)); px[y * w * 4 + i] = raw[y * row + 1 + i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][how]; } }
  for (const [k, p] of Object.entries(MENU_TABLE)) for (const [f, [x, y]] of p.at.entries()) {
    assert.ok(x >= 0 && y >= 0 && x + p.w <= w && y + p.h <= h, k); const cut = Buffer.concat(Array.from({ length: p.h }, (_, j) => px.subarray(((y + j) * w + x) * 4, ((y + j) * w + x + p.w) * 4))); let n = 0; for (let i = 3; i < cut.length; i += 4) if (cut[i]) n++;
    assert.ok(n > p.w * p.h * 0.18, `${k} is drawn: ${n}`); const id = cut.toString('latin1'); assert.ok(!seen.has(id), `${k} ${f} and ${seen.get(id)}`); seen.set(id, `${k} ${f}`);
  }
});

test('LOOK-12 without the sheet the older drawings stay; with it the new ones show', () => {
  assert.equal(useMenu(null), false); assert.deepEqual(Object.keys(FINE), []); assert.ok(FLAG_ART.skull === FLAGS.skull && RELIC_ART.relicEgg === ICONS.relicEgg);
  const pics = cutFoes({ data: new Uint8Array(MENU_SHEET[0] * MENU_SHEET[1] * 4).fill(255), width: MENU_SHEET[0] }, MENU_TABLE); assert.ok(whole(pics)); assert.equal(useMenu(pics), true);
  assert.ok(FINE.mortar === pics['icon:mortar'] && FLAG_ART.skull === pics['flag:skull'] && RELIC_ART.relicEgg === pics['small:relicEgg']); assert.equal(FLAG_ART.skull.frames.length, FLAGS.skull.frames.length);
});
