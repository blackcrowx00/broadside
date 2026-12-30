// SAFE-1 to SAFE-6 and SAFE-10: an update never takes progress away, and one that breaks off does no harm. The button (SAFE-7 to SAFE-9): update.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { DATA } from '../../web/data/index.js';
import { isNewer, createHold } from '../../web/js/hold.js';
import { backupWords } from '../../web/js/backups.js';
import { loadSave, bankRun, backUp, earlierSaves, putBack, progressCode, useProgress } from '../../web/js/save.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';

const { key, backupsKey, backups, replacedKey } = DATA.save, DIR = new URL('../fixtures/saves/', import.meta.url);
const store = (raw, room = Infinity) => {
  const m = new Map(raw === undefined ? [] : [[key, typeof raw === 'string' ? raw : JSON.stringify(raw)]]);
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem(k, v) { if (String(v).length > room) throw new Error('full'); m.set(k, String(v)); } };
};
const S3 = n => ({ version: 3, doubloons: n, captainXp: 900 });

test('SAFE-1 newer versions are told by their numbers', () => {
  for (const [a, b] of [['1.4.10', '1.4.9'], ['1.5.0', '1.4.12'], ['2.0.0', '1.9.9']]) { assert.ok(isNewer(a, b)); assert.ok(!isNewer(b, a)); }
  assert.ok(!isNewer('1.4.8', '1.4.8'));
});

function fakeCaches(names = {}) {
  const all = new Map(Object.entries(names).map(([k, v]) => [k, new Map(v.map(f => [f, 'x']))]));
  return { all, keys: async () => [...all.keys()], match: async (f, { cacheName }) => (all.get(cacheName) || new Map()).get(f),
    open: async n => { if (!all.has(n)) all.set(n, new Map()); const c = all.get(n); return { put: async (f, r) => { c.set(f, await r.text()); }, delete: async f => c.delete(f) }; } };
}
test('SAFE-1 a run holds its version until it is over, in the order things happened; only a whole, newer version counts as waiting', async () => {
  const c = fakeCaches({ 'broadside-1.4.7': ['./version.js'], 'broadside-1.4.8': ['./version.js'], 'broadside-1.4.9': ['./version.js'], 'broadside-1.4.10': [], other: ['./version.js'] }), h = createHold(c, '1.4.8');
  await h.set(true); assert.equal(c.all.get('hold-broadside').get('./held'), '1.4.8');
  h.set(false); h.set(true); await h.set(false); assert.equal(c.all.get('hold-broadside').has('./held'), false);
  assert.equal(await h.waiting(), '1.4.9');
  assert.equal(await createHold(c, '1.4.9').waiting(), '');
  for (const none of [createHold(undefined, '1'), createHold({ open: async () => { throw new Error('shut'); }, keys: async () => { throw new Error('shut'); } }, '1')]) { await none.set(true); assert.equal(await none.waiting(), ''); }
});

// The real web/sw.js, with pretend caches. `ship(v)` is a release arriving; `open()` is what the phone opens, or 'broken'.
// The site gives each file with its version as its text, and version.js as it is. An install that fails leaves the worker before it at work, as a browser does.
function phone() {
  const src = readFileSync(new URL('../../web/sw.js', import.meta.url), 'utf8'), all = new Map(), name = f => String(f.url || f).replace(/^\.\//, '');
  let on = {}, online = true, shut = false, hung = false, wait = 0, lag = 0, lost = '', site = '', left = Infinity, then = null; const got = [], kept = [];
  const cache = m => ({ put: async (f, r) => { m.set(name(f), await r.text()); if (r.init) kept.push([name(f), r.init]); }, delete: async f => m.delete(name(f)), match: async f => (m.has(name(f)) ? {} : undefined), keys: async () => [...m.keys()] });
  const caches = { keys: async () => [...all.keys()], has: async n => all.has(n), delete: async n => all.delete(n), open: async n => { if (shut) throw new Error('shut'); if (!all.has(n)) all.set(n, new Map()); return cache(all.get(n)); },
    match: async (f, { cacheName: n }) => { if (hung) await new Promise(() => {}); if (wait && !n.startsWith('hold')) await new Promise(r => setTimeout(r, wait)); if (shut && n.startsWith('hold')) throw new Error('shut'); const m = all.get(n), k = name(f); return m && m.has(k) ? { text: async () => m.get(k) } : undefined; } };
  const fire = async (type, e = {}, who = on) => { let p; who[type]({ ...e, waitUntil: x => { p = x; }, respondWith: x => { p = x; } }); return p; };
  const get = async (url, mode) => (await fire('fetch', { request: { url, method: 'GET', mode } })).text();
  const download = f => { if (left-- <= 0) { if (!then) throw new Error('cut off'); site = then; then = null; left = Infinity; } got.push(name(f)); const text = name(f) === 'version.js' ? `export const VERSION = '${site}';` : site; return { ok: true, text: async () => text, arrayBuffer: async () => text, headers: { get: () => 'text/javascript' } }; };
  const phone = { all, caches, got, kept, shut: v => { shut = v; }, offline: () => { online = false; }, hang: v => { hung = v; }, slow: (cache, line) => { wait = cache; lag = line; }, lose: f => { lost = f; }, get,
    cut: (n, moves = null) => { left = n; then = moves; }, // after n more files the line is cut off, or the site moves on to another version
    restart() { return phone.ship(null); }, // the phone stopped the worker and starts it again: what it only remembered is gone
    async ship(v) {
      const was = on.v, w = { v: v || was }; if (v) site = v;
      vm.runInNewContext(src.replace(/const VERSION = '[^']+'/, `const VERSION = '${w.v}'`), { caches, AbortController, clearTimeout, Request: class { constructor(url, o = {}) { this.url = url; this.cache = o.cache; } }, Response: class { constructor(t, init) { this.t = t; this.init = init; } async text() { return this.t; } },
        setTimeout: (f, ms, v) => setTimeout(f, ms / 100, v), fetch: async f => { if (f.cache === 'reload') return download(f); if (lag) await new Promise(r => setTimeout(r, lag)); if (!online || (lost && name(f).endsWith(lost))) throw new Error('offline'); return { ok: true, text: async () => 'network' }; }, self: { addEventListener: (t, f) => { w[t] = f; }, skipWaiting() {}, registration: { scope: '' }, clients: { claim: async () => {} } } });
      if (!v) { on = w; return true; }
      try { await fire('install', {}, w); } catch { return false; }
      on = w; await fire('activate'); return true;
    },
    async open(starts = true) { const v = await get('./', 'navigate'), js = await get('js/main.js', 'cors'); assert.equal(js, v, 'the page and its files are of one version'); if (starts) await createHold(caches, v).started(); return v; } };
  return phone;
}
test('SAFE-1 the service worker: a held version opens through any number of updates, also offline, until it is let go', async () => {
  const p = phone(); p.all.set('broadside-1.4.7', new Map([['', '1.4.7']]));
  await p.ship('1.4.8'); assert.equal(await p.open(), '1.4.8', 'coming from 1.4.7');
  const h = createHold(p.caches, '1.4.8'); await h.set(true);
  for (const v of ['1.4.9', '1.4.10', '1.4.11']) { await p.ship(v); for (let k = 0; k < 5; k++) assert.equal(await p.open(), '1.4.8'); }
  assert.deepEqual([...p.all.keys()].filter(k => k.startsWith('broadside-')).sort(), ['broadside-1.4.10', 'broadside-1.4.11', 'broadside-1.4.8'], 'older ones go');
  p.offline(); assert.equal(await p.open(), '1.4.8'); assert.equal(await h.waiting(), '1.4.11');
  await h.set(false); assert.equal(await p.open(), '1.4.11');
  await h.set(true); p.all.delete('broadside-1.4.8'); assert.equal(await p.open(), '1.4.11', 'its files are gone');
});
test('SAFE-1 the service worker: a held version that never starts is let go after three openings, and a hold that can\'t be read holds nothing', async () => {
  const p = phone(); await p.ship('1.4.8'); await createHold(p.caches, '1.4.8').set(true); await p.ship('1.4.9');
  assert.equal(await p.open(false), '1.4.8'); assert.equal(await p.open(false), '1.4.8'); assert.equal(await p.open(), '1.4.8', 'it started, so the count begins again');
  for (let k = 0; k < 3; k++) assert.equal(await p.open(false), '1.4.8');
  for (let k = 0; k < 3; k++) assert.equal(await p.open(false), '1.4.9');
  const q = phone(); await q.ship('1.4.8'); await createHold(q.caches, '1.4.8').set(true); await q.ship('1.4.9'); q.shut(true); assert.equal(await q.open(false), '1.4.9');
});

const files = JSON.parse(readFileSync(new URL('../../web/sw.js', import.meta.url), 'utf8').match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']')).length;
const versions = p => [...p.all.keys()].filter(k => k.startsWith('broadside-')).sort();
test('SAFE-10 a download that breaks off goes on where it stopped, however often, and until it is whole the version before goes on opening', async () => {
  const p = phone(); await p.ship('1.4.8'); assert.equal(await p.open(), '1.4.8'); const h = createHold(p.caches, '1.4.8'), before = p.got.length;
  let tries = 0, whole = false; while (!whole && tries < 50) { p.cut(30); whole = await p.ship('1.4.9'); tries++; if (!whole) { assert.equal(await p.open(), '1.4.8'); assert.equal(await h.waiting(), '', 'it isn\'t called ready'); } }
  assert.ok(whole && tries > 3 && tries < 12, `${tries} short visits`); const names = p.got.slice(before).filter(f => f !== 'version.js'); assert.equal(new Set(names).size, names.length, 'no file is fetched twice');
  assert.equal(p.all.get('broadside-1.4.9').size, files); assert.equal(await h.waiting(), '1.4.9'); assert.equal(await p.open(), '1.4.9');
});
test('SAFE-10 how far a download is can be told while it comes, for the newest one only', async () => {
  const p = phone(); await p.ship('1.4.8'); const h = createHold(p.caches, '1.4.8'); assert.equal(await h.coming(), null);
  p.cut(60); await p.ship('1.4.9'); const c = await h.coming(); assert.equal(c.v, '1.4.9'); assert.ok(c.share > 0.2 && c.share < 0.4, c.share);
  p.cut(Infinity); await p.ship('1.4.10'); assert.equal(await h.coming(), null); assert.equal(await h.waiting(), '1.4.10');
  for (const none of [createHold(undefined, '1'), createHold({ keys: async () => { throw new Error('shut'); } }, '1')]) assert.equal(await none.coming(), null);
});
test('SAFE-10 the site moves on in the middle of a download: the mixture is never opened, and the newest arrives whole', async () => {
  const p = phone(); await p.ship('1.4.8'); p.cut(90, '1.4.10'); assert.equal(await p.ship('1.4.9'), false); assert.deepEqual(versions(p), ['broadside-1.4.8']); assert.equal(await p.open(), '1.4.8');
  assert.equal(await p.ship('1.4.10'), true); assert.equal(await p.open(), '1.4.10'); assert.deepEqual([...new Set(p.all.get('broadside-1.4.10').values())].length, 2, 'all of one version, and version.js');
  const q = phone(); await q.ship('1.4.8'); const n = q.got.length; q.cut(0, '1.4.8'); assert.equal(await q.ship('1.4.9'), false, 'the site still gives the old files'); assert.equal(q.got.length, n + 1, 'one small file tells');
});
test('SAFE-10 an unfinished version is thrown away when a newer one is in, and never counts as the one before', async () => {
  const p = phone(); await p.ship('1.4.8'); await p.open(); p.cut(20); await p.ship('1.4.9'); p.cut(Infinity); assert.deepEqual(versions(p), ['broadside-1.4.8', 'broadside-1.4.9']);
  await p.ship('1.4.10'); assert.deepEqual(versions(p), ['broadside-1.4.10', 'broadside-1.4.8']);
  await createHold(p.caches, '1.4.9').set(true); p.all.set('broadside-1.4.9', new Map([['', '1.4.9']])); assert.equal(await p.open(), '1.4.10', 'not even when a run was begun in it');
});
test('SAFE-10 SAFE-1 the game stays open while updates come: its files stay its own, and a run begun then is still held in its version', async () => {
  const p = phone(); await p.ship('1.4.8'); assert.equal(await p.open(), '1.4.8'); const h = createHold(p.caches, '1.4.8');
  for (const v of ['1.4.9', '1.4.10', '1.4.11', '1.4.12']) { await p.ship(v); assert.equal(await p.get('art/island/green-ground.png', 'cors'), '1.4.8', `with ${v} in`); await p.restart(); assert.equal(await p.get('art/island/green-ground.png', 'cors'), '1.4.8', 'also when the worker was stopped between'); }
  assert.deepEqual(versions(p), ['broadside-1.4.11', 'broadside-1.4.12', 'broadside-1.4.8']);
  await h.set(true); assert.equal(await p.open(), '1.4.8'); await h.set(false); assert.equal(await p.get('art/island/green-ground.png', 'cors'), '1.4.8', 'the run is over, the page is still the same'); assert.equal(await p.open(), '1.4.12');
});
test('SAFE-10 what is kept asks to be looked at again, so a page loaded anew never takes an old file the browser still remembers', async () => {
  const p = phone(); await p.ship('1.4.8'); const kept = p.kept.filter(([f]) => f !== './page'); assert.equal(kept.length, files);
  for (const [f, init] of kept) assert.equal(JSON.stringify(init), JSON.stringify({ headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' } }), f);
});

test('SAFE-2 the save is kept as it was the first time each version opens: once a version, newest first, the last three', () => {
  const raw = JSON.stringify(S3(10)), st = store(raw);
  assert.ok(backUp(st, DATA, '1.4.8', '2026-12-26')); assert.equal(st.getItem(key), raw, 'the save itself is untouched');
  bankRun(st, DATA, 5); assert.equal(backUp(st, DATA, '1.4.8', '2026-12-27'), false, 'not again');
  for (const v of ['1.4.9', '1.5.0', '1.5.1']) { bankRun(st, DATA, 100); assert.ok(backUp(st, DATA, v, '2026-12-28')); }
  const list = earlierSaves(st, DATA); assert.equal(backups, 3);
  for (const v of ['1.5.0', '1.5.1', '1.4.9']) assert.equal(backUp(st, DATA, v, ''), false, 'versions that open in turn push nothing out');
  assert.deepEqual(list.map(b => [b.v, b.save.doubloons]), [['1.5.1', 315], ['1.5.0', 215], ['1.4.9', 115]]);
});
test('SAFE-2 nothing to keep, or no room: the game goes on, and older backups make way for a new one', () => {
  for (const st of [store(), store('{broken'), { getItem() { throw new Error('off'); }, setItem() { throw new Error('off'); } }]) { assert.equal(backUp(st, DATA, '1', ''), false); assert.deepEqual(earlierSaves(st, DATA), []); }
  const st = store(S3(1)); for (const v of ['1', '2', '3']) backUp(st, DATA, v, '');
  const small = store(S3(2), 180); small.m.set(backupsKey, st.getItem(backupsKey)); assert.ok(backUp(small, DATA, '4', ''));
  assert.equal(earlierSaves(small, DATA)[0].v, '4'); assert.ok(earlierSaves(small, DATA).length < 3);
  const none = store(S3(2), 5); assert.equal(backUp(none, DATA, '4', ''), false); assert.equal(loadSave(none, DATA).doubloons, 2);
  for (const bad of ['{', '7', 'null', '[null, 3, {"v":"1"}, {"v":"1","raw":"{"}]']) { const s = store(S3(3)); s.m.set(backupsKey, bad); assert.deepEqual(earlierSaves(s, DATA), []); assert.ok(backUp(s, DATA, '2', '')); assert.equal(earlierSaves(s, DATA).length, 1); }
});

test('SAFE-3 an earlier save can be put back, and that can be undone', () => {
  const st = store(S3(500)); backUp(st, DATA, '1.4.8', '2026-12-26'); st.m.set(key, JSON.stringify(S3(7)));
  assert.equal(putBack(st, DATA, earlierSaves(st, DATA)[0]).save.doubloons, 500); assert.equal(loadSave(st, DATA).doubloons, 500);
  const undo = earlierSaves(st, DATA)[0]; assert.equal(undo.v, ''); assert.equal(undo.save.doubloons, 7);
  putBack(st, DATA, undo); assert.equal(loadSave(st, DATA).doubloons, 7); assert.equal(earlierSaves(st, DATA)[0].save.doubloons, 500);
  const code = progressCode(store(S3(40)), DATA); useProgress(st, DATA, code); assert.equal(earlierSaves(st, DATA)[0].save.doubloons, 7, "what a code replaced is there too");
  const full = { getItem: st.getItem, setItem() { throw new Error('full'); } }; assert.equal(putBack(full, DATA, undo).error, 'notSaved'); assert.equal(loadSave(st, DATA).doubloons, 40);
  assert.ok(st.getItem(replacedKey));
});
test('SAFE-3 the words, and the way there: from "Move progress" only', () => {
  assert.equal(backupWords({ v: '1.4.8', day: '2026-12-06' }), 'Before 1.4.8, Dec 6'); assert.equal(backupWords({ v: '1.4.8', day: '' }), 'Before 1.4.8'); assert.equal(backupWords({ v: '', day: '' }), 'The one you last replaced');
  const f = createFlow(); assert.equal(flowEvent(f, 'backups'), 'title'); flowEvent(f, 'move'); assert.equal(flowEvent(f, 'backups'), 'backups'); assert.equal(flowEvent(f, 'backupsBack'), 'move'); assert.equal(flowEvent(f, 'moveBack'), 'title');
  flowEvent(f, 'start'); assert.equal(flowEvent(f, 'backups'), 'play');
});

// tests/fixtures/saves/<version>.json was written by that version's own save.js. Each release adds its own; none is ever removed.
test('SAFE-4 the saves of earlier versions open with everything in them (one from before the captain levels: CPT-8)', () => {
  const files = readdirSync(DIR); assert.ok(files.length >= 10);
  for (const f of files) {
    const text = readFileSync(new URL(f, DIR), 'utf8').trim(), was = JSON.parse(text), st = store(text), now = loadSave(st, DATA);
    const keep = was.version < DATA.save.freshFrom ? ['doubloons', 'paint', 'bossWins'] : Object.keys(was).filter(k => k !== 'version');
    assert.ok(was.doubloons > 0 && keep.length >= 3);
    for (const k of keep) assert.deepEqual(now[k], was[k], `${f}: ${k}`);
    bankRun(st, DATA, 1); assert.equal(loadSave(st, DATA).doubloons, was.doubloons + 1, f);
  }
  assert.equal(DATA.save.freshFrom, 3, 'no more fresh starts');
});
test('SAFE-4 the full 1.4.13 save has something in every part a save can have', () => {
  const full = JSON.parse(readFileSync(new URL('1.4.13-full.json', DIR), 'utf8')), src = ['web/js/save.js', 'web/js/badges.js', 'web/js/looks.js', ...readdirSync(new URL('../../web/engine/', import.meta.url)).map(f => `web/engine/${f}`)].map(f => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8')).join('\n');
  const parts = new Set(['paid', 'hull', 'version', ...[...src.matchAll(/\bsave\.(\w+) \+?= /g)].map(m => m[1]), ...[...src.matchAll(/\{ \.\.\.bank, ([^\n]*?) \}/g)].flatMap(m => [...m[1].replace(/\{.*/, '').matchAll(/(?:^|, )(\w+)(?=:|,|$| )/g)].map(x => x[1]))]);
  const known = Object.keys(full); assert.ok(parts.size >= 20, [...parts].join());
  for (const k of parts) assert.ok(known.includes(k), `add "${k}" to a full save, written by the game`);
  const empty = v => v == null || v === 0 || v === '' || (typeof v === 'object' && !Object.keys(v).length);
  for (const k of known) assert.ok(!empty(full[k]), k);
  for (const k of ['trip', 'relics', 'day']) assert.ok(full.cave[k]); assert.ok(full.fittings.on.length && full.bottle.on && full.guns.some(Boolean));
});
test('SAFE-5 the game asks the phone to keep its storage', () => { assert.match(readFileSync(new URL('../../web/js/main.js', import.meta.url), 'utf8'), /navigator\.storage\.persist\(\)/); });

test('SAFE-6 the service worker: when the phone\'s cache stops answering, the page and all its files come from the internet, until it answers again', async () => {
  const p = phone(); await p.ship('1.4.8'); assert.equal(await p.open(false), '1.4.8');
  p.hang(true); assert.equal(await p.open(false), 'network');
  p.hang(false); assert.equal(await p.open(false), '1.4.8', 'the cache answers again');
  p.hang(true); p.offline(); const first = await Promise.race([p.open(false).then(() => 'opened', () => 'gave up'), new Promise(r => setTimeout(r, 200, 'waits'))]);
  assert.notEqual(first, 'opened', 'no cache and no internet: nothing to open');
});
test('SAFE-6 SAFE-1 a slow cache: whichever answers first, the page and all its files are of one version, also after the other has answered', async () => {
  const later = ms => new Promise(r => setTimeout(r, ms)); // the limit is 40 ms on this phone
  for (const [cache, line, from] of [[90, 5, 'network'], [70, 90, '1.4.8']]) {
    const p = phone(); await p.ship('1.4.8'); await createHold(p.caches, '1.4.8').set(true); await p.ship('1.4.9');
    p.slow(cache, line); assert.equal(await p.get('./', 'navigate'), from);
    p.slow(0, 0); assert.equal(await p.get('js/main.js', 'cors'), from, 'at once'); await later(150); assert.equal(await p.get('js/main.js', 'cors'), from, 'and after the slower one has come');
    assert.equal(await p.get('./', 'navigate'), '1.4.8', 'the next page has the cache again'); assert.equal(await p.get('js/main.js', 'cors'), '1.4.8');
  }
});
test('SAFE-6 a page from the internet never gets a file of another version from the cache: the file fails, so the page can load itself again', async () => {
  const p = phone(); await p.ship('1.4.8'); p.slow(90, 5); assert.equal(await p.get('./', 'navigate'), 'network');
  p.slow(0, 0); p.lose('main.js'); await assert.rejects(p.get('js/main.js', 'cors'));
});
// SAFE-6: the page's own small script, run on a pretend page.
const opened = (session, state = 'complete', caches) => {
  const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8'), code = html.match(/<script>([\s\S]*?)<\/script>/)[1], timers = [], box = { style: { display: 'none' } }, page = { reloads: 0, box, timers };
  const world = { window: {}, sessionStorage: session, document: { readyState: state, getElementById: () => box, addEventListener: (_, f) => timers.push([0, f]) }, location: { reload: () => { page.reloads++; } }, setTimeout: (f, ms) => timers.push([ms, f]), Number, String, Response, caches };
  vm.runInNewContext(code, world); page.start = world.window.__start; page.wait = ms => { for (let k = 0; k < 3; k++) for (const [at, f] of timers.splice(0)) if (at <= ms) f(); else timers.push([at, f]); }; return page;
};
const tab = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, v); } }; };

test('SAFE-6 a file cut off while opening: the page loads itself again twice at most, then "Try again" shows; a start begins the count again', () => {
  const s = tab();
  for (let k = 0; k < 2; k++) { const p = opened(s); p.start.failed(); p.start.failed(); p.wait(2000); assert.equal(p.reloads, 1); assert.equal(p.box.style.display, 'none'); }
  const p = opened(s); p.start.failed(); p.wait(2000); assert.equal(p.reloads, 0); assert.equal(p.box.style.display, 'flex');
  p.start.again(); assert.equal(p.reloads, 1);
  const q = opened(s); q.start.failed(); q.wait(2000); assert.equal(q.reloads, 1, 'the button gives it both tries again');
  const r = opened(s); r.start.started(); r.start.failed(); r.wait(20000); assert.equal(r.reloads, 0, 'never by itself once it plays'); assert.equal(r.box.style.display, 'flex');
  const t = opened(s); t.start.failed(); t.wait(2000); assert.equal(t.reloads, 1);
});

test('SAFE-6 a slow opening shows the button after 15 seconds and is not loaded again; without storage the page never loops', () => {
  const p = opened(tab()); assert.equal(p.timers[0][0], 15000); p.wait(15000); assert.equal(p.reloads, 0); assert.equal(p.box.style.display, 'flex'); p.start.started(); assert.equal(p.box.style.display, 'none');
  for (const broken of [undefined, { getItem: () => null, setItem() { throw new Error('off'); } }, { getItem: () => null, setItem() {} }]) { const q = opened(broken); q.start.failed(); q.wait(2000); assert.equal(q.reloads, 0); assert.equal(q.box.style.display, 'flex'); }
  const c = tab(); let n = 0; for (let k = 0; k < 6; k++) { const q = opened(c); q.start.failed(); q.start.started(); q.wait(2000); n += q.reloads; if (k > 1) assert.equal(q.box.style.display, 'flex'); }
  assert.equal(n, 2, 'the styles never come: the code starts each time, and still it is only loaded again twice');
  const l = opened({ getItem: () => '2', setItem() {} }, 'loading'); l.start.failed(); assert.equal(l.box.style.display, 'none'); l.wait(0); assert.equal(l.box.style.display, 'flex', 'cut off before the page is read to its end');
});

test('SAFE-6 once the button shows for a slow opening, a file cut off later loads nothing again; and a page on its way out begins nothing', () => {
  const p = opened(tab()); p.wait(15000); p.start.failed(); p.wait(15000); assert.equal(p.reloads, 0); assert.equal(p.box.style.display, 'flex');
  const q = opened(tab()); q.start.failed(); assert.equal(q.start.started(), false); assert.equal(opened(tab()).start.started(), true);
});

test("SAFE-6 SAFE-1 the page's own reloads don't count against a run's version", async () => {
  const m = new Map([['./tries', '2']]), cache = { match: async k => (m.has(k) ? new Response(m.get(k)) : undefined), put: async (k, r) => { m.set(k, await r.text()); } };
  const p = opened(tab(), 'complete', { open: async () => cache }); p.start.failed(); p.wait(400); for (let k = 0; k < 20; k++) await new Promise(r => setImmediate(r));
  assert.equal(m.get('./tries'), '1'); assert.equal(p.reloads, 1); p.wait(5000); assert.equal(p.reloads, 1, 'only once');
  const q = opened(tab(), 'complete', { open: () => new Promise(() => {}) }); q.start.failed(); q.wait(400); assert.equal(q.reloads, 0); q.wait(5000); assert.equal(q.reloads, 1, 'also when the count never answers');
});
