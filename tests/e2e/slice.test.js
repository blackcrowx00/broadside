// Petrel's slice walk (Phase 2): one real run through the whole vertical slice
// in the preinstalled Chromium, sideways, at three phone sizes, with the
// iPhone's notch and home bar emulated as safe areas on both sides.
//   npm run test:e2e                (checks only)
//   SHOTS=1 npm run test:e2e        (also one screenshot per screen at 852 × 393,
//                                    deviceScaleFactor 2, into art/review/shots/slice-*.png)
// The walk: a minute of leg 1 with the autopilot (so the gold is real), the
// level-up picker, a chest reveal, the Storm Front banner and the Port Buoy
// arrow (pointing at each notch side), the port, the Shipwright, Cast Off, the
// same again after leg 2, Fort Barnacle's banner and hit-point bar, pause, and
// Victory with the results. The clock is moved on with the test hooks (as
// `npm run check:browser` does); the URL has no test options, so the run banks.
// On every screen:
// - no page or console errors;
// - every visible button is at least 44 × 44 px;
// - every visible text, icon, button, card, chip and bar sits inside the safe areas and on screen
//   (and the Port Buoy arrow, pointing at either notch side);
// - no text is cut off (each line of text inside its card, button or chip,
//   and inside anything that clips it) and no two texts overlap.
// The saves test: doubloons bank on a real run and survive a reload, the game
// and the bank load offline after the first visit, and a test run banks nothing.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { startServer } from '../../tools/serve.js';
import { newPage, fastForward } from '../../tools/browser-kit.js';

// Landscape safe-area insets in CSS px (left, right, top, bottom). The iPhone SE has no notch.
const PHONES = [
  { name: 'iPhone SE', width: 667, height: 375, dsf: 2, safe: [0, 0, 0, 0] },
  { name: 'iPhone 15', width: 852, height: 393, dsf: 2, safe: [59, 59, 0, 21], shots: true },
  { name: 'iPhone 15 Pro Max', width: 932, height: 430, dsf: 3, safe: [59, 59, 0, 21] },
];
const SHOTS = process.env.SHOTS === '1' ? new URL('../../art/review/shots/', import.meta.url) : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));

let server, browser, base;
before(async () => {
  server = await startServer(0);
  base = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });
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

// In the page: every visible button, icon and line of text under the `roots`,
// with what is wrong with each. Text is measured by its glyph boxes (a Range
// over its text), so text spilling out of its box or under another shows.
function inspect([roots, safe]) {
  const [sl, sr, st, sb] = safe, W = innerWidth, H = innerHeight, tol = 1;
  const out = [];
  const shown = e => {
    if (!e.getClientRects().length || e.closest('[hidden]')) return false;
    for (let a = e; a; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; }
    return true;
  };
  const name = e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''} "${e.textContent.trim().slice(0, 24)}"`;
  const inside = (r, b) => r.left >= b.left - tol && r.right <= b.right + tol && r.top >= b.top - tol && r.bottom <= b.bottom + tol;
  const safeBox = { left: sl, right: W - sr, top: st, bottom: H - sb };
  const FRAME = 'button, .card, .prize, .offer, #porttext, .banner, .chip, .badge, td, th, #bosshud';
  const BOXES = '.card, .prize, .offer, #porttext, .banner, .chip, .badge, .bar, table'; // cards, banners, chips and bars must sit inside the safe area too
  const texts = [];
  for (const root of roots.flatMap(sel => [...document.querySelectorAll(sel)])) {
    if (!shown(root)) continue;
    for (const e of [root, ...root.querySelectorAll('*')]) {
      if (!shown(e)) continue;
      const r = e.getBoundingClientRect();
      if (e.tagName === 'BUTTON' && (r.width < 44 - 0.01 || r.height < 44 - 0.01)) out.push(`${name(e)} is ${r.width.toFixed(0)} × ${r.height.toFixed(0)} px, under 44`);
      if ((e.tagName === 'BUTTON' || e.tagName === 'CANVAS' || e.matches(BOXES)) && !inside(r, safeBox)) out.push(`${name(e)} (${r.left.toFixed(0)}-${r.right.toFixed(0)} × ${r.top.toFixed(0)}-${r.bottom.toFixed(0)}) is outside the safe area (${sl}-${W - sr} × ${st}-${H - sb})`);
      // This element's own text: one glyph box per line.
      const nodes = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
      if (!nodes.length) continue;
      const rects = nodes.flatMap(n => { const rg = document.createRange(); rg.selectNodeContents(n); return [...rg.getClientRects()]; }).filter(x => x.width > 0.5);
      for (const tr of rects) {
        if (!inside(tr, safeBox)) out.push(`text ${name(e)} (${tr.left.toFixed(0)}-${tr.right.toFixed(0)} × ${tr.top.toFixed(0)}-${tr.bottom.toFixed(0)}) is outside the safe area or off screen`);
        const frame = e.closest(FRAME);
        if (frame) { const fr = frame.getBoundingClientRect(); if (!inside(tr, fr)) out.push(`text ${name(e)} spills out of ${name(frame)} (text ${tr.left.toFixed(0)}-${tr.right.toFixed(0)} × ${tr.top.toFixed(0)}-${tr.bottom.toFixed(0)}, box ${fr.left.toFixed(0)}-${fr.right.toFixed(0)} × ${fr.top.toFixed(0)}-${fr.bottom.toFixed(0)})`); }
        for (let a = e; a && a !== document.body; a = a.parentElement) {
          const cs = getComputedStyle(a);
          if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const cr = a.getBoundingClientRect(); if (!inside(tr, cr)) out.push(`text ${name(e)} is cut off by ${name(a)}`); }
        }
        texts.push({ e, r: tr });
      }
    }
  }
  // No two texts overlap (lines of the same element are fine).
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (ox > 2 && oy > 2) out.push(`text ${name(a.e)} overlaps ${name(b.e)} by ${ox.toFixed(0)} × ${oy.toFixed(0)} px`);
  }
  return { problems: [...new Set(out)], texts: texts.length };
}

// The Port Buoy arrow (STORM-8), worked out as web/js/render.js draws it: the
// sprite's box in CSS px, or null while the buoy is on screen.
async function arrowBox(page) {
  return page.evaluate(async () => {
    const { buoyArrow } = await import('./js/hud.js');
    const { pixelScale } = await import('./js/view.js');
    const PORT = await import('./art/sprites/port.js');
    const s = window.__game.sim, d = s.data, p = s.ship, dpr = devicePixelRatio;
    const v = pixelScale(innerWidth, innerHeight, dpr, d.view.refW, d.view.refH), scale = v.scale, k = dpr / scale;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;padding:var(--safe-t) var(--safe-r) var(--safe-b) var(--safe-l)';
    document.body.append(probe);
    const cs = getComputedStyle(probe), safe = [cs.paddingLeft, cs.paddingRight, cs.paddingTop, cs.paddingBottom].map(x => parseFloat(x) || 0);
    probe.remove();
    const camX = Math.round(p.x - v.bufW / 2), camY = Math.round(p.y - v.bufH / 2);
    const a = buoyArrow({ w: v.devW / scale, h: v.devH / scale, cx: p.x - camX, cy: p.y - camY, bx: s.storm.bx - camX, by: s.storm.by - camY, safe: safe.map(x => x * k), inset: d.hud.buoyArrowInsetPx * k });
    if (!a.show) return null;
    const ar = PORT.portArrow;
    const toCss = g => g / k;
    return { left: toCss(a.x - ar.anchor[0]), right: toCss(a.x - ar.anchor[0] + ar.w), top: toCss(a.y - ar.anchor[1]), bottom: toCss(a.y - ar.anchor[1] + ar.h), angle: a.angle };
  });
}

const mode = page => page.evaluate(() => [window.__game.flow.mode, window.__game.sim.mode]);
// A level-up or a chest that came up on its own while the walk moved on: close it.
async function settle(page, until) {
  for (let k = 0; k < 80; k++) {
    const [f] = await mode(page);
    if (until.includes(f)) return f;
    if (f === 'levelUp') { await sleep(450); await page.tap('#skip').catch(() => {}); }
    else if (f === 'chest') await page.tap('#chest h2').catch(() => {});
    else await sleep(100);
  }
  return (await mode(page))[0];
}
const toLegEnd = page => page.evaluate(() => { const s = window.__game.sim; s.god = true; s.legTick = Math.round(s.data.leg.durationSec * s.data.sim.tickHz) - 2; });

for (const phone of PHONES) {
  test(`slice walk, ${phone.name} ${phone.width} × ${phone.height} sideways: every screen fits, 44 px taps, safe areas, no cut-off text, no errors`, async () => {
    const { context, page } = await open(phone, '?seed=1000');
    const problems = [];
    const look = async (where, roots, shot) => {
      const r = await page.evaluate(inspect, [roots, phone.safe]);
      if (!r.texts) problems.push(`${where}: no text shown`);
      for (const x of r.problems) problems.push(`${phone.name}, ${where}: ${x}`);
      if (page.errors.length) problems.push(`${phone.name}, ${where}: page errors: ${page.errors.splice(0).join(' | ')}`);
      if (shot && phone.shots && SHOTS) await page.screenshot({ path: new URL(`slice-${shot}.png`, SHOTS).pathname });
    };
    const HUD = ['#hud', '#pausebtn'];
    await page.evaluate(() => localStorage.clear());
    await page.waitForSelector('#title:not([hidden])');
    await page.tap('[data-leg="1"]');
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    // A minute of real play with the autopilot: real gold, real level-ups (it picks its cards).
    await page.evaluate(() => { window.__game.sim.god = true; });
    await fastForward(page, 60 * 60);
    await settle(page, ['play']);
    await sleep(300);
    await look('at sea (HUD)', HUD);

    // The level-up picker.
    await page.evaluate(async () => { const { dropGem } = await import('./engine/sim.js'); const s = window.__game.sim; dropGem(s, s.ship.x, s.ship.y, s.ship.xpNext - s.ship.xp); });
    await page.waitForSelector('#levelup:not([hidden])');
    await sleep(450); // LVL-1's input lock
    await look('level-up picker', ['#levelup'], 'picker');
    await page.tap('#levelup .card[data-card="0"]');

    // The chest reveal.
    await settle(page, ['play']);
    await page.evaluate(async () => { const { dropChest } = await import('./engine/sim.js'); const s = window.__game.sim; dropChest(s, s.ship.x, s.ship.y); });
    await page.waitForSelector('#chest:not([hidden])');
    await look('chest reveal', ['#chest'], 'chest');
    await page.tap('#chest h2');

    for (const leg of [1, 2]) {
      // The Storm Front: the banner over the HUD, and the Port Buoy arrow inside the safe areas on both notch sides.
      await settle(page, ['play']);
      await toLegEnd(page);
      await page.waitForSelector('#legend:not([hidden])');
      await look(`leg ${leg} Storm Front banner and HUD`, ['#legend', ...HUD]);
      for (const side of [-1, 1]) {
        if (await settle(page, ['play']) !== 'play') break;
        // Put the buoy far off to one side (the ship sails 300 px the other way), then read the arrow.
        await page.evaluate(dir => { const s = window.__game.sim; s.ship.x = s.storm.bx - dir * 300; s.ship.y = s.storm.by + 20; }, side);
        await sleep(150);
        const a = await arrowBox(page);
        if (!a) { problems.push(`${phone.name}, leg ${leg} storm: no buoy arrow with the buoy 300 px ${side < 0 ? 'left' : 'right'}`); continue; }
        const [sl, sr, st, sb] = phone.safe;
        if (a.left < sl - 0.5 || a.right > phone.width - sr + 0.5 || a.top < st - 0.5 || a.bottom > phone.height - sb + 0.5)
          problems.push(`${phone.name}, leg ${leg} storm: the buoy arrow (${a.left.toFixed(0)}-${a.right.toFixed(0)} × ${a.top.toFixed(0)}-${a.bottom.toFixed(0)}) is outside the safe area`);
        if (side > 0 && leg === 1) { await sleep(150); if (phone.shots && SHOTS) await page.screenshot({ path: new URL('slice-storm.png', SHOTS).pathname }); }
      }
      // The port.
      await settle(page, ['play']);
      await page.evaluate(() => { const s = window.__game.sim; s.ship.hull = Math.min(s.ship.hull, 50); s.ship.gold = Math.max(s.ship.gold, 300); s.ship.x = s.storm.bx; s.ship.y = s.storm.by; });
      assert.equal(await settle(page, ['port']), 'port', `${phone.name}: reaching the buoy after leg ${leg} goes to port`);
      await look(`port after leg ${leg}`, ['#port'], leg === 1 ? 'port' : null);
      // The Shipwright.
      await page.tap('#shipwright');
      await page.waitForSelector('#shop:not([hidden])');
      await look(`Shipwright after leg ${leg}`, ['#shop'], leg === 1 ? 'shipwright' : null);
      await page.tap('#offers .offer:nth-child(1) .lock');
      await look(`Shipwright after leg ${leg}, an offer locked`, ['#shop']);
      await page.tap('#shopback');
      await page.tap('#castoff');
      await page.waitForFunction(l => window.__game.flow.mode !== 'port' && window.__game.sim.leg === l + 1, leg);
    }

    // Fort Barnacle: the banner and the hit-point bar.
    await settle(page, ['play']);
    await toLegEnd(page);
    await page.waitForSelector('#legend:not([hidden])');
    await page.waitForSelector('#bosshud:not([hidden])');
    await look('Fort Barnacle banner and boss bar', ['#legend', ...HUD], 'boss');
    // Pause during the boss fight.
    await settle(page, ['play']);
    await page.tap('#pausebtn');
    await page.waitForSelector('#pause:not([hidden])');
    await look('pause', ['#pause'], 'pause');
    await page.tap('#continue');
    await settle(page, ['play']);
    await sleep(3200); // the banner has gone: the boss bar on its own
    await settle(page, ['play']);
    await look('boss bar', HUD);

    // Victory and the results.
    await page.evaluate(async () => { const { bossIndex } = await import('./engine/sim.js'); const s = window.__game.sim; s.foes.hp[bossIndex(s)] = 0; });
    assert.equal(await settle(page, ['over']), 'over', `${phone.name}: sinking the boss ends the run`);
    await page.waitForSelector('#over:not([hidden])');
    await sleep(200);
    await look('Victory and results', ['#over'], 'victory');
    assert.equal(await page.textContent('#overtitle'), 'Victory!');

    assert.deepEqual(page.remote, [], 'no requests off the local server');
    assert.deepEqual(problems, [], `${problems.length} problem(s):\n${problems.join('\n')}`);
    await context.close();
  });
}

test('saves: doubloons bank on a real run, survive a reload and load offline; a test run banks nothing (META-1, META-6, RUN-8)', async () => {
  const phone = PHONES[1];
  const { context, page } = await open(phone, '?seed=4242');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.evaluate(() => localStorage.clear());
  await page.reload(); // now the service worker controls the page
  await page.waitForSelector('#title:not([hidden])');
  // A real run: 200 s of leg 1 with the autopilot for real gold, then quit (RUN-8 banks a quit too).
  await page.tap('[data-leg="1"]');
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await page.evaluate(() => { window.__game.sim.god = true; });
  await fastForward(page, 200 * 60);
  await settle(page, ['play']);
  const earned = await page.evaluate(() => window.__game.sim.goldEarned);
  await page.tap('#pausebtn');
  await page.tap('#quit');
  await page.waitForSelector('#over:not([hidden])');
  const per = await page.evaluate(() => window.__game.sim.data.meta.goldPerDoubloon);
  const want = Math.floor(earned / per);
  const got = await page.evaluate(() => ({ coins: document.getElementById('overcoins').textContent, saved: JSON.parse(localStorage.getItem(window.__game.sim.data.save.key)) }));
  assert.ok(earned > 0 && want > 0, `the run earned gold at sea (${earned})`);
  assert.equal(got.saved.doubloons, want, `banked floor(${earned} ÷ ${per}) = ${want}: ${JSON.stringify(got.saved)}`);
  assert.ok(got.coins.includes(`+${want}`), `the results show +${want}: "${got.coins}"`);
  await page.tap('#over [data-again]');
  assert.ok((await page.textContent('#bank')).includes(`${want} doubloons`), 'the title shows the bank');
  await page.reload();
  await page.waitForSelector('#title:not([hidden])');
  assert.ok((await page.textContent('#bank')).includes(`${want} doubloons`), 'still banked after a reload');
  // Offline after the first visit: the page, the bank and a run.
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('#title:not([hidden])', { timeout: 5000 });
  assert.ok((await page.textContent('#bank')).includes(`${want} doubloons`), 'the bank shows offline');
  await page.tap('[data-leg="1"]');
  await sleep(1200);
  assert.ok(await page.evaluate(() => window.__game.sim.tick) > 30, 'a run plays offline');
  await context.setOffline(false);
  // A test run (?god=1) earns gold but banks nothing.
  await page.goto(`${base}?seed=4242&god=1`);
  await page.tap('[data-leg="1"]');
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await fastForward(page, 200 * 60);
  await settle(page, ['play']);
  await page.tap('#pausebtn');
  await page.tap('#quit');
  await page.waitForSelector('#over:not([hidden])');
  const t = await page.evaluate(() => ({ coins: document.getElementById('overcoins').textContent, saved: JSON.parse(localStorage.getItem(window.__game.sim.data.save.key)), earned: window.__game.sim.goldEarned }));
  assert.ok(t.earned > 0, 'the test run earned gold');
  assert.ok(t.coins.includes('test run, not banked'), `"${t.coins}"`);
  assert.equal(t.saved.doubloons, want, 'the bank is unchanged');
  assert.deepEqual(page.errors, [], 'no page or console errors');
  await context.close();
});
