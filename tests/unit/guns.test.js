// GUN rules for Deck Cannons, the starting weapon (all-around firing).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, spawnFoe, EV } from '../../web/engine/sim.js';
import { run, ticks, foeIndex, countEvents, near } from './helpers.js';

const DC = DATA.weapons.deckCannons;
// Foes that sit still and soak up shots, so a test controls the targets.
const still = d => { for (const k in d.foes) d.foes[k].speedPxPerSec = 0; d.foes.raider.hp = 1e9; };

test('GUN-1 weapons fire on their own when ready and a target exists; with no target they stay ready', () => {
  const s = run(still);
  ticks(s, 120);
  assert.equal(s.shots.n, 0, 'no foe, no shot');
  assert.ok(s.guns[0].timer <= 0, 'stays ready');
  spawnFoe(s, 'raider', 60, 0);
  s.ev.n = 0;
  step(s, { mx: 0, my: 0 });
  assert.equal(countEvents(s, EV.FIRE), 1, 'fires on the first tick a target is there');
  // Then once per cooldownSec.
  let fired = 0;
  for (let i = 0; i < 180; i++) { s.ev.n = 0; step(s, { mx: 0, my: 0 }); fired += countEvents(s, EV.FIRE); }
  assert.equal(fired, Math.round(180 / (DC.cooldownSec * DATA.sim.tickHz)));
});

test('GUN-3 Deck Cannons fire at the nearest foes in range whichever way the ship points, one per foe, spare shots at the nearest', () => {
  const s = run(d => { still(d); d.weapons.deckCannons.shots = 3; });
  s.ship.heading = 0; // pointing east
  spawnFoe(s, 'raider', -50, 0);  // behind the ship
  spawnFoe(s, 'raider', 0, 80);
  spawnFoe(s, 'raider', 0, -100);
  spawnFoe(s, 'raider', DC.rangePx + 20, 0); // out of range
  step(s, { mx: 0, my: 0 });
  assert.equal(s.shots.n, 3);
  const dirs = [];
  for (let i = 0; i < 3; i++) dirs.push(Math.atan2(s.shots.vy[i], s.shots.vx[i]));
  assert.ok(near(Math.abs(dirs[0]), Math.PI), 'first shot at the nearest (behind)');
  assert.ok(near(dirs[1], Math.PI / 2));
  assert.ok(near(dirs[2], -Math.PI / 2));
  // Fewer foes than shots: the spare shots go at the nearest.
  const t = run(d => { still(d); d.weapons.deckCannons.shots = 3; });
  spawnFoe(t, 'raider', 0, 70);
  spawnFoe(t, 'raider', 0, -90);
  step(t, { mx: 0, my: 0 });
  const ys = [0, 1, 2].map(i => Math.sign(t.shots.vy[i]));
  assert.deepEqual(ys, [1, -1, 1]);
});

test('GUN-4 a cannonball flies straight at shotSpeedPxPerSec to where the target was; gone after rangePx or pierce hits', () => {
  const s = run(d => { d.foes.raider.speedPxPerSec = 0; d.foes.raider.hp = 1e9; });
  const uid = spawnFoe(s, 'raider', 100, 0);
  step(s, { mx: 0, my: 0 });
  assert.ok(near(Math.hypot(s.shots.vx[0], s.shots.vy[0]), DC.shotSpeedPxPerSec));
  // Move the target away: the ball doesn't follow it.
  s.foes.y[foeIndex(s, uid)] = 60;
  const vx = s.shots.vx[0], vy = s.shots.vy[0];
  ticks(s, 10);
  assert.equal(s.shots.vx[0], vx); assert.equal(s.shots.vy[0], vy);
  // Range: gone after travelling rangePx.
  const travelTicks = Math.ceil(DC.rangePx / DC.shotSpeedPxPerSec * DATA.sim.tickHz);
  const t = run(still);
  const far = spawnFoe(t, 'raider', 130, 0);
  step(t, { mx: 0, my: 0 });
  t.foes.y[foeIndex(t, far)] = 500; // out of the way
  t.guns[0].timer = 1e9;            // no more shots
  ticks(t, travelTicks - 2);
  assert.equal(t.shots.n, 1, 'still flying');
  ticks(t, 3);
  assert.equal(t.shots.n, 0, 'gone after rangePx');
  // Pierce 1: one hit and it's gone. Pierce 2: it goes on to the next foe.
  for (const pierce of [1, 2]) {
    const u = run(d => { still(d); d.weapons.deckCannons.pierce = pierce; });
    const a = spawnFoe(u, 'raider', 30, 0), b = spawnFoe(u, 'raider', 60, 0);
    step(u, { mx: 0, my: 0 });
    u.guns[0].timer = 1e9;
    ticks(u, 30);
    const hpA = u.foes.hp[foeIndex(u, a)], hpB = u.foes.hp[foeIndex(u, b)];
    assert.equal(1e9 - hpA, DC.damage);
    assert.equal(1e9 - hpB, pierce === 1 ? 0 : DC.damage);
  }
});

test('GUN-5 a shot hits on circle overlap, never hits the same foe twice, damage × the ship damage multiplier', () => {
  const s = run(d => { still(d); d.weapons.deckCannons.pierce = 5; d.foes.whale.hp = 1e9; });
  s.stats.damageMult = 1.5;
  const w = spawnFoe(s, 'whale', 40, 0); // big body: the ball overlaps it for many ticks
  step(s, { mx: 0, my: 0 });
  s.guns[0].timer = 1e9;
  ticks(s, 40);
  assert.equal(1e9 - s.foes.hp[foeIndex(s, w)], DC.damage * 1.5, 'one hit only');
  // Overlap: a ball passing just outside the body misses.
  const t = run(d => { still(d); d.weapons.deckCannons.pierce = 5; });
  const r = DATA.foes.raider.radiusPx;
  const tgt = spawnFoe(t, 'raider', 50, 0);
  const side = spawnFoe(t, 'raider', 100, r + DC.shotRadiusPx + 0.5); // just clear of the ball's line
  step(t, { mx: 0, my: 0 });
  t.guns[0].timer = 1e9;
  ticks(t, 40);
  assert.equal(t.foes.hp[foeIndex(t, side)], 1e9, 'no overlap, no hit');
  assert.equal(1e9 - t.foes.hp[foeIndex(t, tgt)], DC.damage);
});

test('GUN-9 a foe at 0 hit points sinks and drops its loot', () => {
  const s = run(d => { d.foes.raider.speedPxPerSec = 0; d.foes.raider.hp = DC.damage; });
  const uid = spawnFoe(s, 'raider', 50, 0);
  ticks(s, 20);
  assert.equal(foeIndex(s, uid), -1, 'sunk');
  assert.equal(s.gems.n, 1, 'dropped a gem');
  assert.equal(s.ship.sunk, 1);
});
