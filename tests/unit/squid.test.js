// The Giant Squid, the fourth whirlpool boss (SQUID rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, createRun } from '../../web/engine/sim.js';
import { under, inkMult } from '../../web/engine/attacks.js';
import { lockedBosses } from '../../web/engine/captain.js';
import { arenaWords, whirlNotice } from '../../web/js/hud.js';
import { ticks, near, data, IDLE } from './helpers.js';
import { common, begin, meet, mind, bossOf, until, place, wayOut, rowOut, T, HZ, SLOWEST } from './boss-kit.js';

const ID = 'giantSquid', K = DATA.whirlBosses[ID], done = s => mind(s).phase === 'solid' || mind(s).phase === 'daze';
common(ID, { turns: 'SQUID-1', hp: 'SQUID-1', ring: 'SQUID-6' });

test('SQUID-1 WHIRL-10 it can be drawn on any leg, by any captain', () => {
  assert.ok(!lockedBosses(DATA, 0).includes(ID));
  for (const leg of [1, 2, 3]) { const seen = new Set(); for (let seed = 1; seed <= 60; seed++) seen.add(createRun(data(), { seed, leg }).whirl.boss); assert.ok(seen.has(ID), `leg ${leg}`); }
});

test('SQUID-2 between strikes it swims round the arena', () => {
  const s = meet(ID, { god: true, patch: k => { k.introSec = 60; } }), i = bossOf(s); place(s, -110, 0);
  ticks(s, T(10)); assert.ok(near(Math.hypot(s.foes.x[i] - s.arena.x, s.foes.y[i] - s.arena.y), K.cruisePx, 3));
});

test('SQUID-3 the lash: a slice toward the ship, then another where it is by then; more on leg 3', () => {
  for (const leg of [1, 2, 3]) {
    const s = begin(ID, 'lash', { leg, god: true }), i = bossOf(s), seen = new Set(), at = [];
    for (let n = 0; mind(s).phase === 'lash'; n++) {
      for (const w of s.warns) if (!seen.has(w)) { seen.add(w); at.push(n); assert.equal(w.shape, 'arc'); assert.deepEqual([w.x, w.y], [s.foes.x[i], s.foes.y[i]]); assert.ok(near(Math.atan2(s.ship.y - w.y, s.ship.x - w.x), w.a, 1e-6)); assert.equal(w.ticks, T(K.lashWarnSec)); assert.ok(near(w.dmg, K.lashDamage * K.damageMult[leg - 1])); }
      step(s, { mx: 0, my: 1 });
    }
    assert.deepEqual(at, Array.from({ length: K.lashes[leg - 1] }, (_, j) => j * T(K.lashEverySec)));
  }
});

test('SQUID-4 the ink (from leg 2) blots the water round the ship: it slows, and does no harm', () => {
  assert.ok(!K.order[0].includes('ink'));
  const s = begin(ID, 'ink'), h = s.ship.hull;
  assert.equal(s.warns.length, K.inkCount); assert.ok(s.warns.every(w => w.ink && w.dmg === 0));
  ticks(s, T(K.inkWarnSec)); assert.equal(s.inks.length, K.inkCount); assert.equal(s.ship.hull, h);
  place(s, s.inks[0].x - s.arena.x, s.inks[0].y - s.arena.y); assert.equal(inkMult(s), 1 - K.inkSlowPct / 100);
});

test('SQUID-5 the jet: a lane through the ship shows, it rushes down it to the ring, touching once at most, and leaves ink; then it lies winded and harmless', () => {
  for (const ship of [[-80, 0], [60, 60], [0, -115]]) {
    const s = begin(ID, 'jet', { ship, boss: [20, -10], patch: (k, d) => { d.foe.touchCooldownSec = 0; } }), i = bossOf(s), w = s.warns[0], h = s.ship.hull;
    assert.deepEqual([w.shape, w.wide, w.dmg, w.ticks], ['lane', 2 * K.radiusPx, 0, T(K.jetWarnSec)]); assert.ok(under(w, s.ship.x, s.ship.y, 0));
    until(s, () => mind(s).phase === 'ram'); assert.equal(s.ship.hull, h);
    until(s, () => mind(s).phase === 'daze');
    assert.ok(near(h - s.ship.hull, K.touchDamage * K.damageMult[1], 1e-4), `one touch: ${h - s.ship.hull}`);
    assert.ok(near(Math.hypot(s.foes.x[i] - s.arena.x, s.foes.y[i] - s.arena.y), s.arena.r - K.radiusPx, 0.05)); assert.ok(s.inks.length >= 3);
    s.ship.x = s.foes.x[i]; s.ship.y = s.foes.y[i]; const h2 = s.ship.hull; ticks(s, T(K.dazeSec) - 5); assert.equal(s.ship.hull, h2);
  }
});

test('SQUID-6 data check: the slowest ship gets out of every strike from where it shows, also beside the ring and in ink; one that stays still is hit', () => {
  const starts = [[-80, 0], [0, 118], [118, 0], [-83, 83], [40, -110]], at = [[0, 0], [70, 0], [-50, 50]];
  for (const ship of starts) for (const boss of at) {
    const d = Math.hypot(boss[0] - ship[0], boss[1] - ship[1]); if (d < 45) continue; // closer than it comes between strikes: touching it, not a strike
    for (const [name, inked] of [['lash', 0], ['jet', 0], ['jet', 1]]) {
      const make = () => { const s = begin(ID, name, { ship, boss, leg: 2, hull: SLOWEST, patch: k => { k.lashes = [1, 1, 1]; } }); if (inked) s.inks.push({ x: s.ship.x, y: s.ship.y, r: K.inkPx, slowPct: K.inkSlowPct, left: 600 }); if (name === 'jet') s.warns[0].dmg = 1e-9; return s; };
      wayOut(`${name}${inked ? ' in ink' : ''}, ship ${ship}, squid ${boss}`, make, done, { still: name === 'jet' || d < K.lashPx });
    }
  }
});

test('SQUID-6 data check: on leg 3 there is a way out of all the lashes in a row, and of all the ink and the jet after it', () => {
  for (const ship of [[-80, 0], [0, 100], [-50, 0]]) for (const seed of [1, 2]) {
    const opts = { ship, seed, leg: 3, hull: SLOWEST };
    rowOut(`lashes, ship ${ship}, seed ${seed}`, () => begin(ID, 'lash', opts), T(K.lashEverySec), K.lashes[2], done);
    // One course while the ink comes down, one for the jet (it shows restSec after the ink has landed).
    rowOut(`ink then jet, ship ${ship}, seed ${seed}`, () => begin(ID, 'ink', opts), T(K.inkWarnSec + K.restSec), 2, s => ['ram', 'jet'].includes(mind(s).phase) === false);
  }
});

test('SQUID-3 SQUID-5 the words on screen follow the fight', () => {
  const s = meet(ID), say = phase => { mind(s).phase = phase; return arenaWords(DATA, s.arena, 60).text; };
  assert.equal(whirlNotice(DATA, s).title, 'The Giant Squid!');
  assert.deepEqual(['solid', 'lash', 'ink', 'jet', 'ram', 'daze'].map(say), ['Hit the squid! 60s', 'Hit the squid! 60s', 'Ink! It slows you! 60s', 'It takes aim! 60s', 'Out of its way! 60s', 'Hit it now! 60s']);
});
