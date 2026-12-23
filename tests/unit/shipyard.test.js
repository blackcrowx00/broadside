// The Shipyard: META-3 (ranks and costs), META-4 (Refund All), META-5 (ranks in
// a run), META-6 (the save's ranks), RUN-2 and CREW-2 (ranks part), DET-7 with
// ranks, RUN-8 (test runs and failed saves), and the screen's words and flow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, running, results, fingerprint, applyUpgrade, dropGem, dropPack, dropCrate } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { rankOf, cleanRanks, rankCost, spentOn, buyRank, refundAll, yardView, shipyardBonus } from '../../web/engine/shipyard.js';
import { topXp } from '../../web/engine/captain.js';
import { loadSave, bankDoubloons, changeShipyard, unreadableKeys } from '../../web/js/save.js';
import { finishRun, resultText, isTestRun } from '../../web/js/results.js';
import { effectWords, buyWords, costWords, yardMessage, coins } from '../../web/js/shipyard.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { iconFor } from '../../web/js/icons.js';
import * as ICONS from '../../web/art/sprites/icons.js';
import { data, run, near, ticks } from './helpers.js';

const YARD = DATA.meta.shipyard, IDS = Object.keys(YARD), KEY = DATA.save.key;
const MAX = Object.fromEntries(IDS.map(id => [id, YARD[id].maxRanks]));
// A whole save (META-7) of a captain at the top level (the locks: CPT-4) with these ranks, each paid for at the costs in the table.
const bankOf = (doubloons, ranks = {}) => ({
  version: DATA.save.version, doubloons, ranks, captainXp: topXp(DATA), hulls: ['junkyardRaft', 'sloop'], hull: 'junkyardRaft', paint: { sail: 'canvas', trim: 'blue' },
  paid: { ranks: Object.fromEntries(Object.entries(ranks).filter(([id]) => YARD[id]).map(([id, n]) => [id, Array.from({ length: Math.min(n, YARD[id].maxRanks) }, (_, k) => YARD[id].costBase + YARD[id].costStep * k)])), hulls: {} },
});
function store(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
}
const saved = st => JSON.parse(st.getItem(KEY));
const full = init => ({ ...store(init), setItem() { throw new Error('QuotaExceededError'); } });
const blocked = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); } };

// --- META-3 ------------------------------------------------------------------

test('META-3 the Shipyard sells the eight upgrades in the RULES.md table, at its costs and max ranks', () => {
  assert.deepEqual(Object.fromEntries(IDS.map(id => [id, [YARD[id].maxRanks, YARD[id].costBase, YARD[id].costStep]])), {
    hullPlanks: [5, 40, 20], gunCrew: [5, 50, 25], sailCloth: [3, 40, 20], longGlass: [3, 30, 15], spareCharts: [3, 60, 30],
    blackSpots: [2, 50, 50], seaBiscuits: [3, 50, 50], seaChest: [3, 50, 75],
  });
  assert.deepEqual([1, 2, 3, 4, 5].map(r => rankCost(DATA, 'hullPlanks', r)), [40, 60, 80, 100, 120], 'costBase + costStep × (r − 1)');
  assert.deepEqual([1, 2, 3].map(r => rankCost(DATA, 'spareCharts', r)), [60, 90, 120]);
});

test('META-3 buying a rank takes its cost and adds one rank, and changes nothing else', () => {
  const before = { ...bankOf(100, { gunCrew: 1 }), later: 'kept' };
  const copy = structuredClone(before);
  const r = buyRank(DATA, before, 'hullPlanks');
  assert.deepEqual(r.bank, { ...copy, doubloons: 60, ranks: { gunCrew: 1, hullPlanks: 1 }, paid: { ranks: { gunCrew: [50], hullPlanks: [40] }, hulls: {} } });
  assert.deepEqual([r.cost, r.rank], [40, 1]);
  assert.deepEqual(before, copy, 'the old bank is not changed (pure)');
  assert.equal(buyRank(DATA, r.bank, 'hullPlanks').bank.doubloons, 0, 'exactly enough is enough');
});

test('META-3 a rank can\'t be bought past maxRanks, without the doubloons, or for an unknown upgrade', () => {
  for (const id of IDS) {
    let b = bankOf(10000), paid = 0;
    for (let r = 1; r <= MAX[id]; r++) { const x = buyRank(DATA, b, id); assert.equal(x.cost, rankCost(DATA, id, r)); paid += x.cost; b = x.bank; }
    assert.equal(b.doubloons, 10000 - paid);
    assert.equal(buyRank(DATA, b, id).error, 'max', id);
    const c = YARD[id].costBase;
    assert.deepEqual(buyRank(DATA, bankOf(c - 1), id), { error: 'short', short: 1 });
  }
  for (const id of ['hull', 'constructor', '__proto__', undefined]) assert.equal(buyRank(DATA, bankOf(999), id).error, 'unknown');
});

// --- META-4 ------------------------------------------------------------------

test('META-4 Refund All gives back exactly what was spent and resets every rank, for every order of buying', () => {
  for (let k = 0; k < 40; k++) {
    let b = bankOf(150 + 37 * k), spent = 0;
    for (let i = 0; i < 30; i++) { const x = buyRank(DATA, b, IDS[(i * 7 + k * (i + 3)) % IDS.length]); if (!x.error) { b = x.bank; spent += x.cost; } }
    assert.ok(spent > 0);
    assert.equal(spentOn(DATA, b), spent);
    const r = refundAll(DATA, b);
    assert.equal(r.back, spent);
    assert.equal(r.bank.doubloons, 150 + 37 * k, 'back to where it began');
    assert.deepEqual(r.bank.ranks, {});
    assert.equal(refundAll(DATA, r.bank).error, 'nothing', 'a second refund pays nothing');
  }
  assert.equal(spentOn(DATA, { ranks: MAX }), 400 + 500 + 180 + 135 + 270 + 150 + 300 + 375, 'every rank');
});

test('META-4 the refund follows meta.refundShare, in whole doubloons', () => {
  assert.equal(DATA.meta.refundShare, 1);
  const half = data(d => { d.meta.refundShare = 0.5; });
  assert.equal(refundAll(half, bankOf(3, { longGlass: 2 })).bank.doubloons, 3 + Math.floor((30 + 45) / 2));
});

// --- META-5, RUN-2, CREW-2 -----------------------------------------------------

test('META-5 RUN-2 CREW-2 each rank changes a new run\'s starting stats and rerolls by exactly its row', () => {
  const plain = run();
  const read = s => ({ maxHull: s.ship.maxHull, hull: s.ship.hull, damage: s.stats.damageMult, speed: s.stats.speedPxPerSec, pickup: s.stats.pickupRadiusPx, rerolls: s.rerolls, banishes: s.banishes, pack: s.stats.packMult, gold: s.ship.gold });
  const base = read(plain);
  const want = {
    hullPlanks: r => ({ maxHull: base.maxHull + 10 * r, hull: base.hull + 10 * r }),
    gunCrew: r => ({ damage: 1 + 0.05 * r }),
    sailCloth: r => ({ speed: base.speed * (1 + 0.05 * r) }),
    longGlass: r => ({ pickup: base.pickup * (1 + 0.1 * r) }),
    spareCharts: r => ({ rerolls: base.rerolls + r }),
    blackSpots: r => ({ banishes: base.banishes + r }),
    seaBiscuits: r => ({ pack: 1 + 0.2 * r }),
    seaChest: r => ({ gold: 15 * r }),
  };
  for (const id of IDS) for (let r = 1; r <= MAX[id]; r++) {
    const got = read(run(null, { ranks: { [id]: r } })), exp = { ...base, ...want[id](r) };
    for (const k in exp) assert.ok(near(got[k], exp[k]), `${id} ${r}: ${k} ${got[k]}, want ${exp[k]}`);
  }
});

test('META-8 Black Spots really banish, Sea Biscuits mend more from packs and crates, and Sea Chest gold makes no doubloons', () => {
  const s = run(null, { ranks: { blackSpots: 2 } });
  s.pendingLevels = 1; s.ship.xp = 0; dropGem(s, 0, 0, s.ship.xpNext); ticks(s, 1);
  assert.equal(s.mode, 'levelUp');
  for (let k = 0; k < 3; k++) assert.equal(command(s, 'banish', s.picker.cards.findIndex(c => c.id && c.kind !== 'patchHull' && c.kind !== 'goldPouch')).error, undefined, `banish ${k + 1}`);
  assert.ok(command(s, 'banish', 0).error, 'and no more');
  const mended = (ranks, drop) => { const r = run(null, { ranks }); r.ship.hull = 10; drop(r, 0, 0); ticks(r, 2); return r.ship.hull - 10; };
  for (const drop of [dropPack, dropCrate]) {
    assert.ok(near(mended({}, drop), DATA.healthPack.hull), drop.name);
    assert.ok(near(mended({ seaBiscuits: 3 }, drop), DATA.healthPack.hull * 1.6), drop.name);
  }
  const g = run(null, { ranks: { seaChest: 3 } });
  assert.deepEqual([g.ship.gold, g.goldEarned], [45, 0]);
  command(g, 'quit');
  assert.deepEqual([results(g).goldAtSea, results(g).doubloons], [0, 0]);
});

test('CREW-2 Shipyard percentages add to the crew\'s, they do not multiply', () => {
  const s = run(null, { ranks: { gunCrew: 2, hullPlanks: 1 } });
  assert.deepEqual(applyUpgrade(s, { kind: 'newCrew', id: 'masterGunner' }), { ok: true });
  assert.ok(near(s.stats.damageMult, 1 + (2 * YARD.gunCrew.damagePct + DATA.crew.masterGunner.damagePct) / 100));
  assert.equal(s.ship.maxHull, DATA.ship.hull + YARD.hullPlanks.maxHull);
});

test('META-5 ranks bought or refunded after a run has begun don\'t touch that run', () => {
  const ranks = { hullPlanks: 1 };
  const s = run(null, { ranks });
  ranks.hullPlanks = 5;
  assert.equal(s.ranks.hullPlanks, 1);
  assert.equal(s.ship.maxHull, DATA.ship.hull + YARD.hullPlanks.maxHull);
});

test('DET-7 META-5 a run with ranks replays identically from its seed, inputs and ranks', () => {
  const d = data(x => { x.leg.durationSec = 20; x.boss.hp = 400; });
  const ranks = { hullPlanks: 3, gunCrew: 2, sailCloth: 1, longGlass: 3, spareCharts: 2 };
  const a = createRun(d, { seed: 77, ranks }), log = [], prints = [];
  for (let k = 0; k < 200000 && running(a); k++) { const i = botInput(a); log.push(i); step(a, i); a.ev.n = 0; prints.push(fingerprint(a)); }
  assert.ok(!running(a), 'the run ends');
  const res = results(a);
  assert.deepEqual(res.ranks, ranks, 'the results carry the ranks a replay needs');
  const b = createRun(d, { seed: res.seed, ranks: res.ranks });
  log.forEach((i, k) => { step(b, i); b.ev.n = 0; if (fingerprint(b) !== prints[k]) assert.fail(`step ${k + 1} differs`); });
  assert.deepEqual(results(b), res);
  // And the ranks matter: without them the same seed and inputs drift apart.
  const c = createRun(d, { seed: res.seed });
  let same = true;
  log.forEach((i, k) => { step(c, i); c.ev.n = 0; if (fingerprint(c) !== prints[k]) same = false; });
  assert.equal(same, false);
});

test('META-5 the bot (simulate, playtest) sails with 0 ranks unless it is given some', () => {
  assert.deepEqual(createRun(DATA, { seed: 1 }).ranks, {});
  assert.ok(Object.values(shipyardBonus(DATA, undefined)).every(v => v === 0));
});

// --- META-6: the save -----------------------------------------------------------

test('META-6 bad ranks in a save (over the max, negative, unknown, not numbers) are safe and never cost doubloons', () => {
  const cases = [
    [{ hullPlanks: 99 }, { hullPlanks: 5 }], [{ hullPlanks: -3 }, {}], [{ hullPlanks: 2.9 }, { hullPlanks: 2 }],
    [{ hullPlanks: 'lots', gunCrew: 2 }, { gunCrew: 2 }], [{ hullPlanks: null, sailCloth: {}, longGlass: [2], spareCharts: true }, {}],
    [{ hullPlanks: '2' }, { hullPlanks: 2 }], [{ hullPlanks: 1e300 }, { hullPlanks: 5 }],
    [null, {}], [7, {}], ['x', {}], [[1, 2], {}],
  ];
  for (const [ranks, want] of cases) {
    const st = store({ [KEY]: JSON.stringify({ version: 3, doubloons: 321, ranks }) });
    const s = loadSave(st, DATA), what = JSON.stringify(ranks);
    assert.equal(s.doubloons, 321, `${what}: doubloons kept`);
    assert.deepEqual(s.ranks, want, what);
    assert.equal(run(null, { ranks }).ship.maxHull, DATA.ship.hull + 10 * (want.hullPlanks || 0), `${what}: a run is safe too`);
    const b = changeShipyard(st, DATA, 'buy', 'longGlass');
    assert.equal(b.save.doubloons, 321 - 30, `${what}: still buys`);
  }
  // Over the max: a refund pays only for ranks that can be bought.
  assert.equal(refundAll(DATA, bankOf(0, { hullPlanks: 99 })).back, 400);
  assert.equal(rankOf(DATA, { hullPlanks: NaN }, 'hullPlanks'), 0);
  assert.equal(rankOf(DATA, { hullPlanks: 1 }, 'constructor'), 0);
});

test('META-6 a rank this version doesn\'t know (a newer save) has no effect and is kept through a buy and a refund', () => {
  const st = store({ [KEY]: JSON.stringify({ ...bankOf(100, { newThing: 2 }), version: 4, later: ['kept'] }) });
  assert.equal(spentOn(DATA, { ranks: cleanRanks(DATA, { newThing: 2 }) }), 0);
  changeShipyard(st, DATA, 'buy', 'hullPlanks');
  assert.deepEqual(saved(st), { ...bankOf(60, { newThing: 2, hullPlanks: 1 }), version: 4, later: ['kept'] });
  changeShipyard(st, DATA, 'refund');
  assert.deepEqual(saved(st), { ...bankOf(100, { newThing: 2 }), version: 4, later: ['kept'] });
});

test('META-6 every Shipyard change is written at once, and a reload reads the same bank', () => {
  const st = store({ [KEY]: JSON.stringify(bankOf(0)) });
  bankDoubloons(st, DATA, 100);
  const b = changeShipyard(st, DATA, 'buy', 'hullPlanks');
  assert.deepEqual(saved(st), bankOf(60, { hullPlanks: 1 }));
  assert.deepEqual(loadSave(st, DATA), b.save);
  assert.equal(changeShipyard(st, DATA, 'buy', 'gunCrew').save.doubloons, 10);
  const no = changeShipyard(st, DATA, 'buy', 'gunCrew');
  assert.deepEqual([no.error, no.short], ['short', 65]);
  assert.deepEqual(saved(st), bankOf(10, { hullPlanks: 1, gunCrew: 1 }), 'a refused buy writes nothing');
  bankDoubloons(st, DATA, 5); // a finished run keeps the ranks
  assert.deepEqual(saved(st), bankOf(15, { hullPlanks: 1, gunCrew: 1 }));
  assert.equal(changeShipyard(st, DATA, 'refund').back, 90);
  assert.deepEqual(saved(st), bankOf(105));
});

test('META-6 if the save can\'t be written, nothing is bought or refunded and the player is told', () => {
  const init = { [KEY]: JSON.stringify(bankOf(100, { gunCrew: 1 })) };
  for (const cmd of ['buy', 'refund']) {
    const r = changeShipyard(full(init), DATA, cmd, 'hullPlanks');
    assert.equal(r.error, 'notSaved');
    assert.deepEqual(r.save, bankOf(100, { gunCrew: 1 }), 'the bank as it is on the phone');
    assert.match(yardMessage(DATA, cmd, 'hullPlanks', r), /couldn't save.*storage is full or blocked.*no doubloons/i);
  }
  // Storage that quietly drops the write counts as a failure too.
  assert.equal(changeShipyard({ ...store(init), setItem() {} }, DATA, 'buy', 'hullPlanks').error, 'notSaved');
  for (const st of [blocked, null]) assert.equal(changeShipyard(st, DATA, 'buy', 'hullPlanks').error, 'short', 'no bank, nothing breaks');
  // An unreadable save is not touched by a Shipyard change.
  const bad = store({ [KEY]: '{oops' });
  assert.ok(changeShipyard(bad, DATA, 'buy', 'hullPlanks').error);
  assert.equal(bad.getItem(KEY), '{oops');
  assert.equal(bad.getItem(unreadableKeys(DATA)[0]), null);
});

test('RUN-8 META-6 a run whose doubloons can\'t be saved says so, and never claims they are banked', () => {
  const s = run(); s.goldEarned = 120; command(s, 'quit');
  for (const st of [full({ [KEY]: JSON.stringify(bankOf(40)) }), blocked, null]) {
    const f = finishRun(s, st, DATA);
    assert.equal(f.saved, false);
    assert.equal(f.save.doubloons, st && st !== blocked ? 40 : 0, 'the bank shown is what the phone holds');
    const words = resultText(DATA, f.results, f.save, f.banked, f.saved).doubloons;
    assert.match(words, /not saved: this phone's storage is full or blocked/);
    assert.doesNotMatch(words, /\d+ banked/);
  }
  assert.equal(finishRun(s, store(), DATA).saved, true);
});

test('RUN-8 test runs (?god, ?auto, ?leg, ?target) bank nothing and leave the ranks alone', () => {
  const st = store({ [KEY]: JSON.stringify(bankOf(20, { hullPlanks: 2 })) }), before = st.getItem(KEY);
  for (const o of [{ god: true }, { auto: true }, { leg: 2 }, { target: 300 }]) {
    const s = run(null, { ranks: loadSave(st, DATA).ranks }); s.goldEarned = 500; command(s, 'quit');
    const f = finishRun(s, st, DATA, { bank: !isTestRun(o) });
    assert.equal(st.getItem(KEY), before, JSON.stringify(o));
    assert.deepEqual([f.banked, f.save.doubloons], [false, 20]);
  }
});

// --- The screen: what it says, and where it leads ----------------------------------

test('META-3 (screen) each upgrade shows its rank, effect now and next, cost, and why it can\'t be bought', () => {
  const v = Object.fromEntries(yardView(DATA, bankOf(45, { hullPlanks: 1, longGlass: 3 })).map(x => [x.id, x]));
  assert.deepEqual(Object.keys(v), IDS);
  assert.deepEqual(v.hullPlanks, { id: 'hullPlanks', name: 'Hull Planks', rank: 1, max: 5, cost: 60, opens: 1, canBuy: false, why: 'short', short: 15 });
  assert.equal(effectWords(DATA, 'hullPlanks', 1), '+10 max hull');
  assert.equal(effectWords(DATA, 'hullPlanks', 2), '+20 max hull');
  assert.equal(effectWords(DATA, 'gunCrew', 0), 'no bonus yet');
  assert.equal(effectWords(DATA, 'gunCrew', 3), '+15% damage');
  assert.equal(effectWords(DATA, 'sailCloth', 1), '+5% speed');
  assert.equal(effectWords(DATA, 'longGlass', 2), '+20% pickup reach');
  assert.equal(effectWords(DATA, 'spareCharts', 1), '+1 reroll a run');
  assert.equal(effectWords(DATA, 'spareCharts', 2), '+2 rerolls a run');
  assert.equal(buyWords(v.hullPlanks), 'Need 15 more');
  assert.equal(costWords(v.hullPlanks), '60 doubloons');
  assert.deepEqual([v.longGlass.cost, v.longGlass.canBuy, v.longGlass.why], [null, false, 'max']);
  assert.equal(buyWords(v.longGlass), 'Max rank');
  assert.equal(buyWords(v.sailCloth), 'Buy');
  assert.equal(coins(1), '1 doubloon');
});

test('MOVE-1 MOVE-10 (Shipyard screen) it opens from the title and the results and goes back there; no ticks run in it', () => {
  for (const from of ['title', 'over']) {
    const f = createFlow();
    if (from === 'over') { flowEvent(f, 'start'); flowEvent(f, 'runOver'); }
    assert.equal(flowEvent(f, 'shipyard'), 'shipyard');
    assert.equal(canTick(f), false);
    assert.equal(flowEvent(f, 'pauseKey'), 'shipyard');
    assert.equal(flowEvent(f, 'start'), 'shipyard', 'no run starts under it');
    assert.equal(flowEvent(f, 'portrait'), 'rotate');
    assert.equal(flowEvent(f, 'landscape'), 'shipyard');
    assert.equal(flowEvent(f, 'shipyardBack'), from);
  }
  const g = createFlow();
  flowEvent(g, 'start');
  assert.equal(flowEvent(g, 'shipyard'), 'play', 'never during a run');
  flowEvent(g, 'port');
  assert.equal(flowEvent(g, 'shipyard'), 'port', 'nor in port');
});

test('art: every Shipyard upgrade has an icon, and one drawn with its own id wins over the stand-in', () => {
  for (const id of IDS) {
    const shown = iconFor({ id });
    assert.ok(ICONS[shown], `${id} -> ${shown}`);
    if (ICONS[id]) assert.equal(shown, id);
  }
});

test('META-9 (screen) the Shipyard\'s cards sit in one row that swipes sideways, each at its full width', () => {
  const css = readFileSync(new URL('../../web/styles.css', import.meta.url), 'utf8'), html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
  assert.match(html, /<div class="row" id="yardcards">/);
  const rule = sel => css.slice(css.indexOf(`\n${sel} {`)).split('}')[0];
  for (const part of [/flex-wrap: nowrap/, /overflow-x: auto/, /touch-action: pan-x/, /justify-content: flex-start/]) assert.match(rule('#yardcards'), part);
  assert.match(rule('#yardcards .upgrade'), /flex: 0 0 \d+px/, 'a card never shrinks to fit');
});
