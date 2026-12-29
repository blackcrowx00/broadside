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

// The largest picture any screen draws at sea: it stays inside the ring where foes come up (DET-6).
const largest = ref => Math.floor(2 * (ref / 2 + DATA.spawn.ringMarginPx - 0.5)), VIEW = [largest(DATA.view.refW), largest(DATA.view.refH)];
// What a frame lays on the water: every pixel of the view covered by each colour, and how often.
const COL = { B: '#000001', b: '#000002', a: '#000003', A: '#000004', L: '#000005' };
const canvas = () => ({ getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }), putImageData() {} }) });
const ready = (() => { const w = createWater(canvas, () => 0); for (const n in STYLES) w.prepare(n, 1); return w; })(), tiles = {};
function frame(style, cx, cy, t, calm) {
  const [w, h] = VIEW, dark = new Uint8Array(w * h), all = [], g = { globalAlpha: 1, drawImage() {}, fillRect(x, y, a, b) {
    all.push([g.fillStyle, +g.globalAlpha.toFixed(6), x, y, a, b].join()); if (g.fillStyle !== COL.b) return;
    for (let j = Math.max(0, y); j < Math.min(h, y + b); j++) for (let i = Math.max(0, x); i < Math.min(w, x + a); i++) dark[j * w + i]++;
  } };
  const sec = ready.draw(g, cx, cy, w, h, t, style, COL, tiles, calm); return { dark, all, sec };
}

// 95 s of sailing (past three of the old jumps), 20 frames each, with only one kind of life in the sea.
function sail(only, each) {
  const was = STYLES.alive; STYLES.alive = { tile: 'swell', caps: 0, glints: 0, [only]: true };
  try {
    for (const [vx, vy] of [[0, 0], [80, 0], [-80, 0], [0, 80], [0, -80]]) {
      let before = null, x0 = 0, y0 = 0;
      for (let k = 0; k < 95 * 20; k++) {
        const t = k / 20, x = Math.round(vx * t), y = Math.round(vy * t), f = frame('alive', x, y, t);
        if (before) each(f, before, x - x0, y - y0, `${only} at ${t.toFixed(2)} s, sailing ${vx}, ${vy}`);
        before = f; x0 = x; y0 = y;
      }
    }
  } finally { STYLES.alive = was; }
}
const [VW, VH] = VIEW;

test('SEA-3 clouds never jump, come or go inside the view, and a cloud is one even shade', () => {
  let seen = 0;
  sail('clouds', ({ dark: d }, { dark: was }, dx, dy, at) => {
    let changed = 0;
    for (let y = 6; y < VH - 6; y += 2) for (let x = 6; x < VW - 6; x += 2) {
      const p = d[y * VW + x], q = was[(y + dy) * VW + x + dx]; if (p) seen++;
      if (p > 1) assert.fail(`${at}: laid ${p} times`); if (!p !== !q) changed++;
    }
    assert.ok(changed * 4 < 900, `${at}: ${changed * 4} px changed`);
  });
  assert.ok(seen > 0);
});

test('SEA-3 a fish swims in from the edge or fades in, and never pops up or vanishes in the view', () => {
  const fishIn = f => f.all.map(r => r.split(',')).filter(r => r[4] === '5').map(r => [Number(r[1]), Number(r[2]), Number(r[3])]);
  let seen = 0;
  const gone = (from, to, dx, dy) => from.filter(([alpha, x, y]) => alpha > 0.1 && x > 12 && y > 12 && x < VW - 17 && y < VH - 14 && !to.some(([, a, b]) => Math.abs(a - x - dx) <= 3 && Math.abs(b - y - dy) <= 3));
  sail('fish', (f, was, dx, dy, at) => {
    const now = fishIn(f), then = fishIn(was); seen += now.length;
    assert.deepEqual([gone(now, then, dx, dy), gone(then, now, -dx, -dy)], [[], []], at);
  });
  assert.ok(seen > 0);
});

test('SEA-3 with Reduce Motion every sea moves at a quarter of the speed', () => {
  for (const style of DATA.look.waters) { const a = frame(style, 50, 60, 40, true), b = frame(style, 50, 60, 10); assert.equal(a.sec, 10, style); assert.deepEqual(a.all, b.all, style); }
});
