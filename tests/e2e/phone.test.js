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
import { chromium } from 'playwright';
import { startServer } from '../../tools/serve.js';
import { newPage, fastForward } from '../../tools/browser-kit.js';
import { DATA } from '../../web/data/index.js';
import { createRun, step, fingerprint } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';

// Landscape safe-area insets in CSS px (left, right, top, bottom).
const PHONES = [
  { name: 'iPhone SE', width: 667, height: 375, dsf: 2, safe: [0, 0, 0, 0] },
  { name: 'iPhone 15', width: 852, height: 393, dsf: 3, safe: [59, 59, 0, 21] },
  { name: 'iPhone 15 Pro Max', width: 932, height: 430, dsf: 3, safe: [59, 59, 0, 21] },
];
// The worst coverage moment in docs/PLAYTESTS.md is this seed at 166 s in Node (44.7%). Chromium's
// Math.sin, Math.cos and Math.atan2 round differently, so the browser's run drifts from Node's
// and its busiest moment comes elsewhere; the last check below reports when the drift shows.
const BUSY = { seed: 602844, leg: 3, sec: 164 };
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

    await page.tap('[data-leg="1"]');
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
    await page.tap('[data-leg="1"]');
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await page.evaluate(() => { const s = window.__game.sim; s.god = true; s.legTick = Math.round(s.data.leg.durationSec * s.data.sim.tickHz) - 2; });
    await page.waitForSelector('#legend:not([hidden])');
    checkLayout(phone, await boxes(page, SCREEN_PARTS('legend')), 'leg-survived screen');

    assert.deepEqual(page.errors, [], 'no page or console errors');
    assert.deepEqual(page.remote, [], 'no requests off the local server');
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
