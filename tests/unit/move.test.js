// MOVE rules: the thumb pad, keys, pausing and how the ship sails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, command, fingerprint } from '../../web/engine/sim.js';
import { createPad, padDown, padMove, padUp, padVector, padOutput } from '../../web/js/pad.js';
import { keyVector, isPauseKey } from '../../web/js/keys.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { createClock, advance } from '../../web/js/loop.js';
import { run, ticks, near } from './helpers.js';

const PAD = DATA.pad;

test('MOVE-4 pad strength is 0 inside the dead zone, 1 at the full distance, linear between, never above 1', () => {
  assert.deepEqual(padOutput(0, 0, PAD), { mx: 0, my: 0 });
  assert.deepEqual(padOutput(PAD.deadZonePx, 0, PAD), { mx: 0, my: 0 });
  const mid = (PAD.deadZonePx + PAD.fullPx) / 2;
  assert.ok(near(padOutput(0, mid, PAD).my, 0.5));
  assert.ok(near(padOutput(-PAD.fullPx, 0, PAD).mx, -1));
  const far = padOutput(300, 400, PAD);
  assert.ok(near(Math.hypot(far.mx, far.my), 1));
  assert.ok(near(far.mx, 0.6) && near(far.my, 0.8), 'direction is the drag direction');
  for (let d = 0; d < 200; d += 0.7) {
    const o = padOutput(d * 0.6, -d * 0.8, PAD);
    assert.ok(Math.hypot(o.mx, o.my) <= 1 + 1e-12);
  }
  assert.deepEqual(padOutput(NaN, 3, PAD), { mx: 0, my: 0 });
});

test('MOVE-3 a touch anywhere (not on pause) puts the pad centre at that point', () => {
  const pad = createPad(PAD);
  assert.equal(padDown(pad, 1, 600, 40, false), true); // up in the HUD corner still starts a pad
  assert.equal(pad.active, true);
  assert.equal(pad.cx, 600); assert.equal(pad.cy, 40);
  padMove(pad, 1, 600 + PAD.fullPx, 40);
  assert.ok(near(padVector(pad).mx, 1));
});

test('MOVE-3 past its rim the pad follows the thumb, so turning back steers the other way at once', () => {
  const pad = createPad(PAD);
  padDown(pad, 1, 100, 100, false);
  padMove(pad, 1, 100 - 3 * PAD.fullPx, 100);
  assert.deepEqual([pad.cx, pad.cy], [100 - 2 * PAD.fullPx, 100]);
  assert.ok(near(padVector(pad).mx, -1));
  padMove(pad, 1, 100 - 3 * PAD.fullPx + PAD.fullPx + PAD.deadZonePx + 1, 100);
  assert.ok(padVector(pad).mx > 0, 'one rim and the dead zone back, and it steers right');
});

test('MOVE-12 the game claims the touches that steer, never those on a button or slider', async () => {
  const on = {}, was = globalThis.addEventListener;
  globalThis.addEventListener = (t, f, o) => { on[t] = [f, o]; };
  try {
    const { createInput } = await import('../../web/js/input.js');
    let play = true;
    createInput(PAD, { canStartPad: () => play, onPauseButton() {}, onPauseKey() {} });
    const touch = hit => { let n = 0; on.touchstart[0]({ cancelable: true, target: { closest: () => hit }, preventDefault: () => n++ }); return n; };
    assert.equal(on.touchstart[1].passive, false);
    assert.equal(touch(null), 1); assert.equal(touch({}), 0);
    play = false; assert.equal(touch(null), 0, 'menus keep their taps');
  } finally { globalThis.addEventListener = was; }
});

test('MOVE-5 lifting the thumb sets the output to 0 and removes the pad; only the first touch steers', () => {
  const pad = createPad(PAD);
  padDown(pad, 1, 100, 100, false);
  assert.equal(padDown(pad, 2, 300, 300, false), false, 'a second finger does not start a pad');
  padMove(pad, 2, 300, 0);
  assert.deepEqual(padVector(pad), { mx: 0, my: 0 }, 'the second finger does not steer');
  padMove(pad, 1, 100, 200);
  assert.ok(near(padVector(pad).my, 1));
  padUp(pad, 2);
  assert.equal(pad.active, true, 'lifting the other finger changes nothing');
  padUp(pad, 1);
  assert.equal(pad.active, false);
  assert.deepEqual(padVector(pad), { mx: 0, my: 0 });
});

test('MOVE-6 a touch that starts on the pause button pauses and never starts a pad', () => {
  const pad = createPad(PAD);
  assert.equal(padDown(pad, 1, 800, 20, true), false);
  assert.equal(pad.active, false);
  const f = createFlow();
  flowEvent(f, 'start');
  flowEvent(f, 'pauseButton');
  assert.equal(f.mode, 'paused');
  assert.equal(canTick(f), false);
});

test('MOVE-7 arrow keys and WASD steer, diagonals have length 1, P and Esc pause and unpause', () => {
  assert.deepEqual(keyVector(new Set(['ArrowRight'])), { mx: 1, my: 0 });
  assert.deepEqual(keyVector(new Set(['KeyA'])), { mx: -1, my: 0 });
  assert.deepEqual(keyVector(new Set(['KeyW'])), { mx: 0, my: -1 });
  assert.deepEqual(keyVector(new Set(['ArrowDown'])), { mx: 0, my: 1 });
  const diag = keyVector(new Set(['ArrowUp', 'KeyD']));
  assert.ok(near(Math.hypot(diag.mx, diag.my), 1) && diag.mx > 0 && diag.my < 0);
  assert.deepEqual(keyVector(new Set(['ArrowLeft', 'ArrowRight'])), { mx: 0, my: 0 });
  assert.ok(isPauseKey('KeyP') && isPauseKey('Escape') && !isPauseKey('KeyQ'));
  const f = createFlow();
  flowEvent(f, 'start');
  flowEvent(f, 'pauseKey');
  assert.equal(f.mode, 'paused');
  flowEvent(f, 'pauseKey');
  assert.equal(f.mode, 'play');
});

test('MOVE-8 the simulation sees one steering vector (length 0 to 1) per tick plus commands, nothing else', () => {
  const a = run(), b = run(), c = run();
  ticks(a, 30, { mx: 1, my: 0 });
  ticks(b, 30, { mx: 1, my: 0, x: 99, clientX: 5, extra: 'ignored' });
  ticks(c, 30, { mx: 7, my: 0 }); // too long: scaled down to 1
  assert.equal(fingerprint(a), fingerprint(b));
  assert.equal(fingerprint(a), fingerprint(c));
  const q = run();
  assert.deepEqual(command(q, 'nonsense'), { error: 'unknown command' });
  assert.deepEqual(command(q, 'quit'), { ok: true });
});

test('MOVE-9 velocity moves toward steering × ship.speedPxPerSec by at most ship.accelPxPerSec2; heading turns at most ship.turnDegPerSec and stays put when stopped', () => {
  const s = run();
  const dt = 1 / DATA.sim.tickHz, accel = DATA.ship.accelPxPerSec2, top = DATA.ship.speedPxPerSec;
  step(s, { mx: 1, my: 0 });
  assert.ok(near(s.ship.vx, accel * dt));
  ticks(s, 200, { mx: 1, my: 0 });
  assert.ok(near(s.ship.vx, top), 'reaches top speed');
  assert.ok(near(s.ship.heading, 0));
  // Half a stick: half speed.
  ticks(s, 200, { mx: 0.5, my: 0 });
  assert.ok(near(s.ship.vx, top / 2));
  // Steer south: heading turns at most turnDegPerSec.
  const t = run();
  const turn = DATA.ship.turnDegPerSec * Math.PI / 180 * dt;
  let prev = t.ship.heading;
  for (let i = 0; i < 40; i++) {
    step(t, { mx: 0, my: 1 });
    assert.ok(Math.abs(t.ship.heading - prev) <= turn + 1e-9);
    prev = t.ship.heading;
  }
  assert.ok(near(t.ship.heading, Math.PI / 2), 'faces its direction of travel (south, screen y down)');
  // Stop: the ship slows to 0 and the heading stays.
  ticks(t, 120, { mx: 0, my: 0 });
  assert.equal(t.ship.vx, 0); assert.equal(t.ship.vy, 0);
  assert.ok(near(t.ship.heading, Math.PI / 2));
});

test('MOVE-11 no turn stops the ship: from any direction to any other it keeps its speed, left and right alike, and a U-turn takes a third of a second', () => {
  const HZ = DATA.sim.tickHz;
  for (const hull of Object.keys(DATA.hulls)) for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
    const dir = k => ({ mx: Math.cos(k * Math.PI / 4), my: Math.sin(k * Math.PI / 4) }), s = run(null, { hull });
    ticks(s, 60, dir(a));
    const top = s.stats.speedPxPerSec;
    for (let k = 0; k < HZ; k++) { step(s, dir(b)); assert.ok(Math.hypot(s.ship.vx, s.ship.vy) > top - 1e-6, `${hull} ${a} to ${b}, tick ${k}`); if (k === Math.ceil(180 / DATA.ship.steerDegPerSec * HZ)) assert.ok(near(s.ship.vx, dir(b).mx * top, 1e-6) && near(s.ship.vy, dir(b).my * top, 1e-6)); }
  }
});

test('MOVE-1 upright pauses with the turn-your-phone prompt; turning back does not resume until Continue', () => {
  const f = createFlow();
  flowEvent(f, 'start');
  assert.equal(canTick(f), true);
  flowEvent(f, 'portrait');
  assert.equal(f.mode, 'rotate');
  assert.equal(canTick(f), false);
  flowEvent(f, 'landscape');
  assert.equal(f.mode, 'paused', 'shows the pause menu, still paused');
  assert.equal(canTick(f), false);
  flowEvent(f, 'continue');
  assert.equal(f.mode, 'play');
  // Upright from the pause menu or before starting also shows the prompt.
  const g = createFlow();
  flowEvent(g, 'portrait');
  assert.equal(g.mode, 'rotate');
  flowEvent(g, 'landscape');
  assert.equal(g.mode, 'title', 'back where it was before the game started');
});

test('MOVE-2 losing focus (app switch, lock, hidden tab) pauses', () => {
  const f = createFlow();
  flowEvent(f, 'start');
  flowEvent(f, 'hidden');
  assert.equal(f.mode, 'paused');
  flowEvent(f, 'continue');
  flowEvent(f, 'blur');
  assert.equal(f.mode, 'paused');
});

test('MOVE-10 no ticks run while paused; the pause menu offers Continue and Quit run', () => {
  const f = createFlow(), clock = createClock(DATA.sim.tickHz), s = run();
  flowEvent(f, 'start');
  advance(clock, s, f, () => ({ mx: 1, my: 0 }), 0.5);
  const at = s.tick;
  assert.equal(at, 30);
  flowEvent(f, 'pauseButton');
  assert.deepEqual(f.menu, ['continue', 'quit']);
  assert.equal(advance(clock, s, f, () => ({ mx: 1, my: 0 }), 2), 0);
  assert.equal(s.tick, at);
  flowEvent(f, 'quit');
  assert.equal(f.mode, 'quitting');
  assert.equal(f.menu.length, 0);
});
