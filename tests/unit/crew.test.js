// CREW-1 to CREW-4, CREW-6 to CREW-9: crew slots and levels, how stats add up, and the four later crew.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, legSec, spawnFoe, applyUpgrade, upgradePool, recomputeStats, weaponStats, evolvedStats, dropGem, dropCoin, xpToNext, command, EV } from '../../web/engine/sim.js';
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
  assert.deepEqual(crewIds, ['masterGunner', 'powderMonkey', 'lookout', 'carpenter', 'salvager', 'shipsCook', 'sailmaker', 'luckyDoubloon', 'spyglass', 'ironFigurehead', 'quartermaster', 'shipsCat']);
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

const hold = s => { for (const g of s.guns) g.timer = 1e12; };

test('CREW-6 Spyglass: +reachPct % per level to every weapon\'s rangePx, shotSpeedPxPerSec and leapPx, evolved weapons included; Kegs and Parrot don\'t change', () => {
  assert.equal(C.spyglass.reachPct, 8);
  const ids = Object.keys(DATA.weapons).filter(k => DATA.weapons[k].kind);
  for (const level of [1, 5]) for (const id of ids) {
    const s = run(null, { weapons: [{ id, level: 3 }] });
    take(s, 'spyglass', level);
    const base = weaponStats(DATA, id, 3), g = s.guns[0], k = 1 + level * 0.08;
    for (const key in base) {
      const want = ['rangePx', 'shotSpeedPxPerSec', 'leapPx'].includes(key) ? base[key] * k : base[key];
      if (typeof want === 'number') assert.ok(near(g[key], want), `${id} ${key} at Spyglass ${level}`);
    }
  }
  const e = run();
  e.weapons = [{ id: 'thunderBattery', from: 'deckCannons' }];
  take(e, 'spyglass', 5);
  const b = evolvedStats(DATA, 'deckCannons', 'thunderBattery');
  assert.ok(near(e.guns[0].rangePx, b.rangePx * 1.4) && near(e.guns[0].shotSpeedPxPerSec, b.shotSpeedPxPerSec * 1.4));
  // Recomputing again (a level-up) doesn't stack it.
  recomputeStats(e); recomputeStats(e);
  assert.ok(near(e.guns[0].rangePx, b.rangePx * 1.4));
  // The Mortar and Chain Shot still aim only inside the reference view.
  for (const id of ['mortar', 'chainShot']) {
    const s = run(d => { d.foes.crab.speedPxPerSec = 0; }, { weapons: [{ id, level: 1 }] });
    take(s, 'spyglass', 5);
    assert.ok(s.guns[0].rangePx > DATA.view.refW / 2 + 10);
    spawnFoe(s, 'crab', DATA.view.refW / 2 + 5, 0);
    step(s, IDLE);
    assert.equal(s.shots.n + s.shells.n, 0, `${id}: off the view`);
    spawnFoe(s, 'crab', 170, 0); // past the plain 160, inside the view
    step(s, IDLE);
    assert.equal(s.shots.n + s.shells.n, 1, `${id}: reaches farther in the view`);
  }
});

test('CREW-7 Iron Figurehead: touch damage and shots, the boss\'s included, do hitCutPct % less per level; the storm is not a hit', () => {
  assert.equal(C.ironFigurehead.hitCutPct, 6);
  const lostTo = (level, setup) => {
    const s = run(d => { d.xp.first = 1e9; });
    hold(s);
    if (level) take(s, 'ironFigurehead', level);
    const h = s.ship.hull;
    setup(s);
    step(s, IDLE);
    return h - s.ship.hull;
  };
  const foe = type => s => spawnFoe(s, type, 5, 0);
  const shot = type => s => { const p = s.foeShots, def = type === 'sloop' ? DATA.foes.sloop : DATA.boss; p.n = 1; p.x[0] = 3; p.left[0] = 50; p.dmg[0] = def.shotDamage; p.r[0] = 2; };
  for (const [what, setup, dmg] of [['raider', foe('raider'), 5], ['fire ship', foe('fireShip'), 15], ['boss touch', foe(DATA.boss.id), 25], ['sloop ball', shot('sloop'), 10], ['boss ball', shot('boss'), 12]]) {
    for (const [level, k] of [[0, 1], [1, 0.94], [5, 0.7]]) assert.ok(near(lostTo(level, setup), dmg * k), `${what} at level ${level}: ${lostTo(level, setup)}`);
  }
  // Behind the storm wall: full damage.
  const s = run();
  hold(s);
  take(s, 'ironFigurehead', 5);
  s.legTick = Math.round(legSec(DATA, s.leg) * HZ) - 1;
  step(s, IDLE);
  s.storm.wall = s.ship.x * s.storm.ux + s.ship.y * s.storm.uy + 50;
  const h = s.ship.hull;
  step(s, IDLE);
  assert.ok(near(h - s.ship.hull, DATA.storm.damagePerSec / HZ));
});

test('CREW-8 Quartermaster: coins are worth +goldPct % per level, the fraction kept and paid as 1 gold on the pickup that completes it; sea gold; other gold is not raised', () => {
  assert.equal(C.quartermaster.goldPct, 8);
  const s = run();
  hold(s);
  take(s, 'quartermaster', 5); // +40%
  const got = [];
  for (let k = 0; k < 5; k++) { const g = s.ship.gold; dropCoin(s, 0, 0, 1); step(s, IDLE); got.push(s.ship.gold - g); }
  assert.deepEqual(got, [1, 1, 2, 1, 2], '0.4, 0.8, 1.2, 0.6, 1.0');
  assert.equal(s.goldEarned, 7, 'gold earned at sea');
  // A long run of coins at +8% adds up exactly.
  const t = run();
  hold(t);
  take(t, 'quartermaster');
  for (let k = 0; k < 100; k++) { dropCoin(t, 0, 0, 1); step(t, IDLE); if (k === 11) assert.equal(t.ship.gold, 12); if (k === 12) assert.equal(t.ship.gold, 14, '13 × 8% = 1.04'); }
  assert.equal(t.ship.gold, 108);
  // Skip gold and Gold Pouch are not coins.
  const before = t.ship.gold;
  applyUpgrade(t, { kind: 'goldPouch' });
  assert.equal(t.ship.gold - before, DATA.levelUp.goldPouch);
  dropGem(t, 0, 0, xpToNext(t.data, 1));
  step(t, IDLE);
  command(t, 'skip');
  assert.equal(t.ship.gold - before, DATA.levelUp.goldPouch + DATA.levelUp.skipGold);
  // The fraction outlives Cast Off (it is kept for the run).
  t.coinBonus = 0.95; t.mode = 'port'; t.shop = { offers: [], locked: [], rerolls: 0 };
  command(t, 'castOff');
  const g = t.ship.gold;
  dropCoin(t, 0, 0, 1);
  step(t, IDLE);
  assert.equal(t.ship.gold - g, 2);
  // Without him, coins are plain.
  const u = run();
  dropCoin(u, 0, 0, 20);
  step(u, IDLE);
  assert.equal(u.ship.gold, 20);
});

test('CREW-9 Ship\'s Cat: gems are worth +xpPct % XP per level when picked up; XP may hold a fraction and is never rounded', () => {
  assert.equal(C.shipsCat.xpPct, 8);
  const s = run(d => { d.xp.first = 27; });
  hold(s);
  dropGem(s, 0, 0, 1);
  take(s, 'shipsCat'); // aboard before the pickup: it counts then
  step(s, IDLE);
  assert.ok(near(s.ship.xp, 1.08));
  for (let k = 0; k < 24; k++) { assert.equal(s.ship.level, 1, `gem ${k + 1}: ${s.ship.xp}`); dropGem(s, 0, 0, 1); step(s, IDLE); }
  assert.equal(s.ship.level, 2, '25 × 1.08 is exactly 27: the level is not missed by a rounding crumb');
  assert.equal(s.ship.xp, 0);
  const t = run();
  hold(t);
  take(t, 'shipsCat', 5);
  t.ship.xpNext = 1e9;
  dropGem(t, 0, 0, 25);
  step(t, IDLE);
  assert.ok(near(t.ship.xp, 35));
});
