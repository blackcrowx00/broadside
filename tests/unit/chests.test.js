// FOE-5 (the elite's chest), CHEST-1 to CHEST-4, EVO-1 to EVO-7, LVL-10 (chest
// part), GUN-S3 (sides), and the chest part of MOVE-10 and RUN-3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, legSec, command, spawnFoe, readyRecipe, dropChest, dropGem, xpToNext, applyUpgrade, upgradePool, weaponStats, fingerprint, createRun, running, EV } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { chestText, revealOver } from '../../web/js/chest.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { run, ticks, foeIndex, countEvents, sailToPort, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz;
const MAX = DATA.weapons.maxLevel;
const noGuns = s => { for (const g of s.guns) g.timer = 1e12; };
const still = d => { for (const k in d.foes) { d.foes[k].speedPxPerSec = 0; d.foes[k].hp = 1e9; } };
// Drop a chest right on the ship and run one tick, so it is collected and opens.
function openOne(s, x = 0, y = 0) {
  dropChest(s, s.ship.x + x, s.ship.y + y);
  step(s, IDLE);
}
// Sink a foe of this type at (x, y): its loot drops there.
function sink(s, type, x, y) {
  const uid = spawnFoe(s, type, x, y);
  s.foes.hp[foeIndex(s, uid)] = 0;
  step(s, IDLE);
}
const weaponUp = (s, id, to) => {
  if (!s.weapons.some(w => w.id === id)) assert.deepEqual(applyUpgrade(s, { kind: 'newWeapon', id }), { ok: true });
  while (s.weapons.find(w => w.id === id).level < to) assert.deepEqual(applyUpgrade(s, { kind: 'weaponLevel', id }), { ok: true });
};
const crewUp = (s, id) => assert.deepEqual(applyUpgrade(s, { kind: 'newCrew', id }), { ok: true });
// Every weapon and crew member at max level, slots full: an empty pool.
function maxOut(s) {
  s.weapons = Object.keys(s.data.weapons).filter(k => typeof s.data.weapons[k] === 'object').map(id => ({ id, level: MAX }));
  s.crew = Object.keys(s.data.crew).filter(k => typeof s.data.crew[k] === 'object').slice(0, s.data.slots.crew).map(id => ({ id, level: s.data.crew.maxLevel }));
}
const snap = s => JSON.stringify([s.weapons, s.crew, s.ship.hull, s.ship.gold, s.ship.maxHull, s.rerolls]);

test('FOE-5 (chest part) a sunk elite also drops a chest where it sank; other foes never do', () => {
  const s = run(d => { d.chest.driftPxPerSec = 0; }); // so it stays where it dropped
  noGuns(s);
  sink(s, 'raider', 200, 0);
  assert.equal(s.chests.n, 0, 'a raider drops no chest');
  const gems = s.gems.n;
  sink(s, 'seaSerpent', 200, 40);
  assert.ok(DATA.waves.leg1.elites.includes('seaSerpent') && DATA.foes.seaSerpent.elite);
  assert.equal(s.chests.n, 1, 'the elite drops a chest');
  assert.equal(s.gems.n, gems + 1, 'and its gem');
  assert.ok(Math.hypot(s.chests.x[0] - 200, s.chests.y[0] - 40) < 1, 'where it sank');
});

test('CHEST-1 a chest is collected like a gem (pickup radius, flies to the ship) and collecting it opens it', () => {
  const s = run(d => { d.chest.driftPxPerSec = 0; }); // CHEST-5 off: only the pickup radius moves it
  noGuns(s);
  const R = DATA.ship.pickupRadiusPx;
  dropChest(s, R + 30, 0);
  ticks(s, 10 * HZ);
  assert.equal(s.chests.n, 1, 'outside the pickup radius it stays put (nothing despawns)');
  assert.equal(s.mode, 'sea');
  assert.equal(s.chests.x[0], R + 30);
  s.chests.x[0] = R - 2; // now inside the radius
  let opened = -1;
  for (let i = 0; i < HZ && opened < 0; i++) { step(s, IDLE); if (s.mode === 'chest') opened = i; }
  assert.ok(opened > 0, 'it flew in and was collected on touch');
  assert.equal(s.chests.n, 0);
  assert.equal(s.reveals.length, 1, 'collecting it opened it');
});

test('CHEST-2 the normal reward is one upgrade drawn from the level-up pool (loot stream), applied at once', () => {
  const s = run();
  noGuns(s);
  const pool = upgradePool(s).map(p => JSON.stringify(p.item));
  const sea = s.rng.sea.s, loot = s.rng.loot.s;
  const twin = run();
  noGuns(twin);
  openOne(s);
  openOne(twin);
  const r = s.reveals[0];
  assert.equal(r.kind, 'upgrade');
  const { tier, ...item } = r.item; assert.ok(pool.includes(JSON.stringify(item)), 'the item comes from the pool'); // its tier: RAR-3
  assert.notEqual(s.rng.loot.s, loot, 'drawn from the loot stream');
  assert.equal(s.rng.sea.s, sea, 'not from the sea stream');
  assert.deepEqual(twin.reveals[0], r, 'same seed, same reward');
  // Applied: exactly that item.
  const owned = r.item.kind.includes('Weapon') ? s.weapons : s.crew;
  assert.equal(owned.find(o => o.id === r.item.id).level, r.item.level);
  // Weighted like the cards (LVL-4): the owned Deck Cannons (weight × ownedWeightMult) comes up more often than any single new item.
  const tally = {};
  for (let seed = 1; seed <= 600; seed++) {
    const t = createRun(DATA, { seed, waves: false });
    noGuns(t);
    openOne(t);
    const k = `${t.reveals[0].item.kind}:${t.reveals[0].item.id}`;
    tally[k] = (tally[k] || 0) + 1;
  }
  const total = upgradePool(run()).reduce((a, p) => a + p.weight, 0);
  const want = 600 * DATA.weapons.deckCannons.weight * DATA.levelUp.ownedWeightMult / total;
  assert.ok(Math.abs(tally['weaponLevel:deckCannons'] - want) < 4 * Math.sqrt(want), `owned item drawn ${tally['weaponLevel:deckCannons']} times, about ${want.toFixed(0)} expected`);
});

test('CHEST-2 an empty pool gives chest.fallbackGold gold instead', () => {
  assert.equal(DATA.chest.fallbackGold, 25);
  const s = run();
  noGuns(s);
  maxOut(s);
  assert.equal(upgradePool(s).length, 0);
  openOne(s);
  assert.equal(s.ship.gold, 25);
  assert.deepEqual(s.reveals[0], { id: 1, kind: 'gold', gold: 25 });
});

test('CHEST-3 the reward is decided and applied the moment the chest opens; one tap (one command) ends the reveal', () => {
  const s = run();
  noGuns(s);
  const before = snap(s);
  openOne(s);
  assert.equal(s.mode, 'chest');
  const during = snap(s);
  assert.notEqual(during, before, 'already applied while the reveal shows');
  assert.ok(s.reveals[0].item, 'and already decided');
  assert.deepEqual(command(s, 'closeChest'), { ok: true });
  assert.equal(s.mode, 'sea', 'one command ends it');
  assert.equal(snap(s), during, 'closing it changes nothing else');
  assert.deepEqual(command(s, 'closeChest'), { error: 'no chest open' });
  // The words on the reveal screen.
  const t = chestText(DATA, { kind: 'gold', gold: 25 });
  assert.match(t.body, /25 gold/);
  const e = chestText(DATA, { kind: 'evolution', from: 'deckCannons', crew: 'masterGunner', becomes: 'thunderBattery' });
  assert.equal(e.title, DATA.evo.thunderBattery.name);
  assert.match(e.body, /Deck Cannons/);
  assert.equal(chestText(DATA, { kind: 'upgrade', item: { kind: 'newWeapon', id: 'mortar', level: 1 } }).title, 'Mortar');
  // The screen: the reveal ends on its own after chest.revealSec, or at once with a tap (flow).
  assert.equal(revealOver(10, 10 + DATA.chest.revealSec - 0.01, DATA.chest.revealSec), false);
  assert.equal(revealOver(10, 10 + DATA.chest.revealSec, DATA.chest.revealSec), true);
  const f = createFlow();
  flowEvent(f, 'start');
  assert.equal(flowEvent(f, 'chest'), 'chest');
  assert.equal(flowEvent(f, 'chestClosed'), 'play', 'one tap: back to sea');
});

test('CHEST-4 MOVE-10 RUN-3 (chest part) play stays paused, and the leg timer stopped, until the reveal ends or is skipped', () => {
  const s = run();
  noGuns(s);
  openOne(s);
  assert.equal(s.mode, 'chest');
  assert.ok(running(s), 'the run is still on');
  const t = s.tick, lt = s.legTick, fp = fingerprint(s);
  for (let i = 0; i < 60; i++) step(s, { mx: 1, my: 0 });
  assert.equal(s.tick, t, 'no ticks during the reveal');
  assert.equal(s.legTick, lt, 'the leg timer stops');
  assert.equal(fingerprint(s), fp, 'nothing moves');
  step(s, { cmd: 'closeChest' });
  assert.equal(s.tick, t + 1, 'closing it lets play go on');
  // The screen flow: no ticks in the reveal; the pause key does nothing there; turning the phone returns to it.
  const f = createFlow();
  flowEvent(f, 'start');
  flowEvent(f, 'chest');
  assert.equal(canTick(f), false);
  assert.equal(flowEvent(f, 'pauseKey'), 'chest');
  flowEvent(f, 'portrait');
  assert.equal(flowEvent(f, 'landscape'), 'chest');
});

test('CHEST-4 several chests queue and reveal one after another; a level-up the same tick opens after them', () => {
  const s = run();
  noGuns(s);
  dropChest(s, 0, 0);
  dropChest(s, 1, 0);
  dropGem(s, 0, 0, xpToNext(s.data, 1));
  step(s, IDLE);
  assert.equal(s.mode, 'chest');
  assert.equal(s.reveals.length, 2);
  assert.deepEqual(s.reveals.map(r => r.id), [1, 2]);
  command(s, 'closeChest');
  assert.equal(s.mode, 'chest', 'the second reveal');
  command(s, 'closeChest');
  assert.equal(s.mode, 'levelUp', 'then the level-up picker');
  command(s, 'pick', 0);
  assert.equal(s.mode, 'sea');
});

test('CHEST-5 a chest drifts straight toward the ship at chest.driftPxPerSec until CHEST-1 picks it up; at 0 it stays', () => {
  const R = DATA.ship.pickupRadiusPx;
  for (const v of new Set([0, 40, DATA.chest.driftPxPerSec])) {
    const s = run(d => { d.chest.driftPxPerSec = v; });
    noGuns(s);
    const far = 3 * v + 200, x0 = far * 0.6, y0 = -far * 0.8;
    dropChest(s, x0, y0);
    const loot = s.rng.loot.s, sea = s.rng.sea.s;
    ticks(s, 3 * HZ);
    const k = (far - 3 * v) / far;
    assert.ok(Math.abs(s.chests.x[0] - x0 * k) < 1e-6 && Math.abs(s.chests.y[0] - y0 * k) < 1e-6, `${v} px a second, in a straight line`);
    assert.deepEqual([s.rng.loot.s, s.rng.sea.s], [loot, sea], 'nothing drawn');
    if (!v) continue;
    // It turns with the ship.
    s.ship.x = s.chests.x[0]; s.ship.y = 1000;
    const x = s.chests.x[0], y = s.chests.y[0];
    step(s, IDLE);
    assert.ok(Math.abs(s.chests.x[0] - x) < 1e-6 && Math.abs(s.chests.y[0] - y - v / HZ) < 1e-6);
    // Only play ticks count.
    s.mode = 'levelUp'; ticks(s, 30); s.mode = 'sea';
    assert.ok(Math.abs(s.chests.y[0] - y - v / HZ) < 1e-6, 'still in a picker');
    // Inside the pickup radius CHEST-1 takes over, and it opens.
    s.chests.x[0] = s.ship.x + R + 5; s.chests.y[0] = s.ship.y;
    let n = 0;
    while (s.mode === 'sea' && n < 5 * HZ) { step(s, IDLE); n++; }
    assert.equal(s.mode, 'chest');
    assert.ok(n > 5 / v * HZ - 2 && n < 5 / v * HZ + HZ / 2, `${n} ticks`);
  }
});

test('CHEST-5 it drifts in every phase: waves, the storm and the boss fight', () => {
  for (const phase of ['waves', 'storm', 'boss']) {
    const s = run(d => { still(d); d.chest.driftPxPerSec = 40; d.boss.introSec = 1e9; }, { leg: phase === 'boss' ? 3 : 1, god: true });
    noGuns(s);
    if (phase !== 'waves') s.legTick = legSec(DATA, s.leg) * HZ - 1;
    step(s, IDLE);
    assert.equal(s.phase, phase);
    if (s.storm) s.storm.wall = -1e6;
    dropChest(s, s.ship.x + 600, s.ship.y);
    ticks(s, HZ);
    const d = Math.hypot(s.chests.x[0] - s.ship.x, s.chests.y[0] - s.ship.y);
    assert.equal(s.chests.pull[0], 0);
    assert.ok(Math.abs(d - 560) < 1e-6, `${phase}: ${d}`);
  }
});

test('STORM-2 CHEST-4 with storm.pullsChests true chests fly in at storm start too, and several arriving together open one after another; false leaves them', () => {
  for (const pulls of [false, true]) {
    const s = run(d => { still(d); d.storm.pullsChests = pulls; d.chest.driftPxPerSec = 0; });
    noGuns(s);
    dropChest(s, 500, 0); dropChest(s, -500, 0); dropChest(s, 0, 500);
    s.legTick = legSec(DATA, s.leg) * HZ - 1;
    step(s, IDLE);
    assert.equal(s.phase, 'storm');
    s.storm.wall = -1e6;
    assert.deepEqual([...s.chests.pull.subarray(0, 3)], pulls ? [1, 1, 1] : [0, 0, 0]);
    dropChest(s, 0, -900); // dropped after the storm began: it stays (STORM-2 is only the start)
    ticks(s, 3 * HZ);
    if (!pulls) { assert.equal(s.chests.n, 4); assert.equal(s.mode, 'sea'); continue; }
    assert.equal(s.chests.n, 1);
    assert.equal(s.mode, 'chest');
    assert.deepEqual(s.reveals.map(r => r.id), [1, 2, 3], 'three waiting');
    const t = s.tick;
    for (const left of [2, 1, 0]) { assert.deepEqual(command(s, 'closeChest'), { ok: true }); assert.equal(s.reveals.length, left); assert.equal(s.mode, left ? 'chest' : 'sea'); }
    assert.equal(s.tick, t);
  }
  // Reaching the buoy the same tick: the reveals first, then port.
  const s = run(d => { still(d); d.storm.pullsChests = true; });
  noGuns(s);
  dropChest(s, 900, 0);
  s.legTick = legSec(DATA, s.leg) * HZ - 1;
  step(s, IDLE);
  s.ship.x = s.storm.bx; s.ship.y = s.storm.by;
  s.chests.x[0] = s.ship.x; s.chests.y[0] = s.ship.y;
  step(s, IDLE);
  assert.equal(s.mode, 'chest');
  command(s, 'closeChest');
  assert.equal(s.mode, 'port');
});

test('EVO-1 CHEST-5 STORM-2 with 6, 40 and true, whole bot runs repeat tick for tick and never get stuck', () => {
  let opened = 0;
  const play = seed => {
    const s = run(d => { d.evo.weaponLevel = 6; d.chest.driftPxPerSec = DATA.chest.driftPxPerSec; d.storm.pullsChests = true; d.leg.durationSec = 60; d.boss.hp = 800; for (const l of [1, 2, 3]) d.waves[`leg${l}`].elitesAtSec = [10, 25, 55]; d.foes.seaSerpent.hp = 60; }, { seed, waves: true, god: true });
    const prints = [];
    for (let i = 0; i < 100000 && running(s); i++) { step(s, botInput(s)); s.ev.n = 0; prints.push(fingerprint(s)); }
    assert.equal(s.ending, 'victory');
    opened += s.chestsOpened;
    return prints;
  };
  for (const seed of [1, 2]) assert.deepEqual(play(seed), play(seed));
  assert.ok(opened > 0, 'with chests in them');
});

test('LVL-10 (chest part) chest upgrades follow the card rules: slots, max levels and banished items', () => {
  const slim = d => { d.slots.weapons = 1; d.slots.crew = 1; };
  const s = run(slim);
  noGuns(s);
  weaponUp(s, 'deckCannons', MAX - 1);
  crewUp(s, 'lookout');
  s.crew[0].level = DATA.crew.maxLevel;
  openOne(s);
  const { tier, ...only } = s.reveals[0].item; assert.ok(tier >= 1, 'RAR-3');
  assert.deepEqual(only, { kind: 'weaponLevel', id: 'deckCannons', level: MAX }, 'full slots: no new weapon or crew; the only item left');
  command(s, 'closeChest');
  openOne(s);
  assert.equal(s.reveals[0].kind, 'gold', 'everything at max: the pool is empty');
  // A banished item never comes from a chest.
  const b = run(slim);
  noGuns(b);
  weaponUp(b, 'deckCannons', MAX - 1);
  crewUp(b, 'lookout');
  b.crew[0].level = DATA.crew.maxLevel;
  b.banished.push('deckCannons');
  openOne(b);
  assert.equal(b.reveals[0].kind, 'gold');
  assert.equal(b.weapons[0].level, MAX - 1);
});

// --- Evolutions ---------------------------------------------------------------

// A run on `leg` holding a full Deck Cannons + Master Gunner recipe.
function cannonRecipe(leg, patch) {
  const s = run(patch, { leg });
  noGuns(s);
  weaponUp(s, 'deckCannons', MAX);
  crewUp(s, 'masterGunner');
  return s;
}

test('EVO-1 a recipe is a weapon at evo.weaponLevel (here the max level) plus its paired crew member at any level', () => {
  assert.deepEqual(DATA.evo.recipes.slice(0, 2), [ // the seven after them: evos.test.js
    { weapon: 'deckCannons', crew: 'masterGunner', becomes: 'thunderBattery' },
    { weapon: 'powderKegs', crew: 'powderMonkey', becomes: 'blackpowderWake' },
  ]);
  // One level short: a normal reward.
  const atMax = d => { d.evo.weaponLevel = MAX; };
  const short = run(atMax, { leg: 2 });
  noGuns(short);
  weaponUp(short, 'deckCannons', MAX - 1);
  crewUp(short, 'masterGunner');
  openOne(short);
  assert.equal(short.reveals[0].kind, 'upgrade');
  // Max level but no crew member: a normal reward.
  const alone = run(atMax, { leg: 2 });
  noGuns(alone);
  weaponUp(alone, 'deckCannons', MAX);
  openOne(alone);
  assert.equal(alone.reveals[0].kind, 'upgrade');
  // Max level and the crew member at level 1: the evolution.
  const s = cannonRecipe(2, atMax);
  openOne(s);
  assert.deepEqual(s.reveals[0], { id: 1, kind: 'evolution', from: 'deckCannons', crew: 'masterGunner', becomes: 'thunderBattery' });
});

test('EVO-1 evo.weaponLevel (the data\'s, 6 and the max level) is the weapon level a recipe needs; crew at any level', () => {
  for (const need of new Set([DATA.evo.weaponLevel, 6, MAX])) for (const r of DATA.evo.recipes) for (let level = need - 1; level <= MAX; level++) {
    const s = run(d => { still(d); d.evo.weaponLevel = need; }, { leg: 2, weapons: [{ id: r.weapon, level }], crew: [{ id: r.crew, level: 1 }] });
    noGuns(s);
    assert.deepEqual(s.known, [r.becomes], 'EVO-7: known at any level');
    const ready = level >= need, loot = s.rng.loot.s;
    assert.equal(readyRecipe(s)?.becomes, ready ? r.becomes : undefined, `needs ${need}, at ${level}`);
    openOne(s);
    assert.equal(s.reveals[0].kind, ready ? 'evolution' : 'upgrade');
    if (!ready) continue;
    assert.equal(s.rng.loot.s, loot, 'nothing drawn');
    assert.match(chestText(s.data, s.reveals[0]).body, new RegExp(DATA.crew[r.crew].name));
    // The level-8 stats plus its change, whatever level it evolved at.
    const want = run(still, { weapons: [{ id: r.becomes, from: r.weapon }], crew: [{ id: r.crew, level: 1 }] }).guns[0];
    for (const k of Object.keys(want).filter(k => !['timer', 'timerB', 'angle', 'gatherIn'].includes(k))) assert.deepEqual(s.guns[0][k], want[k], `${r.becomes} ${k}`);
    // EVO-3: no level-up for it or its base weapon, on cards or in the shop.
    assert.ok(!upgradePool(s).some(p => [r.weapon, r.becomes].includes(p.item.id)));
    assert.ok(applyUpgrade(s, { kind: 'weaponLevel', id: r.weapon }).error);
    assert.ok(applyUpgrade(s, { kind: 'weaponLevel', id: r.becomes }).error);
    assert.deepEqual(s.known, [r.becomes]);
    command(s, 'closeChest');
    for (const g of s.guns) g.timer = 0;
    spawnFoe(s, 'crab', 60, 0);
    ticks(s, 3 * HZ); // and it fights on
    assert.equal(s.mode, 'sea');
  }
  // One chest raises the weapon to the level needed, the next one that same tick evolves it.
  const s = run(d => { d.evo.weaponLevel = 6; d.slots.weapons = 1; d.slots.crew = 1; }, { leg: 2, weapons: [{ id: 'deckCannons', level: 5 }], crew: [{ id: 'masterGunner', level: DATA.crew.maxLevel }] });
  noGuns(s);
  dropChest(s, 0, 0); dropChest(s, 1, 0);
  step(s, IDLE);
  assert.deepEqual(s.reveals.map(x => x.kind), ['upgrade', 'evolution']);
});

test('EVO-2 an evolution happens only from a chest on leg evo.minLeg or later, in place of the normal reward', () => {
  assert.equal(DATA.evo.minLeg, 2);
  const one = cannonRecipe(1);
  openOne(one);
  assert.equal(one.reveals[0].kind, 'upgrade', 'leg 1: the normal reward');
  assert.equal(one.weapons[0].id, 'deckCannons');
  for (const leg of [2, 3]) {
    const s = cannonRecipe(leg);
    const loot = s.rng.loot.s, crew = JSON.stringify(s.crew);
    openOne(s);
    assert.equal(s.reveals[0].kind, 'evolution', `leg ${leg}`);
    assert.equal(s.weapons[0].id, 'thunderBattery');
    assert.equal(JSON.stringify(s.crew), crew, 'instead of the normal reward, not as well');
    assert.equal(s.rng.loot.s, loot, 'no normal reward drawn');
  }
  // Without a chest, holding the recipe never evolves.
  const s = cannonRecipe(2);
  ticks(s, 5 * HZ);
  assert.equal(s.weapons[0].id, 'deckCannons');
});

test('EVO-3 the evolved weapon takes its base weapon\'s slot, has no levels, and is never offered again', () => {
  const s = run(null, { leg: 2 });
  noGuns(s);
  weaponUp(s, 'mortar', 1);
  // Put the cannons in the second slot.
  s.weapons.reverse();
  weaponUp(s, 'deckCannons', MAX);
  crewUp(s, 'masterGunner');
  assert.deepEqual(s.weapons.map(w => w.id), ['mortar', 'deckCannons']);
  openOne(s);
  assert.deepEqual(s.weapons.map(w => w.id), ['mortar', 'thunderBattery'], 'same slot');
  assert.equal(s.weapons[1].level, undefined, 'no levels');
  assert.equal(s.weapons.length, 2);
  const pool = upgradePool(s).map(p => p.item.id);
  assert.ok(!pool.includes('thunderBattery') && !pool.includes('deckCannons'), 'not in the pool, even with free slots');
  assert.ok(applyUpgrade(s, { kind: 'newWeapon', id: 'deckCannons' }).error);
  assert.ok(applyUpgrade(s, { kind: 'weaponLevel', id: 'deckCannons' }).error);
  assert.ok(applyUpgrade(s, { kind: 'weaponLevel', id: 'thunderBattery' }).error);
  assert.ok(applyUpgrade(s, { kind: 'newWeapon', id: 'thunderBattery' }).error);
});

test('EVO-4 with several recipes ready, one chest evolves only the first in data order', () => {
  const s = cannonRecipe(2);
  weaponUp(s, 'powderKegs', MAX);
  crewUp(s, 'powderMonkey');
  openOne(s);
  assert.equal(s.reveals[0].becomes, 'thunderBattery');
  assert.ok(s.weapons.some(w => w.id === 'powderKegs'), 'the kegs wait');
  command(s, 'closeChest');
  openOne(s);
  assert.equal(s.reveals[0].becomes, 'blackpowderWake', 'the next chest evolves the next one');
  assert.deepEqual(s.weapons.map(w => w.id), ['thunderBattery', 'blackpowderWake']);
});

test('EVO-5 Thunder Battery: Deck Cannons\' level-8 stats plus extra shots, and a ring of balls every 4th volley', () => {
  const TB = { extraShots: 2, ringEvery: 4, ringShots: 12 }; // its own numbers; project.test.js checks the real ones
  const s = cannonRecipe(2, d => { still(d); Object.assign(d.evo.thunderBattery, TB); });
  openOne(s);
  command(s, 'closeChest');
  const g = s.guns.find(x => x.id === 'thunderBattery');
  const L8 = weaponStats(DATA, 'deckCannons', MAX);
  for (const k of ['damage', 'cooldownSec', 'rangePx', 'shotSpeedPxPerSec', 'pierce']) assert.equal(g[k], L8[k], k);
  assert.equal(g.shots, L8.shots + 2);
  // A foe in range: count the balls in each volley.
  spawnFoe(s, 'crab', 60, 0);
  g.timer = 0;
  const volleys = [];
  let ringAngles = null;
  for (let i = 0; i < 10 * HZ && volleys.length < 8; i++) {
    s.ev.n = 0;
    step(s, IDLE);
    const n = countEvents(s, EV.FIRE);
    if (n) {
      volleys.push(n);
      if (volleys.length === 4) {
        ringAngles = [];
        for (let k = 0; k < s.ev.n; k++) if (s.ev.type[k] === EV.FIRE) ringAngles.push(s.ev.v[k]);
        ringAngles = ringAngles.slice(g.shots);
      }
    }
  }
  const v = g.shots, r = g.shots + TB.ringShots;
  assert.deepEqual(volleys, [v, v, v, r, v, v, v, r]);
  // Evenly spaced around the ship.
  const step12 = 2 * Math.PI / TB.ringShots;
  for (let k = 1; k < ringAngles.length; k++) {
    let d = ringAngles[k] - ringAngles[k - 1];
    while (d < 0) d += 2 * Math.PI;
    assert.ok(Math.abs(d - step12) < 1e-4, `ring gap ${d}`);
  }
});

test('GUN-S3 (sides) with side cannons, Thunder Battery\'s ring still fires all around every 4th volley', () => {
  const s = cannonRecipe(2, d => { still(d); d.gun.mode = 'sides'; });
  openOne(s);
  command(s, 'closeChest');
  const g = s.guns.find(x => x.id === 'thunderBattery');
  spawnFoe(s, 'crab', 0, 60); // starboard only (heading 0: starboard is +y)
  g.timer = 0; g.timerB = 0;
  const volleys = [];
  for (let i = 0; i < 10 * HZ && volleys.length < 4; i++) {
    s.ev.n = 0;
    step(s, IDLE);
    const n = countEvents(s, EV.FIRE);
    if (n) volleys.push(n);
  }
  assert.deepEqual(volleys, [g.shots, g.shots, g.shots, g.shots + DATA.evo.thunderBattery.ringShots]);
});

// Put a keg straight into the pool (as dropKegs would), for chain tests.
function keg(s, x, y, age, chain) {
  const kg = s.kegs, i = kg.n++;
  kg.x[i] = x; kg.y[i] = y; kg.age[i] = age; kg.arm[i] = 0.3; kg.fuse[i] = 2; kg.r[i] = 3;
  kg.dmg[i] = 10; kg.blast[i] = 5; kg.chain[i] = chain;
}

test('EVO-6 Blackpowder Wake: Powder Kegs\' level-8 stats with half the cooldown; an exploding keg sets off every keg within chainPx', () => {
  const BW = DATA.evo.blackpowderWake;
  assert.deepEqual([BW.cooldownMult, BW.chainPx], [0.5, 40]);
  const s = run(null, { leg: 2 });
  weaponUp(s, 'powderKegs', MAX);
  crewUp(s, 'powderMonkey');
  noGuns(s); // the plain kegs hold fire, so only the Wake's kegs are afloat below
  openOne(s);
  command(s, 'closeChest');
  assert.equal(s.weapons[1].id, 'blackpowderWake');
  const g = s.guns.find(x => x.id === 'blackpowderWake');
  const L8 = weaponStats(DATA, 'powderKegs', MAX);
  for (const k of ['damage', 'count', 'blastPx', 'armSec', 'fuseSec']) assert.equal(g[k], L8[k], k);
  assert.ok(Math.abs(g.cooldownSec - L8.cooldownSec * 0.5) < 1e-9);
  assert.equal(g.chainPx, 40);
  // Its kegs carry the chain distance.
  g.timer = 0;
  step(s, IDLE);
  assert.equal(s.kegs.n, g.count);
  for (let i = 0; i < s.kegs.n; i++) assert.equal(s.kegs.chain[i], 40);
  // A chain: A blows (fuse out), B is 30 px from A, C 30 px from B (60 from A), D far away.
  const c = run();
  noGuns(c);
  keg(c, 100, 100, 2, 40); // A: fuse ends this tick
  keg(c, 130, 100, 0, 40); // B: not even armed
  keg(c, 160, 100, 0, 40); // C
  keg(c, 300, 100, 0, 40); // D
  c.ev.n = 0;
  step(c, IDLE);
  assert.equal(countEvents(c, EV.BLAST), 3, 'A sets off B, and B sets off C');
  assert.equal(c.kegs.n, 1);
  assert.equal(c.kegs.x[0], 300, 'D is too far');
  // Plain Powder Kegs don't chain.
  const p = run();
  noGuns(p);
  keg(p, 100, 100, 2, 0);
  keg(p, 110, 100, 0, 0);
  p.ev.n = 0;
  step(p, IDLE);
  assert.equal(countEvents(p, EV.BLAST), 1);
});

test('EVO-7 holding both halves of a recipe (any levels) marks it known; it stays known after evolving', () => {
  const s = run(null, { leg: 2 });
  noGuns(s);
  assert.deepEqual(s.known, []);
  crewUp(s, 'masterGunner');
  assert.deepEqual(s.known, ['thunderBattery'], 'Deck Cannons level 1 + Master Gunner level 1');
  crewUp(s, 'powderMonkey');
  assert.deepEqual(s.known, ['thunderBattery'], 'Powder Monkey alone is half a recipe');
  weaponUp(s, 'powderKegs', 1);
  assert.deepEqual(s.known, ['thunderBattery', 'blackpowderWake']);
  weaponUp(s, 'deckCannons', MAX);
  openOne(s);
  assert.equal(s.weapons[0].id, 'thunderBattery');
  assert.deepEqual(s.known, ['thunderBattery', 'blackpowderWake']);
});

test('bot: closes a chest reveal at once, the same way every time', () => {
  const s = run();
  noGuns(s);
  openOne(s);
  assert.deepEqual(botInput(s).cmd, 'closeChest');
  const play = seed => {
    const r = createRun(DATA, { seed, leg: 2, god: true });
    // A full recipe and an elite chest on the sea near the start, so the bot meets both.
    weaponUp(r, 'deckCannons', MAX);
    crewUp(r, 'masterGunner');
    dropChest(r, 20, 0);
    let opened = 0;
    while (r.legTick < 30 * HZ) { if (r.mode === 'chest') opened++; step(r, botInput(r)); r.ev.n = 0; }
    return [fingerprint(r), opened, r.weapons[0].id];
  };
  const a = play(5), b = play(5);
  assert.deepEqual(a, b);
  assert.equal(a[1], 1, 'the reveal was shown once and closed');
  assert.equal(a[2], 'thunderBattery');
});

test('CHEST-5 data check: a chest drifts faster than any hull can sail with every speed upgrade, ship level and fitting', () => {
  const pct = DATA.crew.sailmaker.speedPct * DATA.crew.maxLevel + DATA.meta.shipyard.sailCloth.speedPct * DATA.meta.shipyard.sailCloth.maxRanks
    + DATA.hullLevels.gives.reduce((a, g) => a + (g.speedPct || 0), 0) + Object.values(DATA.fittings.parts).reduce((a, p) => a + (p.gives.speedPct || 0), 0);
  for (const [id, h] of Object.entries(DATA.hulls)) assert.ok(DATA.chest.driftPxPerSec > h.speedPxPerSec * (1 + pct / 100), id);
});
