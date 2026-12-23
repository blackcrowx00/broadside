// Hull classes (HULL-1 to HULL-6; HULL-4 is in project.test.js with the other data checks).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, running, results, fingerprint, applyUpgrade, spawnFoe, dropGem, dropCoin, upgradePool, fireFoeShot } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { buyHull, pickHull, shipsView, buyLevel, levelOf, topLevel, cleanHullLevels } from '../../web/engine/hulls.js';
import { topXp } from '../../web/engine/captain.js';
import { refundAll, refundValue } from '../../web/engine/shipyard.js';
import { emptySave, loadSave, migrateSave, bankDoubloons, changeShips, changeShipyard } from '../../web/js/save.js';
import { finishRun, resultText, isTestRun } from '../../web/js/results.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { statWords, specialWords, nextWords, levelButton, levelGives, buttonWords, askWords, shipsMessage } from '../../web/js/ships.js';
import { data, run, ticks, near } from './helpers.js';

const KEY = DATA.save.key, HULLS = Object.keys(DATA.hulls);
// A captain at the top level, sailing the Sloop; the levels' locks have tests of their own (CPT-4).
const bank = (doubloons, more = {}) => ({ ...emptySave(DATA), captainXp: topXp(DATA), hull: 'sloop', doubloons, ...more });
function store(v) {
  const m = new Map(v ? [[KEY, JSON.stringify(v)]] : []);
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, x) => m.set(k, String(x)) };
}
const saved = st => JSON.parse(st.getItem(KEY));

test('HULL-1 the raft is owned from the start and the Sloop is a gift; the others are bought once, in any order, and a bought hull is picked', () => {
  const total = HULLS.reduce((a, id) => a + DATA.hulls[id].price, 0), b = bank(total, { bossWins: 1 }), copy = structuredClone(b); // HULL-14: the win the Flying Dutchman needs
  assert.deepEqual([emptySave(DATA).hulls, emptySave(DATA).hull], [['junkyardRaft', 'sloop'], 'junkyardRaft']);
  for (const order of [HULLS.slice(2), HULLS.slice(2).reverse()]) {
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
  for (const id of ['longboat', 'constructor', '__proto__', undefined, null]) assert.equal(buyHull(DATA, bank(9999), id).error, 'unknown');
});

test('HULL-1 META-7 buying, picking and painting are written at once; if that fails nothing has changed', () => {
  const st = store(bank(200));
  assert.equal(changeShips(st, DATA, 'buy', 'brigantine').save.doubloons, 50);
  assert.deepEqual([saved(st).doubloons, saved(st).hulls, saved(st).hull], [50, ['junkyardRaft', 'sloop', 'brigantine'], 'brigantine']);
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
  assert.equal(pickHull(DATA, b, 'longboat').error, 'unknown');
  const s = run(null, { hull: b.hull });
  b = pickHull(DATA, b, 'sloop').bank;
  assert.deepEqual([b.hull, s.hull, run(null, { hull: b.hull }).hull], ['sloop', 'brigantine', 'sloop']);
  // Not owned: price and stats show, and it can't be picked. The button says why it is off.
  const v = Object.fromEntries(shipsView(DATA, bank(200)).map(x => [x.id, x]));
  assert.deepEqual(v.frigate, { id: 'frigate', name: 'Frigate', price: 350, owned: false, picked: false, opens: 7, locked: false, canBuy: false, why: 'short', short: 150, level: 0, levelCost: null, levelShort: 0 });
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
    assert.deepEqual([s.hull, s.ship.hull, s.ship.maxHull, s.stats.speedPxPerSec, s.weapons], [id, h.hull, h.hull, h.speedPxPerSec, h.randomWeapon ? [{ id: s.weapons[0].id, level: h.randomWeapon }] : h.startWeapons]);
    // Turn rate: half a second of a turn from east to west.
    s.ship.vx = -h.speedPxPerSec; s.ship.heading = 0;
    ticks(s, 6, { mx: -1, my: 0 });
    assert.ok(near(Math.abs(s.ship.heading), h.turnDegPerSec * Math.PI / 180 * 0.1, 1e-9), `${id} turns ${s.ship.heading}`);
    // Everything else is the same.
    const own = h.special || {}; // HULL-7
    assert.deepEqual([s.stats.pickupRadiusPx, s.stats.blastMult, s.stats.damageMult, s.rerolls], [DATA.ship.pickupRadiusPx * (1 + (own.pickupPct || 0) / 100), 1 + (own.blastPct || 0) / 100, 1, DATA.levelUp.rerolls]);
    const r = run(null, { hull: id, ranks: { hullPlanks: 2, sailCloth: 2 } });
    assert.equal(r.ship.hull, h.hull + 20);
    applyUpgrade(r, { kind: 'newCrew', id: 'sailmaker' });
    assert.ok(near(r.stats.speedPxPerSec, h.speedPxPerSec * (1 + (10 + DATA.crew.sailmaker.speedPct) / 100)));
  }
  assert.deepEqual(DATA.hulls.brigantine.startWeapons.map(w => w.level), [1, 1], 'a run never changes the data');
  const s = run(null, { hull: 'brigantine' }); applyUpgrade(s, { kind: 'weaponLevel', id: 'deckCannons' });
  assert.equal(DATA.hulls.brigantine.startWeapons[0].level, 1);
  for (const id of [undefined, null, 'longboat', 'constructor']) assert.equal(run(null, { hull: id }).hull, 'sloop');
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
  assert.deepEqual([saved(st).doubloons, saved(st).ranks, saved(st).hulls, saved(st).hull], [150, {}, ['junkyardRaft', 'sloop', 'brigantine'], 'brigantine']);
  assert.equal(changeShipyard(st, DATA, 'refund').error, 'nothing', 'a hull alone is nothing to refund');
});

test('HULL-5 (open item 2) meta.refundHulls on: Refund All also sells back the hulls, at the price paid', () => {
  assert.equal(DATA.meta.refundHulls, false);
  const on = data(d => { d.meta.refundHulls = true; d.hulls.brigantine.price = 999; });
  const b = buyHull(DATA, bank(150), 'brigantine').bank;
  assert.equal(refundValue(on, b), 150);
  const r = refundAll(on, { ...b, hulls: [...b.hulls, 'longboat'] });
  assert.deepEqual([r.bank.doubloons, r.bank.hulls, r.bank.hull, r.bank.paid.hulls], [150, ['junkyardRaft', 'sloop', 'longboat'], 'junkyardRaft', {}]);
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

// --- Specials (HULL-7) and ship levels (SHIP rules) ---
const TOP = topLevel(DATA), startOf = seed => run(null, { seed, hull: 'junkyardRaft' }).weapons;
const levelled = (id, n, more) => { let b = bank(9999, { hulls: ['sloop', id], hull: id, ...more }); for (let k = 0; k < n; k++) b = buyLevel(DATA, b, id).bank; return b; };

test('HULL-7 the Schooner picks up from further away; the Bomb Ketch\'s kegs and shells burst wider, evolved ones too', () => {
  const s = run(null, { hull: 'schooner' }), R = DATA.ship.pickupRadiusPx;
  assert.ok(near(s.stats.pickupRadiusPx, R * 1.3));
  dropGem(s, R * 1.2, 0, 1); ticks(s, 1); assert.equal(s.gems.pull[0], 1, 'a gem out of the Sloop\'s reach comes');
  const a = run(null, { hull: 'sloop' }); dropGem(a, R * 1.2, 0, 1); ticks(a, 1); assert.equal(a.gems.pull[0], 0);
  applyUpgrade(s, { kind: 'newCrew', id: 'lookout' });
  assert.ok(near(s.stats.pickupRadiusPx, R * (1.3 + DATA.crew.lookout.pickupPct / 100)), 'adds to the crew\'s');
  const guns = [{ id: 'mortar', level: 1 }, { id: 'powderKegs', level: 4 }, { id: 'deckCannons', level: 1 }];
  const k = run(null, { hull: 'bombKetch', weapons: guns }), p = run(null, { hull: 'sloop', weapons: guns });
  for (const i of [0, 1]) assert.ok(near(k.guns[i].blastPx, p.guns[i].blastPx * 1.25));
  assert.deepEqual([k.guns[2].damage, k.guns[2].blastPx], [p.guns[2].damage, p.guns[2].blastPx]);
  const wake = [{ id: 'blackpowderWake', from: 'powderKegs' }];
  assert.ok(near(run(null, { hull: 'bombKetch', weapons: wake }).guns[0].blastPx, run(null, { weapons: wake }).guns[0].blastPx * 1.25));
  // The shell goes for the farther foe; the nearer one, just outside the plain blast, is hurt by the wider one.
  const burst = hull => {
    const s = run(d => { d.foes.raider.speedPxPerSec = 0; }, { hull, weapons: [{ id: 'mortar', level: 1 }] }), near0 = DATA.weapons.mortar.blastPx + DATA.foes.raider.radiusPx;
    spawnFoe(s, 'raider', 60, 0); spawnFoe(s, 'raider', 60 + near0 * 1.1, 0);
    for (const i of [0, 1]) s.foes.hp[i] = 1e6;
    ticks(s, 90);
    return [s.foes.hp[1] < 1e6, s.foes.hp[0] < 1e6];
  };
  assert.deepEqual([burst('sloop'), burst('bombKetch')], [[true, false], [true, true]]);
});

test('HULL-9 DET-4 the Junkyard Raft starts with one weapon at random: every weapon comes up, the same seed gives the same one, and nothing else changes', () => {
  const h = DATA.hulls.junkyardRaft, all = Object.keys(DATA.weapons).filter(k => k !== 'maxLevel'), seen = {}, N = 3000;
  for (let seed = 1; seed <= N; seed++) {
    const w = startOf(seed);
    assert.deepEqual([w.length, w[0].level], [1, h.randomWeapon]);
    seen[w[0].id] = (seen[w[0].id] || 0) + 1;
  }
  assert.deepEqual(Object.keys(seen).sort(), [...all].sort());
  for (const id of all) assert.ok(Math.abs(seen[id] / N - 1 / all.length) < 0.025, `${id} ${seen[id]}`);
  assert.deepEqual(startOf(77), startOf(77));
  const a = run(null, { seed: 5, hull: 'junkyardRaft' }), b = run(null, { seed: 5 });
  for (const k of ['sea', 'loot', 'tavern', 'whirl', 'boss']) assert.equal(a.rng[k].s, b.rng[k].s, k);
  assert.deepEqual(run(null, { hull: 'junkyardRaft', weapons: [{ id: 'mortar', level: 2 }] }).weapons, [{ id: 'mortar', level: 2 }], 'a test run\'s own weapons win');
  assert.deepEqual(h.startWeapons, [], 'the data is never changed');
  assert.equal(statWords(DATA, 'junkyardRaft').at(-1), 'Guns: a surprise every run');
});

test('HULL-9 GOLD-2 the raft\'s coins are worth 30% more, on top of the Quartermaster\'s', () => {
  const earned = (hull, crew) => { const s = run(null, { hull, crew }); for (let k = 0; k < 10; k++) { dropCoin(s, 0, 0, 10); ticks(s, 1); } return [s.ship.gold, s.goldEarned]; };
  assert.deepEqual(earned('sloop'), [100, 100]);
  assert.deepEqual(earned('junkyardRaft'), [130, 130]);
  const q = 100 + 30 + DATA.crew.quartermaster.goldPct * 2;
  assert.deepEqual(earned('junkyardRaft', [{ id: 'quartermaster', level: 2 }]), [q, q]);
});

test('HULL-10 FOE-4 a foe that touches the Turtle Ship is hurt by its spikes, once a touch, and the results say so', () => {
  const ram = (hull, more = {}, level = 0) => {
    const s = run(d => { d.foes.raider.speedPxPerSec = 0; d.weapons.deckCannons.rangePx = 0; }, { hull, hullLevel: level, ...more });
    spawnFoe(s, 'raider', DATA.hulls[hull].radiusPx, 0); s.foes.hp[0] = 1e6;
    ticks(s, 1); const once = 1e6 - s.foes.hp[0];
    ticks(s, 5); assert.equal(1e6 - s.foes.hp[0], once, 'not again before the next touch');
    return [once, s];
  };
  assert.equal(ram('sloop')[0], 0);
  const [hurt, s] = ram('turtleShip');
  assert.equal(hurt, 60);
  assert.ok(s.ship.hull < s.ship.maxHull, 'the ship is still hurt by the touch');
  assert.ok(near(ram('turtleShip', { ranks: { gunCrew: 2 } })[0], 66), 'the damage bonus counts');
  const line = results(s).damage.find(x => x.id === 'ironSpikes');
  assert.deepEqual([line.name, line.total], ['Iron Spikes', 60]);
  assert.equal(results(ram('sloop')[1]).damage.some(x => x.id === 'ironSpikes'), false);
  // Fort Barnacle too, when it touches the ship (BOSS-8: not in its first seconds, while nobody moves).
  const b = run(d => { d.weapons.deckCannons.rangePx = 0; }, { hull: 'turtleShip', god: true, bossAge: 0 }), at = () => b.foes.uid.indexOf(b.boss.uid);
  ticks(b, DATA.boss.introSec * DATA.sim.tickHz + 5);
  const hp0 = b.foes.hp[at()];
  b.ship.x = b.foes.x[at()] - b.foes.r[at()] - 9; b.ship.y = b.foes.y[at()]; ticks(b, 1);
  assert.equal(hp0 - b.foes.hp[at()], 60, 'bosses that touch the ship too');
  // One that never touches is never hurt.
  const far = run(d => { d.foes.raider.speedPxPerSec = 0; d.weapons.deckCannons.rangePx = 0; }, { hull: 'turtleShip' });
  spawnFoe(far, 'raider', 60, 0); const hp = far.foes.hp[0]; ticks(far, 60); assert.equal(far.foes.hp[0], hp);
});

test('SHIP-1 SHIP-2 levels are bought one at a time, for an owned ship only, up to the top', () => {
  let b = bank(1000); const copy = structuredClone(b);
  assert.equal(levelOf(DATA, b, 'sloop'), 0);
  for (let n = 1; n <= TOP; n++) {
    const r = buyLevel(DATA, b, 'sloop');
    assert.deepEqual([r.level, r.cost, r.bank.doubloons], [n, DATA.hullLevels.costs[n - 1], b.doubloons - r.cost]);
    b = r.bank; assert.equal(levelOf(DATA, b, 'sloop'), n);
  }
  assert.equal(b.doubloons, 100);
  assert.equal(buyLevel(DATA, b, 'sloop').error, 'max');
  assert.deepEqual(bank(1000), copy, 'pure');
  assert.deepEqual(buyLevel(DATA, bank(59), 'sloop'), { error: 'short', short: 1 });
  assert.equal(buyLevel(DATA, bank(999), 'brigantine').error, 'notOwned');
  for (const id of ['longboat', 'constructor', undefined]) assert.equal(buyLevel(DATA, bank(999), id).error, 'unknown');
  assert.equal(levelOf(DATA, levelled('frigate', 3), 'sloop'), 0, 'each ship has its own');
});

test('SHIP-3 SHIP-4 each level gives what it says, on top of the Shipyard, and a run without a level is as before', () => {
  for (const id of HULLS) {
    const h = DATA.hulls[id], at = n => run(null, { hull: id, hullLevel: n, ranks: { hullPlanks: 1, gunCrew: 1, sailCloth: 1 } });
    const seen = [0, 1, 2, 3, 4, 5].map(n => { const s = at(n); return [s.ship.hull - h.hull, s.ship.maxHull - h.hull, Math.round((s.stats.speedPxPerSec / h.speedPxPerSec - 1) * 100), Math.round((s.stats.damageMult - 1) * 100)]; });
    assert.deepEqual(seen, [[10, 10, 5, 5], [20, 20, 5, 5], [20, 20, 8, 5], [20, 20, 8, 10], [30, 30, 8, 10], [30, 30, 8, 10]], id);
    const four = at(4), five = at(5), guns = s => s.weapons.map(w => `${w.id} ${w.level}`).join();
    if (!h.randomWeapon) assert.equal(guns(four), h.startWeapons.map(w => `${w.id} ${w.level}`).join(), 'nothing of level 5 early');
    const gain = { sloop: () => five.rerolls - four.rerolls === 1, brigantine: () => guns(five) === 'deckCannons 1,swivelGun 2', frigate: () => guns(five) === 'deckCannons 3',
      schooner: () => near(four.stats.pickupRadiusPx, DATA.ship.pickupRadiusPx * 1.3) && near(five.stats.pickupRadiusPx, DATA.ship.pickupRadiusPx * 1.5),
      bombKetch: () => near(four.stats.blastMult, 1.25) && near(five.stats.blastMult, 1.4),
      junkyardRaft: () => four.stats.goldPct === 30 && five.stats.goldPct === 50 && guns(four) === guns(five), turtleShip: () => four.stats.spikeDamage === 60 && five.stats.spikeDamage === 90,
      galleon: () => guns(five) === 'deckCannons 2', flyingDutchman: () => four.stats.hullPerSink === 0 && near(five.stats.hullPerSink, 0.1) };
    assert.ok(gain[id](), id);
    assert.equal(fingerprint(run(null, { hull: id })), fingerprint(run(null, { hull: id, hullLevel: 0 })));
  }
  for (const [bad, want] of [[99, 5], [-3, 0], [2.9, 2], ['x', 0], [null, 0], [undefined, 0], [NaN, 0], [Infinity, 0], ['3', 3]]) assert.equal(run(null, { hullLevel: bad }).hullLevel, want, String(bad));
  assert.deepEqual(DATA.hulls.brigantine.startWeapons.map(w => w.level), [1, 1], 'the data is never changed');
});

test('SHIP-5 Refund All gives back what the levels cost when bought, resets them all, and leaves the ships', () => {
  const st = store(levelled('brigantine', 3, { doubloons: 1000 }));
  assert.equal(saved(st).doubloons, 640);
  changeShips(st, DATA, 'level', 'sloop'); changeShipyard(st, DATA, 'buy', 'hullPlanks');
  const dearer = data(d => { d.hullLevels.costs = [500, 500, 500, 500, 500]; });
  assert.equal(refundValue(dearer, saved(st)), 360 + 60 + 40, 'what was paid, not today\'s price');
  assert.equal(changeShipyard(st, dearer, 'refund').back, 460);
  const s = saved(st);
  assert.deepEqual([s.doubloons, s.hulls, s.hull, 'hullLevels' in s, s.ranks], [1000, ['junkyardRaft', 'sloop', 'brigantine'], 'brigantine', false, {}]);
  assert.equal(changeShipyard(st, DATA, 'refund').error, 'nothing');
});

test('SHIP-6 META-7 levels are saved at once and stay through a run\'s bank and a reload; a broken record costs nobody a level they can read, and older saves are as they were', () => {
  const st = store(bank(200, { paint: { sail: 'storm', trim: 'gold' } }));
  const r = changeShips(st, DATA, 'level', 'sloop');
  assert.deepEqual([r.level, saved(st).hullLevels, saved(st).doubloons, saved(st).version], [1, { sloop: [60] }, 140, 3]);
  bankDoubloons(st, DATA, 5); changeShips(st, DATA, 'trim', 'red');
  assert.deepEqual([loadSave(st, DATA).hullLevels, loadSave(st, DATA).doubloons], [{ sloop: [60] }, 145]);
  assert.equal(changeShips(st, DATA, 'level', 'sloop').level, 2);
  const full = { ...st, setItem() { throw new Error('QuotaExceededError'); } };
  const lost = changeShips(full, DATA, 'level', 'sloop');
  assert.match(shipsMessage(DATA, 'level', 'sloop', changeShips({ ...store(bank(200)), setItem() { throw new Error('full'); } }, DATA, 'level', 'sloop')), /couldn't save.*no doubloons were spent/i);
  assert.equal(lost.error, 'short');
  assert.equal('hullLevels' in emptySave(DATA), false);
  for (const v of [null, 7, 'x', [], {}, { sloop: [] }, { sloop: 3 }, { sloop: 'x' }]) assert.equal('hullLevels' in migrateSave({ version: 3, hullLevels: v }, DATA), false, JSON.stringify(v));
  assert.deepEqual(cleanHullLevels(DATA, { sloop: [60, null, -4], longboat: [1, 2] }), { sloop: [60, 120, 180], longboat: [1, 2] }, 'a price that can\'t be read is today\'s; a newer game\'s ship is kept');
  // More levels than this game has count as its top level, and all come back.
  const many = bank(0, { hullLevels: { sloop: [60, 120, 180, 240, 300, 360], longboat: [50] } });
  assert.equal(levelOf(DATA, many, 'sloop'), TOP);
  const back = refundAll(DATA, many);
  assert.deepEqual([back.back, back.bank.hullLevels], [1260, { longboat: [50] }]);
});

test('SHIP-7 DET-7 a replay needs the ship\'s level, and the results show it', () => {
  const d = data(x => { x.leg.durationSec = 10; }), opts = { seed: 9, hull: 'schooner', hullLevel: 5 };
  const a = createRun(d, opts), log = [];
  for (let k = 0; k < 900; k++) { const i = botInput(a); log.push(i); step(a, i); a.ev.n = 0; }
  const res = results(a), again = createRun(d, { seed: res.seed, hull: res.hull, hullLevel: res.hullLevel }), plain = createRun(d, { seed: res.seed, hull: res.hull });
  for (const i of log) { step(again, i); again.ev.n = 0; step(plain, i); plain.ev.n = 0; }
  assert.equal(fingerprint(again), fingerprint(a)); assert.notEqual(fingerprint(plain), fingerprint(a));
  assert.equal(resultText(DATA, res, null).seed, 'Run seed 9 · Schooner level 5');
});

test('HULL-8 SHIP-1 (screen) each card says what is special, what the next level gives and costs, and why it can\'t be bought', () => {
  assert.deepEqual(HULLS.map(id => specialWords(DATA, id)), ['Finds 30% more gold', '', '', 'Picks up from 30% further', '', 'Explosions 25% bigger', 'Spikes: 60 damage to rammers', 'Room for 7 weapons, not 6', 'Sails through rocks and islands']);
  assert.deepEqual(HULLS.map(id => levelGives(DATA, id, TOP)), ['+20% gold', '+1 reroll a run', 'Swivel Gun level 2', '+20% pickup reach', 'Deck Cannons level 3', '+15% blast size', '+30 spike damage', 'Deck Cannons level 2', '+0.1 hull a sink']);
  assert.deepEqual([specialWords(DATA, 'schooner', TOP), specialWords(DATA, 'bombKetch', TOP), specialWords(DATA, 'sloop', TOP)], ['Picks up from 50% further', 'Explosions 40% bigger', '1 more reroll each run']);
  assert.deepEqual([1, 2, 3, 4].map(n => levelGives(DATA, 'sloop', n)), ['+10 hull', '+3% speed', '+5% damage', '+10 hull']);
  assert.deepEqual(statWords(DATA, 'frigate', 5).slice(0, 2).concat(statWords(DATA, 'frigate', 5).at(-1)), [`${DATA.hulls.frigate.hull + 20} hull`, 'Speed 72', 'Guns: Deck Cannons level 3']);
  const view = (b, id) => shipsView(DATA, b).find(v => v.id === id), words = v => [nextWords(DATA, v), levelButton(v)];
  assert.deepEqual(words(view(bank(60), 'sloop')), ['+10 hull', 'Level 1: 60']);
  assert.deepEqual(words(view(bank(10), 'sloop')), ['+10 hull', 'Need 50 more']);
  assert.deepEqual(words(view(levelled('sloop', TOP), 'sloop')), ['', 'Top level']);
  assert.equal(nextWords(DATA, view(bank(999), 'frigate')), '', 'nothing to buy on a ship you don\'t own');
  assert.equal(shipsMessage(DATA, 'level', 'schooner', { level: 5 }), 'The Schooner is now level 5: +20% pickup reach. Saved.');
});

// --- The Galleon and the Flying Dutchman (0.4.10) ---
test('HULL-11 GUN-2 the Galleon has room for a seventh weapon, in the cards too; every other ship stops at six', () => {
  const ids = Object.keys(DATA.weapons).filter(id => DATA.weapons[id].kind);
  for (const id of HULLS) {
    const s = run(null, { hull: id }), want = DATA.slots.weapons + (id === 'galleon' ? 1 : 0);
    let last; for (const w of ids) if (!s.weapons.some(x => x.id === w)) last = applyUpgrade(s, { kind: 'newWeapon', id: w });
    assert.deepEqual([s.weapons.length, last.error], [want, 'no free weapon slot'], id);
    assert.ok(!upgradePool(s).some(x => x.item.kind === 'newWeapon'), id);
    s.weapons.pop(); assert.ok(upgradePool(s).some(x => x.item.kind === 'newWeapon'), id);
  }
});

const island = (s, x, y, r = 40) => { const f = { kind: 'island', x, y, r }, big = { leg: 0, x0: -1, y0: -1, w: 2, cellPx: 1e6, grid: [f, f, f, f], all: [f] }; Object.defineProperty(s, 'terrain', { get: () => big, set: () => {} }); return f; };
test('HULL-12 TERR-4 the Flying Dutchman sails straight through an island at full speed; another ship is stopped', () => {
  for (const [hull, through] of [['flyingDutchman', true], ['schooner', false]]) {
    const s = run(null, { hull, god: true }); island(s, 100, 0); s.guns = [];
    ticks(s, 180, { mx: 1, my: 0 });
    assert.equal(s.ship.x > 145, through, `${hull} at ${s.ship.x}`);
    if (through) assert.ok(near(s.ship.vx, s.stats.speedPxPerSec));
  }
  assert.equal(run(null, { hull: 'flyingDutchman' }).stats.weedProof, true);
  assert.equal(run(null, { hull: 'sloop' }).stats.weedProof, false);
});
test('HULL-12 an island is no shelter for it: foes and their shots come through, and a foe left inside sails on out', () => {
  const s = run(d => { d.weapons.deckCannons.rangePx = 0; }, { hull: 'flyingDutchman', god: true }), b = island(s, 0, 0); s.guns = [];
  spawnFoe(s, 'raider', 90, 0);
  let k = 0; while (Math.hypot(s.foes.x[0] - s.ship.x, s.foes.y[0] - s.ship.y) > s.foes.r[0] + 8 + 1.5 && k++ < 900) ticks(s, 1);
  assert.ok(k < 900, 'it reached the ship in the middle of the island');
  s.ship.x = -150; s.ship.y = 0; // the ship is gone: no jump to the shore, it sails out
  let most = 0; for (let n = 0; n < 600; n++) { const x = s.foes.x[0], y = s.foes.y[0]; ticks(s, 1); most = Math.max(most, Math.hypot(s.foes.x[0] - x, s.foes.y[0] - y)); }
  assert.ok(most < 2, `moved ${most} px in a tick`); assert.ok(Math.hypot(s.foes.x[0] - b.x, s.foes.y[0] - b.y) > b.r);
  for (const [hull, hurt] of [['flyingDutchman', true], ['sloop', false]]) {
    const t = run(null, { hull }); t.guns = []; island(t, 60, 0, 40); if (hurt) t.ship.x = 40; const hp = t.ship.hull; // over its edge, or beside it
    fireFoeShot(t, 110, 0, -1, 0, DATA.foes.sloop, 0); ticks(t, 120);
    assert.equal(t.ship.hull < hp, hurt, hull);
  }
  // Only the island it is on: another one still stops a shot.
  const t = run(null, { hull: 'flyingDutchman' }), on = { kind: 'island', x: 0, y: 0, r: 40 }, other = { kind: 'island', x: 100, y: 0, r: 30 }, hp = t.ship.hull; t.guns = [];
  Object.defineProperty(t, 'terrain', { get: () => ({ leg: 0, x0: -1, y0: -1, w: 3, cellPx: 60, grid: [on, on, other, on, on, other, on, on, other], all: [on, other] }), set: () => {} });
  fireFoeShot(t, 140, 0, -1, 0, { ...DATA.foes.sloop, shotRangePx: 400 }, 0); ticks(t, 120);
  assert.equal(t.ship.hull, hp); assert.equal(t.foeShots.n, 0);
});

test('HULL-13 FOE-2 a crowd pushes a big ship less, by its pushCutPct', () => {
  const shove = hull => { const s = run(d => { d.foes.raider.speedPxPerSec = 0; d.crowd.strength = 0; }, { hull, god: true }); s.guns = []; for (let k = 0; k < 6; k++) spawnFoe(s, 'raider', 6, 0); const x = s.ship.x; ticks(s, 1); return x - s.ship.x; };
  assert.ok(near(shove('sloop'), DATA.crowd.maxPushPx));
  for (const [id, cut] of [['bombKetch', 30], ['frigate', 50], ['turtleShip', 60], ['galleon', 75], ['brigantine', 0], ['flyingDutchman', 0]]) assert.ok(near(shove(id), DATA.crowd.maxPushPx * (1 - cut / 100)), `${id} ${shove(id)}`);
});

test('HULL-14 the Flying Dutchman can be bought only after a won run; wins are counted in the save, not in test runs', () => {
  const st = store(bank(5000)), id = 'flyingDutchman', see = () => shipsView(DATA, loadSave(st, DATA)).find(v => v.id === id);
  assert.deepEqual([see().why, see().canBuy, buttonWords(see())], ['needsWin', false, 'Beat the boss first']);
  assert.equal(changeShips(st, DATA, 'buy', id).error, 'needsWin'); assert.equal(saved(st).doubloons, 5000);
  const end = (ending, o) => { const s = run(); command(s, 'quit'); s.ending = ending; s.result = ending === 'victory' ? 'win' : 'loss'; return finishRun(s, st, DATA, o); };
  end('quit'); assert.ok(!('bossWins' in saved(st)), 'a lost run');
  end('victory', { bank: false }); assert.ok(!('bossWins' in saved(st)), 'a test run');
  end('victory'); end('victory'); assert.equal(saved(st).bossWins, 2);
  assert.equal(buttonWords(see()), 'Buy for 1200');
  assert.equal(changeShips(st, DATA, 'buy', id).error, undefined); assert.deepEqual([saved(st).hull, saved(st).bossWins], [id, 2]);
  for (const bad of ['x', -1, null, {}]) assert.equal(buyHull(DATA, bank(5000, { bossWins: bad }), id).error, 'needsWin');
  assert.equal(shipsView(DATA, bank(10, { bossWins: 1 })).find(v => v.id === id).why, 'short');
});
