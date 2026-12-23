// The Leviathan, the fifth whirlpool boss (LEV rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, createRun, hitFoe, isDiving } from '../../web/engine/sim.js';
import { under } from '../../web/engine/attacks.js';
import { arenaWords, whirlNotice } from '../../web/js/hud.js';
import { ticks, near, data, IDLE } from './helpers.js';
import { common, begin, meet, mind, bossOf, until, place, wayOut, T, SLOWEST } from './boss-kit.js';

const ID = 'leviathan', K = DATA.whirlBosses[ID], C = K.parts.leviathanCoil, done = s => mind(s).phase === 'solid' || mind(s).phase === 'daze';
const body = s => Array.from({ length: s.foes.n }, (_, i) => i).filter(i => s.defs[s.foes.type[i]].body);
common(ID, { turns: 'LEV-1', hp: 'LEV-1', ring: 'LEV-6' });

test('LEV-1 WHIRL-10 it is drawn from leg 2 on', () => {
  const drawn = leg => { const seen = new Set(); for (let seed = 1; seed <= 80; seed++) seen.add(createRun(data(), { seed, leg }).whirl.boss); return seen.has(ID); };
  assert.deepEqual([1, 2, 3].map(drawn), [false, true, true]);
});

test('LEV-2 its coils follow where its head has been, evenly spaced, all fight long', () => {
  for (const leg of [2, 3]) {
    const s = meet(ID, { leg, god: true }), i = bossOf(s), way = [];
    assert.equal(body(s).length, K.coils);
    for (let n = 0; n < T(30); n++) {
      way.push([s.foes.x[i], s.foes.y[i]]); step(s, IDLE);
      if (n < T(12) || n % 20) continue; // by now the whole body lies where the head has been
      for (const j of body(s)) assert.ok(way.some(([x, y]) => Math.hypot(x - s.foes.x[j], y - s.foes.y[j]) < 4), `coil ${j}, tick ${n}`);
      const list = [i, ...body(s)]; for (let q = 1; q < list.length; q++) assert.ok(Math.hypot(s.foes.x[list[q]] - s.foes.x[list[q - 1]], s.foes.y[list[q]] - s.foes.y[list[q - 1]]) <= K.coilEveryPx + 5);
    }
  }
});

test('LEV-2 GUN-9 what hits a coil hurts the Leviathan, at half; a coil never sinks on its own, and the last hit on one wins', () => {
  const s = meet(ID, { god: true }), i = bossOf(s), j = body(s)[2], full = s.foes.hp[i], coilHp = s.foes.hp[j];
  hitFoe(s, j, 100, 0); assert.ok(near(full - s.foes.hp[i], 100 * C.bodyMult)); assert.equal(s.foes.hp[j], coilHp); assert.ok(near(s.dmgTotal[0], 100 * C.bodyMult));
  hitFoe(s, i, 100, 0); assert.ok(near(full - s.foes.hp[i], 100 * C.bodyMult + 100));
  hitFoe(s, j, 1e6, 0); step(s, IDLE); assert.ok(s.arena.over); assert.equal(s.whirls[0].result, 'win');
});

test('LEV-2 FOE-4 touching it at several coils at once is one touch', () => {
  const s = meet(ID, { patch: k => { k.introSec = 60; k.coilEveryPx = 6; } }), j = body(s)[3];
  place(s, s.foes.x[j] - s.arena.x, s.foes.y[j] - s.arena.y); const h = s.ship.hull; ticks(s, 3);
  assert.ok(near(h - s.ship.hull, C.touchDamage * K.damageMult[1], 1e-4), `${h - s.ship.hull}`);
});

test('LEV-3 the lunge: a lane through the ship shows, it rushes down it, touching once at most, then lies open and harmless, body and all', () => {
  for (const ship of [[-80, 0], [60, 60], [0, -115]]) {
    const s = begin(ID, 'lunge', { ship, boss: [20, -10] }), i = bossOf(s), w = s.warns[0];
    assert.deepEqual([w.shape, w.wide, w.dmg, w.ticks], ['lane', 2 * K.radiusPx, 0, T(K.lungeWarnSec)]); assert.ok(under(w, s.ship.x, s.ship.y, 0));
    until(s, () => mind(s).phase === 'ram'); const h = s.ship.hull;
    until(s, () => mind(s).phase === 'daze');
    assert.ok(near(h - s.ship.hull, K.touchDamage * K.damageMult[1], 1e-4), `one touch: ${h - s.ship.hull}`);
    assert.ok(near(Math.hypot(s.foes.x[i] - s.arena.x, s.foes.y[i] - s.arena.y), s.arena.r - K.radiusPx, 0.05));
    for (const j of [i, body(s)[1]]) { s.ship.x = s.foes.x[j]; s.ship.y = s.foes.y[j]; const h2 = s.ship.hull; ticks(s, 20); assert.equal(s.ship.hull, h2); }
  }
});

test('LEV-4 the thrash: circles show round its head and every other coil; far from its body is safe', () => {
  const s = begin(ID, 'thrash'), w = s.warns;
  assert.equal(w.length, 1 + Math.floor(K.coils / 2)); assert.ok(w.every(q => q.shape === 'circle' && q.r === K.thrashPx && q.ticks === T(K.thrashWarnSec) && near(q.dmg, K.thrashDamage * K.damageMult[1])));
  for (const q of w) assert.ok([bossOf(s), ...body(s)].some(j => Math.hypot(q.x - s.foes.x[j], q.y - s.foes.y[j]) < 3));
});

test('LEV-5 the coil: it dives, harmless and out of reach, and circles; a ship still in the circle when it closes is crushed', () => {
  const s = begin(ID, 'coil', { ship: [-60, 0], boss: [40, 0] }), i = bossOf(s), w = s.warns[0], h = s.ship.hull;
  assert.deepEqual([w.shape, w.r, w.ticks], ['circle', K.coilPx, T(K.coilSec)]); assert.ok(under(w, s.ship.x, s.ship.y, 0));
  step(s, IDLE); assert.ok([i, ...body(s)].every(j => isDiving(s, j)));
  let turned = 0, last = null;
  while (mind(s).phase === 'coil') { const a = Math.atan2(s.foes.y[i] - w.y, s.foes.x[i] - w.x); if (last != null) turned += Math.atan2(Math.sin(a - last), Math.cos(a - last)); last = a; step(s, IDLE); if (s.warns.length) assert.equal(s.ship.hull, h); }
  assert.ok(Math.abs(turned) > 1.5 * Math.PI, `${turned}`); assert.ok(near(h - s.ship.hull, K.coilDamage * K.damageMult[1], 1e-4)); step(s, IDLE); assert.ok(!isDiving(s, i));
});

test('LEV-6 data check: the slowest ship gets out of every strike from where it shows, also beside the ring; one that stays still is hit', () => {
  const starts = [[-80, 0], [0, 118], [118, 0], [-83, 83], [40, -110]], at = [[0, 0], [70, 0], [-50, 50]];
  for (const ship of starts) for (const boss of at) {
    if (Math.hypot(boss[0] - ship[0], boss[1] - ship[1]) < 45) continue; // closer than it comes between strikes: touching it, not a strike
    for (const name of ['lunge', 'thrash', 'coil']) {
      const make = () => { const s = begin(ID, name, { ship, boss, hull: SLOWEST }); if (name === 'lunge') s.warns[0].dmg = 1e-9; return s; };
      wayOut(`${name}, ship ${ship}, Leviathan ${boss}`, make, done, { still: name !== 'thrash' });
    }
  }
});

test('LEV-3 LEV-4 LEV-5 the words on screen follow the fight', () => {
  const s = meet(ID), say = phase => { mind(s).phase = phase; return arenaWords(DATA, s.arena, 60).text; };
  assert.equal(whirlNotice(DATA, s).title, 'The Leviathan!');
  assert.deepEqual(['solid', 'lunge', 'ram', 'thrash', 'coil', 'daze'].map(say), ['Hit it anywhere! 60s', 'It takes aim! 60s', 'Out of its way! 60s', 'Keep off its body! 60s', 'It circles you! Get out! 60s', 'Hit it now! 60s']);
});
