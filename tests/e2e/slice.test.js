// Petrel's slice walk (Phase 2): one real run through the whole vertical slice
// in the preinstalled Chromium, sideways, at three phone sizes, with the
// iPhone's notch and home bar emulated as safe areas on both sides.
//   npm run test:e2e                (checks only)
//   SHOTS=1 npm run test:e2e        (also one screenshot per screen at 852 × 393,
//                                    deviceScaleFactor 2, into art/review/shots/slice-*.png, tavern-*.png and shipyard-*.png)
// The walk: a minute of leg 1 with the autopilot (so the gold is real), the
// level-up picker, a chest reveal, the Storm Front banner and the Port Buoy
// arrow (pointing at each notch side), the port, the Shipwright, the tavern (its
// menu, High Tide, the Wheel, the Free Upgrade cards, a game greyed out), Cast Off, the
// same again after leg 2, Fort Barnacle's banner and hit-point bar, pause, and
// Victory with the results; the Shipyard from the title and the results; and the Ships screen. The clock is moved on with the test hooks (as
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
import { DATA } from '../../web/data/index.js';
import { topXp } from '../../web/engine/captain.js';
import { startServer } from '../../tools/serve.js';
import { newPage, fastForward, openPortList } from '../../tools/browser-kit.js';
import { setSail } from '../../tools/set-sail.js';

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
  const FRAME = 'button, li, .upgrade, .seacard, .card, .prize, .offer, #porttext, .banner, .chip, .badge, td, th, #bosshud';
  const BOXES = 'li, .upgrade, .pip, .seacard, input, .card, .prize, .offer, #porttext, .banner, .chip, .badge, .bar, table'; // cards, banners, chips and bars must sit inside the safe area too
  const texts = [];
  for (const root of roots.flatMap(sel => [...document.querySelectorAll(sel)])) {
    if (!shown(root)) continue;
    for (const e of [root, ...root.querySelectorAll('*')]) {
      if (!shown(e)) continue;
      const r = e.getBoundingClientRect();
      if (e.tagName === 'BUTTON' && (r.width < 44 - 0.01 || r.height < 44 - 0.01)) out.push(`${name(e)} is ${r.width.toFixed(0)} × ${r.height.toFixed(0)} px, under 44`);
      if (e.tagName === 'INPUT' && r.height < 44 - 0.01) out.push(`the slider is ${r.height.toFixed(0)} px high, under 44`);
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
    const { seaScale } = await import('./js/view.js');
    const PORT = await import('./art/sprites/port.js');
    const s = window.__game.sim, d = s.data, p = s.ship, dpr = devicePixelRatio;
    const v = seaScale(innerWidth, innerHeight, dpr, d.view, d.spawn.ringMarginPx), scale = v.scale, k = dpr / scale;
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

// The upgrades are a row to swipe along (META-9): each is brought into view and looked at with the rest of the screen.
const yardLook = (page, lookAt) => async (where, roots, shot) => {
  if (roots[0] !== '#shipyard') { await lookAt(where, roots, shot); return; }
  const cards = await page.$$eval('#yardcards .upgrade', cs => cs.length);
  assert.equal(cards, Object.keys(DATA.meta.shipyard).length);
  for (let n = 1; n <= cards; n++) {
    const at = `#yardcards .upgrade:nth-child(${n})`;
    await page.$eval(at, e => e.scrollIntoView({ block: 'nearest', inline: 'center' }));
    await lookAt(`${where}, card ${n}`, ['#shipyard header', '#shipyard .yardfoot', at], n === 1 ? shot : undefined);
  }
  await page.$eval('#yardcards', e => { e.scrollLeft = 0; });
};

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
// The tavern, from the port and back to it (TAV, HT and WHL rules). `look` checks each screen.
// The deck and the tavern stream are set so the walk sees every screen.
async function walkTavern(page, look) {
  const LOCK = 450; // a screen ignores taps for its first 0.4 s
  const flow = () => page.evaluate(() => window.__game.flow.mode);
  const gold = () => page.evaluate(() => window.__game.sim.ship.gold);
  const rig = slice => page.evaluate(async id => {
    const { randInt } = await import('./engine/rng.js');
    const s = window.__game.sim, all = s.data.wheel.slices, k = all.findIndex(x => x.id === id), from = all.slice(0, k).reduce((a, x) => a + x.weight, 0);
    for (let seed = 1; ; seed++) { const v = randInt({ s: seed }, all.reduce((a, x) => a + x.weight, 0)); if (v >= from && v < from + all[k].weight) { s.rng.tavern.s = seed; return; } }
  }, slice);
  const stake = async deck => {
    await page.tap('#tavgames .game:nth-child(1)');
    await page.waitForSelector('#tide:not([hidden])');
    await sleep(LOCK);
    if (!deck.length) return;
    await page.tap('#tidemore');
    // The first card is set before the stake, so the buttons are drawn for it: with a 1 or a 10 up, one of them is off (HT-3).
    await page.evaluate(async first => {
      const { randInt } = await import('./engine/rng.js'), s = window.__game.sim, top = s.data.highTide.topCard;
      for (let seed = 1; ; seed++) {
        const r = { s: seed }, deck = Array.from({ length: top }, (_, i) => i + 1);
        for (let i = top - 1; i > 0; i--) { const j = randInt(r, i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
        if (deck[0] === first) { s.rng.tavern.s = seed; return; }
      }
    }, deck[0]);
    await page.tap('#tideplace');
    assert.equal(await page.evaluate(() => window.__game.sim.tavern.high.deck[0]), deck[0]);
    await page.evaluate(d => { const h = window.__game.sim.tavern.high; h.deck = [...d, ...h.deck.filter(v => !d.includes(v))]; }, deck);
    await sleep(LOCK);
  };
  await page.tap('#tavern');
  await page.waitForSelector('#tavernmenu:not([hidden])');
  await look('tavern menu', ['#tavernmenu'], 'tavern-menu');
  // High Tide: the odds before the stake, a right guess, a loss.
  const before = await gold();
  await stake([]);
  await page.focus('#tiderange');
  await page.keyboard.press('End'); // the slider stops at the 20% limit
  assert.equal(await page.textContent('#tidestake'), `Stake ${Math.floor(before * 0.2)} gold`);
  await look('High Tide stake, at the limit', ['#tide']);
  await page.fill('#tiderange', '19');
  await look('High Tide stake', ['#tide'], 'tavern-high-tide-stake');
  await page.tap('#tideback');
  await sleep(LOCK);
  await stake([4, 8, 5, 6, 3]);
  assert.equal(await gold(), before - 6, 'the stake is taken: the lowest, plus one');
  for (const [k, side] of ['higher', 'lower', 'higher'].entries()) { await page.tap(`#tide${side}`); await sleep(LOCK); await look(`High Tide after ${k + 1} right`, ['#tide'], k === 1 ? 'tavern-high-tide-play' : null); }
  await page.tap('#tidehigher'); // the 3: lost
  await sleep(LOCK);
  assert.match(await page.textContent('#tidepot'), /pot is lost/);
  await look('High Tide lost', ['#tide'], 'tavern-high-tide-lost');
  await page.tap('#tideback');
  await sleep(LOCK);
  // The Wheel: the odds, the spin, a Free Upgrade; Leave keeps its cards waiting.
  await page.tap('#tavgames .game:nth-child(2)');
  await page.waitForSelector('#wheel:not([hidden])');
  await look('the Wheel', ['#wheel'], 'tavern-wheel');
  await sleep(LOCK);
  await rig('freeUpgrade');
  await page.tap('#wheelspin');
  await sleep(300);
  await look('the Wheel turning', ['#wheel']);
  await page.waitForSelector('#wheelcards:not([hidden])', { timeout: 8000 });
  await look('the Wheel stopped', ['#wheel'], 'tavern-wheel-won');
  await sleep(LOCK);
  await page.tap('#wheelcards');
  await page.waitForSelector('#wheelpick:not([hidden])');
  await look('Free Upgrade cards', ['#wheelpick'], 'tavern-free-upgrade');
  await page.tap('#wheelpick [data-tavleave]');
  await page.waitForSelector('#port:not([hidden])');
  await look('port with a Free Upgrade waiting', ['#port']);
  await page.tap('#shipwright');
  await page.waitForSelector('#shop:not([hidden])');
  await look('Shipwright with a Free Upgrade waiting', ['#shop']);
  await page.tap('#shopback');
  await page.tap('#tavern');
  await sleep(LOCK);
  await page.tap('#wheelpickcards .card:nth-child(1)');
  await page.waitForSelector('#tavernmenu:not([hidden])');
  await look('tavern menu, the spin used', ['#tavernmenu'], 'tavern-menu-used');
  assert.ok(await page.isDisabled('#tavgames .game:nth-child(2)'), 'one spin a port');
  // Leave during a play cashes out, and the port says so.
  await stake([4, 8]);
  await page.tap('#tidehigher');
  await sleep(LOCK);
  const mid = await gold();
  await page.tap('#tideleave');
  await page.waitForSelector('#port:not([hidden])');
  assert.equal(await flow(), 'port');
  const paid = (await gold()) - mid;
  assert.ok(paid === 9 || paid === 10, `leaving cashes out the 9.24 pot (${paid})`);
  assert.match(await page.textContent('#porttext'), new RegExp(`cashed out ${paid} gold`));
  await look('port after leaving High Tide', ['#port']);
}
// A save (META-7) of a captain at the top level, so nothing is locked, sailing the Sloop.
const TOP = topXp(DATA);
const BANK = { version: 3, captainXp: TOP, doubloons: 0, ranks: {}, hulls: ['junkyardRaft', 'sloop'], hull: 'sloop', paint: { sail: 'canvas', trim: 'blue' }, paid: { ranks: {}, hulls: {} } };
// The Shipyard, from the title (META-3, META-4, META-6): nothing banked, some
// ranks, every rank, and a save that fails.
async function walkShipyard(page, lookAt) {
  const look = yardLook(page, lookAt);
  const LOCK = 450; // a screen ignores taps for its first 0.4 s
  const put = v => page.evaluate(x => localStorage.setItem('broadside.save', JSON.stringify(x)), { ...BANK, ...v });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')));
  const buy = n => `#yardcards .upgrade:nth-child(${n}) .buy`;
  const enter = async () => { await page.tap('#title [data-yard]'); await page.waitForSelector('#shipyard:not([hidden])'); await sleep(LOCK); };
  const leave = async () => { await page.tap('#yardback'); await page.waitForSelector('#title:not([hidden])'); };
  await look('title', ['#title'], 'shipyard-title');
  await enter();
  assert.equal(await page.$$eval('#yardcards .buy', b => b.filter(x => x.disabled && /^Need \d+ more$/.test(x.textContent)).length), Object.keys(DATA.meta.shipyard).length, 'nothing banked: each Buy says how many more');
  await look('Shipyard, nothing banked', ['#shipyard'], 'shipyard-empty');
  await leave();
  await put({ doubloons: 214, ranks: { hullPlanks: 2, longGlass: 3 } });
  await enter();
  await look('Shipyard', ['#shipyard'], 'shipyard');
  await page.tap(buy(2));
  assert.deepEqual(await saved(), { ...BANK, doubloons: 164, ranks: { hullPlanks: 2, longGlass: 3, gunCrew: 1 }, paid: { ranks: { hullPlanks: [40, 60], longGlass: [30, 45, 60], gunCrew: [50] }, hulls: {} } }, 'saved at once, with what was paid (META-7)');
  await look('Shipyard after a buy', ['#shipyard'], 'shipyard-bought');
  await sleep(LOCK);
  assert.doesNotMatch(await page.textContent('#shipyard'), /refund/i, 'META-4 no refunds');
  // Storage full: nothing changes, and the screen says so.
  await page.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('QuotaExceededError'); }; });
  await page.tap(buy(1));
  assert.match(await page.textContent('#yardmsg'), /Couldn't save.*full or blocked/);
  assert.equal(await page.textContent('#yardbank'), '164 doubloons to spend');
  await look('Shipyard, the save failed', ['#shipyard'], 'shipyard-not-saved');
  await page.evaluate(() => { Storage.prototype.setItem = window.__set; });
  await leave();
  assert.match(await page.textContent('#bank'), /^164 doubloons banked$/);
  // The longest words: every rank owned, and a big bank.
  await put({ doubloons: 98765, ranks: Object.fromEntries(Object.entries(DATA.meta.shipyard).map(([id, u]) => [id, u.maxRanks])) });
  await enter();
  assert.equal(await page.$$eval('#yardcards .buy', b => b.filter(x => x.disabled && x.textContent === 'Max rank').length), Object.keys(DATA.meta.shipyard).length);
  await look('Shipyard, every rank', ['#shipyard'], 'shipyard-max');
  await leave();
  await put({ doubloons: 30, ranks: { spareCharts: 1, hullPlanks: 1 } });
  await enter();
  await leave();
}
// Captain levels: an old save's fresh start (CPT-8), a new captain's locks (CPT-4), and the Voyage log (CPT-7) at both ends.
async function walkCaptain(page, look) {
  const open = async v => { await page.evaluate(x => localStorage.setItem('broadside.save', JSON.stringify(x)), v); await page.reload(); await page.waitForSelector('#title:not([hidden])'); };
  const buys = id => page.$$eval(`#${id} .buy`, b => b.map(x => x.textContent));
  await open({ version: 2, doubloons: 640, ranks: { gunCrew: 5 }, hulls: ['sloop', 'frigate'], hull: 'frigate', paint: { sail: 'royal', trim: 'gold' } });
  assert.match(await page.textContent('#titleline'), /fresh/);
  assert.deepEqual([await page.textContent('#bank'), await page.getAttribute('#titleship', 'aria-label')], ['640 doubloons banked', 'Junkyard Raft, royal sails, gold trim, gold flag']);
  await look('title, the fresh start', ['#title']);
  await page.tap('#title [data-ships]'); await sleep(450);
  assert.deepEqual(await buys('hullcards'), ['Picked', 2, 3, 5, 7, 9, 11, 14, 18].map(L => (L === 'Picked' ? L : `Opens at level ${L}`)));
  await look('Ships, a new captain', ['#ships header', '#shipsmsg', '#hullcards .hullcard:nth-child(1)', '#hullcards .hullcard:nth-child(2)']);
  await page.tap('#shipsparts'); await page.waitForSelector('#fittings:not([hidden])'); await sleep(450);
  assert.deepEqual(await page.$$eval('#partcards .buy', b => b.map(x => [x.textContent, x.disabled])), Array(3).fill(['Opens at level 10', true]));
  await look('Fittings, a new captain', ['#fittings']);
  await page.tap('#partsback'); await page.waitForSelector('#ships:not([hidden])'); await sleep(450);
  await page.tap('[data-paint="sail:storm"]'); await sleep(450); // the first thing saved: the news on the title has done its work
  await page.tap('#shipsback'); await page.waitForSelector('#title:not([hidden])');
  assert.match(await page.textContent('#titleline'), /^Three legs or the Open Sea/);
  await page.tap('#version'); await page.waitForSelector('#playtest:not([hidden])'); await look('Playtest', ['#playtest']);
  await page.tap('#testback'); await page.waitForSelector('#title:not([hidden])');
  await page.tap('#title [data-yard]'); await sleep(450);
  assert.equal((await buys('yardcards')).filter(x => x === 'Opens at level 6').length, 3);
  await yardLook(page, look)('Shipyard, a new captain', ['#shipyard']);
  await page.tap('#yardback'); await page.waitForSelector('#title:not([hidden])');
  for (const [xp, words] of [[0, 'Level 1 · Castaway'], [7600, 'Level 18 · Admiral of the Fleet'], [TOP, 'Level 20 · Pirate Legend']]) {
    await open({ ...BANK, captainXp: xp });
    assert.equal(await page.textContent('#titlerank'), words);
    await look(`title, ${words}`, ['#title']);
    await page.tap('#rankbtn'); await page.waitForSelector('#voyage:not([hidden])');
    const r = await page.evaluate(() => { const l = document.getElementById('voyagelog').getBoundingClientRect(), h = document.querySelector('#voyagelog .here').getBoundingClientRect(); return [document.querySelectorAll('#voyagelog li').length, h.top >= l.top - 3 && h.bottom <= l.bottom + 3]; });
    assert.deepEqual(r, [20, true], 'every level, opened at your own');
    await look(`Voyage log, ${words}`, ['#voyage header', '#voyage .standing']);
    await page.tap('#voyageback'); await page.waitForSelector('#title:not([hidden])');
  }
  await open(BANK);
}
// The Ships screen, from the title and the Shipyard (HULL-1, HULL-2, LOOK-3): too few
// doubloons, the confirm step, a buy, a pick, paint, a save that fails, and every ship owned.
async function walkShips(page, lookAt) {
  // Every look at the Ships screen also checks that nothing in a ship's card spills out of it.
  // The cards are a row to swipe along (HULL-8): each is brought into view and looked at with the rest of the screen.
  const look = async (where, roots) => {
    if (roots[0] !== '#ships') { await lookAt(where, roots); return; }
    const cards = await page.$$eval('#hullcards .hullcard', cs => cs.length);
    assert.equal(cards, Object.keys(DATA.hulls).length);
    for (let n = 1; n <= cards; n++) {
      const at = `#hullcards .hullcard:nth-child(${n})`;
      await page.$eval(at, e => e.scrollIntoView({ block: 'nearest', inline: 'center' }));
      await lookAt(`${where}, card ${n}`, ['#ships header', '#shipsmsg', '#sailpaint', '#trimpaint', '#shipsask', at]);
    }
    // The badges' flags and patterns are further down (BDG-3): scrolled to, all of the paint is in view at once.
    if (await page.isVisible('#paints')) {
      await page.$eval('#ships', e => { e.scrollTop = e.scrollHeight; });
      await lookAt(`${where}, badges`, ['#paints', '#badgehint']);
      await page.$eval('#ships', e => { e.scrollTop = 0; });
    }
    const out = await page.$$eval('#hullcards .hullcard', cs => cs.flatMap(c => [...c.children].filter(e => e.offsetParent && e.getBoundingClientRect().bottom > c.getBoundingClientRect().bottom - 3).map(e => e.textContent)));
    assert.deepEqual(out, [], `${where}: spills out of its card`);
  };
  const LOCK = 450;
  const put = v => page.evaluate(x => localStorage.setItem('broadside.save', JSON.stringify(x)), v);
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')));
  const btn = id => `#hullcards .hullcard:has([data-hull="${id}"]) .buy`;
  const enter = async () => { await page.tap('#title [data-ships]'); await page.waitForSelector('#ships:not([hidden])'); await sleep(LOCK); };
  const leave = async () => { await page.tap('#shipsback'); await page.waitForSelector('#title:not([hidden])'); };
  await put({ ...BANK, doubloons: 0 });
  await enter();
  assert.deepEqual(await page.$$eval('#hullcards .buy', b => b.map(x => [x.textContent, x.disabled])), Object.values(DATA.hulls).map(h => (h.needsWins ? ['Beat the boss first', true] : h.price ? [`Need ${h.price} more`, true] : h.name === 'Sloop' ? ['Picked', true] : ['Pick', false])));
  await look('Ships, nothing banked', ['#ships']);
  await leave();
  await put({ ...BANK, doubloons: 12360, ranks: { hullPlanks: 1 } });
  await enter();
  await look('Ships', ['#ships']);
  await page.tap(btn('frigate'));
  assert.equal((await saved()).doubloons, 12360, 'buying asks first');
  await look('Ships, the confirm step', ['#ships']);
  await sleep(LOCK);
  await page.tap('#shipsno');
  await sleep(LOCK);
  await page.tap(btn('frigate'));
  await sleep(LOCK);
  await page.tap('#shipsyes');
  const want = { ...BANK, doubloons: 12010, ranks: { hullPlanks: 1 }, hulls: ['junkyardRaft', 'sloop', 'frigate'], hull: 'frigate', paid: { ranks: { hullPlanks: [40] }, hulls: { frigate: 350 } } };
  assert.deepEqual(await saved(), want, 'bought, picked and saved at once');
  await look('Ships after a buy', ['#ships']);
  await sleep(LOCK);
  await page.tap('[data-paint="sail:sunflower"]');
  await sleep(LOCK);
  await page.tap('[data-paint="trim:violet"]');
  assert.deepEqual(await saved(), { ...want, paint: { sail: 'sunflower', trim: 'violet' } });
  await sleep(LOCK); // the tapped button is drawn 2 px lower until the press ends
  await look('Ships, painted', ['#ships']);
  await page.tap(btn('sloop'));
  assert.equal((await saved()).hull, 'sloop');
  await look('Ships after a pick', ['#ships']);
  await sleep(LOCK);
  // Storage full: nothing changes, and the screen says so.
  await page.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('QuotaExceededError'); }; });
  await page.tap(btn('brigantine'));
  await sleep(LOCK);
  await page.tap('#shipsyes');
  assert.match(await page.textContent('#shipsmsg'), /Couldn't save.*full or blocked/);
  assert.equal(await page.textContent('#shipsbank'), '12010 doubloons to spend');
  await look('Ships, the save failed', ['#ships']);
  await page.evaluate(() => { Storage.prototype.setItem = window.__set; });
  await leave();
  await look('title with a painted ship', ['#title']);
  // From the Shipyard, and back to it; every ship owned.
  await put({ ...BANK, doubloons: 98765, hulls: ['sloop', 'brigantine', 'frigate'], hull: 'brigantine' });
  await page.tap('#title [data-yard]');
  await sleep(LOCK);
  await page.tap('#shipyard [data-ships]');
  await page.waitForSelector('#ships:not([hidden])');
  assert.deepEqual(await page.$$eval('#hullcards .buy', b => b.map(x => x.textContent)), Object.entries(DATA.hulls).map(([id, h]) => (id === 'brigantine' ? 'Picked' : ['junkyardRaft', 'sloop', 'frigate'].includes(id) ? 'Pick' : h.needsWins ? 'Beat the boss first' : `Buy for ${h.price}`)));
  await look('Ships, three owned', ['#ships']);
  // Every ship at the top level, one level short of it, and too poor for the next: the longest words of all (SHIP-1).
  const all = Object.keys(DATA.hulls), costs = DATA.hullLevels.costs;
  for (const n of [5, 4, 0]) {
    await put({ ...BANK, doubloons: n === 4 ? 98765 : 0, hulls: all, hull: 'bombKetch', ...(n ? { hullLevels: Object.fromEntries(all.map(id => [id, costs.slice(0, n)])) } : {}) });
    await page.tap('#shipsback'); await sleep(LOCK); await page.tap('#shipyard [data-ships]'); await sleep(LOCK);
    assert.deepEqual(await page.$$eval('#hullcards .level > :first-child', b => b.map(x => x.textContent)), all.map(() => ({ 5: 'Top level', 4: 'Level 5: 300', 0: 'Need 60 more' })[n]));
    const inView = await page.evaluate(() => { const r = document.querySelector('.hullcard.on').getBoundingClientRect(), w = document.getElementById('hullcards').getBoundingClientRect(); return r.left >= w.left - 1 && r.right <= w.right + 1; });
    assert.ok(inView, 'HULL-8 the picked ship is in view when the screen opens');
    await look(`Ships, all at level ${n}`, ['#ships']);
    if (n === 4) {
      await page.tap('#hullcards .hullcard:has([data-hull="bombKetch"]) .level');
      assert.deepEqual([(await saved()).hullLevels.bombKetch, (await saved()).doubloons], [costs, 98465], 'SHIP-1 bought and saved at once');
      await look('Ships, a level bought', ['#ships']);
    }
  }
  // Fittings (FIT rules), from the Ships screen: nothing banked enough, a buy, all owned, a full pair of slots, a failed save.
  const partBtn = n => `#partcards .part:nth-child(${n}) .buy`, parts = async () => { await page.tap('#shipsparts'); await page.waitForSelector('#fittings:not([hidden])'); await sleep(LOCK); };
  const noParts = async () => { await page.tap('#partsback'); await page.waitForSelector('#ships:not([hidden])'); await sleep(LOCK); };
  const kept = await saved();
  await put({ ...kept, doubloons: 160 });
  await parts(); await look('Fittings, one to buy', ['#fittings']);
  await page.tap(partBtn(1)); await sleep(LOCK);
  assert.deepEqual((await saved()).fittings, { paid: { ramBow: 150 }, on: ['ramBow'] });
  assert.deepEqual(await page.$$eval('#partcards .buy', b => b.map(x => [x.textContent, x.disabled])), [['Take off', false], ['Need 140 more', true], ['Need 140 more', true]]);
  await look('Fittings, one bought', ['#fittings']);
  await noParts();
  await put({ ...kept, doubloons: 12000, fittings: { paid: { ramBow: 150, copperBottom: 150, extraSails: 150 }, on: ['ramBow', 'extraSails'] } });
  await parts();
  assert.deepEqual(await page.$$eval('#partcards .buy', b => b.map(x => [x.textContent, x.disabled])), [['Take off', false], ['Slots full', true], ['Take off', false]]);
  await look('Fittings, both slots used', ['#fittings']);
  await page.evaluate(() => { Storage.prototype.realSet = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full'); }; });
  await page.tap(partBtn(1)); await sleep(LOCK);
  assert.match(await page.textContent('#partsmsg'), /Couldn't save.*full or blocked/);
  await look('Fittings, the save failed', ['#fittings']);
  await page.evaluate(() => { Storage.prototype.setItem = Storage.prototype.realSet; });
  await noParts();
  await page.tap('#shipsback');
  await page.waitForSelector('#shipyard:not([hidden])');
  await page.tap('#yardback');
  await page.waitForSelector('#title:not([hidden])');
  await put({ ...BANK, doubloons: 30, ranks: { spareCharts: 1, hullPlanks: 1 } }); // the run below: the Sloop, as walkShipyard left it
  await enter();
  await leave();
}
// If the autopilot is in a whirlpool's arena, run its clock out (WHIRL-12): back at sea with nothing gained.
const leaveArena = async page => {
  await page.evaluate(() => { const s = window.__game.sim; if (s.arena) { if (!s.arena.over) s.arena.ticks = 1e9; } });
  await page.waitForFunction(() => !window.__game.sim.arena);
};
const toLegEnd = page => page.evaluate(() => { const s = window.__game.sim; s.god = true; s.legTick = Math.round(s.data.leg.durationSec[s.leg - 1] * s.data.sim.tickHz) - 2; });

for (const phone of PHONES) {
  test(`slice walk, ${phone.name} ${phone.width} × ${phone.height} sideways: every screen fits, 44 px taps, safe areas, no cut-off text, no errors`, async () => {
    const { context, page } = await open(phone, '?seed=1000');
    const problems = [];
    const look = async (where, roots, shot) => {
      const r = await page.evaluate(inspect, [roots, phone.safe]);
      if (!r.texts) problems.push(`${where}: no text shown`);
      for (const x of r.problems) problems.push(`${phone.name}, ${where}: ${x}`);
      if (page.errors.length) problems.push(`${phone.name}, ${where}: page errors: ${page.errors.splice(0).join(' | ')}`);
      if (shot && phone.shots && SHOTS) await page.screenshot({ path: new URL(`${/^(tavern|shipyard)/.test(shot) ? '' : 'slice-'}${shot}.png`, SHOTS).pathname });
    };
    const HUD = ['#hud', '#pausebtn'];
    await page.evaluate(() => localStorage.clear());
    await page.waitForSelector('#title:not([hidden])');
    await walkCaptain(page, look);
    await walkShipyard(page, look);
    await walkShips(page, look);
    // The Playtest screen (TEST rules), with everything off and on, and the title while it is on.
    await page.tap('#version'); await page.waitForSelector('#playtest:not([hidden])');
    await look('Playtest, off', ['#playtest']);
    for (const b of ['#testgod', '#testrich', '[data-start="fort"]']) await page.tap(b);
    await look('Playtest, all on', ['#playtest']);
    await page.tap('#testback'); await page.waitForSelector('#title:not([hidden])'); await look('title in playtest mode', ['#title']);
    await page.tap('#version'); await page.tap('#testoff'); await page.tap('#testback'); await page.waitForSelector('#title:not([hidden])');
    await look('title, playtest mode off again', ['#title']);
    await setSail(page);
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    assert.deepEqual(await page.evaluate(() => { const s = window.__game.sim; return [s.ship.maxHull - s.data.ship.hull, s.rerolls - s.data.levelUp.rerolls]; }), [10, 1], 'the run starts with the ranks (META-5)');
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

    // The whirlpool (WHIRL-2, WHIRL-9): its banner at sea, then the arena with the boss's banner, bar and time left.
    await settle(page, ['play']);
    await leaveArena(page);
    await page.evaluate(() => { const s = window.__game.sim; s.whirl = { open: true, at: 0, a: 0, boss: 'kraken', x: s.ship.x + 110, y: s.ship.y, until: 1e9, hoard: { gems: [5], coins: [], packs: 0, crates: 0, chests: 0 } }; });
    await page.waitForFunction(() => window.__game.sim.arena || document.querySelector('#legendtitle').textContent === 'Whirlpool!');
    await look('whirlpool banner and HUD', ['#legend', ...HUD]);
    await page.evaluate(() => { const s = window.__game.sim; if (s.whirl) { s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; } });
    await page.waitForFunction(() => window.__game.sim.arena && document.querySelector('#legendtitle').textContent === 'The Kraken!');
    await look('the arena: banner, boss bar and HUD', ['#legend', '#bosshud', ...HUD], 'kraken');

    for (const leg of [1, 2]) {
      // The Storm Front: the banner over the HUD, and the Port Buoy arrow inside the safe areas on both notch sides.
      await settle(page, ['play']);
      await leaveArena(page);
      await toLegEnd(page);
      await page.waitForFunction(() => window.__game.sim.storm && document.querySelector('#legendtitle').textContent !== 'The boss got away!');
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
      await page.waitForSelector('#portwalk:not([hidden])'); await sleep(300);
      await look(`walking in the port after leg ${leg}`, ['#portwalk', '#hud'], leg === 1 ? 'port-walk' : null);
      await openPortList(page);
      await look(`port after leg ${leg}`, ['#port'], leg === 1 ? 'port' : null);
      // The Shipwright.
      await page.tap('#shipwright');
      await page.waitForSelector('#shop:not([hidden])');
      await look(`Shipwright after leg ${leg}`, ['#shop'], leg === 1 ? 'shipwright' : null);
      await page.tap('#offers .offer:nth-child(1) .lock');
      await look(`Shipwright after leg ${leg}, an offer locked`, ['#shop']);
      await page.tap('#shopback');
      if (leg === 1) await walkTavern(page, look);
      else { // short of gold: both games greyed out, each with its reason
        const g = await page.evaluate(() => { const p = window.__game.sim.ship, was = p.gold; p.gold = 20; return was; });
        await page.tap('#tavern');
        await page.waitForSelector('#tavernmenu:not([hidden])');
        assert.ok(await page.isDisabled('#tavgames .game:nth-child(1)') && await page.isDisabled('#tavgames .game:nth-child(2)'));
        assert.match(await page.textContent('#tavgames'), /Needs 25 gold.*Needs 75 gold/);
        await look('tavern menu, short of gold', ['#tavernmenu'], 'tavern-menu-closed');
        await page.tap('#tavernmenu [data-tavleave]');
        await page.waitForSelector('#port:not([hidden])');
        await page.evaluate(n => { window.__game.sim.ship.gold = n; }, g);
      }
      await page.tap('#listcastoff');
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

    // The Shipyard from the results, and back: the results show the bank as it is now.
    await page.tap('#over [data-yard]');
    await page.waitForSelector('#shipyard:not([hidden])');
    await sleep(450);
    await yardLook(page, look)('Shipyard from the results', ['#shipyard']);
    const bank = () => page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')).doubloons);
    const had = await bank();
    await page.tap('#yardcards .buy:not(:disabled)');
    const left = await bank();
    assert.ok(left < had, 'a rank was bought');
    await page.tap('#yardback');
    await page.waitForSelector('#over:not([hidden])');
    assert.ok((await page.textContent('#overcoins')).includes(`${left} banked`));
    await look('results after the Shipyard', ['#over']);

    assert.deepEqual(page.remote, [], 'no requests off the local server');
    assert.deepEqual(problems, [], `${problems.length} problem(s):\n${problems.join('\n')}`);
    await context.close();
  });
}

test('saves: doubloons bank on a real run, survive a reload and load offline; a test run banks nothing (META-1, META-6, RUN-8)', async () => {
  const phone = PHONES[1];
  const { context, page } = await open(phone, '?seed=4242');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.evaluate(v => { localStorage.clear(); localStorage.setItem('broadside.save', JSON.stringify(v)); }, { ...BANK, captainXp: 100 }); // on the Sloop
  await page.reload(); // now the service worker controls the page
  await page.waitForSelector('#title:not([hidden])');
  // A real run: 200 s of leg 1 with the autopilot for real gold, then quit (RUN-8 banks a quit too).
  await setSail(page);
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
  const banked = `${want} doubloon${want === 1 ? '' : 's'} banked`; // the whole line, also right for 1
  assert.ok(got.coins.includes(`+${want}`), `the results show +${want}: "${got.coins}"`);
  await page.tap('#over [data-again]');
  assert.equal(await page.textContent('#bank'), banked, 'the title shows the bank');
  await page.reload();
  await page.waitForSelector('#title:not([hidden])');
  assert.equal(await page.textContent('#bank'), banked, 'still banked after a reload');
  // Offline after the first visit: the page, the bank and a run.
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('#title:not([hidden])', { timeout: 5000 });
  assert.equal(await page.textContent('#bank'), banked, 'the bank shows offline');
  await setSail(page);
  await sleep(1200);
  assert.ok(await page.evaluate(() => window.__game.sim.tick) > 30, 'a run plays offline');
  await context.setOffline(false);
  // A test run (?god=1) earns gold but banks nothing.
  await page.goto(`${base}?seed=4242&god=1`);
  await setSail(page);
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

test('saves: a Shipyard buy survives a reload, also offline, and the next run has the ranks (META-3 to META-6)', async () => {
  const { context, page } = await open(PHONES[1], '?seed=4242');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('broadside.save', JSON.stringify({ version: 3, hull: 'sloop', captainXp: 100, doubloons: 100, ranks: {} })); });
  await page.reload(); // now the service worker controls the page
  await page.waitForSelector('#title:not([hidden])');
  await context.setOffline(true);
  await page.reload();
  const yard = async () => { await page.waitForSelector('#title:not([hidden])', { timeout: 5000 }); await page.tap('#title [data-yard]'); await page.waitForSelector('#shipyard:not([hidden])'); await sleep(450); };
  await yard();
  await page.tap('#yardcards .upgrade:nth-child(1) .buy');
  await page.reload(); // at once, still offline
  await page.waitForSelector('#title:not([hidden])');
  assert.equal(await page.textContent('#bank'), '60 doubloons banked');
  await setSail(page);
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  assert.equal(await page.evaluate(() => window.__game.sim.ship.hull - window.__game.sim.data.ship.hull), 10, 'full hull with the planks');
  await page.reload(); // the run is lost, the rank is not
  await yard();
  assert.equal(await page.getAttribute('#yardcards .upgrade:nth-child(1) .pips', 'aria-label'), 'Rank 1 of 5');
  await context.setOffline(false);
  assert.deepEqual(page.errors, [], 'no page or console errors');
  await context.close();
});

test('saves: a bought, picked and painted ship survives a reload, also offline, and the next run sails it (HULL-1 to HULL-3, LOOK-3, META-7)', async () => {
  const { context, page } = await open(PHONES[1], '?seed=4242');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: 400, doubloons: 200, ranks: { hullPlanks: 1 } })); });
  await page.reload(); // now the service worker controls the page
  await page.waitForSelector('#news:not([hidden])'); await sleep(450); await page.tap('#newslater'); // CAVE-20: level 3 and never in the caves, so their card comes once
  await page.waitForSelector('#title:not([hidden])');
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('#title:not([hidden])', { timeout: 5000 });
  assert.equal(await page.textContent('#bank'), '200 doubloons banked');
  await page.tap('#title [data-ships]'); await sleep(450);
  await page.tap('#hullcards .hullcard:has([data-hull="brigantine"]) .buy'); await sleep(450);
  await page.tap('#shipsyes'); await sleep(450);
  await page.tap('[data-paint="sail:storm"]');
  await page.reload(); // at once, still offline
  await page.waitForSelector('#title:not([hidden])');
  assert.equal(await page.textContent('#bank'), '50 doubloons banked');
  assert.equal(await page.getAttribute('#titleship', 'aria-label'), 'Brigantine, storm sails, blue trim, blue flag');
  await setSail(page);
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  assert.deepEqual(await page.evaluate(() => { const s = window.__game.sim; return [s.hull, s.ship.maxHull, s.weapons.map(w => w.id), window.__game.renderer.info.ship]; }), ['brigantine', DATA.hulls.brigantine.hull + DATA.meta.shipyard.hullPlanks.maxHull, ['deckCannons', 'swivelGun'], 'brigantine:storm:blue'], 'the ship, its planks, its guns and its paint');
  await page.tap('#pausebtn');
  await page.tap('#quit');
  await page.waitForSelector('#over:not([hidden])');
  assert.equal(await page.textContent('#overseed'), 'Run seed 4242 · Brigantine');
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')));
  assert.deepEqual([s.version, s.hull, s.ranks, s.paint], [3, 'brigantine', { hullPlanks: 1 }, { sail: 'storm', trim: 'blue' }], 'banking keeps all of it');
  await context.setOffline(false);
  assert.deepEqual(page.errors, [], 'no page or console errors');
  await context.close();
});
