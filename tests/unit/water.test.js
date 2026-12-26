// SEA rules: the four seas, which run gets which, and that working them out never holds up a frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { command } from '../../web/engine/sim.js';
import { SIZE, FRAMES, STYLES, levels, waterOf, createWater } from '../../web/js/water.js';
import { emptySave, loadSave } from '../../web/js/save.js';
import { finishRun } from '../../web/js/results.js';
import { run } from './helpers.js';

const store = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, x) => m.set(k, String(x)), removeItem: k => m.delete(k) }; };

test('SEA-1 every banked run moves on to the next of the four seas, then round again; a test run does not', () => {
  assert.deepEqual([...DATA.look.waters].sort(), Object.keys(STYLES).sort(), 'every sea is drawn, and every one has its turn');
  const st = store(), seen = [], play = o => { const s = run(null, {}); command(s, 'quit'); finishRun(s, st, DATA, o); };
  for (let k = 0; k < 5; k++) { seen.push(waterOf(DATA, loadSave(st, DATA))); play({ id: `r${k}` }); }
  assert.deepEqual(seen, [...DATA.look.waters, DATA.look.waters[0]]);
  const at = waterOf(DATA, loadSave(st, DATA)); play({ bank: false }); assert.equal(waterOf(DATA, loadSave(st, DATA)), at, 'a test run');
  play({ id: 'r4' }); assert.equal(waterOf(DATA, loadSave(st, DATA)), at, 'nor a run already paid');
  for (const bad of [undefined, null, 'x', -1, NaN, 1.5, {}]) assert.equal(waterOf(DATA, { ...emptySave(DATA), voyages: bad }), DATA.look.waters[0]);
});

test('SEA-2 the waves are worked out within their time a frame, and are ready in the end', () => {
  let t = 0; const w = createWater(null, () => t++), style = 'chop';
  assert.equal(w.ready(style), false);
  let calls = 0; while (!w.prepare(style, 4)) { calls++; assert.ok(calls < 5000); assert.equal(w.ready(style), false); }
  assert.ok(calls >= SIZE * FRAMES / 6, 'a few rows a call'); assert.equal(w.ready(style), true);
  t = 0; assert.equal(w.prepare(style, 4), true); assert.equal(w.ready('clear'), false, 'each its own');
});

test('SEA-3 the waves have no seams: a tile meets itself on every side, and the last frame leads to the first', () => {
  for (const [name, at] of Object.entries(levels)) {
    const kinds = new Set();
    for (let k = 0; k < 400; k++) {
      const x = (k * 37) % SIZE, y = (k * 101) % SIZE, f = 2 * Math.PI * (k % FRAMES) / FRAMES, v = at(x, y, f); kinds.add(v);
      assert.ok(v >= -2 && v <= 2 && Number.isInteger(v), name);
      const off = [[SIZE, 0, 0], [0, SIZE, 0], [0, 0, 2 * Math.PI]].filter(([a, b, c]) => at(x + a, y + b, f + c) !== v); assert.deepEqual(off, [], `${name} at ${x}, ${y}`);
    }
    assert.ok(kinds.size > 1, `${name} is not flat`);
  }
});
