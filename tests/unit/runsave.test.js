// A run put away and taken up again (MID rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, fingerprint, running } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { packRun, unpackRun } from '../../web/engine/runsave.js';
import { keepRun, keptRun, takeUp, endKept, endedWords, opensAt } from '../../web/js/midrun.js';
import { loadSave, bankRun, progressCode, playtestStorage } from '../../web/js/save.js';
import { finishRun, resultText } from '../../web/js/results.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';

const again = s => unpackRun(DATA, JSON.parse(JSON.stringify(packRun(s))));

test('MID-1 a run taken up again is the same run, and plays on exactly alike, at sea, in fights and in port', () => {
  const seen = new Set(), HZ = DATA.sim.tickHz, sizes = [];
  for (const o of [{ seed: 1 }, { seed: 2, leg: 2, hull: 'frigate', captain: 'polly', keepsake: 'sailmaker', curses: ['lastPlank'] }, { seed: 3, leg: 3, storm: 7, hull: 'galleon' }, { seed: 4, leg: 3, bossAge: 5 }, { seed: 5, leg: 2, whirlSec: 5 }, { seed: 6, leg: 3, whirlSec: 5, storm: 2 }]) {
    const a = createRun(DATA, { ...o, god: true }); let b = again(a), at = 0;
    for (let k = 0; k < 150 * HZ && running(a); k++) {
      const input = botInput(a); step(a, input); step(b, input);
      if (a.mode !== b.mode || a.tick !== b.tick) assert.fail(`seed ${o.seed}: apart at ${a.tick}`);
      const now = a.arena ? `arena ${a.arena.boss}` : a.mode !== 'sea' ? a.mode : a.phase;
      if (k % (7 * HZ) === 0 || !seen.has(now)) { seen.add(now); assert.equal(fingerprint(b), fingerprint(a), `seed ${o.seed} at ${a.tick} (${now})`); const text = JSON.stringify(packRun(a)); sizes.push(text.length); b = unpackRun(DATA, JSON.parse(text)); assert.equal(fingerprint(b), fingerprint(a)); at++; }
      a.ev.n = 0; b.ev.n = 0;
    }
    assert.ok(at > 5);
  }
  for (const m of ['levelUp', 'waves', 'boss']) assert.ok(seen.has(m), `${m}: ${[...seen]}`); assert.ok([...seen].some(m => m.startsWith('arena')), String([...seen]));
  assert.ok(Math.max(...sizes) < 150000, `at most ${Math.max(...sizes)} letters`);
});

const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const KEY = DATA.save.runKey, V = { id: 'run-a', version: '1', day: '2026-12-25' };
const sailed = () => { const s = createRun(DATA, { seed: 9, god: true, hull: 'frigate' }); for (let k = 0; k < 60 * DATA.sim.tickHz; k++) { step(s, botInput(s)); while (s.mode === 'levelUp') command(s, 'skip'); if (s.mode === 'chest') command(s, 'closeChest'); s.ev.n = 0; } s.goldEarned = 640; return s; };

test('MID-2 one run is kept, under its own key: not in the save, nor in a progress code, nor from playtest mode', () => {
  const st = store(), s = sailed(), before = progressCode(st, DATA); assert.equal(keptRun(st, DATA, '1'), null); assert.ok(keepRun(st, DATA, s, V));
  assert.equal(progressCode(st, DATA), before); assert.equal(st.getItem(DATA.save.key), null); assert.equal(fingerprint(takeUp(st, DATA, '1')), fingerprint(s)); assert.ok(keptRun(st, DATA, '1'), 'still kept until the next time');
  const p = playtestStorage(st, DATA); p.useCopy(false, false); assert.equal(keptRun(p, DATA, '1'), null); p.useReal(); assert.ok(keptRun(p, DATA, '1'));
  command(s, 'quit'); assert.equal(keepRun(st, DATA, s, V), false, 'a run that is over is never kept'); assert.equal(keepRun({ getItem: () => null, setItem() { throw new Error('full'); } }, DATA, sailed(), V), false);
});

test('MID-3 a run opens where it was: paused at sea, in port, in a tavern game, and the pickers by themselves', () => {
  const at = o => { const f = createFlow(); flowEvent(f, 'kept'); assert.equal(f.mode, 'kept'); flowEvent(f, 'start'); for (const e of opensAt(o)) flowEvent(f, e); return f.mode; };
  assert.equal(at({ mode: 'sea' }), 'paused'); assert.equal(at({ mode: 'levelUp' }), 'play'); assert.equal(at({ mode: 'port', tavern: {} }), 'port'); assert.equal(at({ mode: 'port', tavern: { high: {} } }), 'tide'); assert.equal(at({ mode: 'port', tavern: { bones: {} } }), 'bones'); assert.equal(at({ mode: 'port', tavern: { kegs: {} } }), 'kegs'); assert.equal(at({ mode: 'port', tavern: { picker: {} } }), 'wheelPick');
  const f = createFlow(); flowEvent(f, 'island'); flowEvent(f, 'kept'); flowEvent(f, 'keptBack'); assert.equal(f.mode, 'island'); flowEvent(f, 'kept'); flowEvent(f, 'start'); flowEvent(f, 'runOver'); flowEvent(f, 'home'); assert.equal(f.mode, 'island');
});

test('MID-4 ending a kept run pays exactly what quitting it pays, once; and a run that ended is no longer kept', () => {
  const a = store(), b = store(), s = sailed(); keepRun(a, DATA, s, V); keepRun(b, DATA, s, V);
  const r = endKept(a, DATA, '1'); assert.equal(r.doubloons, 64); assert.ok(r.saved); assert.equal(endKept(a, DATA, '1'), null);
  command(s, 'quit'); finishRun(s, b, DATA, { day: V.day, id: V.id }); assert.equal(keptRun(b, DATA, '1'), null); assert.equal(endKept(b, DATA, '1'), null); assert.deepEqual(loadSave(a, DATA), loadSave(b, DATA));
});

test('MID-5 a run from another version is only ended and banked; a damaged one is dropped and stops nothing', () => {
  const st = store(); keepRun(st, DATA, sailed(), V); assert.equal(keptRun(st, DATA, '2').fits, false); assert.ok(!takeUp(st, DATA, '2')); assert.equal(endKept(st, DATA, '2').doubloons, 64); assert.equal(loadSave(st, DATA).doubloons, 64);
  const good = (() => { const x = store(); keepRun(x, DATA, sailed(), V); return x.getItem(KEY); })();
  for (const bad of ['{', '7', '[]', '{}', '{"id":"x","version":"1","end":{"doubloons":-4},"run":{"list":[]}}', JSON.stringify({ ...JSON.parse(good), run: { list: [] } }), good.replace('"Float64Array"', '"Function"'), good.replace(/"seed":9(?!.*"seed":9)/, '"seed":{"p":["__proto__"]}'), good.replace(/"weapons":\{"n":\d+\}/, '"weapons":{"n":99999}')]) { assert.notEqual(bad, good); st.setItem(KEY, bad); assert.ok(!takeUp(st, DATA, '1'), bad.slice(0, 60)); assert.ok(!keptRun(st, DATA, '1')); }
  assert.equal(loadSave(st, DATA).doubloons, 64);
});

test('MID-5 a pool cut short, too long or of an unknown kind is a damaged run; what a run can\'t hold is refused when it is put away', () => {
  const packed = () => JSON.parse(JSON.stringify(packRun(sailed()))), pool = p => p.list.find(w => w.t && w.b.length > 3 && w.b[1] > 0); assert.ok(unpackRun(DATA, packed()));
  for (const [what, spoil] of [['letters missing', w => { w.b[2] = w.b[2].slice(4); }], ['past the end', w => { w.b[0] = 1e7; }], ['a size below 0', w => { w.l = -1; }], ['a huge size', w => { w.l = 1e12; }], ['no size', w => { delete w.l; }], ['unknown kind', w => { w.t = 'Function'; }]]) { const p = packed(); spoil(pool(p)); assert.throws(() => unpackRun(DATA, p), /a damaged run/, what); }
  for (const v of [() => 1, Symbol('x'), 5n, new Date(0)]) { const s = createRun(DATA, { seed: 1 }); s.extra = v; assert.throws(() => packRun(s), /can't be put away: run\.extra/); }
  const s = createRun(DATA, { seed: 1 }); Object.assign(s, { odd: [NaN, Infinity, -Infinity, -0, undefined, null] }); const o = unpackRun(DATA, JSON.parse(JSON.stringify(packRun(s)))).odd; [NaN, Infinity, -Infinity, -0, undefined, null].forEach((v, k) => assert.ok(Object.is(o[k], v), String(v)));
  delete s.odd; delete s.flareCount; assert.ok(!('flareCount' in unpackRun(DATA, JSON.parse(JSON.stringify(packRun(s))))), 'nothing of the fresh run is left over');
});

test('MID-4 one run is paid once, however many windows and copies it is ended from, in either order', () => {
  const quit = (s, st, id = V.id) => { if (running(s)) command(s, 'quit'); return finishRun(s, st, DATA, { day: V.day, id }); };
  { const st = store(), s = sailed(); keepRun(st, DATA, s, V); assert.equal(endKept(st, DATA, '1').save.doubloons, 64);
    assert.equal(keepRun(st, DATA, s, V), false, 'not put back'); assert.equal(keptRun(st, DATA, '1'), null);
    const f = quit(s, st); assert.equal(f.save.doubloons, 64); assert.equal(f.save.log.ships.frigate.runs, 1); assert.ok(f.saved && !f.banked); assert.match(resultText(DATA, f.results, f.save, f.banked, f.saved).doubloons, /banked before$/); }
  { const st = store(), s = sailed(); keepRun(st, DATA, s, V); const text = st.getItem(KEY); assert.equal(quit(s, st).save.doubloons, 64); st.setItem(KEY, text); assert.equal(keptRun(st, DATA, '1'), null); assert.equal(endKept(st, DATA, '1'), null); assert.equal(loadSave(st, DATA).doubloons, 64); }
  { const st = store(), a = sailed(), b = sailed(); quit(a, st); keepRun(st, DATA, b, { ...V, id: 'run-b' }); quit(a, st); assert.ok(keptRun(st, DATA, '1'), 'another run that waits stays'); assert.equal(endKept(st, DATA, '1').save.doubloons, 128); }
  { const st = store(), n = DATA.save.runsPaid; for (let k = 0; k < n + 5; k++) bankRun(st, DATA, 1, { id: `r${k}` }); const paid = loadSave(st, DATA).runsPaid; assert.equal(paid.length, n); assert.equal(paid.at(-1), `r${n + 4}`); assert.equal(bankRun(st, DATA, 1, { id: `r${n + 4}` }).save.doubloons, n + 5); }
  for (const runsPaid of ['x', 7, null, [null, 5, {}]]) { const st = store(); st.setItem(DATA.save.key, JSON.stringify({ ...loadSave(st, DATA), runsPaid })); assert.equal(bankRun(st, DATA, 3, { id: 'q' }).save.doubloons, 3); }
});

test("MID-4 MID-5 a pay the phone can't keep isn't lost: the run goes on waiting, and is paid once later", () => {
  const st = store(), full = { getItem: st.getItem, setItem(k, v) { if (k === DATA.save.key) throw new Error('full'); st.setItem(k, v); } }; bankRun(st, DATA, 150); keepRun(st, DATA, sailed(), V);
  for (const version of ['1', '2']) { const r = endKept(full, DATA, version); assert.equal(r.saved, false); assert.equal(r.save.doubloons, 150); assert.equal(r.doubloons, 64); assert.ok(keptRun(st, DATA, version)); assert.match(endedWords(64, r.saved), /couldn't be banked.*still waiting/); }
  assert.equal(endKept(st, DATA, '1').save.doubloons, 214); assert.equal(endKept(st, DATA, '1'), null);
  // Room only once the kept run is gone: it is paid at once.
  for (const end of [t => endKept(t, DATA, '1').saved, (t, s) => { command(s, 'quit'); return finishRun(s, t, DATA, { id: V.id }).saved; }]) { const x = store(), s = sailed(); keepRun(x, DATA, s, V); const tight = { getItem: x.getItem, setItem(k, v) { if (k === DATA.save.key && x.getItem(KEY)) throw new Error('full'); x.setItem(k, v); } }; assert.ok(end(tight, s)); assert.equal(loadSave(x, DATA).doubloons, 64); assert.ok(!x.getItem(KEY)); }
  const s = sailed(); s.odd = () => 1; assert.equal(keepRun(store(), DATA, s, V), false, "a run that can't be packed stops nothing");
});
