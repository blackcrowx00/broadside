// RUN-11: each leg in its own palette, painted ahead in port and changed at Cast Off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { PALETTES, LEGEND } from '../../web/art/palettes.js';
import { command } from '../../web/engine/sim.js';
import { paletteOf, legToPrepare, createSeas } from '../../web/js/seas.js';
import { createSpriteBank } from '../../web/js/sprites.js';
import { run, sailToPort } from './helpers.js';

test('RUN-11 each leg has its own palette, and it changes at Cast Off, not on arrival in port', () => {
  assert.deepEqual([1, 2, 3].map(l => paletteOf(DATA, l)), ['sunny', 'moonlit', 'dusk']);
  assert.deepEqual([NaN, 0, 9].map(l => paletteOf(DATA, l)), ['sunny', 'sunny', 'dusk'], 'an odd ?leg= is held to a real leg, as createRun does');
  const s = run(null, { god: true });
  for (const [here, next] of [['sunny', 'moonlit'], ['moonlit', 'dusk']]) {
    assert.equal(paletteOf(DATA, s.leg), here, 'at sea');
    sailToPort(s);
    assert.equal(s.mode, 'port');
    assert.equal(paletteOf(DATA, s.leg), here, 'in port, still the leg just sailed');
    assert.equal(paletteOf(DATA, legToPrepare('port', s.leg, 1)), next, 'the next leg\'s is being painted');
    command(s, 'castOff');
    assert.equal(paletteOf(DATA, s.leg), next, 'from Cast Off');
  }
});

test('RUN-11 which leg is painted ahead: the next one anywhere in port, the first one between runs, the one being sailed at sea', () => {
  for (const m of ['port', 'shop', 'tavern', 'tide', 'wheel', 'wheelPick']) assert.equal(legToPrepare(m, 1, 1), 2, m);
  for (const m of ['title', 'over', 'shipyard', 'ships']) assert.equal(legToPrepare(m, 3, 1), 1, m);
  for (const m of ['play', 'paused', 'levelUp', 'chest', 'rotate']) assert.equal(legToPrepare(m, 2, 1), 2, m);
});

// Seas with banks that only count, and a clock that moves 1 ms a painted sprite.
function counted(nJobs) {
  let t = 0;
  const log = { painted: {}, freed: [] };
  const make = name => ({ name, bank: { get: () => { t++; log.painted[name] = (log.painted[name] || 0) + 1; }, free: n => { assert.ok(n > 0 && n < 50, 'a little a frame'); log.freed.push(name); return log.freed.length % 3 === 0; } } });
  return { log, seas: createSeas(make, Array.from({ length: nJobs }, (_, i) => [i]), () => t) };
}

test('RUN-11 painting ahead takes a few sprites a frame, never more than its time, and paints each once', () => {
  const { seas, log } = counted(20);
  seas.use('sunny');
  let frames = 0;
  while (!seas.prepare('moonlit', 4)) { frames++; assert.ok(log.painted.moonlit <= 4 * frames, 'at most the budget a frame'); }
  assert.equal(frames, 4);
  assert.equal(log.painted.moonlit, 20);
  assert.equal(seas.prepare('moonlit', 4), true);
  assert.equal(log.painted.moonlit, 20, 'nothing twice');
  assert.equal(seas.ready('moonlit'), true);
});

test('RUN-11 at most two palettes are held, and the old one is freed at the change', () => {
  const { seas, log } = counted(5);
  seas.use('sunny'); seas.prepare('sunny', 99);
  seas.prepare('moonlit', 99);
  assert.deepEqual(seas.names, ['sunny', 'moonlit']);
  assert.equal(seas.use('moonlit').name, 'moonlit');
  assert.deepEqual([seas.names, log.freed], [['moonlit'], []], 'let go, but no work in the frame of the change');
  for (let k = 0; k < 5; k++) seas.prepare('moonlit', 1);
  assert.deepEqual(log.freed, ['sunny', 'sunny', 'sunny'], 'freed over the next frames, until it is done');
  seas.prepare('dusk', 99); seas.use('dusk');
  seas.prepare('sunny', 1);
  assert.equal(seas.names.length, 2);
  seas.use('sunny');
  assert.deepEqual(seas.names, ['sunny']);
});

test('RUN-11 a steady grid (the ship and the gems) is painted in the sunny colours in every leg\'s palette', () => {
  globalThis.document = { createElement: () => { const c = { getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: img => { c.px = img.data; } }) }; return c; } };
  try {
    const grid = ['BO'], other = ['BO'], steady = new WeakSet([grid]);
    const [sunny, ...rest] = DATA.leg.palette.map(p => createSpriteBank(p, steady));
    for (const bank of rest) {
      assert.deepEqual([...bank.get(grid).px], [...sunny.get(grid).px]);
      assert.deepEqual([...bank.get(grid, true).px], [...sunny.get(grid, true).px]);
      assert.notDeepEqual([...bank.get(other).px], [...sunny.get(other).px], 'everything else changes with the leg');
    }
  } finally { delete globalThis.document; }
});

test('RUN-11 a sprite bank paints a grid in its own palette\'s colours; the white hit flash is shared', () => {
  const made = [];
  globalThis.document = { createElement: () => { const c = { getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: img => { c.px = img.data; } }) }; made.push(c); return c; } };
  try {
    const grid = ['BO', '.B'], hex = (p, code) => { const n = parseInt(PALETTES[p].colors[LEGEND[code]].slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255, 255]; };
    const banks = DATA.leg.palette.map(p => createSpriteBank(p));
    DATA.leg.palette.forEach((p, i) => assert.deepEqual([...banks[i].get(grid).px], [...hex(p, 'B'), ...hex(p, 'O'), 0, 0, 0, 0, ...hex(p, 'B')], p));
    assert.equal(banks[0].get(grid), banks[0].get(grid), 'painted once');
    assert.equal(banks[0].get(grid, false, true), banks[2].get(grid, false, true));
    assert.equal(made.length, 4);
    banks[0].get(grid, true); banks[0].get(['B']);
    assert.equal(banks[0].free(1), false);
    assert.deepEqual([made[0].width, made[4].width, made[5].width], [0, 0, 1], 'one grid freed, both ways round');
    assert.equal(banks[0].free(1), true);
    assert.equal(made[3].width, 2, 'the shared white one stays');
  } finally { delete globalThis.document; }
});
