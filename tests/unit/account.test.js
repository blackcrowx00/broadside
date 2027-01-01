// ACCT-1 to ACCT-7: accounts and the cloud save, with a pretend Firebase (cloud-kit.js) under the real cloud.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import * as cloud from '../../web/js/cloud.js';
import { createAccount, decide, mark } from '../../web/js/account.js';
import { entryProblem, accountLine, whoseWords, freshWords, goesIn, ACCOUNT_WORDS } from '../../web/js/account-ui.js';
import { backupWords, putBackWords } from '../../web/js/backups.js';
import { emptySave, loadSave, bankRun, earlierSaves, putBack, useProgress, progressCode, backUp, buyInYard, endTrip } from '../../web/js/save.js';
import { keepRun, keptRun, endKept } from '../../web/js/midrun.js';
import { finishRun } from '../../web/js/results.js';
import { createRun, command, step } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { leave, cameBack } from '../../web/js/google.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';
import { fakeFirebase } from './cloud-kit.js';

const KEY = DATA.save.key, E = 'a@b.co', P = 'secret123';
let runs = 0;
const S = (doubloons, more = {}) => ({ version: 3, doubloons, captainXp: 900, ...more });
function phone(fb, save, o = {}) {
  const m = new Map(save ? [[KEY, JSON.stringify(save)]] : []), st = { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }, timers = [], got = [], flags = { off: false, take: true, now: 1e12 };
  const make = () => createAccount({ data: DATA, storage: st, cloud, version: '1', today: () => '2026-12-26', isOff: () => flags.off, canTake: () => flags.take, onSave: s => got.push(s), onNew: s => { got.push(s); p.began++; }, onChange() { p.drawn++; if (p.a) p.a.changed(); } /* as main.js does */, now: () => flags.now, wait: f => timers.push(f), ...o });
  const p = { drawn: 0, began: 0, st, flags, got, timers, a: null, reopen() { p.a = make(); }, coins: () => loadSave(st, DATA).doubloons, earn: n => bankRun(st, DATA, n, { id: `run${++runs}` }), // each run has its own id, as in the game
    tick: async () => { for (const f of timers.splice(0)) f(); await p.a.sync(); }, rounds: async n => { for (let k = 0; k < n; k++) { for (const f of timers.splice(0)) f(); await new Promise(r => setTimeout(r)); await new Promise(r => setTimeout(r)); } } };
  // Signing up, and "Yes, it's mine" if ACCT-9 asks.
  p.up = async (e, pw) => { const r = await p.a.signUp(e, pw); if (!r.error && p.a.view().state === 'whose') await p.a.choose('mine'); return r; };
  p.reopen(); return p;
}
const run = async f => { const fb = fakeFirebase(), was = globalThis.fetch; globalThis.fetch = fb.fetch; try { await f(fb); } finally { globalThis.fetch = was; } };
const there = (fb, k = 0) => { const d = [...fb.saves.values()][k]; const st = new Map(); st.getItem = q => st.get(q); return JSON.parse(Buffer.from(d.fields.code.stringValue.split('.')[1], 'base64').toString()).doubloons; };

test('ACCT-1 what is typed is checked before anything is sent, and the way there is from the title only', () => {
  assert.equal(entryProblem(DATA, 'x', P, false), ACCOUNT_WORDS.email); assert.match(entryProblem(DATA, E, '', false), /password/); assert.match(entryProblem(DATA, E, 'short', true), /at least 8/);
  assert.equal(entryProblem(DATA, E, 'short', false), '', 'an old short one still signs in'); assert.equal(entryProblem(DATA, E, P, true), '');
  const f = createFlow(); assert.equal(flowEvent(f, 'account'), 'account'); assert.equal(flowEvent(f, 'move'), 'move'); assert.equal(flowEvent(f, 'moveBack'), 'account'); assert.equal(flowEvent(f, 'accountBack'), 'title');
  flowEvent(f, 'start'); assert.equal(flowEvent(f, 'account'), 'play');
});
test('ACCT-2 every answer the cloud can give has its words', async () => {
  for (const [m, w] of [['EMAIL_EXISTS', 'taken'], ['WEAK_PASSWORD : Password should be at least 6 characters', 'weak'], ['INVALID_LOGIN_CREDENTIALS', 'wrong'], ['TOO_MANY_ATTEMPTS_TRY_LATER : x', 'wait'], ['TOKEN_EXPIRED', 'signedOut'], ['NEW_THING', 'server'], [undefined, 'server']]) assert.equal(cloud.authError(m), w);
  const src = readFileSync(new URL('../../web/js/cloud.js', import.meta.url), 'utf8'), used = new Set([...src.matchAll(/[A-Z_]+: '(\w+)'/g)].map(m => m[1]).concat(['offline', 'changed', 'full', 'server']));
  used.delete('changed'); for (const w of used) assert.ok(ACCOUNT_WORDS[w], w);
  await run(async fb => { fb.down = true; const p = phone(fb, S(5)); assert.equal((await p.up(E, P)).error, 'offline'); assert.equal(p.a.view().state, 'out'); });
});
test('ACCT-3 signing up sends the progress; changes follow a moment later, together; no internet only delays them', async () => run(async fb => {
  const p = phone(fb, S(50)); assert.deepEqual(await p.up(E, P), {}); assert.equal(there(fb), 50); assert.equal(p.a.view().state, 'ok');
  p.a.changed(); assert.equal(p.timers.length, 0, 'nothing new, nothing sent');
  p.earn(10); p.a.changed(); p.a.changed(); assert.equal(p.timers.length, 1); await p.tick(); assert.equal(there(fb), 60);
  fb.down = true; p.earn(5); await p.a.sync(); assert.equal(p.a.view().state, 'offline'); assert.equal(p.coins(), 65); fb.down = false; await p.a.sync(); assert.equal(there(fb), 65);
  p.reopen(); p.earn(1); await p.a.sync(); assert.equal(there(fb), 66, 'still signed in after closing the game'); assert.equal(p.a.view().email, E);
  p.flags.now += 2 * 3600e3; fb.tokens.clear(); p.earn(1); await p.a.sync(); assert.equal(there(fb), 67, 'a new token when the old one is used up');
}));
test('ACCT-3 the password is never kept, and the account is in no code, backup or save', async () => run(async fb => {
  const p = phone(fb, S(50)); await p.up(E, P); backUp(p.st, DATA, '9', ''); for (const [k, v] of p.st.m) { assert.ok(!v.includes(P)); if (k !== 'broadside.account') assert.ok(!v.includes(E) && !v.includes('re'), k); }
  assert.ok(!Buffer.from(progressCode(p.st, DATA).split('.')[1], 'base64').toString().includes(E));
}));
test('ACCT-4 what to do', () => {
  const d = (there, same, moved, movedThere, fresh) => decide({ there, same, moved, movedThere, fresh });
  assert.equal(d(false, false, true, true, true), 'send'); assert.equal(d(true, true, true, true, false), 'same'); assert.equal(d(true, false, true, true, true), 'take'); assert.equal(d(true, false, false, true, false), 'take');
  assert.equal(d(true, false, true, false, false), 'send'); assert.equal(d(true, false, true, true, false), 'ask');
  assert.equal(mark({ a: 1, b: { c: 2, d: [1, 2] } }), mark({ b: { d: [1, 2], c: 2 }, a: 1 })); assert.notEqual(mark({ a: [1, 2] }), mark({ a: [2, 1] }));
});
test('ACCT-4 ISLE-9 an island look chosen on a new phone is not progress: signing in asks nothing', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb, { ...emptySave(DATA), isle: 'rocky' }); await a.up(E, P); await b.a.signIn(E, P);
  assert.equal(b.a.view().state, 'took'); assert.equal(b.coins(), 50);
}));
test('ACCT-4 a new phone gets the progress; then each goes on from the other without a question', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); await a.up(E, P); await b.a.signIn(E, P); assert.equal(b.coins(), 50); assert.equal(b.a.view().state, 'took'); assert.equal(b.got.length, 1);
  b.earn(7); await b.a.sync(); await a.a.sync(); assert.equal(a.coins(), 57); a.earn(3); await a.a.sync(); await b.a.sync(); assert.equal(b.coins(), 60); assert.equal(fb.saves.size, 1);
}));
for (const which of ['here', 'there']) test(`ACCT-4 two that differ: nothing is replaced until the player picks (${which}), and the other is kept`, async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb, S(900)); await a.up(E, P); await b.a.signIn(E, P);
  assert.equal(b.a.view().state, 'ask'); assert.equal(b.a.view().other.save.doubloons, 50); assert.equal(b.coins(), 900); assert.equal(there(fb), 50); assert.match(accountLine('ask'), /choose/);
  b.a.changed(); await b.tick(); assert.equal(there(fb), 50); assert.equal(b.a.view().state, 'ask', 'it waits');
  await b.a.choose(which); assert.equal(b.coins(), which === 'here' ? 900 : 50); assert.equal(there(fb), b.coins()); assert.notEqual(b.a.view().state, 'ask');
  assert.equal(earlierSaves(b.st, DATA)[0].save.doubloons, which === 'here' ? 50 : 900);
}));
test('ACCT-4 the save in the account changed while the player was choosing: they are asked again, with the new one', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb, S(900)); await a.up(E, P); await b.a.signIn(E, P); a.earn(5); await a.a.sync();
  await b.a.choose('here'); assert.equal(there(fb), 55); assert.equal(b.a.view().state, 'ask'); assert.equal(b.a.view().other.save.doubloons, 55); await b.a.choose('here'); assert.equal(there(fb), 900);
}));
test('ACCT-4 two phones played apart are asked about, and one that sends first is never written over', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); await a.up(E, P); await b.a.signIn(E, P); a.earn(1); b.earn(2); await a.a.sync(); await b.a.sync(); assert.equal(b.a.view().state, 'ask'); assert.equal(there(fb), 51);
  const c = phone(fb); await c.a.signIn(E, P); c.earn(4); const real = fb.handle; let once = true;
  fb.handle = r => { if (r.method === 'PATCH' && once) { once = false; a.earn(100); const uid = [...fb.saves.keys()][0], d = fb.saves.get(uid); fb.saves.set(uid, { fields: { ...d.fields, code: { stringValue: progressCode(a.st, DATA) } }, updateTime: 'other' }); } return real(r); };
  await c.a.sync(); assert.equal(c.a.view().state, 'ask'); assert.equal(there(fb), 151);
}));
test('ACCT-4 a save that arrived though its answer got lost is known as our own', async () => run(async fb => {
  const p = phone(fb, S(50)); await p.up(E, P); p.earn(5); fb.lose = 1; await p.a.sync(); assert.equal(p.a.view().state, 'offline'); p.earn(5); await p.a.sync(); assert.equal(p.a.view().state, 'ok'); assert.equal(there(fb), 60);
}));
test('ACCT-4 an update of the game that reads the save differently asks nothing by itself', async () => run(async fb => {
  const a = phone(fb, S(50, { odd: 1 })), b = phone(fb); await a.up(E, P); await b.a.signIn(E, P); a.earn(1); await a.a.sync(); await b.a.sync();
  const later = { ...DATA, save: { ...DATA.save, version: 4 } }; const c = phone(fb, null, { data: later, storage: b.st }); await c.a.sync(); assert.equal(c.a.view().state, 'ok'); c.st = b.st; bankRun(b.st, later, 9); await c.a.sync(); assert.equal(c.a.view().state, 'ok'); assert.equal(there(fb), 60);
  a.earn(1); await a.a.sync(); assert.equal(a.a.view().state, 'newer', 'and an older game leaves a newer save alone'); assert.equal(there(fb), 60);
}));
test('ACCT-5 in a cave nothing is taken until it is over; a test run or playtest mode sends and takes nothing', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); await a.up(E, P); await b.a.signIn(E, P); a.earn(5); await a.a.sync();
  b.flags.take = false; await b.a.sync(); assert.equal(b.a.view().state, 'later'); assert.equal(b.coins(), 50); b.flags.take = true; b.a.changed(); await b.tick(); assert.equal(b.coins(), 55);
  const n = fb.log.length; b.flags.off = true; b.earn(1); b.a.changed(); await b.a.sync(); assert.equal(fb.log.length, n); assert.equal(b.timers.length, 0);
}));
test('ACCT-5 storage that is full changes nothing in the account', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); await a.up(E, P); const set = b.st.setItem; b.st.setItem = (k, v) => { if (k === KEY) throw new Error('full'); set(k, v); }; await b.a.signIn(E, P); assert.equal(b.a.view().state, 'phoneFull'); assert.equal(there(fb), 50);
}));
test('ACCT-6 signing out or being signed out keeps the progress here; a used-up sign-in is remembered and said', async () => run(async fb => {
  const p = phone(fb, S(50)); await p.up(E, P); p.a.signOut(); assert.equal(p.a.view().state, 'out'); assert.equal(p.coins(), 50); assert.equal(p.st.getItem('broadside.account'), '');
  await p.a.signIn(E, P); assert.equal(p.a.view().state, 'ok'); fb.tokens.clear(); fb.refreshes.clear(); p.earn(1); await p.a.sync(); assert.equal(p.a.view().state, 'expired'); p.reopen(); assert.deepEqual([p.a.view().state, p.a.view().email], ['expired', E]); assert.match(accountLine('expired'), /sign in again/);
  await p.a.signIn(E, P); assert.equal(there(fb), 51); assert.equal(p.coins(), 51);
}));
test('ACCT-6 deleting the account needs the password, and takes the save and the account but not the progress here', async () => run(async fb => {
  const p = phone(fb, S(50)); await p.up(E, P); assert.equal((await p.a.remove('nope')).error, 'wrong'); assert.equal(fb.saves.size, 1); assert.deepEqual(await p.a.remove(P), {});
  assert.equal(fb.saves.size, 0); assert.equal(fb.accounts.size, 0); assert.equal(p.coins(), 50); assert.equal(p.a.view().state, 'out');
}));
test('ACCT-7 the rules in docs/ allow exactly what the game writes, and only to its own account', () => {
  const rules = readFileSync(new URL('../../docs/firestore.rules', import.meta.url), 'utf8'), src = readFileSync(new URL('../../web/js/cloud.js', import.meta.url), 'utf8');
  const wrote = [...src.match(/fields: \{ (.*?) \} \}\)/)[1].matchAll(/(\w+): \{ stringValue/g)].map(m => m[1]); assert.deepEqual(wrote, ['code', 'day', 'game']);
  assert.ok(rules.includes(`hasOnly([${wrote.map(k => `'${k}'`).join(', ')}])`)); assert.equal(rules.match(/request\.auth\.uid == userId/g).length, rules.match(/allow /g).length);
});

test('ACCT-3 an error is not tried again and again by itself, whatever it is; what comes next does try, and waits longer each time', async () => run(async fb => {
  for (const [what, set, clear] of [['offline', () => { fb.down = true; }, () => { fb.down = false; }], ['server', () => { fb.status = 403; }, () => { fb.status = 0; }], ['full', () => { fb.status = 429; }, () => { fb.status = 0; }]]) {
    const p = phone(fb, S(50)); await p.up(`${what}@b.co`, P); set(); p.earn(1); p.a.changed(); const drawn = p.drawn; let tries = 0; const f = globalThis.fetch; globalThis.fetch = (...a) => { tries++; return f(...a); };
    await p.rounds(30); assert.equal(p.a.view().state, what); assert.ok(tries <= 2, `${what}: ${tries} calls`); assert.ok(p.drawn - drawn <= 2);
    if (what === 'offline') { const n = tries; for (let k = 0; k < 10; k++) { p.a.changed(); await p.rounds(1); } assert.equal(tries, n, 'drawing the title again tries nothing'); }
    const was = tries; p.earn(1); p.a.changed(); await p.rounds(5); await p.a.look(); await p.rounds(5); if (what === 'offline') assert.ok(tries > was); else assert.equal(tries, was, 'too soon');
    p.flags.now += 61e3; p.a.changed(); await p.rounds(5); if (what === 'server') { assert.ok(tries > was); const n = tries; p.earn(1); p.flags.now += 61e3; await p.a.look(); assert.equal(tries, n, 'twice as long now'); } if (what === 'full') assert.equal(tries, was, 'hours');
    clear(); await p.a.sync(); assert.equal(p.a.view().state, 'ok', 'the player\'s own tap always tries'); globalThis.fetch = f;
  }
}));
test('ACCT-5 in a cave the newer progress is waited for, not asked for again and again', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); await a.up(E, P); await b.a.signIn(E, P); a.earn(5); await a.a.sync(); b.flags.take = false; await b.a.sync(); const n = fb.log.length;
  b.a.changed(); await b.rounds(30); assert.equal(fb.log.length, n); b.flags.take = true; b.a.changed(); await b.rounds(3); assert.equal(b.coins(), 55);
}));
test('ACCT-6 a deleted account\'s save never comes back: not from another phone whose sign-in still works, nor from a change during the deleting', async () => run(async fb => {
  fb.linger = true; const a = phone(fb, S(50)), b = phone(fb); await a.up(E, P); await b.a.signIn(E, P);
  assert.deepEqual(await a.a.remove(P), {}); b.earn(3); await b.a.sync(); assert.equal(fb.saves.size, 0); assert.equal(b.a.view().state, 'expired'); assert.equal(b.coins(), 53);
  for (const early of ['asked', 'offline']) { // another phone that never agreed on a save with the account
    fb.accounts.clear(); fb.saves.clear(); const x = phone(fb, S(50)), y = phone(fb, S(900)), real = fb.handle; await x.up(E, P);
    if (early === 'offline') fb.handle = r => (r.method === 'GET' ? null : real(r)); await y.a.signIn(E, P); fb.handle = real; assert.equal(y.a.view().state, early === 'asked' ? 'ask' : 'offline');
    assert.deepEqual(await x.a.remove(P), {}); await y.a.sync(); assert.equal(fb.saves.size, 0, early); assert.equal(y.a.view().state, 'expired'); assert.equal(y.coins(), 900);
  }
  const c = phone(fb, S(9)); await c.up('c@b.co', P); c.earn(1); const gone = c.a.remove(P); c.a.sync(); c.a.changed(); await c.rounds(5); assert.deepEqual(await gone, {}); await c.rounds(5); assert.equal(fb.saves.size, 0); assert.equal(c.a.view().state, 'out');
  const d = phone(fb, S(9)); await d.up('d@b.co', P); const real = fb.handle; fb.handle = r => { if (r.url.includes('signInWithPassword')) d.a.sync(); return real(r); }; await d.a.remove(P); await d.rounds(5); assert.equal(fb.saves.size, 0); fb.handle = real;
  const e = phone(fb, S(9)), f = globalThis.fetch; await e.up('e@b.co', P); e.earn(1); // a change while the save is gone and the account not yet
  globalThis.fetch = async (u, o) => { if (o.method === 'DELETE') { const r = await f(u, o); e.a.sync(); return r; } if (u.includes('accounts:delete')) await new Promise(r => setTimeout(r, 30)); return f(u, o); };
  await e.a.remove(P); await e.rounds(5); globalThis.fetch = f; assert.equal(fb.saves.size, 0);
}));
test('ACCT-4 no room on the phone for the save that isn\'t picked: nothing is replaced', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb, S(900)); await a.up(E, P); await b.a.signIn(E, P); const set = b.st.setItem; b.st.setItem = (k, v) => { if (k === DATA.save.putAsideKey) throw new Error('full'); set(k, v); };
  for (const w of ['here', 'there']) { await b.a.choose(w); assert.equal(b.a.view().state, 'phoneFull', w); assert.equal(there(fb), 50); assert.equal(b.coins(), 900); b.st.setItem = set; await b.a.sync(); assert.equal(b.a.view().state, 'ask'); b.st.setItem = (k, v) => { if (k === DATA.save.putAsideKey) throw new Error('full'); set(k, v); }; }
}));
test('ACCT-6 signing out while something is under way: whatever comes back, the phone is signed out and nothing is shown or taken', async () => run(async fb => {
  for (const [what, hit] of [['a read', r => r.method === 'GET'], ['a write', r => r.method === 'PATCH'], ['a renewal', r => r.url.includes('securetoken')]]) for (const fails of [false, true]) {
    fb.saves.clear(); fb.accounts.clear(); const o = phone(fb, S(70)), p = phone(fb); await o.up(E, P); await p.a.signIn(E, P); if (what === 'a write') p.earn(1); else { o.earn(5); await o.a.sync(); }
    if (what === 'a renewal') p.flags.now += 2 * 3600e3; const coins = p.coins(), real = fb.handle, took = p.got.length; let done = 0;
    fb.handle = r => { if (hit(r)) { done++; p.a.signOut(); if (fails) return null; } return real(r); };
    await p.a.sync(); await p.rounds(3); fb.handle = real; assert.equal(done, 1, what); assert.deepEqual([p.a.view().state, p.a.view().email], ['out', ''], `${what} ${fails}`); assert.equal(p.coins(), coins); assert.equal(p.got.length, took); assert.equal(p.st.getItem('broadside.account'), '');
  }
}));
test('ACCT-4 a pick made while a look is under way still counts; a code this game can\'t read is left alone if a newer game wrote it', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb, S(900)); await a.up(E, P); await b.a.signIn(E, P); const s = b.a.sync(), c = b.a.choose('here'); await s; await c; assert.equal(there(fb), 900);
  const d = [...fb.saves.values()][0]; d.fields.code.stringValue = 'BROADSIDE2.later'; d.fields.game.stringValue = '2.0'; d.updateTime = 'z'; b.earn(1); await b.a.sync(); assert.equal(b.a.view().state, 'newer'); assert.equal(d.fields.code.stringValue, 'BROADSIDE2.later');
  d.fields.game.stringValue = '1'; b.flags.now += 1e9; await b.a.sync(); assert.equal(there(fb), 901, 'a damaged one is written over');
}));

const HOME = 'https://game.example/broadside/';
// To Google and back: who chose which account there; the way back is the address the game is opened with.
async function trip(p, email, why = 'in') { const r = await leave(p.st, cloud, HOME, why, p.flags.now); assert.ok(!r.error, r.error); return `${HOME}?state=${new URL(r.url).searchParams.get('state')}&code=${encodeURIComponent(email)}&scope=email`; }
test('ACCT-8 signing in with Google, on two phones: the same account and progress', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); let t = cameBack(a.st, await trip(a, E), a.flags.now); assert.equal(t.why, 'in'); assert.deepEqual(await a.a.google(t.url, t.session), {}); assert.equal(a.a.view().state, 'whose'); await a.a.choose('mine'); assert.equal(a.a.view().state, 'ok'); assert.deepEqual([a.a.view().google, a.a.view().email, there(fb)], [true, E, 50]);
  t = cameBack(b.st, await trip(b, E), b.flags.now); await b.a.google(t.url, t.session); assert.equal(b.coins(), 50); a.reopen(); assert.equal(a.a.view().google, true, 'still known after closing the game');
}));
test('ACCT-8 an account made with a password is the same one with Google; signing in with a password again is no Google', async () => run(async fb => {
  const a = phone(fb, S(50)); await a.up(E, P); assert.equal(a.a.view().google, false); a.a.signOut(); const t = cameBack(a.st, await trip(a, E), a.flags.now); await a.a.google(t.url, t.session); assert.equal(fb.accounts.size, 1); assert.equal(fb.saves.size, 1); assert.equal(a.a.view().state, 'ok');
  fb.confirm = true; const u = cameBack(a.st, await trip(a, E), a.flags.now); assert.equal((await a.a.google(u.url, u.session)).error, 'byPassword'); assert.equal(a.a.view().state, 'ok', 'and nothing else changed');
}));
test('ACCT-8 the way back works once, for a trip from this phone, within the hour; other addresses are nothing', async () => run(async fb => {
  const p = phone(fb, S(5)), now = p.flags.now; for (const u of [HOME, `${HOME}?seed=15`, `${HOME}?state=x`, `${HOME}?code=x`]) assert.equal(cameBack(p.st, u, now), null, u);
  assert.deepEqual(cameBack(p.st, `${HOME}?state=x&code=thief@b.co`, now), { error: 'google' }, 'a link from someone else');
  const u = await trip(p, E); assert.deepEqual(cameBack(p.st, u.replace(/state=\w+/, 'state=other'), now), { error: 'google' }); assert.ok(cameBack(p.st, u, now).session); assert.deepEqual(cameBack(p.st, u, now), { error: 'google' });
  assert.deepEqual(cameBack(p.st, await trip(p, E), now + 2 * 3600e3), { error: 'google' }); const no = (await trip(p, E)).replace(/code=[^&]*/, 'error=access_denied'); assert.deepEqual(cameBack(p.st, no, now), { error: 'cancelled' });
  fb.down = true; assert.equal((await leave(p.st, cloud, HOME, 'in', now)).error, 'offline'); fb.down = false; p.st.setItem = () => { throw new Error('full'); }; assert.equal((await leave(p.st, cloud, HOME, 'in', now)).error, 'phoneFull');
  const f = globalThis.fetch; globalThis.fetch = async () => new Response(JSON.stringify({ authUri: 'https://evil.example/', sessionId: 's' })); assert.equal((await cloud.googleStart(HOME)).error, 'server'); globalThis.fetch = f;
}));
test('ACCT-8 deleting asks Google again, and only that same account is deleted', async () => run(async fb => {
  const p = phone(fb, S(50)); let t = cameBack(p.st, await trip(p, E), p.flags.now); await p.a.google(t.url, t.session); await p.a.choose('mine');
  t = cameBack(p.st, await trip(p, 'someone@else.co', 'delete'), p.flags.now); assert.equal(t.why, 'delete'); assert.equal((await p.a.remove('', t)).error, 'otherGoogle'); assert.ok(fb.accounts.has(E)); assert.equal(fb.accounts.size, 1, 'and no empty account is left for the other');
  const o = phone(fb, S(7)); await o.up('has@one.co', P); t = cameBack(p.st, await trip(p, 'has@one.co', 'delete'), p.flags.now); assert.equal((await p.a.remove('', t)).error, 'otherGoogle'); assert.ok(fb.accounts.has('has@one.co'), 'one that was there stays'); assert.equal(fb.saves.size, 2); fb.accounts.delete('has@one.co'); fb.saves.delete([...fb.saves.keys()][1]); assert.equal(fb.saves.size, 1); assert.equal(p.a.view().state, 'ok');
  t = cameBack(p.st, await trip(p, E, 'delete'), p.flags.now); assert.deepEqual(await p.a.remove('', t), {}); assert.ok(!fb.accounts.has(E)); assert.equal(fb.saves.size, 0); assert.equal(p.a.view().state, 'out'); assert.equal(p.coins(), 50);
}));
test('ACCT-8 signed in or out in another window of the game: this one follows when it comes to the front', async () => run(async fb => {
  const p = phone(fb, S(50)), first = p.a; p.reopen(); const second = p.a; await second.signUp(E, P); await second.choose('mine'); assert.equal(first.view().state, 'out'); await first.look(); assert.equal(first.view().state, 'ok'); assert.equal(first.view().email, E);
  second.signOut(); await first.look(); assert.equal(first.view().state, 'out'); assert.equal(p.coins(), 50);
  { const w = phone(fb, S(50)), one = w.a; await one.signIn(E, P); const busy = one.sync(); w.st.setItem('broadside.account', ''); const n = w.drawn; one.look(); assert.equal(one.view().email, E, 'not during a call'); assert.equal(w.drawn, n); await busy; }
  { const w = phone(fb, S(50)); await w.a.signIn(E, P); w.st.setItem('broadside.account', ''); w.flags.off = true; await w.a.look(); assert.equal(w.a.view().email, E, 'not in playtest mode, which has a storage of its own'); }
  const q = phone(fb, S(9)); q.st.setItem = (k, v) => { if (k === 'broadside.account') throw new Error('full'); q.st.m.set(k, v); }; await q.up('q@b.co', P); await q.a.look(); assert.equal(q.a.view().state, 'ok', 'a full phone doesn\'t sign out');
}));
test('ACCT-8 back from Google with the phone held upright: the Account screen is there once it is turned', () => {
  const f = createFlow(); flowEvent(f, 'portrait'); assert.equal(flowEvent(f, 'accountReturn'), 'rotate'); assert.equal(flowEvent(f, 'landscape'), 'account'); assert.equal(flowEvent(f, 'accountBack'), 'title');
  assert.equal(flowEvent(f, 'accountReturn'), 'account'); const g = createFlow(); flowEvent(g, 'start'); flowEvent(g, 'portrait'); flowEvent(g, 'accountReturn'); assert.equal(flowEvent(g, 'landscape'), 'paused', 'never over a run');
});

// ACCT-9: whose progress is it? `earlier` is what "Earlier saves" lists; `full(p, key)` is a phone with no room for `key`.
const earlier = p => earlierSaves(p.st, DATA).map(b => b.save.doubloons), raw = p => p.st.getItem(KEY), BLANK = emptySave(DATA).doubloons;
const full = (p, key) => { const set = p.st.setItem; p.st.setItem = (k, v) => { if (k === key) throw new Error('full'); set(k, v); }; return () => { p.st.setItem = set; }; };
const waits = (p, gold = 640, sec = 60, id = 'run-a') => { const s = createRun(DATA, { seed: 9, god: true, hull: 'frigate' }); for (let k = 0; k < sec * DATA.sim.tickHz; k++) { step(s, botInput(s)); while (s.mode === 'levelUp') command(s, 'skip'); if (s.mode === 'chest') command(s, 'closeChest'); s.ev.n = 0; } s.goldEarned = gold; assert.ok(keepRun(p.st, DATA, s, { id, version: '1', day: '2026-12-25' })); return s; };
test('ACCT-9 what to do when the account holds no save', () => {
  const d = o => decide({ there: false, same: false, moved: true, movedThere: true, fresh: false, own: false, run: false, ...o });
  assert.equal(d({}), 'whose'); assert.equal(d({ own: true }), 'send'); assert.equal(d({ fresh: true }), 'send'); assert.equal(d({ fresh: true, run: true }), 'whose', 'a run that would pay'); assert.equal(d({ run: true, own: true }), 'send');
  assert.equal(d({ there: true }), 'ask', 'an account that holds one is ACCT-4'); assert.equal(d({ there: true, fresh: true, run: true }), 'take');
});
const WAYS = { 'email sign-up': p => p.a.signUp(E, P), 'email sign-in to an account without a save': async (p, fb) => { fb.accounts.set(E, { uid: 'u-old', email: E, password: P }); return p.a.signIn(E, P); }, Google: async p => { const t = cameBack(p.st, await trip(p, E), p.flags.now); return p.a.google(t.url, t.session); } };
for (const [way, go] of Object.entries(WAYS)) test(`ACCT-9 ${way}: nothing is sent or replaced until the player has said whose it is`, async () => {
  for (const answer of ['mine', 'new']) await run(async fb => {
    const p = phone(fb, S(900)), was = raw(p); assert.deepEqual(await go(p, fb), {}); assert.deepEqual([p.a.view().state, p.a.view().email], ['whose', E]); assert.match(accountLine('whose'), /yours\?.*"Account"/);
    p.a.changed(); await p.rounds(5); await p.a.look(); await p.a.sync(); assert.equal(fb.saves.size, 0); assert.ok(!fb.log.some(l => /^PATCH/.test(l))); assert.equal(raw(p), was); assert.equal(p.a.view().state, 'whose', 'it waits');
    const r = await p.a.choose(answer); assert.equal(p.a.view().state, 'ok'); assert.equal(!!r.started, answer === 'new');
    assert.equal(p.coins(), answer === 'new' ? BLANK : 900); assert.equal(there(fb), p.coins()); assert.deepEqual(earlier(p), answer === 'new' ? [900] : []); assert.equal(p.began, answer === 'new' ? 1 : 0);
    p.earn(7); await p.a.sync(); assert.equal(there(fb), p.coins()); assert.equal(p.a.view().state, 'ok', 'and it is never asked again');
  });
});
test('ACCT-9 "start new" begins with nothing at all, and what was there comes back whole', async () => run(async fb => {
  const more = { hulls: ['junkyardRaft', 'sloop'], hull: 'sloop', log: { runs: [] }, cave: { best: 4, treasures: 1, trip: null }, skipper: 'nell', odd: { kept: 1 } }, p = phone(fb, S(900, more)), was = raw(p); await p.a.signUp(E, P); await p.a.choose('new');
  const { runsPaid, ...left } = loadSave(p.st, DATA); assert.deepEqual(left, emptySave(DATA)); const b = earlierSaves(p.st, DATA)[0]; assert.equal(b.raw, was); assert.equal(b.day, '2026-12-26');
  p.a.signOut(); putBack(p.st, DATA, b); assert.equal(p.coins(), 900); assert.equal(loadSave(p.st, DATA).odd.kept, 1);
}));
test('ACCT-9 what was put aside stays: not the account\'s newer progress, nor the next new player takes its place', async () => run(async fb => {
  const p = phone(fb, S(900)); await p.a.signUp(E, P); await p.a.choose('new'); const q = phone(fb); await q.a.signIn(E, P);
  for (let k = 1; k < 6; k++) { q.earn(k); await q.a.sync(); await p.a.sync(); assert.equal(p.coins(), q.coins()); assert.ok(earlier(p).includes(900), `after ${k}`); }
  p.a.signOut(); await p.a.signUp('c@b.co', P); assert.equal(p.a.view().state, 'whose', 'the second player\'s is there now'); await p.a.choose('new'); assert.ok(earlier(p).includes(900) && earlier(p).includes(15)); assert.equal(p.coins(), BLANK);
  for (let k = 0; k < 5; k++) { p.a.signOut(); p.earn(100 + k); await p.a.signUp(`d${k}@b.co`, P); await p.a.choose('new'); } for (const n of [900, 15, 100, 101, 102, 103, 104]) assert.ok(earlier(p).includes(n), String(n));
  for (let k = 0; k < 9; k++) backUp(p.st, DATA, `9.${k}`, ''); assert.ok(earlier(p).includes(900), 'nor the backups of updates');
}));
test('ACCT-9 no room on the phone: nothing is replaced, and it still asks', async () => run(async fb => {
  for (const key of [DATA.save.putAsideKey, KEY]) {
    fb.saves.clear(); fb.accounts.clear(); const p = phone(fb, S(900)); waits(p); await p.a.signUp(E, P); const all = () => [...p.st.m].filter(([, v]) => v), was = all(), room = full(p, key);
    assert.equal((await p.a.choose('new')).error, 'noRoom'); assert.ok(ACCOUNT_WORDS.noRoom); assert.deepEqual(all(), was, key); assert.equal(p.a.view().state, 'whose'); assert.equal(p.began, 0); assert.equal(fb.saves.size, 0);
    room(); await p.a.choose('new'); assert.equal(p.coins(), BLANK); assert.equal(earlier(p).length, 1);
  }
}));
test('ACCT-9 where nothing has been earned nothing is asked, also not about what is earned afterwards', async () => run(async fb => {
  let n = 0; for (const save of [null, emptySave(DATA), { ...emptySave(DATA), isle: 'rocky' }, { ...emptySave(DATA), runsPaid: ['x'] }]) { const p = phone(fb, save); await p.a.signUp(`n${n}@b.co`, P); assert.equal(p.a.view().state, 'ok'); p.earn(5); await p.a.sync(); assert.equal(there(fb, n++), 5); }
  const p = phone(fb), real = fb.handle; fb.handle = r => (r.url.includes('firestore') ? null : real(r)); await p.a.signUp('late@b.co', P); assert.equal(p.a.view().state, 'offline'); p.earn(5); p.reopen(); fb.handle = real; await p.a.sync(); assert.equal(p.a.view().state, 'ok', 'earned while signed in, before the cloud answered'); assert.equal(there(fb, n), 5);
}));
test('ACCT-9 an account whose save is gone from the cloud isn\'t a new one', async () => run(async fb => {
  const p = phone(fb, S(50)); await p.up(E, P); fb.saves.clear(); p.earn(1); await p.a.sync(); assert.equal(p.a.view().state, 'ok'); assert.equal(there(fb), 51);
  fb.saves.clear(); p.reopen(); await p.a.sync(); assert.equal(there(fb), 51); fb.refreshes.clear(); fb.tokens.clear(); p.earn(1); await p.a.sync(); assert.equal(p.a.view().state, 'expired'); fb.saves.clear(); await p.a.signIn(E, P); assert.equal(p.a.view().state, 'ok', 'nor after signing in again'); assert.equal(there(fb), 52);
  const old = phone(fb, S(70)); await old.up('old@b.co', P); const me = JSON.parse(old.st.getItem('broadside.account')); delete me.own; delete me.whose; old.st.setItem('broadside.account', JSON.stringify(me)); old.reopen(); fb.saves.clear(); old.earn(1); await old.a.sync(); assert.equal(there(fb), 71, 'signed in since before 1.4.40');
}));
test('ACCT-9 the same account signing in again is asked nothing new, and another one is', async () => run(async fb => {
  const p = phone(fb, S(50)); await p.up(E, P); p.a.signOut(); await p.a.signIn(E, P); assert.equal(p.a.view().state, 'ok'); p.a.signOut(); p.earn(1); await p.a.signIn(E, P); assert.equal(p.a.view().state, 'ask', 'ACCT-4, as before');
  const q = phone(fb), real = fb.handle, cut = () => { fb.handle = r => (r.url.includes('firestore') ? null : real(r)); }; cut(); await q.a.signUp('q@b.co', P); q.earn(9); q.a.signOut(); await q.a.signIn('q@b.co', P); q.a.signOut(); fb.handle = real;
  await q.a.signUp('other@b.co', P); assert.equal(q.a.view().state, 'whose', 'somebody else'); q.a.signOut(); await q.a.signIn('q@b.co', P); assert.equal(q.a.view().state, 'ok', 'nothing of it ever reached the cloud, but it is theirs'); assert.equal(there(fb, 1), 9);
  const r = phone(fb); cut(); await r.a.signUp('r@b.co', P); r.earn(9); r.a.signOut(); r.earn(1); fb.handle = real; await r.a.signIn('r@b.co', P); assert.equal(r.a.view().state, 'whose', 'somebody played in between');
}));
test('ACCT-9 until the answer the game goes on, and closing it or signing out loses nothing', async () => run(async fb => {
  const p = phone(fb, S(900)); await p.a.signUp(E, P); p.earn(5); p.a.changed(); await p.rounds(3); assert.equal(p.coins(), 905); assert.equal(fb.saves.size, 0);
  p.reopen(); assert.equal(p.a.view().state, 'whose', 'at once, before the cloud has answered'); await p.a.look(); assert.equal(p.a.view().state, 'whose');
  fb.down = true; p.reopen(); await p.a.look(); assert.equal(p.a.view().state, 'whose', 'without internet too'); fb.down = false; fb.status = 500; await p.a.sync(); assert.equal(p.a.view().state, 'whose'); fb.status = 0;
  const was = raw(p); p.a.signOut(); assert.equal(p.a.view().state, 'out'); assert.equal(raw(p), was); assert.deepEqual(earlier(p), []); assert.equal(fb.saves.size, 0); await p.a.signIn(E, P); assert.equal(p.a.view().state, 'whose', 'and the next time it asks again'); await p.a.choose('mine'); assert.equal(there(fb), 905);
}));
test('ACCT-9 cut off in the middle of "start new": the empty save isn\'t asked about, and the question is gone for good', async () => run(async fb => {
  const p = phone(fb, S(900)); await p.a.signUp(E, P); p.st.setItem(KEY, JSON.stringify(emptySave(DATA))); p.reopen(); await p.a.look(); assert.equal(p.a.view().state, 'ok'); assert.equal(there(fb), BLANK); p.earn(4); fb.down = true; p.reopen(); assert.equal(p.a.view().state, 'waiting'); await p.a.look(); assert.equal(p.a.view().state, 'offline');
}));
test('ACCT-9 SAFE-3 the words: what is here, what becomes of it, and what putting one back means while signed in', () => {
  assert.equal(whoseWords(DATA, loadSave(phone(null, S(900)).st, DATA), true), 'Level 5, 900 doubloons, 2 ships, and a run that is waiting'); assert.ok(!/run/.test(whoseWords(DATA, emptySave(DATA), false) + freshWords(false))); assert.match(freshWords(true), /kept under "Move progress", "Earlier saves"\..*run ends, and its pay is kept/);
  assert.equal(backupWords({ v: '', day: '2027-01-01' }), 'Put aside, Jan 1'); assert.ok(!/account/.test(putBackWords(false))); assert.match(putBackWords(true), /goes into your account too: if it isn't yours, sign out first/);
});
test('ACCT-9 both answers work without internet, and are given once', async () => run(async fb => {
  for (const answer of ['mine', 'new']) {
    fb.saves.clear(); fb.accounts.clear(); const p = phone(fb, S(900)); await p.a.signUp(E, P); fb.down = true; const r = await p.a.choose(answer); assert.equal(!!r.started, answer === 'new'); assert.equal(p.a.view().state, 'offline'); assert.equal(p.coins(), answer === 'new' ? BLANK : 900);
    p.reopen(); assert.equal(p.a.view().state, 'waiting'); p.earn(3); fb.down = false; await p.a.look(); assert.equal(p.a.view().state, 'ok'); assert.equal(there(fb), p.coins()); await p.a.choose('new'); assert.equal(p.coins(), answer === 'new' ? BLANK + 3 : 903, 'an answer to nothing does nothing');
  }
}));
test('ACCT-9 MID-4 "start new" with a run waiting: it is paid to the one who sailed it, and never to the new player', async () => run(async fb => {
  const p = phone(fb, S(900)), s = waits(p); await p.a.signUp(E, P); const pay = (() => { const x = phone(fb, S(900)); waits(x); return endKept(x.st, DATA, '1').save; })(); assert.ok(pay.doubloons > 900);
  await p.a.choose('new'); assert.equal(keptRun(p.st, DATA, '1'), null); assert.equal(p.coins(), BLANK); assert.deepEqual(earlierSaves(p.st, DATA)[0].save, pay, 'with its doubloons, XP and a line in the log'); assert.equal(there(fb), BLANK);
  assert.equal(keepRun(p.st, DATA, s, { id: 'run-a', version: '1' }), false, 'still open in another window: it can\'t be put away again'); command(s, 'quit'); assert.equal(finishRun(s, p.st, DATA, { id: 'run-a' }).save.doubloons, BLANK, 'nor paid to the new player there');
  p.a.signOut(); putBack(p.st, DATA, earlierSaves(p.st, DATA)[0]); assert.equal(finishRun(s, p.st, DATA, { id: 'run-a' }).save.doubloons, pay.doubloons, 'nor paid twice');
  const q = phone(fb, S(900)); waits(q); await q.up('q@b.co', P); assert.ok(keptRun(q.st, DATA, '1').fits, '"Yes, it\'s mine": it goes on waiting'); assert.equal(q.coins(), 900);
  const o = phone(fb, S(900)); waits(o); o.st.setItem(DATA.save.runKey, o.st.getItem(DATA.save.runKey).replace('"version":"1"', '"version":"0"')); await o.a.signUp('o@b.co', P); await o.a.choose('new'); assert.equal(earlier(o)[0], pay.doubloons, 'a run of a version before, too');
}));
test('ACCT-9 a first run that is waiting counts as something earned, if it would pay anything', async () => run(async fb => {
  const p = phone(fb); waits(p); await p.a.signUp(E, P); assert.equal(p.a.view().state, 'whose'); await p.a.choose('new'); assert.equal(p.coins(), BLANK); assert.equal(earlier(p)[0], 64); assert.ok(!keptRun(p.st, DATA, '1'));
  const q = phone(fb); waits(q, 0, 2); await q.a.signUp('q@b.co', P); assert.equal(q.a.view().state, 'ok');
}));
test('ACCT-9 ACCT-5 in a cave, and in playtest mode, an answer changes nothing', async () => run(async fb => {
  const p = phone(fb, S(900)); await p.a.signUp(E, P); const was = [...p.st.m]; p.flags.take = false; assert.equal((await p.a.choose('new')).error, 'later'); assert.deepEqual([...p.st.m], was); assert.equal(p.a.view().state, 'whose'); p.flags.take = true;
  p.flags.off = true; for (const w of ['mine', 'new']) await p.a.choose(w); assert.deepEqual([...p.st.m], was); p.flags.off = false; assert.equal(p.a.view().state, 'whose'); assert.equal(fb.saves.size, 0);
}));
test('ACCT-9 the question and the answer reach another window of the game', async () => run(async fb => {
  for (const answer of ['mine', 'new']) { fb.saves.clear(); fb.accounts.clear();
    const p = phone(fb, S(900)), first = p.a; p.reopen(); const second = p.a; await second.signUp(E, P); await first.look(); assert.equal(first.view().state, 'whose'); await second.choose(answer); const coins = p.coins();
    await first.choose(answer === 'new' ? 'mine' : 'new'); assert.equal(p.coins(), coins, 'an old question on this screen answers nothing'); assert.equal(first.view().state, 'ok'); assert.equal(there(fb), coins); assert.equal(p.got.at(-1).doubloons, coins); }
}));
test('ACCT-9 another phone gave the account a save meanwhile: that is ACCT-4\'s question', async () => run(async fb => {
  for (const answer of ['mine', 'new']) { fb.saves.clear(); fb.accounts.clear(); const p = phone(fb, S(900)), q = phone(fb, S(30)); await p.a.signUp(E, P); await q.a.signIn(E, P); await q.a.choose('mine');
    fb.down = true; await p.a.choose(answer); fb.down = false; await p.a.sync(); assert.equal(there(fb), 30); assert.equal(p.a.view().state, answer === 'mine' ? 'ask' : 'took'); assert.equal(p.coins(), answer === 'mine' ? 900 : 30); }
  const p = phone(fb, S(900)), q = phone(fb, S(30)); await p.a.signUp('z@b.co', P); await q.a.signIn('z@b.co', P); await q.a.choose('mine'); await p.a.look(); assert.equal(p.a.view().state, 'ask'); p.reopen(); assert.equal(p.a.view().state, 'waiting'); await p.a.choose('there'); await p.a.sync(); assert.equal(p.a.view().state, 'ask');
}));
test('ACCT-9 an account whose save can\'t be read holds none: it asks before this phone\'s goes there', async () => run(async fb => {
  const a = phone(fb, S(50)); await a.up(E, P); const d = [...fb.saves.values()][0]; d.fields.code.stringValue = 'BROADSIDE1.broken'; d.fields.game.stringValue = '1'; const p = phone(fb, S(900)); await p.a.signIn(E, P); assert.equal(p.a.view().state, 'whose'); assert.equal(d.fields.code.stringValue, 'BROADSIDE1.broken'); await p.a.choose('mine'); assert.equal(there(fb), 900);
}));
test('ACCT-4 ACCT-9 after a sign-out the next one, whose account holds a save, is asked, and nobody\'s is sent over theirs', async () => run(async fb => {
  for (const signedOut of ['by hand', 'by the cloud']) { fb.saves.clear(); fb.accounts.clear(); const b = phone(fb, S(50)), p = phone(fb, S(900)); await b.up('b@b.co', P); await p.up(E, P); p.earn(5);
    if (signedOut === 'by hand') p.a.signOut(); else { p.flags.now += 2 * 3600e3; fb.tokens.clear(); fb.refreshes.clear(); await p.a.sync(); assert.equal(p.a.view().state, 'expired'); }
    await p.a.signIn('b@b.co', P); assert.equal(p.a.view().state, 'ask', signedOut); p.a.changed(); await p.rounds(5); await p.a.look(); assert.equal(there(fb, 0), 50); assert.equal(p.coins(), 905); }
}));
test('ACCT-4 what an answer put aside stays under "Earlier saves", whatever the account brings later', async () => run(async fb => {
  for (const which of ['here', 'there']) { fb.saves.clear(); fb.accounts.clear(); const a = phone(fb, S(50)), b = phone(fb, S(900)), other = which === 'here' ? 50 : 900; await a.up(E, P); await b.a.signIn(E, P); await b.a.choose(which); assert.deepEqual(earlier(b), [other], 'listed once');
    await a.a.sync(); for (let k = 1; k < 4; k++) { a.earn(k); await a.a.sync(); await b.a.sync(); assert.equal(b.coins(), a.coins()); } assert.ok(earlier(b).includes(other), which); }
}));

// A shared phone. `back(p, n)` puts back the earlier save with n doubloons; `cloudOf(fb, email)` is what an account holds; `over(p, fb)`: the cloud has signed this phone out.
const back = (p, n) => { const b = earlierSaves(p.st, DATA).find(x => x.save.doubloons === n); assert.ok(b, `${n} is not in ${earlier(p)}`); return putBack(p.st, DATA, b, '2027-01-01'); };
const cloudOf = (fb, email) => { const a = fb.accounts.get(email), k = a ? [...fb.saves.keys()].indexOf(a.uid) : -1; return k < 0 ? null : there(fb, k); }, B = 'b@b.co', C = 'c@b.co';
const over = (p, fb) => { p.flags.now += 3 * 3600e3; fb.tokens.clear(); fb.refreshes.clear(); };
const startsNew = async (p, e, coins) => { await p.a.signUp(e, P); await p.a.choose('new'); p.earn(coins); await p.a.sync(); };
test('ACCT-4 SAFE-3 on a shared phone nobody\'s progress is pushed out by what somebody else does', async () => run(async fb => {
  { const p = phone(fb, S(900)), t = phone(fb); await startsNew(p, B, 50); p.a.signOut(); back(p, 900); p.earn(300); back(p, 50); await p.a.signIn(B, P); assert.equal(p.a.view().state, 'ok'); await t.a.signIn(B, P); // the one without an account has 1200
    for (let k = 1; k < 5; k++) { t.earn(1); await t.a.sync(); await p.a.look(); assert.equal(p.coins(), 50 + k); assert.ok(earlier(p).includes(1200), `${k}: ${earlier(p)}`); } }
  fb.accounts.clear(); fb.saves.clear();
  const p = phone(fb, S(900)); await startsNew(p, B, 50); fb.down = true; p.earn(200); await p.a.sync(); p.a.signOut(); back(p, 900); p.earn(5); fb.down = false; // 250 never reached the cloud
  await p.a.signIn(B, P); assert.equal(p.a.view().state, 'ask'); await p.a.choose('there'); assert.equal(p.coins(), 50); for (const n of [250, 905]) assert.ok(earlier(p).includes(n), String(n));
  for (let k = 0; k < 4; k++) { p.earn(1); await p.a.sync(); p.a.signOut(); back(p, 905 + k); p.earn(1); await p.a.signIn(B, P); await p.a.choose('there'); assert.ok(earlier(p).includes(250) && earlier(p).includes(906 + k), `${k}: ${earlier(p)}`); }
}));
test('SAFE-3 two who take turns on one phone: the list doesn\'t grow', async () => run(async fb => {
  const p = phone(fb, S(900)); await startsNew(p, B, 50); // one of them without an account
  for (let k = 0; k < 40; k++) { p.a.signOut(); back(p, 900 + k); p.earn(1); await p.a.signIn(B, P); assert.equal(p.a.view().state, 'ask'); await p.a.choose('there'); assert.equal(p.coins(), 50 + k); p.earn(1); await p.a.sync(); assert.equal(cloudOf(fb, B), 51 + k); assert.ok(earlier(p).includes(901 + k)); assert.ok(earlier(p).length <= 2, `turn ${k}: ${earlier(p)}`); }
  p.a.signOut(); await startsNew(p, C, 10); // and both with one
  for (let k = 0; k < 40; k++) for (const [e, n] of [[B, 90 + k], [C, 10 + k]]) { p.a.signOut(); await p.a.signIn(e, P); assert.equal(p.a.view().state, 'ask'); await p.a.choose('there'); assert.equal(p.coins(), n); p.earn(1); await p.a.sync(); assert.equal(cloudOf(fb, e), n + 1); assert.ok(earlier(p).length <= 3 && earlier(p).includes(940), `turn ${k}: ${earlier(p)}`); }
}));
test('SAFE-3 put back while signed in: the account gets it, and what it held is kept until it is put back', async () => run(async fb => {
  const p = phone(fb, S(900)), t = phone(fb); await startsNew(p, B, 50); await t.a.signIn(B, P); back(p, 900); await p.a.sync(); assert.equal(cloudOf(fb, B), 900); assert.ok(earlier(p).includes(50));
  for (let k = 1; k < 4; k++) { await t.a.sync(); t.earn(k); await t.a.sync(); await p.a.sync(); } p.a.signOut(); p.earn(1); await p.a.signIn(B, P); await p.a.choose('there'); back(p, 907); await p.a.sync(); assert.ok(earlier(p).includes(50), String(earlier(p)));
}));
test('ACCT-6 signed out by the cloud: once "Put back" or a code has brought another progress, signing in asks', async () => run(async fb => {
  const code = progressCode(phone(fb, S(900)).st, DATA);
  for (const how of ['put back', 'code']) for (const window of ['this', 'another']) for (const holds of ['a save', 'no save']) {
    const at = `${how}, ${window} window, ${holds}`; fb.accounts.clear(); fb.saves.clear(); fb.down = false; const p = phone(fb, S(900)); await p.a.signUp(B, P); if (holds === 'no save') over(p, fb); await p.a.choose('new'); if (holds === 'a save') { p.earn(50); await p.a.sync(); over(p, fb); p.earn(20); await p.a.sync(); } assert.equal(p.a.view().state, 'expired', at);
    const mine = p.coins(); if (how === 'code') useProgress(p.st, DATA, code); else back(p, 900); p.earn(5); if (window === 'another') p.reopen(); else await p.a.look(); assert.deepEqual([p.a.view().state, p.a.view().email], ['expired', B], `${at}: still said`);
    await p.a.signIn(B, P); assert.equal(p.a.view().state, holds === 'a save' ? 'ask' : 'whose', at); assert.equal(cloudOf(fb, B), holds === 'a save' ? 50 : null, at); assert.ok(earlier(p).includes(mine), at);
    await p.a.choose(holds === 'a save' ? 'there' : 'new'); assert.equal(cloudOf(fb, B), holds === 'a save' ? 50 : BLANK, at); assert.ok(earlier(p).includes(905), at); p.earn(1); await p.a.sync(); assert.equal(p.a.view().state, 'ok', at);
  }
  const p = phone(fb, S(900)); await p.up(C, P); over(p, fb); p.earn(5); await p.a.sync(); assert.equal(p.a.view().state, 'expired'); p.earn(5); await p.a.signIn(C, P); assert.equal(p.a.view().state, 'ok', 'who only played on is asked nothing'); assert.equal(cloudOf(fb, C), 910);
}));
test('ACCT-3 ACCT-8 two windows: one that is still signed in as somebody else sends nothing and takes nothing for them', async () => run(async fb => {
  const two = async () => { fb.accounts.clear(); fb.saves.clear(); fb.down = false; const p = phone(fb, S(900)), one = p.a; await p.up(E, P); p.reopen(); await p.a.look(); return [p, one, p.a]; }, record = p => JSON.parse(p.st.getItem('broadside.account')).email;
  { const [p, one, other] = await two(); other.signOut(); await other.signUp(B, P); await other.choose('new'); p.earn(10); one.changed(); await p.rounds(5); await one.sync(); // a run ended in the window that stayed
    assert.deepEqual([cloudOf(fb, E), cloudOf(fb, B), record(p), one.view().email], [900, 10, B, B]); }
  // Somebody else signs in during each of the calls of a look or a send.
  const GET = r => r.method === 'GET', PATCH = r => r.method === 'PATCH', RENEW = r => r.url.includes('securetoken');
  for (const [what, hit, fails] of [['a look', GET], ['a send', PATCH], ['a renewal', RENEW], ['a look that fails', GET, 500], ['a renewal that is refused', RENEW, 400], ['a send that fails', PATCH, 500]]) for (const mine of [5, 0]) {
    const [p, one, other] = await two(), real = globalThis.fetch; if (what.includes('renewal')) p.flags.now += 2 * 3600e3; p.earn(mine); if (what.includes('send') && !mine) continue;
    let held = false, go; const gate = new Promise(r => { go = r; }); globalThis.fetch = async (u, o = {}) => { if (!held && hit({ method: o.method || 'GET', url: String(u) })) { held = true; if (fails) { await gate; return new Response('{"error":{"message":"TOKEN_EXPIRED"}}', { status: fails }); } const r = await real(u, o); await gate; return r; } return real(u, o); };
    const s = one.sync(); for (let k = 0; k < 50 && !held; k++) await new Promise(r => setTimeout(r)); assert.ok(held, what); other.signOut(); await other.signUp(B, P); await other.choose('new'); go(); await s; globalThis.fetch = real; await p.rounds(3);
    assert.deepEqual([p.coins(), cloudOf(fb, B), record(p), one.view().email], [BLANK, BLANK, B, B], what); assert.ok(cloudOf(fb, E) >= 900, what); assert.ok(earlier(p).includes(900 + mine), what); p.earn(3); await other.sync(); await one.sync(); assert.equal(cloudOf(fb, B), 3, what); assert.ok(cloudOf(fb, E) >= 900, what); assert.equal(one.view().state, 'ok', what);
  }
  { const [p, one, other] = await two(); other.signOut(); await other.signUp(B, P); await other.choose('new'); one.signOut(); assert.deepEqual([record(p), one.view().email], [B, B], 'an old "Sign out" signs nobody else out'); }
  { const [p, one, other] = await two(); other.signOut(); await other.signUp(B, P); await other.choose('new'); assert.equal((await one.remove(P)).error, 'other'); assert.ok(ACCOUNT_WORDS.other); assert.deepEqual([record(p), one.view().email, cloudOf(fb, B), cloudOf(fb, E), fb.accounts.size], [B, B, BLANK, 900, 2], 'an old "Delete account" deletes nobody, not even with the same password'); }
  { const [p, one, other] = await two(), real = globalThis.fetch; globalThis.fetch = async (u, o) => { const r = await real(u, o); if (String(u).includes('accounts:delete')) { globalThis.fetch = real; other.signOut(); await other.signUp(B, P); await other.choose('new'); } return r; }; await one.remove(P); assert.equal(fb.accounts.has(E), false); assert.deepEqual([record(p), one.view().email], [B, B], 'deleting an account signs nobody else out'); }
  { const [p, one, other] = await two(); for (let k = 0; k < 5; k++) { p.earn(1); await Promise.all([one.sync(), other.sync()]); await one.sync(); p.earn(1); await other.sync(); } assert.deepEqual([one.view().state, other.view().state, cloudOf(fb, E)], ['ok', 'ok', 910], 'the same account in both: no question'); }
  for (const [x, y] of [['new', 'new'], ['mine', 'new'], ['new', 'mine']]) { fb.accounts.clear(); fb.saves.clear(); const p = phone(fb, S(900)), one = p.a; await one.signUp(B, P); p.reopen(); await p.a.look(); await Promise.all([one.choose(x), p.a.choose(y)]); assert.deepEqual([one.view().state, p.a.view().state, p.coins()], ['ok', 'ok', x === 'new' ? BLANK : 900], `${x} and ${y} at once: the first counts`); }
  { fb.accounts.clear(); fb.saves.clear(); const t = phone(fb, S(50)), p = phone(fb, S(900)), one = p.a; await t.up(B, P); await one.signIn(B, P); p.reopen(); p.flags.now += 2 * 3600e3; await p.a.look(); await one.choose('there'); assert.deepEqual([one.view().state, p.coins()], ['took', 50], 'ACCT-4\'s answer counts though the other window has looked since'); await p.a.choose('here'); assert.deepEqual([p.a.view().state, p.coins(), cloudOf(fb, B)], ['ok', 50, 50], 'and the old question there no longer does'); }
}));
test('ACCT-3 a phone that can\'t write who is signed in: signed in until it is closed, and then not as somebody else', async () => run(async fb => {
  const p = phone(fb, S(900)); await p.up(E, P); over(p, fb); p.earn(1); await p.a.sync(); assert.equal(p.a.view().state, 'expired'); const was = p.st.getItem('broadside.account'), set = p.st.setItem; p.st.setItem = (k, v) => { if (k === 'broadside.account' && String(v).length > 20) throw new Error('full'); set(k, v); };
  await p.a.signUp(B, P); assert.equal(p.a.view().state, 'whose'); await p.a.choose('new'); p.earn(7); await p.a.sync(); assert.deepEqual([p.a.view().email, cloudOf(fb, B), cloudOf(fb, E)], [B, 7, 900]); assert.notEqual(p.st.getItem('broadside.account'), was);
  p.reopen(); assert.equal(p.a.view().state, 'out'); p.st.setItem = set; await p.a.signIn(E, P); assert.equal(p.a.view().state, 'ask'); assert.equal(cloudOf(fb, E), 900);
}));
test('ACCT-4 an answer whose other save can\'t be put aside replaces nothing, here or in the account', async () => run(async fb => {
  for (const which of ['there', 'here']) for (let n = 1; n < 9; n++) {
    fb.accounts.clear(); fb.saves.clear(); const t = phone(fb, S(50)), p = phone(fb, S(900)); await t.up(B, P); await p.a.signIn(B, P); assert.equal(p.a.view().state, 'ask');
    const set = p.st.setItem; let k = 0, hit = ''; p.st.setItem = (a, v) => { if (++k === n) { hit = a; throw new Error('full'); } set(a, v); }; await p.a.choose(which); p.st.setItem = set; if (!hit) { assert.ok(n > 2); break; }
    const at = `${which}, write ${n} (${hit})`; if (hit !== 'broadside.account') { assert.equal(p.a.view().state, 'phoneFull', at); assert.equal(p.coins(), 900, at); assert.equal(cloudOf(fb, B), 50, at); } else assert.ok([p.coins(), ...earlier(p)].includes(900) && [p.coins(), ...earlier(p)].includes(50), at);
    await t.a.sync(); for (let j = 0; j < 3; j++) { t.earn(1); await t.a.sync(); await p.a.sync(); } assert.ok([p.coins(), ...earlier(p), cloudOf(fb, B)].some(v => v >= 900), `${at}: ${[p.coins(), ...earlier(p)]}`);
  }
}));
test('ACCT-9 SAFE-3 "it goes into your account too" is said when it does, and only then', () => {
  for (const s of ['ok', 'took', 'waiting', 'offline', 'later', 'server', 'full', 'phoneFull', 'newer']) assert.equal(goesIn(s), true, s);
  for (const s of ['out', 'expired', 'whose', 'ask']) assert.equal(goesIn(s), false, `${s}: signing in or an answer comes first`);
});

// Two phones, both with "Put back". `old(p, text)`: what a phone that still runs 1.4.38 does then: the save is replaced, and nothing is written down.
const old = (p, text) => p.st.setItem(KEY, text), signs = async (p, e) => { p.a.signOut(); await p.a.signIn(e, P); };
test('SAFE-3 ACCT-4 what somebody played on a phone stays there, whatever is put back on the other one', async () => run(async fb => {
  for (const tablet of ['this game', '1.4.38']) for (const how of ['put back', 'code']) { fb.accounts.clear(); fb.saves.clear(); const p = phone(fb, S(900)), t = phone(fb); await startsNew(p, B, 50); await t.a.signIn(B, P); const was = t.st.getItem(KEY);
    if (how === 'code') useProgress(p.st, DATA, progressCode(phone(fb, S(900)).st, DATA)); else back(p, 900); p.earn(300); await p.a.sync(); await t.a.sync(); assert.equal(t.coins(), 1200); if (tablet === '1.4.38') old(t, was); else back(t, 50); await t.a.sync(); await p.a.sync(); assert.equal(p.coins(), 50, 'the phone follows unasked');
    for (let k = 0; k < 70; k++) { t.earn(40); await t.a.sync(); await p.a.sync(); assert.ok(earlier(p).includes(1200), `${tablet}, ${how}, ${k}: ${earlier(p)}`); } assert.ok(earlier(p).length <= 5, String(earlier(p))); }
}));
test('ACCT-4 SAFE-3 what was brought to an account stays for good where the account\'s next change replaces it, also if that goes on from it', async () => run(async fb => {
  const first = S(900, { runsPaid: ['r0'] }), code = progressCode(phone(fb, first).st, DATA);
  for (const how of ['Yes, it\'s mine', 'Use this one', 'Put back', 'a code', 'a sign-in']) { fb.accounts.clear(); fb.saves.clear(); const p = phone(fb, first), t = phone(fb), other = phone(fb, S(50));
    if (how === 'Yes, it\'s mine') await p.up(B, P); else if (how === 'Use this one') { await other.up(B, P); await p.a.signIn(B, P); await p.a.choose('here'); } else if (how === 'a sign-in') { const q = phone(fb, first); await q.up(B, P); await p.a.signIn(B, P); } else { await startsNew(p, B, 50); if (how === 'a code') useProgress(p.st, DATA, code); else back(p, 900); await p.a.sync(); }
    assert.equal(p.a.view().state, 'ok', how); await t.a.signIn(B, P); assert.equal(t.coins(), 900); for (let k = 1; k < 6; k++) { t.earn(1); await t.a.sync(); await p.a.sync(); assert.equal(p.coins(), 900 + k); assert.ok(earlier(p).includes(900), `${how}, ${k}: ${earlier(p)}`); }
    assert.ok(earlier(p).filter(n => n >= 900).length === 2, `${how}: and of those after it only the newest (${earlier(p)})`); assert.deepEqual(earlier(t), [], 'played on the tablet alone'); }
}));
test('SAFE-3 ACCT-9 an account that is deleted elsewhere: what it had got to here stays, whatever comes after', async () => run(async fb => {
  const p = phone(fb, S(900)), t = phone(fb); await p.up(B, P); backUp(p.st, DATA, '9', ''); await signs(p, B); p.earn(500); await p.a.sync(); await t.a.signIn(B, P); await t.a.remove(P); await p.a.look(); assert.equal(p.a.view().state, 'expired');
  const code = n => useProgress(p.st, DATA, progressCode(phone(fb, S(n)).st, DATA)); code(7); putBack(p.st, DATA, earlierSaves(p.st, DATA).find(b => b.v)); code(8); assert.ok(earlier(p).includes(1400), String(earlier(p)));
}));
test('SAFE-3 a year of taking turns leaves a handful of copies, not hundreds', async () => run(async fb => {
  { const a = phone(fb, S(5)), b = phone(fb); await a.up(E, P); await b.a.signIn(E, P); let most = 0, bought = 0; // one person with two phones: 1 to 9 runs, then the other one; what there is for it is bought now and then
    for (let k = 0; k < 365; k++) { const p = k % 2 ? a : b; await p.a.look(); for (let j = 0; j <= k % 9; j++) p.earn(20); if (k % 10 === 9) for (const id of Object.keys(DATA.meta.shipyard)) if (!buyInYard(p.st, DATA, id).error) bought++; await p.a.sync(); assert.ok(['ok', 'took'].includes(p.a.view().state)); most = Math.max(most, earlier(a).length, earlier(b).length); } assert.ok(bought > 20 && most <= 3, `${bought} ${most}`); }
  for (const both of [false, true]) { fb.accounts.clear(); fb.saves.clear(); const p = phone(fb, S(900, { runsPaid: ['a0'] })), t = phone(fb); if (both) await p.up(C, P); p.a.signOut(); await startsNew(p, B, 50); await t.a.signIn(B, P); let most = 0, mine = 900; // two children on one phone, and one of them has a tablet too
    for (let k = 0; k < 365; k++) { p.a.signOut(); if (both) { await p.a.signIn(C, P); if (p.a.view().state === 'ask') await p.a.choose('there'); } else back(p, mine); assert.equal(p.coins(), mine, `${k}`); p.earn(1); mine++; await p.a.sync(); await p.a.signIn(B, P); if (both) { p.a.signOut(); await p.a.signIn(B, P); } assert.equal(p.a.view().state, 'ask'); await p.a.choose('there'); p.earn(1); await p.a.sync(); await t.a.sync(); t.earn(1); await t.a.sync(); await p.a.sync(); assert.ok(earlier(p).includes(mine), `${k}: ${earlier(p)}`); most = Math.max(most, earlier(p).length, earlier(t).length); }
    assert.ok(most <= 6, `${both}: ${most}`); }
}));
test('SAFE-3 MID-4 a run paused in a second window is paid into both people\'s progress: each keeps their own', async () => run(async fb => {
  const dad = phone(fb, S(3000, { captainXp: 90000 })), p = phone(fb), ends = (x, id, n) => bankRun(x.st, DATA, n, { id, xp: 10 }); for (const k of [1, 2, 3]) { ends(dad, `dad${k}`, 500); ends(p, `kid${k}`, 30); } await dad.up(B, P);
  ends(p, 'both', 7); assert.equal(p.coins(), 97); await p.a.signIn(B, P); assert.equal(p.a.view().state, 'ask'); await p.a.choose('there'); assert.equal(p.coins(), 4500); ends(p, 'both', 7); assert.equal(p.coins(), 4507, 'the other window ends it into what is here now'); await p.a.sync();
  for (let k = 0; k < 70; k++) { await dad.a.sync(); dad.earn(5); await dad.a.sync(); await p.a.sync(); assert.equal(p.coins(), dad.coins()); assert.ok(earlier(p).includes(97), `${k}: ${earlier(p)}`); } assert.ok(earlier(p).length <= 3, String(earlier(p)));
}));
test('SAFE-3 a child who has sailed once and then only goes into the caves, on two phones: still a handful', async () => run(async fb => {
  const a = phone(fb), b = phone(fb); await a.up(E, P); a.earn(5); await a.a.sync(); await b.a.signIn(E, P); for (let k = 0; k < 60; k++) { const p = k % 2 ? a : b; await p.a.look(); endTrip(p.st, DATA, { gold: 200, deepest: 1 + (k % 5) }); await p.a.sync(); } assert.ok(earlier(a).length <= 2 && earlier(b).length <= 2, `${earlier(a)} / ${earlier(b)}`);
}));
test('ACCT-9 an answer in a window left open doesn\'t count for somebody who has signed in since', async () => run(async fb => {
  for (const which of ['mine', 'new']) { fb.accounts.clear(); fb.saves.clear(); const p = phone(fb, S(900)), one = p.a; await one.signUp(B, P); p.reopen(); p.a.signOut(); await p.a.signUp(C, P); assert.equal(one.view().email, B); await one.choose(which);
    assert.deepEqual([p.coins(), cloudOf(fb, B), cloudOf(fb, C), one.view().email, one.view().state, earlier(p).length], [900, null, null, C, 'whose', 0], which); await one.choose(which); assert.equal(cloudOf(fb, C), which === 'mine' ? 900 : BLANK, 'asked again, it does'); }
}));
test('ACCT-4 a pick made while a look is under way doesn\'t count for somebody who has signed in meanwhile, nor for a save that wasn\'t shown', async () => run(async fb => {
  const real = globalThis.fetch, hold = () => { let go, held = false; const gate = new Promise(r => { go = r; }); globalThis.fetch = async (u, o = {}) => { const r = await real(u, o); if (!held && (o.method || 'GET') === 'GET' && String(u).includes('firestore')) { held = true; await gate; } return r; }; return () => { globalThis.fetch = real; go(); }; };
  for (const which of ['here', 'there']) for (const what of ['somebody else', 'a newer save']) { fb.accounts.clear(); fb.saves.clear(); const t = phone(fb, S(50)), q = phone(fb, S(70)), p = phone(fb, S(900)), one = p.a; await t.up(B, P); await q.up(C, P); await one.signIn(B, P); assert.equal(one.view().state, 'ask');
    if (what === 'somebody else') { p.reopen(); await p.a.look(); } else { t.earn(5); await t.a.sync(); } const go = hold(), look = one.sync(); for (let k = 0; k < 5; k++) await new Promise(r => setTimeout(r)); const pick = one.choose(which); if (what === 'somebody else') { p.a.signOut(); await p.a.signIn(C, P); }
    go(); await look; await pick; assert.deepEqual([one.view().email, one.view().state, one.view().other && one.view().other.save.doubloons, p.coins(), cloudOf(fb, B), cloudOf(fb, C)], what === 'somebody else' ? [C, 'ask', 70, 900, 50, 70] : [B, 'ask', 55, 900, 55, 70], `${which}, ${what}`); }
}));
test('SAFE-3 ACCT-4 put back, signed out at once and in again: it is still known as brought here', async () => run(async fb => {
  const first = S(900, { runsPaid: ['r0'] }), p = phone(fb, first), t = phone(fb); await startsNew(p, B, 50); back(p, 900); p.a.signOut(); assert.equal(JSON.parse(p.st.getItem('broadside.left')).brought, true); await p.a.signIn(B, P); assert.equal(p.a.view().state, 'ask'); await p.a.choose('here'); p.a.signOut(); await p.a.signIn(B, P); assert.equal(p.a.view().state, 'ok');
  await t.a.signIn(B, P); for (let k = 1; k < 4; k++) { t.earn(1); await t.a.sync(); await p.a.sync(); assert.ok(earlier(p).includes(900), `${k}: ${earlier(p)}`); }
  const q = phone(fb, first), old = JSON.stringify; await q.up(C, P); await q.a.signOut(); assert.equal(JSON.parse(q.st.getItem('broadside.left')).brought, true); await q.a.signIn(C, P); assert.equal(old(JSON.parse(q.st.getItem('broadside.left'))), '{}', 'the mark goes when they are back'); useProgress(q.st, DATA, progressCode(phone(fb, S(7)).st, DATA)); await q.a.sync(); q.a.signOut(); assert.equal(JSON.parse(q.st.getItem('broadside.left')).brought, true);
}));
test('ACCT-9 ACCT-3 an answer that a full phone couldn\'t write down doesn\'t count for what is put back in another window since', async () => run(async fb => {
  const p = phone(fb, S(900)), one = p.a; await one.signUp(B, P); p.reopen(); await p.a.look(); const set = p.st.setItem; p.st.setItem = (k, v) => { if (k === 'broadside.account') throw new Error('full'); set(k, v); }; fb.down = true; await one.choose('new'); p.st.setItem = set; fb.down = false; assert.equal(p.coins(), BLANK);
  assert.equal(p.a.view().state, 'whose'); assert.equal(goesIn(p.a.state()), false, 'nothing is said about the account there'); back(p, 900); await one.sync(); assert.equal(cloudOf(fb, B), null); assert.equal(one.view().state, 'whose', 'so it asks again'); await one.choose('mine'); assert.equal(cloudOf(fb, B), 900);
}));
test('SAFE-3 a window left open knows who is signed in on the phone by now', async () => run(async fb => {
  const p = phone(fb, S(900)), one = p.a; assert.equal(goesIn(one.state()), false); p.reopen(); await p.up(E, P); assert.equal(goesIn(one.view().state), false); assert.equal(goesIn(one.state()), true); p.a.signOut(); assert.equal(goesIn(one.state()), false);
}));
