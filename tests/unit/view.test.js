// Drawing helpers (not rules): whole-number pixel scale and ship headings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pixelScale, dirIndex, screenOf, misfits } from '../../web/js/view.js';
import { DATA } from '../../web/data/index.js';

const { refW, refH } = DATA.view;

test('pixel scale is a whole number of device pixels, at least 1, and shows at least the reference view', () => {
  for (const [w, h, dpr] of [[844, 390, 3], [844, 390, 2], [667, 375, 2], [1280, 720, 1], [300, 140, 1], [932, 430, 3]]) {
    const v = pixelScale(w, h, dpr, refW, refH);
    assert.ok(Number.isInteger(v.scale) && v.scale >= 1);
    assert.ok(v.bufW * v.scale >= Math.floor(w * dpr) && v.bufH * v.scale >= Math.floor(h * dpr), 'covers the screen');
    if (w * dpr >= refW && h * dpr >= refH) assert.ok(v.bufW >= refW && v.bufH >= refH, `${w}x${h}@${dpr} shows the whole view`);
  }
});

// Common iPhones held sideways, all at 3x: [width, height, zoom].
const IPHONES = [[812, 375, 5], [844, 390, 6], [852, 393, 6], [874, 402, 6], [896, 414, 6], [926, 428, 6], [932, 430, 6], [956, 440, 6]];
test('DET-6 the zoom at sea on common iPhones, and foes come up outside what those screens show', () => {
  for (const [w, h, zoom] of IPHONES) {
    const v = pixelScale(w, h, 3, refW, refH), halfW = v.devW / v.scale / 2, halfH = v.devH / v.scale / 2;
    assert.equal(v.scale, zoom, `${w}x${h}`);
    assert.ok(refW / 2 + DATA.spawn.ringMarginPx >= halfW && refH / 2 + DATA.spawn.ringMarginPx >= halfH, `the spawn ring is off a ${w}x${h} screen, which shows ${halfW} x ${halfH} each way`);
  }
});

test('BNTY-2 FOE-24 STORM-4 what comes from out of sight starts farther off than any of those screens shows', () => {
  const widest = Math.max(...IPHONES.map(([w, h]) => { const v = pixelScale(w, h, 3, refW, refH); return v.devW / v.scale / 2; }));
  for (const [what, px] of Object.entries({ 'bounty.distPx': DATA.bounty.distPx, 'foes.crabNest.nearPx': DATA.foes.crabNest.nearPx, 'storm.wallBehindPx': DATA.storm.wallBehindPx }))
    assert.ok(px > widest, `${what} ${px} > ${widest}`);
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
