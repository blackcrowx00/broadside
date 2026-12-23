// META-7, CPT-8: the version 3 save. Moving an older save up, broken and partly
// unknown saves, an older cached game (the real 0.2.4 code, in tests/fixtures/)
// using a version 3 save, and META-4 at the prices really paid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { topXp } from '../../web/engine/captain.js';
import { loadSave, isOldSave, migrateSave, emptySave, bankDoubloons, changeShipyard, changeShips } from '../../web/js/save.js';
import { spentOn, refundAll, refundValue } from '../../web/engine/shipyard.js';
import * as OLD from '../fixtures/save-0.2.4/js/save.js';
import * as OLD_META from '../fixtures/save-0.2.4/data/meta.js';
import { data } from './helpers.js';

const KEY = DATA.save.key, IDS = Object.keys(DATA.save.oldCosts); // the ranks version 1 games sold
const NEW = { hulls: ['junkyardRaft', 'sloop'], hull: 'junkyardRaft', paint: { sail: 'canvas', trim: 'blue' } };
function store(v) {
  const m = new Map(v === undefined ? [] : [[KEY, typeof v === 'string' ? v : JSON.stringify(v)]]);
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, x) => m.set(k, String(x)), map: m };
}
const saved = st => JSON.parse(st.getItem(KEY));
const OLD_DATA = { meta: OLD_META.meta, save: OLD_META.save };
// Every Shipyard price and the hulls' changed, as a balance pass might.
const dearer = data(d => { for (const u of Object.values(d.meta.shipyard)) { u.costBase *= 3; u.costStep += 7; } d.hulls.brigantine.price = 90; });

test('CPT-8 a save from before the captain levels keeps its doubloons and paint; ships, ship levels and ranks start again', () => {
  assert.deepEqual([DATA.save.version, DATA.save.freshFrom], [3, 3]);
  const fresh = (doubloons, paint = NEW.paint) => ({ ...emptySave(DATA), doubloons, paint });
  assert.deepEqual(fresh(0), { version: 3, doubloons: 0, ranks: {}, ...NEW, paid: { ranks: {}, hulls: {} } });
  const v2 = { version: 2, doubloons: 700, ranks: { gunCrew: 5, seaChest: 1 }, hulls: ['sloop', 'frigate'], hull: 'frigate', hullLevels: { frigate: [60, 120] }, fittings: { paid: { ramBow: 150 }, on: ['ramBow'] }, paint: { sail: 'royal', trim: 'gold' }, paid: { ranks: { gunCrew: [50] }, hulls: { frigate: 350 } } };
  for (const [old, want] of [[v2, fresh(700, v2.paint)], [{ version: 1, doubloons: 55, ranks: { hullPlanks: 5 } }, fresh(55)], [{ doubloons: 30 }, fresh(30)], [9, fresh(9)], [{ version: 2, doubloons: 8, bossWins: 2 }, { ...fresh(8), bossWins: 2 }], [{ version: 2, doubloons: 8, bossWins: 'x' }, fresh(8)]]) {
    const st = store(old), raw = st.getItem(KEY);
    assert.equal(isOldSave(st, DATA), true);
    assert.deepEqual(loadSave(st, DATA), want);
    assert.equal(st.map.size, 1, 'only looking changes nothing on the phone'); assert.equal(st.getItem(KEY), raw);
    assert.equal(refundValue(DATA, loadSave(st, DATA)), 0, 'nothing left to refund');
    for (const change of [x => bankDoubloons(x, DATA, 12), x => changeShips(x, DATA, 'sail', 'storm'), x => changeShipyard(x, DATA, 'buy', 'hullPlanks')]) {
      const x = store(old); if (change(x).error) continue;
      assert.equal(x.getItem(DATA.save.asideKey), raw, 'the old save is kept aside, whole');
      assert.equal(isOldSave(x, DATA), false);
      const once = saved(x); assert.equal(once.version, 3); assert.deepEqual(loadSave(x, DATA), once, 'a reload reads the same: it starts again only once');
      bankDoubloons(x, DATA, 1); assert.equal(x.getItem(DATA.save.asideKey), raw); assert.equal(saved(x).doubloons, once.doubloons + 1);
    }
  }
  // If the old save can't be kept aside, nothing is written over it.
  const st = store(v2), full = { ...st, setItem: (k, x) => { if (k === DATA.save.asideKey) throw new Error('QuotaExceededError'); st.setItem(k, x); } };
  assert.equal(changeShips(full, DATA, 'sail', 'storm').error, 'notSaved'); assert.deepEqual(saved(st), v2);
  // Nor if the phone quietly drops the copy; and a copy already kept is never replaced.
  const drops = { ...st, setItem: (k, x) => { if (k !== DATA.save.asideKey) st.setItem(k, x); } };
  assert.equal(changeShips(drops, DATA, 'sail', 'storm').error, 'notSaved'); assert.deepEqual(saved(st), v2);
  st.setItem(DATA.save.asideKey, 'first'); assert.equal(changeShips(st, DATA, 'sail', 'storm').error, undefined); assert.equal(st.getItem(DATA.save.asideKey), 'first');
  // A new phone and an unreadable save are not "old", and a save with levels never starts again.
  assert.equal(isOldSave(store(), DATA), false); assert.equal(isOldSave(store('{oops'), DATA), false); assert.equal(isOldSave(null, DATA), false);
  const now = { ...fresh(5), captainXp: 400, ranks: { gunCrew: 1 }, hulls: ['junkyardRaft', 'sloop', 'brigantine'], hull: 'brigantine', paid: { ranks: { gunCrew: [50] }, hulls: { brigantine: 150 } } };
  assert.deepEqual(loadSave(store(now), DATA), now);
});

test('META-7 an unknown or unowned picked hull becomes the raft, an unknown colour the default; nothing else is touched', () => {
  const base = { ...emptySave(DATA), captainXp: topXp(DATA), doubloons: 77, ranks: { gunCrew: 1 }, paid: { ranks: { gunCrew: [50] }, hulls: { brigantine: 150 } }, hulls: ['junkyardRaft', 'sloop', 'brigantine'], hull: 'brigantine', paint: { sail: 'royal', trim: 'gold' } };
  assert.deepEqual(migrateSave(base, DATA), base, 'a sound save is left as it is');
  const cases = [
    [{ hull: 'longboat' }, { hull: 'junkyardRaft' }], [{ hull: 'frigate' }, { hull: 'junkyardRaft' }], [{ hull: 'constructor' }, { hull: 'junkyardRaft' }],
    [{ hull: null }, { hull: 'junkyardRaft' }], [{ hull: ['brigantine'] }, { hull: 'junkyardRaft' }], [{ hull: undefined }, { hull: 'junkyardRaft' }],
    [{ paint: { sail: 'plaid', trim: 'gold' } }, { paint: { sail: 'canvas', trim: 'gold' } }], [{ paint: { sail: 'royal', trim: 7 } }, { paint: { sail: 'royal', trim: 'blue' } }],
    [{ paint: { sail: 'toString', trim: '__proto__' } }, { paint: { sail: 'canvas', trim: 'blue' } }],
    [{ paint: null }, { paint: { sail: 'canvas', trim: 'blue' } }], [{ paint: 'red' }, { paint: { sail: 'canvas', trim: 'blue' } }], [{ paint: [] }, { paint: { sail: 'canvas', trim: 'blue' } }],
    // A newer game's hull stays owned, and can't be picked here.
    [{ hulls: ['junkyardRaft', 'sloop', 'brigantine', 'longboat'], hull: 'longboat', version: 4 }, { hull: 'junkyardRaft', version: 4, hulls: ['junkyardRaft', 'sloop', 'brigantine', 'longboat'] }],
    [{ hulls: ['brigantine', 'brigantine', 4, null, ''] }, { hulls: ['junkyardRaft', 'sloop', 'brigantine'] }],
    // A list that is gone comes back from what was paid.
    [{ hulls: null }, { hulls: ['junkyardRaft', 'sloop', 'brigantine'] }], [{ hulls: { brigantine: true } }, { hulls: ['junkyardRaft', 'sloop', 'brigantine'] }],
    [{ later: { a: 1 } }, { later: { a: 1 } }],
  ];
  for (const [bad, want] of cases) assert.deepEqual(migrateSave({ ...base, ...bad }, DATA), { ...base, ...bad, ...want }, JSON.stringify(bad));
});

test('META-7 META-4 a broken record of what was paid never costs a doubloon or a rank: a rank with no price gets the old games\' price', () => {
  const base = { version: 3, doubloons: 10, ranks: { hullPlanks: 2, longGlass: 1 }, ...NEW };
  for (const paid of [undefined, null, 7, 'x', [], { ranks: null }, { ranks: [] }, { ranks: { hullPlanks: 'x' } }, { ranks: { hullPlanks: [-5, 1.5], longGlass: [null] } }, { ranks: { hullPlanks: ['40', 1e300] } }, { hulls: { brigantine: -1, frigate: 'x' } }]) {
    const s = migrateSave({ ...base, paid }, DATA), what = JSON.stringify(paid);
    assert.deepEqual([s.doubloons, s.ranks, s.paid], [10, base.ranks, { ranks: { hullPlanks: [40, 60], longGlass: [30] }, hulls: {} }], what);
    assert.equal(refundAll(DATA, s).bank.doubloons, 140, what);
  }
});

test('META-4 later price changes can\'t cost or gift anyone doubloons: a refund gives back what was paid', () => {
  // Ranks with no record of what was paid, read only after the prices changed.
  const v1 = { version: 3, doubloons: 5, ranks: { hullPlanks: 3, spareCharts: 1 } };
  assert.equal(refundAll(dearer, loadSave(store(v1), dearer)).bank.doubloons, 5 + 40 + 60 + 80 + 60);
  // Ranks bought before and after.
  const st = store({ version: 3, doubloons: 1000, ranks: {} });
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

test('META-7 an older cached game (the real 0.2.4 save code) can bank, buy and refund on a version 3 save without harming it', () => {
  const st = store({ version: 3, doubloons: 1000, captainXp: 400, ranks: { hullPlanks: 1 } });
  changeShips(st, DATA, 'buy', 'brigantine');
  changeShips(st, DATA, 'trim', 'gold');
  const kept = () => { const { hulls, hull, paint, version, paid, captainXp } = saved(st); return { captainXp, hulls, hull, paint, version, hullsPaid: paid.hulls }; };
  const want = { captainXp: 400, hulls: ['junkyardRaft', 'sloop', 'brigantine'], hull: 'brigantine', paint: { sail: 'canvas', trim: 'gold' }, version: 3, hullsPaid: { brigantine: 150 } };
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
    const s = migrateSave({ version: 3, captainXp: 400, doubloons: 7, hulls, hull: 'brigantine', paid }, DATA);
    assert.deepEqual([s.hulls, s.hull, s.doubloons], [['junkyardRaft', 'sloop', 'brigantine'], 'brigantine', 7]);
  }
  assert.deepEqual(migrateSave({ version: 3, hulls: ['sloop'], paid }, DATA).hulls, ['junkyardRaft', 'sloop']);
  assert.deepEqual(migrateSave({ version: 3, paid: { hulls: { brigantine: 'x' } } }, DATA).hulls, ['junkyardRaft', 'sloop']);
});
