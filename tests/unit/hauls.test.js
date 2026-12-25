// Chests with 3 or 5 prizes (CHEST-6, CHEST-7) and Salvage Hauls (HAUL rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, upgradePool, drawItems } from '../../web/engine/sim.js';
import { chestHead, revealFor } from '../../web/js/chest.js';
import { salvageAll, salvaged, buySalvage, looksOf, isBadgeLook } from '../../web/js/badges.js';
import { haul, changeShips, emptySave, loadSave, bankDoubloons, migrateSave } from '../../web/js/save.js';
import { setBadgeLook } from '../../web/js/looks.js';
import { haulWords, haulMessage, askWords, shipsMessage } from '../../web/js/ships.js';
import { PATTERNS } from '../../web/js/patterns.js';
import * as FLAGS from '../../web/art/sprites/flags.js';

const only = n => { const d = structuredClone(DATA); d.chest.prizeWeights = { [n]: 100 }; return d; };
const run = (d = DATA, o = {}) => createRun(d, { seed: 5, waves: false, noBounty: true, noWild: true, ...o });
const open = s => { const c = s.chests; c.x[c.n] = s.ship.x; c.y[c.n] = s.ship.y; c.pull[c.n] = 1; c.n++; step(s, { mx: 0, my: 0 }); return s.reveals.at(-1); };
const phone = (doubloons = 0) => { const m = new Map(), st = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; if (doubloons) bankDoubloons(st, DATA, doubloons); return st; };

test('CHEST-6 a chest holds 1, 3 or 5 upgrades by the weights, all applied, and an evolution comes alone', () => {
  for (const n of [1, 3, 5]) {
    const s = run(only(n)), r = open(s), items = r.items || [r.item]; assert.equal(items.length, n); assert.equal(r.items === undefined, n === 1); assert.deepEqual(items[0], r.item);
    const levels = s.weapons.reduce((a, w) => a + w.level, 0) + s.crew.reduce((a, c) => a + c.level, 0), start = run(only(n)).weapons.reduce((a, w) => a + w.level, 0);
    assert.equal(levels - start, n, 'every one counts'); assert.ok(items.every(i => i.id === 'luckyDoubloon' || i.tier >= 1), 'RAR-3');
  }
  const count = { 1: 0, 3: 0, 5: 0 }; for (let k = 0; k < 1500; k++) { const r = open(run(DATA, { seed: k })); count[r.items ? r.items.length : 1]++; }
  for (const n of [1, 3, 5]) assert.ok(Math.abs(count[n] / 1500 - DATA.chest.prizeWeights[n] / 100) < 0.04, JSON.stringify(count));
  const e = open(run(only(5), { leg: 2, weapons: [{ id: 'deckCannons', level: 8 }], crew: [{ id: 'masterGunner', level: 1 }] })); assert.deepEqual([e.kind, e.items], ['evolution', undefined]);
});

test('CHEST-6 LVL-10 each prize keeps the slot and level rules, and a dry pool ends it early', () => {
  const d = only(5); d.slots.weapons = 1; d.slots.crew = 1; const s = run(d, { weapons: [{ id: 'deckCannons', level: 6 }], crew: [{ id: 'lookout', level: DATA.crew.maxLevel }] });
  const r = open(s); assert.deepEqual(r.items.map(i => i.level), [7, 8]); assert.equal(upgradePool(s).length, 0);
});

test('CHEST-6 DET-4 what else a seed gives does not depend on how many prizes there are', () => {
  const a = run(only(1)), b = run(only(5)); open(a); open(b);
  for (const k of Object.keys(a.rng)) assert.equal(a.rng[k].s === b.rng[k].s, k !== 'rarity', k);
  const c = run(); drawItems(c, 1, [], c.rng.loot, true); assert.equal(a.rng.loot.s, c.rng.loot.s, 'the loot stream gives the first prize, nothing else');
});

test('CHEST-7 the screen names a big haul, and gives more time to read it', () => {
  const r = n => ({ kind: 'upgrade', items: Array(n).fill({}) });
  assert.deepEqual([chestHead({ kind: 'upgrade' }), chestHead(r(3)), chestHead(r(5)), chestHead({ kind: 'evolution' })], ['Treasure chest!', 'Big haul! 3 upgrades', 'Huge haul! 5 upgrades', 'Evolution!']);
  assert.ok(DATA.chest.manyRevealSec > DATA.chest.revealSec); assert.deepEqual([open(run(only(5))), open(run(only(3))), open(run(only(1)))].map(x => revealFor(DATA, x)), [DATA.chest.manyRevealSec, DATA.chest.manyRevealSec, DATA.chest.revealSec]);
});

test('HAUL-1 HAUL-4 a haul costs its doubloons and gives a new look each time, evenly, until all are found', () => {
  const all = salvageAll(DATA); assert.equal(all.length, 9); const st = phone(60 * 9 + 59);
  assert.ok(haulWords(DATA, loadSave(st, DATA)).includes('9 looks'));
  const got = []; for (let k = 0; k < 9; k++) { const r = haul(st, DATA, (k * 0.37) % 1); assert.ok(r.look && !got.includes(r.look)); got.push(r.look); assert.match(haulMessage(DATA, r), /^New! You fished up /); }
  assert.deepEqual([...got].sort(), [...all].sort()); assert.equal(loadSave(st, DATA).doubloons, 59); assert.equal(haul(st, DATA, 0.5).error, 'full'); assert.match(haulWords(DATA, loadSave(st, DATA)), /every look/);
  const seen = new Set(); for (let k = 0; k < 9; k++) seen.add(buySalvage(DATA, { doubloons: 60 }, (k + 0.5) / 9).look); assert.equal(seen.size, 9, 'each as likely');
  assert.ok(buySalvage(DATA, { doubloons: 60 }, 1).look, 'a roll at the edge'); assert.equal(buySalvage(DATA, { doubloons: 59 }, 0).error, 'poor');
});

test('HAUL-2 a look must be hauled up before it goes on, and stays in the save', () => {
  const st = phone(200); assert.equal(changeShips(st, DATA, 'flag', 'fish').error, 'locked'); assert.match(shipsMessage(DATA, 'flag', 'fish', { error: 'locked', save: emptySave(DATA) }), /from a Salvage Haul/);
  assert.equal('salvage' in loadSave(st, DATA), false); assert.equal(haul(st, DATA, 0, 'flag:fish').look, 'flag:fish');
  assert.equal(changeShips(st, DATA, 'flag', 'fish').save.paint.flag, 'fish'); assert.deepEqual(salvaged(DATA, migrateSave(loadSave(st, DATA), DATA)), ['flag:fish']);
  assert.deepEqual(salvaged(DATA, { salvage: ['flag:nope', 'flag:cat', 'flag:cat'] }), ['flag:cat'], 'junk is left out'); assert.deepEqual(salvaged(DATA, { salvage: 'x' }), []);
  assert.ok(looksOf(DATA, emptySave(DATA), 'pattern').filter(l => l.salvage).every(l => l.left === 1)); assert.equal(setBadgeLook(DATA, emptySave(DATA), 'pattern', 'bricks').error, 'locked');
  for (const k of salvageAll(DATA)) { const [kind, id] = k.split(':'); assert.ok(isBadgeLook(kind) && (kind === 'flag' ? FLAGS[id] : PATTERNS[id]), `${k} is drawn`); }
});

test('HAUL-3 a chosen look costs more, and one you have is never sold again', () => {
  const st = phone(300), r = haul(st, DATA, 0.9, 'pattern:rain'); assert.deepEqual([r.look, r.save.doubloons], ['pattern:rain', 180]);
  assert.deepEqual([haul(st, DATA, 0, 'pattern:rain').error, haul(st, DATA, 0, 'pattern:gold').error], ['same', 'unknown']); assert.equal(loadSave(st, DATA).doubloons, 180);
  assert.match(askWords(DATA, 'haul'), /60 doubloons/); assert.match(askWords(DATA, 'flag:cat'), /the Cat flag for 120/); assert.match(askWords(DATA, 'sloop'), /can't be sold back/);
  assert.match(haulMessage(DATA, { error: 'poor' }), /Not enough/); const bad = phone(300), set = bad.setItem; bad.setItem = () => { throw new Error('full'); }; assert.equal(haul(bad, DATA, 0).error, 'notSaved'); bad.setItem = set; assert.equal(loadSave(bad, DATA).doubloons, 300);
});

test('HAUL-2 looks a newer game added stay in the save when an older one buys a haul', () => {
  const r = buySalvage(DATA, { doubloons: 500, salvage: ['flag:fromTheFuture', 7] }, 0); assert.equal(r.bank.salvage.length, 2); assert.ok(r.bank.salvage.includes('flag:fromTheFuture') && r.bank.salvage.includes(r.look));
});
