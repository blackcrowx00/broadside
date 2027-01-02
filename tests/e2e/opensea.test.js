// The Open Sea in Chromium (OSEA rules): the choice of voyage and of its strength, the tide turning, the Floating Market, a run
// taken up again and its results, on small and large phones held sideways.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from '../../tools/serve.js';
import { newPage, openPortList } from '../../tools/browser-kit.js';
import { setSail, pickStrength } from '../../tools/set-sail.js';
import { DATA } from '../../web/data/index.js';

let server, browser, base;
before(async () => { server = await startServer(0); base = `http://localhost:${server.address().port}/`; browser = await chromium.launch(); });
after(async () => { await browser.close(); server.close(); });
const HZ = DATA.sim.tickHz, O = DATA.openSea, sleep = ms => new Promise(r => setTimeout(r, ms));

// OSEA-20: the question is there: the mode changes a frame before its buttons are drawn.
const asked = page => page.waitForSelector('#strength:not([hidden]) #strengths button');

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
  test(`OSEA-1 OSEA-3 OSEA-6 OSEA-8 OSEA-11 OSEA-15 OSEA-20 OSEA-25 the Open Sea at ${width} × ${height}: the voyage and its strength, a swarm, the market, the tide, going on later and the results`, async () => {
    const { context, page } = await newPage(browser, 1, { width, height }), set = (o) => page.evaluate(o => { const s = window.__game.sim; s.god = true; s.ship.xpNext = 1e9; Object.assign(s, o); }, o);
    const mode = m => page.waitForFunction(m => window.__game.flow.mode === m, m);
    await page.goto(base); await page.waitForFunction(() => window.__game); await fits(page, 'title');
    await page.tap('#title [data-leg]'); await page.waitForSelector('#sail:not([hidden])'); await fits(page, 'sail');
    await page.tap('#sailback'); await mode('title'); await setSail(page); await mode('play'); assert.equal(await page.evaluate(() => window.__game.sim.openSea), false, 'Three Legs is the run of before');
    await page.reload(); await page.waitForFunction(() => window.__game); await page.evaluate(() => localStorage.removeItem('broadside.run')); await page.reload(); await page.waitForFunction(() => window.__game);
    await page.tap('#title [data-leg]'); await page.tap('#sailopen'); await asked(page); await fits(page, 'strength'); // OSEA-20
    assert.deepEqual(await page.$$eval('#strengths button', all => all.map(b => [b.querySelector('b').textContent, b.querySelector('span').textContent, b.className])), Object.values(O.strengths).map(s => [s.name, s.words, 'voyage']), 'none is marked before the first voyage');
    await page.tap('#strengthback'); await mode('sail'); await page.tap('#sailopen'); await asked(page); await pickStrength(page, 'hard'); await mode('play'); assert.deepEqual(await page.evaluate(() => [window.__game.sim.openSea, window.__game.sim.strength]), [true, 'hard']);
    await set({ whirl: null, whirlNth: 2, legTick: O.swarms.everySec * HZ - 5 }); // OSEA-15
    await page.waitForFunction(() => document.getElementById('legendtitle').textContent === 'Swarm! Sharks!' && !document.getElementById('legend').hidden && /^Swarm \d+\/24$/.test(document.getElementById('legno').textContent));
    assert.deepEqual(await page.evaluate(() => { const box = id => document.getElementById(id).getBoundingClientRect(), a = box('legno'), out = []; for (const id of ['clock', 'pausebtn', 'legend']) { const b = box(id); if (b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) out.push(id); } return out; }), [], 'the count covers nothing');
    await set({ whirl: null, whirlNth: 2, legTick: O.market.atSec * HZ - 5 });
    await page.waitForFunction(() => /Floating Market/.test(document.getElementById('legendtitle').textContent) && !document.getElementById('legend').hidden);
    await page.evaluate(() => { const s = window.__game.sim; s.ship.x = s.market.x; s.ship.y = s.market.y; }); await mode('port'); await openPortList(page);
    assert.equal(await page.textContent('#porttitle'), O.market.name); await fits(page, 'port');
    await page.reload(); await page.waitForFunction(() => window.__game); await page.tap('#title [data-leg]'); await page.waitForSelector('#kept:not([hidden])'); assert.match(await page.textContent('#keptline'), /^Open Sea, Hard · /); await fits(page, 'kept');
    await page.tap('#keptgo'); await mode('port'); await page.waitForSelector('#portwalk:not([hidden])'); await sleep(500); await page.tap('#castoff'); await mode('play');
    await set({ pendingLevels: 0, legTick: 600 * HZ - 5 }); await page.waitForFunction(() => /Tides are changing: Moonlit/.test(document.getElementById('legendtitle').textContent) && !document.getElementById('legend').hidden);
    await page.waitForFunction(() => document.getElementById('legno').textContent === 'Moonlit' && /^10:0\d$/.test(document.getElementById('clock').textContent)); assert.equal(await page.evaluate(() => window.__game.flow.mode), 'play', 'no stop');
    await sleep(300); await page.tap('#pausebtn'); await mode('paused'); await page.tap('#quit'); await page.waitForSelector('#over:not([hidden])', { timeout: 9000 }); assert.match(await page.textContent('#over'), /Left after 10:0\d of the Open Sea, Hard/); await fits(page, 'over');
    assert.deepEqual(await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('broadside.save')); return [s.seaRuns.map(r => r.strength), s.seaStrength, s.openRuns]; }), [['hard'], 'hard', undefined]);
    await page.reload(); await page.waitForFunction(() => window.__game); await page.tap('#title [data-leg]'); await page.tap('#sailopen'); await asked(page); await fits(page, 'strength'); // the one last sailed is marked
    assert.deepEqual(await page.$$eval('#strengths button', all => all.filter(b => b.classList.contains('on') || b.querySelector('i')).map(b => [b.dataset.strength, b.querySelector('i').textContent])), [['hard', 'Sailed last']]);
    assert.deepEqual(page.errors, []); assert.deepEqual(page.remote, []); await context.close();
  });
}

test('OSEA-20 nothing is chosen for the player: a double tap on "Open Sea" sails nowhere, and neither does a key held down; then the keyboard picks one', async () => {
  const { context, page } = await newPage(browser, 1, { width: 844, height: 390 }), now = () => page.evaluate(() => window.__game.flow.mode); await page.goto(base); await page.waitForFunction(() => window.__game);
  for (const at of [0.2, 0.5, 0.8]) { // wherever the second tap of a double tap lands
    await page.tap('#title [data-leg]'); await page.tap('#sailopen'); await page.waitForSelector('#strengths button'); const box = await page.evaluate(() => { const r = document.querySelector('#strengths').getBoundingClientRect(); return [r.left, r.width, r.top + r.height / 2]; });
    await page.touchscreen.tap(box[0] + box[1] * at, box[2]); await sleep(60); assert.equal(await now(), 'strength'); await page.tap('#strengthback'); await page.tap('#sailback');
  }
  await page.waitForSelector('#title:not([hidden])'); await page.focus('#title [data-leg]'); await page.keyboard.press('Enter'); await page.waitForFunction(() => window.__game.flow.mode === 'sail'); await sleep(100); await page.focus('#sailopen'); await page.keyboard.down('Enter'); await page.waitForFunction(() => window.__game.flow.mode === 'strength'); await sleep(500);
  for (let k = 0; k < 5; k++) { await page.keyboard.down('Enter'); await sleep(40); } assert.equal(await now(), 'strength', 'Enter is still held'); await page.keyboard.up('Enter'); await sleep(2000); assert.equal(await now(), 'strength', 'and it waits');
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await page.waitForFunction(() => window.__game.flow.mode === 'play'); assert.equal(await page.evaluate(() => window.__game.sim.strength), Object.keys(O.strengths)[1]);
  assert.deepEqual(page.errors, []); await context.close();
});

test('OSEA-20 a test run from the address asks for nothing: &strength=hard, and the first in the list without it', async () => {
  const { context, page } = await newPage(browser, 1, { width: 844, height: 390 });
  for (const [q, want] of [['&strength=hard', 'hard'], ['', Object.keys(O.strengths)[0]], ['&strength=none', Object.keys(O.strengths)[0]]]) { await page.goto(`${base}?opensea=1${q}`); await page.waitForFunction(() => window.__game); await page.tap('#title [data-leg]'); await page.waitForFunction(() => window.__game.flow.mode === 'play'); assert.deepEqual(await page.evaluate(() => [window.__game.sim.openSea, window.__game.sim.strength]), [true, want]); }
  await page.goto(`${base}?strength=hard`); await page.waitForFunction(() => window.__game); await page.tap('#title [data-leg]'); await page.tap('#sailopen'); await page.waitForFunction(() => window.__game.flow.mode === 'strength'); await context.close();
});

test('OSEA-21 with a single strength left in the data, "Open Sea" sails at once, and nothing names it', async () => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e))); // no worker: after a reload it would bring the file as it is
  const mode = m => page.waitForFunction(m => window.__game.flow.mode === m, m), named = () => page.evaluate(names => names.filter(n => new RegExp(`\\b${n}\\b`).test([...document.querySelectorAll('.screen:not([hidden])')].map(e => e.textContent).join(' '))), Object.values(O.strengths).map(s => s.name));
  await page.route('**/data/opensea.js', async r => { const was = await r.fetch(); await r.fulfill({ response: was, body: `${await was.text()}\nfor (const id of Object.keys(openSea.strengths)) if (id !== 'medium') delete openSea.strengths[id];\n` }); });
  await page.goto(base); await page.waitForFunction(() => window.__game); await page.tap('#title [data-leg]'); await page.tap('#sailopen'); await mode('play'); assert.equal(await page.evaluate(() => window.__game.sim.strength), 'medium');
  await page.tap('#pausebtn'); await mode('paused'); await page.reload(); await page.waitForFunction(() => window.__game); await page.tap('#title [data-leg]'); await page.waitForSelector('#kept:not([hidden])'); assert.match(await page.textContent('#keptline'), /^Open Sea · level/); assert.deepEqual(await named(), []);
  await page.tap('#keptgo'); await mode('paused'); await page.tap('#quit'); await page.waitForSelector('#over:not([hidden])', { timeout: 9000 }); assert.match(await page.textContent('#over'), /of the Open Sea · level/); assert.deepEqual(await named(), []);
  assert.deepEqual(errors, []); await context.close();
});
