// The Giant Mermaid, the seventh whirlpool boss (MERM rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, createRun } from '../../web/engine/sim.js';
import { under } from '../../web/engine/attacks.js';
import { arenaWords, whirlNotice } from '../../web/js/hud.js';
import { ticks, near, data, IDLE } from './helpers.js';
import { common, begin, meet, mind, bossOf, until, place, wayOut, rowOut, T, HZ, SLOWEST } from './boss-kit.js';

const ID = 'giantMermaid', K = DATA.whirlBosses[ID], done = s => ['solid', 'daze'].includes(mind(s).phase);
common(ID, { turns: 'MERM-1', hp: 'MERM-1', ring: 'MERM-6' });

test('MERM-1 WHIRL-10 it can be drawn on every leg', () => {
  for (const leg of [1, 2, 3]) { const seen = new Set(); for (let seed = 1; seed <= 80; seed++) seen.add(createRun(data(), { seed, leg }).whirl.boss); assert.ok(seen.has(ID), `leg ${leg}`); }
});

test('MERM-2 between strikes she swims slowly round the middle', () => {
  const s = meet(ID, { god: true, patch: k => { k.introSec = 60; } }), i = bossOf(s); place(s, -118, 0);
  ticks(s, T(12)); assert.ok(near(Math.hypot(s.foes.x[i] - s.arena.x, s.foes.y[i] - s.arena.y), K.cruisePx, 3));
});

test('MERM-3 the song: each note is everywhere but a quiet slice, whose edge is songMovePx from the ship, near or far; then she is out of breath', () => {
  for (const leg of [1, 2, 3]) for (const ship of [[-50, 0], [-110, 20]]) {
    const s = begin(ID, 'song', { leg, ship, god: true }), seen = new Set(), at = [], sides = new Set(), quiet = K.quietDeg * Math.PI / 180;
    for (let n = 0; mind(s).phase === 'song'; n++) {
      for (const w of s.warns) if (!seen.has(w)) {
        seen.add(w); at.push(n); assert.equal(s.warns.length, 1, 'one note at a time');
        assert.deepEqual([w.shape, w.ticks], ['arc', T(K.noteSec)]); assert.ok(near(w.dmg, K.songDamage * K.damageMult[leg - 1])); assert.ok(near(w.spread, 2 * Math.PI - quiet));
        const dx = s.ship.x - w.x, dy = s.ship.y - w.y, d = Math.hypot(dx, dy), to = Math.atan2(Math.sin(w.a + Math.PI - Math.atan2(dy, dx)), Math.cos(w.a + Math.PI - Math.atan2(dy, dx)));
        sides.add(Math.sign(to)); assert.ok(near((Math.abs(to) - quiet / 2) * d, K.songMovePx, 1.5), `${(Math.abs(to) - quiet / 2) * d}`);
        assert.ok(under(w, s.ship.x, s.ship.y, 0)); assert.ok(!under(w, w.x + Math.cos(w.a + Math.PI) * d, w.y + Math.sin(w.a + Math.PI) * d, DATA.hulls.frigate.radiusPx), 'the middle of the slice is quiet');
        for (const [x, y] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const px = s.arena.x + x * s.arena.r, py = s.arena.y + y * s.arena.r, off = Math.abs(Math.atan2(Math.sin(Math.atan2(py - w.y, px - w.x) - w.a - Math.PI), Math.cos(Math.atan2(py - w.y, px - w.x) - w.a - Math.PI))); assert.equal(under(w, px, py, 0), off >= quiet / 2, 'it reaches the ring all round'); }
      }
      step(s, IDLE);
    }
    assert.deepEqual(at, Array.from({ length: K.notes[leg - 1] }, (_, j) => j * T(K.noteSec))); assert.equal(mind(s).phase, 'daze');
  }
});

test('MERM-4 the tail: rows of splashes run out from her one step at a time, the middle row over the ship, all inside the ring', () => {
  for (const leg of [1, 3]) {
    const s = begin(ID, 'tail', { leg, god: true, ship: [-80, 10] }), seen = [], i = bossOf(s), x = s.foes.x[i], y = s.foes.y[i], x0 = s.ship.x, y0 = s.ship.y;
    for (let n = 0; mind(s).phase === 'tail'; n++) { for (const w of s.warns) if (!seen.some(q => q.w === w)) seen.push({ w, n }); step(s, { mx: 0, my: 1 }); }
    assert.ok(seen.some(q => under(q.w, x0, y0, 0)));
    for (const { w, n } of seen) {
      assert.deepEqual([w.shape, w.r, w.ticks], ['circle', K.splashPx, T(K.splashWarnSec)]); assert.ok(near(w.dmg, K.splashDamage * K.damageMult[leg - 1]));
      assert.ok(Math.hypot(w.x - s.arena.x, w.y - s.arena.y) < s.arena.r); assert.ok(near(Math.hypot(w.x - x, w.y - y), K.radiusPx + K.splashStepPx * n / T(K.splashEverySec), 1), `step ${n}`);
    }
    assert.equal(seen.filter(q => q.n === 0).length, K.splashRows[leg - 1]);
  }
});

test('MERM-5 WHIRL-13 the bubbles come up on the far side, drift after the ship, drop nothing and are never more than bubbleMax', () => {
  const s = begin(ID, 'bubbles', { god: true }), P = K.parts.songBubble; assert.equal(s.warns.filter(w => w.shape === 'bubbles').length, K.bubbles[1]);
  until(s, () => s.foes.n > 1); assert.equal(s.foes.n - 1, K.bubbles[1]); assert.ok(near(s.foes.hp[1], s.arena.maxHp * K.bubbleShare, 1e-3)); assert.ok(near(s.foes.dmg[1], P.touchDamage * K.damageMult[1], 1e-5));
  const d = () => Math.hypot(s.foes.x[1] - s.ship.x, s.foes.y[1] - s.ship.y), d0 = d(); ticks(s, HZ); assert.ok(near(d0 - d(), P.pxPerSec, 1.5));
  s.foes.hp[1] = 0; step(s, IDLE); assert.equal(s.gems.n + s.coins.n + s.packs.n, 0); assert.ok(!s.arena.over);
  const q = meet(ID, { leg: 3, god: true, patch: k => { k.parts.songBubble.pxPerSec = 1; } }); let most = 0; // slow ones, so none pops
  while (q.arena && !q.arena.over) { step(q, IDLE); if (q.arena && !q.arena.over) most = Math.max(most, q.foes.n - 1); }
  assert.equal(most, K.bubbleMax);
});

test('MERM-5 a bubble that touches the ship hurts once and pops', () => {
  const s = begin(ID, 'bubbles'); until(s, () => s.foes.n > 1);
  s.foes.x[1] = s.ship.x; s.foes.y[1] = s.ship.y; const h = s.ship.hull, n = s.foes.n; ticks(s, 3);
  assert.ok(near(h - s.ship.hull, K.parts.songBubble.touchDamage * K.damageMult[1], 1e-4)); assert.equal(s.foes.n, n - 1);
});

test('MERM-6 data check: the slowest ship gets out of every strike from where it shows, also beside the ring; one that stays still is hit', () => {
  const starts = [[-80, 0], [0, 118], [118, 0], [-83, 83], [40, -110]], at = [[0, 0], [45, 0], [-30, 30]];
  for (const ship of starts) for (const boss of at) for (const seed of [1, 2, 3]) {
    if (Math.hypot(boss[0] - ship[0], boss[1] - ship[1]) < 45) continue; // closer than she comes between strikes: touching her, not a strike
    wayOut(`note, ship ${ship}, mermaid ${boss}, seed ${seed}`, () => begin(ID, 'song', { ship, boss, seed, leg: 3, hull: SLOWEST, patch: k => { k.notes = [1, 1, 1]; } }), done);
    if (seed === 1) wayOut(`tail, ship ${ship}, mermaid ${boss}`, () => begin(ID, 'tail', { ship, boss, leg: 3, hull: SLOWEST }), done);
  }
});

test('MERM-6 data check: on leg 3 there is a way out of all the notes in a row', () => {
  for (const ship of [[-80, 0], [0, 118], [-83, 83]]) for (const seed of [1, 2]) rowOut(`ship ${ship}, seed ${seed}`, () => begin(ID, 'song', { ship, seed, leg: 3, hull: SLOWEST }), T(K.noteSec), K.notes[2], done);
});

test('MERM-3 to MERM-5 the words on screen follow the fight', () => {
  const s = meet(ID), say = phase => { mind(s).phase = phase; return arenaWords(DATA, s.arena, 60).text; };
  assert.equal(whirlNotice(DATA, s).title, 'The Giant Mermaid!');
  assert.deepEqual(['solid', 'song', 'tail', 'bubbles', 'daze'].map(say), ['Hit the Giant Mermaid! 60s', 'Find the quiet water! 60s', 'Splashes! Sail aside! 60s', 'Pop her bubbles! 60s', 'She is out of breath! Hit her! 60s']);
});
