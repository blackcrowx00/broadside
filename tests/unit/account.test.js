// ACCT-1 to ACCT-7: accounts and the cloud save, with a pretend Firebase (cloud-kit.js) under the real cloud.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import * as cloud from '../../web/js/cloud.js';
import { createAccount, decide, mark } from '../../web/js/account.js';
import { entryProblem, accountLine, ACCOUNT_WORDS } from '../../web/js/account-ui.js';
import { emptySave, loadSave, bankRun, earlierSaves, progressCode, backUp } from '../../web/js/save.js';
import { leave, cameBack } from '../../web/js/google.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';
import { fakeFirebase } from './cloud-kit.js';

const KEY = DATA.save.key, E = 'a@b.co', P = 'secret123';
const S = (doubloons, more = {}) => ({ version: 3, doubloons, captainXp: 900, ...more });
function phone(fb, save, o = {}) {
  const m = new Map(save ? [[KEY, JSON.stringify(save)]] : []), st = { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }, timers = [], got = [], flags = { off: false, take: true, now: 1e12 };
  const make = () => createAccount({ data: DATA, storage: st, cloud, version: '1', today: () => '2026-12-26', isOff: () => flags.off, canTake: () => flags.take, onSave: s => got.push(s), onChange() { p.drawn++; if (p.a) p.a.changed(); } /* as main.js does */, now: () => flags.now, wait: f => timers.push(f), ...o });
  const p = { drawn: 0, st, flags, got, timers, a: null, reopen() { p.a = make(); }, coins: () => loadSave(st, DATA).doubloons, earn: n => bankRun(st, DATA, n), tick: async () => { for (const f of timers.splice(0)) f(); await p.a.sync(); }, rounds: async n => { for (let k = 0; k < n; k++) { for (const f of timers.splice(0)) f(); await new Promise(r => setTimeout(r)); await new Promise(r => setTimeout(r)); } } };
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
  await run(async fb => { fb.down = true; const p = phone(fb, S(5)); assert.equal((await p.a.signUp(E, P)).error, 'offline'); assert.equal(p.a.view().state, 'out'); });
});
test('ACCT-3 signing up sends the progress; changes follow a moment later, together; no internet only delays them', async () => run(async fb => {
  const p = phone(fb, S(50)); assert.deepEqual(await p.a.signUp(E, P), {}); assert.equal(there(fb), 50); assert.equal(p.a.view().state, 'ok');
  p.a.changed(); assert.equal(p.timers.length, 0, 'nothing new, nothing sent');
  p.earn(10); p.a.changed(); p.a.changed(); assert.equal(p.timers.length, 1); await p.tick(); assert.equal(there(fb), 60);
  fb.down = true; p.earn(5); await p.a.sync(); assert.equal(p.a.view().state, 'offline'); assert.equal(p.coins(), 65); fb.down = false; await p.a.sync(); assert.equal(there(fb), 65);
  p.reopen(); p.earn(1); await p.a.sync(); assert.equal(there(fb), 66, 'still signed in after closing the game'); assert.equal(p.a.view().email, E);
  p.flags.now += 2 * 3600e3; fb.tokens.clear(); p.earn(1); await p.a.sync(); assert.equal(there(fb), 67, 'a new token when the old one is used up');
}));
test('ACCT-3 the password is never kept, and the account is in no code, backup or save', async () => run(async fb => {
  const p = phone(fb, S(50)); await p.a.signUp(E, P); backUp(p.st, DATA, '9', ''); for (const [k, v] of p.st.m) { assert.ok(!v.includes(P)); if (k !== 'broadside.account') assert.ok(!v.includes(E) && !v.includes('re'), k); }
  assert.ok(!Buffer.from(progressCode(p.st, DATA).split('.')[1], 'base64').toString().includes(E));
}));
test('ACCT-4 what to do', () => {
  const d = (there, same, moved, movedThere, fresh) => decide({ there, same, moved, movedThere, fresh });
  assert.equal(d(false, false, true, true, true), 'send'); assert.equal(d(true, true, true, true, false), 'same'); assert.equal(d(true, false, true, true, true), 'take'); assert.equal(d(true, false, false, true, false), 'take');
  assert.equal(d(true, false, true, false, false), 'send'); assert.equal(d(true, false, true, true, false), 'ask');
  assert.equal(mark({ a: 1, b: { c: 2, d: [1, 2] } }), mark({ b: { d: [1, 2], c: 2 }, a: 1 })); assert.notEqual(mark({ a: [1, 2] }), mark({ a: [2, 1] }));
});
test('ACCT-4 ISLE-9 an island look chosen on a new phone is not progress: signing in asks nothing', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb, { ...emptySave(DATA), isle: 'rocky' }); await a.a.signUp(E, P); await b.a.signIn(E, P);
  assert.equal(b.a.view().state, 'took'); assert.equal(b.coins(), 50);
}));
test('ACCT-4 a new phone gets the progress; then each goes on from the other without a question', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); await a.a.signUp(E, P); await b.a.signIn(E, P); assert.equal(b.coins(), 50); assert.equal(b.a.view().state, 'took'); assert.equal(b.got.length, 1);
  b.earn(7); await b.a.sync(); await a.a.sync(); assert.equal(a.coins(), 57); a.earn(3); await a.a.sync(); await b.a.sync(); assert.equal(b.coins(), 60); assert.equal(fb.saves.size, 1);
}));
for (const which of ['here', 'there']) test(`ACCT-4 two that differ: nothing is replaced until the player picks (${which}), and the other is kept`, async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb, S(900)); await a.a.signUp(E, P); await b.a.signIn(E, P);
  assert.equal(b.a.view().state, 'ask'); assert.equal(b.a.view().other.save.doubloons, 50); assert.equal(b.coins(), 900); assert.equal(there(fb), 50); assert.match(accountLine('ask'), /choose/);
  b.a.changed(); await b.tick(); assert.equal(there(fb), 50); assert.equal(b.a.view().state, 'ask', 'it waits');
  await b.a.choose(which); assert.equal(b.coins(), which === 'here' ? 900 : 50); assert.equal(there(fb), b.coins()); assert.notEqual(b.a.view().state, 'ask');
  assert.equal(earlierSaves(b.st, DATA)[0].save.doubloons, which === 'here' ? 50 : 900);
}));
test('ACCT-4 the save in the account changed while the player was choosing: they are asked again, with the new one', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb, S(900)); await a.a.signUp(E, P); await b.a.signIn(E, P); a.earn(5); await a.a.sync();
  await b.a.choose('here'); assert.equal(there(fb), 55); assert.equal(b.a.view().state, 'ask'); assert.equal(b.a.view().other.save.doubloons, 55); await b.a.choose('here'); assert.equal(there(fb), 900);
}));
test('ACCT-4 two phones played apart are asked about, and one that sends first is never written over', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); await a.a.signUp(E, P); await b.a.signIn(E, P); a.earn(1); b.earn(2); await a.a.sync(); await b.a.sync(); assert.equal(b.a.view().state, 'ask'); assert.equal(there(fb), 51);
  const c = phone(fb); await c.a.signIn(E, P); c.earn(4); const real = fb.handle; let once = true;
  fb.handle = r => { if (r.method === 'PATCH' && once) { once = false; a.earn(100); const uid = [...fb.saves.keys()][0], d = fb.saves.get(uid); fb.saves.set(uid, { fields: { ...d.fields, code: { stringValue: progressCode(a.st, DATA) } }, updateTime: 'other' }); } return real(r); };
  await c.a.sync(); assert.equal(c.a.view().state, 'ask'); assert.equal(there(fb), 151);
}));
test('ACCT-4 a save that arrived though its answer got lost is known as our own', async () => run(async fb => {
  const p = phone(fb, S(50)); await p.a.signUp(E, P); p.earn(5); fb.lose = 1; await p.a.sync(); assert.equal(p.a.view().state, 'offline'); p.earn(5); await p.a.sync(); assert.equal(p.a.view().state, 'ok'); assert.equal(there(fb), 60);
}));
test('ACCT-4 an update of the game that reads the save differently asks nothing by itself', async () => run(async fb => {
  const a = phone(fb, S(50, { odd: 1 })), b = phone(fb); await a.a.signUp(E, P); await b.a.signIn(E, P); a.earn(1); await a.a.sync(); await b.a.sync();
  const later = { ...DATA, save: { ...DATA.save, version: 4 } }; const c = phone(fb, null, { data: later, storage: b.st }); await c.a.sync(); assert.equal(c.a.view().state, 'ok'); c.st = b.st; bankRun(b.st, later, 9); await c.a.sync(); assert.equal(c.a.view().state, 'ok'); assert.equal(there(fb), 60);
  a.earn(1); await a.a.sync(); assert.equal(a.a.view().state, 'newer', 'and an older game leaves a newer save alone'); assert.equal(there(fb), 60);
}));
test('ACCT-5 in a cave nothing is taken until it is over; a test run or playtest mode sends and takes nothing', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); await a.a.signUp(E, P); await b.a.signIn(E, P); a.earn(5); await a.a.sync();
  b.flags.take = false; await b.a.sync(); assert.equal(b.a.view().state, 'later'); assert.equal(b.coins(), 50); b.flags.take = true; b.a.changed(); await b.tick(); assert.equal(b.coins(), 55);
  const n = fb.log.length; b.flags.off = true; b.earn(1); b.a.changed(); await b.a.sync(); assert.equal(fb.log.length, n); assert.equal(b.timers.length, 0);
}));
test('ACCT-5 storage that is full changes nothing in the account', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); await a.a.signUp(E, P); const set = b.st.setItem; b.st.setItem = (k, v) => { if (k === KEY) throw new Error('full'); set(k, v); }; await b.a.signIn(E, P); assert.equal(b.a.view().state, 'phoneFull'); assert.equal(there(fb), 50);
}));
test('ACCT-6 signing out or being signed out keeps the progress here; a used-up sign-in is remembered and said', async () => run(async fb => {
  const p = phone(fb, S(50)); await p.a.signUp(E, P); p.a.signOut(); assert.equal(p.a.view().state, 'out'); assert.equal(p.coins(), 50); assert.equal(p.st.getItem('broadside.account'), '');
  await p.a.signIn(E, P); assert.equal(p.a.view().state, 'ok'); fb.tokens.clear(); fb.refreshes.clear(); p.earn(1); await p.a.sync(); assert.equal(p.a.view().state, 'expired'); p.reopen(); assert.deepEqual([p.a.view().state, p.a.view().email], ['expired', E]); assert.match(accountLine('expired'), /sign in again/);
  await p.a.signIn(E, P); assert.equal(there(fb), 51); assert.equal(p.coins(), 51);
}));
test('ACCT-6 deleting the account needs the password, and takes the save and the account but not the progress here', async () => run(async fb => {
  const p = phone(fb, S(50)); await p.a.signUp(E, P); assert.equal((await p.a.remove('nope')).error, 'wrong'); assert.equal(fb.saves.size, 1); assert.deepEqual(await p.a.remove(P), {});
  assert.equal(fb.saves.size, 0); assert.equal(fb.accounts.size, 0); assert.equal(p.coins(), 50); assert.equal(p.a.view().state, 'out');
}));
test('ACCT-7 the rules in docs/ allow exactly what the game writes, and only to its own account', () => {
  const rules = readFileSync(new URL('../../docs/firestore.rules', import.meta.url), 'utf8'), src = readFileSync(new URL('../../web/js/cloud.js', import.meta.url), 'utf8');
  const wrote = [...src.match(/fields: \{ (.*?) \} \}\)/)[1].matchAll(/(\w+): \{ stringValue/g)].map(m => m[1]); assert.deepEqual(wrote, ['code', 'day', 'game']);
  assert.ok(rules.includes(`hasOnly([${wrote.map(k => `'${k}'`).join(', ')}])`)); assert.equal(rules.match(/request\.auth\.uid == userId/g).length, rules.match(/allow /g).length);
});

test('ACCT-3 an error is not tried again and again by itself, whatever it is; what comes next does try, and waits longer each time', async () => run(async fb => {
  for (const [what, set, clear] of [['offline', () => { fb.down = true; }, () => { fb.down = false; }], ['server', () => { fb.status = 403; }, () => { fb.status = 0; }], ['full', () => { fb.status = 429; }, () => { fb.status = 0; }]]) {
    const p = phone(fb, S(50)); await p.a.signUp(`${what}@b.co`, P); set(); p.earn(1); p.a.changed(); const drawn = p.drawn; let tries = 0; const f = globalThis.fetch; globalThis.fetch = (...a) => { tries++; return f(...a); };
    await p.rounds(30); assert.equal(p.a.view().state, what); assert.ok(tries <= 2, `${what}: ${tries} calls`); assert.ok(p.drawn - drawn <= 2);
    if (what === 'offline') { const n = tries; for (let k = 0; k < 10; k++) { p.a.changed(); await p.rounds(1); } assert.equal(tries, n, 'drawing the title again tries nothing'); }
    const was = tries; p.earn(1); p.a.changed(); await p.rounds(5); await p.a.look(); await p.rounds(5); if (what === 'offline') assert.ok(tries > was); else assert.equal(tries, was, 'too soon');
    p.flags.now += 61e3; p.a.changed(); await p.rounds(5); if (what === 'server') { assert.ok(tries > was); const n = tries; p.earn(1); p.flags.now += 61e3; await p.a.look(); assert.equal(tries, n, 'twice as long now'); } if (what === 'full') assert.equal(tries, was, 'hours');
    clear(); await p.a.sync(); assert.equal(p.a.view().state, 'ok', 'the player\'s own tap always tries'); globalThis.fetch = f;
  }
}));
test('ACCT-5 in a cave the newer progress is waited for, not asked for again and again', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); await a.a.signUp(E, P); await b.a.signIn(E, P); a.earn(5); await a.a.sync(); b.flags.take = false; await b.a.sync(); const n = fb.log.length;
  b.a.changed(); await b.rounds(30); assert.equal(fb.log.length, n); b.flags.take = true; b.a.changed(); await b.rounds(3); assert.equal(b.coins(), 55);
}));
test('ACCT-6 a deleted account\'s save never comes back: not from another phone whose sign-in still works, nor from a change during the deleting', async () => run(async fb => {
  fb.linger = true; const a = phone(fb, S(50)), b = phone(fb); await a.a.signUp(E, P); await b.a.signIn(E, P);
  assert.deepEqual(await a.a.remove(P), {}); b.earn(3); await b.a.sync(); assert.equal(fb.saves.size, 0); assert.equal(b.a.view().state, 'expired'); assert.equal(b.coins(), 53);
  for (const early of ['asked', 'offline']) { // another phone that never agreed on a save with the account
    fb.accounts.clear(); fb.saves.clear(); const x = phone(fb, S(50)), y = phone(fb, S(900)), real = fb.handle; await x.a.signUp(E, P);
    if (early === 'offline') fb.handle = r => (r.method === 'GET' ? null : real(r)); await y.a.signIn(E, P); fb.handle = real; assert.equal(y.a.view().state, early === 'asked' ? 'ask' : 'offline');
    assert.deepEqual(await x.a.remove(P), {}); await y.a.sync(); assert.equal(fb.saves.size, 0, early); assert.equal(y.a.view().state, 'expired'); assert.equal(y.coins(), 900);
  }
  const c = phone(fb, S(9)); await c.a.signUp('c@b.co', P); c.earn(1); const gone = c.a.remove(P); c.a.sync(); c.a.changed(); await c.rounds(5); assert.deepEqual(await gone, {}); await c.rounds(5); assert.equal(fb.saves.size, 0); assert.equal(c.a.view().state, 'out');
  const d = phone(fb, S(9)); await d.a.signUp('d@b.co', P); const real = fb.handle; fb.handle = r => { if (r.url.includes('signInWithPassword')) d.a.sync(); return real(r); }; await d.a.remove(P); await d.rounds(5); assert.equal(fb.saves.size, 0); fb.handle = real;
  const e = phone(fb, S(9)), f = globalThis.fetch; await e.a.signUp('e@b.co', P); e.earn(1); // a change while the save is gone and the account not yet
  globalThis.fetch = async (u, o) => { if (o.method === 'DELETE') { const r = await f(u, o); e.a.sync(); return r; } if (u.includes('accounts:delete')) await new Promise(r => setTimeout(r, 30)); return f(u, o); };
  await e.a.remove(P); await e.rounds(5); globalThis.fetch = f; assert.equal(fb.saves.size, 0);
}));
test('ACCT-4 no room on the phone for the save that isn\'t picked: nothing is replaced', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb, S(900)); await a.a.signUp(E, P); await b.a.signIn(E, P); const set = b.st.setItem; b.st.setItem = (k, v) => { if (k === DATA.save.replacedKey) throw new Error('full'); set(k, v); };
  for (const w of ['here', 'there']) { await b.a.choose(w); assert.equal(b.a.view().state, 'phoneFull', w); assert.equal(there(fb), 50); assert.equal(b.coins(), 900); b.st.setItem = set; await b.a.sync(); assert.equal(b.a.view().state, 'ask'); b.st.setItem = (k, v) => { if (k === DATA.save.replacedKey) throw new Error('full'); set(k, v); }; }
}));
test('ACCT-6 signing out while something is under way: whatever comes back, the phone is signed out and nothing is shown or taken', async () => run(async fb => {
  for (const [what, hit] of [['a read', r => r.method === 'GET'], ['a write', r => r.method === 'PATCH'], ['a renewal', r => r.url.includes('securetoken')]]) for (const fails of [false, true]) {
    fb.saves.clear(); fb.accounts.clear(); const o = phone(fb, S(70)), p = phone(fb); await o.a.signUp(E, P); await p.a.signIn(E, P); if (what === 'a write') p.earn(1); else { o.earn(5); await o.a.sync(); }
    if (what === 'a renewal') p.flags.now += 2 * 3600e3; const coins = p.coins(), real = fb.handle, took = p.got.length; let done = 0;
    fb.handle = r => { if (hit(r)) { done++; p.a.signOut(); if (fails) return null; } return real(r); };
    await p.a.sync(); await p.rounds(3); fb.handle = real; assert.equal(done, 1, what); assert.deepEqual([p.a.view().state, p.a.view().email], ['out', ''], `${what} ${fails}`); assert.equal(p.coins(), coins); assert.equal(p.got.length, took); assert.equal(p.st.getItem('broadside.account'), '');
  }
}));
test('ACCT-4 a pick made while a look is under way still counts; a code this game can\'t read is left alone if a newer game wrote it', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb, S(900)); await a.a.signUp(E, P); await b.a.signIn(E, P); const s = b.a.sync(), c = b.a.choose('here'); await s; await c; assert.equal(there(fb), 900);
  const d = [...fb.saves.values()][0]; d.fields.code.stringValue = 'BROADSIDE2.later'; d.fields.game.stringValue = '2.0'; d.updateTime = 'z'; b.earn(1); await b.a.sync(); assert.equal(b.a.view().state, 'newer'); assert.equal(d.fields.code.stringValue, 'BROADSIDE2.later');
  d.fields.game.stringValue = '1'; b.flags.now += 1e9; await b.a.sync(); assert.equal(there(fb), 901, 'a damaged one is written over');
}));

const HOME = 'https://game.example/broadside/';
// To Google and back: who chose which account there; the way back is the address the game is opened with.
async function trip(p, email, why = 'in') { const r = await leave(p.st, cloud, HOME, why, p.flags.now); assert.ok(!r.error, r.error); return `${HOME}?state=${new URL(r.url).searchParams.get('state')}&code=${encodeURIComponent(email)}&scope=email`; }
test('ACCT-8 signing in with Google, on two phones: the same account and progress', async () => run(async fb => {
  const a = phone(fb, S(50)), b = phone(fb); let t = cameBack(a.st, await trip(a, E), a.flags.now); assert.equal(t.why, 'in'); assert.deepEqual(await a.a.google(t.url, t.session), {}); assert.equal(a.a.view().state, 'ok'); assert.deepEqual([a.a.view().google, a.a.view().email, there(fb)], [true, E, 50]);
  t = cameBack(b.st, await trip(b, E), b.flags.now); await b.a.google(t.url, t.session); assert.equal(b.coins(), 50); a.reopen(); assert.equal(a.a.view().google, true, 'still known after closing the game');
}));
test('ACCT-8 an account made with a password is the same one with Google; signing in with a password again is no Google', async () => run(async fb => {
  const a = phone(fb, S(50)); await a.a.signUp(E, P); assert.equal(a.a.view().google, false); a.a.signOut(); const t = cameBack(a.st, await trip(a, E), a.flags.now); await a.a.google(t.url, t.session); assert.equal(fb.accounts.size, 1); assert.equal(fb.saves.size, 1); assert.equal(a.a.view().state, 'ok');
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
  const p = phone(fb, S(50)); let t = cameBack(p.st, await trip(p, E), p.flags.now); await p.a.google(t.url, t.session);
  t = cameBack(p.st, await trip(p, 'someone@else.co', 'delete'), p.flags.now); assert.equal(t.why, 'delete'); assert.equal((await p.a.remove('', t)).error, 'otherGoogle'); assert.ok(fb.accounts.has(E)); assert.equal(fb.accounts.size, 1, 'and no empty account is left for the other');
  const o = phone(fb, S(7)); await o.a.signUp('has@one.co', P); t = cameBack(p.st, await trip(p, 'has@one.co', 'delete'), p.flags.now); assert.equal((await p.a.remove('', t)).error, 'otherGoogle'); assert.ok(fb.accounts.has('has@one.co'), 'one that was there stays'); assert.equal(fb.saves.size, 2); fb.accounts.delete('has@one.co'); fb.saves.delete([...fb.saves.keys()][1]); assert.equal(fb.saves.size, 1); assert.equal(p.a.view().state, 'ok');
  t = cameBack(p.st, await trip(p, E, 'delete'), p.flags.now); assert.deepEqual(await p.a.remove('', t), {}); assert.ok(!fb.accounts.has(E)); assert.equal(fb.saves.size, 0); assert.equal(p.a.view().state, 'out'); assert.equal(p.coins(), 50);
}));
test('ACCT-8 signed in or out in another window of the game: this one follows when it comes to the front', async () => run(async fb => {
  const p = phone(fb, S(50)), first = p.a; p.reopen(); const second = p.a; await second.signUp(E, P); assert.equal(first.view().state, 'out'); await first.look(); assert.equal(first.view().state, 'ok'); assert.equal(first.view().email, E);
  second.signOut(); await first.look(); assert.equal(first.view().state, 'out'); assert.equal(p.coins(), 50);
  { const w = phone(fb, S(50)), one = w.a; await one.signIn(E, P); const busy = one.sync(); w.st.setItem('broadside.account', ''); const n = w.drawn; one.look(); assert.equal(one.view().email, E, 'not during a call'); assert.equal(w.drawn, n); await busy; }
  { const w = phone(fb, S(50)); await w.a.signIn(E, P); w.st.setItem('broadside.account', ''); w.flags.off = true; await w.a.look(); assert.equal(w.a.view().email, E, 'not in playtest mode, which has a storage of its own'); }
  const q = phone(fb, S(9)); q.st.setItem = (k, v) => { if (k === 'broadside.account') throw new Error('full'); q.st.m.set(k, v); }; await q.a.signUp('q@b.co', P); await q.a.look(); assert.equal(q.a.view().state, 'ok', 'a full phone doesn\'t sign out');
}));
test('ACCT-8 back from Google with the phone held upright: the Account screen is there once it is turned', () => {
  const f = createFlow(); flowEvent(f, 'portrait'); assert.equal(flowEvent(f, 'accountReturn'), 'rotate'); assert.equal(flowEvent(f, 'landscape'), 'account'); assert.equal(flowEvent(f, 'accountBack'), 'title');
  assert.equal(flowEvent(f, 'accountReturn'), 'account'); const g = createFlow(); flowEvent(g, 'start'); flowEvent(g, 'portrait'); flowEvent(g, 'accountReturn'); assert.equal(flowEvent(g, 'landscape'), 'paused', 'never over a run');
});
