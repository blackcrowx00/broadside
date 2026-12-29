// Shared Playwright helpers for `npm run check:browser` (tools/browser-check.js)
// and Petrel's phone checks (tests/e2e/). Chromium only, the preinstalled one.

// A phone-like page that records page errors, console errors and any request
// that leaves the local server.
export async function newPage(browser, dsf = 2, viewport = { width: 844, height: 390 }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: dsf, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.errors = []; page.remote = [];
  page.on('pageerror', e => page.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
  page.on('request', r => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname)) page.remote.push(r.url()); });
  // The title shows a moment before the game has started (LOOK-6: it waits for the enemies' pictures), and its buttons do
  // nothing until then. So a page that is opened here has started. One that never does goes on, for its check to say so.
  for (const how of ['goto', 'reload']) {
    const go = page[how].bind(page);
    page[how] = async (...q) => { const r = await go(...q); await page.waitForFunction(() => window.__game, null, { timeout: 15000 }).catch(() => {}); return r; };
  }
  return { context, page };
}

// Fast-forward the live run with the bot, through the same engine modules the page uses.
export const fastForward = (page, ticks) => page.evaluate(async n => {
  const { step } = await import('./engine/sim.js');
  const { botInput } = await import('./engine/bot.js');
  const s = window.__game.sim;
  // botInput also picks a card whenever the level-up picker is open, and closes a chest reveal, so the run goes on.
  for (let i = 0; i < n && (s.mode === 'sea' || s.mode === 'levelUp' || s.mode === 'chest' || s.mode === 'treasure'); i++) { step(s, botInput(s)); if (s.ev.n > 1500) s.ev.n = 0; }
  return s.legTick;
}, ticks);

// Sail the live run on with the bot, ports included, to `sec` seconds into leg `leg` (a real build,
// not a fresh ship dropped into a late leg). The page must be a ?auto=1&god=1 run. Returns [leg, seconds].
export const sailTo = (page, leg, sec) => page.evaluate(async ([leg, sec]) => {
  const { step, running } = await import('./engine/sim.js');
  const { botInput } = await import('./engine/bot.js');
  const s = window.__game.sim, at = sec * s.data.sim.tickHz;
  while (running(s) && (s.leg < leg || (s.leg === leg && s.legTick < at))) { step(s, botInput(s)); if (s.ev.n > 1500) s.ev.n = 0; }
  s.ev.n = 0; // old flashes and splashes would all show at once
  return [s.leg, s.legTick / s.data.sim.tickHz];
}, [leg, sec]);

// PORT-8: a port opens with the walk about the quay. This waits for it and opens its quick list, where the port's buttons are.
// `keys`: with the keyboard, which leaves the list's first button in focus.
export async function openPortList(page, { keys = false } = {}) {
  for (let k = 0; k < 60; k++) {
    if (await page.isVisible('#port') && await page.isVisible('#listback')) return;
    if (await page.isVisible('#quicklist')) await (keys ? page.press('#quicklist', 'Enter', { timeout: 1000 }) : page.tap('#quicklist', { timeout: 1000 })).catch(() => {}); // it takes no tap in its first moment
    await page.waitForTimeout(150);
  }
  throw new Error(`the port's quick list didn't open: ${await page.evaluate(() => JSON.stringify([window.__game.flow, window.__game.port.walking]))}`);
}
