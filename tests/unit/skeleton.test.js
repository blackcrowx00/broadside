// The Skeleton Ship, the sixth whirlpool boss (BONE rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, createRun } from '../../web/engine/sim.js';
import { under } from '../../web/engine/attacks.js';
import { crewAfloat } from '../../web/engine/skeleton.js';
import { arenaWords, whirlNotice } from '../../web/js/hud.js';
import { ticks, near, data, IDLE } from './helpers.js';
import { common, begin, meet, mind, bossOf, until, place, wayOut, rowOut, T, HZ, SLOWEST } from './boss-kit.js';

const ID = 'skeletonShip', K = DATA.whirlBosses[ID], done = s => mind(s).phase === 'solid';
common(ID, { turns: 'BONE-1', hp: 'BONE-1', ring: 'BONE-7' });

test('BONE-1 WHIRL-10 it is drawn from leg 2 on', () => {
  const drawn = leg => { const seen = new Set(); for (let seed = 1; seed <= 80; seed++) seen.add(createRun(data(), { seed, leg }).whirl.boss); return seen.has(ID); };
  assert.deepEqual([1, 2, 3].map(drawn), [false, true, true]);
});

test('BONE-2 between strikes it sails round the arena', () => {
  const s = meet(ID, { god: true, patch: k => { k.introSec = 60; } }), i = bossOf(s); place(s, -110, 0);
  ticks(s, T(12)); assert.ok(near(Math.hypot(s.foes.x[i] - s.arena.x, s.foes.y[i] - s.arena.y), K.cruisePx, 3));
});

test('BONE-3 WHIRL-13 its crew come up in bone boats on the far side, shown by bubbles; they row at the ship, drop nothing and are never more than crewMax', () => {
  for (const leg of [2, 3]) {
    const s = begin(ID, 'crew', { leg, god: true }), spots = s.warns.filter(w => w.shape === 'bubbles'), P = K.parts.boneBoat;
    assert.equal(spots.length, K.crew[leg - 1]); for (const w of spots) assert.ok(Math.hypot(w.x - s.ship.x, w.y - s.ship.y) > s.arena.r * 0.8);
    until(s, () => s.foes.n > 1); assert.equal(crewAfloat(s), K.crew[leg - 1]);
    const d = () => Math.hypot(s.foes.x[1] - s.ship.x, s.foes.y[1] - s.ship.y), d0 = d();
    assert.ok(near(s.foes.hp[1], s.arena.maxHp * K.crewShare, 1e-3)); assert.ok(near(s.foes.dmg[1], P.touchDamage * K.damageMult[leg - 1], 1e-5));
    ticks(s, HZ); assert.ok(near(d0 - d(), P.pxPerSec, 1.5));
    s.foes.hp[1] = 0; step(s, IDLE); assert.equal(s.gems.n + s.coins.n + s.packs.n, 0); assert.ok(!s.arena.over);
  }
  const s = meet(ID, { leg: 3, god: true }); let most = 0;
  while (s.arena && !s.arena.over) { step(s, IDLE); if (s.arena && !s.arena.over) most = Math.max(most, crewAfloat(s)); }
  assert.equal(most, K.crewMax);
});

test('BONE-4 the crew afloat mend it, each mendShare of its hit points over mendSec, never past full; with none afloat it gets nothing, and goes straight on', () => {
  for (const [afloat, start] of [[3, 0.5], [0, 0.5], [1, 0.5], [3, 0.99]]) {
    const s = begin(ID, 'crew', { god: true }); until(s, () => crewAfloat(s) === K.crew[1]);
    for (let j = 1; j <= K.crew[1] - afloat; j++) s.foes.hp[j] = 0;
    step(s, IDLE); assert.equal(crewAfloat(s), afloat);
    s.foes.hp[bossOf(s)] = start * s.arena.maxHp;
    Object.assign(mind(s), { phase: 'solid', ticks: 0, next: 1, strikes: K.order[1].indexOf('mend') });
    step(s, IDLE); assert.equal(mind(s).phase, afloat ? 'mend' : 'solid'); const n = until(s, () => mind(s).phase === 'solid');
    if (afloat) assert.ok(Math.abs(n - T(K.mendSec)) <= 2);
    assert.ok(near(s.foes.hp[bossOf(s)] / s.arena.maxHp, Math.min(1, start + afloat * K.mendShare), 1e-4));
  }
});

test('BONE-5 the bones: lanes fanned out from it, the middle one through the ship, with water between them; one hit', () => {
  for (const leg of [2, 3]) {
    const s = begin(ID, 'bones', { leg }), w = s.warns, h = s.ship.hull, n = K.boneLanes[leg - 1], R = DATA.hulls[s.hull].radiusPx;
    assert.equal(w.length, n); assert.ok(w.every(q => q.shape === 'lane' && q.ticks === T(K.boneWarnSec) && near(q.dmg, K.boneDamage * K.damageMult[leg - 1])));
    assert.deepEqual(w.filter(q => under(q, s.ship.x, s.ship.y, R)), [w[(n - 1) / 2]]);
    const a = w[(n - 1) / 2].a + K.boneFanDeg * Math.PI / 360; assert.ok(!w.some(q => under(q, w[0].x + Math.cos(a) * 80, w[0].y + Math.sin(a) * 80, R)), 'room between two');
    until(s, () => !s.warns.length); assert.ok(near(h - s.ship.hull, w[0].dmg, 1e-4));
  }
});

test('BONE-6 the skulls: skullSalvos salvos, the first skull of each where the ship is, the others inside the ring', () => {
  const s = begin(ID, 'skulls', { god: true }), seen = new Set(), at = [];
  for (let n = 0; mind(s).phase === 'skulls'; n++) {
    const fresh = s.warns.filter(w => !seen.has(w)); fresh.forEach(w => seen.add(w));
    if (fresh.length) {
      at.push(n); assert.equal(fresh.length, K.skulls[1]); assert.ok(Math.hypot(fresh[0].x - s.ship.x, fresh[0].y - s.ship.y) < 2);
      for (const w of fresh) { assert.deepEqual([w.shape, w.r, w.ticks], ['circle', K.skullPx, T(K.skullWarnSec)]); assert.ok(Math.hypot(w.x - s.arena.x, w.y - s.arena.y) <= s.arena.r); assert.ok(near(w.dmg, K.skullDamage * K.damageMult[1])); }
    }
    step(s, { mx: 0, my: 1 });
  }
  assert.deepEqual(at, Array.from({ length: K.skullSalvos }, (_, j) => j * T(K.skullEverySec)));
});

test('BONE-7 data check: the slowest ship gets out of every strike from where it shows, also beside the ring; one that stays still is hit', () => {
  const starts = [[-80, 0], [0, 118], [118, 0], [-83, 83], [40, -110]], at = [[0, 0], [70, 0], [-50, 50]];
  for (const ship of starts) for (const boss of at) {
    if (Math.hypot(boss[0] - ship[0], boss[1] - ship[1]) < 45) continue; // closer than it comes between strikes: touching it, not a strike
    wayOut(`bones, ship ${ship}, boss ${boss}`, () => begin(ID, 'bones', { ship, boss, leg: 3, hull: SLOWEST }), done);
    for (const seed of [1, 2, 3]) wayOut(`skulls, ship ${ship}, boss ${boss}, seed ${seed}`, () => begin(ID, 'skulls', { ship, boss, seed, leg: 3, hull: SLOWEST, patch: k => { k.skullSalvos = 1; } }), done);
  }
});

test('BONE-7 data check: on leg 3 there is a way out of all the salvos of skulls in a row', () => {
  for (const ship of [[-80, 0], [0, 118], [-83, 83]]) for (const seed of [1, 2]) rowOut(`ship ${ship}, seed ${seed}`, () => begin(ID, 'skulls', { ship, seed, leg: 3, hull: SLOWEST }), T(K.skullEverySec), K.skullSalvos, done);
});

test('BONE-3 to BONE-6 the words on screen follow the fight', () => {
  const s = meet(ID), say = phase => { mind(s).phase = phase; return arenaWords(DATA, s.arena, 60).text; };
  assert.equal(whirlNotice(DATA, s).title, 'The Skeleton Ship!');
  assert.deepEqual(['solid', 'crew', 'mend', 'bones', 'skulls'].map(say), ['Hit the Skeleton Ship! 60s', 'Its crew is coming! 60s', 'Its crew mends it! Sink them! 60s', 'Slip between the bones! 60s', 'Skulls! Keep moving! 60s']);
});
