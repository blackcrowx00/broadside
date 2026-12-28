// LOOK-9: the people, the cat and the caves' creatures in the new look, and the small things in the new light.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { DATA } from '../../web/data/index.js';
import * as GRIDS from '../../web/art/sprites/foot.js';
import * as ICONS from '../../web/art/sprites/icons.js';
import * as EFFECTS from '../../web/art/sprites/effects.js';
import { gemSmall } from '../../web/art/sprites/pickups.js';
import { BIT_PICS } from '../../web/art/bits.js';
import { PEOPLE_PICS, PEOPLE_SHEET } from '../../web/art/people.js';
import { warnHigh } from '../../web/js/cave-render.js';
import { LEGEND, PALETTES } from '../../web/art/palettes.js';
import { cutFoes, whole } from '../../web/js/foe-pics.js';
import { FOOT, usePeople, pirateLook, lyingFlat, faceOf } from '../../web/js/foot-art.js';
import { isRelit, relight, RELIT } from '../../web/js/relight.js';

const SUNNY = PALETTES.sunny.colors.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const cut = () => cutFoes({ data: new Uint8Array(PEOPLE_SHEET[0] * PEOPLE_SHEET[1] * 4).fill(255), width: PEOPLE_SHEET[0] }, PEOPLE_PICS);

test('LOOK-9 LOOK-13 the pirate, the trader, the gunner, the cat and every creature in the caves has its new picture, frame for frame', () => {
  const names = ['pirateSouth', 'pirateEast', 'pirateNorth', 'pirateFlat', 'trader', 'oldGunner', 'catSit', 'catEast', 'catSouth', 'catNorth', ...Object.keys(DATA.cave.foes)];
  assert.ok(names.length > 20);
  const pics = { ...PEOPLE_PICS, mimic: BIT_PICS.mimic }; // the chest that bites lies with the real chest (CAVE-33)
  for (const n of names) { assert.ok(pics[n], n); assert.equal(pics[n].at.length, GRIDS[n].frames.length, n); assert.equal(pics[n].fps, GRIDS[n].fps, n); assert.deepEqual(Object.keys(pics[n].wear || {}).sort(), Object.keys(GRIDS[n].wear || {}).sort(), n); }
});

test('LOOK-14 every boss of the caves has its six poses, larger than the creatures, with arms or claws up to warn', () => {
  for (const id of Object.values(DATA.cave.bosses)) { const p = PEOPLE_PICS[id]; assert.equal(p.at.length, 6, id); assert.equal(new Set(p.at.map(String)).size, 6, id); assert.ok(p.w * p.h > PEOPLE_PICS.golem.w * PEOPLE_PICS.golem.h, id); assert.ok(p.w <= 80 && p.h <= 80, `${id} ${p.w} x ${p.h}`); }
  const png = readFileSync(new URL('../../web/art/people.png', import.meta.url)), at = png.indexOf('IDAT'), raw = inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4))), [w, h] = PEOPLE_SHEET, row = w * 4 + 1, px = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let i = 0; i < w * 4; i++) { const a = i > 3 ? px[y * w * 4 + i - 4] : 0, b = y ? px[(y - 1) * w * 4 + i] : 0, c = i > 3 && y ? px[(y - 1) * w * 4 + i - 4] : 0, p = a + b - c, [pa, pb, pc] = [a, b, c].map(v => Math.abs(p - v)); px[y * w * 4 + i] = raw[y * row + 1 + i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][raw[y * row]]; }
  const high = (p, f) => { let n = 0; for (let y = 0; y < p.h / 3; y++) for (let x = 0; x < p.w; x++) if (px[((p.at[f][1] + y) * w + p.at[f][0] + x) * 4 + 3] === 255) n++; return n; }; // what is solid in the upper third
  for (const id of Object.values(DATA.cave.bosses)) { const p = PEOPLE_PICS[id]; assert.ok(high(p, 2) > high(p, 0) * 1.1, `${id} rises to warn: ${high(p, 2)} and ${high(p, 0)}`); assert.ok(high(p, 5) < high(p, 0), `${id} sinks down asleep`); }
});

test('LOOK-14 the red mark over a creature about to strike stands clear of its picture, in the new look and the older one', () => {
  for (const [id, f] of Object.entries(DATA.cave.foes)) { const up = warnHigh(DATA, id); assert.ok(up - 8 >= FOOT[id].anchor[1] + 1, `${id}: ${up} over ${FOOT[id].anchor[1]}`); assert.ok(up >= (f.boss ? 48 : 28), id); if (PEOPLE_PICS[id]) assert.ok(Math.max(f.boss ? 48 : 28, PEOPLE_PICS[id].anchor[1] + 10) < 76, `${id}: still on the screen`); }
});

test('LOOK-9 every frame lies inside the sheet, with its feet inside the frame', () => {
  const png = readFileSync(new URL('../../web/art/people.png', import.meta.url)); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], PEOPLE_SHEET); assert.ok(png.length < 80 * 1024);
  for (const [n, p] of Object.entries(PEOPLE_PICS)) { for (const [x, y] of p.at) assert.ok(x >= 0 && y >= 0 && x + p.w <= PEOPLE_SHEET[0] && y + p.h <= PEOPLE_SHEET[1], n); if (!n.startsWith('face')) assert.ok(p.anchor[0] > 0 && p.anchor[0] < p.w && p.anchor[1] > 0 && p.anchor[1] <= p.h + 9, n); }
});

test('LOOK-9 without the sheet the older drawings show; with it the chosen captain walks, and Pip is the pirate', () => {
  assert.equal(usePeople(null), false); assert.equal(pirateLook(Math.PI / 2, 'nell')[0], GRIDS.pirateSouth); assert.equal(lyingFlat('nell'), GRIDS.pirateFlat); assert.equal(faceOf('nell'), null);
  const pics = cut(); assert.ok(whole(pics)); assert.equal(usePeople(pics), true);
  for (const id of Object.keys(DATA.captains.list)) {
    const as = id === 'pip' ? 'pirate' : id;
    assert.deepEqual([[0, false], [Math.PI, true], [Math.PI / 2, false], [-Math.PI / 2, false]].map(([a, f]) => pirateLook(a, id)[1] === f && pirateLook(a, id)[0]), ['East', 'East', 'South', 'North'].map(d => pics[as + d]), id);
    assert.equal(lyingFlat(id), pics[`${as}Flat`]); assert.equal(faceOf(id), pics[`face${as[0].toUpperCase()}${as.slice(1)}`]); assert.deepEqual([faceOf(id).w, faceOf(id).h], [16, 16]);
  }
  assert.equal(pirateLook(0)[0], pics.pirateEast); assert.equal(pirateLook(0, 'nobody')[0], pics.pirateEast); assert.equal(faceOf('goldPouch'), null); assert.equal(FOOT.caveChest, GRIDS.caveChest, 'the rest stays');
});

test('LOOK-9 a small thing in the new light keeps its shape, is lighter at the upper left than at the lower right, and always comes out the same', () => {
  assert.ok(RELIT.every(s => s && s.frames), 'every name is a drawing'); assert.ok(!isRelit(EFFECTS.smoke.frames[0])); assert.ok(isRelit(gemSmall.frames[0]) && Object.values(ICONS).every(s => isRelit(s.frames[0])));
  const lit = rows => { const out = {}; relight(rows, SUNNY, (x, y, ...c) => { assert.ok(c.every(v => Number.isInteger(v) && v >= 0 && v <= 255)); out[`${x},${y}`] = c; }); return out; };
  for (const s of [ICONS.goldPouch, ICONS.ironbeard, gemSmall, GRIDS.sandFloor, GRIDS.cryptFace]) { const g = s.frames[0], n = g.reduce((a, r) => a + [...r].filter(c => c !== '.' && LEGEND[c] !== undefined).length, 0), a = lit(g); assert.equal(Object.keys(a).length, n); assert.deepEqual(lit(g), a); }
  const ball = ['.........', '..OOOOO..', '.ORRRRRO.', '.ORRRRRO.', '.ORRRRRO.', '.ORRRRRO.', '.ORRRRRO.', '..OOOOO..', '.........'], sum = c => c[0] + c[1] + c[2], b = lit(ball);
  assert.ok(sum(b['2,2']) > sum(b['4,4']) && sum(b['4,4']) > sum(b['6,6']));
});

test('LOOK-9 the caves\' floors and walls get grain without a seam: a tile\'s rim is as light as the next one\'s', () => {
  const plain = Array(16).fill('S'.repeat(16)); assert.ok(!isRelit(plain));
  for (const look of [...DATA.cave.bands.map(b => b.look), 'hull']) for (const part of ['Floor', 'Face', 'Top']) assert.ok(GRIDS[look + part].frames.every(isRelit), look + part);
  const light = g => { const m = []; relight(g, SUNNY.map(() => [128, 128, 128]), (x, y, r) => { (m[y] ||= [])[x] = r; }); return m; }, floors = GRIDS.sandFloor.frames.map(light), avg = a => a.reduce((x, y) => x + y) / a.length;
  for (const a of floors) for (const b of floors) assert.ok(Math.abs(avg(a.map(r => r[15])) - avg(b.map(r => r[0]))) < 9, 'side by side');
});
