// The small health bars and the health in numbers (FOE-26, CAVE-43, HP-1), and the card that says the caves are open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, spawnFoe, step } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { createHurt, createBars, foeShare, barWide, hpWords } from '../../web/js/hurt.js';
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

// A screen that remembers what was put on it: each bar by where its red begins, how plain it is, and how long its red.
const B = DATA.hud.foeBars, FR = 1 / 60;
function screen() {
  const bars = createBars(B), b = { all: [], globalAlpha: 1, fillStyle: '', fillRect(x, y, w, h) { if (b.fillStyle === 'ink') b.all.push({ x: x + 1, y: y + 1, w: w - 2, h, plain: b.globalAlpha }); else b.all.at(-1).red = w; } };
  return { bars, pic(list, dt = FR) { b.all = []; for (const [id, x, y, w, left = 0.5] of list) bars.add(id, x, y, w, left); bars.draw(b, dt, 'ink', 'red'); assert.equal(b.globalAlpha, 1); return b.all; } };
}
const plainAt = (all, x, y = 50) => { const o = all.find(o => o.x === x && o.y === y); return o ? o.plain : 0; };
const covers = (a, z) => Math.abs(a.y - z.y) < 3 && a.x < z.x + z.w + 1 && z.x < a.x + a.w + 1;

test('FOE-26 CAVE-43 a bar with room round it is there from the first hit, and its red is the share left', () => {
  const { pic } = screen(), all = pic([[1, 10, 50, 10, 0.5], [2, 40, 50, 10, 0.01], [3, 10, 56, 20, 0.75]]);
  assert.deepEqual(all.map(o => [o.x, o.y, o.w, o.h, o.red, o.plain]).sort((a, z) => a[4] - z[4]), [[40, 50, 10, 4, 1, 1], [10, 50, 10, 4, 5, 1], [10, 56, 20, 4, 15, 1]]);
});

test('FOE-26 CAVE-43 where two bars have no room, the larger foe\'s shows, and of two alike the one\'s that came first, whatever their health', () => {
  for (const [a, z] of [[[9, 10, 50, 20], [1, 16, 51, 10]], [[1, 10, 50, 10], [9, 16, 51, 10]]]) for (const list of [[a, z], [z, a]]) for (const left of [0.1, 0.9]) {
    const s = screen(), all = s.pic(list.map(o => [...o, o === a ? left : 1 - left])); assert.deepEqual(all.map(o => [o.x, o.plain]), [[10, 1]]);
    for (let i = 0; i < 200; i++) assert.equal(s.pic(list.map(o => [...o, i % 2 ? 0.2 : 0.8])).length, 1, 'and it stays that one');
  }
  const near = (x, y) => screen().pic([[1, 10, 50, 10], [2, x, y, 10]]).length; // how close is too close for two new ones
  assert.deepEqual([near(21, 50), near(20, 50), near(10, 53), near(10, 52)], [2, 1, 2, 1]);
});

test('FOE-26 CAVE-43 a bar goes and comes back by a short fade, and comes back only after clear room for a while; a pause holds it', () => {
  const s = screen(), one = [1, 10, 50, 10], at = x => [one, [2, x, 50, 10]], n = Math.round(B.fadeSec / FR);
  assert.equal(plainAt(s.pic(at(40)), 40), 1); let was = 1;
  for (let i = 1; i <= n; i++) { const now = plainAt(s.pic(at(15)), 15); assert.ok(now < was && was - now < 1.01 * FR / B.fadeSec, `${now}`); was = now; if (i === 3) for (let k = 0; k < 50; k++) assert.equal(plainAt(s.pic(at(15), 0), 15), now, 'paused'); }
  assert.ok(was < 1e-9, 'gone'); assert.equal(plainAt(s.pic(at(15)), 10), 1, 'the other never stirred');
  // It slips out for a moment, again and again: nothing blinks.
  for (let i = 0; i < 300; i++) { const x = i % 20 < 19 ? 40 : 15; assert.equal(plainAt(s.pic(at(x)), x), 0, `frame ${i}`); }
  let wait = 0; while (plainAt(s.pic(at(40)), 40) === 0) wait++; assert.ok(Math.abs(wait * FR - B.waitSec) < 3 * FR, `${wait} frames`);
  for (let i = 0; i < n; i++) s.pic(at(40)); assert.equal(plainAt(s.pic(at(40)), 40), 1);
  // Jostling at the edge of each other's room, where a whole pixel more or less would else turn it on and off.
  for (let i = 0; i < 300; i++) { const x = 21 + i % (B.roomX + 1); assert.equal(plainAt(s.pic(at(x)), x), 1, 'shown, it stays as long as it covers nothing'); }
  for (let i = 0; i < n + 1; i++) s.pic(at(20)); for (let i = 0; i < 300; i++) { const x = 20 + i % (B.roomX + 1); assert.equal(plainAt(s.pic(at(x)), x), 0, 'and gone, it stays away'); }
});

test('FOE-26 in a real crowd no bar covers another, and none blinks, while the run stays the same', () => {
  const play = draws => {
    const s = createRun(DATA, { seed: 8919, leg: 3, god: true }), hurt = createHurt(), t = screen(), log = new Map(); let most = 0, pictures = 0, back = 0, close = 0;
    for (let k = 0; k < 60 * 150; k++) {
      step(s, botInput(s)); s.ev.n = 0; if (!draws || s.mode !== 'sea' || s.arena) continue;
      const f = s.foes, list = []; for (let i = 0; i < f.n; i++) { const left = foeShare(s, i, hurt), w = barWide(f.r[i]); if (left < 1) list.push([f.uid[i], Math.round(f.x[i] - w / 2), Math.round(f.y[i] - f.r[i]) - 4, w, left]); }
      const all = t.pic(list), full = all.filter(o => o.plain === 1); pictures++; most = Math.max(most, list.length);
      for (let a = 0; a < full.length; a++) for (let z = 0; z < a; z++) assert.ok(!covers(full[a], full[z]), `tick ${s.tick}`);
      for (let a = 0; a < list.length; a++) for (let z = 0; z < a; z++) if (covers({ x: list[a][1], y: list[a][2], w: list[a][3] }, { x: list[z][1], y: list[z][2], w: list[z][3] })) close++;
      for (const [id, x, y, w] of list) { const was = log.get(id), now = all.filter(o => o.x === x && o.y === y && o.w === w).reduce((m, o) => Math.max(m, o.plain), 0), twins = list.filter(o => o[1] === x && o[2] === y && o[3] === w).length > 1;
        if (was && was.tick === s.tick - 1 && !twins && !was.twins) { assert.ok(Math.abs(now - was.now) < 1.01 * FR / B.fadeSec, `it jumps from ${was.now} to ${now}`); if (now > 0 && was.now === 0) { assert.ok(s.tick - was.gone >= (B.waitSec - B.fadeSec) / FR - 1, `back after ${s.tick - was.gone} ticks`); back++; } }
        log.set(id, { tick: s.tick, now, twins, gone: now > 0 || !was ? s.tick : was.gone }); }
    }
    return { most, pictures, back, close, end: JSON.stringify([s.tick, s.ship.x, s.ship.y, s.ship.gold, s.ship.sunk, s.foes.n, [...s.foes.hp.subarray(0, s.foes.n)], [...s.foes.x.subarray(0, s.foes.n)]]) };
  };
  const seen = play(true); assert.ok(seen.most > 25 && seen.pictures > 3000 && seen.close > 500 && seen.back > 3, JSON.stringify({ ...seen, end: '' })); assert.equal(seen.end, play(false).end);
});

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
