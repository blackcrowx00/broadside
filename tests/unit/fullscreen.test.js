// FULL-1 to FULL-4 and CODE-1 to CODE-5: full screen, the Home Screen icon and moving progress with a code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { fullKind, progressWords } from '../../web/js/fullscreen.js';
import { toCode, fromCode, CODE_WORDS } from '../../web/js/savecode.js';
import { loadSave, progressCode, readProgress, useProgress, playtestStorage, emptySave, earlierSaves } from '../../web/js/save.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';

const KEY = DATA.save.key, web = f => new URL(`../../web/${f}`, import.meta.url);
function store(v) {
  const m = new Map(v === undefined ? [] : [[KEY, JSON.stringify(v)]]);
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, x) => m.set(k, String(x)), map: m };
}
const RICH = { version: 3, doubloons: 1234, captainXp: 8830, ranks: { gunCrew: 2 }, hulls: ['junkyardRaft', 'sloop', 'galleon'], hull: 'galleon', bossWins: 2,
  paint: { sail: 'crimson', trim: 'gold' }, cave: { best: 12, treasures: 1 }, sailed: { sloop: 600 }, note: 'Ahoy ⚓ é' };

test('FULL-1 the button: none in the Home Screen game, a switch where the browser can, steps where it can\'t', () => {
  assert.equal(fullKind({ installed: true, canSwitch: true }), 'none');
  assert.equal(fullKind({ installed: true, canSwitch: false }), 'none');
  assert.equal(fullKind({ installed: false, canSwitch: true }), 'switch');
  assert.equal(fullKind({ installed: false, canSwitch: false }), 'steps');
});

test('FULL-3 CODE-1 both screens open from the title only, go back where they came from, and never open during a run', () => {
  const f = createFlow();
  assert.equal(flowEvent(f, 'full'), 'full');
  assert.equal(flowEvent(f, 'move'), 'move');
  assert.equal(flowEvent(f, 'portrait'), 'rotate');
  assert.equal(flowEvent(f, 'landscape'), 'move');
  assert.equal(flowEvent(f, 'moveBack'), 'full');
  assert.equal(flowEvent(f, 'fullBack'), 'title');
  flowEvent(f, 'move');
  assert.equal(flowEvent(f, 'moveBack'), 'title');
  flowEvent(f, 'start');
  for (const ev of ['full', 'move', 'fullBack', 'moveBack']) assert.equal(flowEvent(f, ev), 'play');
});

test('FULL-4 the icons: every one named is there, is a PNG of the size it says, and has no see-through pixels', () => {
  const m = JSON.parse(readFileSync(web('manifest.webmanifest'), 'utf8')), html = readFileSync(web('index.html'), 'utf8');
  assert.equal(m.display, 'fullscreen');
  assert.ok(m.icons.some(i => i.purpose === 'maskable') && m.icons.some(i => i.sizes === '192x192') && m.icons.some(i => i.sizes === '512x512'));
  const touch = html.match(/rel="apple-touch-icon" href="([^"]+)"/)[1];
  for (const { src, sizes } of [...m.icons, { src: touch, sizes: '180x180' }]) {
    const b = readFileSync(web(src));
    assert.equal(b.toString('latin1', 1, 4), 'PNG', src);
    assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, sizes, src);
    assert.equal(b[25], 2, `${src}: plain colours, no see-through`);
  }
});

test('CODE-1 CODE-2 a code brings the whole save to another phone, spaces and line breaks or not', () => {
  const from = store(RICH), code = progressCode(from, DATA), want = loadSave(from, DATA);
  assert.ok(want.note && want.cave.best === 12 && want.hull === 'galleon');
  for (const text of [code, `  ${code}\n`, code.replace(/(.{40})/g, '$1\n ')]) {
    const to = store();
    assert.deepEqual(readProgress(DATA, text).save, want);
    assert.equal(to.map.size, 0, 'reading writes nothing');
    assert.deepEqual(useProgress(to, DATA, text).save, want);
    assert.deepEqual(loadSave(to, DATA), want);
  }
  assert.deepEqual(from.map.size, 1, 'and the first phone keeps its own');
});

test('CODE-2 a code that is something else, cut short, changed or from a newer game changes nothing and says why', () => {
  const code = toCode(RICH), cut = code.slice(0, 60) + code.slice(64);
  for (const [text, error] of [['', 'empty'], ['   ', 'empty'], [null, 'empty'], ['hello', 'notCode'], ['{"doubloons":5}', 'notCode'], [code.slice(0, -3), 'broken'], [code.slice(3), 'notCode'], [cut, 'broken'],
    [`${code}.x`, 'broken'], ['BROADSIDE1..', 'broken'], [toCode([1]), 'broken'], [toCode(null), 'broken'], [toCode(7), 'broken'], [toCode({ ...RICH, version: DATA.save.version + 1 }), 'newer']]) {
    const st = store({ version: 3, doubloons: 9 }), before = st.getItem(KEY);
    assert.equal(fromCode(text, DATA).error, error, String(text).slice(0, 30));
    assert.equal(useProgress(st, DATA, text).error, error);
    assert.equal(st.getItem(KEY), before); assert.equal(st.map.size, 1);
    assert.equal(typeof CODE_WORDS[error], 'string');
  }
});

test('CODE-2 what is in a code is cleaned like any save', () => {
  const { save } = readProgress(DATA, toCode({ version: 3, doubloons: -5, hulls: ['nope', 'sloop'], hull: 'nope', paint: { sail: 'x' }, ranks: { gunCrew: 9999, zzz: 1 } }));
  assert.equal(save.doubloons, 0);
  assert.ok(DATA.hulls[save.hull], 'a ship this game has is picked (a name it doesn\'t know is kept in the list, as in any save)');
  assert.equal(save.paint.sail, emptySave(DATA).paint.sail);
});

test('CODE-3 the words say what a code holds', () => {
  assert.equal(progressWords(DATA, loadSave(store(RICH), DATA)), 'Level 20, 1234 doubloons, 3 ships');
  assert.equal(progressWords(DATA, { doubloons: 1, hulls: ['sloop'] }), 'Level 1, 1 doubloon, 1 ship');
});

test('CODE-4 the save it replaces is kept aside, and if the phone can\'t write, nothing changes', () => {
  const st = store({ version: 3, doubloons: 77 }), before = st.getItem(KEY);
  useProgress(st, DATA, toCode(RICH));
  assert.deepEqual(earlierSaves(st, DATA).map(b => b.raw), [before]);
  assert.equal(loadSave(st, DATA).doubloons, 1234);
  for (const full of [DATA.save.putAsideKey, KEY]) {
    const s = store({ version: 3, doubloons: 77 }), put = s.setItem;
    s.setItem = (k, v) => { if (k === full) throw new Error('full'); put(k, v); };
    assert.equal(useProgress(s, DATA, toCode(RICH)).error, 'notSaved');
    assert.equal(s.getItem(KEY), before); assert.deepEqual(earlierSaves(s, DATA), []);
  }
});

test('CODE-5 a playtest copy never reaches the real save through a code', () => {
  const real = store({ version: 3, doubloons: 5 }), st = playtestStorage(real, DATA), before = real.getItem(KEY);
  st.useCopy(true, true);
  useProgress(st, DATA, toCode(RICH));
  assert.equal(real.getItem(KEY), before); assert.equal(real.map.size, 1);
  assert.match(readFileSync(web('js/fullscreen.js'), 'utf8'), /el\.disabled = test; \/\/ CODE-5/);
});
