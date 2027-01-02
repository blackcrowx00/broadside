// Accounts (ACCT rules) in Chromium, two phones and a pretend Firebase: signing up and in, the backup, the choice, no
// internet, deleting it all, nothing sent without an account, whose progress goes into a new account (ACCT-9), and the fit of
// every state of the screen on small phones.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { newPage } from './browser-kit.js';
import { toCode, fromCode } from '../web/js/savecode.js';
import { DATA } from '../web/data/index.js';
import { fakeFirebase } from '../tests/unit/cloud-kit.js';
import { setSail } from './set-sail.js';

const RICH = { version: 3, captainXp: 8830, hull: 'galleon', hulls: ['junkyardRaft', 'sloop', 'galleon'], doubloons: 1234 };
const E = 'a.rather.long.name.for.a.pirate@example.com', P = 'secret123';

export async function checkAccount({ browser, base, ok, shotsDir, google = false }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  const fb = fakeFirebase();
  // `safe`: the notch's side and the bar at the foot; a third one is the other side, if it isn't the same.
  const open = async (save, size = { width: 852, height: 393 }, safe = [0, 0], run = '') => {
    const { context, page } = await newPage(browser, 2, size);
    page.sent = 0;
    await context.route(/googleapis\.com/, async route => {
      const q = route.request(); page.sent++;
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
      if (fb.down) return route.abort('internetdisconnected');
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      const r = fb.handle({ method: q.method(), url: q.url(), headers: q.headers(), body: q.postData() });
      return route.fulfill({ status: r.status, headers: cors, contentType: 'application/json', body: JSON.stringify(r.body) });
    });
    await page.addInitScript(([s, css, run]) => {
      if (s && !localStorage.getItem('broadside.save')) { localStorage.setItem('broadside.save', s); if (run) localStorage.setItem('broadside.run', run); }
      addEventListener('DOMContentLoaded', () => { const e = document.createElement('style'); e.textContent = css; document.head.append(e); });
    }, [save ? JSON.stringify(save) : '', `:root { --safe-l: ${safe[0]}px; --safe-r: ${safe[2] ?? safe[0]}px; --safe-b: ${safe[1]}px; }`, run]);
    await page.goto(base); await page.waitForFunction(() => window.__game);
    return { context, page };
  };
  const msg = (page, re) => page.waitForFunction(s => new RegExp(s).test(document.getElementById('acctmsg').textContent), re.source, { timeout: 8000 }).then(() => true, () => false);
  const bank = page => page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save') || '{}').doubloons || 0);
  const enter = async (page, how) => { await page.tap('#accountbtn'); await page.fill('#acctemail', E); await page.fill('#acctpass', P); await page.tap(how); };
  const asked = page => page.waitForSelector('#acctwhose:not([hidden])', { timeout: 10000 }).then(() => page.waitForFunction(() => !document.getElementById('acctmine').disabled, null, { timeout: 8000 })).then(() => true, () => false);
  const mine = async page => { const q = await asked(page); await page.tap('#acctmine'); return q; };
  const fits = async (page, name, [side, foot, right = side] = [0, 0]) => {
    const bad = await page.evaluate(([side, foot, right]) => {
      const els = [...document.querySelectorAll('#account :is(h2, p, b, span, button, input)')].filter(e => e.getClientRects().length && (e.textContent || e.tagName === 'INPUT') && !(e.tagName === 'SPAN' && !e.textContent)), box = els.map(e => [e.id || e.tagName, e.getBoundingClientRect(), e]), out = [];
      for (const [n, r, e] of box) {
        if (r.left < side - 0.5 || r.right > innerWidth - right + 0.5 || r.top < -0.5 || r.bottom > innerHeight - foot + 0.5) out.push(`${n} is off the screen`);
        if (/BUTTON|INPUT/.test(e.tagName) && (r.width < 44 || r.height < 44)) out.push(`${n} is under 44 px`);
        for (const [m, q, o] of box) if (o !== e && !e.contains(o) && !o.contains(e) && /BUTTON|INPUT/.test(e.tagName) && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) out.push(`${n} covers ${m}`);
      }
      return out;
    }, [side, foot, right]);
    ok(!bad.length, `ACCT ${name} fits ${bad.join(', ')}`);
  };

  // ACCT-8: to a pretend Google page and back, twice: signing in, then deleting. And turned back at the door.
  if (google) {
    const G = 'g.pirate@example.com', { context, page } = await open(RICH); let who = G, seen = '', upright = false;
    await context.route(/accounts\.google\.com/, route => { const u = new URL(route.request().url()); seen = u.searchParams.get('redirect_uri'); return route.fulfill({ status: 200, contentType: 'text/html', body: `<script>const go = () => { location.href = ${JSON.stringify(`${seen}?state=${u.searchParams.get('state')}&${who ? `code=${encodeURIComponent(who)}` : 'error=access_denied'}`)}; }; if (${upright}) onresize = () => { if (innerHeight > innerWidth) go(); }; else go();</script>` }); });
    const back = async re => { await page.waitForFunction(s => window.__game && window.__game.flow.mode === 'account' && new RegExp(s).test(document.getElementById('acctmsg').textContent), re.source, { timeout: 10000 }).catch(() => {}); return re.test(await page.textContent('#acctmsg')); };
    who = ''; await page.tap('#accountbtn'); await page.tap('#acctgoogle'); ok(await back(/didn't finish/) && !fb.accounts.has(G), 'ACCT-8 turned back at Google, and it says so');
    who = G; await page.tap('#acctgoogle'); ok(await asked(page) && !fb.saves.size && await bank(page) === 1234, 'ACCT-9 ACCT-8 a new account by Google: asked first, and nothing is sent'); await page.tap('#acctmine'); ok(await back(/backed up/) && await page.textContent('#acctwho') === G && fb.accounts.has(G), 'ACCT-8 signed in with Google, on the Account screen');
    ok(!/[?]/.test(page.url()) && new URL(seen).search === '' && seen.endsWith('/'), 'ACCT-8 the address is clean again'); await page.reload(); await page.waitForFunction(() => window.__game); ok(await page.evaluate(() => window.__game.flow.mode) === 'title', 'ACCT-8 and opening it again starts at the title');
    await page.tap('#accountbtn'); await page.tap('#acctdelete'); ok(await page.isHidden('#acctdelpass') && /Google/.test(await page.textContent('#acctdelgo')), 'ACCT-8 deleting asks Google, not for a password'); await fits(page, 'deleting with Google');
    await page.tap('#acctdelgo'); ok(await back(/are deleted/) && !fb.accounts.has(G) && await bank(page) === 1234, 'ACCT-8 deleted after Google, the progress stays');
    for (const [w, re] of [['', /didn't finish/], [G, /^$/]]) { // Google's page held upright, and the phone turned only after coming back
      who = w; upright = true;
      await page.tap('#acctgoogle'); await page.waitForURL(/accounts/); await page.setViewportSize({ width: 393, height: 852 }); await page.waitForFunction(() => window.__game && window.__game.flow.mode === 'rotate' && !document.getElementById('rotate').hidden && !location.search, null, { timeout: 10000 }); await page.waitForTimeout(500);
      await page.setViewportSize({ width: 852, height: 393 }); ok(await back(re) && await page.isVisible('#acctwhose') === !!w, `ACCT-8 back from Google held upright, then turned: ${w ? 'signed in, and asked whose the progress is' : 'not finished'}, on the Account screen`);
    }
    ok(!fb.saves.size, 'ACCT-9 nothing is sent before the answer'); await page.tap('#acctmine'); await back(/backed up/);
    await page.tap('#acctdelete'); await page.tap('#acctdelgo'); await page.waitForURL(/accounts/); await page.setViewportSize({ width: 393, height: 852 }); for (let k = 0; k < 50 && fb.accounts.has(G); k++) await page.waitForTimeout(100); await page.waitForTimeout(300); await page.setViewportSize({ width: 852, height: 393 }); ok(await back(/are deleted/) && !fb.accounts.has(G), 'ACCT-8 and deleted, held upright');
    await page.goto(`${base}?state=x&code=thief%40b.co`); ok(await back(/didn't work out/) && !fb.accounts.has('thief@b.co'), 'ACCT-8 a link from someone else signs nobody in'); await context.close();
    return;
  }

  const one = await open(RICH), a = one.page;
  await a.waitForTimeout(400); ok(a.sent === 0 && !a.remote.length, 'ACCT-1 without an account nothing leaves the phone');
  await a.tap('#accountbtn'); ok(await a.evaluate(() => document.activeElement.tagName !== 'INPUT'), 'ACCT-1 opening the screen doesn\'t open the keyboard');
  await a.fill('#acctemail', 'nonsense'); await a.tap('#acctnew'); ok(await msg(a, /email address/) && a.sent === 0, 'ACCT-1 a wrong address is told at once'); await a.tap('#accountback');
  fb.down = true; await enter(a, '#acctnew'); ok(await msg(a, /No internet/), 'ACCT-2 no internet is said'); fb.down = false;
  await a.tap('#acctnew'); ok(await asked(a) && fb.saves.size === 0 && await a.evaluate(() => document.activeElement.tagName !== 'INPUT'), 'ACCT-9 a new account on a phone with progress: asked first, and nothing is sent');
  await a.tap('#acctmine'); ok(await msg(a, /backed up/) && fb.saves.size === 1 && await a.isVisible('#acctsync') && await a.inputValue('#acctpass') === '', 'ACCT-3 signed up, and the progress is there');
  await a.tap('#accountback');
  await a.focus('#accountbtn'); await a.tap('#accountbtn'); await a.tap('#acctleave'); ok(await msg(a, /Signed out/) && await bank(a) === 1234, 'ACCT-6 signed out, the progress stays');
  await a.fill('#acctemail', E); await a.locator('#acctemail').press('p'); ok(await a.evaluate(() => window.__game.flow.mode) === 'account' && (await a.inputValue('#acctemail')).length === E.length + 1, 'ACCT-1 P is a letter in the boxes, not Pause');
  await a.fill('#acctemail', E); await a.fill('#acctpass', 'wrong-one'); await a.locator('#acctpass').press('Enter'); ok(await msg(a, /don't go together/), 'ACCT-2 a wrong password is said, and Enter signs in');
  await a.tap('#acctforgot'); ok(await msg(a, /on its way/), 'ACCT-2 a forgotten password'); await a.fill('#acctpass', P); await a.locator('#acctpass').press('Enter'); ok(await msg(a, /backed up/), 'ACCT-2 signed in again'); await a.tap('#accountback');

  // A new phone: its save comes by itself, also into the title.
  const two = await open(null), b = two.page; await enter(b, '#acctform button'); ok(await msg(b, /from your account is here/) && await bank(b) === 1234, 'ACCT-4 a new phone gets the progress'); await b.tap('#accountback');
  ok(/1234/.test(await b.textContent('#bank')), 'ACCT-4 and the title shows it');
  // A run at sea is backed up when it is over, and taken by the other phone when it is opened.
  await setSail(b); await b.waitForTimeout(500); await b.tap('#pausebtn'); await b.tap('#quit'); await b.waitForSelector('#over:not([hidden])', { timeout: 8000 });
  const xp = () => b.evaluate(() => localStorage.getItem('broadside.save')); const was = [...fb.saves.values()][0].updateTime; await b.waitForFunction(() => true); for (let k = 0; k < 40 && [...fb.saves.values()][0].updateTime === was; k++) await b.waitForTimeout(200);
  ok([...fb.saves.values()][0].updateTime !== was, 'ACCT-3 a finished run is backed up by itself');
  await a.reload(); await a.waitForFunction(() => window.__game); const like = await xp(); for (let k = 0; k < 30 && await a.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')).voyages) !== JSON.parse(like).voyages; k++) await a.waitForTimeout(100);
  ok(await a.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')).voyages) === JSON.parse(like).voyages, 'ACCT-4 the other phone goes on from there');
  // In a cave: newer progress from the other phone waits, and comes when the trip is over.
  await a.evaluate(() => dispatchEvent(new Event('online'))); await a.waitForTimeout(400);
  await a.tap('#ashore'); await a.evaluate(() => { const s = window.__game.island; [s.me.x, s.me.y] = [18.5 * 16, 7.4 * 16]; }); await a.waitForSelector('#isledo:not([hidden])'); await a.tap('#isledo'); await a.waitForSelector('#cavestart:not([hidden])');
  await a.tap('[data-gun="grape"]'); await a.waitForFunction(() => window.__game.flow.mode === 'cave');
  await a.waitForTimeout(4500); const [doc] = fb.saves.values(), more = await a.evaluate(() => { const s = JSON.parse(localStorage.getItem('broadside.save')); return { ...s, doubloons: s.doubloons + 5000 }; });
  doc.fields.code.stringValue = toCode(more); doc.updateTime = 'cave'; await a.evaluate(() => dispatchEvent(new Event('online'))); await a.waitForTimeout(500);
  const inside = await bank(a), calls = a.sent; await a.waitForTimeout(4000); ok(inside < 5000 && await a.evaluate(() => window.__game.flow.mode.startsWith('cave')) && a.sent === calls, 'ACCT-5 in a cave nothing is taken, nor asked for again');
  await a.tap('#pausebtn'); await a.waitForSelector('#cavepause:not([hidden])'); await a.tap('#cavequit'); await a.waitForSelector('#caveover:not([hidden])'); await a.tap('#cavehome');
  for (let k = 0; k < 40 && await bank(a) < 5000 && !/holds other progress/.test(await a.textContent('#titleline')); k++) await a.waitForTimeout(200);
  ok(await bank(a) >= 5000 || /holds other progress/.test(await a.textContent('#titleline')), 'ACCT-5 and it is dealt with once the trip is over'); await a.reload(); await a.waitForFunction(() => window.__game);
  // Playtest mode
  for (let k = 0, was = -1; k < 20 && was !== a.sent; k++) { was = a.sent; await a.waitForTimeout(1000); } // the game looks at the account as it opens: let that finish
  const n = a.sent; await a.tap('#version'); await a.tap('#testrich'); await a.waitForTimeout(3500); await a.tap('#testback'); await a.tap('#accountbtn'); ok(await a.isDisabled('#acctsync') && /Playtest mode is on/.test(await a.textContent('#acctmsg')) && a.sent === n, 'ACCT-5 playtest mode sends nothing');
  ok(!a.errors.filter(e => !/Failed to load resource/.test(e)).length && !b.errors.length, `ACCT no page errors ${a.errors.concat(b.errors).join(' | ').slice(0, 300)}`);
  await one.context.close(); await two.context.close();

  await checkWhose();

  // Every state on small phones, with the browser's bars and the notch.
  for (const [name, size, safe] of [['iPhone SE with bars', { width: 667, height: 300 }, [0, 0]], ['iPhone SE', { width: 667, height: 375 }, [0, 0]], ['iPhone 15', { width: 852, height: 393 }, [59, 21]], ['iPhone 15 with bars', { width: 734, height: 316 }, [0, 0]]]) {
    const { context, page } = await open({ ...RICH, doubloons: 1234567, captainXp: 99999 }, size, safe);
    const shot = async w => { if (shotsDir) await page.screenshot({ path: join(shotsDir, `account-${w}-${size.width}.png`) }); };
    await page.tap('#accountbtn'); await page.tap('#acctnew'); await fits(page, `${name}: signed out`, safe); await shot('out');
    await page.fill('#acctemail', E); await page.tap('#acctforgot'); await msg(page, /on its way/); await fits(page, `${name}: a long message`, safe);
    await page.fill('#acctpass', P); await page.tap('#acctform button'); ok(await msg(page, /Which one/), `ACCT-4 ${name}: two that differ are asked about`); await fits(page, `${name}: the choice`, safe); await shot('ask');
    await page.tap('#acctusehere'); ok(await msg(page, /backed up/), `ACCT-4 ${name}: this phone's is kept`); await fits(page, `${name}: signed in`, safe); await shot('in');
    await page.tap('#acctdelete'); await fits(page, `${name}: deleting`, safe); await shot('del'); await page.tap('#acctkeep'); ok(fb.accounts.size === 1 && await page.isVisible('#acctsync'), `ACCT-6 ${name}: kept after all`);
    const [d] = fb.saves.values();
    if (name === 'iPhone 15 with bars') {
      await page.tap('#acctdelete'); await page.fill('#acctdelpass', P); await page.tap('#acctdelform button'); ok(await msg(page, /are deleted/) && !fb.accounts.size && !fb.saves.size && await bank(page) === 1234567, 'ACCT-6 all of it is deleted but the progress here');
    } else { d.fields.code.stringValue = toCode({ version: 3, doubloons: 77, captainXp: 900 }); d.updateTime = `x${name}`; } // for the next phone to be asked about
    await context.close();
  }
  // ACCT-9: a phone somebody else has played on, with a run of theirs waiting.
  async function checkWhose() {
    const had = [fb.accounts, fb.saves].map(m => new Set(m.keys()));
    const sailor = await open(RICH), s = sailor.page; await setSail(s); await s.waitForTimeout(700); await s.evaluate(() => { window.__game.sim.goldEarned = 500; }); await s.tap('#pausebtn'); await s.waitForSelector('#pause:not([hidden])');
    const run = await s.evaluate(() => localStorage.getItem('broadside.run')); await sailor.context.close(); ok(!!run, 'a run to leave waiting');
    const q = 'new.pirate@example.com', as = async (page, how) => { await page.tap('#accountbtn'); await page.fill('#acctemail', q); await page.fill('#acctpass', P); await page.tap(how); };
    const all = page => page.evaluate(() => Object.fromEntries(['broadside.save', 'broadside.run', 'broadside.save.put-aside'].map(k => [k, localStorage.getItem(k) || ''])));
    const was = fb.saves.size, { context, page } = await open(RICH, { width: 844, height: 390 }, [47, 21, 0], run), before = await all(page);
    await as(page, '#acctnew'); ok(await asked(page) && fb.saves.size === was, 'ACCT-9 email sign-up: asked, nothing sent');
    ok(/Level 20, 1234 doubloons, 3 ships, and a run that is waiting/.test(await page.textContent('#acctwhosehas')) && /waiting run ends, and its pay is kept/.test(await page.textContent('#acctfreshwords')) && /kept under "Move progress", "Earlier saves"/.test(await page.textContent('#acctfreshwords')) && await page.textContent('#acctmsg') === '', 'ACCT-9 it says what is here, and what becomes of it');
    await page.tap('#accountback'); ok(/^Is the progress here yours\? Tap "Account" to answer\. A run is waiting\.$/.test(await page.textContent('#titleline')), 'ACCT-9 the title says that an answer is waited for, and that a run is'); if (shotsDir) await page.screenshot({ path: join(shotsDir, 'whose-title-844.png') });
    fb.down = true; await page.reload(); await page.waitForTimeout(600); await page.tap('#accountbtn'); ok(await asked(page) && JSON.stringify(await all(page)) === JSON.stringify(before), 'ACCT-9 closed and opened again, without internet: it asks again, and nothing has changed'); fb.down = false;
    await page.tap('#acctwhoseout'); ok(await page.isVisible('#acctout') && /Everything here is as it was/.test(await page.textContent('#acctmsg')) && JSON.stringify(await all(page)) === JSON.stringify(before) && fb.saves.size === was, 'ACCT-9 signing out instead changes nothing, and says so');
    await page.fill('#acctemail', q); await page.fill('#acctpass', P); await page.locator('#acctpass').press('Enter'); ok(await asked(page), 'ACCT-9 email sign-in to an account without a save: asked as well');
    // The keyboard alone: Tab from where the password box was, and Enter.
    const at = () => page.evaluate(() => document.activeElement.id); for (let k = 0; k < 12 && await at() !== 'acctfresh'; k++) await page.keyboard.press('Tab'); ok(await at() === 'acctfresh', 'ACCT-9 the keyboard reaches the answers');
    await page.keyboard.press('Enter'); ok(await msg(page, /You start new/) && await bank(page) === 0 && fb.saves.size === was + 1, 'ACCT-9 "No, start new": an empty save here and in the account, and it says so'); if (shotsDir) await page.screenshot({ path: join(shotsDir, 'whose-new-844.png') });
    await page.tap('#accountback'); ok(/^0 doubloons/.test(await page.textContent('#bank')) && /Level 1\b/.test(await page.textContent('#titlerank')) && !/waiting/.test(await page.textContent('#titleline')) && !(await all(page))['broadside.run'], 'ACCT-9 the title is a new player\'s, and no run is waiting');
    await page.tap('#title [data-leg]'); ok(await page.evaluate(() => window.__game.flow.mode) === 'sail', 'ACCT-9 Set sail asks for the voyage, not about the run'); await page.tap('#sailback');
    await page.tap('#accountbtn'); await page.tap('#movebtn'); await page.tap('#movebackups'); const row = page.locator('#backuplist > div').first(); ok(/^Put aside, \w+ \d+Level \d+, 1284 doubloons, 3 ships/.test(await row.textContent()), `ACCT-9 what was here is the first of the earlier saves, its run paid into it (${await row.textContent()})`); if (shotsDir) await page.screenshot({ path: join(shotsDir, 'whose-earlier-844.png') });
    await row.locator('button').tap(); ok(/goes into your account too: if it isn't yours, sign out first/.test(await page.textContent('#backupsmsg')), 'ACCT-9 SAFE-3 putting one back while signed in says where it goes'); await page.locator('#backuplist > div').first().locator('button').tap(); ok(await bank(page) === 1284, 'ACCT-9 the wrong tap is put right'); ok(!page.errors.filter(e => !/Failed to load resource/.test(e)).length, `ACCT-9 no page errors ${page.errors.join(' | ').slice(0, 200)}`); await context.close();

    await checkShared();

    // The fit: long numbers, a long address, a run, and a phone with no room for the answer's message under it all.
    const RICHER = { ...RICH, doubloons: 1234567, captainXp: 99999 }; let n = 0;
    for (const [name, size, safe] of [['the smallest phone', { width: 568, height: 320 }, [0, 0]], ['iPhone SE', { width: 667, height: 375 }, [0, 0]], ['iPhone SE with bars', { width: 667, height: 300 }, [0, 0]], ['iPhone 15 with bars', { width: 734, height: 316 }, [0, 0]], ['iPhone 14, notch left', { width: 844, height: 390 }, [47, 21, 0]], ['iPhone 14, notch right', { width: 844, height: 390 }, [0, 21, 47]], ['iPad', { width: 1180, height: 820 }, [0, 20]], ['an older iPad', { width: 1024, height: 768 }, [0, 20]]]) {
      const { context, page } = await open(RICHER, size, safe, run), mail = `${n++}.${E}`; await page.tap('#accountbtn'); await page.fill('#acctemail', mail); await page.fill('#acctpass', P); await page.tap('#acctnew'); ok(await asked(page), `ACCT-9 ${name}: asked`);
      await fits(page, `${name}: whose is it`, safe); if (shotsDir) await page.screenshot({ path: join(shotsDir, `whose-${size.width}x${size.height}${safe[2] ? '-right' : ''}.png`) });
      await page.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/put-aside/.test(k)) throw new Error('full'); set.call(this, k, v); }; }); await page.tap('#acctfresh'); ok(await msg(page, /nothing has changed/) && await bank(page) === 1234567 && await page.isVisible('#acctwhose'), `ACCT-9 ${name}: no room, so nothing is replaced, and it still asks`); await fits(page, `${name}: no room`, safe);
      if (n === 1 && shotsDir) await page.screenshot({ path: join(shotsDir, 'whose-full-568x320.png') });
      await page.tap('#accountback'); const line = await page.evaluate(() => { const r = document.getElementById('titleline').getBoundingClientRect(), b = [...document.querySelectorAll('#title button')].filter(x => x.getClientRects().length).map(x => x.getBoundingClientRect()); return r.top >= 0 && r.bottom <= innerHeight && !b.some(q => r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom); }); ok(line, `ACCT-9 ${name}: the title's line is on the screen and covers no button`); if (shotsDir) await page.screenshot({ path: join(shotsDir, `whose-title-${size.width}x${size.height}${safe[2] ? '-right' : ''}.png`) });
      await context.close();
    }
    // A gamepad alone; and "Earlier saves" with more than the screen holds.
    { const { context, page } = await open(RICHER, { width: 568, height: 320 }, [0, 0], run), mail = `pad.${E}`;
      await page.addInitScript(() => { const g = window.__pad = { index: 0, id: 'pretend', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; Object.defineProperty(navigator, 'getGamepads', { value: () => [g], configurable: true }); });
      await page.tap('#accountbtn'); await page.fill('#acctemail', mail); await page.fill('#acctpass', P); await page.tap('#acctnew'); await asked(page); await page.reload();
      const set = (b, v) => page.evaluate(([b, v]) => { window.__pad.buttons[b] = { pressed: v, value: +v }; }, [b, v]), press = async b => { await set(b, true); await page.waitForTimeout(80); await set(b, false); await page.waitForTimeout(80); }, at = () => page.evaluate(() => document.activeElement.id);
      await press(0); await page.focus('#accountbtn'); await press(0); await page.waitForTimeout(600); ok(await page.isVisible('#acctwhose'), 'ACCT-9 GPAD-3 a gamepad opens the question'); await press(13); const first = await at(); await press(15); const second = await at(); await press(13); const third = await at();
      ok([first, second, third].join() === 'acctmine,acctfresh,acctwhoseout', `ACCT-9 GPAD-3 and reaches both answers and "Sign out" (${[first, second, third]})`); if (shotsDir) await page.screenshot({ path: join(shotsDir, 'whose-pad-568x320.png') }); await press(12); if (await at() !== 'acctmine') await press(14); await press(0); ok(await msg(page, /backed up/) && await bank(page) === 1234567, 'ACCT-9 GPAD-3 A answers');
      await page.evaluate(() => localStorage.setItem('broadside.save.put-aside', JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ day: `2027-01-0${n}`, raw: JSON.stringify({ version: 3, doubloons: 1234560 + n, captainXp: 8830 }) }))))); await page.tap('#accountback'); await page.tap('#accountbtn'); await page.tap('#movebtn'); await page.tap('#movebackups'); const last = page.locator('#backuplist button').last();
      await last.scrollIntoViewIfNeeded(); await last.tap(); const fit = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), b = [...document.querySelectorAll('#backuplist button')].at(-1).getBoundingClientRect(), m = r('#backupsmsg'), l = r('#backuplist'); return b.top >= l.top - 1 && b.bottom <= l.bottom + 1 && l.bottom <= m.top + 1 && m.bottom <= innerHeight && b.height >= 44; }); ok(fit && /Sure/.test(await last.textContent()), 'SAFE-3 a long list scrolls, and its words stay on the screen'); if (shotsDir) await page.screenshot({ path: join(shotsDir, 'whose-list-568x320.png') });
      await context.close(); }
    // A code put in while signed in: where it goes, on the smallest screens.
    for (const size of [{ width: 568, height: 320 }, { width: 667, height: 300 }]) {
      const { context, page } = await open(RICHER, size); await page.tap('#accountbtn'); await page.fill('#acctemail', `code${size.width}.${E}`); await page.fill('#acctpass', P); await page.tap('#acctnew'); await mine(page); await msg(page, /backed up/); await page.tap('#movebtn'); await page.fill('#movecode', toCode(RICHER));
      const fit = await page.evaluate(() => { const r = document.getElementById('movemsg').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && ![...document.querySelectorAll('#move button, #movecode')].some(e => { const q = e.getBoundingClientRect(); return r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1; }); });
      ok(fit && /and goes into your account too/.test(await page.textContent('#movemsg')), `CODE-3 ${size.width}x${size.height}: a code says that it goes into the account too, and it fits`); if (shotsDir) await page.screenshot({ path: join(shotsDir, `shared-code-${size.width}x${size.height}.png`) }); await context.close();
    }
    [fb.accounts, fb.saves].forEach((m, k) => { for (const id of [...m.keys()]) if (!had[k].has(id)) m.delete(id); });
  }
  // One phone, two people, and the buttons alone: "Put back" is a swap, a sign-in that ran out asks, and a second window follows.
  async function checkShared() {
    const A = 'ann@example.com', B = 'ben@example.com', holds = mail => { const u = fb.accounts.get(mail), d = u && fb.saves.get(u.uid); return d ? fromCode(d.fields.code.stringValue, DATA).raw.doubloons : null; }, until = async f => { for (let k = 0; k < 60 && !await f(); k++) await one.page.waitForTimeout(100); return f(); };
    const one = await open({ version: 3, doubloons: 900, captainXp: 900 }, { width: 844, height: 390 }, [47, 21, 0]), p = one.page;
    const ready = page => page.waitForFunction(() => window.__game && window.__game.stats.frames > 3), home = async page => { for (const b of ['#backupsback', '#moveback', '#accountback']) if (await page.isVisible(b)) { await page.tap(b); await page.waitForSelector(b, { state: 'hidden' }); await page.waitForTimeout(100); } };
    const earn = async n => { await home(p); await p.evaluate(n => { const s = JSON.parse(localStorage.getItem('broadside.save')); s.doubloons += n; localStorage.setItem('broadside.save', JSON.stringify(s)); }, n); await p.reload(); await ready(p); };
    const sign = async (page, mail, how) => { await home(page); await page.tap('#accountbtn'); if (await page.isVisible('#acctleave')) await page.tap('#acctleave'); await page.fill('#acctemail', mail); await page.fill('#acctpass', P); await page.tap(how); };
    const put = async () => (await list()).filter(Boolean).join(); const list = async () => { await home(p); await p.tap('#accountbtn'); await p.tap('#movebtn'); await p.tap('#movebackups'); await p.waitForSelector('#backupsback'); return p.evaluate(() => [...document.querySelectorAll('#backuplist > div')].map(e => (/^Before/.test(e.textContent) ? 0 : Number(/, (\d+) doubloon/.exec(e.textContent)[1])))); };
    const back = async n => { const k = (await list()).indexOf(n), btn = p.locator('#backuplist button').nth(k); await btn.tap(); const said = await p.textContent('#backupsmsg'); await btn.tap(); ok(k >= 0 && /Done/.test(await p.textContent('#backupsmsg')) && await bank(p) === n, `SAFE-3 ${n} is put back`); return said; };
    await sign(p, B, '#acctnew'); await asked(p); await p.tap('#acctfresh'); await msg(p, /You start new/); await earn(50); ok(await until(() => holds(B) === 50), 'the second player has an account'); await p.tap('#accountbtn'); await p.tap('#acctleave');
    await back(900); ok(await put() === '50', `SAFE-3 "Put back" is a swap (${await put()})`); await earn(300); await back(50); ok(await put() === '1200', `SAFE-3 and back again (${await put()})`); await back(1200);
    await sign(p, B, '#acctform button'); ok(await msg(p, /Which one/) && holds(B) === 50, 'ACCT-4 the second player comes back: asked, nothing sent'); await p.tap('#acctusethere'); ok(await msg(p, /from your account is here/) && await bank(p) === 50 && (await list()).includes(1200), 'ACCT-4 SAFE-3 and the first one\'s is in the earlier saves'); if (shotsDir) await p.screenshot({ path: join(shotsDir, 'shared-list-844.png') });
    // The cloud signs the phone out, and the first player puts theirs back.
    fb.tokens.clear(); fb.refreshes.clear(); await earn(20); await until(async () => /signed out/i.test(await p.textContent('#titleline'))); const said = await back(1200); ok(!/into your account/.test(said) && /so you can undo this/.test(said), 'SAFE-3 signed out by the cloud, "Put back" doesn\'t say that it goes into the account'); await home(p); ok(/signed out/i.test(await p.textContent('#titleline')), 'ACCT-6 the title goes on saying it');
    await sign(p, B, '#acctform button'); ok(await msg(p, /Which one/) && holds(B) === 50, 'ACCT-6 signing in again asks, and sends nothing'); if (shotsDir) await p.screenshot({ path: join(shotsDir, 'shared-expired-844.png') }); await p.tap('#acctusethere'); await msg(p, /from your account is here/); ok(await bank(p) === 50 && (await list()).includes(1200) && (await list()).includes(70), `ACCT-6 SAFE-3 all three are on the phone (${await list()})`);
    // Two windows: the first player's stays open beside the second's.
    await home(p); await p.tap('#accountbtn'); await p.tap('#acctleave'); await back(1200); await sign(p, A, '#acctnew'); await asked(p); await p.tap('#acctmine'); await msg(p, /backed up/); await home(p); ok(holds(A) === 1200 && holds(B) === 50, 'the first player has an account as well');
    const w = await one.context.newPage(); await w.goto(base); await ready(w); await sign(w, 'cat@example.com', '#acctnew'); await asked(w); await w.tap('#acctfresh'); await msg(w, /You start new/);
    await setSail(p); await p.waitForTimeout(700); await p.evaluate(() => { window.__game.sim.goldEarned = 300; }); await p.tap('#pausebtn'); await p.tap('#quit'); await until(() => holds('cat@example.com') > 0);
    ok(holds(A) === 1200 && holds('cat@example.com') > 0 && holds('cat@example.com') < 1200, `ACCT-3 a run that ends in the first player's window sends nothing into their account (${holds(A)}, ${holds('cat@example.com')})`); ok(!p.errors.filter(e => !/Failed to load resource/.test(e)).length, `no page errors ${p.errors.join(' | ').slice(0, 200)}`); await one.context.close();
  }
}
