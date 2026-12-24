// The movement that is only drawn (ANIM rules, web/js/motion.js). The drawing itself is checked in tools/motion-checks.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MOTION as M, wantsCalm, createWake, kick, flinch, wreck, endMoment, tumble } from '../../web/js/motion.js';

const dabs = (w, now) => { const out = []; w.each(now, (x, y, u) => out.push([x, y, u])); return out; };

test('ANIM-1 the wake: two lines that spread behind a moving ship, none at rest, and gone after wakeSec', () => {
  const w = createWake();
  for (let k = 0; k < 60; k++) w.sail(0, 0, k / 60);
  assert.equal(dabs(w, 1).length, 0, 'at rest');
  for (let k = 1; k <= 60; k++) w.sail(k, 0, 1 + k / 60);
  const now = dabs(w, 2); assert.ok(now.length > 10);
  assert.equal(now.filter(d => d[1] > 0).length, now.length / 2, 'one line on each side');
  const [old, young] = [now[0], now.at(-1)]; assert.ok(Math.abs(old[1]) > Math.abs(young[1]) && old[0] < young[0], 'wider the further back');
  assert.equal(dabs(w, 2 + M.wakeSec).length, 0, 'it fades away');
});

test('ANIM-1 a jump to another place draws nothing in between, and a long sail stays within wakeMost marks', () => {
  const w = createWake(); for (let k = 0; k <= 40; k++) w.sail(k, 0, k / 60);
  w.sail(900, 500, 0.7); assert.equal(dabs(w, 0.7).length, 0);
  for (let k = 0; k < 400; k++) w.sail(900 + k * 6, 500, 0.7 + k / 1000);
  assert.ok(dabs(w, 1.1).length <= 2 * M.wakeMost);
  w.clear(); assert.equal(dabs(w, 1.1).length, 0);
});

test('ANIM-2 a shot pushes the ship the other way, for a moment only', () => {
  assert.deepEqual(kick(0, 0), [-M.kickPx, 0]); assert.deepEqual(kick(0, Math.PI / 2), [0, -M.kickPx]);
  assert.deepEqual(kick(M.kickSec, 0), [0, 0]); assert.deepEqual(kick(-1, 0), [0, 0]);
  assert.ok(M.kickGapSec > 2 * M.kickSec, 'still most of the time, however fast the guns are');
});

test('ANIM-3 a foe flinches away from the ship', () => {
  assert.deepEqual(flinch(30, 0), [M.flinchPx, 0]); assert.deepEqual(flinch(0, -5), [0, -M.flinchPx]); assert.deepEqual(flinch(0, 0), [0, 0]);
});

test('ANIM-5 a wreck goes down to nothing, with one blast after another', () => {
  assert.equal(wreck(0).down, 0); assert.equal(wreck(M.wreckSec).down, 1); assert.equal(wreck(99).down, 1);
  let last = 0; for (let t = 0; t <= M.wreckSec; t += 0.05) { const d = wreck(t).down; assert.ok(d >= last); last = d; }
  assert.equal(wreck(0).blasts.length, 1); assert.equal(wreck(M.wreckSec).blasts.length, M.wreckBlasts);
});

test('ANIM-6 ANIM-8 the moment before the results: for a sunk ship or a win, not for a quit, and not with Reduce Motion on', () => {
  assert.deepEqual(['sunk', 'victory', 'quit'].map(e => endMoment(e, false)), [M.endSec, M.endSec, 0]);
  assert.deepEqual(['sunk', 'victory', 'quit'].map(e => endMoment(e, true)), [0, 0, 0]);
  assert.ok(M.downSec < M.endSec && M.wreckSec < M.endSec && M.endSec <= 2, 'all of it is seen, and it is short');
  assert.equal(wantsCalm({ matchMedia: q => ({ matches: /reduce/.test(q) }) }), true);
  assert.equal(wantsCalm({ matchMedia: () => ({ matches: false }) }), false); assert.equal(wantsCalm({}), false, 'a browser that can\'t say');
});

test('ANIM-7 a beaten cave foe flies up and away, and lands', () => {
  assert.deepEqual(tumble(0, 5, 0), [0, 0, 0]);
  const mid = tumble(M.tumbleSec / 2, 5, 0); assert.ok(mid[0] > 0 && mid[1] === 0 && mid[2] > 5);
  assert.deepEqual(tumble(M.tumbleSec, 0, -3).map(Math.round).map(v => v || 0), [0, -M.tumblePx, 0]);
  assert.ok(tumble(0.1, 0, 0).every(Number.isFinite));
});

test('ANIM-9 it is only drawn: nothing in the engine knows of it, and it reads no clock or dice of its own', () => {
  for (const f of fs.readdirSync(new URL('../../web/engine/', import.meta.url))) assert.ok(!/motion\.js/.test(fs.readFileSync(new URL(`../../web/engine/${f}`, import.meta.url), 'utf8')), f);
  assert.ok(!/Math\.random|Date\b|performance\./.test(fs.readFileSync(new URL('../../web/js/motion.js', import.meta.url), 'utf8')));
});
