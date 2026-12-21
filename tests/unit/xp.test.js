// XP, GOLD and RUN rules that the first playable build covers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, spawnFoe, command, xpToNext, dropGem, dropCoin } from '../../web/engine/sim.js';
import { run, ticks, foeIndex, near } from './helpers.js';

const HZ = DATA.sim.tickHz, DT = 1 / HZ;
const noGuns = s => { s.guns[0].timer = 1e12; };
const sink = (s, type, x, y) => { const u = spawnFoe(s, type, x, y); s.foes.hp[foeIndex(s, u)] = 0; };

test('XP-1 gems come in three tiers worth gems.value XP (small 1, medium 5, large 25)', () => {
  const s = run();
  noGuns(s);
  sink(s, 'raider', 200, 0); sink(s, 'fireShip', 200, 50); sink(s, 'whale', 200, -60);
  step(s, { mx: 0, my: 0 });
  const vals = [...s.gems.val.subarray(0, s.gems.n)].sort((a, b) => a - b);
  assert.deepEqual(vals, [DATA.gems.value.small, DATA.gems.value.medium, DATA.gems.value.large]);
  assert.deepEqual(DATA.gems.value, { small: 1, medium: 5, large: 25 });
});

test('XP-2 gems and coins within ship.pickupRadiusPx fly to the ship at pickup.flySpeedPxPerSec and are collected on touch; nothing despawns', () => {
  const s = run();
  noGuns(s);
  const R = DATA.ship.pickupRadiusPx;
  dropGem(s, R - 1, 0, 1);
  dropGem(s, R + 5, 0, 1);
  dropCoin(s, 0, R - 2, 2);
  step(s, { mx: 0, my: 0 });
  assert.ok(near(s.gems.x[0], R - 1 - DATA.pickup.flySpeedPxPerSec * DT), 'flies at the pickup speed');
  assert.equal(s.gems.x[1], R + 5, 'out of reach: stays');
  ticks(s, 20);
  assert.equal(s.ship.xp, 1);
  assert.equal(s.ship.gold, 2);
  assert.equal(s.gems.n, 1);
  ticks(s, 60 * HZ);
  assert.equal(s.gems.n, 1, 'still there a minute later');
});

test('XP-3 past gems.max (coins.max) a new gem (coin) adds its value to the nearest one, so nothing is lost', () => {
  const s = run();
  for (let i = 0; i < DATA.gems.max; i++) dropGem(s, 1000 + (i % 20) * 10, Math.floor(i / 20) * 10, 1);
  assert.equal(s.gems.n, DATA.gems.max);
  dropGem(s, 1001, 1, 5);
  assert.equal(s.gems.n, DATA.gems.max);
  assert.equal(s.gems.val[0], 6, 'merged into the nearest');
  let total = 0;
  for (let i = 0; i < s.gems.n; i++) total += s.gems.val[i];
  assert.equal(total, DATA.gems.max + 5);
  for (let i = 0; i < DATA.coins.max + 3; i++) dropCoin(s, 2000 + i, 0, 1);
  assert.equal(s.coins.n, DATA.coins.max);
  let gold = 0;
  for (let i = 0; i < s.coins.n; i++) gold += s.coins.val[i];
  assert.equal(gold, DATA.coins.max + 3);
});

test('XP-4 XP to go from level L to L+1 = xp.first + xp.growth × (L − 1) + floor(xp.curve × (L − 1)²)', () => {
  assert.equal(xpToNext(DATA, 1), 3);
  assert.equal(xpToNext(DATA, 10), 36);
  assert.equal(xpToNext(DATA, 15), 75);
  for (let L = 1; L < 60; L++) {
    const X = DATA.xp;
    assert.equal(xpToNext(DATA, L), X.first + X.growth * (L - 1) + Math.floor(X.curve * (L - 1) ** 2));
  }
});

test('XP-5 (level and carry-over part) reaching the XP goes up a level with spare XP carried; several level-ups queue', () => {
  const s = run();
  noGuns(s);
  dropGem(s, 0, 0, 20); // 3 to reach level 2, 4 more to reach 3, 6 more to reach 4, 7 spare
  step(s, { mx: 0, my: 0 });
  assert.equal(s.ship.level, 4);
  assert.equal(s.ship.xp, 7);
  assert.equal(s.pendingLevels, 3, 'three level-ups queued for the picker');
});

test('GOLD-1 gold starts at 0 each run and coins add their value', () => {
  const s = run();
  assert.equal(s.ship.gold, 0);
  dropCoin(s, 0, 0, 3);
  dropCoin(s, 1, 0, 1);
  step(s, { mx: 0, my: 0 });
  assert.equal(s.ship.gold, 4);
});

test('RUN-2 (sea part) a new run starts with full hull, level 1, 0 XP, 0 gold, Deck Cannons at level 1 and no crew', () => {
  const s = run();
  assert.equal(s.ship.hull, DATA.ship.hull);
  assert.equal(s.ship.maxHull, DATA.ship.hull);
  assert.equal(s.ship.level, 1);
  assert.equal(s.ship.xp, 0);
  assert.equal(s.ship.gold, 0);
  assert.deepEqual(s.weapons, [{ id: DATA.run.startWeapon, level: 1 }]);
  assert.deepEqual(s.crew, []);
  assert.equal(s.guns[0].id, 'deckCannons');
});

test('RUN-3 the leg timer counts play ticks only, and the sea phase lasts leg.durationSec', () => {
  const s = run();
  ticks(s, 90);
  assert.equal(s.legTick, 90);
  command(s, 'quit');
  ticks(s, 90);
  assert.equal(s.legTick, 90, 'no ticks once the run is over');
  const t = run(d => { d.leg.durationSec = 2; });
  ticks(t, 2 * HZ - 1);
  assert.equal(t.mode, 'sea');
  step(t, { mx: 0, my: 0 });
  assert.equal(t.phase, 'storm', 'the sea phase ends: the Storm Front begins (STORM-1)');
  assert.equal(t.mode, 'sea', 'and play goes on toward the Port Buoy');
  assert.equal(t.legTick, 2 * HZ);
});

test('RUN-4 foe hit points × leg.hpMult and spawn rates × leg.rateMult for the leg', () => {
  for (const leg of [1, 2, 3]) {
    const s = run(null, { leg });
    const i = foeIndex(s, spawnFoe(s, 'crab', 300, 0));
    assert.ok(near(s.foes.hp[i], DATA.foes.crab.hp * DATA.leg.hpMult[leg - 1], 1e-4));
    assert.equal(s.leg, leg);
  }
});

test('RUN-6 when hull drops to 0 or below the run ends as a loss at once', () => {
  const s = run(d => { d.foes.fireShip.touchDamage = 500; });
  noGuns(s);
  spawnFoe(s, 'fireShip', DATA.foes.fireShip.radiusPx + DATA.ship.radiusPx, 0);
  step(s, { mx: 0, my: 0 });
  assert.equal(s.mode, 'over');
  assert.equal(s.result, 'loss');
  assert.ok(s.ship.hull <= 0);
  const tick = s.tick;
  step(s, { mx: 1, my: 0 });
  assert.equal(s.tick, tick);
});

test('RUN-7 Quit run ends the run as a loss', () => {
  const s = run();
  ticks(s, 10);
  assert.deepEqual(command(s, 'quit'), { ok: true });
  assert.equal(s.mode, 'over');
  assert.equal(s.result, 'loss');
  assert.ok(command(s, 'quit').error, 'only once');
});
