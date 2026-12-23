// Ship fittings (FIT rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { spawnFoe, results } from '../../web/engine/sim.js';
import { buyFitting, toggleFitting, fittingsView, fittedOn, cleanFittings, cleanFitted, fittingBonus } from '../../web/engine/fittings.js';
import { topXp } from '../../web/engine/captain.js';
import { refundAll, refundValue } from '../../web/engine/shipyard.js';
import { emptySave, loadSave, migrateSave, changeFittings, changeShipyard } from '../../web/js/save.js';
import { givesWords, costsWords, fitButton, slotWords, fittingsMessage } from '../../web/js/fittings.js';
import { resultText, isTestRun } from '../../web/js/results.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { data, run, ticks, near } from './helpers.js';

const F = DATA.fittings, IDS = Object.keys(F.parts), KEY = DATA.save.key;
const bank = (doubloons, more = {}) => ({ ...emptySave(DATA), captainXp: topXp(DATA), doubloons, ...more }); // the lock: CPT-4
const store = v => { const m = new Map(v ? [[KEY, JSON.stringify(v)]] : []); return { getItem: k => m.get(k) ?? null, setItem: (k, x) => m.set(k, String(x)) }; };
const allOwned = () => IDS.reduce((b, id) => buyFitting(DATA, b, id).bank, bank(9999));

test('FIT-1 a part is bought once, with enough doubloons, and goes on at once while a slot is free', () => {
  const b = bank(450), copy = structuredClone(b);
  let r = buyFitting(DATA, b, 'ramBow');
  assert.deepEqual([r.cost, r.on, r.bank.doubloons, fittedOn(DATA, r.bank)], [150, true, 300, ['ramBow']]);
  assert.deepEqual(b, copy, 'the old bank is not changed (pure)');
  assert.equal(buyFitting(DATA, r.bank, 'ramBow').error, 'owned');
  r = buyFitting(DATA, buyFitting(DATA, r.bank, 'copperBottom').bank, 'extraSails');
  assert.deepEqual([r.on, r.bank.doubloons, fittedOn(DATA, r.bank)], [false, 0, ['ramBow', 'copperBottom']], 'exactly enough is enough');
  assert.deepEqual(buyFitting(DATA, bank(149), 'ramBow'), { error: 'short', short: 1 });
  for (const id of ['sloop', 'constructor', '__proto__', undefined]) assert.equal(buyFitting(DATA, bank(9999), id).error, 'unknown');
});

test('FIT-2 two slots: an owned part goes on while one is free and comes off again, for nothing', () => {
  assert.equal(F.slots, 2);
  const b = allOwned();
  assert.equal(toggleFitting(DATA, b, 'extraSails').error, 'full');
  const off = toggleFitting(DATA, b, 'ramBow');
  assert.deepEqual([off.on, off.bank.doubloons, fittedOn(DATA, off.bank)], [false, b.doubloons, ['copperBottom']]);
  assert.deepEqual(fittedOn(DATA, toggleFitting(DATA, off.bank, 'extraSails').bank), ['copperBottom', 'extraSails']);
  assert.equal(toggleFitting(DATA, bank(9999), 'ramBow').error, 'notOwned');
  assert.equal(toggleFitting(DATA, b, 'anchor').error, 'unknown');
  assert.deepEqual(cleanFitted(DATA, ['ramBow', 'ramBow', 'anchor', 'extraSails', 'copperBottom']), ['ramBow', 'extraSails']);
});

test('FIT-3 only from the Ships screen; a run keeps the parts it began with, on any ship, and the results name them', () => {
  const f = createFlow();
  assert.equal(flowEvent(f, 'fittings'), 'title');
  flowEvent(f, 'ships'); assert.equal(flowEvent(f, 'fittings'), 'fittings'); assert.equal(canTick(f), false);
  assert.equal(flowEvent(f, 'start'), 'fittings');
  assert.equal(flowEvent(f, 'fittingsBack'), 'ships'); assert.equal(flowEvent(f, 'shipsBack'), 'title');
  flowEvent(f, 'start'); assert.equal(flowEvent(f, 'fittings'), 'play', 'never during a run');
  const list = ['ramBow', 'extraSails'], s = run(null, { hull: 'frigate', fittings: list });
  list.pop(); assert.deepEqual(s.fittings, ['ramBow', 'extraSails']);
  assert.match(resultText(DATA, results(s), null).seed, /Frigate · Ram Bow and Extra Sails$/);
  assert.match(resultText(DATA, results(run()), null).seed, /Sloop$/);
  assert.equal(isTestRun({ fittings: ['ramBow'] }), true);
});

test('FIT-4 every part gives and costs something, matching RULES.md; both add to ranks and the ship, and none makes a ship slower', () => {
  const md = readFileSync(new URL('../../docs/RULES.md', import.meta.url), 'utf8');
  for (const id of IDS) {
    const p = F.parts[id];
    assert.ok(Object.values(p.gives).every(v => v > 0) && Object.values(p.costs).every(v => v < 0) && Object.keys(p.costs).length, id);
    assert.ok(!('speedPct' in p.costs));
    assert.match(md, new RegExp(`\\| ${p.name} \\(\`${id}\`\\) \\| ${p.price} \\|`));
  }
  assert.match(md, /take 120 damage \| guns load 5% slower/); assert.match(md, /can't slow the ship \| 5 hull/); assert.match(md, /10% more speed \| 10 hull/);
  assert.deepEqual(F.parts.ramBow, { name: 'Ram Bow', price: 150, gives: { bowDamage: 120 }, costs: { cooldownCutPct: -5 } });
  assert.deepEqual(fittingBonus(DATA, ['extraSails', 'copperBottom']), { speedPct: 10, maxHull: -15, weedProof: 1 });
  const s = run(null, { hull: 'brigantine', ranks: { sailCloth: 2, hullPlanks: 1 }, fittings: ['extraSails', 'copperBottom'] });
  assert.ok(near(s.stats.speedPxPerSec, 76 * 1.2)); assert.deepEqual([s.ship.maxHull, s.ship.hull], [145, 145]);
  assert.ok(near(run(null, { fittings: ['ramBow'] }).stats.cooldownMult, 1.05));
});

test('FIT-5 the Ram Bow hurts what touches the front, once a touch, and not the sides or stern', () => {
  const touch = (deg, more = {}, foe = 'raider') => {
    const s = run(d => { d.foes[foe].speedPxPerSec = 0; d.weapons.deckCannons.rangePx = 0; }, { fittings: ['ramBow'], ...more }), a = deg * Math.PI / 180;
    spawnFoe(s, foe, Math.cos(a) * 12, Math.sin(a) * 12); s.foes.hp[0] = 1e6; ticks(s, 1);
    const once = 1e6 - s.foes.hp[0]; ticks(s, 5); assert.equal(1e6 - s.foes.hp[0], once, 'once a touch');
    return [once, s];
  };
  for (const deg of [0, 45, -55]) assert.equal(touch(deg)[0], 120, `${deg}`);
  for (const deg of [70, -70, 180]) assert.equal(touch(deg)[0], 0, `${deg}`);
  assert.equal(touch(0, { fittings: [] })[0], 0);
  for (const [heading, deg, want] of [[90, 90, 120], [90, 0, 0], [180, -170, 120], [-135, 45, 0]]) { // the front turns with the ship
    const s = run(d => { d.foes.raider.speedPxPerSec = 0; }, { fittings: ['ramBow'] }), a = deg * Math.PI / 180;
    s.guns = []; s.ship.heading = heading * Math.PI / 180; spawnFoe(s, 'raider', Math.cos(a) * 12, Math.sin(a) * 12); s.foes.hp[0] = 1e6; ticks(s, 1);
    assert.equal(1e6 - s.foes.hp[0], want, `heading ${heading}, foe at ${deg}`);
  }
  assert.ok(near(touch(0, { ranks: { gunCrew: 2 } })[0], 132), 'the damage bonus counts');
  const [both, s] = touch(0, { hull: 'turtleShip' });
  assert.equal(both, 180, 'on top of the spikes');
  assert.deepEqual(results(s).damage.filter(x => /Bow|Spikes/.test(x.name)).map(x => [x.name, x.total]), [['Iron Spikes', 60], ['Ram Bow', 120]]);
  assert.ok(s.ship.hull < s.ship.maxHull, 'the ship is still hurt');
});

test('FIT-6 TERR-3 a Copper Bottom isn\'t slowed by seaweed; foes there still are, and still can\'t push the ship', () => {
  const sail = fittings => {
    const s = run(d => { d.terrain.enabled = true; d.terrain.leg1 = { seaweed: 100, rocks: 0, island: 0 }; }, { fittings }), w = s.terrain.all.find(t => t.kind === 'seaweed');
    s.ship.x = w.x - 5; s.ship.y = w.y; s.ship.vx = s.stats.speedPxPerSec; const x = s.ship.x;
    spawnFoe(s, 'raider', w.x + 25, w.y); const f = s.foes.x[0];
    ticks(s, 5, { mx: 1, my: 0 });
    return [(s.ship.x - x) * 12, (f - s.foes.x[0]) * 12];
  };
  const [plain, foe] = sail([]), [copper, foe2] = sail(['copperBottom']);
  assert.ok(near(copper, 80, 0.5), `${copper}`); assert.ok(plain < 75, `${plain}`);
  assert.ok(foe < 30 && near(foe, foe2, 0.01), `${foe}`);
});

test('FIT-7 META-4 Refund All sells the parts back for what was paid', () => {
  const b = allOwned(); assert.equal(refundValue(DATA, b), 450);
  const cheap = data(d => { for (const p of Object.values(d.fittings.parts)) p.price = 10; });
  const r = refundAll(cheap, b);
  assert.deepEqual([r.back, r.bank.doubloons, 'fittings' in r.bank], [450, 9999, false]);
  assert.equal(refundAll(DATA, r.bank).error, 'nothing');
  const newer = { ...b, fittings: { paid: { ...b.fittings.paid, anchor: 99 }, on: [] } };
  assert.deepEqual(refundAll(DATA, newer).bank.fittings, { paid: { anchor: 99 }, on: [] }, 'a newer game\'s part stays');
});

test('FIT-8 META-6 the save keeps the parts, is written at once, and survives damage and older games', () => {
  assert.equal('fittings' in migrateSave({ version: 3, doubloons: 5 }, DATA), false);
  const st = store(bank(400));
  assert.equal(changeFittings(st, DATA, 'buy', 'ramBow').save.doubloons, 250);
  changeFittings(st, DATA, 'buy', 'extraSails'); changeFittings(st, DATA, 'fit', 'ramBow');
  assert.deepEqual(loadSave(st, DATA).fittings, { paid: { ramBow: 150, extraSails: 150 }, on: ['extraSails'] });
  assert.equal(changeShipyard(st, DATA, 'refund').save.doubloons, 400);
  assert.equal('fittings' in loadSave(st, DATA), false);
  for (const bad of [null, 7, [], { paid: 3, on: 'x' }]) assert.deepEqual(cleanFittings(DATA, bad), { paid: {}, on: [] });
  assert.deepEqual(cleanFittings(DATA, { paid: { ramBow: -4 }, on: ['ramBow', 'extraSails', 'ramBow'] }), { paid: { ramBow: 150 }, on: ['ramBow'] });
  const full = { ...store(bank(400)), setItem() { throw new Error('QuotaExceededError'); } }, r = changeFittings(full, DATA, 'buy', 'ramBow');
  assert.deepEqual([r.error, r.save.doubloons], ['notSaved', 400]);
  assert.match(fittingsMessage(DATA, 'buy', 'ramBow', r), /no doubloons were spent/);
});

test('FIT-2 FIT-4 (screen) each card says what a part gives and costs, and its button what a tap does', () => {
  assert.deepEqual(IDS.map(id => givesWords(DATA, id)), ['Foes that hit your bow take 120 damage', 'Seaweed can\'t slow you', 'Sails 10% faster']);
  assert.deepEqual(IDS.map(id => costsWords(DATA, id)), ['Guns load 5% slower', '5 less hull', '10 less hull']);
  assert.deepEqual(fittingsView(DATA, bank(100)).map(fitButton), Array(3).fill('Need 50 more'));
  assert.equal(fitButton(fittingsView(DATA, bank(150))[0]), 'Buy for 150');
  const v = fittingsView(DATA, allOwned());
  assert.deepEqual(v.map(fitButton), ['Take off', 'Take off', 'Slots full']); assert.equal(slotWords(DATA, v), '2 of 2 slots used');
});
