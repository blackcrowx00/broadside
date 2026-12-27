// Petrel's phone checks in the preinstalled Chromium (Playwright).
//   npm run test:e2e
// Sideways at three phone sizes, with the notch and home bar of a real
// iPhone emulated (Chromium has no notch, so the page's safe-area variables
// are set to the iPhone's landscape insets):
// - no page or console errors and no requests off the local server;
// - every visible button on the title, pause, sunk and leg-survived screens,
//   and the pause button at sea, is at least 44 px;
// - the HUD, the pause button and every screen's text and buttons sit inside
//   the safe area on both sides and fit on the screen;
// - a short bot run on leg 3 at its busiest: the coverage the phone actually
//   draws (its view is a little bigger than the 360 × 165 reference view) and
//   frames per second (headless Chromium draws in software: a rough guide).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';
import { startServer } from '../../tools/serve.js';
import { newPage, fastForward } from '../../tools/browser-kit.js';
import { DATA } from '../../web/data/index.js';
import { VERSION } from '../../web/version.js';
import { createRun, step, fingerprint } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { setSail } from '../../tools/set-sail.js';

// Landscape safe-area insets in CSS px (left, right, top, bottom).
const PHONES = [
  { name: 'iPhone SE', width: 667, height: 375, dsf: 2, safe: [0, 0, 0, 0] },
  { name: 'iPhone 15', width: 852, height: 393, dsf: 3, safe: [59, 59, 0, 21] },
  { name: 'iPhone 15 Pro Max', width: 932, height: 430, dsf: 3, safe: [59, 59, 0, 21] },
];
// A crowded spell of leg 3 at sea, found by `node tools/busy-seed.js`: of 32 runs played in Chromium, the one
// with the most of its screen covered for 6 s on end. New numbers change every run, so the check below
// fails if this screen is no longer crowded: then run the tool again.
const BUSY = { seed: 167299, leg: 3, sec: 147, minFoes: 150, minDrawn: 0.05 };
const sleep = ms => new Promise(r => setTimeout(r, ms));

let server, browser, base;
before(async () => {
  server = await startServer(0);
  base = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

async function open(phone, query = '') {
  const { context, page } = await newPage(browser, phone.dsf, { width: phone.width, height: phone.height });
  const [l, r, t, b] = phone.safe;
  await page.addInitScript(css => {
    addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); });
  }, `:root { --safe-l: ${l}px; --safe-r: ${r}px; --safe-t: ${t}px; --safe-b: ${b}px; }`);
  await page.goto(base + query);
  return { context, page };
}

// Every visible element matching `sel`: its box, and whether it is a button.
const boxes = (page, sel) => page.$$eval(sel, els => els.filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed')
  .filter(e => !e.closest('[hidden]') && e.getClientRects().length)
  .map(e => { const r = e.getBoundingClientRect(); return { what: `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''} "${e.textContent.trim().slice(0, 20)}"`, button: e.tagName === 'BUTTON', l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; }));

function checkLayout(phone, list, where) {
  const [sl, sr, st, sb] = phone.safe;
  assert.ok(list.length > 0, `${where}: something is shown`);
  for (const e of list) {
    if (e.button) assert.ok(e.w >= 44 && e.h >= 44, `${phone.name}, ${where}: ${e.what} is ${e.w.toFixed(0)} × ${e.h.toFixed(0)} px, under 44`);
    assert.ok(e.l >= sl - 0.5 && e.r <= phone.width - sr + 0.5, `${phone.name}, ${where}: ${e.what} (${e.l.toFixed(0)} to ${e.r.toFixed(0)}) goes under the notch side (safe ${sl} to ${phone.width - sr})`);
    assert.ok(e.t >= st - 0.5 && e.b <= phone.height - sb + 0.5, `${phone.name}, ${where}: ${e.what} (${e.t.toFixed(0)} to ${e.b.toFixed(0)}) is off screen or under the home bar (safe ${st} to ${phone.height - sb})`);
  }
}
const SCREEN_PARTS = id => `#${id} h1, #${id} h2, #${id} p, #${id} button`;

for (const phone of PHONES) {
  test(`${phone.name} ${phone.width} × ${phone.height} sideways: screens, tap targets, safe areas, no errors`, async () => {
    const { context, page } = await open(phone, '?seed=1000');
    await page.waitForSelector('#title:not([hidden])');
    checkLayout(phone, await boxes(page, SCREEN_PARTS('title')), 'title screen');

    await setSail(page);
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await sleep(1500);
    checkLayout(phone, await boxes(page, '#hud .bars, #hud .readout, #pausebtn'), 'at sea (HUD and pause button)');

    await page.tap('#pausebtn');
    await page.waitForSelector('#pause:not([hidden])');
    checkLayout(phone, await boxes(page, SCREEN_PARTS('pause')), 'pause menu');
    await page.tap('#continue');

    // Sunk: let the hull run out.
    await page.evaluate(() => { window.__game.sim.ship.hull = 0; });
    await page.waitForSelector('#over:not([hidden])');
    checkLayout(phone, await boxes(page, SCREEN_PARTS('over')), 'sunk screen');

    // Leg survived: start again and jump the clock to the leg's end.
    await page.tap('#over [data-again]');
    await page.waitForSelector('#title:not([hidden])');
    await setSail(page);
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await page.evaluate(() => { const s = window.__game.sim; s.god = true; s.legTick = Math.round(s.data.leg.durationSec[s.leg - 1] * s.data.sim.tickHz) - 2; });
    await page.waitForSelector('#legend:not([hidden])');
    checkLayout(phone, await boxes(page, SCREEN_PARTS('legend')), 'leg-survived screen');

    assert.deepEqual(page.errors, [], 'no page or console errors');
    assert.deepEqual(page.remote, [], 'no requests off the local server');
    await context.close();
  });
}

for (const phone of PHONES.slice(0, 2)) {
  test(`${phone.name}: the Wheel's odds list can be read, nothing drawn over the names (TAV-5)`, async () => {
    const { context, page } = await open(phone, '?seed=1000&god=1');
    await setSail(page);
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await page.evaluate(() => { const s = window.__game.sim; s.ship.gold = 100; s.leg = 1; s.toPort = true; });
    await page.waitForSelector('#port:not([hidden])');
    await page.tap('#tavern');
    await page.waitForSelector('#tavernmenu:not([hidden])');
    await page.tap('#tavgames .game:nth-child(2)'); // the Wheel
    await page.waitForSelector('#wheel:not([hidden])');
    const rows = await page.$$eval('#wheelodds li', lis => lis.map(li => {
      const [a, b] = [li.querySelector('.swatch'), li.querySelector('b')].map(e => e.getBoundingClientRect());
      return { name: li.querySelector('b').textContent, over: a.right - b.left };
    }));
    assert.ok(rows.length > 0, 'the odds are listed');
    for (const r of rows) assert.ok(r.over <= 0.5, `${phone.name}: the colour box covers ${r.over.toFixed(0)} px of "${r.name}"`);
    assert.deepEqual(page.errors, [], 'no page or console errors');
    await context.close();
  });
}

test('busy leg 3 run: drawn coverage and frames per second (iPhone 15)', async () => {
  const phone = PHONES[1];
  const { context, page } = await open(phone, `?leg=${BUSY.leg}&seed=${BUSY.seed}&auto=1&god=1`);
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await fastForward(page, BUSY.sec * 60);
  const samples = [];
  for (let k = 0; k < 5; k++) {
    await sleep(700);
    samples.push(await page.evaluate(async () => {
      const { pixelScale } = await import('./js/view.js');
      const g = window.__game, s = g.sim, d = s.data, f = s.foes, cell = d.coverage.cellPx;
      // The drawn view: the game-pixel buffer the renderer centres on the ship.
      const v = pixelScale(innerWidth, innerHeight, devicePixelRatio, d.view.refW, d.view.refH);
      const cols = Math.ceil(v.bufW / cell), rows = Math.ceil(v.bufH / cell);
      const left = s.ship.x - v.bufW / 2, top = s.ship.y - v.bufH / 2;
      let n = 0;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const cx = left + (i + 0.5) * cell, cy = top + (j + 0.5) * cell;
        for (let k = 0; k < f.n; k++) { const dx = cx - f.x[k], dy = cy - f.y[k]; if (dx * dx + dy * dy <= f.cr[k] * f.cr[k]) { n++; break; } }
      }
      return { drawn: n / (cols * rows), ref: s.coverage, view: `${v.bufW} × ${v.bufH}`, fps: g.stats.fps, foes: f.n, tick: s.tick };
    }));
  }
  const pct = x => `${(100 * x).toFixed(1)}%`;
  const fps = samples.map(x => x.fps);
  console.log(`# busy run (seed ${BUSY.seed}, leg ${BUSY.leg}, from ${BUSY.sec} s), ${phone.name} at ${phone.dsf}×, drawn view ${samples[0].view} game px:`
    + ` drawn coverage ${samples.map(x => pct(x.drawn)).join(', ')}; reference-view coverage ${samples.map(x => pct(x.ref)).join(', ')};`
    + ` ${samples.map(x => x.foes).join(', ')} foes; ${fps.join(', ')} fps`);
  assert.ok(samples.at(-1).tick > samples[0].tick, 'the run keeps going');
  assert.ok(samples[0].foes >= BUSY.minFoes, `a busy screen: ${samples[0].foes} foes, at least ${BUSY.minFoes} wanted (choose a new BUSY seed)`);
  assert.ok(Math.max(...samples.map(x => x.drawn)) >= BUSY.minDrawn, 'a crowded screen: every sample is under BUSY.minDrawn (choose a new BUSY seed)');
  assert.ok(samples.every(x => Number.isFinite(x.drawn) && x.drawn >= 0 && x.drawn <= 1), 'drawn coverage is a real number');
  assert.ok(Math.min(...fps) > 0, 'frames are drawn');
  assert.deepEqual(page.errors, [], 'no page or console errors');
  await context.close();
});

// Reported, not a failure (docs/PLAYTESTS.md): does the same seed play the same in Chromium as in Node?
test('same seed in Chromium and in Node (DET-2 across engines, reported only)', async () => {
  const { context, page } = await newPage(browser, 2, { width: 852, height: 393 });
  await page.goto(base);
  const secs = 120, run = async (DATA, createRun, step, botInput, fingerprint, seed, leg, secs) => {
    const s = createRun(DATA, { seed, leg, god: true }), out = [], hz = DATA.sim.tickHz;
    while (s.legTick < secs * hz) { step(s, botInput(s)); s.ev.n = 0; if (s.legTick % hz === 0) out.push(fingerprint(s)); }
    return out;
  };
  const inPage = await page.evaluate(async ([src, seed, leg, secs]) => {
    const { DATA } = await import('./data/index.js');
    const { createRun, step, fingerprint } = await import('./engine/sim.js');
    const { botInput } = await import('./engine/bot.js');
    return (0, eval)(`(${src})`)(DATA, createRun, step, botInput, fingerprint, seed, leg, secs);
  }, [run.toString(), BUSY.seed, BUSY.leg, secs]);
  const inNode = await run(DATA, createRun, step, botInput, fingerprint, BUSY.seed, BUSY.leg, secs);
  const k = inNode.findIndex((v, i) => v !== inPage[i]);
  console.log(`# seed ${BUSY.seed} leg ${BUSY.leg}: ${k < 0 ? `same fingerprint every second for ${secs} s` : `fingerprints part at ${k + 1} s`} (Chromium vs Node)`);
  assert.equal(inPage.length, inNode.length, 'both runs reach the end');
  await context.close();
});

// A release reaches a phone that has an older version cached: the first visit still shows the old one and
// fetches the new one, the second shows the new one. The old version here is this game with 0.0.1 in
// version.js and sw.js. With `max-age=600` the browser keeps its own copy of each file for 10 minutes, as a
// static host may ask it to; the new cache must not be filled from those old copies.
for (const cacheControl of ['no-cache', 'max-age=600']) {
  test(`an update from an older cached version arrives (files sent with ${cacheControl})`, async () => {
    const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
    let old = true;
    const host = createServer(async (req, res) => {
      const path = new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html');
      try {
        let body = await readFile(new URL(`../../web${path}`, import.meta.url));
        if (old && (path === '/version.js' || path === '/sw.js')) body = String(body).replaceAll(`'${VERSION}'`, "'0.0.1'");
        res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': cacheControl }).end(body);
      } catch { res.writeHead(404).end(); }
    });
    await new Promise(r => host.listen(0, r));
    const { context, page } = await newPage(browser, 2, { width: 852, height: 393 });
    const shown = () => page.waitForFunction(() => window.__game).then(() => page.evaluate(() => window.__game.version));
    try {
      await page.goto(`http://localhost:${host.address().port}/`);
      assert.equal(await shown(), '0.0.1');
      await page.waitForFunction(() => navigator.serviceWorker.controller);
      old = false;
      await page.reload();
      assert.equal(await shown(), '0.0.1', 'the first visit after a release still opens from the cache');
      for (let k = 0; k < 75 && await page.evaluate(async () => (await caches.keys()).join()) !== `broadside-${VERSION}`; k++) await sleep(200);
      await page.reload();
      assert.equal(await shown(), VERSION, 'the second visit has the new version');
    } finally { await context.close(); host.closeAllConnections(); host.close(); }
  });
}

// SAFE-1: the same, with a run in progress when the update comes. The run is taken up in its own version, and the
// update starts once it is over.
test('SAFE-1 an update waits for the run in progress, and starts when it is over', async () => {
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
  let old = true, letIn = null; const slow = new Promise(r => { letIn = r; });
  const host = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html');
    try {
      let body = await readFile(new URL(`../../web${path}`, import.meta.url));
      if (!old && path === '/styles.css') await slow; // the update is still on its way while the game is opened again
      if (old && (path === '/version.js' || path === '/sw.js')) body = String(body).replaceAll(`'${VERSION}'`, "'0.0.1'");
      res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(r => host.listen(0, r));
  const { context, page } = await newPage(browser, 2, { width: 852, height: 393 });
  const shown = () => page.waitForFunction(() => window.__game).then(() => page.evaluate(() => window.__game.version));
  const line = () => page.textContent('#titleline'), names = () => page.evaluate(async () => (await caches.keys()).filter(k => k.startsWith('broadside-')));
  const until = async (what, f) => { for (let k = 0; k < 75; k++) { if (await f()) return; await sleep(200); } assert.fail(what); };
  try {
    await page.goto(`http://localhost:${host.address().port}/`);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await setSail(page, { how: 'click' }); await sleep(1200);
    await page.click('#pausebtn'); await page.waitForSelector('#pause:not([hidden])');
    const tick = await page.evaluate(() => window.__game.sim.tick);
    old = false;
    await page.reload(); assert.equal(await shown(), '0.0.1');
    await until('the update never arrived', async () => (await names()).includes(`broadside-${VERSION}`));
    for (let k = 0; k < 2; k++) { await sleep(500); await page.reload(); assert.equal(await shown(), '0.0.1', 'still the version of the run'); }
    assert.doesNotMatch(await line(), /An update comes/); letIn(); // it arrives while the title is open
    await until('the title never said so', async () => /A run is waiting.*An update comes when it is over/.test(await line()));
    await page.reload(); assert.equal(await shown(), '0.0.1', 'still the version of the run, now that the update is in');
    await context.setOffline(true); await page.reload(); assert.equal(await shown(), '0.0.1', 'offline too'); await context.setOffline(false);
    await setSail(page, { how: 'click' }); await page.click('#keptgo'); await page.waitForSelector('#pause:not([hidden])');
    assert.ok(await page.evaluate(() => window.__game.sim.tick) >= tick, 'the same run goes on');
    await page.click('#quit'); await page.waitForSelector('#over:not([hidden])', { timeout: 8000 });
    await sleep(500); await page.click('#over [data-again]');
    await until('the update never started', async () => await shown().catch(() => '') === VERSION);
    assert.deepEqual((await names()).includes(`broadside-${VERSION}`), true);
    await page.click('#accountbtn'); await page.click('#movebtn'); await page.click('#movebackups'); assert.match(await page.textContent('#backuplist'), new RegExp(`Before ${VERSION.replaceAll('.', '\\.')}`));
    assert.deepEqual(page.errors || [], []);
  } finally { letIn(); await context.close(); host.closeAllConnections(); host.close(); }
});
