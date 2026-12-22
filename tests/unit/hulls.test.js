// Hull classes (HULL-1 to HULL-6; HULL-4 is in project.test.js with the other data checks).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, running, results, fingerprint, applyUpgrade, spawnFoe, dropGem } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { buyHull, pickHull, shipsView } from '../../web/engine/hulls.js';
import { refundAll, refundValue } from '../../web/engine/shipyard.js';
import { emptySave, loadSave, changeShips, changeShipyard } from '../../web/js/save.js';
import { finishRun, resultText, isTestRun } from '../../web/js/results.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { statWords, buttonWords, askWords, shipsMessage } from '../../web/js/ships.js';
import { data, run, ticks, near } from './helpers.js';

const KEY = DATA.save.key, HULLS = Object.keys(DATA.hulls);
const bank = (doubloons, more = {}) => ({ ...emptySave(DATA), doubloons, ...more });
function store(v) {
  const m = new Map(v ? [[KEY, JSON.stringify(v)]] : []);
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, x) => m.set(k, String(x)) };
}
const saved = st => JSON.parse(st.getItem(KEY));

test('HULL-1 the Sloop is owned from the start; the others are bought once, in any order, and a bought hull is picked', () => {
  const b = bank(500), copy = structuredClone(b);
  assert.deepEqual([b.hulls, b.hull], [['sloop'], 'sloop']);
  for (const order of [['brigantine', 'frigate'], ['frigate', 'brigantine']]) {
    let x = b;
    for (const id of order) {
      const r = buyHull(DATA, x, id);
      assert.equal(r.cost, DATA.hulls[id].price);
      assert.deepEqual([r.bank.doubloons, r.bank.hull], [x.doubloons - r.cost, id]);
      assert.deepEqual(r.bank.ranks, x.ranks);
      x = r.bank;
      assert.equal(buyHull(DATA, x, id).error, 'owned', 'never twice');
    }
    assert.equal(x.doubloons, 0, 'exactly enough is enough');
    assert.deepEqual([...x.hulls].sort(), [...HULLS].sort());
  }
  assert.deepEqual(b, copy, 'the old bank is not changed (pure)');
  assert.deepEqual(buyHull(DATA, bank(149), 'brigantine'), { error: 'short', short: 1 });
  assert.equal(buyHull(DATA, bank(9999), 'sloop').error, 'owned');
  for (const id of ['galleon', 'constructor', '__proto__', undefined, null]) assert.equal(buyHull(DATA, bank(9999), id).error, 'unknown');
});

test('HULL-1 META-7 buying, picking and painting are written at once; if that fails nothing has changed', () => {
  const st = store(bank(200));
  assert.equal(changeShips(st, DATA, 'buy', 'brigantine').save.doubloons, 50);
  assert.deepEqual([saved(st).doubloons, saved(st).hulls, saved(st).hull], [50, ['sloop', 'brigantine'], 'brigantine']);
  changeShips(st, DATA, 'pick', 'sloop');
  assert.equal(saved(st).hull, 'sloop');
  changeShips(st, DATA, 'trim', 'red');
  assert.deepEqual(loadSave(st, DATA), saved(st));
  assert.equal(changeShips(st, DATA, 'buy', 'frigate').error, 'short');
  const full = { ...store(bank(200)), setItem() { throw new Error('QuotaExceededError'); } };
  const r = changeShips(full, DATA, 'buy', 'brigantine');
  assert.deepEqual([r.error, r.save], ['notSaved', bank(200)]);
  assert.match(shipsMessage(DATA, 'buy', 'brigantine', r), /couldn't save.*full or blocked.*no doubloons were spent/i);
});

test('HULL-2 one owned hull is picked, every new run uses it, and a run keeps the hull it began with', () => {
  let b = buyHull(DATA, bank(150), 'brigantine').bank;
  assert.equal(pickHull(DATA, b, 'frigate').error, 'notOwned');
  assert.equal(pickHull(DATA, b, 'brigantine').error, 'picked');
  assert.equal(pickHull(DATA, b, 'galleon').error, 'unknown');
  const s = run(null, { hull: b.hull });
  b = pickHull(DATA, b, 'sloop').bank;
  assert.deepEqual([b.hull, s.hull, run(null, { hull: b.hull }).hull], ['sloop', 'brigantine', 'sloop']);
  // Not owned: price and stats show, and it can't be picked. The button says why it is off.
  const v = Object.fromEntries(shipsView(DATA, bank(200)).map(x => [x.id, x]));
  assert.deepEqual(v.frigate, { id: 'frigate', name: 'Frigate', price: 350, owned: false, picked: false, canBuy: false, why: 'short', short: 150 });
  assert.deepEqual([v.sloop, v.brigantine, v.frigate].map(buttonWords), ['Picked', 'Buy for 150', 'Need 150 more']);
  assert.equal(buttonWords({ ...v.brigantine, owned: true }), 'Pick');
});

test('HULL-2 (screen) each hull\'s stats are in plain words, and buying asks first, saying a ship can\'t be sold back', () => {
  // Three sizes and two turn rates, set here so every word shows.
  const d = data(x => {
    Object.assign(x.hulls.sloop, { hull: 100, speedPxPerSec: 80, turnDegPerSec: 360, radiusPx: 8 });
    Object.assign(x.hulls.brigantine, { hull: 120, speedPxPerSec: 76, turnDegPerSec: 360, radiusPx: 9 });
    Object.assign(x.hulls.frigate, { hull: 180, speedPxPerSec: 70, turnDegPerSec: 240, radiusPx: 10 });
  });
  assert.deepEqual(statWords(d, 'sloop'), ['100 hull', 'Speed 80', 'Turns fast', 'Small target', 'Guns: Deck Cannons']);
  assert.deepEqual(statWords(d, 'brigantine'), ['120 hull', 'Speed 76', 'Turns fast', 'Medium target', 'Guns: Deck Cannons, Swivel Gun']);
  assert.deepEqual(statWords(d, 'frigate'), ['180 hull', 'Speed 70', 'Turns slowly', 'Large target', 'Guns: Deck Cannons level 2']);
  // The real numbers show too.
  for (const id of HULLS) assert.deepEqual(statWords(DATA, id).slice(0, 2), [`${DATA.hulls[id].hull} hull`, `Speed ${DATA.hulls[id].speedPxPerSec}`]);
  assert.equal(askWords(DATA, 'frigate'), 'Buy the Frigate for 350 doubloons? A ship can\'t be sold back.');
  assert.equal(askWords(data(d => { d.meta.refundHulls = true; }), 'frigate'), 'Buy the Frigate for 350 doubloons?');
});

test('HULL-2 MOVE-1 the Ships screen opens from the title and the Shipyard, goes back there, and never opens in a run', () => {
  const f = createFlow();
  assert.equal(flowEvent(f, 'ships'), 'ships');
  assert.equal(canTick(f), false);
  assert.equal(flowEvent(f, 'start'), 'ships', 'no run starts under it');
  assert.equal(flowEvent(f, 'portrait'), 'rotate');
  assert.equal(flowEvent(f, 'landscape'), 'ships');
  assert.equal(flowEvent(f, 'shipsBack'), 'title');
  for (const from of ['title', 'over']) {
    const g = createFlow();
    if (from === 'over') { flowEvent(g, 'start'); flowEvent(g, 'runOver'); }
    flowEvent(g, 'shipyard');
    assert.equal(flowEvent(g, 'ships'), 'ships');
    assert.equal(flowEvent(g, 'shipsBack'), 'shipyard');
    assert.equal(flowEvent(g, 'shipyardBack'), from);
  }
  const g = createFlow(); flowEvent(g, 'start');
  assert.equal(flowEvent(g, 'ships'), 'play');
  flowEvent(g, 'port');
  assert.equal(flowEvent(g, 'ships'), 'port');
});

test('HULL-3 a run\'s hull sets max hull, speed, turn rate and starting weapons; ranks and crew add to it', () => {
  for (const id of HULLS) {
    const h = DATA.hulls[id], s = run(null, { hull: id });
    assert.deepEqual([s.hull, s.ship.hull, s.ship.maxHull, s.stats.speedPxPerSec, s.weapons], [id, h.hull, h.hull, h.speedPxPerSec, h.startWeapons]);
    // Turn rate: half a second of a turn from east to west.
    s.ship.vx = -h.speedPxPerSec; s.ship.heading = 0;
    ticks(s, 6, { mx: -1, my: 0 });
    assert.ok(near(Math.abs(s.ship.heading), h.turnDegPerSec * Math.PI / 180 * 0.1, 1e-9), `${id} turns ${s.ship.heading}`);
    // Everything else is the same.
    assert.deepEqual([s.stats.pickupRadiusPx, s.stats.damageMult, s.rerolls], [DATA.ship.pickupRadiusPx, 1, DATA.levelUp.rerolls]);
    const r = run(null, { hull: id, ranks: { hullPlanks: 2, sailCloth: 2 } });
    assert.equal(r.ship.hull, h.hull + 20);
    applyUpgrade(r, { kind: 'newCrew', id: 'sailmaker' });
    assert.ok(near(r.stats.speedPxPerSec, h.speedPxPerSec * (1 + (10 + DATA.crew.sailmaker.speedPct) / 100)));
  }
  assert.deepEqual(DATA.hulls.brigantine.startWeapons.map(w => w.level), [1, 1], 'a run never changes the data');
  const s = run(null, { hull: 'brigantine' }); applyUpgrade(s, { kind: 'weaponLevel', id: 'deckCannons' });
  assert.equal(DATA.hulls.brigantine.startWeapons[0].level, 1);
  for (const id of [undefined, null, 'galleon', 'constructor']) assert.equal(run(null, { hull: id }).hull, 'sloop');
  assert.equal(run(d => { d.ship.hull = 70; }).ship.hull, 70, 'the Sloop reads ship.*');
});

test('HULL-3 every rule that measures from ship.radiusPx uses the hull\'s radius: touch, cannonballs, gems and crates', () => {
  for (const id of HULLS) {
    const R = DATA.hulls[id].radiusPx;
    const still = d => { d.foes.raider.speedPxPerSec = 0; d.weapons.deckCannons.rangePx = 0; d.weapons.swivelGun.rangePx = 0; d.crowd.touchSlackPx = 0; };
    for (const [off, hit] of [[-0.05, true], [0.05, false]]) {
      const s = run(still, { hull: id });
      spawnFoe(s, 'raider', R + DATA.foes.raider.radiusPx + off, 0);
      ticks(s, 1);
      assert.equal(s.ship.hull < s.ship.maxHull, hit, `${id}: touch at ${off}`);
      const b = run(still, { hull: id }), fs = b.foeShots, i = fs.n++;
      fs.x[i] = R + 2 + off; fs.y[i] = 0; fs.vx[i] = 0; fs.vy[i] = 0; fs.left[i] = 100; fs.dmg[i] = 5; fs.r[i] = 2; fs.kind[i] = 0;
      ticks(b, 1);
      assert.equal(b.ship.hull < b.ship.maxHull, hit, `${id}: a shot at ${off}`);
      const c = run(still, { hull: id }), cr = c.crates, k = cr.n++;
      c.ship.hull -= 50; cr.x[k] = R + DATA.flotsam.radiusPx + off; cr.y[k] = 0; cr.born[k] = 1;
      ticks(c, 1);
      assert.equal(c.crates.n === 0, hit, `${id}: a crate at ${off}`);
    }
  }
});

test('HULL-5 Refund All refunds the ranks only: hulls stay owned and picked, and their price is not paid back', () => {
  const st = store(bank(300));
  changeShipyard(st, DATA, 'buy', 'hullPlanks');
  changeShips(st, DATA, 'buy', 'brigantine');
  assert.equal(saved(st).doubloons, 110);
  assert.equal(changeShipyard(st, DATA, 'refund').back, 40);
  assert.deepEqual([saved(st).doubloons, saved(st).ranks, saved(st).hulls, saved(st).hull], [150, {}, ['sloop', 'brigantine'], 'brigantine']);
  assert.equal(changeShipyard(st, DATA, 'refund').error, 'nothing', 'a hull alone is nothing to refund');
});

test('HULL-5 (open item 2) meta.refundHulls on: Refund All also sells back the hulls, at the price paid', () => {
  assert.equal(DATA.meta.refundHulls, false);
  const on = data(d => { d.meta.refundHulls = true; d.hulls.brigantine.price = 999; });
  const b = buyHull(DATA, bank(150), 'brigantine').bank;
  assert.equal(refundValue(on, b), 150);
  const r = refundAll(on, { ...b, hulls: [...b.hulls, 'galleon'] });
  assert.deepEqual([r.bank.doubloons, r.bank.hulls, r.bank.hull, r.bank.paid.hulls], [150, ['sloop', 'galleon'], 'sloop', {}]);
  assert.equal(refundAll(on, r.bank).error, 'nothing');
});

test('HULL-6 DET-7 a run with a hull replays identically from its seed, inputs, ranks and hull; the results name the hull by the seed', () => {
  const d = data(x => { x.leg.durationSec = 20; x.boss.hp = 400; });
  const a = createRun(d, { seed: 77, ranks: { gunCrew: 1 }, hull: 'frigate' }), log = [], prints = [];
  for (let k = 0; k < 200000 && running(a); k++) { const i = botInput(a); log.push(i); step(a, i); a.ev.n = 0; prints.push(fingerprint(a)); }
  const res = results(a);
  assert.equal(res.hull, 'frigate');
  const b = createRun(d, { seed: res.seed, ranks: res.ranks, hull: res.hull });
  log.forEach((i, k) => { step(b, i); b.ev.n = 0; if (fingerprint(b) !== prints[k]) assert.fail(`step ${k + 1} differs`); });
  assert.deepEqual(results(b), res);
  assert.equal(resultText(DATA, res, null).seed, 'Run seed 77 · Frigate');
  const c = createRun(d, { seed: res.seed, ranks: res.ranks });
  step(c, log[0]);
  assert.notEqual(fingerprint(c), prints[0], 'and the hull matters');
});

test('HULL-6 the bot sails the Sloop unless it is given a hull', () => {
  assert.equal(createRun(DATA, { seed: 1 }).hull, 'sloop');
});

test('RUN-8 META-7 a ?hull= run is a test run: it banks nothing and leaves the hulls and paint alone', () => {
  assert.equal(isTestRun({ hull: 'frigate' }), true);
  const st = store(bank(20, { paint: { sail: 'storm', trim: 'gold' } })), before = st.getItem(KEY);
  const s = run(null, { hull: 'frigate' }); s.goldEarned = 500; command(s, 'quit');
  finishRun(s, st, DATA, { bank: !isTestRun({ hull: 'frigate' }) });
  assert.equal(st.getItem(KEY), before);
});
