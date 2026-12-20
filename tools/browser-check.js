// A browser smoke check in Chromium (Playwright, dev dependency only).
//   npm run check:browser [-- --shots <folder>]
// On an iPhone-sized sideways screen (844 × 390) it checks: no page errors, no
// requests leave the local server, the title screen and buttons (44 px), the
// ship moves with the keys and with a touch drag, foes come, the cannons fire
// at the nearest foe, pause and the turn-your-phone screen stop the clock, and
// the game loads and plays offline. It also measures frames per second with a
// few hundred foes (a rough guide: headless Chromium draws in software).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from './serve.js';

const args = process.argv.slice(2);
const shotsDir = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const server = await startServer(0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const problems = [];
const ok = (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) problems.push(what); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function newPage(dsf = 2, viewport = { width: 844, height: 390 }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: dsf, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.errors = []; page.remote = [];
  page.on('pageerror', e => page.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  page.on('request', r => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname)) page.remote.push(r.url()); });
  return { context, page };
}
const sim = (page, fn) => page.evaluate(fn);
// Fast-forward the live run with the bot, through the same engine modules the page uses.
const fastForward = (page, ticks) => page.evaluate(async n => {
  const { step } = await import('./engine/sim.js');
  const { botInput } = await import('./engine/bot.js');
  const s = window.__game.sim;
  for (let i = 0; i < n && s.mode === 'sea'; i++) { step(s, botInput(s)); if (s.ev.n > 1500) s.ev.n = 0; }
  return s.legTick;
}, ticks);

// --- Play check ---------------------------------------------------------
{
  const { context, page } = await newPage(2);
  await page.goto(base);
  await page.waitForSelector('#title:not([hidden])');
  const sizes = await page.$$eval('button', bs => bs.filter(b => b.offsetParent).map(b => [b.textContent.trim(), b.offsetWidth, b.offsetHeight]));
  ok(sizes.length >= 3 && sizes.every(([, w, h]) => w >= 44 && h >= 44), `title buttons at least 44 px: ${sizes.map(s => `${s[0]} ${s[1]}×${s[2]}`).join(', ')}`);
  await page.click('[data-leg="1"]');
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  const scale = await page.evaluate(() => [document.getElementById('game').width, document.getElementById('game').height]);
  ok(scale[0] === 1688 && scale[1] === 780, `canvas fills the screen in device pixels (${scale.join(' × ')})`);

  // Keys move the ship.
  const x0 = await sim(page, () => window.__game.sim.ship.x);
  await page.keyboard.down('ArrowRight');
  await sleep(1000);
  await page.keyboard.up('ArrowRight');
  const x1 = await sim(page, () => window.__game.sim.ship.x);
  ok(x1 - x0 > 50, `arrow key sails the ship east (${(x1 - x0).toFixed(0)} px in 1 s)`);
  const y0 = await sim(page, () => window.__game.sim.ship.y);
  await page.keyboard.down('KeyW');
  await sleep(500);
  await page.keyboard.up('KeyW');
  ok((await sim(page, () => window.__game.sim.ship.y)) < y0 - 15, 'W sails north');

  // A touch drag steers; the pad shows; lifting stops it.
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const ty0 = await sim(page, () => window.__game.sim.ship.y);
  await touch('touchStart', 500, 260);
  await touch('touchMove', 500, 230);
  await touch('touchMove', 500, 190);
  await sleep(900);
  const padOn = await sim(page, () => window.__game.pad.active);
  const ty1 = await sim(page, () => window.__game.sim.ship.y);
  await touch('touchEnd');
  await sleep(500);
  const v = await sim(page, () => Math.hypot(window.__game.sim.ship.vx, window.__game.sim.ship.vy));
  ok(padOn && ty0 - ty1 > 40, `touch drag sails the ship north (${(ty0 - ty1).toFixed(0)} px)`);
  ok(v < 1, 'lifting the thumb stops the ship');

  // Foes come and the cannons fire at the nearest one.
  await page.evaluate(() => {
    const g = window.__game;
    g.aim = { checked: 0, good: 0 };
    let lastN = 0;
    const watch = () => {
      const s = g.sim, sh = s.shots, f = s.foes;
      if (sh.n > lastN && f.n) {
        const i = sh.n - 1;
        let best = Infinity, ang = 0;
        for (let k = 0; k < f.n; k++) { const d = Math.hypot(f.x[k] - s.ship.x, f.y[k] - s.ship.y); if (d < best) { best = d; ang = Math.atan2(f.y[k] - s.ship.y, f.x[k] - s.ship.x); } }
        let diff = Math.abs(Math.atan2(sh.vy[i], sh.vx[i]) - ang); if (diff > Math.PI) diff = 2 * Math.PI - diff;
        g.aim.checked++; if (diff < 0.2) g.aim.good++;
      }
      lastN = sh.n;
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await sleep(9000);
  const st = await sim(page, () => ({ foes: window.__game.sim.foes.n, sunk: window.__game.sim.ship.sunk, aim: window.__game.aim, mode: window.__game.sim.mode }));
  ok(st.foes > 3, `foes come (${st.foes} at sea after ~11 s)`);
  ok(st.sunk > 0, `cannons sink foes (${st.sunk} sunk)`);
  ok(st.aim.checked > 3 && st.aim.good / st.aim.checked >= 0.8, `cannonballs fly at the nearest foe (${st.aim.good} of ${st.aim.checked} checked)`);

  // Pause button stops the clock; Continue resumes.
  await page.tap('#pausebtn');
  const t0 = await sim(page, () => window.__game.sim.tick);
  await sleep(600);
  ok((await sim(page, () => window.__game.sim.tick)) === t0 && await page.isVisible('#pause'), 'pause button pauses (no ticks, menu shown)');
  const menu = await page.$$eval('#pause button', bs => bs.map(b => [b.textContent, b.offsetWidth, b.offsetHeight]));
  ok(menu.length === 2 && menu.every(([, w, h]) => w >= 44 && h >= 44), `pause menu: ${menu.map(m => m[0]).join(' and ')}`);
  await page.tap('#continue');
  await sleep(300);
  ok((await sim(page, () => window.__game.sim.tick)) > t0, 'Continue resumes');

  // Upright: the turn-your-phone screen, paused; back sideways: still paused until Continue.
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(300);
  const t1 = await sim(page, () => window.__game.sim.tick);
  await sleep(400);
  ok(await page.isVisible('#rotate') && (await sim(page, () => window.__game.sim.tick)) === t1, 'upright shows "turn your phone" and pauses');
  await page.setViewportSize({ width: 844, height: 390 });
  await sleep(300);
  ok(await page.isVisible('#pause'), 'turning back shows the pause menu, still paused');
  await page.tap('#continue');

  // Screenshots for the owner: leg 1 after a minute or so, and a leg 3 preview.
  if (shotsDir) {
    mkdirSync(shotsDir, { recursive: true });
    await page.evaluate(() => { window.__game.sim.god = true; });
    await fastForward(page, 95 * 60);
    await sleep(700);
    await page.screenshot({ path: join(shotsDir, 'leg1-play.png') });
  }
  ok(page.errors.length === 0, `no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  ok(page.remote.length === 0, `no remote requests${page.remote.length ? ': ' + page.remote.join(', ') : ''}`);
  await context.close();
}

if (shotsDir) {
  const { context, page } = await newPage(2);
  await page.goto(`${base}?leg=3&auto=1&god=1&seed=24757`);
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await fastForward(page, 130 * 60);
  await sleep(800);
  await page.screenshot({ path: join(shotsDir, 'leg3-preview.png') });
  ok(page.errors.length === 0, 'leg 3 preview: no page errors');
  await context.close();
}

// --- Offline check -------------------------------------------------------
{
  const { context, page } = await newPage(2);
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by the service worker
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('#title:not([hidden])', { timeout: 5000 }).catch(() => {});
  const shown = await page.isVisible('#title');
  if (shown) await page.click('[data-leg="1"]');
  await sleep(1500);
  const ticks = await sim(page, () => window.__game && window.__game.sim.tick).catch(() => 0);
  ok(shown && ticks > 30, `plays offline after the first visit (${ticks} ticks)`);
  ok(page.errors.length === 0, `offline: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  await context.close();
}

// --- Frames per second with a crowd -------------------------------------
for (const target of [300, 600]) {
  const { context, page } = await newPage(3);
  await page.goto(`${base}?target=${target}&god=1&auto=1&debug=1`);
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await sleep(3000);
  const samples = [];
  for (let k = 0; k < 6; k++) { await sleep(1000); samples.push(await sim(page, () => ({ ...window.__game.stats, foes: window.__game.sim.foes.n }))); }
  const avg = key => samples.reduce((a, s) => a + s[key], 0) / samples.length;
  console.log(`fps  ${target} foes (alive ${Math.round(avg('foes'))}), iPhone size at 3x: ${avg('fps').toFixed(1)} fps average, lowest ${Math.min(...samples.map(s => s.fps))}; sim ${avg('simMs').toFixed(2)} ms, draw ${avg('drawMs').toFixed(2)} ms a frame`);
  ok(page.errors.length === 0, `${target} foes: no page errors`);
  await context.close();
}

await browser.close();
server.close();
console.log(problems.length ? `\n${problems.length} problem(s).` : '\nAll browser checks passed.');
process.exit(problems.length ? 1 : 0);
