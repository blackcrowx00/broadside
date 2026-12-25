// The gamepad (GPAD rules): the stick, the buttons and the way from button to button.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { BTN, padSteer, dirOf, createPadState, padFrame, nextBox, nearestBox } from '../../web/js/gamepad.js';
import { BACK } from '../../web/js/gamepad-ui.js';

const C = DATA.gamepad, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const gp = (x = 0, y = 0, on = [], more = {}) => ({ index: 0, mapping: 'standard', connected: true, axes: [x, y, 0, 0], buttons: Array.from({ length: 17 }, (_, b) => ({ pressed: on.includes(b), value: on.includes(b) ? 1 : 0 })), ...more });
const len = v => Math.hypot(v.mx, v.my);

test('GPAD-1 the stick rests in its dead zone, grows to full and never past it; the cross is full, also aslant, and wins', () => {
  assert.deepEqual(padSteer(gp(C.deadZone, 0), C), { mx: 0, my: 0 }); near(padSteer(gp((C.deadZone + C.full) / 2, 0), C).mx, 0.5); near(padSteer(gp(0, -C.full), C).my, -1); near(len(padSteer(gp(1, 1), C)), 1); near(len(padSteer(gp(0.5, 0.5), C)), (Math.hypot(0.5, 0.5) - C.deadZone) / (C.full - C.deadZone));
  assert.deepEqual(padSteer(gp(-1, 0, [BTN.right]), C), { mx: 1, my: 0 }); near(len(padSteer(gp(0, 0, [BTN.up, BTN.left]), C)), 1); assert.deepEqual(padSteer(gp(0, 0, [BTN.up, BTN.down]), C), { mx: 0, my: 0 });
  for (const odd of [NaN, undefined, Infinity, 'x']) assert.ok(Number.isFinite(len(padSteer(gp(odd, 0), C)))); assert.deepEqual(padSteer({ axes: [], buttons: [] }, C), { mx: 0, my: 0 });
});

test('GPAD-3 a push names one direction, only once it is far enough', () => {
  assert.equal(dirOf({ mx: 0.4, my: 0 }, C), ''); assert.deepEqual([[1, 0.2], [-1, 0], [0.1, 0.9], [0, -0.6]].map(([mx, my]) => dirOf({ mx, my }, C)), ['right', 'left', 'down', 'up']);
});

test('GPAD-5 the first press only wakes it; then a press counts once; with none there is nothing', () => {
  const st = createPadState(), f = (...p) => padFrame(st, p, 'title', 1 / 60, C); assert.equal(f(), null); assert.equal(f(null, null), null); assert.equal(f(gp()), null, 'lying still it is not in use');
  assert.equal(f(gp(0, 0, [0])).pressed.size, 0); f(gp()); assert.ok(f(gp(0, 0, [0])).pressed.has(0)); const held = f(gp(0, 0, [0])); assert.ok(!held.pressed.has(0) && held.held.has(0));
  f(gp()); const other = f(gp(), gp(0, 0, [1], { index: 1 })); assert.equal(other.pressed.size, 0, 'another gamepad wakes the same way'); assert.equal(st.index, 1); assert.equal(f(gp(), gp(0, 0, [], { index: 1 })).used, false); assert.equal(f(gp(0, 0, [], { index: 1, connected: false })), null);
});

test('GPAD-1 a device without the standard layout never steers, and never hides a real gamepad', () => {
  const odd = gp(-1, 0, [0], { mapping: '' }); assert.equal(padFrame(createPadState(), [odd], 'play', 0.01, C), null); assert.equal(padFrame(createPadState(), [odd, gp(1, 0, [], { index: 1 })], 'play', 0.01, C).vec.mx, 1);
});

test('GPAD-3 held, the stick moves once, waits, then goes on; a new screen waits until it is let go', () => {
  const st = createPadState(), dt = 1 / 100, f = (x, mode = 'shop') => padFrame(st, [gp(x, 0)], mode, dt, C).dir; f(1); assert.equal(f(0), ''); let n = 0, first = 0;
  for (let k = 1; k <= 100; k++) if (f(1)) { n++; if (n === 2) first = k * dt; } assert.ok(Math.abs(first - C.repeatFirstSec) < 0.03, String(first)); assert.equal(n, 2 + Math.floor((1 - C.repeatFirstSec) / C.repeatSec));
  for (let k = 0; k < 200; k++) assert.equal(f(1, 'levelUp'), '', 'steering when the level-up opened'); f(0, 'levelUp'); assert.equal(f(1, 'levelUp'), 'right'); assert.equal(f(-1, 'levelUp'), 'left', 'the other way at once');
});

test('GPAD-3 the next button is the nearest that way, straight ahead first; left and right stay in the row', () => {
  const b = (x, y, w = 80, h = 40) => ({ left: x, top: y, right: x + w, bottom: y + h }), row = [b(0, 0), b(100, 0), b(200, 0), b(0, 60, 280), b(20, 120), b(190, 120)];
  assert.equal(nextBox(row[0], row, 'right'), 1); assert.equal(nextBox(row[2], row, 'left'), 1); assert.equal(nextBox(row[2], row, 'right'), -1); assert.equal(nextBox(row[1], row, 'down'), 3); assert.equal(nextBox(row[3], row, 'up'), 1); assert.equal(nextBox(row[5], row, 'up'), 3); assert.equal(nextBox(row[4], row, 'right'), 5); assert.equal(nextBox(row[3], row, 'right'), -1); assert.equal(nextBox(row[0], row, 'up'), -1);
  assert.equal(nearestBox(b(110, 5), row), 1); assert.equal(nearestBox(b(0, 0), []), -1);
});

test('GPAD-4 every way back is a button that is really there, and a screen where a choice must be made has none', () => {
  const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8'); for (const [mode, all] of Object.entries(BACK)) for (const q of all.split(', ')) assert.ok(q.startsWith('#') ? html.includes(`id="${q.slice(1)}"`) : html.includes(q.slice(1, -1)), `${mode} ${q}`);
  for (const mode of ['levelUp', 'treasure', 'port', 'over', 'caveOver', 'title', 'play', 'cave', 'wheelPick']) assert.ok(!(mode in BACK), mode);
});
