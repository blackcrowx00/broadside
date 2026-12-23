// Captain levels (CPT rules): XP, ranks and what opens when.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { command, results } from '../../web/engine/sim.js';
import { cleanXp, costOf, runXp, standing, levelAt, opensAt, isOpen, voyageLog, gained, topRank } from '../../web/engine/captain.js';
import { rankWords, nextWords, barShare, stateWords, xpText } from '../../web/js/voyage.js';
import { finishRun } from '../../web/js/results.js';
import { loadSave } from '../../web/js/save.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { run, sailToPort } from './helpers.js';

const C = DATA.captain, N = topRank(DATA);
const totalTo = L => { let x = 0; for (let k = 2; k <= L; k++) x += costOf(DATA, k); return x; };

test('CPT-1 a run earns XP for minutes, legs, whirlpool bosses and the win, whether it is won, lost or quit', () => {
  const r = more => runXp(DATA, { timeAtSeaSec: 0, legsDone: 0, whirlsWon: 0, win: false, ...more }).xp;
  assert.equal(r({ timeAtSeaSec: 59.9 }), 0); assert.equal(r({ timeAtSeaSec: 60 }), C.xpPerMinute);
  assert.equal(r({ timeAtSeaSec: 18 * 60 + 30, legsDone: 3, whirlsWon: 2, win: true }), 180 + 150 + 100 + 200);
  assert.equal(r({ timeAtSeaSec: 600, legsDone: 1, whirlsWon: 1 }), 200);
  // From real runs: quit at sea, quit in port, and a win.
  const a = run(); command(a, 'quit'); assert.equal(results(a).legsDone, 0);
  const b = run(); sailToPort(b); command(b, 'quit'); assert.equal(results(b).legsDone, 1);
  const c = run(null, { leg: 3 }); c.whirls.push({ result: 'win' }, { result: 'loss' }); c.bossSunk = true; command(c, 'quit');
  assert.equal(results(c).whirlsWon, 1);
  c.result = 'win'; assert.equal(results(c).legsDone, DATA.run.legs);
});

test('CPT-2 everyone starts at level 1; level 2 costs 100, level 3 230, then 30 more each', () => {
  assert.deepEqual([2, 3, 4, 20].map(L => costOf(DATA, L)), [100, 230, 260, 740]);
  assert.equal(totalTo(20), 8830);
  assert.deepEqual(standing(DATA, 0), { level: 1, rank: 'Castaway', into: 0, need: 100, top: false });
  for (let L = 2; L <= N; L++) { assert.equal(levelAt(DATA, totalTo(L) - 1), L - 1); assert.equal(levelAt(DATA, totalTo(L)), L); }
  assert.deepEqual(standing(DATA, 150), { level: 2, rank: 'Deckhand', into: 50, need: 230, top: false });
  for (const bad of [undefined, null, NaN, -5, 'x', {}, [], Infinity, '']) assert.equal(cleanXp(bad), 0, String(bad));
  assert.equal(cleanXp('150'), 150); assert.equal(cleanXp(99.9), 99);
});

test('CPT-3 twenty levels, each with its own rank and something to open', () => {
  assert.equal(N, 20);
  assert.equal(new Set(C.levels.map(l => l.rank)).size, 20);
  assert.ok(C.levels.every(l => l.rank && l.opens));
  assert.equal(C.levels[0].rank, 'Castaway'); assert.equal(C.levels[19].rank, 'Pirate Legend');
});

test('CPT-4 each ship opens at its own level, and not before', () => {
  assert.deepEqual(['sloop', 'brigantine', 'schooner', 'frigate', 'bombKetch'].map(h => opensAt(DATA, h)), [2, 3, 5, 7, 9]);
  for (const id of Object.keys(DATA.hulls)) {
    const L = opensAt(DATA, id); assert.ok(C.levels.some(l => l.hull === id), `${id} has a level`);
    assert.equal(C.levels[L - 1].opens, DATA.hulls[id].name);
    assert.ok(isOpen(DATA, totalTo(L), id)); if (L > 1) assert.ok(!isOpen(DATA, totalTo(L) - 1, id));
  }
  assert.ok(isOpen(DATA, 0, 'junkyardRaft'));
});

test('CPT-5 CPT-7 the Voyage log: open, coming soon, next and locked', () => {
  const log = voyageLog(DATA, totalTo(5));
  assert.equal(log.length, 20); assert.equal(log.filter(r => r.here).length, 1); assert.ok(log[4].here);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(k => log[k].state), ['open', 'open', 'soon', 'open', 'next', 'locked']);
  // What isn't built says so until it is, and then it is open to anyone past its level.
  const d = structuredClone(DATA); delete d.captain.levels[3].soon;
  assert.equal(voyageLog(d, totalTo(5))[3].state, 'open');
  const later = voyageLog(DATA, totalTo(20)); assert.ok(later.every(r => r.state === 'open' || r.state === 'soon'));
});

test('CPT-6 level 20 is the top, and XP past it is still counted', () => {
  const s = standing(DATA, 1e7); assert.equal(s.level, 20); assert.ok(s.top); assert.equal(s.need, 0);
  assert.equal(cleanXp(1e7), 1e7);
});

test('CPT-7 the levels a run gained, one or several, for the results screen', () => {
  assert.deepEqual(gained(DATA, 0, 99), []);
  assert.deepEqual(gained(DATA, 0, 330).map(r => r.rank), ['Deckhand', 'Powder Monkey']);
  assert.deepEqual(gained(DATA, 330, 331), []); assert.deepEqual(gained(DATA, 1e7, 2e7), []);
});

test('CPT-1 CPT-7 the words: the rank, the way to the next, and what a run earned and opened', () => {
  assert.equal(rankWords(DATA, 0), 'Level 1 · Castaway'); assert.equal(nextWords(DATA, 150), '50 of 230 XP to level 3');
  assert.equal(nextWords(DATA, 1e6), 'You reached the top!'); assert.equal(barShare(DATA, 215), 0.5); assert.equal(barShare(DATA, 1e6), 1);
  const r = { timeAtSeaSec: 600, legsDone: 1, whirlsWon: 1, win: false };
  assert.deepEqual(xpText(DATA, r, 0), { line: '+200 captain XP · 100 of 230 XP to level 3', up: "Level 2: you're now a Deckhand! Opened: Sloop." });
  assert.equal(xpText(DATA, r, 100).up, ''); assert.equal(xpText(DATA, r, 400).up, "Level 4: you're now an Ordinary Seaman!");
  assert.deepEqual(xpText(DATA, r, 0, false), { line: '+200 captain XP · test run, not kept', up: '' });
  assert.deepEqual(voyageLog(DATA, 400).slice(1, 6).map(stateWords), ['Open', 'Open', 'Next · coming soon', 'Locked', 'Coming soon']);
});

test('CPT-1 CPT-6 the XP is banked with the doubloons in one write, survives a reload, and a test run earns none', () => {
  const m = new Map(); let writes = 0;
  const st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => { writes++; m.set(k, v); } };
  const s = run(); s.tick = 125 * DATA.sim.tickHz; s.goldEarned = 50; command(s, 'quit');
  finishRun(s, st, DATA); assert.equal(writes, 1);
  assert.equal(loadSave(st, DATA).captainXp, 20); assert.equal(loadSave(st, DATA).doubloons, 5);
  finishRun(s, st, DATA); assert.equal(loadSave(st, DATA).captainXp, 40);
  finishRun(s, st, DATA, { bank: false }); assert.equal(loadSave(st, DATA).captainXp, 40);
});

test('CPT-7 the Voyage log opens from the title only', () => {
  const f = createFlow(); assert.equal(flowEvent(f, 'voyage'), 'voyage'); assert.equal(canTick(f), false); assert.equal(flowEvent(f, 'voyageBack'), 'title');
  flowEvent(f, 'start'); assert.equal(flowEvent(f, 'voyage'), 'play');
});
