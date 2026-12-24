// Sound and music (SND rules) in Chromium, with its real sound engine: silent before a touch, the right tune in each place,
// the buttons on the title and both pause screens and how they fit, out of sight, and a phone with no sound at all.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { newPage } from './browser-kit.js';

export async function checkSound({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  const open = async (query = '', { size = { width: 852, height: 393 }, init, safe = '' } = {}) => {
    const { context, page } = await newPage(browser, 2, size);
    if (init) await page.addInitScript(init);
    if (safe) await page.addInitScript(css => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }), safe);
    await page.goto(base + query); await page.waitForFunction(() => window.__game);
    return { context, page };
  };
  const now = page => page.evaluate(() => { const { state, tune, last } = window.__game.sound.now; return { state, tune, last: Object.keys(last) }; });
  const tune = (page, t) => page.waitForFunction(t => window.__game.sound.now.tune === t, t, { timeout: 15000 }).then(() => true, () => false);
  const clean = (page, what) => ok(!page.errors.length && !page.remote.length, `${what}: no errors, nothing off the phone ${page.errors.join(' ')}`);

  { // one long visit
    const { context, page } = await open('?weapon=deckCannons&god=1');
    await page.waitForTimeout(400);
    ok((await now(page)).state === '', 'nothing sounds before a touch (SND-2)');
    await page.tap('#title h1');
    ok(await tune(page, 'harbour'), 'the first touch starts the harbour tune');
    await page.tap('[data-leg="1"]');
    ok(await tune(page, 'sea'), 'at sea it is the jig');
    await page.waitForFunction(() => window.__game.sound.now.last.shot > 0, null, { timeout: 20000 });
    ok((await now(page)).last.includes('tap'), 'a button and the cannons are heard');
    await page.tap('#pausebtn');
    await page.tap('#pause [data-snd="music"]');
    await page.waitForFunction(() => window.__game.sound.now.tune === '');
    ok(await page.textContent('#pause [data-snd="music"]') === 'Music: off' && await page.textContent('#pause [data-snd="fx"]') === 'Sound: on', 'the pause screen switches the music alone (SND-3)');
    await page.tap('#pause [data-snd="fx"]');
    await page.waitForFunction(() => window.__game.sound.now.state === 'suspended');
    ok(true, 'with both off, the sound engine sleeps');
    await page.reload(); await page.waitForFunction(() => window.__game);
    ok(await page.textContent('#title [data-snd="music"]') === 'Music: off' && await page.textContent('#title [data-snd="fx"]') === 'Sound: off', 'the phone remembers it');
    await page.tap('#title [data-snd="music"]');
    ok(await tune(page, 'harbour'), 'and it comes back on from the title');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForFunction(() => window.__game.sound.now.state === 'suspended');
    await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForFunction(() => window.__game.sound.now.state === 'running');
    ok((await now(page)).tune === 'harbour', 'out of sight it stops, and it goes on after');
    clean(page, 'a visit with sound'); await context.close();
  }
  { // the boss, then the cave
    const { context, page } = await open('?boss=1&god=1');
    await page.tap('[data-leg="1"]');
    ok(await tune(page, 'boss'), 'Fort Barnacle has the boss tune (SND-4)');
    await page.tap('#pausebtn'); await page.tap('#quit');
    await page.waitForFunction(() => window.__game.sound.now.tune === '' && window.__game.sound.now.last.lose >= 0);
    ok(true, 'a run left ends with its own notes, and no tune over them (SND-8)');
    clean(page, 'the boss with sound');
    await page.goto(`${base}?cave=2&seed=5&god=1`); await page.waitForFunction(() => window.__game && window.__game.cave);
    await page.tap('#cavefire');
    ok(await tune(page, 'cave'), 'the cave has its own tune');
    ok((await now(page)).last.some(n => n === 'shot' || n === 'swing'), 'and its weapon is heard');
    clean(page, 'the cave with sound'); await context.close();
  }
  { // a browser without any
    const { context, page } = await open('', { init: () => { delete window.AudioContext; delete window.webkitAudioContext; } });
    await page.tap('[data-leg="1"]'); await page.waitForFunction(() => window.__game.sim.tick > 30);
    ok((await now(page)).state === '', 'with no sound in the browser the game sails on (SND-10)');
    clean(page, 'no sound engine'); await context.close();
  }
  for (const [w, h, safe] of [[568, 320, ''], [667, 375, ''], [852, 393, ':root { --safe-l: 59px; --safe-r: 59px; --safe-b: 21px; }']]) {
    const { context, page } = await open('', { size: { width: w, height: h }, safe });
    // Every button and line on screen: 44 px for buttons, all on the screen, and none over the sound buttons.
    const fit = async (id, what) => {
      if (shotsDir) await page.screenshot({ path: join(shotsDir, `sound-${id}-${w}.png`) });
      const bad = await page.evaluate(id => {
        const all = [...document.querySelectorAll(`#${id} button, #${id} p, #${id} h1, #${id} h2`)].filter(e => e.offsetParent && e.textContent.trim()).map(e => { const g = document.createRange(); g.selectNodeContents(e); return [e, e.tagName === 'BUTTON' ? e.getBoundingClientRect() : g.getBoundingClientRect()]; }), out = [];
        for (const [e, r] of all) {
          if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(`off screen: ${e.textContent}`);
          if (!e.dataset.snd) continue;
          if (r.width < 44 || r.height < 44) out.push(`small: ${e.textContent}`);
          for (const [o, q] of all) if (o !== e && q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 1 && q.bottom > r.top + 1) out.push(`${e.textContent} over ${o.textContent.slice(0, 30)}`);
        }
        return out;
      }, id);
      ok(!bad.length, `${what} fits at ${w} × ${h}${bad.length ? `: ${bad.join('; ')}` : ''}`);
    };
    await fit('title', 'the title');
    await page.tap('[data-leg="1"]'); await page.tap('#pausebtn'); await fit('pause', 'the pause screen');
    await page.goto(`${base}?cave=2&seed=5&god=1`); await page.waitForFunction(() => window.__game && window.__game.cave);
    await page.tap('#pausebtn'); await fit('cavepause', 'the cave\'s pause screen');
    await context.close();
  }
}
