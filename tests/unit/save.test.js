// META-7: the version 2 save. Moving a version 1 save up, broken and partly
// unknown saves, an older cached game (the real 0.2.4 code, in tests/fixtures/)
// using a version 2 save, and META-4 at the prices really paid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { loadSave, migrateSave, emptySave, bankDoubloons, changeShipyard, changeShips } from '../../web/js/save.js';
import { spentOn, refundAll, refundValue } from '../../web/engine/shipyard.js';
import * as OLD from '../fixtures/save-0.2.4/js/save.js';
import * as OLD_META from '../fixtures/save-0.2.4/data/meta.js';
import { data } from './helpers.js';

const KEY = DATA.save.key, IDS = Object.keys(DATA.save.oldCosts); // the ranks version 1 games sold
const NEW = { hulls: ['sloop'], hull: 'sloop', paint: { sail: 'canvas', trim: 'blue' } };
function store(v) {
  const m = new Map(v === undefined ? [] : [[KEY, typeof v === 'string' ? v : JSON.stringify(v)]]);
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, x) => m.set(k, String(x)), map: m };
}
const saved = st => JSON.parse(st.getItem(KEY));
const OLD_DATA = { meta: OLD_META.meta, save: OLD_META.save };
// Every Shipyard price and the hulls' changed, as a balance pass might.
const dearer = data(d => { for (const u of Object.values(d.meta.shipyard)) { u.costBase *= 3; u.costStep += 7; } d.hulls.brigantine.price = 90; });

test('META-7 a version 1 save keeps every doubloon and rank, gets the Sloop owned and picked and the default paint', () => {
  assert.equal(DATA.save.version, 2);
  for (let k = 0; k < 200; k++) {
    const ranks = {};
    IDS.forEach((id, i) => { const n = (k * (i + 3) + i) % (DATA.meta.shipyard[id].maxRanks + 1); if (n) ranks[id] = n; });
    const v1 = { version: 1, doubloons: (k * 7919) % 5000, ranks }, s = loadSave(store(v1), DATA);
    assert.deepEqual({ ...s, paid: 0 }, { version: 2, doubloons: v1.doubloons, ranks, ...NEW, paid: 0 });
    assert.deepEqual(Object.fromEntries(Object.entries(s.paid.ranks).map(([id, l]) => [id, l.length])), ranks, 'a price for every rank');
    assert.deepEqual(migrateSave(s, DATA), s, 'reading it again changes nothing');
    // What the old game would have refunded is what this one refunds.
    const o = store(v1); OLD.changeShipyard(o, OLD_DATA, 'refund');
    assert.equal(s.doubloons + refundValue(DATA, s), saved(o).doubloons);
  }
});

test('META-7 the first change after the move writes version 2 with everything the version 1 save held', () => {
  const v1 = { version: 1, doubloons: 500, ranks: { hullPlanks: 2, gunCrew: 1 } }, paid = { ranks: { hullPlanks: [40, 60], gunCrew: [50] }, hulls: {} };
  const changes = [
    [st => bankDoubloons(st, DATA, 12), { doubloons: 512 }],
    [st => changeShipyard(st, DATA, 'buy', 'gunCrew'), { doubloons: 425, ranks: { hullPlanks: 2, gunCrew: 2 }, paid: { ranks: { hullPlanks: [40, 60], gunCrew: [50, 75] }, hulls: {} } }],
    [st => changeShipyard(st, DATA, 'refund'), { doubloons: 650, ranks: {}, paid: { ranks: {}, hulls: {} } }],
    [st => changeShips(st, DATA, 'buy', 'brigantine'), { doubloons: 350, hulls: ['sloop', 'brigantine'], hull: 'brigantine', paid: { ...paid, hulls: { brigantine: 150 } } }],
    [st => changeShips(st, DATA, 'sail', 'storm'), { paint: { sail: 'storm', trim: 'blue' } }],
  ];
  for (const [change, want] of changes) {
    const st = store(v1);
    loadSave(st, DATA);
    assert.deepEqual(saved(st), v1, 'only looking changes nothing on the phone');
    change(st);
    assert.deepEqual(saved(st), { ...v1, version: 2, ...NEW, paid, ...want });
    assert.deepEqual(loadSave(st, DATA), saved(st), 'and a reload reads the same');
  }
});

test('META-7 an unknown or unowned picked hull becomes the Sloop, an unknown colour the default; nothing else is touched', () => {
  const base = { ...emptySave(DATA), doubloons: 77, ranks: { gunCrew: 1 }, paid: { ranks: { gunCrew: [50] }, hulls: { brigantine: 150 } }, hulls: ['sloop', 'brigantine'], hull: 'brigantine', paint: { sail: 'royal', trim: 'gold' } };
  assert.deepEqual(migrateSave(base, DATA), base, 'a sound save is left as it is');
  const cases = [
    [{ hull: 'longboat' }, { hull: 'sloop' }], [{ hull: 'frigate' }, { hull: 'sloop' }], [{ hull: 'constructor' }, { hull: 'sloop' }],
    [{ hull: null }, { hull: 'sloop' }], [{ hull: ['brigantine'] }, { hull: 'sloop' }], [{ hull: undefined }, { hull: 'sloop' }],
    [{ paint: { sail: 'plaid', trim: 'gold' } }, { paint: { sail: 'canvas', trim: 'gold' } }], [{ paint: { sail: 'royal', trim: 7 } }, { paint: { sail: 'royal', trim: 'blue' } }],
    [{ paint: { sail: 'toString', trim: '__proto__' } }, { paint: { sail: 'canvas', trim: 'blue' } }],
    [{ paint: null }, { paint: { sail: 'canvas', trim: 'blue' } }], [{ paint: 'red' }, { paint: { sail: 'canvas', trim: 'blue' } }], [{ paint: [] }, { paint: { sail: 'canvas', trim: 'blue' } }],
    // A newer game's hull stays owned, and can't be picked here.
    [{ hulls: ['sloop', 'brigantine', 'longboat'], hull: 'longboat', version: 3 }, { hull: 'sloop', version: 3, hulls: ['sloop', 'brigantine', 'longboat'] }],
    [{ hulls: ['brigantine', 'brigantine', 4, null, ''] }, { hulls: ['sloop', 'brigantine'] }],
    // A list that is gone comes back from what was paid.
    [{ hulls: null }, { hulls: ['sloop', 'brigantine'] }], [{ hulls: { brigantine: true } }, { hulls: ['sloop', 'brigantine'] }],
    [{ later: { a: 1 } }, { later: { a: 1 } }],
  ];
  for (const [bad, want] of cases) assert.deepEqual(migrateSave({ ...base, ...bad }, DATA), { ...base, ...bad, ...want }, JSON.stringify(bad));
});

test('META-7 META-4 a broken record of what was paid never costs a doubloon or a rank: a rank with no price gets the old games\' price', () => {
  const base = { version: 2, doubloons: 10, ranks: { hullPlanks: 2, longGlass: 1 }, ...NEW };
  for (const paid of [undefined, null, 7, 'x', [], { ranks: null }, { ranks: [] }, { ranks: { hullPlanks: 'x' } }, { ranks: { hullPlanks: [-5, 1.5], longGlass: [null] } }, { ranks: { hullPlanks: ['40', 1e300] } }, { hulls: { brigantine: -1, frigate: 'x' } }]) {
    const s = migrateSave({ ...base, paid }, DATA), what = JSON.stringify(paid);
    assert.deepEqual([s.doubloons, s.ranks, s.paid], [10, base.ranks, { ranks: { hullPlanks: [40, 60], longGlass: [30] }, hulls: {} }], what);
    assert.equal(refundAll(DATA, s).bank.doubloons, 140, what);
  }
});

test('META-4 later price changes can\'t cost or gift anyone doubloons: a refund gives back what was paid', () => {
  // A version 1 save opened for the first time only after the prices changed.
  const v1 = { version: 1, doubloons: 5, ranks: { hullPlanks: 3, spareCharts: 1 } };
  assert.equal(refundAll(dearer, loadSave(store(v1), dearer)).bank.doubloons, 5 + 40 + 60 + 80 + 60);
  // Ranks bought before and after.
  const st = store({ version: 1, doubloons: 1000, ranks: {} });
  changeShipyard(st, DATA, 'buy', 'gunCrew');
  assert.equal(changeShipyard(st, dearer, 'buy', 'gunCrew').cost, 150 + 32, 'a new rank costs the new price');
  assert.deepEqual(saved(st).paid.ranks, { gunCrew: [50, 182] });
  for (const d of [DATA, dearer]) { const x = store(st.getItem(KEY)); changeShipyard(x, d, 'refund'); assert.equal(saved(x).doubloons, 1000); }
  // A lower maxRanks still pays back the ranks above it.
  const fewer = data(d => { d.meta.shipyard.hullPlanks.maxRanks = 2; });
  const five = { ...emptySave(DATA), ranks: { hullPlanks: 5 }, paid: { ranks: { hullPlanks: [40, 60, 80, 100, 120] }, hulls: {} } };
  const cut = store(five); bankDoubloons(cut, fewer, 1); bankDoubloons(cut, fewer, 1);
  assert.equal(saved(cut).ranks.hullPlanks, 2);
  assert.equal(refundAll(fewer, loadSave(cut, fewer)).back, 400);
});

test('META-7 the old games\' prices are what 0.2.4 really charged', () => {
  assert.deepEqual(DATA.save.oldCosts, Object.fromEntries(Object.entries(OLD_META.meta.shipyard).map(([id, u]) => [id, [u.costBase, u.costStep]])));
});

test('META-7 an older cached game (the real 0.2.4 save code) can bank, buy and refund on a version 2 save without harming it', () => {
  const st = store({ version: 1, doubloons: 1000, ranks: { hullPlanks: 1 } });
  changeShips(st, DATA, 'buy', 'brigantine');
  changeShips(st, DATA, 'trim', 'gold');
  const kept = () => { const { hulls, hull, paint, version, paid } = saved(st); return { hulls, hull, paint, version, hullsPaid: paid.hulls }; };
  const want = { hulls: ['sloop', 'brigantine'], hull: 'brigantine', paint: { sail: 'canvas', trim: 'gold' }, version: 2, hullsPaid: { brigantine: 150 } };
  assert.deepEqual(OLD.loadSave(st, OLD_DATA).doubloons, 850, 'the old game reads the bank');
  OLD.bankDoubloons(st, OLD_DATA, 30);
  OLD.changeShipyard(st, OLD_DATA, 'buy', 'hullPlanks'); // 60, not recorded
  OLD.changeShipyard(st, OLD_DATA, 'buy', 'longGlass'); // 30, not recorded
  assert.deepEqual(kept(), want);
  // Back in this game, even after the prices changed: the unrecorded ranks are worth what the old game charged.
  for (const d of [DATA, dearer]) {
    const s = loadSave(st, d);
    assert.deepEqual([s.doubloons, s.ranks, s.paid.ranks], [880 - 90, { hullPlanks: 2, longGlass: 1 }, { hullPlanks: [40, 60], longGlass: [30] }]);
    assert.equal(spentOn(d, s), 130);
  }
  // The old game refunds: its own prices, and the stale record is dropped here.
  OLD.changeShipyard(st, OLD_DATA, 'refund');
  assert.deepEqual(kept(), want);
  const s = loadSave(st, DATA);
  assert.deepEqual([s.doubloons, s.ranks, s.paid.ranks, refundValue(DATA, s)], [920, {}, {}, 0], 'nothing can be refunded twice');
});

test('META-7 a save that can\'t be read is kept aside before a hull or paint change replaces it', () => {
  const st = store('{oops');
  changeShips(st, DATA, 'sail', 'royal');
  assert.equal(st.getItem(`${KEY}.unreadable`), '{oops');
  assert.deepEqual(saved(st), { ...emptySave(DATA), paint: { sail: 'royal', trim: 'blue' } });
});

test('META-7 a damaged save whose list of hulls is gone gets its bought hulls back from what was paid; a list that is there is trusted', () => {
  const paid = { hulls: { brigantine: 150 } };
  for (const hulls of [undefined, null, 'x', {}]) {
    const s = migrateSave({ version: 2, doubloons: 7, hulls, hull: 'brigantine', paid }, DATA);
    assert.deepEqual([s.hulls, s.hull, s.doubloons], [['sloop', 'brigantine'], 'brigantine', 7]);
  }
  assert.deepEqual(migrateSave({ version: 2, hulls: ['sloop'], paid }, DATA).hulls, ['sloop']);
  assert.deepEqual(migrateSave({ version: 2, paid: { hulls: { brigantine: 'x' } } }, DATA).hulls, ['sloop']);
});
