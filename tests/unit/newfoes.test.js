// The foes the owner picked on 2026-12-22: FOE-18 to FOE-20.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, spawnFoe, dropGem, targetable, blast, isDiving } from '../../web/engine/sim.js';
import { solidAt } from '../../web/engine/terrain.js';
import { run, ticks, foeIndex, near, sailToPort, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz, G = DATA.foes.ghostShip, U = DATA.foes.gull, J = DATA.foes.moonJelly;
const calm = (patch, opts) => { const s = run(patch, { leg: 2, god: true, ...opts }); s.guns = []; return s; };
const island = (s, x, y, r) => { // one island, in a square as big as the sea
  const f = { kind: 'island', x, y, r }, t = { leg: 0, x0: -1, y0: -1, w: 2, cellPx: 1e6, grid: [f, f, f, f], all: [f] };
  Object.defineProperty(s, 'terrain', { get: () => t, set: () => {} });
};
const count = (s, type) => { let n = 0; for (let i = 0; i < s.foes.n; i++) if (s.types[s.foes.type[i]] === type) n++; return n; };
const gems = s => { let v = 0; for (let i = 0; i < s.gems.n; i++) v += s.gems.val[i]; return v; };

test('FOE-18 a Ghost Ship is solid for solidSec, then faded for fadeSec, turn about; faded, nothing hurts it and it hurts nobody', () => {
  const s = calm(), u = spawnFoe(s, 'ghostShip', 500, 0), seen = [];
  for (let k = 0; k < 14 * HZ; k++) { step(s, IDLE); const i = foeIndex(s, u), now = isDiving(s, i); if (!seen.length || seen.at(-1)[0] !== now) seen.push([now, k + 1]); }
  assert.deepEqual(seen.map(x => x[0]), [false, true, false, true, false]);
  assert.deepEqual(seen.map(x => x[1]).slice(1), [G.solidSec, G.solidSec + G.fadeSec, 2 * G.solidSec + G.fadeSec, 2 * (G.solidSec + G.fadeSec)].map(v => v * HZ));
  const t = calm(null, { god: false }), i = foeIndex(t, spawnFoe(t, 'ghostShip', 20, 0));
  t.foes.act[i] = 1; t.foes.timer[i] = 0;
  assert.equal(targetable(t, i), false);
  blast(t, 20, 0, 60, 1000, 0);
  ticks(t, 2 * HZ);
  assert.equal(t.foes.n, 1);
  assert.equal(t.ship.hull, t.ship.maxHull, 'no touch damage');
  ticks(t, HZ);
  assert.ok(t.ship.hull < t.ship.maxHull, 'solid again, it hits');
});

test('FOE-18 a faded Ghost Ship sails straight through an island and never turns solid inside one (solid, it goes round: TERR-5)', () => {
  const s = calm(); island(s, 150, 0, 40);
  const u = spawnFoe(s, 'ghostShip', 215, 0);
  s.foes.act[0] = 1;
  let inside = 0;
  for (let k = 0; k < 6 * HZ; k++) {
    step(s, IDLE);
    const i = foeIndex(s, u), b = solidAt(s, s.foes.x[i], s.foes.y[i], s.foes.r[i] - 1e-6);
    if (b) { inside++; assert.equal(s.foes.act[i], 1, `solid inside at tick ${k}`); }
    if (inside) assert.ok(near(s.foes.y[i], 0, 1e-6), 'in a straight line');
  }
  assert.ok(inside > G.fadeSec * HZ * 0.5 && s.foes.x[0] < 110, `${inside} ticks inside, now at ${s.foes.x[0]}`);
});

test('FOE-19 a gull takes gems and flies off with them; it hurts and pushes nobody', () => {
  const s = calm(null, { god: false });
  for (let k = 0; k < U.carryMax + 2; k++) dropGem(s, 120 + k * 6, 60, 1);
  const u = spawnFoe(s, 'gull', 200, 60);
  let left = false;
  for (let k = 0; k < 20 * HZ; k++) { step(s, IDLE); const i = foeIndex(s, u); if (i < 0) { left = true; break; } if (s.foes.act[i]) assert.ok(s.foes.wob[i] === U.carryMax); }
  assert.ok(left, 'it got away');
  assert.equal(s.gems.n, 2, 'it took carryMax gems and no more');
  assert.equal(s.ship.hull, s.ship.maxHull);
  assert.deepEqual([s.ship.x, s.ship.y, s.ship.sunk], [0, 0, 0]);
});

test('FOE-19 a sunk gull gives back everything it stole in one gem, with its own gem and coin', () => {
  const s = calm();
  for (const [x, v] of [[150, 5], [156, 25], [162, 1]]) dropGem(s, x, 0, v);
  const u = spawnFoe(s, 'gull', 180, 0);
  while (s.gems.n) step(s, IDLE);
  const i = foeIndex(s, u);
  assert.equal(s.foes.aux[i], 31);
  s.foes.hp[i] = 0; step(s, IDLE);
  assert.equal(foeIndex(s, u), -1);
  assert.equal(gems(s), 31 + DATA.gems.value[U.gem]);
  assert.equal(s.gems.n, 2);
  assert.equal(s.coins.n, 1);
});

test('FOE-19 with nothing to steal a gull keeps shyPx away and leaves after huntSec; it leaves gems already flying to the ship, and flies over islands', () => {
  const s = calm(); island(s, 120, 0, 40);
  const u = spawnFoe(s, 'gull', 200, 0);
  let nearest = Infinity, over = 0, gone = 0;
  dropGem(s, 34, 0, 1); s.gems.pull[0] = 1;
  for (let k = 0; k < 30 * HZ; k++) {
    step(s, IDLE);
    const i = foeIndex(s, u);
    if (i < 0) { gone = k; break; }
    nearest = Math.min(nearest, Math.hypot(s.foes.x[i], s.foes.y[i]));
    if (solidAt(s, s.foes.x[i], s.foes.y[i], 0)) over++;
  }
  assert.ok(over > 0);
  assert.ok(nearest > U.shyPx - 2 && nearest <= U.shyPx + 1e-6, `${nearest}`);
  assert.ok(gone >= U.huntSec * HZ && gone < (U.huntSec + 5) * HZ, `${gone}`);
  assert.equal(s.ship.xp, 1, 'the ship got its gem');
});

test('FOE-19 one gull comes at each whole multiple of everySec, over the caps, and none in a storm', () => {
  const s = run(d => { for (const l of [1, 2, 3]) d.waves[`leg${l}`].ratePerMin = [0, 0, 0, 0, 0]; d.caps.maxAlive = [0, 0, 0]; }, { waves: true, god: true });
  s.guns = [];
  ticks(s, U.everySec * HZ - 1); assert.equal(s.count.byType.gull || 0, 0);
  ticks(s, 1); assert.equal(s.count.byType.gull, 1);
  ticks(s, U.everySec * HZ); assert.equal(s.count.byType.gull, 2);
  const t = run(d => { d.leg.durationSec = 1; d.foes.gull.everySec = 1.5; }, { waves: true, god: true });
  t.guns = [];
  ticks(t, 4 * HZ); assert.equal(t.phase, 'storm'); assert.equal(t.count.byType.gull || 0, 0);
});

test('FOE-20 a sunk Moon Jelly leaves its own drops and three Little Jellies round it, which split no more', () => {
  const s = calm(d => { d.caps.maxAlive = [0, 0, 0]; }), u = spawnFoe(s, 'moonJelly', 150, 40), i = foeIndex(s, u), x = s.foes.x[i], y = s.foes.y[i];
  s.foes.hp[i] = 0; step(s, IDLE);
  assert.equal(count(s, 'moonJelly'), 0);
  assert.equal(count(s, 'littleJelly'), J.splitCount);
  assert.equal(gems(s), DATA.gems.value.small);
  for (let k = 0; k < s.foes.n; k++) {
    assert.ok(Math.abs(Math.hypot(s.foes.x[k] - x, s.foes.y[k] - y) - J.splitPx) < 1, 'splitPx from where it sank');
    assert.equal(s.foes.hp[k], DATA.foes.littleJelly.hp * DATA.leg.hpMult[1]);
    s.foes.hp[k] = 0;
  }
  step(s, IDLE);
  assert.equal(s.foes.n, 0);
  assert.equal(s.ship.sunk, 1 + J.splitCount);
  for (const l of [1, 2, 3]) for (const m of DATA.waves[`leg${l}`].mixPerMin) assert.ok(!m.littleJelly, 'data check: they come no other way');
});

test('FOE-20 a full sea just leaves the little ones out, and one lost to the storm wall doesn\'t split', () => {
  const s = calm(), u = spawnFoe(s, 'moonJelly', 150, 0);
  while (spawnFoe(s, 'crab', 400, 0) >= 0);
  s.foes.hp[foeIndex(s, u)] = 0; step(s, IDLE);
  assert.equal(count(s, 'littleJelly'), 1, 'one place was free');
  const t = calm(); spawnFoe(t, 'moonJelly', 150, 0);
  t.foes.gone[0] = 2; step(t, IDLE);
  assert.equal(t.foes.n, 0);
  const p = calm(); spawnFoe(p, 'moonJelly', 200, 0);
  sailToPort(p);
  assert.equal(p.mode, 'port'); assert.equal(p.foes.n, 0);
});
