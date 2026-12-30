// SAFE-7 to SAFE-10 in Chromium, with the real service worker: a small site that gives one version of the game and then a
// newer one, as GitHub Pages does. The versions are this game under other numbers (in version.js and sw.js).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { newPage } from './browser-kit.js';
import { setSail } from './set-sail.js';
import { VERSION } from '../web/version.js';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
const SAVE = { version: 3, captainXp: 8830, hull: 'sloop', hulls: ['junkyardRaft', 'sloop', 'galleon'], doubloons: 100, cave: { best: 3 } };
const [A, B, C] = ['1.4.900', '1.4.901', '1.4.902'];
const sleep = ms => new Promise(r => setTimeout(r, ms));

// `version`: what it gives. `files`: what it has given. `slow`: ms for each file of the download. `cutAfter`: after that many files more it breaks every line. `shut`: no answer at all.
export async function startSite(version) {
  const site = { version, slow: 0, cutAfter: Infinity, shut: false, files: [], asks: 0 };
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html');
    if (site.shut) { req.socket.destroy(); return; }
    if (path === '/sw.js') site.asks++; else { if (site.slow) await sleep(site.slow); if (site.cutAfter-- <= 0) { req.socket.destroy(); return; } site.files.push(path); }
    try {
      let body = await readFile(new URL(`../web${path}`, import.meta.url));
      if (path === '/version.js' || path === '/sw.js') body = String(body).replaceAll(`'${VERSION}'`, `'${site.version}'`);
      res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }).end(body); // as GitHub Pages sends them
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(r => server.listen(0, r));
  return Object.assign(site, { url: `http://localhost:${server.address().port}/`, close() { server.closeAllConnections(); server.close(); } });
}

export async function checkUpdate({ browser, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  // A phone with version A of the game on it. `restart`: the game was closed, and is opened from its icon again.
  const phone = async ({ size = { width: 844, height: 390 }, safe = [47, 21], query = '' } = {}) => {
    const site = await startSite(A), { context, page: first } = await newPage(browser, 2, size), p = { site, context, page: null, errors: [] };
    await context.addInitScript(css => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }), `:root { --safe-l: ${safe[0]}px; --safe-r: ${safe[0]}px; --safe-b: ${safe[1]}px; }`);
    await context.addInitScript(s => { if (!localStorage.getItem('broadside.save')) localStorage.setItem('broadside.save', s); }, JSON.stringify(SAVE));
    p.watch = page => { p.page = page; page.on('pageerror', e => p.errors.push(String(e))); };
    p.start = async (q = query) => { await p.page.goto(site.url + q); await p.page.waitForFunction(() => window.__game, null, { timeout: 15000 }); };
    p.restart = async q => { const old = p.page; p.watch(await context.newPage()); await old.close(); await p.start(q); };
    p.words = () => p.page.textContent('#updatebtn'); p.shown = () => p.page.evaluate(() => window.__game && window.__game.version).catch(() => ''); p.mode = () => p.page.evaluate(() => window.__game.flow.mode);
    p.until = async (what, ms = 20000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(60)) if (await what().catch(() => false)) return true; return false; };
    p.says = (re, ms) => p.until(async () => re.test(await p.words()), ms);
    p.shot = async name => { if (shotsDir) await p.page.screenshot({ path: join(shotsDir, `${name}.png`) }); };
    // The phone goes to sleep and wakes: the page is told it is hidden, then that it shows again. `later`: that many seconds passed.
    p.wake = (later = 0) => p.page.evaluate(sec => { window.__ahead = (window.__ahead || 0) + sec * 1000; if (!window.__now) { window.__now = Date.now; Date.now = () => window.__now.call(Date) + window.__ahead; } for (const h of [true, false]) { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); } }, later);
    p.names = () => p.page.evaluate(async () => (await caches.keys()).filter(k => k.startsWith('broadside-')).sort().join());
    p.whole = v => p.until(() => p.page.evaluate(async n => !!(await caches.match('./version.js', { cacheName: n })), `broadside-${v}`));
    p.done = async what => { ok(!p.errors.length, `${what}: no page errors ${p.errors.join(' | ')}`); await context.close(); site.close(); };
    p.watch(first); await p.start(); await p.page.waitForFunction(() => navigator.serviceWorker.controller); await p.until(async () => await p.names() === `broadside-${A}`);
    return p;
  };
  const sail = async p => { await setSail(p.page, { how: 'tap' }); await sleep(900); await p.page.tap('#pausebtn'); await p.page.waitForSelector('#pause:not([hidden])'); };
  const bank = p => p.page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')).doubloons);
  const jobs = [];
  const job = f => jobs.push(f);

  job(async () => { // No run waiting, and the page is never loaded anew by the player.
    const p = await phone(), { site } = p;
    ok(await p.words() === 'Check for update' && await p.page.isVisible('#updatebtn'), 'SAFE-7 the title has the button'); await p.shot('update-idle');
    await p.page.tap('#updatebtn'); ok(await p.says(/^You have the newest$/), 'SAFE-7 nothing new: "You have the newest"'); await p.shot('update-newest'); ok(await p.says(/^Check for update$/, 9000), 'SAFE-7 and then it is itself again');
    const asks = site.asks; site.version = B; for (let k = 0; k < 5; k++) await p.wake(); await sleep(500); ok(site.asks === asks, `SAFE-8 five times to the front in a moment: not asked again (${site.asks - asks})`);
    site.slow = 60; await p.wake(700); ok(await p.says(/^Getting 1\.4\.901\.\.\. \d+%$/), `SAFE-8 back at the front after a while, it finds the newer version by itself: "${await p.words()}"`); await p.shot('update-getting');
    ok(await p.says(/^Update to 1\.4\.901$/, 40000) && await p.shown() === A && site.asks === asks + 1, 'SAFE-7 the button says "Update to" without a tap, and the page was not loaded anew'); await p.shot('update-ready');
    site.files.length = 0; await p.page.evaluate(() => { window.__same = true; }); await p.page.tap('#updatebtn'); const t0 = Date.now();
    ok(await p.until(async () => await p.shown() === B) && !await p.page.evaluate(() => window.__same), `SAFE-9 one tap brings it, in ${Date.now() - t0} ms, though the old files could still be used for minutes`);
    ok(await p.page.evaluate(() => performance.getEntriesByType('resource').filter(e => /\.(js|css)$/.test(e.name)).every(e => e.workerStart > 0)), 'SAFE-10 every file of it is the new version\'s own'); ok(await bank(p) === 100, 'SAFE-9 the save is as it was');
    await p.says(/^Check for update$/); await p.page.tap('#updatebtn'); ok(await p.says(/^You have the newest$/), 'SAFE-7 and that is the newest');
    await p.done('an update without a run');
  });
  job(async () => { // A run is waiting: keep it, then end it.
    const p = await phone(), { site, page } = p; await sail(p); await page.evaluate(() => { window.__game.sim.goldEarned = 120; }); await p.wake(); await p.restart(); // closed in the middle of a run, as the owner does
    const run = () => p.page.evaluate(() => localStorage.getItem('broadside.run') || ''), was = await run(); site.version = B; await p.wake(700); ok(await p.says(/^Update to 1\.4\.901$/), 'SAFE-7 with a run waiting the button says so too'); ok(/A run is waiting.*An update comes when it is over/.test(await p.page.textContent('#titleline')), 'SAFE-1 and so does the title'); await p.shot('update-waiting');
    await p.page.tap('#updatebtn'); await p.page.waitForSelector('#update:not([hidden])'); const pays = await p.page.textContent('#updatepays'); ok(/banks 12 doubloons/.test(pays) && await run() === was, `SAFE-9 a tap asks first, and the run is still there: "${pays}"`); await p.shot('update-ask');
    ok(await p.page.$$eval('#update button', els => els.filter(e => e.getClientRects().length).map(e => e.textContent).join()) === 'Keep my run,End it and update', 'SAFE-9 two choices'); ok(await p.page.evaluate(() => document.activeElement.id) === 'updatekeep', 'SAFE-9 GPAD-3 the keyboard and a gamepad start on "Keep my run"');
    await p.page.tap('#updatekeep'); ok(await p.mode() === 'title' && await run() === was && await p.shown() === A, 'SAFE-9 "Keep my run": back at the title, nothing changed');
    await p.restart(); ok(await p.shown() === A && await run() === was, 'SAFE-1 opened again it is still the version of the run'); await p.page.tap('#title [data-leg]'); await p.page.tap('#keptgo'); ok(await p.until(async () => await p.mode() === 'paused'), 'SAFE-9 and the run goes on'); await p.wake(); await p.restart();
    ok(await p.says(/^Update to/), 'the button is there again'); await p.page.tap('#updatebtn'); await p.page.waitForSelector('#update:not([hidden])'); await p.page.tap('#updateend');
    ok(await p.until(async () => await p.shown() === B) && !await run() && await bank(p) === 112, `SAFE-9 "End it and update": banked once (${await bank(p)}), and the new version is here`); await sleep(500); await p.restart(); ok(await p.shown() === B && await bank(p) === 112 && !/run is waiting/.test(await p.page.textContent('#titleline')), 'SAFE-9 and once only, also when it is opened again');
    await p.done('an update with a run waiting');
  });
  job(async () => { // The run's pay can't be kept.
    const p = await phone(), { site } = p; await sail(p); await p.wake(); await p.restart(); site.version = B; await p.wake(700); await p.says(/^Update to/);
    const was = await p.page.evaluate(() => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'broadside.save') throw new Error('full'); return real.call(this, k, v); }; return localStorage.getItem('broadside.run'); });
    await p.page.tap('#updatebtn'); await p.page.waitForSelector('#update:not([hidden])'); await p.page.tap('#updateend'); await sleep(800);
    ok(await p.shown() === A && await p.mode() === 'update' && /couldn't be banked.*not updated/.test(await p.page.textContent('#updatepays')) && await p.page.evaluate(() => localStorage.getItem('broadside.run')) === was && await p.page.isHidden('#updateend'), 'SAFE-9 MID-4 the pay can\'t be kept: the game says so, the run goes on waiting, and nothing is updated'); await p.shot('update-stuck');
    await p.page.tap('#updatekeep'); await p.restart(); ok(await p.shown() === A && /A run is waiting/.test(await p.page.textContent('#titleline')), 'and it is still there when the game is opened again'); await p.done('pay that can\'t be kept');
  });
  job(async () => { // No internet, no answer, and a server that never says anything.
    const p = await phone(), { site, context } = p; await context.setOffline(true); await p.page.tap('#updatebtn'); ok(await p.says(/^No internet, try later$/, 3000), 'SAFE-7 no internet: the button says so'); await p.shot('update-offline'); await p.says(/^Check for update$/); await context.setOffline(false);
    site.shut = true; await p.page.tap('#updatebtn'); ok(await p.says(/^No answer, try later$/, 12000), 'SAFE-7 the site doesn\'t answer: the button says so'); await p.restart(); ok(await p.shown() === A, 'SAFE-6 and the game opens all the same'); site.shut = false; await p.says(/^Check for update$/);
    await p.page.evaluate(() => { ServiceWorkerRegistration.prototype.update = () => new Promise(() => {}); }); const t0 = Date.now(); await p.page.tap('#updatebtn'); ok(await p.words() === 'Checking...', 'SAFE-7 "Checking..." at once'); await p.shot('update-checking'); ok(await p.says(/^No answer, try later$/, 12000), `SAFE-7 and never for good: ${Date.now() - t0} ms`); await p.done('no internet');
  });
  job(async () => { // Short visits: the line breaks again and again, and the game is closed in the middle.
    const p = await phone(), { site } = p; site.version = B; site.slow = 20; let visits = 0; site.files.length = 0;
    for (; visits < 12; visits++) {
      site.cutAfter = 50; await p.wake(700); if (await p.until(async () => /^(It broke off|Update to)/.test(await p.words()), 15000) && /^Update/.test(await p.words())) break;
      if (!visits) { ok(/^It broke off, try again$/.test(await p.words()), 'SAFE-10 a download that breaks off: the button says so'); await p.shot('update-broken'); }
      await p.restart(); if (await p.shown() !== A) break; if (await p.mode() !== 'title') break;
    }
    const twice = site.files.length - new Set(site.files).size;
    ok(/^Update/.test(await p.words()) && visits > 1 && visits < 9 && twice < 25, `SAFE-10 it goes on where it stopped: whole after ${visits + 1} short visits, ${site.files.length} files fetched (${twice} again), and the old version opened each time`);
    await p.page.tap('#updatebtn'); ok(await p.until(async () => await p.shown() === B), 'SAFE-10 and then it opens'); site.cutAfter = Infinity; await p.context.setOffline(true); await p.restart(); ok(await p.shown() === B, 'SAFE-10 whole, so without internet too'); await p.context.setOffline(false); await p.done('short visits');
  });
  job(async () => { // Half a version is on the phone, and the site has moved on.
    const p = await phone(), { site } = p; site.version = B; site.cutAfter = 60; await p.wake(700); await p.says(/^It broke off/); site.cutAfter = Infinity; site.version = C; await p.wake(30); ok(await p.says(/^Update to 1\.4\.902$/), 'SAFE-10 half a version, then a newer one: the newest is offered'); await p.until(async () => !/901/.test(await p.names())); ok(await p.names() === `broadside-${A},broadside-${C}`, `SAFE-10 and the half is thrown away: ${await p.names()}`);
    await p.page.tap('#ashore'); await p.page.waitForSelector('#isleback:not([hidden])'); await sleep(600); ok(!p.errors.length && await p.shown() === A, 'SAFE-10 the open game goes on in its own version'); await p.page.tap('#isleback'); await sail(p); await p.wake(); await p.restart(); ok(await p.shown() === A && /A run is waiting/.test(await p.page.textContent('#titleline')), 'SAFE-1 and so does a run begun in it after the update came'); 
    await p.page.tap('#title [data-leg]'); await p.page.tap('#keptend'); await sleep(200); await p.page.tap('#sailback'); await sleep(400); ok(await p.words() === `Update to ${C}`, 'the run is ended on the title'); await p.restart(); ok(await p.shown() === C, 'SAFE-1 so the very next opening is the newest version'); await p.done('two updates while the game is open');
  });
  job(async () => { // Sail again; a test run; playtest mode; a browser without service workers.
    const p = await phone(), { site } = p; await setSail(p.page); await sleep(500); site.version = B; await p.wake(700); await p.whole(B); await sleep(500); ok(await p.mode() === 'paused' && await p.shown() === A, 'SAFE-8 an update that comes during a run changes nothing'); await p.page.tap('#quit'); await p.page.waitForSelector('#over:not([hidden])', { timeout: 8000 }); await sleep(600);
    await p.page.tap('#over [data-again]'); ok(await p.until(async () => await p.shown() === B, 8000), 'SAFE-1 "Sail again" brings it'); 
    site.version = C; await p.page.waitForSelector('#title:not([hidden])'); await p.page.tap('#version'); await p.page.tap('#testgod'); await p.page.tap('#testback'); await p.page.waitForSelector('#title:not([hidden])'); ok(await p.page.isHidden('#updatebtn'), 'SAFE-7 no button in playtest mode'); const asks = site.asks; await p.wake(700); await sleep(500); ok(site.asks === asks, 'SAFE-8 and it doesn\'t ask'); await p.page.tap('#version'); await p.page.tap('#testoff'); await p.page.tap('#testback'); await p.page.waitForSelector('#title:not([hidden])'); ok(await p.page.isVisible('#updatebtn'), 'SAFE-7 with it off, the button is back');
    await p.restart('?god=1'); ok(await p.page.isHidden('#updatebtn'), 'SAFE-7 nor in a test run');
    const alone = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 667, height: 375 } }), q = await alone.newPage(), wrong = []; q.on('pageerror', e => wrong.push(String(e))); await q.addInitScript(() => { delete Navigator.prototype.serviceWorker; }); await q.goto(site.url); ok(await q.waitForFunction(() => window.__game, null, { timeout: 15000 }).then(() => true, () => false) && await q.isHidden('#updatebtn') && !wrong.length, `SAFE-7 SAFE-6 no service worker at all: the game opens, without the button ${wrong.join()}`); await alone.close();
    const bare = await browser.newContext({ viewport: { width: 667, height: 375 }, serviceWorkers: 'allow' }), r = await bare.newPage(), bad = []; r.on('pageerror', e => bad.push(String(e))); await r.route(u => u.href === site.url, async route => { const a = await route.fetch(); await route.fulfill({ response: a, body: (await a.text()).replace('id="updatebtn"', '') }); }); await r.goto(site.url); ok(await r.waitForFunction(() => window.__game && navigator.serviceWorker.controller, null, { timeout: 15000 }).then(() => true, () => false) && !bad.length, `SAFE-6 the button can't be made: the game opens without it, and is still kept for offline play ${bad.join()}`); await bare.close(); await p.done('test runs');
  });
  // SAFE-7: at least 44 px, on the screen, and on nothing else, whatever it says, with the longest lines the title can have.
  for (const [name, width, height, safe] of [['phone', 844, 390, [47, 21]], ['small', 667, 375, [0, 0]], ['smallest', 568, 320, [0, 0]], ['notch', 852, 393, [59, 21]], ['ipad', 1180, 820, [0, 20]], ['mini', 1024, 698, [0, 0]]]) job(async () => {
    const p = await phone({ size: { width, height }, safe }), at = ` at ${width} x ${height}`; await p.page.evaluate(s => localStorage.setItem('broadside.save', s), JSON.stringify({ ...SAVE, doubloons: 98765, captainXp: 999999, bossWins: 9, stormWon: 9, storm: 10 })); await p.page.reload(); await p.page.waitForFunction(() => window.__game); await p.page.waitForSelector('#title:not([hidden])');
    const { updateWords } = await import('../web/js/update.js'), all = ['idle', 'checking', 'newest', 'offline', 'silent', 'broken', 'getting', 'ready', 'starting'].map(is => [is, updateWords({ is, v: '1.4.188', share: 0.88 })]);
    const over = await p.page.evaluate(([all, sb]) => {
      const b = document.getElementById('updatebtn'), line = document.getElementById('titleline'), first = line.textContent, out = [], hit = (p, q) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 0.5 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.5;
      for (const l of [first, 'A run is waiting. Set sail to go on with it. An update comes when it is over.', 'The game was updated, so your run in progress can\'t go on. Its 1234 doubloons couldn\'t be banked: this phone\'s storage is full or blocked. It is still waiting.']) for (const [is, words] of all) {
        line.textContent = l; b.textContent = words; b.classList.toggle('on', is === 'ready' || is === 'starting'); const r = b.getBoundingClientRect();
        if (r.height < 44 || r.width < 44) out.push(`${words}: ${r.width} x ${r.height}`); if (r.left < 0 || r.bottom > innerHeight - sb || b.scrollWidth > b.clientWidth + 1 || r.height > 50) out.push(`${words} doesn't fit`);
        const parts = [...document.querySelectorAll('#title button, #title .bankline, #title h1, #title p, #titleship')].filter(e => e.getClientRects().length); parts.forEach((x, i) => { const q = x.getBoundingClientRect(); if (q.top < -0.5) out.push(`${x.id} is cut off above`); parts.slice(i + 1).forEach(y => { if (!x.contains(y) && !y.contains(x) && hit(q, y.getBoundingClientRect())) out.push(`${x.id || x.textContent.trim()} on ${y.id || y.textContent.trim()} (${words}; ${l.slice(0, 12)})`); }); });
      }
      line.textContent = first; b.classList.remove('on'); b.textContent = all[0][1]; return [...new Set(out)];
    }, [all, safe[1]]);
    ok(!over.length, `SAFE-7 the button fits, whatever it says${at} ${over.slice(0, 4).join('; ')}`); await p.shot(`title-${name}`);
    p.site.version = B; await p.wake(700); await p.says(/^Update to/); await p.shot(`title-${name}-ready`); await sail(p); await p.wake(); await p.restart(); await p.says(/^Update to/); await p.shot(`title-${name}-run`); await p.page.tap('#updatebtn'); await p.page.waitForSelector('#update:not([hidden])'); await p.shot(`ask-${name}`);
    const small = await p.page.$$eval('#update button, #update p, #update h2', (els, [w, h, l, b]) => els.filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.left < l || r.right > w - l || r.top < 0 || r.bottom > h - b || (e.tagName === 'BUTTON' && r.height < 44)); }).map(e => e.id), [width, height, ...safe]); ok(!small.length, `SAFE-9 the choices fit${at} ${small.join()}`);
    await p.done(`the title${at}`);
  });
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { const f = jobs.shift(); await f().catch(e => ok(false, `an update check stopped: ${e.stack.split('\n').slice(0, 4).join(' ')}`)); } }));
}
