// Davy Jones, the third whirlpool boss (DAVY rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, isDiving, createRun, results } from '../../web/engine/sim.js';
import { under } from '../../web/engine/attacks.js';
import { lockedBosses, costOf } from '../../web/engine/captain.js';
import { arenaWords, whirlNotice } from '../../web/js/hud.js';
import { ticks, near, data, IDLE } from './helpers.js';
import { common, begin, meet, mind, bossOf, until, place, putBoss, wayOut, T, HZ, SLOWEST } from './boss-kit.js';

const ID = 'davyJones', K = DATA.whirlBosses[ID], done = s => mind(s).phase === 'solid' || mind(s).phase === 'daze';
const totalTo = L => { let xp = 0; for (let l = 2; l <= L; l++) xp += costOf(DATA, l); return xp; };
common(ID, { turns: 'DAVY-1', hp: 'DAVY-1', ring: 'DAVY-7' });

test('DAVY-1 CPT-4 WHIRL-10 he is drawn from leg 2 on, and only once captain level 16 has opened him', () => {
  assert.deepEqual([15, 16].map(L => lockedBosses(DATA, totalTo(L)).includes(ID)), [true, false]);
  const drawn = (leg, seed, lockedBosses) => createRun(data(), { seed, leg, lockedBosses }).whirl.boss, open = new Set(), shut = new Set(), early = new Set();
  for (let seed = 1; seed <= 80; seed++) { early.add(drawn(1, seed)); open.add(drawn(2, seed)); shut.add(drawn(2, seed, [ID])); }
  assert.deepEqual([early.has(ID), open.has(ID), shut.has(ID)], [false, true, false]);
  assert.deepEqual(results(createRun(data(), { seed: 1, lockedBosses: [ID, 'nobody', 3] })).lockedBosses, [ID], 'a replay knows (DET-7)');
});

test('DAVY-2 he wades toward the ship, but stops short of it', () => {
  const s = meet(ID, { god: true, patch: k => { k.introSec = 60; } }), i = bossOf(s);
  place(s, -110, 0); putBoss(s, 60, 0); ticks(s, HZ);
  assert.ok(near(s.arena.x + 60 - s.foes.x[i], K.wadePxPerSec, 0.5));
  ticks(s, T(12)); assert.ok(near(Math.hypot(s.foes.x[i] - s.ship.x, s.foes.y[i] - s.ship.y), K.nearPx, 1));
  assert.equal(s.ship.hull, s.ship.maxHull);
});

test('DAVY-3 the anchor chains cross on the ship, right across the arena, with four safe quarters; more crosses on later legs, each on the ship anew', () => {
  for (const leg of [2, 3]) {
    const s = begin(ID, 'anchors', { leg, god: true }), A = s.arena, crosses = [], seen = new Set();
    while (mind(s).phase === 'anchors') {
      const fresh = s.warns.filter(w => !seen.has(w)); fresh.forEach(w => seen.add(w));
      if (fresh.length) {
        crosses.push(fresh); assert.equal(fresh.length, 2);
        for (const w of fresh) { assert.equal(w.shape, 'lane'); assert.equal(w.ticks, T(K.chainWarnSec)); assert.ok(near(w.dmg, K.chainDamage * K.damageMult[leg - 1])); assert.ok(under(w, s.ship.x, s.ship.y, 0)); }
        assert.ok(near(Math.abs(Math.cos(fresh[0].a - fresh[1].a)), 0, 1e-6), 'at right angles');
        for (const h of Object.values(DATA.hulls)) for (let q = 0; q < 4; q++) { const a = fresh[0].a + Math.PI / 4 + q * Math.PI / 2; assert.ok(!fresh.some(w => under(w, s.ship.x + Math.cos(a) * 30, s.ship.y + Math.sin(a) * 30, h.radiusPx))); }
        for (let a = 0; a < 6; a++) for (const w of fresh) assert.ok(w.len >= 2 * A.r);
      }
      step(s, { mx: 1, my: 0 });
    }
    assert.equal(crosses.length, K.crosses[leg - 1]);
  }
});

test('DAVY-4 the Locker draws the ship to him, slower than any ship sails, then slams shut; the pull stops with it', () => {
  assert.ok(K.lockerPullPxPerSec < Math.min(...Object.values(DATA.hulls).map(h => h.speedPxPerSec)));
  const s = begin(ID, 'locker', { ship: [-110, 0], boss: [40, 0] }), x = s.ship.x, h = s.ship.hull, w = s.warns[0];
  assert.deepEqual([w.shape, w.r, w.ticks], ['circle', K.lockerPx, T(K.lockerSec)]);
  ticks(s, HZ); assert.ok(near(s.ship.x - x, K.lockerPullPxPerSec, 1));
  until(s, () => mind(s).phase !== 'locker');
  assert.ok(near(h - s.ship.hull, K.lockerDamage * K.damageMult[1], 1e-4)); step(s, IDLE); assert.equal(s.arena.pull, 0);
  const x2 = s.ship.x; ticks(s, 20); assert.equal(s.ship.x, x2);
});

test('DAVY-5 he sinks out of reach, and a circle shows where he comes up under the ship; then he lies open and harmless', () => {
  const s = begin(ID, 'dive'), i = bossOf(s), h = s.ship.hull;
  assert.ok(isDiving(s, i)); assert.ok(!s.warns.some(w => w.dmg > 0));
  assert.equal(until(s, () => s.warns.some(w => w.dmg > 0)), T(K.underSec));
  const w = s.warns.find(q => q.dmg > 0);
  assert.deepEqual([w.shape, w.r, w.ticks], ['circle', K.risePx, T(K.riseSec)]); assert.ok(Math.hypot(w.x - s.ship.x, w.y - s.ship.y) < 1);
  until(s, () => mind(s).phase === 'daze');
  assert.ok(!isDiving(s, i)); assert.ok(Math.hypot(s.foes.x[i] - w.x, s.foes.y[i] - w.y) < 1); assert.ok(near(h - s.ship.hull, K.riseDamage * K.damageMult[1], 1e-4));
  s.foes.hp.fill(0, 1, s.foes.n); const h2 = s.ship.hull;
  assert.ok(Math.abs(until(s, () => mind(s).phase === 'solid') - T(K.dazeSec)) <= 1); assert.equal(s.ship.hull, h2, 'no harm in touching him');
});

test('DAVY-6 WHIRL-13 drowned sailors come up with him, shown by bubbles, on the far side; they drop nothing and are never more than sailorMax', () => {
  for (const leg of [2, 3]) {
    const s = begin(ID, 'dive', { leg, god: true }), spots = s.warns.filter(w => w.shape === 'bubbles'), P = K.parts.drownedSailor;
    assert.equal(spots.length, K.sailors[leg - 1]); for (const w of spots) assert.ok(Math.hypot(w.x - s.ship.x, w.y - s.ship.y) > s.arena.r);
    until(s, () => s.foes.n > 1); assert.equal(s.foes.n, 1 + K.sailors[leg - 1]);
    const d = () => Math.hypot(s.foes.x[1] - s.ship.x, s.foes.y[1] - s.ship.y), d0 = d();
    assert.ok(near(s.foes.hp[1], s.arena.maxHp * K.sailorShare, 1e-3)); assert.ok(near(s.foes.dmg[1], P.touchDamage * K.damageMult[leg - 1], 1e-5));
    ticks(s, HZ); assert.ok(near(d0 - d(), P.pxPerSec, 1.5));
    s.foes.hp[1] = 0; step(s, IDLE); assert.equal(s.gems.n + s.coins.n + s.packs.n, 0); assert.ok(!s.arena.over);
  }
  const s = meet(ID, { leg: 3, god: true }); let most = 0;
  while (s.arena && !s.arena.over) { step(s, IDLE); if (s.arena) most = Math.max(most, s.foes.n - 1); }
  assert.equal(most, K.sailorMax);
});

test('DAVY-7 data check: the slowest ship gets out of every strike from where it shows, also beside the ring; one that stays still is hit', () => {
  const starts = [[-80, 0], [0, 118], [118, 0], [-83, 83], [40, -110]], at = [[0, 0], [70, 0], [-50, 50]];
  const alone = k => { k.sailors = [0, 0, 0]; k.crosses = [1, 1, 1]; };
  for (const ship of starts) for (const boss of at) {
    if (Math.hypot(boss[0] - ship[0], boss[1] - ship[1]) < 45) continue; // closer than he ever comes himself (nearPx): there the Locker can drag a ship into one touch
    for (const name of ['anchors', 'locker', 'dive']) for (const seed of [1, 2]) {
      const far = name === 'locker' && Math.hypot(boss[0] - ship[0], boss[1] - ship[1]) > K.lockerPx + K.lockerPullPxPerSec * K.lockerSec;
      wayOut(`${name}, ship ${ship}, Davy ${boss}, seed ${seed}`, () => begin(ID, name, { ship, boss, seed, leg: 3, hull: SLOWEST, patch: alone }), done, { still: !far });
    }
  }
});

test('DAVY-7 data check: on leg 3 there is a way out of all the crosses in a row', () => {
  for (const ship of [[-80, 0], [0, 118], [-83, 83]]) for (const seed of [1, 2]) {
    // One course for each cross, tried in every order: a player steers anew for each.
    const make = () => begin(ID, 'anchors', { ship, seed, leg: 3, hull: SLOWEST, patch: k => { k.sailors = [0, 0, 0]; } }), every = T(K.chainWarnSec);
    const go = list => { const s = make(), h = s.ship.hull; for (const c of list) for (let n = 0; n < every && s.arena; n++) step(s, n < 15 ? IDLE : { mx: Math.cos(c * Math.PI / 4), my: Math.sin(c * Math.PI / 4) }); return h - s.ship.hull; };
    let list = [];
    for (let q = 0; q < K.crosses[2]; q++) { const c = [0, 1, 2, 3, 4, 5, 6, 7].find(c => go([...list, c]) === 0); assert.ok(c != null, `ship ${ship}, seed ${seed}, cross ${q + 1}`); list = [...list, c]; }
  }
});

test('DAVY-3 DAVY-4 DAVY-5 the words on screen follow the fight', () => {
  const s = meet(ID), say = phase => { mind(s).phase = phase; return arenaWords(DATA, s.arena, 60).text; };
  assert.equal(whirlNotice(DATA, s).title, 'Davy Jones!');
  assert.deepEqual(['solid', 'anchors', 'locker', 'dive', 'daze'].map(say), ['Hit Davy Jones! 60s', 'Hit Davy Jones! 60s', 'Sail away from him! 60s', 'He dives! Keep moving! 60s', 'Hit him now! 60s']);
});
