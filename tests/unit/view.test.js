// Drawing helpers (not rules): whole-number pixel scale and ship headings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pixelScale, dirIndex } from '../../web/js/view.js';

test('pixel scale is a whole number of device pixels, at least 1, and shows at least the reference view', () => {
  for (const [w, h, dpr] of [[844, 390, 3], [844, 390, 2], [667, 375, 2], [1280, 720, 1], [300, 140, 1], [932, 430, 3]]) {
    const v = pixelScale(w, h, dpr, 360, 165);
    assert.ok(Number.isInteger(v.scale) && v.scale >= 1);
    assert.ok(v.bufW * v.scale >= Math.floor(w * dpr) && v.bufH * v.scale >= Math.floor(h * dpr), 'covers the screen');
    if (w * dpr >= 360 && h * dpr >= 165) assert.ok(v.bufW >= 360 && v.bufH >= 165, `${w}x${h}@${dpr} shows the whole view`);
  }
  assert.equal(pixelScale(844, 390, 3, 360, 165).scale, 7);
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
