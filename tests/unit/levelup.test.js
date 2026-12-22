// XP-5, XP-6 and the level-up picker (LVL-1 to LVL-9).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, command, dropGem, xpToNext, upgradePool, fingerprint, createRun } from '../../web/engine/sim.js';
import { botInput, botPick } from '../../web/engine/bot.js';
import { createLock, lockOpen, lockAllows, keyCard } from '../../web/js/picker.js';
import { run, ticks, IDLE } from './helpers.js';

const LU = DATA.levelUp;
const noGuns = s => { s.guns[0].timer = 1e12; };
// Give the ship enough XP for `n` level-ups and run one tick, so the picker opens.
function levelUp(s, n = 1) {
  let xp = 0;
  for (let k = 0; k < n; k++) xp += xpToNext(s.data, s.ship.level + k);
  dropGem(s, 0, 0, xp);
  step(s, IDLE);
}
const isFill = c => c.kind === 'patchHull' || c.kind === 'goldPouch';
const key = c => `${c.kind}:${c.id || ''}`;
// Every weapon and crew member at max level, slots full: an empty pool.
function maxOut(s) {
  s.weapons = Object.keys(s.data.weapons).filter(k => typeof s.data.weapons[k] === 'object').map(id => ({ id, level: s.data.weapons.maxLevel }));
  s.crew = Object.keys(s.data.crew).filter(k => typeof s.data.crew[k] === 'object').slice(0, s.data.slots.crew).map(id => ({ id, level: s.data.crew.maxLevel }));
}

test('XP-5 (picker part) a level-up opens the picker; several queue and open one after another, then play goes on', () => {
  const s = run();
  noGuns(s);
  levelUp(s, 2);
  assert.equal(s.ship.level, 3);
  assert.equal(s.mode, 'levelUp');
  assert.equal(s.pendingLevels, 2, 'two level-ups waiting, one shown');
  const first = s.picker.id;
  assert.deepEqual(command(s, 'pick', 0), { ok: true });
  assert.equal(s.mode, 'levelUp', 'the second picker opens');
  assert.notEqual(s.picker.id, first);
  assert.equal(s.pendingLevels, 1);
  command(s, 'pick', 0);
  assert.equal(s.mode, 'sea');
  assert.equal(s.pendingLevels, 0);
  assert.equal(s.picker, null);
  const t = s.tick;
  step(s, IDLE);
  assert.equal(s.tick, t + 1, 'ticks again');
});

test('XP-6 there is no level cap: a maxed-out ship keeps levelling and gets fill-in cards', () => {
  const s = run();
  noGuns(s);
  maxOut(s);
  s.ship.level = 200;
  s.ship.xpNext = xpToNext(s.data, 200);
  assert.ok(Number.isFinite(s.ship.xpNext) && s.ship.xpNext > 0);
  levelUp(s, 3);
  assert.equal(s.ship.level, 203);
  for (let k = 0; k < 3; k++) {
    assert.equal(s.mode, 'levelUp');
    assert.equal(s.picker.cards.length, LU.cards);
    assert.ok(s.picker.cards.every(isFill));
    command(s, 'pick', 0);
  }
  assert.equal(s.mode, 'sea');
});

test('LVL-1 a level-up pauses play and opens the picker; taps and keys are ignored for levelUp.inputLockSec', () => {
  const s = run();
  noGuns(s);
  levelUp(s);
  assert.equal(s.mode, 'levelUp');
  const t = s.tick, lt = s.legTick, fp = fingerprint(s);
  for (let i = 0; i < 30; i++) step(s, { mx: 1, my: 0 });
  assert.equal(s.tick, t, 'no ticks in the picker');
  assert.equal(s.legTick, lt, 'the leg timer stops (RUN-3)');
  assert.equal(fingerprint(s), fp, 'nothing moves');
  // The lock is in real time on the browser side (no ticks run in the picker).
  assert.equal(LU.inputLockSec, 0.4);
  const lock = createLock(LU.inputLockSec);
  lockOpen(lock, 10);
  assert.equal(lockAllows(lock, 10), false);
  assert.equal(lockAllows(lock, 10.39), false);
  assert.equal(lockAllows(lock, 10.4), true);
  assert.equal(lockAllows(lock, 12), true);
  lockOpen(lock, 20); // the next queued picker locks again
  assert.equal(lockAllows(lock, 20.1), false);
});

test('LVL-2 the picker always shows levelUp.cards cards, no more and no fewer', () => {
  assert.equal(LU.cards, 3);
  for (const setup of [s => s, maxOut, s => { maxOut(s); s.weapons[0].level = 1; }]) {
    const s = run();
    noGuns(s);
    setup(s);
    levelUp(s);
    assert.equal(s.picker.cards.length, LU.cards);
    command(s, 'reroll');
    assert.equal(s.picker.cards.length, LU.cards);
  }
  const t = run(d => { d.levelUp.cards = 4; });
  noGuns(t);
  levelUp(t);
  assert.equal(t.picker.cards.length, 4, 'from data');
});

test('LVL-3 the pool: new weapons while a slot is free, next levels below max, new crew while a slot is free; banished items left out', () => {
  const s = run();
  const ids = p => p.map(key).sort();
  const weapons = Object.keys(DATA.weapons).filter(k => typeof DATA.weapons[k] === 'object');
  const crew = Object.keys(DATA.crew).filter(k => typeof DATA.crew[k] === 'object');
  const start = upgradePool(s).map(x => x.item);
  assert.deepEqual(ids(start), [
    ...weapons.filter(w => w !== DATA.run.startWeapon).map(w => `newWeapon:${w}`),
    `weaponLevel:${DATA.run.startWeapon}`,
    ...crew.map(c => `newCrew:${c}`),
  ].sort(), 'each unowned weapon and crew member is its own item');
  // Max level and owned crew.
  s.weapons[0].level = DATA.weapons.maxLevel;
  s.crew = [{ id: 'lookout', level: 2 }, { id: 'carpenter', level: DATA.crew.maxLevel }];
  const p = ids(upgradePool(s).map(x => x.item));
  assert.ok(!p.includes(`weaponLevel:${DATA.run.startWeapon}`), 'max level: no more levels');
  assert.ok(p.includes('crewLevel:lookout'));
  assert.ok(!p.includes('crewLevel:carpenter') && !p.includes('newCrew:carpenter'));
  assert.ok(!p.includes('newCrew:lookout'));
  // Full slots: no new weapons or crew.
  const t = run(d => { d.slots.weapons = 1; d.slots.crew = 2; });
  t.crew = [{ id: 'lookout', level: 1 }, { id: 'sailmaker', level: 1 }];
  const q = ids(upgradePool(t).map(x => x.item));
  assert.ok(!q.some(k => k.startsWith('newWeapon') || k.startsWith('newCrew')));
  assert.deepEqual(q, ['crewLevel:lookout', 'crewLevel:sailmaker', `weaponLevel:${DATA.run.startWeapon}`]);
  // Banished: gone, new or owned.
  const u = run();
  u.banished = ['mortar', DATA.run.startWeapon, 'lookout'];
  const r = ids(upgradePool(u).map(x => x.item));
  assert.ok(!r.some(k => k.endsWith(':mortar') || k.endsWith(`:${DATA.run.startWeapon}`) || k.endsWith(':lookout')));
});

test('LVL-4 cards are drawn with no repeats (loot stream), weight × levelUp.ownedWeightMult for owned things', () => {
  const s = run();
  s.crew = [{ id: 'lookout', level: 1 }];
  const pool = upgradePool(s);
  for (const { item, weight } of pool) {
    const base = (item.kind === 'newWeapon' || item.kind === 'weaponLevel' ? DATA.weapons : DATA.crew)[item.id].weight;
    const owned = item.kind === 'weaponLevel' || item.kind === 'crewLevel';
    assert.equal(weight, base * (owned ? LU.ownedWeightMult : 1), key(item));
  }
  // No repeats across many pickers, and only the loot stream moves.
  const t = run();
  noGuns(t);
  const sea = t.rng.sea.s, tav = t.rng.tavern.s;
  for (let k = 0; k < 40; k++) {
    levelUp(t);
    const keys = t.picker.cards.map(key);
    assert.equal(new Set(keys).size, keys.length, 'no repeats');
    command(t, 'skip');
  }
  assert.equal(t.rng.sea.s, sea);
  assert.equal(t.rng.tavern.s, tav);
  // Owned items come up about ownedWeightMult times as often as unowned ones (seeded, so exact each run).
  // Set to 1.5 here: with a bigger weight, three cards with no repeats pull the counts closer together.
  const counts = {};
  const u = run(d => { d.levelUp.ownedWeightMult = 1.5; }, { seed: 5 });
  noGuns(u);
  for (let k = 0; k < 3000; k++) {
    levelUp(u);
    for (const c of u.picker.cards) counts[key(c)] = (counts[key(c)] || 0) + 1;
    command(u, 'skip');
  }
  const owned = counts[`weaponLevel:${DATA.run.startWeapon}`], unowned = counts['newWeapon:mortar'];
  assert.ok(owned > unowned * 1.25 && owned < unowned * 1.75, `owned ${owned} vs unowned ${unowned}`);
  // Same seed, same cards.
  const a = run(null, { seed: 9 }), b = run(null, { seed: 9 });
  noGuns(a); noGuns(b); levelUp(a); levelUp(b);
  assert.deepEqual(a.picker.cards, b.picker.cards);
});

test('LVL-5 fill-in cards fill the gaps in order: Patch Hull, then Gold Pouch, repeating; never zero cards', () => {
  const s = run();
  noGuns(s);
  maxOut(s);
  levelUp(s);
  assert.deepEqual(s.picker.cards.map(c => c.kind), ['patchHull', 'goldPouch', 'patchHull']);
  s.ship.hull = 50;
  command(s, 'pick', 0);
  assert.equal(s.ship.hull, 50 + LU.patchHull);
  levelUp(s);
  const g = s.ship.gold;
  command(s, 'pick', 1);
  assert.equal(s.ship.gold, g + LU.goldPouch);
  levelUp(s);
  s.ship.hull = s.ship.maxHull - 5;
  command(s, 'pick', 0);
  assert.equal(s.ship.hull, s.ship.maxHull, 'never above max hull');
  // One real item left: it comes first, then the fill-ins.
  const t = run();
  noGuns(t);
  maxOut(t);
  t.weapons[0].level = 1;
  levelUp(t);
  assert.deepEqual(t.picker.cards.map(c => c.kind), ['weaponLevel', 'patchHull', 'goldPouch']);
  assert.deepEqual([LU.patchHull, LU.goldPouch], [20, 15]);
});

test('LVL-6 picking a card applies it and closes the picker; keys 1 to 3 pick cards', () => {
  const s = run();
  noGuns(s);
  levelUp(s);
  const card = s.picker.cards.find(c => c.kind === 'newWeapon') || s.picker.cards[0];
  const i = s.picker.cards.indexOf(card);
  command(s, 'pick', i);
  assert.equal(s.mode, 'sea');
  if (card.kind === 'newWeapon') assert.ok(s.weapons.some(w => w.id === card.id && w.level === 1));
  assert.ok(command(s, 'pick', 0).error, 'no picker open');
  // Bad card numbers are refused.
  levelUp(s);
  assert.ok(command(s, 'pick', 3).error);
  assert.ok(command(s, 'pick', -1).error);
  assert.equal(s.mode, 'levelUp');
  // Keys.
  assert.equal(keyCard('Digit1'), 0);
  assert.equal(keyCard('Digit2'), 1);
  assert.equal(keyCard('Digit3'), 2);
  assert.equal(keyCard('Numpad1'), 0);
  assert.equal(keyCard('Numpad3'), 2);
  assert.equal(keyCard('Digit4'), -1);
  assert.equal(keyCard('KeyA'), -1);
});

test('LVL-7 reroll redraws every card; levelUp.rerolls per run; off at 0; Lucky Doubloon adds crew.luckyDoubloon.rerollsPerLevel per level taken', () => {
  const s = run(null, { seed: 3 });
  noGuns(s);
  assert.equal(s.rerolls, LU.rerolls);
  assert.equal(LU.rerolls, 3);
  levelUp(s);
  let changed = 0;
  for (let k = 0; k < LU.rerolls; k++) {
    const before = s.picker.cards.map(key).join();
    const loot = s.rng.loot.s;
    assert.deepEqual(command(s, 'reroll'), { ok: true });
    assert.notEqual(s.rng.loot.s, loot, 'drawn again from the loot stream');
    if (s.picker.cards.map(key).join() !== before) changed++;
  }
  assert.ok(changed >= 1, 'the cards change');
  assert.equal(s.rerolls, 0);
  assert.ok(command(s, 'reroll').error, 'off at 0');
  assert.equal(s.mode, 'levelUp', 'still open');
  // Lucky Doubloon: +1 reroll each level taken, once.
  const t = run();
  noGuns(t);
  t.picker = { id: 99, cards: [{ kind: 'newCrew', id: 'luckyDoubloon', level: 1 }, { kind: 'patchHull' }, { kind: 'goldPouch' }] };
  t.mode = 'levelUp'; t.pendingLevels = 1;
  command(t, 'pick', 0);
  assert.equal(t.rerolls, LU.rerolls + DATA.crew.luckyDoubloon.rerollsPerLevel);
  t.picker = { id: 100, cards: [{ kind: 'crewLevel', id: 'luckyDoubloon', level: 2 }, { kind: 'patchHull' }, { kind: 'goldPouch' }] };
  t.mode = 'levelUp'; t.pendingLevels = 1;
  command(t, 'pick', 0);
  assert.equal(t.rerolls, LU.rerolls + 2 * DATA.crew.luckyDoubloon.rerollsPerLevel);
  ticks(t, 60);
  assert.equal(t.rerolls, LU.rerolls + 2, 'given once, not again later');
});

test('LVL-8 skip closes the picker with no upgrade and gives levelUp.skipGold gold; skips are unlimited', () => {
  const s = run();
  noGuns(s);
  for (let k = 0; k < 10; k++) {
    levelUp(s);
    const w = JSON.stringify(s.weapons), c = JSON.stringify(s.crew), hull = s.ship.hull, gold = s.ship.gold;
    assert.deepEqual(command(s, 'skip'), { ok: true });
    assert.equal(s.mode, 'sea');
    assert.equal(JSON.stringify(s.weapons), w);
    assert.equal(JSON.stringify(s.crew), c);
    assert.equal(s.ship.hull, hull);
    assert.equal(s.ship.gold, gold + LU.skipGold);
  }
  assert.equal(LU.skipGold, 5);
});

test('LVL-9 banish removes one shown card\'s item for the rest of the run and redraws only that card; levelUp.banishes per run; fill-ins can\'t be banished', () => {
  const s = run(null, { seed: 4 });
  noGuns(s);
  assert.equal(s.banishes, LU.banishes);
  assert.equal(LU.banishes, 1);
  levelUp(s);
  const before = s.picker.cards.map(key);
  const gone = s.picker.cards[1];
  assert.deepEqual(command(s, 'banish', 1), { ok: true });
  const after = s.picker.cards.map(key);
  assert.equal(after[0], before[0], 'other cards stay');
  assert.equal(after[2], before[2]);
  assert.notEqual(after[1], before[1], 'that card is redrawn');
  assert.equal(new Set(after).size, after.length, 'no repeats');
  assert.equal(s.banishes, 0);
  assert.ok(command(s, 'banish', 0).error, 'none left');
  assert.ok(s.banished.includes(gone.id));
  // Gone for the rest of the run.
  for (let k = 0; k < 60; k++) {
    command(s, 'skip');
    levelUp(s);
    assert.ok(!s.picker.cards.some(c => c.id === gone.id));
  }
  // Fill-in cards can't be banished.
  const t = run();
  noGuns(t);
  maxOut(t);
  levelUp(t);
  assert.ok(command(t, 'banish', 0).error);
  assert.equal(t.banishes, LU.banishes, 'not used up');
  // The last real item banished: a fill-in takes its place.
  const u = run();
  noGuns(u);
  maxOut(u);
  u.weapons[0].level = 1;
  levelUp(u);
  command(u, 'banish', 0);
  // The other two stay (Patch Hull, Gold Pouch); the new card is the next fill-in in order.
  assert.deepEqual(u.picker.cards.map(c => c.kind), ['patchHull', 'patchHull', 'goldPouch']);
  assert.equal(u.picker.cards.length, LU.cards);
});

test('RUN-2 (picker part) a new run starts with the per-run stock of rerolls and banishes and nothing banished', () => {
  const s = run();
  assert.equal(s.rerolls, LU.rerolls);
  assert.equal(s.banishes, LU.banishes);
  assert.deepEqual(s.banished, []);
  assert.equal(s.picker, null);
});

test('the bot picks a card in the picker, deterministically from the seed, without touching the game\'s random streams', () => {
  const s = createRun(DATA, { seed: 77, waves: false });
  noGuns(s);
  levelUp(s);
  const loot = s.rng.loot.s, sea = s.rng.sea.s;
  const a = botPick(s), b = botPick(s);
  assert.deepEqual(a, b);
  assert.equal(a.cmd, 'pick');
  assert.ok(a.arg >= 0 && a.arg < s.picker.cards.length);
  assert.equal(s.rng.loot.s, loot);
  assert.equal(s.rng.sea.s, sea);
  const input = botInput(s);
  assert.equal(input.cmd, 'pick', 'botInput carries the pick, so step() closes the picker');
  step(s, input);
  assert.equal(s.mode, 'sea');
});

test('MOVE-10 (picker part) no ticks run in the picker: the screen flow stops the clock until the picker closes', async () => {
  const { createFlow, flowEvent, canTick } = await import('../../web/js/flow.js');
  const f = createFlow();
  flowEvent(f, 'start');
  assert.equal(flowEvent(f, 'levelUp'), 'levelUp');
  assert.equal(canTick(f), false);
  assert.equal(flowEvent(f, 'pauseKey'), 'levelUp', 'the pause key does nothing in the picker');
  assert.equal(flowEvent(f, 'hidden'), 'levelUp', 'losing focus keeps the picker');
  flowEvent(f, 'portrait');
  assert.equal(f.mode, 'rotate');
  assert.equal(flowEvent(f, 'landscape'), 'levelUp', 'turning back shows the picker again');
  assert.equal(flowEvent(f, 'picked'), 'play');
  assert.equal(canTick(f), true);
});
