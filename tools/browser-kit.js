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
  return { context, page };
}

// Fast-forward the live run with the bot, through the same engine modules the page uses.
export const fastForward = (page, ticks) => page.evaluate(async n => {
  const { step } = await import('./engine/sim.js');
  const { botInput } = await import('./engine/bot.js');
  const s = window.__game.sim;
  // botInput also picks a card whenever the level-up picker is open, and closes a chest reveal, so the run goes on.
  for (let i = 0; i < n && (s.mode === 'sea' || s.mode === 'levelUp' || s.mode === 'chest'); i++) { step(s, botInput(s)); if (s.ev.n > 1500) s.ev.n = 0; }
  return s.legTick;
}, ticks);
