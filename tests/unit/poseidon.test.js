// Poseidon, the eighth and hardest whirlpool boss (POS rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, createRun } from '../../web/engine/sim.js';
import { under } from '../../web/engine/attacks.js';
import { arenaWords, whirlNotice } from '../../web/js/hud.js';
import { ticks, near, data, IDLE } from './helpers.js';
import { common, begin, meet, mind, bossOf, until, place, wayOut, rowOut, T, HZ, SLOWEST } from './boss-kit.js';

const ID = 'poseidon', K = DATA.whirlBosses[ID], M = K.damageMult[2], done = s => ['solid', 'daze', 'wrath'].includes(mind(s).phase);
common(ID, { turns: 'POS-1', hp: 'POS-1', ring: 'POS-8' });
// The first tick of a strike, calm or already angry.
const start = (name, { angry = false, ...opts } = {}) => begin(ID, name, { leg: 3, hull: SLOWEST, patch: k => { if (angry) for (const q of ['tides', 'throws', 'rounds']) k[q] = [k[q][1], k[q][1]]; }, ...opts });

test('POS-1 WHIRL-10 he is drawn on leg 3 only', () => {
  const drawn = leg => { const seen = new Set(); for (let seed = 1; seed <= 100; seed++) seen.add(createRun(data(), { seed, leg }).whirl.boss); return seen.has(ID); };
  assert.deepEqual([1, 2, 3].map(drawn), [false, false, true]);
});

test('POS-2 between strikes he moves round the arena', () => {
  const s = meet(ID, { leg: 3, god: true, patch: k => { k.introSec = 60; } }), i = bossOf(s); place(s, -118, 0);
  ticks(s, T(12)); assert.ok(near(Math.hypot(s.foes.x[i] - s.arena.x, s.foes.y[i] - s.arena.y), K.cruisePx, 3));
});

test('POS-3 the tide: all the sea but one open lane, partPx wide, its edge partMovePx from the ship; then he is spent', () => {
  for (const angry of [false, true]) for (const ship of [[-80, 0], [0, 118], [-83, 83]]) for (const seed of [1, 2, 3]) {
    const s = start('tide', { angry, ship, seed, god: true }), seen = [];
    for (let n = 0; mind(s).phase === 'tide'; n++) {
      const fresh = s.warns.filter(w => !seen.includes(w));
      if (fresh.length) {
        seen.push(...fresh); assert.equal(s.warns.length, 2); assert.equal(n % T(K.tideSec), 0);
        const [p, q] = fresh, c = Math.cos(p.a), z = Math.sin(p.a), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, off = -z * (s.ship.x - mx) + c * (s.ship.y - my);
        for (const w of fresh) { assert.deepEqual([w.shape, w.ticks], ['lane', T(K.tideSec)]); assert.ok(near(w.dmg, K.tideDamage * M)); }
        assert.ok(near(Math.abs(off), K.partPx / 2 + K.partMovePx, 0.01)); assert.ok(fresh.some(w => under(w, s.ship.x, s.ship.y, 0)));
        for (let k = -20; k <= 20; k++) for (let j = -20; j <= 20; j++) { // every spot of the arena is under the red, or in the open lane
          const x = s.arena.x + k * s.arena.r / 20, y = s.arena.y + j * s.arena.r / 20, d = Math.abs(-z * (x - mx) + c * (y - my));
          if (Math.hypot(x - s.arena.x, y - s.arena.y) <= s.arena.r && Math.abs(d - K.partPx / 2) > 0.01) assert.equal(fresh.some(w => under(w, x, y, 0)), d > K.partPx / 2);
        }
        const mid = Math.abs(-z * (s.arena.x - mx) + c * (s.arena.y - my)); assert.ok(mid <= s.arena.r - K.partInPx + 1e-6, 'not against the ring');
      }
      step(s, IDLE);
    }
    assert.equal(seen.length, 2 * K.tides[angry ? 1 : 0]); assert.equal(mind(s).phase, 'daze');
  }
});

test('POS-4 the trident: three prongs a throw, the middle one through where the ship is by then', () => {
  for (const angry of [false, true]) {
    const s = start('trident', { angry, god: true }), seen = [], at = [], i = bossOf(s);
    for (let n = 0; mind(s).phase === 'trident'; n++) {
      const fresh = s.warns.filter(w => !seen.includes(w));
      if (fresh.length) {
        seen.push(...fresh); at.push(n); assert.equal(fresh.length, 3); const a = Math.atan2(s.ship.y - s.foes.y[i], s.ship.x - s.foes.x[i]);
        fresh.forEach((w, j) => { assert.ok(near(w.a, a + (j - 1) * K.prongDeg * Math.PI / 180, 1e-6)); assert.deepEqual([w.shape, w.wide, w.ticks], ['lane', K.prongPx, T(K.throwWarnSec)]); assert.ok(near(w.dmg, K.prongDamage * M)); });
      }
      step(s, { mx: 0, my: 1 });
    }
    assert.deepEqual(at, Array.from({ length: K.throws[angry ? 1 : 0] }, (_, j) => j * T(K.throwEverySec)));
  }
});

test('POS-5 the storm: rounds of bolts, the first of each at the ship, the others inside the ring', () => {
  for (const angry of [false, true]) {
    const s = start('storm', { angry, god: true }), seen = [], at = [];
    for (let n = 0; mind(s).phase === 'storm'; n++) {
      const fresh = s.warns.filter(w => !seen.includes(w));
      if (fresh.length) {
        seen.push(...fresh); at.push(n); assert.equal(fresh.length, K.bolts); assert.ok(Math.hypot(fresh[0].x - s.ship.x, fresh[0].y - s.ship.y) < 2);
        for (const w of fresh) { assert.deepEqual([w.shape, w.r, w.ticks, w.bolt], ['circle', K.boltPx, T(K.boltWarnSec), true]); assert.ok(near(w.dmg, K.boltDamage * M)); assert.ok(Math.hypot(w.x - s.arena.x, w.y - s.arena.y) <= s.arena.r); }
      }
      step(s, { mx: 0, my: 1 });
    }
    assert.deepEqual(at, Array.from({ length: K.rounds[angry ? 1 : 0] }, (_, j) => j * T(K.roundEverySec)));
  }
});

test('POS-6 WHIRL-13 the tritons come up on the far side, swim at the ship, drop nothing and are never more than tritonMax', () => {
  const s = start('tritons', { god: true }), P = K.parts.triton; assert.equal(s.warns.filter(w => w.shape === 'bubbles').length, K.tritons);
  until(s, () => s.foes.n > 1); assert.equal(s.foes.n - 1, K.tritons); assert.ok(near(s.foes.hp[1], s.arena.maxHp * K.tritonShare, 1e-3)); assert.ok(near(s.foes.dmg[1], P.touchDamage * M, 1e-5));
  const d = () => Math.hypot(s.foes.x[1] - s.ship.x, s.foes.y[1] - s.ship.y), d0 = d(); ticks(s, HZ); assert.ok(near(d0 - d(), P.pxPerSec, 1.5));
  s.foes.hp[1] = 0; step(s, IDLE); assert.equal(s.gems.n + s.coins.n + s.packs.n, 0); assert.ok(!s.arena.over);
  const q = meet(ID, { leg: 3, god: true }); let most = 0;
  while (q.arena && !q.arena.over) { step(q, IDLE); if (q.arena && !q.arena.over) most = Math.max(most, q.foes.n - 1); }
  assert.equal(most, K.tritonMax);
});

test('POS-7 at angryAt of his hit points he grows angry, once, between strikes: longer strikes, shorter rests', () => {
  const s = begin(ID, 'trident', { leg: 3, god: true }), i = bossOf(s);
  s.foes.hp[i] = s.arena.maxHp * K.angryAt; step(s, IDLE); assert.equal(mind(s).phase, 'trident', 'he ends his strike first'); assert.ok(!mind(s).angry);
  until(s, () => mind(s).phase === 'wrath'); assert.ok(mind(s).angry); const n = until(s, () => mind(s).phase === 'solid'); assert.ok(Math.abs(n - T(K.wrathSec)) <= 2);
  const rest = until(s, () => mind(s).phase === 'tide'); assert.ok(Math.abs(rest - T(K.angryRestSec)) <= 2);
  let pairs = 0, was = null; while (mind(s).phase === 'tide') { if (s.warns[0] && s.warns[0] !== was && s.warns[0].wide > s.arena.r) { was = s.warns[0]; pairs++; } step(s, IDLE); }
  assert.equal(pairs, K.tides[1]);
  let again = 0; for (let t = 0; t < T(20) && s.arena && !s.arena.over; t++) { step(s, IDLE); if (s.arena && mind(s).phase === 'wrath') again++; } assert.equal(again, 0);
});

test('POS-8 data check: the slowest ship gets out of every strike from where it shows, also beside the ring; one that stays still is hit', () => {
  const starts = [[-80, 0], [0, 118], [118, 0], [-83, 83], [40, -110]], at = [[0, 0], [50, 0], [-35, 35]];
  for (const ship of starts) for (const boss of at) for (const seed of [1, 2]) {
    if (Math.hypot(boss[0] - ship[0], boss[1] - ship[1]) < 45) continue; // closer than he comes between strikes: touching him, not a strike
    const one = name => () => begin(ID, name, { ship, boss, seed, leg: 3, hull: SLOWEST, patch: k => { k.tides = k.throws = k.rounds = [1, 1]; } });
    for (const name of ['tide', 'trident', 'storm']) if (seed === 1 || (name !== 'trident' && seed === 2)) wayOut(`${name}, ship ${ship}, Poseidon ${boss}, seed ${seed}`, one(name), done);
  }
});

test('POS-8 data check: angry as he is, there is a way out of both tides, all his throws and all his lightning in a row', () => {
  for (const ship of [[-80, 0], [0, 118], [-83, 83]]) for (const seed of [1, 2]) {
    const go = (name, sec, n) => rowOut(`${name}, ship ${ship}, seed ${seed}`, () => start(name, { angry: true, ship, seed }), T(sec), n, done);
    go('tide', K.tideSec, K.tides[1]); go('trident', K.throwEverySec, K.throws[1]); go('storm', K.roundEverySec, K.rounds[1]);
  }
});

test('POS-3 to POS-7 the words on screen follow the fight', () => {
  const s = meet(ID, { leg: 3 }), say = phase => { mind(s).phase = phase; return arenaWords(DATA, s.arena, 60).text; };
  assert.equal(whirlNotice(DATA, s).title, 'Poseidon!');
  assert.deepEqual(['solid', 'tide', 'trident', 'storm', 'tritons', 'wrath', 'daze'].map(say), ['Hit Poseidon! 60s', 'The sea parts! Get in the gap! 60s', 'His trident! Dodge! 60s', 'Lightning! Keep moving! 60s', 'Tritons are coming! 60s', 'Poseidon is angry! 60s', 'He is spent! Hit him now! 60s']);
});
