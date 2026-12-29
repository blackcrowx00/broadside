// The Open Sea in Chromium (OSEA rules): the choice of voyage, the tide turning, the Floating Market, a run
// taken up again and its results, on small and large phones held sideways.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from '../../tools/serve.js';
import { newPage, openPortList } from '../../tools/browser-kit.js';
import { setSail } from '../../tools/set-sail.js';
import { DATA } from '../../web/data/index.js';

let server, browser, base;
before(async () => { server = await startServer(0); base = `http://localhost:${server.address().port}/`; browser = await chromium.launch(); });
after(async () => { await browser.close(); server.close(); });
const HZ = DATA.sim.tickHz, O = DATA.openSea, sleep = ms => new Promise(r => setTimeout(r, ms));

async function fits(page, id) {
  const bad = await page.evaluate(id => {
    const s = document.getElementById(id), out = [];
    if (s.scrollWidth > s.clientWidth || s.scrollHeight > s.clientHeight) out.push(`${id} scrolls`);
    for (const b of s.querySelectorAll('button, p, h2')) {
      if (!b.offsetParent) continue; const r = b.getBoundingClientRect();
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(`${b.id || b.tagName} is off the screen`);
      if (b.tagName === 'BUTTON' && (r.width < 44 || r.height < 44)) out.push(`${b.id} is under 44 px`);
      if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) out.push(`${b.id || b.tagName}'s text is cut off`);
    }
    return out;
  }, id);
  assert.deepEqual(bad, []);
}

for (const [width, height] of [[568, 320], [667, 375], [852, 393]]) {
  test(`OSEA-1 OSEA-3 OSEA-6 OSEA-8 OSEA-11 OSEA-15 the Open Sea at ${width} × ${height}: the choice, a swarm, the market, the tide, going on later and the results`, async () => {
    const { context, page } = await newPage(browser, 1, { width, height }), set = (o) => page.evaluate(o => { const s = window.__game.sim; s.god = true; s.ship.xpNext = 1e9; Object.assign(s, o); }, o);
    const mode = m => page.waitForFunction(m => window.__game.flow.mode === m, m);
    await page.goto(base); await page.waitForFunction(() => window.__game); await fits(page, 'title');
    await page.tap('#title [data-leg]'); await page.waitForSelector('#sail:not([hidden])'); await fits(page, 'sail');
    await page.tap('#sailback'); await mode('title'); await setSail(page); await mode('play'); assert.equal(await page.evaluate(() => window.__game.sim.openSea), false, 'Three Legs is the run of before');
    await page.reload(); await page.waitForFunction(() => window.__game); await page.evaluate(() => localStorage.removeItem('broadside.run')); await page.reload(); await page.waitForFunction(() => window.__game);
    await setSail(page, { voyage: 'sailopen' }); await mode('play'); assert.equal(await page.evaluate(() => window.__game.sim.openSea), true);
    await set({ whirl: null, whirlNth: 2, legTick: O.swarms.everySec * HZ - 5 }); // OSEA-15
    await page.waitForFunction(() => document.getElementById('legendtitle').textContent === 'Swarm! Sharks!' && !document.getElementById('legend').hidden && /^Swarm \d+\/24$/.test(document.getElementById('legno').textContent));
    assert.deepEqual(await page.evaluate(() => { const box = id => document.getElementById(id).getBoundingClientRect(), a = box('legno'), out = []; for (const id of ['clock', 'pausebtn', 'legend']) { const b = box(id); if (b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) out.push(id); } return out; }), [], 'the count covers nothing');
    await set({ whirl: null, whirlNth: 2, legTick: O.market.atSec * HZ - 5 });
    await page.waitForFunction(() => /Floating Market/.test(document.getElementById('legendtitle').textContent) && !document.getElementById('legend').hidden);
    await page.evaluate(() => { const s = window.__game.sim; s.ship.x = s.market.x; s.ship.y = s.market.y; }); await mode('port'); await openPortList(page);
    assert.equal(await page.textContent('#porttitle'), O.market.name); await fits(page, 'port');
    await page.reload(); await page.waitForFunction(() => window.__game); await page.tap('#title [data-leg]'); await page.waitForSelector('#kept:not([hidden])'); assert.match(await page.textContent('#keptline'), /^Open Sea/); await fits(page, 'kept');
    await page.tap('#keptgo'); await mode('port'); await page.waitForSelector('#portwalk:not([hidden])'); await sleep(500); await page.tap('#castoff'); await mode('play');
    await set({ pendingLevels: 0, legTick: 600 * HZ - 5 }); await page.waitForFunction(() => /Tides are changing: Moonlit/.test(document.getElementById('legendtitle').textContent) && !document.getElementById('legend').hidden);
    await page.waitForFunction(() => document.getElementById('legno').textContent === 'Moonlit' && /^10:0\d$/.test(document.getElementById('clock').textContent)); assert.equal(await page.evaluate(() => window.__game.flow.mode), 'play', 'no stop');
    await sleep(300); await page.tap('#pausebtn'); await mode('paused'); await page.tap('#quit'); await page.waitForSelector('#over:not([hidden])', { timeout: 9000 }); assert.match(await page.textContent('#over'), /Left after 10:0\d of the Open Sea/); await fits(page, 'over');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')).openRuns.length), 1);
    assert.deepEqual(page.errors, []); assert.deepEqual(page.remote, []); await context.close();
  });
}
