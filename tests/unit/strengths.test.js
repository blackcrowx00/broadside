// The Open Sea's strengths: Gentle, Medium and Hard (OSEA-20 to OSEA-25, and what OSEA-12 says of them). The rest of the Open Sea is in opensea.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, fingerprint, results, spawnFoe, fireFoeShot, foeMult, recomputeStats } from '../../web/engine/sim.js';
import { openSeaData, shooterRow, foeHits } from '../../web/engine/opensea.js';
import { packRun, unpackRun } from '../../web/engine/runsave.js';
import { runXp } from '../../web/engine/captain.js';
import { stormData } from '../../web/engine/tempest.js';
import { botInput } from '../../web/engine/bot.js';
import { bankRun, loadSave, putAside, earlierSaves, progressCode, useProgress } from '../../web/js/save.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';
import { BACK } from '../../web/js/gamepad-ui.js';
import { strengthCards } from '../../web/js/strength.js';
import { resultText } from '../../web/js/results.js';
import { keepRun, takeUp, keptRun, endKept, keptWords } from '../../web/js/midrun.js';
import { logPage } from '../../web/js/logbook.js';

const O = DATA.openSea, IDS = Object.keys(O.strengths), HZ = DATA.sim.tickHz, STILL = { mx: 0, my: 0 }, DAY = '2027-01-02', NAMES = IDS.map(id => O.strengths[id].name);
const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; };
const only = id => { const d = structuredClone(DATA); d.openSea.strengths = { [id]: d.openSea.strengths[id] }; return d; };
// A voyage with nothing on the water but what a test puts there.
const empty = d => { d.xp.first = 1e9; d.terrain.enabled = d.whirl.enabled = d.hazards.enabled = d.bounty.enabled = false; d.foes.tuna.everySec = d.foes.gull.everySec = 0; return d; };
const calm = (o = {}, d = empty(structuredClone(DATA))) => createRun(d, { seed: 5, openSea: true, waves: false, ...o });
const at = (s, tide, min) => { s.leg = tide; s.legTick = Math.round(min * 60 * HZ); return s; };

test('OSEA-20 after "Open Sea" the strengths, softest first, each with its name and its line; a tap sails, Back goes to the question before, and nothing is chosen for the player', () => {
  const cards = strengthCards(DATA, {}); assert.deepEqual(cards.map(c => c.name), ['Gentle', 'Medium', 'Hard']); assert.deepEqual(cards.map(c => c.id), IDS);
  for (const c of cards) { assert.equal(c.words, O.strengths[c.id].words); assert.ok(c.words.length > 10 && !c.last); }
  for (const from of ['title', 'island']) {
    const f = createFlow(); f.mode = from; assert.equal(flowEvent(f, 'strength'), from, 'only from the choice of voyage'); flowEvent(f, 'sail');
    assert.equal(flowEvent(f, 'strength'), 'strength'); assert.equal(flowEvent(f, 'strengthBack'), 'sail'); assert.equal(flowEvent(f, 'sailBack'), from);
    flowEvent(f, 'sail'); flowEvent(f, 'strength'); for (const e of ['sail', 'hidden', 'blur', 'pauseKey', 'pauseButton']) assert.equal(flowEvent(f, e), 'strength', e);
    flowEvent(f, 'portrait'); assert.equal(flowEvent(f, 'landscape'), 'strength', 'the phone was turned upright and back');
    assert.equal(flowEvent(f, 'start'), 'play'); flowEvent(f, 'runOver'); assert.equal(flowEvent(f, 'home'), from);
    flowEvent(f, 'sail'); flowEvent(f, 'strength'); assert.equal(flowEvent(f, 'kept'), 'kept', 'another window has put a run away meanwhile'); assert.equal(flowEvent(f, 'keptBack'), from);
  }
  assert.equal(BACK.strength, '#strengthback', 'GPAD-4 the gamepad\'s B');
});

test('OSEA-20 the strength last sailed is marked; none before the first voyage, after Three Legs alone, or when it is no longer in the list', () => {
  const st = store(), marked = save => strengthCards(DATA, save).filter(c => c.last).map(c => c.id), run = o => ({ ...results(createRun(DATA, { seed: 1, ...o })), ending: 'quit' });
  assert.deepEqual(marked(loadSave(st, DATA)), []); bankRun(st, DATA, 1, { run: run({}), day: DAY }); assert.deepEqual(marked(loadSave(st, DATA)), []); assert.ok(!('seaStrength' in loadSave(st, DATA)));
  for (const id of ['hard', 'gentle', 'medium']) { bankRun(st, DATA, 1, { run: run({ openSea: true, strength: id }), day: DAY }); assert.deepEqual(marked(loadSave(st, DATA)), [id]); }
  bankRun(st, DATA, 1, { run: run({}), day: DAY }); assert.deepEqual(marked(loadSave(st, DATA)), ['medium'], 'Three Legs changes nothing');
  for (const junk of ['gone', 7, null, {}]) assert.deepEqual(marked({ seaStrength: junk }), []);
});

test('OSEA-20 SAFE-3 the strength last sailed is a choice: it never decides whether an earlier save is overtaken', () => {
  const st = store(), run = (strength, k) => bankRun(st, DATA, 5, { run: { ...results(createRun(DATA, { seed: k, openSea: true, strength })), ending: 'quit' }, day: DAY, id: `run${k}` }), list = store();
  for (const k of [1, 2, 3]) run('hard', k); putAside(list, DATA, DAY, st.getItem(DATA.save.key)); run('gentle', 4); putAside(list, DATA, DAY, st.getItem(DATA.save.key));
  const left = earlierSaves(list, DATA); assert.equal(left.length, 1, 'the one before lives on in it'); assert.equal(left[0].save.seaStrength, 'gentle'); assert.equal(left[0].save.seaRuns.length, 4);
});

test('OSEA-12 SAFE-3 the runs of a strength are something sailed: of two copies with the same one run paid, neither counts as overtaken if those differ', () => {
  const st = store(), kept = (...saves) => { const list = store(); for (const s of saves) putAside(list, DATA, DAY, JSON.stringify(s)); return earlierSaves(list, DATA).map(e => e.save.seaRuns[0].strength); };
  bankRun(st, DATA, 5, { run: { ...results(createRun(DATA, { seed: 1, openSea: true, strength: 'hard' })), ending: 'quit' }, day: DAY, id: 'run1' }); const one = JSON.parse(st.getItem(DATA.save.key)); assert.equal(one.seaRuns.length, 1);
  assert.deepEqual(kept(one, { ...one, doubloons: one.doubloons + 1 }), ['hard'], 'the same run, and some doubloons more: the one before lives on in it');
  assert.deepEqual(kept(one, { ...one, doubloons: one.doubloons + 1, seaRuns: [{ ...one.seaRuns[0], strength: 'gentle' }] }).sort(), ['gentle', 'hard'], 'another run: both stay');
});

test('OSEA-12 a damaged list of runs is mended when the save is read: what is no run goes, the rest is put right and in order, and the game goes on', () => {
  const st = store(), good = { win: 0, storm: 1, leg: 2, gold: 50, sec: 900, level: 9, sunk: 80, hull: 'sloop', captain: 'pip', day: DAY, strength: 'medium' }, read = seaRuns => { st.setItem(DATA.save.key, JSON.stringify({ version: 3, doubloons: 77, seaRuns })); return loadSave(st, DATA); };
  for (const junk of ['x', 7, {}, null, true, [], [null, 7, 'x', [], {}, { leg: 0 }]]) { const s = read(junk); assert.equal((s.seaRuns || []).length, 0, JSON.stringify(junk)); assert.equal(s.doubloons, 77, 'and nothing else is touched'); assert.ok(logPage(DATA, s, 'open').every(e => !/undefined|NaN/.test(JSON.stringify(e)))); }
  const bad = { ...good, win: 'yes', sec: -5, gold: 'lots', storm: null, hull: 7, day: '<b>now</b>', strength: { id: 'hard' }, extra: 1 }, s = read([null, good, bad, ...Array(DATA.logbook.bestRuns + 3).fill({ ...good, sec: 600, strength: 'hard' })]);
  assert.equal(s.seaRuns.length, DATA.logbook.bestRuns); assert.deepEqual(s.seaRuns[0], { win: 1, storm: 0, leg: 2, gold: 0, sec: 0, level: 9, sunk: 80, hull: '7', captain: 'pip', day: '' }, 'the win first, with what could be read of it'); assert.ok(s.seaRuns.slice(1).every(r => r.strength === 'hard'), 'then by strength');
  assert.ok(logPage(DATA, s, 'open').every(e => !/undefined|NaN|<b>|object/.test(JSON.stringify(e))));
  read('x'); bankRun(st, DATA, 5, { run: { ...results(createRun(DATA, { seed: 1, openSea: true, strength: 'hard' })), ending: 'quit' }, day: DAY, id: 'run1' }); assert.deepEqual(loadSave(st, DATA).seaRuns.map(r => r.strength), ['hard'], 'the next run goes in');
});

test('OSEA-21 with a single strength left it is the one sailed, and nothing asks for it, marks it or names it', () => {
  for (const id of IDS) {
    const d = only(id), s = createRun(d, { seed: 1, openSea: true }), save = { seaStrength: id }; assert.deepEqual(strengthCards(d, save), []); assert.equal(s.strength, id); assert.deepEqual(s.data.leg.hpMult, O.strengths[id].change.leg.hpMult);
    command(s, 'quit'); const r = results(s), said = [resultText(d, r).line, resultText(d, { ...r, win: true, ending: 'victory' }).line, keptWords(d, r)], st = store(); bankRun(st, d, 1, { run: r, day: DAY }); said.push(JSON.stringify(logPage(d, loadSave(st, d), 'open')));
    for (const t of said) assert.ok(!NAMES.some(n => t.includes(n)), t); assert.match(said[0], /of the Open Sea · level/); assert.match(said[2], /^Open Sea · level/);
    assert.equal(loadSave(st, d).seaRuns[0].strength, id, 'the log still remembers it');
  }
  const main = readFileSync(new URL('../../web/js/main.js', import.meta.url), 'utf8'); assert.match(main, /openSea && !strength && asksStrength\(DATA\)\) flowEvent\(flow, 'strength'\)/, 'the question comes up only then');
});

test('OSEA-21 a win counts the same on each: captain XP, the Storm level, the ship\'s stars and the badges; and a run from before the strengths still banks', () => {
  const won = id => { const s = createRun(DATA, { seed: 1, openSea: true, strength: id, storm: 2 }), st = store(), run = { ...results(s), win: true, ending: 'victory', legsDone: 3, timeAtSeaSec: 1900, lastedSec: 1900 }; if (!id) delete run.strength;
    const { save } = bankRun(st, DATA, 100, { run, win: true, hull: run.hull, sec: 1900, xp: runXp(DATA, run).xp, day: DAY }), { seaRuns, openRuns, seaStrength, ...rest } = save; assert.equal([...(seaRuns || []), ...(openRuns || [])].length, 1); return rest; };
  const first = won(IDS[0]); assert.equal(first.stormWon, 2); assert.ok(first.captainXp > 0); for (const id of [...IDS.slice(1), undefined]) assert.deepEqual(won(id), first);
});

test('OSEA-22 each strength has the same keys, and a harder one is never softer: health, hits, the fort and the pay, at every second', () => {
  const keys = o => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v).map(x => `${k}.${x}`) : [k])).sort();
  for (const id of IDS) assert.deepEqual(keys(O.strengths[id]), ['change.boss.hp', 'change.leg.hitGrowPerMin', 'change.leg.hitMult', 'change.leg.hpGrowPerMin', 'change.leg.hpMult', 'change.meta.goldPerDoubloon', 'name', 'shooters.barge', 'shooters.sloop', 'words']);
  const runs = IDS.map(strength => calm({ strength }));
  for (let sec = 0; sec < 1800; sec++) {
    const [hp, hit] = [foeMult, foeHits].map(f => runs.map(s => f(at(s, Math.floor(sec / 600) + 1, (sec % 600) / 60))));
    for (let k = 1; k < runs.length; k++) { assert.ok(hp[k] >= hp[k - 1] - 1e-9, `health at ${sec}: ${hp}`); assert.ok(hit[k] >= hit[k - 1] - 1e-9, `hits at ${sec}: ${hit}`); }
    assert.ok(hit[0] >= 1); if (sec < 300) { assert.deepEqual(hit, hit.map(() => 1)); for (const x of hp) assert.ok(Math.abs(x - 1 - 0.12 * sec / 60) < 1e-9, 'as before 1.4.43'); }
  }
  for (let k = 1; k < runs.length; k++) { const [a, b] = [runs[k - 1].data, runs[k].data]; assert.ok(b.boss.hp >= a.boss.hp); assert.ok(b.meta.goldPerDoubloon <= a.meta.goldPerDoubloon); }
});

test('OSEA-22 until 5:00 a voyage is tick for tick the same on all of them, and then it is not', () => {
  for (const o of [{ seed: 1000 }, { seed: 8919, hull: 'galleon', hullLevel: 5 }]) {
    const all = IDS.map(strength => createRun(DATA, { ...o, openSea: true, strength, god: true }));
    while (all[0].legTick < 300 * HZ) { const input = botInput(all[0]); for (const s of all) { step(s, input); s.ev.n = 0; } if (all[0].tick % 300 === 0 || all[0].legTick > 299 * HZ) for (const s of all) assert.equal(fingerprint(s), fingerprint(all[0]), `${all[0].legTick}`); }
    assert.equal(all[0].count.byType.sloop || 0, 0); for (const s of all) for (let k = 0; k < 60 * HZ; k++) { step(s, botInput(s)); s.ev.n = 0; }
    assert.notEqual(fingerprint(all[0]), fingerprint(all.at(-1)), 'two seas by 6:00');
  }
});

test('OSEA-22 DIAL-1 the strength is laid over the Open Sea\'s numbers, and the Storm level\'s steps over both', () => {
  for (const id of IDS) { const s = createRun(DATA, { seed: 1, openSea: true, strength: id, storm: 9 }); assert.deepEqual(s.data, stormData(openSeaData(DATA, id), 9)); assert.ok(s.data.leg.hpMult[2] > O.strengths[id].change.leg.hpMult[2] || s.data.boss.hp > O.strengths[id].change.boss.hp); }
  const legs = createRun(DATA, { seed: 1, strength: 'hard' }); assert.equal(legs.data, DATA, 'Three Legs has no strength'); assert.equal(legs.strength, null); assert.equal(results(legs).strength, null);
  for (const o of [{}, { strength: 'none' }, { strength: null }, { strength: 'constructor' }]) assert.equal(createRun(DATA, { seed: 1, openSea: true, ...o }).strength, IDS[0], 'a run made in code without one takes the first');
});

test('OSEA-23 on every strength Pirate Sloops and Bomb Barges come from 5:00 on and none before, as many as its `shooters` say, each row adding up to 100', () => {
  const from = O.shooters.fromMin, rowsOf = d => [1, 2, 3].flatMap(t => d.waves[`leg${t}`].mixPerMin), table = [1, 2, 3].flatMap(t => O.change.waves[`leg${t}`].mixPerMin); assert.equal(from, 5); assert.equal(table.length, 30);
  for (const id of IDS) {
    const { sloop, barge } = O.strengths[id].shooters, rows = rowsOf(openSeaData(DATA, id)); assert.deepEqual([sloop.length, barge.length], [30 - from, 30 - from]);
    rows.forEach((row, m) => {
      assert.equal(Object.values(row).reduce((a, b) => a + b), 100, `${id} ${m}`); assert.ok(Object.values(row).every(n => Number.isInteger(n) && n >= 1), `${id} ${m}: ${JSON.stringify(row)}`);
      if (m < from) { assert.deepEqual(row, table[m]); assert.ok(!row.sloop && !row.barge); return; }
      assert.deepEqual([row.sloop || 0, row.barge || 0], [sloop[m - from], barge[m - from]], `${id} ${m}`);
      assert.deepEqual(Object.keys(row).filter(f => !/sloop|barge/.test(f)), Object.keys(table[m]).filter(f => !/sloop|barge/.test(f)), 'nobody else comes, and nobody stays away');
    });
    for (const t of [1, 2, 3]) { const w = openSeaData(DATA, id).waves[`leg${t}`], was = O.change.waves[`leg${t}`]; assert.deepEqual([w.ratePerMin, w.elitesAtSec, w.swarm], [was.ratePerMin, was.elitesAtSec, was.swarm], 'how many come, the elites and the swarms stay'); }
  }
  assert.deepEqual(rowsOf(openSeaData(DATA, 'hard')).slice(20), table.slice(20), 'on Hard the third tide\'s are the table\'s own');
});

test('OSEA-23 how a row makes room: in proportion, whole numbers, at least 1, Sloops and then Barges last, and the Rowboat Raider makes up the rest', () => {
  const row = { raider: 30, sloop: 10, shark: 40, squid: 1, barge: 9, crab: 10 };
  assert.equal(shooterRow(row, 10, 9, 'raider'), row, 'one that has them already stays as it is');
  assert.deepEqual(Object.entries(shooterRow(row, 20, 5, 'raider')), [['raider', 28], ['shark', 37], ['squid', 1], ['crab', 9], ['sloop', 20], ['barge', 5]]);
  assert.deepEqual(Object.entries(shooterRow({ raider: 99, squid: 1 }, 60, 0, 'raider')), [['raider', 39], ['squid', 1], ['sloop', 60]], 'never to nothing (1 × 40 ÷ 100 rounds to 0), and a share of 0 is left out');
  assert.deepEqual(shooterRow({ raider: 90, sloop: 10 }, 0, 0, 'raider'), { raider: 100 });
});

test('OSEA-24 a foe\'s touch, its shot and its bomb hit as much harder as the strength says, by the clock at the moment they hit', () => {
  const ways = { touch: s => { spawnFoe(s, 'raider', s.ship.x + 2, s.ship.y); return DATA.foes.raider.touchDamage; },
    shot: s => { fireFoeShot(s, s.ship.x + 3, s.ship.y, -1, 0, DATA.foes.sloop, s.typeIndex.sloop); return DATA.foes.sloop.shotDamage; },
    bomb: s => { const b = s.bombs, i = b.n++; b.x[i] = s.ship.x; b.y[i] = s.ship.y; b.r[i] = 20; b.dmg[i] = DATA.foes.barge.bombDamage; b.age[i] = 1; b.flight[i] = 1; return DATA.foes.barge.bombDamage; } };
  for (const id of IDS) for (const [way, go] of Object.entries(ways)) for (const [tide, min] of [[1, 0], [1, 8], [2, 0], [2, 9], [3, 0], [3, 4.5]]) {
    const { hitMult, hitGrowPerMin } = O.strengths[id].change.leg, s = at(calm({ strength: id }), tide, min), dmg = go(s), h = s.ship.hull, want = dmg * hitMult[tide - 1] * (1 + hitGrowPerMin[tide - 1] * (s.legTick + 1) / (60 * HZ)); step(s, STILL);
    assert.ok(Math.abs(h - s.ship.hull - want) < 1e-6, `${id}, ${way} at tide ${tide}, ${min}: ${h - s.ship.hull}, not ${want}`);
  }
  const late = at(calm({ strength: 'hard' }), 2, 9.99); fireFoeShot(late, late.ship.x + 120, late.ship.y, -1, 0, { ...DATA.foes.sloop, shotRangePx: 400 }, late.typeIndex.sloop); const h = late.ship.hull; for (let k = 0; k < 3 * HZ && late.ship.hull === h; k++) step(late, STILL);
  assert.equal(late.leg, 3); assert.ok(h - late.ship.hull > DATA.foes.sloop.shotDamage * O.strengths.hard.change.leg.hitMult[2] - 1e-6, 'fired before the tide turned, it hits as hard as the tide it lands in');
});

test('OSEA-24 elites, swarms and the Bounty Captain hit harder too; the Iron Figurehead and the Storm level multiply it as before', () => {
  const lost = (s, type) => { at(s, 2, 5); spawnFoe(s, type, s.ship.x + 2, s.ship.y); const h = s.ship.hull; step(s, STILL); return h - s.ship.hull; }, k = (1 + O.strengths.hard.change.leg.hitGrowPerMin[1] * (5 * 60 * HZ + 1) / (60 * HZ)) * O.strengths.hard.change.leg.hitMult[1];
  for (const type of ['greatWhite', 'seaSerpent', 'shark']) assert.ok(Math.abs(lost(calm({ strength: 'hard' }), type) - DATA.foes[type].touchDamage * k) < 1e-6, type);
  const b = calm({ strength: 'hard' }); at(b, 2, 5); fireFoeShot(b, b.ship.x + 3, b.ship.y, -1, 0, DATA.bounty.captain, b.typeIndex.bountyCaptain ?? 0); const h = b.ship.hull; step(b, STILL); assert.ok(Math.abs(h - b.ship.hull - DATA.bounty.captain.shotDamage * k) < 1e-6, 'the Bounty Captain\'s shot');
  const iron = calm({ strength: 'hard' }); iron.crew = [{ id: 'ironFigurehead', level: 5 }]; recomputeStats(iron); assert.ok(Math.abs(lost(iron, 'shark') - DATA.foes.shark.touchDamage * k * 0.7) < 1e-6, 'CREW-7');
  const rough = calm({ strength: 'hard', storm: 10 }), easy = calm({ strength: 'hard' }); rough.leg = easy.leg = 2; assert.ok(rough.stats.hitMult > easy.stats.hitMult); assert.ok(Math.abs(lost(rough, 'shark') / rough.data.foes.shark.touchDamage - k * rough.stats.hitMult) < 1e-6, 'DIAL-1');
});

test('OSEA-24 it doesn\'t count in a whirlpool\'s arena, from the moment Fort Barnacle comes, for the sea\'s own dangers, or on Three Legs', () => {
  const s = at(calm({ strength: 'hard' }), 3, 5); assert.ok(foeHits(s) > 2.5); s.arena = { boss: 'kraken' }; assert.equal(foeHits(s), 1); s.arena = null; assert.ok(foeHits(s) > 2.5);
  at(s, 3, 10); s.legTick--; step(s, STILL); assert.equal(s.phase, 'boss'); assert.equal(foeHits(s), 1, 'the fort is here'); spawnFoe(s, 'raider', s.ship.x + 2, s.ship.y); const h = s.ship.hull; step(s, STILL); assert.ok(Math.abs(h - s.ship.hull - DATA.foes.raider.touchDamage) < 1e-6);
  for (const leg of [1, 2, 3]) assert.equal(foeHits(createRun(DATA, { seed: 1, leg })), 1); assert.ok(!('hitMult' in DATA.leg));
  // A rogue wave, a tornado whose middle the ship sits in, and spiky rocks right beside it: the same on Gentle, where nothing hits harder, and on Hard.
  const wild = (strength, what) => { const d = empty(structuredClone(DATA)); d.hazards.enabled = true; for (const w of Object.values(d.openSea.change.waves)) { w.ratePerMin = w.ratePerMin.map(() => 0); w.elitesAtSec = []; } d.openSea.swarms.list = [];
    const r = at(calm({ strength, waves: true }, d), 3, 4), q = { at: r.legTick, a: 0, aim: 0, turn: 0, spots: [[0, 20]] }, lost = []; r.treasure = r.market = null; Object.assign(r.wild, { waves: [], rocks: [], twists: [], [what]: [q] }); let was = r.ship.hull;
    for (let k = 0; k < 12 * HZ; k++) { const i = r.foes.n ? 0 : -1, t = r.wild.twister; if (t) { r.ship.x = t.x; r.ship.y = t.y; } else if (i >= 0) { r.ship.x = r.foes.x[i] + 3; r.ship.y = r.foes.y[i]; } step(r, STILL); r.ev.n = 0; if (r.ship.hull < was - 1e-9) lost.push([k, was - r.ship.hull]); r.ship.hull = was = r.ship.maxHull; } return lost; };
  for (const what of ['waves', 'twists', 'rocks']) { const soft = wild('gentle', what); assert.ok(soft.length >= 1, `${what}: ${soft.length} hits`); assert.deepEqual(wild('hard', what), soft, what); }
});

test('OSEA-25 MID-1 DET-7 a run keeps its strength to the end: put away and taken up again, in the results, and a replay from them is the same run', () => {
  for (const id of IDS) {
    const a = createRun(DATA, { seed: 3, openSea: true, strength: id, god: true }); a.leg = 2; a.legTick = 595 * HZ; a.whirl = null; a.whirlNth = 2; let b = unpackRun(DATA, JSON.parse(JSON.stringify(packRun(a)))); assert.deepEqual(b.data, a.data);
    for (let k = 0; k < 25 * HZ; k++) { const i = botInput(a); step(a, i); step(b, i); a.ev.n = b.ev.n = 0; if (k % 500 === 0) b = unpackRun(DATA, JSON.parse(JSON.stringify(packRun(b)))); }
    assert.equal(a.leg, 3); assert.equal(fingerprint(b), fingerprint(a)); assert.deepEqual([a.strength, b.strength, results(b).strength], [id, id, id]);
    const r = results(a), again = createRun(DATA, { seed: r.seed, openSea: r.openSea, strength: r.strength }); assert.deepEqual(again.data, a.data);
  }
});

test('OSEA-25 MID-3 MID-4 the strength is named with the voyage in the results, won, lost or left, and where a run is waiting; and a waiting run that is ended banks it', () => {
  for (const id of IDS) {
    const name = O.strengths[id].name, s = createRun(DATA, { seed: 3, openSea: true, strength: id }), st = store(); s.goldEarned = s.ship.gold = 90; for (let k = 0; k < 70; k++) step(s, STILL);
    assert.ok(keepRun(st, DATA, s, { id: 'a', version: '1', day: DAY })); assert.match(keptWords(DATA, keptRun(st, DATA, '1').end), new RegExp(`^Open Sea, ${name} · level 1`)); assert.equal(takeUp(st, DATA, '1').strength, id);
    endKept(st, DATA, '1'); const save = loadSave(st, DATA); assert.equal(save.seaRuns[0].strength, id); assert.equal(save.seaStrength, id);
    const r = results(s), line = o => resultText(DATA, { ...r, ...o }).line;
    assert.match(line({ ending: 'sunk' }), new RegExp(`^Sank after 0:01 of the Open Sea, ${name} · level`)); assert.match(line({ ending: 'quit' }), new RegExp(`^Left after 0:01 of the Open Sea, ${name} · level`));
    assert.match(line({ ending: 'victory', win: true }), new RegExp(`^Fort Barnacle sunk · Open Sea, ${name} · 0:01 at sea · level`));
  }
  const old = { ...results(createRun(DATA, { seed: 3, openSea: true })), ending: 'sunk' }; delete old.strength; assert.match(resultText(DATA, old).line, /of the Open Sea · level/); assert.match(keptWords(DATA, old), /^Open Sea · level/, 'one that was waiting under an older version');
  assert.ok(!/Open Sea/.test(resultText(DATA, { ...results(createRun(DATA, { seed: 3 })), ending: 'victory', win: true }).line), 'Three Legs says nothing of it');
});

const voyage = o => ({ ...results(createRun(DATA, { seed: 1, openSea: true, strength: o.strength })), ending: o.win ? 'victory' : 'sunk', ...o }); // `strength: undefined`: from before 1.4.43
test('OSEA-12 the best runs: wins first, then the harder strength, then the higher Storm level, then who lasted longest; each names its strength, and one without comes after Gentle', () => {
  const st = store(), want = [['hard', { win: true, lastedSec: 1900 }], ['gentle', { win: true, lastedSec: 1890, storm: 3 }], ['gentle', { win: true, lastedSec: 1880 }], [undefined, { win: true, lastedSec: 1999, storm: 5 }], ['hard', { lastedSec: 700 }], ['medium', { lastedSec: 1700 }], ['medium', { lastedSec: 1600 }], [undefined, { lastedSec: 1790 }]];
  for (const k of [3, 6, 0, 7, 2, 5, 1, 4]) bankRun(st, DATA, 1, { run: voyage({ strength: want[k][0], ...want[k][1] }), day: DAY });
  const save = loadSave(st, DATA), titles = logPage(DATA, save, 'open').map(e => e.title); assert.equal(titles.length, 8); assert.deepEqual([save.seaRuns.length, save.openRuns.length], [6, 2]);
  const name = id => (id ? ` · ${O.strengths[id].name}` : ''); want.forEach(([id, o], k) => assert.ok(titles[k].startsWith(`${k + 1}. ${o.win ? 'Fort Barnacle sunk' : `Lasted ${Math.floor(o.lastedSec / 60)}:${String(o.lastedSec % 60).padStart(2, '0')}`}${name(id)}${o.storm ? ` · Storm ${o.storm}` : ''} · `), `${titles[k]}, not ${k + 1}: ${id}`));
  for (let k = 0; k < 20; k++) bankRun(st, DATA, 1, { run: voyage({ strength: 'hard', lastedSec: 100 + k }), day: DAY }); assert.equal(logPage(DATA, loadSave(st, DATA), 'open').length, DATA.logbook.bestRuns); assert.equal(loadSave(st, DATA).openRuns.length, 2, 'the older ones are still in the save');
  const gone = logPage(DATA, { seaRuns: [{ ...loadSave(st, DATA).seaRuns[0], strength: 'awful' }, loadSave(st, DATA).seaRuns.at(-1)] }, 'open').map(e => e.title); assert.ok(!/awful/.test(gone.join()) && / · \w+ · /.test(gone.at(-1)), 'one whose strength is gone isn\'t named');
});

// A phone with 1.4.13 to 1.4.42: it keeps every key it doesn't know as it is, and tidies the runs in `openRuns` down to these parts, in its own order.
const PARTS = ['win', 'storm', 'leg', 'gold', 'sec', 'level', 'sunk', 'hull', 'captain', 'day'];
const olderPhone = (save, run) => { const o = JSON.parse(JSON.stringify(save)), list = [...(o.openRuns || []), ...(run ? [run] : [])]; if (list.length) o.openRuns = list.map(r => Object.fromEntries(PARTS.map(k => [k, r[k]]))).sort((a, b) => b.win - a.win || b.storm - a.storm || b.sec - a.sec).slice(0, DATA.logbook.bestRuns); return o; };
test('OSEA-12 SAFE-4 a newer save through an older phone and back loses nothing, and an older phone\'s save opens whole here', () => {
  const st = store(), code = s => { const t = store(); t.setItem(DATA.save.key, JSON.stringify(s)); return progressCode(t, DATA); }, own = [{ win: 0, storm: 4, leg: 2, gold: 50, sec: 900, level: 9, sunk: 80, hull: 'sloop', captain: 'pip', day: '2026-12-30' }, { win: 1, storm: 0, leg: 3, gold: 900, sec: 1900, level: 40, sunk: 999, hull: 'galleon', captain: 'pip', day: '2026-12-31' }];
  const old = { version: 3, doubloons: 77, captainXp: 500, hulls: ['sloop'], hull: 'sloop', openRuns: [own[1], own[0]] }; st.setItem(DATA.save.key, JSON.stringify(old));
  const here = loadSave(st, DATA); assert.deepEqual(here.openRuns, old.openRuns, 'the older runs, as they were'); assert.deepEqual(strengthCards(DATA, here).filter(c => c.last), []); assert.ok(!('seaRuns' in here) && !('seaStrength' in here), 'and nothing is made up');
  for (let k = 0; k < DATA.logbook.bestRuns + 2; k++) bankRun(st, DATA, 3, { run: voyage({ strength: IDS[k % 3], lastedSec: 300 + 60 * k }), day: DAY, id: `r${k}` });
  const before = loadSave(st, DATA); assert.equal(before.seaRuns.length, DATA.logbook.bestRuns); assert.deepEqual(before.openRuns, old.openRuns);
  const away = olderPhone(before, { ...own[0], sec: 1000 }); assert.deepEqual([away.seaRuns, away.seaStrength], [before.seaRuns, before.seaStrength]);
  useProgress(st, DATA, code(away), DAY); const back = loadSave(st, DATA); assert.deepEqual(back.seaRuns, before.seaRuns, 'each run with its strength'); assert.equal(back.seaStrength, before.seaStrength); assert.equal(back.openRuns.length, 3, 'and the one sailed there');
});
