// Drawing helpers (not rules): whole-number pixel scale and ship headings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pixelScale, coverScale, seaScale, dirIndex, screenOf, misfits, startOf, startIn } from '../../web/js/view.js';
import { DATA } from '../../web/data/index.js';

const { refW, refH } = DATA.view;

test('pixel scale is a whole number of device pixels, at least 1, and shows at least the view asked for (the caves and the island)', () => {
  for (const [w, h, dpr] of [[844, 390, 3], [844, 390, 2], [667, 375, 2], [1280, 720, 1], [300, 140, 1], [932, 430, 3]]) {
    const v = pixelScale(w, h, dpr, refW, refH);
    assert.ok(Number.isInteger(v.scale) && v.scale >= 1);
    assert.ok(v.bufW * v.scale >= Math.floor(w * dpr) && v.bufH * v.scale >= Math.floor(h * dpr), 'covers the screen');
    if (w * dpr >= refW && h * dpr >= refH) assert.ok(v.bufW >= refW && v.bufH >= refH, `${w}x${h}@${dpr} shows the whole view`);
  }
});

// Screens held sideways: [width, height, device pixels per CSS px, zoom at sea]. Every iPhone, also with Display Zoom
// (693 x 320) and as low as Safari's bars make it, then a tablet and two computers.
const SCREENS = [[568, 320, 2, 3], [667, 375, 2, 3], [693, 320, 3, 5], [693, 270, 3, 5], [812, 375, 3, 5], [812, 325, 3, 5], [844, 390, 3, 6], [844, 390, 2, 4],
  [852, 393, 3, 6], [852, 343, 3, 6], [852, 290, 3, 6], [874, 402, 3, 6], [874, 330, 3, 6], [896, 414, 3, 6], [896, 414, 2, 4], [926, 428, 3, 6], [932, 430, 3, 6], [932, 380, 3, 6], [956, 440, 3, 6],
  [1024, 768, 2, 6], [1280, 720, 1, 3], [1920, 1080, 1, 5]];
const ringW = refW / 2 + DATA.spawn.ringMarginPx, ringH = refH / 2 + DATA.spawn.ringMarginPx;
const atSea = (w, h, dpr) => seaScale(w, h, dpr, DATA.view, DATA.spawn.ringMarginPx);
test('DET-6 WAVE-1 the zoom at sea: a whole number that covers the screen, and no screen shows the ring where foes come up', () => {
  for (const [w, h, dpr, zoom] of SCREENS) {
    const v = atSea(w, h, dpr), at = `${w}x${h}@${dpr}`;
    assert.equal(v.scale, zoom, at);
    assert.ok(v.bufW * v.scale >= v.devW && v.bufH * v.scale >= v.devH, `${at}: covered`);
    // To within half a game pixel: the camera is on whole ones, so the picture can reach half of one further to one side.
    assert.ok(v.bufW / 2 <= ringW && v.bufH / 2 <= ringH, `${at} draws ${v.bufW} x ${v.bufH}, inside ${2 * ringW} x ${2 * ringH}`);
  }
  for (let w = 480; w <= 1400; w += 7) for (let h = 220; h <= w; h += 11) for (const dpr of [1, 2, 2.625, 3]) {
    const v = atSea(w, h, dpr); assert.ok(v.bufW / 2 <= ringW && v.bufH / 2 <= ringH, `${w}x${h}@${dpr}`);
  }
});

test('DET-6 the zoom at sea stays near the reference view: it is all there, or a step less zoom would show the ring', () => {
  for (const [w, h, dpr] of SCREENS) {
    const v = atSea(w, h, dpr), less = v.scale - 1, at = `${w}x${h}@${dpr} draws ${v.bufW} x ${v.bufH}`;
    assert.ok((v.bufW >= refW && v.bufH >= refH) || Math.ceil(v.devW / less) / 2 > ringW || Math.ceil(v.devH / less) / 2 > ringH, at);
    // Full screen, at least nine tenths of it each way; with Safari's bars the height goes down to three quarters.
    if (dpr === 3) assert.ok(v.bufW >= 0.9 * refW && v.bufH >= (h / w > 0.45 ? 0.9 : 0.74) * refH, at);
  }
});

test('BNTY-2 FOE-24 STORM-4 what comes from out of sight starts farther off than any screen shows', () => {
  const widest = Math.max(...SCREENS.map(([w, h, dpr]) => atSea(w, h, dpr).bufW / 2));
  for (const [what, px] of Object.entries({ 'bounty.distPx': DATA.bounty.distPx, 'foes.crabNest.nearPx': DATA.foes.crabNest.nearPx, 'storm.wallBehindPx': DATA.storm.wallBehindPx }))
    assert.ok(px > widest && px > ringW, `${what} ${px} > ${widest}`);
});

test('headings map to the nearest of 16 (or 8) sprite directions, clockwise from east in screen terms', () => {
  assert.equal(dirIndex(0, 16), 0);
  assert.equal(dirIndex(Math.PI / 2, 16), 4);       // south (screen y down)
  assert.equal(dirIndex(Math.PI, 16), 8);
  assert.equal(dirIndex(-Math.PI / 2, 16), 12);     // north
  assert.equal(dirIndex(-0.1, 16), 0);
  assert.equal(dirIndex(Math.PI / 8 + 0.01, 16), 1);
  assert.equal(dirIndex(Math.PI / 4, 8), 1);
  assert.equal(dirIndex(-Math.PI / 4, 8), 7);
});

test('FULL-5 a view is sized again when the screen is another, or when another view has sized their canvas', () => {
  const w = { innerWidth: 932, innerHeight: 430, devicePixelRatio: 3 }, canvas = { clientWidth: 932, clientHeight: 873, width: 2796, height: 2619 };
  const was = { ...screenOf(canvas, w), devW: 2796, devH: 2619 };
  assert.equal(misfits(canvas, was, screenOf(canvas, w)), false, 'nothing changed');
  canvas.clientHeight = 430; assert.equal(misfits(canvas, was, screenOf(canvas, w)), true, 'the right height at last');
  canvas.clientHeight = 873; canvas.height = 1290; assert.equal(misfits(canvas, was, screenOf(canvas, w)), true, 'the island sized the canvas');
  canvas.height = 2619; assert.equal(misfits(canvas, was, screenOf(canvas, { ...w, devicePixelRatio: 2 })), true);
  assert.deepEqual(screenOf({ clientWidth: 0, clientHeight: 0 }, w), { w: 932, h: 430, dpr: 3 }, 'not laid out yet');
});

test('ISLE-11 whoever walks stays on one dot of the screen while the land goes by, on every size of screen', () => {
  const step = DATA.foot.speedPxPerSec / DATA.sim.tickHz, screens = [[568, 320, 2], [667, 375, 2], [844, 390, 3], [852, 393, 3], [932, 430, 3], [1180, 820, 2], [1024, 768, 2], [1366, 1024, 2]];
  for (const [w, h, dpr] of screens) for (const v of [pixelScale(w, h, dpr, DATA.foot.viewWPx, DATA.foot.viewHPx), coverScale(w, h, dpr, 448, 272)]) for (const size of [v.bufW, v.bufH]) for (const k of [1, 0.6, 0.35]) {
    const land = 2000, free = new Set(), inside = new Set(); let last = null;
    for (let n = 0; n < 300; n++) {
      const x = 1000 + n * step * k, a = startOf(x, size), c = startIn(x, size, land); free.add(Math.round(x - a)); inside.add(Math.round(x - c));
      assert.ok(Number.isInteger(a) && (last === null || (a - last >= 0 && a - last <= 2)), 'whole dots, never back'); last = a;
    }
    assert.deepEqual([[...free].length, [...inside].length], [1, 1], `${w} x ${h}, ${size} dots: at ${[...free]}`);
    assert.ok(Math.abs([...free][0] - size / 2) <= 0.5, 'in the middle');
  }
});
test('ISLE-11 the view stops at the edge of the land, and a land smaller than the view lies in its middle', () => {
  for (const size of [146, 147]) { assert.equal(startIn(10, size, 272), 0); assert.equal(startIn(270, size, 272), 272 - size); assert.equal(startIn(50, size, 100), Math.round((100 - size) / 2)); }
});
