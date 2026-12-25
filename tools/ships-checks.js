// The browser checks for the Ships screen and the ship's look (HULL, LOOK and
// META-7 rules). `npm run check:browser` runs them with the rest; on their own:
//   node tools/ships-checks.js [--shots <folder>]
// --shots saves, at iPhone 15 size, the Ships screen (ships-*.png) and each hull
// at sea with every part on, in its own paint and on its own sea (ships-play-*.png).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA } from '../web/data/index.js';
import { startServer } from './serve.js';
import { newPage } from './browser-kit.js';

const IPHONE_15 = { width: 852, height: 393 }, SAFE = ':root { --safe-l: 59px; --safe-r: 59px; --safe-t: 0px; --safe-b: 21px; }';
const LOCK = 450; // a screen ignores taps for its first 0.4 s
const sleep = ms => new Promise(r => setTimeout(r, ms));
const KEY = 'broadside.save';
const PAINTS = [['sloop', 1, 'crimson', 'gold'], ['brigantine', 2, 'sunflower', 'red'], ['frigate', 3, 'royal', 'white'], ['schooner', 1, 'emerald', 'gold'], ['bombKetch', 2, 'violet', 'white'], ['junkyardRaft', 1, 'canvas', 'red'], ['turtleShip', 3, 'crimson', 'gold'], ['galleon', 1, 'sunflower', 'red'], ['flyingDutchman', 2, 'canvas', 'green']];

export async function checkShips({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  const open = async (query = '', save) => {
    const { context, page } = await newPage(browser, 2, IPHONE_15);
    await page.addInitScript(css => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }); }, SAFE);
    await page.goto(base + query);
    if (save) { await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, save]); await page.reload(); }
    return { context, page };
  };
  const shot = (page, name) => (shotsDir ? page.screenshot({ path: join(shotsDir, `ships-${name}.png`) }) : null);
  const errors = (page, what) => ok(page.errors.length === 0 && page.remote.length === 0, `${what}: no page errors, nothing leaves the server${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);

  { // By keyboard and by touch: a save without a list of ships, buying with its confirm step, picking, painting.
    const { context, page } = await open('', { version: 3, captainXp: 8830, hull: 'sloop', doubloons: 200, ranks: { gunCrew: 1 } });
    const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
    const btn = id => `.hullcard:has([data-hull="${id}"]) .buy`, text = id => page.textContent(btn(id));
    const picture = () => page.evaluate(() => document.querySelector('[data-hull="sloop"]').toDataURL());
    // Opened and tapped again within one frame, as a very quick double tap would.
    const early = await page.evaluate(q => { document.querySelector('#title [data-ships]').click(); document.querySelector(q).click(); return document.getElementById('shipsask').hidden; }, btn('brigantine'));
    ok(early, 'a tap in the first 0.4 s does nothing');
    await page.tap('#shipsback');
    await page.waitForSelector('#title:not([hidden])');
    await page.focus('#title [data-ships]');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#ships:not([hidden])');
    const hidden = await page.evaluate(() => [...document.querySelectorAll('#ships [hidden]')].every(e => getComputedStyle(e).display === 'none') && document.getElementById('shipsask').hidden);
    ok(hidden, 'HULL-2 the confirm step is really hidden at first');
    ok(await text('sloop') === 'Picked' && await text('brigantine') === 'Buy for 150' && await text('frigate') === 'Need 150 more' && await page.isDisabled(btn('frigate')), 'HULL-1 HULL-2 the buttons say Picked, Buy and why not');
    await shot(page, 'screen');
    await sleep(LOCK);
    await page.focus(btn('brigantine'));
    await page.keyboard.press('Enter');
    ok(await page.isVisible('#shipsask') && !await page.isVisible('#paints') && (await saved()).doubloons === 200 && await page.evaluate(() => document.activeElement.id === 'shipsno'), 'HULL-1 buying asks first, with "Not now" in focus');
    await shot(page, 'confirm');
    await sleep(LOCK);
    await page.keyboard.press('Enter');
    ok(!await page.isVisible('#shipsask') && (await saved()).doubloons === 200, '"Not now" buys nothing');
    await sleep(LOCK);
    await page.evaluate(q => { document.querySelector(q).click(); document.getElementById('shipsyes').click(); }, btn('brigantine'));
    ok(await page.isVisible('#shipsask') && (await saved()).doubloons === 200, 'a double tap can\'t buy through the confirm step');
    await sleep(LOCK);
    await page.tap('#shipsyes');
    let s = await saved();
    ok(s.version === 3 && s.doubloons === 50 && s.hulls.join() === 'junkyardRaft,sloop,brigantine' && s.hull === 'brigantine' && s.ranks.gunCrew === 1 && s.paid.ranks.gunCrew[0] === 50, `HULL-1 META-7 bought, picked and saved at once, with the rest of the save whole: ${JSON.stringify(s)}`);
    await shot(page, 'bought');
    await sleep(LOCK);
    const before = await picture();
    await page.tap('[data-paint="sail:crimson"]');
    await sleep(LOCK);
    await page.tap('[data-paint="trim:gold"]');
    s = await saved();
    ok(await picture() !== before && s.paint.sail === 'crimson' && s.paint.trim === 'gold' && s.doubloons === 50, 'LOOK-3 paint is free, saved at once, and shows on the ships at once');
    ok(await page.getAttribute('[data-paint="trim:gold"]', 'aria-pressed') === 'true' && (await page.$$eval('#paints .paintrow', rows => rows.map(r => r.querySelectorAll('.swatch[aria-pressed="true"]').length).join())) === '1,1,1,1,1,1', 'LOOK-5 one sail colour, trim colour, flag colour, pattern, flag and figurehead are marked, each in its own row');
    await shot(page, 'painted');
    await sleep(LOCK);
    await page.tap(btn('sloop'));
    await sleep(LOCK);
    // SHIP-1: a level for the ship, by touch; a double tap buys only one.
    const up = id => `.hullcard:has([data-hull="${id}"]) .level`;
    ok(await page.isDisabled(up('sloop')) && await page.textContent(up('sloop')) === 'Need 10 more+10 hull' && !await page.isVisible(up('frigate')), 'SHIP-1 the level button says why not, and a ship not owned has none');
    await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.doubloons = 230; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
    await page.tap('#shipsback'); await page.tap('#title [data-ships]'); await sleep(LOCK);
    await page.evaluate(q => { document.querySelector(q).click(); document.querySelector(q).click(); }, up('sloop'));
    s = await saved();
    ok(s.doubloons === 170 && s.hullLevels.sloop.join() === '60' && /level 1: \+10 hull/.test(await page.textContent('#shipsmsg')) && (await page.$$('.hullcard:has([data-hull="sloop"]) .pip.on')).length === 1, `SHIP-1 a level is bought once and saved at once (${s.doubloons})`);
    // HULL-8: a finger swipes the row along, starting on a button too, and buys nothing.
    const cdp = await context.newCDPSession(page);
    for (const q of ['.hullcard:nth-child(2) .icon', '.hullcard:nth-child(2) .buy']) {
      await page.evaluate(() => { document.getElementById('hullcards').scrollLeft = 0; });
      const b = await (await page.$(q)).boundingBox(), at = () => page.evaluate(() => document.getElementById('hullcards').scrollLeft);
      const x = b.x + b.width / 2, y = b.y + b.height / 2, touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      await touch('touchStart', [{ x, y }]);
      for (let k = 1; k <= 10; k++) await touch('touchMove', [{ x: x - 20 * k, y }]);
      await touch('touchEnd', []);
      for (let was = -1, still = 0; still < 3;) { await sleep(60); const now = await at(); still = now === was ? still + 1 : 0; was = now; } // a tap while the row still glides only stops it
      ok(await at() > 100, `HULL-8 the row swipes along from ${q} (${await at()} px)`);
    }
    ok((await saved()).doubloons === 170 && (await saved()).hull === 'sloop', 'a swipe presses nothing');
    await shot(page, 'swiped');
    await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.doubloons = 50; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
    await page.tap('#shipsback'); await page.tap('#title [data-ships]');
    ok((await saved()).hull === 'sloop' && await text('sloop') === 'Picked' && await text('brigantine') === 'Pick', 'HULL-2 an owned ship is picked');
    await sleep(LOCK);
    await page.tap(btn('brigantine'));
    await page.tap('#shipsback');
    await page.waitForSelector('#title:not([hidden])');
    await sleep(100);
    ok(await page.evaluate(() => document.getElementById('titleship').dataset.shown === 'brigantine:crimson:gold' && window.__game.renderer.info.ship === 'brigantine:crimson:gold'), 'the title shows the picked ship in its paint');
    await shot(page, 'title');
    // The Shipyard's way in.
    await page.tap('#title [data-yard]');
    await sleep(LOCK);
    await page.tap('#shipyard [data-ships]');
    await page.waitForSelector('#ships:not([hidden])');
    await page.tap('#shipsback');
    await page.waitForSelector('#shipyard:not([hidden])');
    await page.tap('#yardback');
    // The next run sails it, and the results name it.
    await page.tap('[data-leg="1"]');
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    const r = await page.evaluate(() => { const { sim } = window.__game; return [sim.hull, sim.ship.maxHull, sim.weapons.map(w => w.id).join()]; });
    ok(r.join(' ') === `brigantine ${DATA.hulls.brigantine.hull} deckCannons,swivelGun`, `HULL-3 the run sails it (${r.join(' ')})`);
    await page.tap('#pausebtn'); await page.tap('#quit');
    await page.waitForSelector('#over:not([hidden])');
    ok(/^Run seed \d+ · Brigantine$/.test(await page.textContent('#overseed')), 'HULL-6 the results name the ship by the seed');
    await shot(page, 'results');
    errors(page, 'Ships screen');
    await context.close();
  }

  // HULL-8 on every screen, short ones too (an iPhone mini; Safari tabs, whose bars take height; the smallest
  // iPhone): each ship's card and buttons can be brought wholly into view, and so can the paint and the confirm step.
  const ALL = Object.keys(DATA.hulls), COSTS = DATA.hullLevels.costs;
  for (const [w, h, notch] of [[812, 375, 1], [852, 393, 1], [852, 343, 1], [667, 375, 0], [667, 331, 0], [568, 320, 0]]) {
    const { context, page } = await newPage(browser, 1, { width: w, height: h });
    if (notch) await page.addInitScript(css => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }); }, SAFE);
    for (const [what, save] of [['none owned', { version: 3, captainXp: 8830, doubloons: 9999 }], ['all owned', { version: 3, captainXp: 8830, doubloons: 9999, hulls: ALL, hull: 'bombKetch', hullLevels: Object.fromEntries(ALL.map(id => [id, COSTS.slice(0, 4)])) }]]) {
      await page.goto(base);
      await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, save]);
      await page.reload();
      await page.tap('#title [data-ships]'); await sleep(LOCK);
      const cut = await page.evaluate(b => {
        const bad = [], W = innerWidth, H = innerHeight - b;
        const whole = (e, name) => {
          const r = e.getBoundingClientRect();
          for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') { const q = a.getBoundingClientRect(); if (r.top < q.top - 1 || r.bottom > q.bottom + 1 || r.left < q.left - 1 || r.right > q.right + 1) bad.push(`${name} is cut off`); }
          if (r.top < -1 || r.left < -1 || r.right > W + 1 || r.bottom > H + 1) bad.push(`${name} is off screen`);
          if (e.tagName === 'BUTTON' && (r.height < 43.9 || r.width < 43.9)) bad.push(`${name} is ${r.width} x ${r.height}`);
        };
        for (const c of document.querySelectorAll('.hullcard')) {
          c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          const id = c.querySelector('canvas').dataset.hull; whole(c, id);
          for (const x of c.querySelectorAll('button')) if (x.offsetParent) { whole(x, `${id} ${x.className}`); if (x.getBoundingClientRect().bottom > c.getBoundingClientRect().bottom - 3) bad.push(`${id} ${x.className} spills out`); }
        }
        for (const x of document.querySelectorAll('#ships .swatch')) { x.scrollIntoView({ block: 'nearest' }); whole(x, x.dataset.paint); }
        document.getElementById('shipsback').scrollIntoView(); whole(document.getElementById('shipsback'), 'Back');
        return bad;
      }, notch ? 21 : 0);
      ok(!cut.length, `HULL-8 ${w} x ${h}, ${what}: every card, button and colour can be seen whole ${cut.slice(0, 4).join('; ')}`);
      if (what === 'none owned') {
        await page.tap('.hullcard:has([data-hull="bombKetch"]) .buy'); await sleep(50);
        ok(await page.evaluate(b => ['shipsno', 'shipsyes'].every(id => { const r = document.getElementById(id).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight - b + 1 && r.height >= 43.9; }), notch ? 21 : 0), `HULL-1 ${w} x ${h}: the confirm step is in view as soon as it is asked`);
      }
      if (h < 350) await shot(page, `${w}x${h}-${what.split(' ')[0]}`);
    }
    if (w === 667 && h === 331) { // a finger scrolls down to the paint; tabbing brings each card in whole
      await page.reload(); await page.tap('#title [data-ships]'); await sleep(LOCK);
      const b = await (await page.$('.hullcard.on .icon')).boundingBox(), cdp = await context.newCDPSession(page), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      await touch('touchStart', [{ x: b.x + 20, y: b.y + 60 }]);
      for (let k = 1; k <= 8; k++) await touch('touchMove', [{ x: b.x + 20, y: b.y + 60 - 12 * k }]);
      await touch('touchEnd', []); await sleep(200);
      ok(await page.evaluate(() => document.getElementById('ships').scrollTop) > 20, 'HULL-8 a short screen scrolls down with a finger on a card');
      await page.focus('#ships header button:nth-last-child(2)'); // one Tab before the cards' first stop but one
      const off = [];
      for (let k = 0; k < 9; k++) { await page.keyboard.press('Tab'); const o = await page.evaluate(() => { const c = document.activeElement.closest('.hullcard'); if (!c) return null; const r = c.getBoundingClientRect(), q = document.getElementById('hullcards').getBoundingClientRect(); return r.left < q.left - 1 || r.right > q.right + 1; }); off.push(o); }
      ok(off.filter(o => o === false).length >= 8 && !off.includes(true), `HULL-8 tabbing shows each card whole (${off.join()})`);
    }
    errors(page, `Ships at ${w} x ${h}`);
    await context.close();
  }

  { // Playtest mode (TEST rules), by touch, as the owner will use it.
    const save = { version: 3, doubloons: 12, hulls: ['sloop'], hull: 'sloop' };
    const { context, page } = await open('', save);
    const real = () => page.evaluate(k => localStorage.getItem(k), KEY), before = await real();
    await shot(page, 'test-title-off');
    await page.tap('#version'); await page.waitForSelector('#playtest:not([hidden])');
    await page.tap('#testgod'); await page.tap('#testrich'); await page.tap('#testopen');
    ok(await page.textContent('#testmsg') === "Playtest: can't sink, unlimited money, everything open. Nothing is saved.", 'TEST-6 the screen says what is on');
    await shot(page, 'test-screen');
    await page.tap('#testback'); await page.waitForSelector('#title:not([hidden])');
    ok(await page.isVisible('#testnote') && /^99999 doubloons to play with/.test(await page.textContent('#bank')), 'TEST-3 TEST-6 the title shows the money and that it is a playtest');
    await shot(page, 'test-title');
    await page.tap('#title [data-ships]'); await sleep(LOCK);
    await page.tap('.hullcard:has([data-hull="schooner"]) .buy'); await sleep(LOCK); await page.tap('#shipsyes'); await sleep(LOCK);
    await page.tap('.hullcard:has([data-hull="schooner"]) .level'); await sleep(LOCK);
    await page.tap('#shipsback');
    await page.tap('[data-leg="1"]');
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    const r = await page.evaluate(() => { const { sim } = window.__game; return [sim.hull, sim.hullLevel, sim.god, sim.portGold, sim.leg].join(); });
    ok(r === 'schooner,1,true,9999,1', `TEST-2 TEST-3 the run has it all (${r})`);
    await page.tap('#pausebtn'); await page.tap('#quit');
    await page.waitForSelector('#over:not([hidden])');
    ok((await page.textContent('#overcoins')).includes('test run, not banked') && await real() === before, 'TEST-4 TEST-6 nothing is banked and the real save is untouched');
    await page.tap('#over [data-again]'); await page.waitForSelector('#title:not([hidden])');
    await page.tap('#version'); await page.tap('[data-start="fort"]'); await page.tap('#testback');
    await page.tap('[data-leg="1"]');
    await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.sim.boss);
    ok(true, 'TEST-5 a run can start at Fort Barnacle');
    await page.tap('#pausebtn'); await page.tap('#quit'); await page.tap('#over [data-again]');
    await page.tap('#version'); await page.tap('#testoff'); await page.tap('#testback'); await page.waitForSelector('#title:not([hidden])');
    ok(!await page.isVisible('#testnote') && await page.textContent('#bank') === '12 doubloons banked' && await real() === before, 'TEST-4 turned off, the real save is back');
    errors(page, 'playtest mode');
    await context.close();
  }

  { // SHIP-1, SHIP-7: the level in the save reaches the real run and its results, and banking keeps it.
    const save = { version: 3, captainXp: 8830, doubloons: 0, hulls: ['sloop', 'brigantine'], hull: 'brigantine', hullLevels: { brigantine: COSTS, sloop: [60] } };
    const { context, page } = await open('', save);
    await page.tap('[data-leg="1"]');
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    const r = await page.evaluate(() => { const { sim } = window.__game; return [sim.hullLevel, sim.ship.maxHull, sim.weapons.map(w => w.id + w.level).join()].join(' '); });
    ok(r === `5 ${DATA.hulls.brigantine.hull + 20} deckCannons1,swivelGun2`, `SHIP-1 a run sails at the level bought (${r})`);
    await page.tap('#pausebtn'); await page.tap('#quit');
    await page.waitForSelector('#over:not([hidden])');
    ok(/· Brigantine level 5$/.test(await page.textContent('#overseed')) && await page.evaluate(k => JSON.stringify(JSON.parse(localStorage.getItem(k)).hullLevels), KEY) === JSON.stringify(save.hullLevels), 'SHIP-7 the results show the level, and banking keeps every level');
    errors(page, 'a run with ship levels');
    await context.close();
  }

  for (const [hull, leg, sail, trim] of PAINTS) { // each hull at sea, its look changing as upgrades come
    const save = { version: 3, doubloons: 0, ranks: {}, hulls: ['sloop'], hull: 'sloop', paint: { sail, trim } };
    const { context, page } = await open(`?god=1&seed=1000&hull=${hull}&leg=${leg}`, save);
    await page.waitForFunction(() => window.__game.renderer.info.ready);
    await page.tap('[data-leg="1"]');
    await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.renderer.info.ready);
    const late0 = await page.evaluate(() => window.__game.renderer.info.painted);
    // The ship's pixels: how many differ before and after the upgrades (the sea holds still, the sky is empty).
    const grab = () => page.evaluate(async () => {
      const g = window.__game, c = document.getElementById('game'), k = g.renderer.info.scale;
      g.sim.ship.vx = g.sim.ship.vy = 0;
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return [...c.getContext('2d').getImageData(c.width / 2 - 26 * k, c.height / 2 - 40 * k, 52 * k, 60 * k).data].filter((_, i) => i % (4 * k) === 0);
    });
    const plain = await grab();
    await page.evaluate(async () => {
      const { applyUpgrade } = await import('./engine/sim.js');
      const s = window.__game.sim;
      s.ship.xpNext = 1e9;
      const crew = (id, n) => { for (let k = 0; k < n; k++) applyUpgrade(s, { kind: k ? 'crewLevel' : 'newCrew', id }); };
      crew('sailmaker', 3); crew('carpenter', 3); crew('ironFigurehead', 1);
      applyUpgrade(s, { kind: 'newWeapon', id: 'mortar' });
      for (let k = 0; k < 7; k++) { applyUpgrade(s, { kind: 'weaponLevel', id: 'mortar' }); applyUpgrade(s, { kind: 'weaponLevel', id: 'deckCannons' }); }
    });
    await sleep(100);
    const dressed = await grab(), changed = plain.filter((v, i) => v !== dressed[i]).length;
    ok(changed > 100, `LOOK-1 ${hull} on leg ${leg}: the parts show (${changed} samples changed)`);
    // Turn all the way round, with a hit on the way, so every direction and the flash are drawn.
    await page.evaluate(async () => {
      const { spawnFoe } = await import('./engine/sim.js');
      const s = window.__game.sim;
      for (let k = 0; k < 10; k++) spawnFoe(s, 'raider', s.ship.x + Math.cos(k * 2.4) * (70 + 6 * k), s.ship.y + Math.sin(k * 2.4) * (45 + 4 * k));
    });
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { await page.keyboard.down(key); await sleep(700); await page.keyboard.up(key); }
    await page.keyboard.down('ArrowRight'); await page.keyboard.down('ArrowDown'); await sleep(450);
    await shot(page, `play-${hull}`);
    await page.keyboard.up('ArrowRight'); await page.keyboard.up('ArrowDown');
    const late = await page.evaluate(() => window.__game.renderer.info.painted) - late0;
    ok(late === 0, `LOOK-1 ${hull}: a new look, all 16 directions and the hit flash paint nothing late (${late})`);
    ok((await page.evaluate(() => window.__game.renderer.info.ship)) === `${hull}:${sail}:${trim}`, `LOOK-3 ${hull} sails in ${sail} and ${trim}`);
    await page.tap('#pausebtn'); await page.tap('#quit');
    await page.waitForSelector('#over:not([hidden])');
    ok((await page.textContent('#overcoins')).includes('test run, not banked') && await page.evaluate(([k, v]) => localStorage.getItem(k) === v, [KEY, JSON.stringify(save)]), `?hull=${hull} is a test run and leaves the save alone`);
    errors(page, hull);
    await context.close();
  }
  { // BDG rules: the bars, the looks and what a tap on one not earned yet says.
    const { context, page } = await open('', { version: 3, captainXp: 8830, doubloons: 90, sailed: { sloop: 240 * 60, galleon: 43 * 60 }, hulls: ['sloop', 'galleon'], hull: 'galleon' });
    await page.tap('#title [data-ships]'); await page.waitForSelector('#ships:not([hidden])'); await sleep(LOCK);
    ok(await page.$eval('.hullcard:has([data-hull="galleon"]) .badge', e => `${e.textContent} ${e.style.getPropertyValue('--p')}`) === 'Flag 43/85 min 51%', 'BDG-6 the card shows the bar');
    const tap = async id => { await page.$eval(`[data-paint="${id}"]`, e => e.scrollIntoView({ block: 'nearest' })); await page.tap(`[data-paint="${id}"]`); await sleep(LOCK); };
    await tap('flag:crown');
    ok((await page.textContent('#shipsmsg')).includes('sail the Galleon 42 more minutes'), 'BDG-3 a flag not earned yet says how to get it');
    await tap('flag:skull'); await tap('pattern:slashes');
    const paint = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).paint, KEY);
    ok(paint.flag === 'skull' && paint.pattern === 'slashes', 'BDG-3 earned ones go on and are saved');
    ok(await page.$$eval('#ships .look', b => b.length > 20 && b.every(e => { const r = e.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && e.scrollWidth <= e.clientWidth; })), 'every look is at least 44 px and its words fit');
    await shot(page, 'badges');
    await tap('bow:serpent'); await tap('flag:admiral');
    ok((await page.textContent('#shipsmsg')).includes('Admiral flag') && (await page.evaluate(k => JSON.parse(localStorage.getItem(k)).paint.bow, KEY)) === 'serpent', 'CPT-9 a captain level\'s prize goes on');
    await shot(page, 'prizes'); await tap('flag:skull');
    await page.tap('#shipsback'); await page.tap('#title [data-leg]'); await page.waitForFunction(() => window.__game.sim.tick > 5 && window.__game.renderer.info.ready);
    const late0 = await page.evaluate(() => window.__game.renderer.info.painted);
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { await page.keyboard.down(key); await sleep(600); await page.keyboard.up(key); }
    ok(await page.evaluate(() => window.__game.renderer.info.painted) === late0 && (await page.evaluate(() => window.__game.renderer.info.ship)).endsWith(':slashes:skull:serpent'), 'BDG-4 the flag and pattern sail along, and nothing is painted late');
    await shot(page, 'badges-sea');
    await page.evaluate(() => { window.__game.sim.ship.hull = 0; }); await page.waitForSelector('#over:not([hidden])');
    ok(/^Galleon: 43 of 85 minutes to its flag/.test(await page.textContent('#overbadge')), 'BDG-6 the results say how far the badge is');
    await shot(page, 'badges-over');
    errors(page, 'badges');
    await context.close();
  }
  // Small screens (0.5.0): the banner is under the ship, the screens' titles clear a four-digit kill count, and all the paint is above the home bar.
  for (const [name, width, height, l, bottom] of [['iPhone SE', 667, 375, 0, 0], ['iPhone 13 mini', 812, 375, 50, 21]]) {
    const { context, page } = await newPage(browser, 2, { width, height });
    const css = { content: `:root { --safe-l: ${l}px; --safe-r: ${l}px; --safe-t: 0px; --safe-b: ${bottom}px; }` };
    await page.goto(`${base}?seed=3&god=1&bounty=1&hull=galleon`); await page.addStyleTag(css);
    await page.tap('#title [data-ships]'); await page.waitForSelector('#ships:not([hidden])');
    await page.$eval('#ships', e => { e.scrollTop = e.scrollHeight; });
    ok(await page.$$eval('#paints button', (b, max) => b.length > 20 && b.every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= max; }), height - bottom), `${name}: scrolled to the end, all the paint is on screen above the home bar`);
    await sleep(LOCK); await page.tap('#shipsback'); await page.tap('#title [data-leg]'); await page.waitForSelector('#legend:not([hidden])');
    ok(await page.$eval('#legend', (e, H) => { const r = e.getBoundingClientRect(); return r.top > H / 2 + 40 && r.bottom <= H - 6; }, height), `${name}: the banner leaves the ship in view`);
    await page.evaluate(async () => { const { bountyIndex } = await import('./engine/bounty.js'); const s = window.__game.sim, i = bountyIndex(s); if (i >= 0) { s.foes.x[i] = s.ship.x; s.foes.y[i] = s.ship.y + 400; } });
    await sleep(80);
    ok(await page.evaluate(() => { const a = window.__game.renderer.info.arrow, e = document.getElementById('legend'); return a && !e.hidden && a.y < e.getBoundingClientRect().top && a.y > innerHeight / 2; }), `${name}: STORM-8 the arrow to a pirate in the south stays above the banner`);
    const gap = await page.evaluate(() => {
      const $ = id => document.getElementById(id), box = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
      window.__game.flow.mode = 'held'; $('sunk').textContent = '2998'; $('gold').textContent = '1104'; $('clock').textContent = '4:30'; $('chesthead').textContent = 'Treasure chest!';
      return ['shop', 'chest'].map(id => { $(id).hidden = false; const x = box($(id).querySelector('h2')).left - $('sunk').parentElement.getBoundingClientRect().right; $(id).hidden = true; return Math.round(x); });
    });
    ok(gap.every(x => x >= 4), `${name}: "Shipwright" and "Treasure chest!" clear a four-digit kill count (${gap} px)`);
    errors(page, name);
    await context.close();
  }
  { // BNTY-6: the Bounty Captain's banner, name and time, and how it ends.
    const { context, page } = await open('?seed=3&god=1&bounty=1&fit=ramBow');
    await page.tap('#title [data-leg]');
    await page.waitForSelector('#bosshud:not([hidden])');
    const name = await page.evaluate(() => window.__game.sim.bounty.name);
    ok((await page.textContent('#legendtitle')).includes(name) && (await page.textContent('#bossname')).startsWith(name), `BNTY-6 the banner and the top line name ${name}`);
    await sleep(600); await shot(page, 'bounty');
    await page.evaluate(() => { const { foes, bounty } = window.__game.sim; for (let i = 0; i < foes.n; i++) if (foes.uid[i] === bounty.uid) foes.hp[i] = 0; });
    await page.waitForFunction(() => document.getElementById('bosshud').hidden && document.getElementById('legendtitle').textContent === 'Bounty won!');
    ok(true, 'BNTY-6 sunk: the bar goes and the banner says so');
    await page.evaluate(() => { window.__game.sim.god = false; window.__game.sim.ship.hull = 0; });
    await page.waitForSelector('#over:not([hidden])');
    ok(/25 for the bounty/.test(await page.textContent('#overcoins')) && /Ram Bow/.test(await page.textContent('#overseed')), 'BNTY-5 FIT-3 the results count the bounty and name the part');
    await shot(page, 'bounty-over');
    errors(page, 'bounty');
    await context.close();
  }

  // --- Chests with 3 and 5 prizes, and a Salvage Haul on the Ships screen, from the smallest phone up ---
  for (const [width, height] of [[568, 320], [667, 375], [852, 393]]) {
    const { context, page } = await newPage(browser, 2, { width, height });
    await page.goto(`${base}?god=1`);
    await page.click('[data-leg="1"]');
    await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.sim.tick > 5);
    await page.evaluate(() => { const s = window.__game.sim; s.waves = false; s.foes.n = 0; s.ship.xpNext = 1e9; });
    const wide = [{ kind: 'newCrew', id: 'quartermaster', level: 1, tier: 1 }, { kind: 'newWeapon', id: 'harpoonLine', level: 1, tier: 2 }, { kind: 'newWeapon', id: 'signalFlares', level: 1, tier: 3 }, { kind: 'weaponLevel', id: 'boardingCrew', level: 4, tier: 1 }, { kind: 'newCrew', id: 'ironFigurehead', level: 1, tier: 1 }];
    for (const n of [3, 5]) {
      await page.evaluate(items => { const s = window.__game.sim; s.reveals.push({ id: ++s.chestsOpened, kind: 'upgrade', item: items[0], items }); s.mode = 'chest'; }, wide.slice(0, n));
      await page.waitForSelector('#chest:not([hidden])'); await sleep(900);
      const bad = await page.evaluate(() => [...document.querySelectorAll('#chestmore .prize')].flatMap(e => { const r = e.getBoundingClientRect(); return [...e.children].filter(x => { const q = x.getBoundingClientRect(); return q.left < r.left || q.right > r.right || q.bottom > r.bottom || r.left < 0 || r.right > innerWidth || x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline'; }).map(x => x.textContent); }));
      const go = await page.$eval('#chestgo', e => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.height >= 44; });
      ok(!bad.length && go && (await page.$$('#chestmore .prize')).length === n && (await page.textContent('#chesthead')).includes(`${n} upgrades`), `CHEST-7 ${n} prizes side by side fit at ${width} x ${height} ${bad.join(', ')}`);
      if (n === 5) await shot(page, `haul-chest-${width}`);
      await page.tap('#chestgo');
      await page.waitForFunction(() => window.__game.flow.mode === 'play');
    }
    await page.evaluate(async () => { const { DATA } = await import('./data/index.js'); localStorage.setItem(DATA.save.key, JSON.stringify({ version: DATA.save.version, doubloons: 200 })); });
    await page.goto(base);
    await page.waitForSelector('#title:not([hidden])');
    await sleep(300);
    await page.tap('#title [data-ships]'); await sleep(500); await page.tap('#shipshaul'); await sleep(500);
    ok(await page.$$eval('#hauls button', b => b.filter(e => e.offsetParent).every(e => { const r = e.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth && e.scrollWidth <= e.clientWidth; })), 'the Haul screen: every button fits and is at least 44 px');
    await page.tap('#haulbtn'); await sleep(500); await page.tap('#haulyes'); await sleep(700);
    const got = await page.evaluate(async () => { const { DATA } = await import('./data/index.js'); const s = JSON.parse(localStorage.getItem(DATA.save.key)); return [s.doubloons, s.salvage]; });
    ok(got[0] === 140 && got[1].length === 1 && (await page.textContent('#haulmsg')).startsWith('New!'), `HAUL-1 a haul asks, takes 60 and brings up a look (${got[1]})`);
    await page.tap(`[data-paint="${got[1][0]}"]`); await sleep(500);
    ok(await page.$eval(`[data-paint="${got[1][0]}"]`, e => e.classList.contains('on')), 'HAUL-2 it goes on with a tap');
    const want = await page.$eval('#haullooks .locked', e => e.dataset.paint);
    await page.tap(`[data-paint="${want}"]`); await sleep(500);
    ok((await page.textContent('#haulq')).includes('120'), 'HAUL-3 a tap on one not found yet asks before it is bought');
    await page.tap('#haulyes'); await sleep(600);
    ok(await page.$eval(`[data-paint="${want}"]`, e => !e.classList.contains('locked')) && await page.$eval('#haulbtn', e => e.disabled), 'HAUL-3 bought, and with 20 doubloons left the net is off');
    await shot(page, `haul-ships-${width}`);
    errors(page, `hauls at ${width}`);
    await context.close();
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const i = process.argv.indexOf('--shots');
  const server = await startServer(0), browser = await chromium.launch();
  let bad = 0;
  await checkShips({ browser, base: `http://localhost:${server.address().port}/`, shotsDir: i > 0 ? process.argv[i + 1] : null,
    ok: (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) bad++; } });
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
}
