// CREW-1 to CREW-4: crew slots and levels, and how stats add up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, spawnFoe, applyUpgrade, upgradePool, recomputeStats, dropGem, xpToNext, command, EV } from '../../web/engine/sim.js';
import { run, ticks, foeIndex, countEvents, near, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz;
const C = DATA.crew;
const take = (s, id, level = 1) => {
  assert.deepEqual(applyUpgrade(s, { kind: 'newCrew', id }), { ok: true });
  for (let L = 2; L <= level; L++) assert.deepEqual(applyUpgrade(s, { kind: 'crewLevel', id }), { ok: true });
};
const crewIds = Object.keys(C).filter(k => typeof C[k] === 'object');

test('CREW-1 at most slots.crew crew; each goes from level 1 to crew.maxLevel and each level adds its effect once', () => {
  assert.equal(DATA.slots.crew, 6);
  assert.equal(C.maxLevel, 5);
  assert.deepEqual(crewIds, ['masterGunner', 'powderMonkey', 'lookout', 'carpenter', 'salvager', 'shipsCook', 'sailmaker', 'luckyDoubloon']);
  const s = run();
  for (const id of crewIds.slice(0, 6)) take(s, id);
  assert.equal(s.crew.length, 6);
  assert.ok(applyUpgrade(s, { kind: 'newCrew', id: crewIds[6] }).error, 'no seventh crew member');
  assert.ok(applyUpgrade(s, { kind: 'newCrew', id: crewIds[7] }).error, 'nor an eighth');
  assert.ok(!upgradePool(s).some(x => x.item.kind === 'newCrew'), 'and none offered');
  // Levels: up to max, then refused; each adds once.
  const t = run();
  take(t, 'masterGunner');
  assert.ok(near(t.stats.damageMult, 1 + C.masterGunner.damagePct / 100));
  for (let L = 2; L <= C.maxLevel; L++) {
    applyUpgrade(t, { kind: 'crewLevel', id: 'masterGunner' });
    assert.ok(near(t.stats.damageMult, 1 + L * C.masterGunner.damagePct / 100), `level ${L}`);
  }
  assert.ok(applyUpgrade(t, { kind: 'crewLevel', id: 'masterGunner' }).error);
  assert.equal(t.crew[0].level, C.maxLevel);
  assert.ok(applyUpgrade(t, { kind: 'newCrew', id: 'masterGunner' }).error, 'no second copy');
  // The v1 crew numbers (docs/RULES.md, section 3).
  assert.deepEqual([C.masterGunner.damagePct, C.powderMonkey.cooldownCutPct, C.lookout.pickupPct, C.carpenter.hullPerSec, C.shipsCook.maxHull, C.sailmaker.speedPct, C.luckyDoubloon.rerollsPerLevel], [10, 8, 20, 0.2, 20, 8, 1]);
});

test('CREW-2 each stat = (base + flat bonuses) × (1 + the sum of percentage bonuses); percentages add, never multiply', () => {
  // Damage: Master Gunner 3 → ×1.3 on every hit.
  const s = run(d => { d.foes.raider.speedPxPerSec = 0; d.foes.raider.hp = 1e9; });
  take(s, 'masterGunner', 3);
  const uid = spawnFoe(s, 'raider', 50, 0);
  step(s, IDLE);
  s.guns[0].timer = 1e12;
  ticks(s, 20);
  assert.ok(near(1e9 - s.foes.hp[foeIndex(s, uid)], DATA.weapons.deckCannons.damage * 1.3, 1e-6));
  // Percentages from two sources add: Master Gunner 2 (+20%) and a Shipyard +5% give ×1.25, not ×1.26.
  const t = run();
  take(t, 'masterGunner', 2);
  t.shipyard.damagePct = 5;
  recomputeStats(t);
  assert.ok(near(t.stats.damageMult, 1.25));
  // Speed: Sailmaker 2 → 80 × 1.16.
  const u = run();
  take(u, 'sailmaker', 2);
  ticks(u, 2 * HZ, { mx: 1, my: 0 });
  assert.ok(near(u.ship.vx, DATA.ship.speedPxPerSec * (1 + 2 * C.sailmaker.speedPct / 100), 1e-9));
  // Pickup radius: Lookout 1 → 28 × 1.2. A gem just inside the new radius flies in.
  const v = run();
  v.guns[0].timer = 1e12;
  take(v, 'lookout');
  const R = DATA.ship.pickupRadiusPx * (1 + C.lookout.pickupPct / 100);
  assert.ok(near(v.stats.pickupRadiusPx, R));
  dropGem(v, R - 0.5, 0, 1);
  step(v, IDLE);
  assert.ok(v.gems.n === 0 || v.gems.x[0] < R - 0.5, 'pulled in');
  // Max hull is flat: Ship's Cook 2 → 100 + 40, and each level repairs 20 when taken.
  const w = run();
  w.ship.hull = 50;
  take(w, 'shipsCook', 2);
  assert.equal(w.ship.maxHull, DATA.ship.hull + 2 * C.shipsCook.maxHull);
  assert.equal(w.ship.hull, 50 + 2 * C.shipsCook.maxHull);
  const full = run();
  take(full, 'shipsCook');
  assert.equal(full.ship.hull, full.ship.maxHull, 'full hull stays full at the new max');
  // Hull repair is flat: Carpenter 2 → 0.4 hull a second, never above max.
  const c = run();
  c.guns[0].timer = 1e12;
  take(c, 'carpenter', 2);
  c.ship.hull = 50;
  ticks(c, 10 * HZ);
  assert.ok(near(c.ship.hull, 50 + 10 * 2 * C.carpenter.hullPerSec, 1e-6));
  c.ship.hull = c.ship.maxHull - 0.01;
  ticks(c, HZ);
  assert.equal(c.ship.hull, c.ship.maxHull);
});

test('CREW-3 a cooldown = its base × the larger of stats.minCooldownMult and (1 − the sum of cooldown cuts)', () => {
  assert.equal(DATA.stats.minCooldownMult, 0.4);
  const fireGap = s => {
    spawnFoe(s, 'raider', 50, 0);
    const at = [];
    for (let i = 0; i < 4 * HZ && at.length < 3; i++) { s.ev.n = 0; step(s, IDLE); if (countEvents(s, EV.FIRE)) at.push(s.tick); }
    return (at[2] - at[1]) / HZ;
  };
  const still = d => { d.foes.raider.speedPxPerSec = 0; d.foes.raider.hp = 1e9; };
  // Powder Monkey 5: cuts 40%, so 1.0 s becomes 0.6 s.
  const s = run(still);
  take(s, 'powderMonkey', 5);
  assert.ok(near(s.stats.cooldownMult, 1 - 5 * C.powderMonkey.cooldownCutPct / 100));
  assert.ok(near(fireGap(s), DATA.weapons.deckCannons.cooldownSec * 0.6, 1 / HZ + 1e-9));
  // The floor: with a floor of 0.7, the 40% cut gives 0.7.
  const t = run(d => { still(d); d.stats.minCooldownMult = 0.7; });
  take(t, 'powderMonkey', 5);
  assert.ok(near(fireGap(t), DATA.weapons.deckCannons.cooldownSec * 0.7, 1 / HZ + 1e-9));
  // Cuts add up with a Shipyard cut too, and never go below the floor.
  const u = run(still);
  take(u, 'powderMonkey', 5);
  u.shipyard.cooldownCutPct = 50;
  recomputeStats(u);
  assert.ok(near(u.stats.cooldownMult, DATA.stats.minCooldownMult));
});

test('CREW-4 stats are recomputed when a weapon, crew member, level or Shipyard rank changes, and at no other time', () => {
  const s = run();
  s.guns[0].timer = 1e12;
  const before = JSON.stringify(s.stats);
  // Changing the crew list behind the engine's back changes nothing until a recompute is due.
  s.crew.push({ id: 'masterGunner', level: 5 });
  ticks(s, 120);
  assert.equal(JSON.stringify(s.stats), before, 'not recomputed every tick');
  // A ship level-up recomputes.
  dropGem(s, 0, 0, xpToNext(s.data, 1));
  step(s, IDLE);
  assert.equal(s.mode, 'levelUp');
  assert.ok(near(s.stats.damageMult, 1.5), 'recomputed on the level-up');
  command(s, 'skip');
  // Taking a crew level recomputes.
  const t = run();
  take(t, 'sailmaker');
  assert.ok(near(t.stats.speedPxPerSec, DATA.ship.speedPxPerSec * 1.08));
  // Taking a weapon level recomputes that weapon's stats.
  applyUpgrade(t, { kind: 'weaponLevel', id: 'deckCannons' });
  assert.equal(t.guns[0].shots, 2);
  // A Shipyard rank change recomputes (the Shipyard comes later; ranks are 0 for now).
  assert.deepEqual(Object.values(run().shipyard).filter(v => v !== 0), [], 'no ranks yet');
  t.shipyard.speedPct = 10;
  recomputeStats(t);
  assert.ok(near(t.stats.speedPxPerSec, DATA.ship.speedPxPerSec * 1.18));
});
