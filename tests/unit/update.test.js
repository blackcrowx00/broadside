// SAFE-7 to SAFE-9: the title's update button, the game asking by itself, and starting a newer version. The download: safe.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { createUpdates, updateWords, askWords, atRest } from '../../web/js/update.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';

const cfg = DATA.update, tick = async (n = 12) => { for (let k = 0; k < n; k++) await new Promise(r => setImmediate(r)); };
// A phone with a service worker, whose clock and timers only move when told to. `site(v)`: that version is out. `arrive()`: all of it is in.
function phone({ version = '1.4.36', refuses = false, first = false } = {}) {
  let at = 1e6, out = version, whole = '', part = null, line = 'on', off = false, away = false, early = false; const timers = [], said = [], log = [];
  const reg = { active: first ? null : { state: 'activated' }, installing: null, waiting: null, on: {}, addEventListener: (t, f) => { reg.on[t] = f; }, asks: 0,
    async update() { reg.asks++; if (line === 'hangs') await new Promise(() => {}); if (line !== 'on') throw new TypeError('no'); if (early) { const w = reg.installing = { state: 'installing' }; timers.push([at + 100, () => { w.state = 'redundant'; reg.installing = null; }]); } else if (out !== version && out !== whole && !reg.installing) { reg.installing = { state: 'installing' }; part = part || { v: out, share: 0 }; } return reg; } };
  const hold = { set: async v => { log.push(`hold ${v}`); }, waiting: async () => whole, coming: async () => part };
  const up = createUpdates({ cfg, hold, register: async () => { if (refuses) throw new Error('refused'); return reg; }, reload: () => log.push('reload'), still: () => !away, change: () => { const w = updateWords(up.view()); if (w !== said[said.length - 1]) said.push(w); }, off: () => off,
    now: () => at, online: () => line !== 'off', wait: (f, sec) => { const t = [at + sec * 1000, f]; timers.push(t); return t; } });
  return { up, reg, said, log, words: () => updateWords(up.view()), site: v => { out = v; }, line: v => { line = v; }, off: v => { off = v; }, away: v => { away = v; }, notYet() { early = true; }, clock: sec => { at += sec * 1000; },
    share: s => { part = { ...part, share: s }; }, arrive() { whole = part.v; part = null; reg.installing = null; }, breaks() { const w = reg.installing; w.state = 'redundant'; reg.installing = null; },
    async pass(sec) { await tick(); for (let left = sec; left > 0;) { const next = Math.min(left, 0.05); at += next * 1000; left -= next; const due = timers.filter(t => t[0] <= at); for (const t of due) { timers.splice(timers.indexOf(t), 1); t[1](); } if (due.length) await tick(4); } await tick(); } };
}

test('SAFE-7 the button says plainly how it stands', () => {
  const say = (is, v, share) => updateWords({ is, v, share });
  assert.deepEqual([say('idle'), say('checking'), say('getting', '1.4.37', 0), say('getting', '1.4.37', 0.436), say('getting', '1.4.37', 1), say('ready', '1.4.37'), say('starting', '1.4.37'), say('newest'), say('offline'), say('silent'), say('broken')],
    ['Check for update', 'Checking...', 'Getting 1.4.37...', 'Getting 1.4.37... 43%', 'Getting 1.4.37... 99%', 'Update to 1.4.37', 'Starting 1.4.37...', 'You have the newest', 'No internet, try later', 'No answer, try later', 'It broke off, try again']);
  const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8'); assert.match(html, /<button id="updatebtn"[^>]*hidden/, 'hidden until the game knows'); assert.ok(html.indexOf('id="updatebtn"') < html.indexOf('id="version"') && html.indexOf('id="updatebtn"') > html.indexOf('id="titleline"'));
});
test('SAFE-7 a tap with nothing new: "Checking...", then "You have the newest", and after a while the button is itself again', async () => {
  const p = phone(); await p.up.open(); await p.pass(1); assert.equal(p.words(), 'Check for update', 'what it asks by itself is not told'); assert.deepEqual(p.said, ['Check for update']);
  p.up.check(); assert.equal(p.words(), 'Checking...', 'at once'); await p.pass(0.1); assert.equal(p.words(), 'You have the newest'); await p.pass(cfg.saySec + 1); assert.equal(p.words(), 'Check for update');
});
test('SAFE-7 a tap that finds one: it is fetched, with how far it is, then the button says "Update to" without another tap', async () => {
  const p = phone(); await p.up.open(); await p.pass(1); p.site('1.4.37'); p.up.check(); await p.pass(0.1); assert.equal(p.words(), 'Getting 1.4.37...');
  p.share(0.5); await p.pass(1.5); assert.equal(p.words(), 'Getting 1.4.37... 50%'); p.arrive(); await p.pass(1.5); assert.equal(p.words(), 'Update to 1.4.37'); assert.equal(p.up.ready, '1.4.37'); assert.ok(!p.log.includes('reload'), 'nothing loads by itself');
  await p.pass(3600); assert.equal(p.words(), 'Update to 1.4.37', 'it stays');
});
test('SAFE-7 it never hangs on "Checking": no answer, a refusal or no internet each say so, and the next tap tries again', async () => {
  for (const [line, words, most] of [['hangs', 'No answer, try later', cfg.checkMostSec], ['fails', 'No answer, try later', 0], ['off', 'No internet, try later', 0]]) {
    const p = phone(); await p.up.open(); await p.pass(1); p.line(line); p.up.check(); assert.equal(p.words(), line === 'off' ? words : 'Checking...'); await p.pass(most + 0.2); assert.equal(p.words(), words, line);
    p.line('on'); await p.pass(cfg.saySec + 1); assert.equal(p.words(), 'Check for update'); p.up.check(); await p.pass(0.2); assert.equal(p.words(), 'You have the newest', line);
  }
  assert.ok(cfg.checkMostSec <= 15);
  const slow = phone(); slow.line('hangs'); slow.up.open(); await slow.pass(3); slow.up.check(); assert.equal(slow.words(), 'Checking...'); await slow.pass(cfg.checkMostSec); assert.equal(slow.words(), 'No answer, try later', 'a tap while it asks by itself');
});
test('SAFE-7 the phone\'s cache never answers: the button still comes back', async () => {
  const p = phone(); p.up.hold.waiting = () => new Promise(() => {}); p.up.open(); p.up.check(); await p.pass(cfg.checkMostSec + 0.2); assert.equal(p.words(), 'No answer, try later');
});
test('SAFE-7 no service worker, a test run or playtest mode: no button, nothing asked, and a tap does nothing', async () => {
  const p = phone({ refuses: true }); assert.equal(p.up.view().is, 'none', 'nor before it is there'); await p.up.open(); await p.pass(1); assert.equal(p.up.view().is, 'none');
  const q = phone(); q.off(true); await q.up.open(); await q.pass(1); assert.equal(q.up.view().is, 'none'); assert.equal(q.reg.asks, 0); q.up.check(); await q.up.front(); await q.pass(cfg.askEverySec); await q.up.front(); assert.equal(q.reg.asks, 0); await q.up.start(); assert.deepEqual(q.log, []);
  q.off(false); assert.equal(q.up.view().is, 'idle', 'playtest mode is off again');
});
test('SAFE-7 the first visit: the copy the phone is making of this version is no update', async () => {
  const p = phone({ first: true }); p.reg.installing = { state: 'installing' }; await p.up.open(); await p.pass(1); assert.equal(p.words(), 'Check for update'); assert.equal(p.reg.asks, 0); p.up.check(); await p.pass(0.2); assert.equal(p.words(), 'You have the newest');
});

test('SAFE-8 the game asks by itself when it opens and when it comes back to the front, but not over and over', async () => {
  const p = phone(); await p.up.open(); await p.pass(1); assert.equal(p.reg.asks, 1);
  for (let k = 0; k < 20; k++) { await p.up.front(); await p.pass(1); } assert.equal(p.reg.asks, 1, 'twenty times in twenty seconds');
  await p.pass(cfg.askEverySec); assert.equal(p.reg.asks, 1, 'not by the clock alone'); p.site('1.4.37'); await p.up.front(); await p.pass(0.2); assert.equal(p.reg.asks, 2); assert.equal(p.words(), 'Getting 1.4.37...', 'without a tap');
  assert.ok(cfg.askEverySec >= 60 && cfg.askEverySec <= 3600 && cfg.askAgainSec < cfg.askEverySec);
});
test('SAFE-8 after no answer it asks again sooner, and a clock set back stops nothing', async () => {
  const p = phone(); p.line('fails'); await p.up.open(); await p.pass(1); assert.equal(p.reg.asks, 1); assert.equal(p.words(), 'Check for update', 'said only to who asked'); await p.up.front(); await p.pass(1); assert.equal(p.reg.asks, 1);
  await p.pass(cfg.askAgainSec); p.line('on'); await p.up.front(); await p.pass(0.2); assert.equal(p.reg.asks, 2); await p.pass(cfg.askAgainSec); await p.up.front(); await p.pass(0.2); assert.equal(p.reg.asks, 2, 'it was answered');
  p.clock(-86400); await p.up.front(); await p.pass(0.2); assert.equal(p.reg.asks, 3);
});
test('SAFE-8 SAFE-10 a download the phone cut off while the game was away is taken up again at the front', async () => {
  const p = phone(); await p.up.open(); await p.pass(1); p.site('1.4.37'); p.up.check(); await p.pass(1); p.share(0.3); await p.pass(1.1); assert.equal(p.words(), 'Getting 1.4.37... 30%');
  p.breaks(); await p.pass(1.1); assert.equal(p.words(), 'It broke off, try again'); await p.pass(60); assert.equal(p.words(), 'It broke off, try again', 'it stays'); const n = p.reg.asks; await p.up.front(); await p.pass(1.1); assert.equal(p.reg.asks, n + 1); assert.equal(p.words(), 'Getting 1.4.37... 30%', 'where it stopped');
  p.breaks(); await p.pass(1.1); p.up.check(); await p.pass(0.2); assert.equal(p.words(), 'Getting 1.4.37... 30%', 'or with a tap');
});
test('SAFE-8 while a run is on, a download is not looked after: the frames are the game\'s; back at the title the button knows', async () => {
  const p = phone(); await p.up.open(); await p.pass(1); p.site('1.4.37'); p.up.check(); await p.pass(0.2); let looks = 0; const was = p.up.hold.waiting; p.up.hold.waiting = () => { looks++; return was(); };
  p.away(true); await p.pass(30); assert.equal(looks, 0); p.share(0.7); p.away(false); await p.pass(1.1); assert.equal(p.words(), 'Getting 1.4.37... 70%'); p.away(true); p.arrive(); await p.pass(5); p.away(false); await p.pass(1.1); assert.equal(p.words(), 'Update to 1.4.37');
});
test('SAFE-8 a newer one still is found while an update is waiting for its tap', async () => {
  const p = phone(); await p.up.open(); p.site('1.4.37'); p.up.check(); await p.pass(0.2); p.arrive(); await p.pass(1.1); await p.pass(cfg.askEverySec); p.site('1.4.38'); await p.up.front(); await p.pass(1.1); assert.equal(p.words(), 'Update to 1.4.37', 'until the next is in'); p.arrive(); await p.pass(1.1); assert.equal(p.words(), 'Update to 1.4.38');
});

test('SAFE-9 starting it lets the old version go first, waits for the new one to take over, and loads the page once', async () => {
  const p = phone(); await p.up.open(); p.site('1.4.37'); p.up.check(); await p.pass(0.2); p.arrive(); await p.pass(1.1); p.reg.waiting = { state: 'installed' };
  p.up.start(); p.up.start(); await p.pass(0.5); assert.deepEqual(p.log, ['hold false']); assert.equal(p.words(), 'Starting 1.4.37...'); p.reg.waiting = null; await p.pass(0.5); assert.deepEqual(p.log, ['hold false', 'reload']);
  const q = phone(); await q.up.open(); await q.up.start(); assert.deepEqual(q.log, [], 'nothing to start');
  const r = phone(); await r.up.open(); r.site('1.4.37'); r.up.check(); await r.pass(0.2); r.arrive(); await r.pass(1.1); r.reg.waiting = {}; r.up.hold.set = () => new Promise(() => {}); r.up.start(); await r.pass(8); assert.deepEqual(r.log, ['reload'], 'a phone that never answers doesn\'t stop it');
});
test('SAFE-9 SAFE-8 a run or another screen begun in the moment before the new version starts: the page stays', async () => {
  const p = phone(); await p.up.open(); p.site('1.4.37'); p.up.check(); await p.pass(0.2); p.arrive(); await p.pass(1.1); p.reg.waiting = {}; p.up.start(); await p.pass(0.5); p.away(true); p.reg.waiting = null; await p.pass(1); assert.deepEqual(p.log, ['hold false']); assert.equal(p.words(), 'Update to 1.4.37');
  p.away(false); p.up.start(); await p.pass(0.5); assert.ok(p.log.includes('reload'));
  const f = createFlow(); assert.ok(atRest(f)); flowEvent(f, 'portrait'); assert.ok(atRest(f), 'the phone upright on the title'); flowEvent(f, 'landscape'); flowEvent(f, 'start'); assert.ok(!atRest(f)); flowEvent(f, 'portrait'); assert.ok(!atRest(f)); flowEvent(f, 'landscape'); flowEvent(f, 'runOver'); assert.ok(atRest(f)); flowEvent(f, 'home'); flowEvent(f, 'ships'); assert.ok(!atRest(f));
});
test('SAFE-8 the site gives the new sw.js but still the old files: no false "newest", and it is asked again soon', async () => {
  const p = phone(); await p.up.open(); await p.pass(1); p.notYet(); p.up.check(); await p.pass(1); assert.equal(p.words(), 'No answer, try later'); const n = p.reg.asks; await p.pass(cfg.askAgainSec); p.up.front(); await p.pass(0.2); assert.equal(p.reg.asks, n + 1);
});
test('SAFE-9 with a run waiting: the words, and the way there and back from the title only', () => {
  const w = askWords(DATA, '1.4.37', { end: { doubloons: 12, leg: 2, level: 9, timeAtSeaSec: 400, hull: 'sloop' } });
  assert.equal(w.title, 'Update to 1.4.37'); assert.match(w.run, /^Leg 2 · level 9 · 6:40 at sea · Sloop$/); assert.match(w.why, /run is waiting/); assert.match(w.pays, /update comes when it is over/); assert.match(w.pays, /banks 12 doubloons/);
  assert.match(askWords(DATA, '1.4.37', { end: { doubloons: 12, leg: 2, level: 9, timeAtSeaSec: 400 } }, true).pays, /couldn't be banked.*still waiting.*not updated/i);
  const f = createFlow(); assert.equal(flowEvent(f, 'update'), 'update'); assert.equal(flowEvent(f, 'start'), 'update'); assert.equal(flowEvent(f, 'updateBack'), 'title'); flowEvent(f, 'start'); assert.equal(flowEvent(f, 'update'), 'play'); assert.equal(flowEvent(f, 'updateBack'), 'play');
});
