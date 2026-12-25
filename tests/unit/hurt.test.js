// The small health bars and the health in numbers (FOE-26, CAVE-43, HP-1), and the card that says the caves are open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHurt, barWide, hpWords } from '../../web/js/hurt.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';

test('FOE-26 CAVE-43 no bar while a foe is whole; hurt, the share left; gone or a new foe under its id, it starts again', () => {
  const h = createHurt(), pic = all => { const r = all.map(([id, hp]) => h.share(id, hp)); h.done(); return r; };
  assert.deepEqual(pic([[1, 20], [2, 50]]), [1, 1]); assert.deepEqual(pic([[1, 15], [2, 50]]), [0.75, 1]); assert.deepEqual(pic([[1, 5], [2, 60]]), [0.25, 1], 'health raised after it came counts as its most');
  assert.deepEqual(pic([[2, 30]]), [0.5]); assert.deepEqual(pic([[1, 8]]), [1], 'forgotten once it was gone'); assert.deepEqual(pic([[1, 0]]), [1], 'none on a beaten foe'); h.clear(); assert.deepEqual(pic([[1, 4]]), [1]);
});

test('FOE-26 the bar is small, and grows a little with the foe', () => { assert.deepEqual([3, 8, 12, 40].map(barWide), [8, 13, 19, 22]); });

test('HP-1 health in numbers: rounded up, never below 0, with the most', () => {
  assert.deepEqual([[180, 200], [179.2, 200], [0.3, 70], [-4, 70]].map(([a, b]) => hpWords(a, b)), ['180/200 HP', '180/200 HP', '1/70 HP', '0/70 HP']);
});

test('CAVE-20 the card comes only over a run\'s results, and leads to the island or back to them', () => {
  const f = createFlow(); assert.equal(flowEvent(f, 'news'), 'title'); flowEvent(f, 'start'); assert.equal(flowEvent(f, 'news'), 'play'); flowEvent(f, 'runOver'); assert.equal(flowEvent(f, 'news'), 'news');
  assert.equal(flowEvent(f, 'newsBack'), 'over'); flowEvent(f, 'news'); assert.equal(flowEvent(f, 'newsGo'), 'island'); assert.equal(flowEvent(f, 'newsBack'), 'island');
});
