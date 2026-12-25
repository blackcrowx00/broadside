// The Captain's Log, ship mastery and the best runs (LOG rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, results, allRecipes } from '../../web/engine/sim.js';
import { addToLog, cleanLog, shipStars } from '../../web/engine/logbook.js';
import { loadSave, bankRun, progressCode, useProgress } from '../../web/js/save.js';
import { finishRun } from '../../web/js/results.js';
import { PAGES, logPage, pageCount } from '../../web/js/logbook.js';

const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const R = (o = {}) => ({ win: false, leg: 1, storm: 0, goldAtSea: 10, timeAtSeaSec: 60, level: 3, foesSunk: 4, whirlsWon: 0, hull: 'sloop', captain: 'pip', sunkBy: { raider: 4 }, aboard: ['deckCannons'], ...o });

test('LOG-1 LOG-2 LOG-3 a finished run writes what it sank, what it had aboard and how it went; a test run writes nothing', () => {
  const s = createRun(DATA, { seed: 4, hull: 'sloop', weapons: [{ id: 'stormParrot', from: 'parrot' }], crew: [{ id: 'lookout', level: 1 }], curses: ['lastPlank'], god: true }), sunk = {};
  for (let k = 0; k < 90 * 60; k++) { step(s, { mx: 0, my: 0 }); while (s.mode === 'levelUp') command(s, 'skip'); if (s.mode === 'chest') command(s, 'closeChest'); s.ev.n = 0; }
  command(s, 'quit'); const r = results(s); assert.ok(r.foesSunk > 5); assert.equal(Object.values(r.sunkBy).reduce((a, b) => a + b, 0), r.foesSunk);
  for (const id of ['stormParrot', 'parrot', 'lookout', 'lastPlank']) assert.ok(r.aboard.includes(id), id);
  const st = store(); assert.equal(finishRun(s, st, DATA, { bank: false }).save.log, undefined); const f = finishRun(s, st, DATA, { day: '2026-12-25' });
  assert.deepEqual(f.save.log.foes, r.sunkBy); assert.equal(f.save.log.best[0].day, '2026-12-25'); assert.equal(f.save.log.ships.sloop.runs, 1);
  const again = addToLog(DATA, f.save.log, r); for (const k in r.sunkBy) assert.equal(again.foes[k], 2 * r.sunkBy[k]); assert.equal(new Set(again.have).size, again.have.length);
});

test('LOG-4 each ship has five stars of its own: leg 3, a whirlpool boss, a win, 240 minutes and a win at Storm 3', () => {
  const got = (log, sailed) => shipStars(DATA, { log, sailed }, 'sloop').map(s => (s.got ? 1 : 0)).join('');
  assert.equal(got(undefined), '00000'); assert.equal(got(addToLog(DATA, null, R({ leg: 3 }))), '10000'); assert.equal(got(addToLog(DATA, null, R({ whirlsWon: 1 }))), '01000');
  assert.equal(got(addToLog(DATA, null, R({ leg: 3, win: true, storm: 2 }))), '10100'); assert.equal(got(addToLog(DATA, null, R({ leg: 3, win: true, storm: 3 }))), '10101'); assert.equal(got(addToLog(DATA, null, R({ leg: 3, storm: 9 }))), '10000', 'a loss at a high level');
  assert.equal(got(null, { sloop: 240 * 60 - 1 }), '00000'); assert.equal(got(null, { sloop: 240 * 60 }), '00010'); assert.equal(got(addToLog(DATA, null, R({ hull: 'frigate', leg: 3 }))), '00000', 'another ship');
});

test('LOG-5 the ten best runs: a win first, then Storm level, leg, gold, and the shorter time', () => {
  const runs = [R({ leg: 3, win: true, storm: 1 }), R({ leg: 3, win: true, goldAtSea: 900 }), R({ leg: 3, win: true, goldAtSea: 900, timeAtSeaSec: 90 }), R({ leg: 3, storm: 2 }), R({ leg: 3, goldAtSea: 500 }), R({ leg: 2, goldAtSea: 800 })];
  let log = null; for (const r of [4, 1, 5, 0, 3, 2].map(k => runs[k])) log = addToLog(DATA, log, r);
  assert.deepEqual(log.best.map(b => [b.win, b.storm, b.leg, b.gold, b.sec]), runs.map(r => [r.win ? 1 : 0, r.storm, r.leg, r.goldAtSea, r.timeAtSeaSec]));
  for (let k = 0; k < 20; k++) log = addToLog(DATA, log, R({ goldAtSea: k })); assert.equal(log.best.length, DATA.logbook.bestRuns); assert.equal(log.best[0].storm, 1);
});

test('LOG-6 every page lists everything there is, and hides the name of what is not found yet', () => {
  const sizes = Object.fromEntries(Object.keys(PAGES).map(p => [p, logPage(DATA, {}, p).length]));
  assert.equal(sizes.ships, Object.keys(DATA.hulls).length); assert.equal(sizes.captains, Object.keys(DATA.captains.list).length); assert.equal(sizes.finals, allRecipes(DATA).length); assert.equal(sizes.cursed, 6); assert.equal(sizes.weapons, Object.keys(DATA.weapons).filter(k => DATA.weapons[k].kind).length); assert.equal(sizes.best, 0);
  const all = p => logPage(DATA, { log: { have: [...Object.keys(DATA.weapons), ...Object.keys(DATA.crew), ...Object.keys(DATA.curses.items), ...allRecipes(DATA).map(r => r.becomes)], foes: Object.fromEntries(logPage(DATA, {}, 'foes').map(f => [f.id, 2])) } }, p);
  for (const p of ['weapons', 'finals', 'crew', 'cursed', 'foes']) { for (const e of logPage(DATA, {}, p)) assert.ok(!e.got && e.name === '?' && e.line, p); for (const e of all(p)) assert.ok(e.got && e.name.length > 1 && e.line && !/undefined|NaN/.test(e.name + e.line), `${p} ${JSON.stringify(e)}`); }
  const s = createRun(DATA, { seed: 1 }); for (const f of logPage(DATA, {}, 'foes')) assert.ok(s.types.includes(f.id), f.id);
  assert.match(pageCount(DATA, {}, 'ships'), /^0 of 45 stars$/); assert.match(logPage(DATA, { log: addToLog(DATA, null, R({ storm: 2, day: 'x' }), '2026-12-25') }, 'best')[0].line, /Sloop · 1:00 at sea · level 3 · 4 sunk · 2026-12-25/);
});

test('LOG-1 META-7 CODE-3 a damaged log loads as far as it can, and moves with the progress', () => {
  for (const bad of ['x', 7, [], { foes: [], have: 'x', ships: { sloop: 3 }, best: [null, 5, { leg: 2, win: 'yes', gold: -4, day: '<b>' }] }]) { const l = cleanLog(DATA, bad); assert.ok(Array.isArray(l.have) && Array.isArray(l.best)); assert.deepEqual(cleanLog(DATA, JSON.parse(JSON.stringify(l))), l); }
  assert.equal(cleanLog(DATA, { best: [{ leg: 2, day: '<b>' }] }).best[0].day, '');
  const a = store(), b = store(); bankRun(a, DATA, 1, { run: R() }); assert.ok(!useProgress(b, DATA, progressCode(a, DATA)).error); assert.deepEqual(loadSave(b, DATA).log, loadSave(a, DATA).log);
});

test('LOG-1 LOG-5 odd counts count as nothing, a run with nothing aboard is fine, and each part of the order decides alone', () => {
  assert.deepEqual(cleanLog(DATA, { foes: { a: 2.9, b: -1, c: 'x', d: Infinity, e: '3' } }).foes, { a: 2, e: 3 }); assert.deepEqual(addToLog(DATA, null, R({ aboard: undefined })).have, []); assert.deepEqual(addToLog(DATA, { have: ['a'] }, R({ aboard: ['b', 'a'] })).have, ['a', 'b']);
  const base = { win: 0, storm: 1, leg: 2, gold: 50, sec: 100 }, first = (a, b) => { for (const best of [[a, b], [b, a]]) { const l = cleanLog(DATA, { best }).best; assert.deepEqual([l[0].leg, l[0].gold, l[0].sec, l[0].storm, l[0].win], [a.leg, a.gold, a.sec, a.storm, a.win]); } };
  first({ ...base, win: 1, storm: 0 }, base); first({ ...base, storm: 2, leg: 1 }, base); first({ ...base, leg: 3, gold: 1 }, base); first({ ...base, gold: 60, sec: 900 }, base); first({ ...base, sec: 90 }, base);
});
