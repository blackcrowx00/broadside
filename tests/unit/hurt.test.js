// The small health bars and the health in numbers (FOE-26, CAVE-43, HP-1), and the card that says the caves are open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, spawnFoe } from '../../web/engine/sim.js';
import { createHurt, foeShare, barWide, hpWords } from '../../web/js/hurt.js';
import { cavesCard } from '../../web/js/save.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';

test('FOE-26 CAVE-43 no bar while a foe is whole; hurt, the share left; gone or a new foe under its id, it starts again', () => {
  const h = createHurt(), pic = all => { const r = all.map(([id, hp]) => h.share(id, hp)); h.done(); return r; };
  assert.deepEqual(pic([[1, 20], [2, 50]]), [1, 1]); assert.deepEqual(pic([[1, 15], [2, 50]]), [0.75, 1]); assert.deepEqual(pic([[1, 5], [2, 60]]), [0.25, 1], 'health raised after it came counts as its most');
  assert.deepEqual(pic([[2, 30]]), [0.5]); assert.deepEqual(pic([[1, 8]]), [1], 'forgotten once it was gone'); assert.deepEqual(pic([[1, 0]]), [1], 'none on a beaten foe'); h.clear(); assert.deepEqual(pic([[1, 4]]), [1]);
});

test('FOE-26 at sea the share is of the foe\'s full health on this leg, whatever the picture has seen before', () => {
  for (const leg of [1, 3]) {
    const s = createRun(DATA, { seed: 5, leg }), kinds = Object.keys(DATA.foes).filter(k => s.typeIndex[k] !== undefined && DATA.foes[k].hp > 0);
    assert.ok(kinds.length > 15);
    s.foes.n = 0; for (const k of kinds) spawnFoe(s, k, s.ship.x + 200, s.ship.y);
    const all = () => Array.from({ length: s.foes.n }, (_, i) => foeShare(s, i, createHurt())); // a new memory each time: a whirlpool or a kept run between
    assert.ok(all().every(v => v === 1), 'whole'); for (let i = 0; i < s.foes.n; i++) s.foes.hp[i] *= 0.4; assert.ok(all().every(v => Math.abs(v - 0.4) < 1e-3), String(all()));
  }
});

test('FOE-26 the bar is small, and grows a little with the foe', () => { assert.deepEqual([3, 8, 12, 40].map(barWide), [8, 13, 19, 22]); });

test('HP-1 health in numbers: rounded up, never below 0, with the most', () => {
  assert.deepEqual([[180, 200], [179.2, 200], [0.3, 70], [-4, 70]].map(([a, b]) => hpWords(a, b)), ['180/200 HP', '180/200 HP', '1/70 HP', '0/70 HP']);
});

test('CAVE-20 the card comes over a run\'s results or the title, never a run, and leads to the island or back', () => {
  const f = createFlow(); assert.equal(flowEvent(f, 'news'), 'news'); assert.equal(flowEvent(f, 'newsBack'), 'title', 'for who got the caves with the update'); flowEvent(f, 'start'); assert.equal(flowEvent(f, 'news'), 'play'); flowEvent(f, 'runOver'); assert.equal(flowEvent(f, 'news'), 'news');
  assert.equal(flowEvent(f, 'newsBack'), 'over'); flowEvent(f, 'news'); assert.equal(flowEvent(f, 'newsGo'), 'island'); assert.equal(flowEvent(f, 'newsBack'), 'island');
});

test('CAVE-20 a phone shows the card once; one that can\'t remember never shows it on the title', () => {
  const m = new Map(), st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; assert.deepEqual([cavesCard(st), cavesCard(st, true), cavesCard(st)], [false, true, true]);
  const off = () => { throw new Error('off'); };
  assert.equal(cavesCard({ getItem: off, setItem: off }), true, 'never due');
  const full = { getItem: () => null, setItem: off }; assert.deepEqual([cavesCard(full), cavesCard(full, true)], [false, false], 'due, but not kept, so main.js leaves it');
});
