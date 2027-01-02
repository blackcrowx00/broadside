// The ports to walk about in (PORT-5 to PORT-11) in Chromium: every place of every port with a thumb, the keyboard and its button,
// back before the same door or to the open list, a phone turned upright, pictures that don't come, the Open Sea's three, and that
// everything fits small and large phones. On its own: node tools/browser-check.js --only port
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { newPage, openPortList } from './browser-kit.js';
import { DATA } from '../web/data/index.js';
import { pickStrength } from './set-sail.js';

const sleep = ms => new Promise(r => setTimeout(r, ms)), LOCK = 500;
const SAVE = { version: 3, captainXp: 8830, bossWins: 1, hull: 'sloop', hulls: ['junkyardRaft', 'sloop', 'galleon'], doubloons: 321 };
const PHONES = [[568, 320, 0, 0], [667, 375, 0, 0], [852, 393, 59, 21], [932, 430, 59, 21]];
export async function checkPort({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  const kit = page => {
    const mode = () => page.evaluate(() => window.__game.flow.mode), until = m => page.waitForFunction(m => window.__game.flow.mode === m, m, { timeout: 9000 });
    return { mode, until,
      frames: (ms = 0) => page.evaluate(async ms => { await new Promise(r => setTimeout(r, ms)); for (let n = 0; n < 3; n++) await new Promise(r => requestAnimationFrame(r)); }, ms), // so long, and until what happened is on the screen: on a busy machine a frame can take longer than that
      walk: async () => { await page.waitForSelector('#quicklist', { state: 'visible', timeout: 9000 }); await sleep(LOCK); },
      print: () => page.evaluate(async () => { const { fingerprint } = await import('./engine/sim.js'); return fingerprint(window.__game.sim); }),
      due: () => page.evaluate(async () => { const { portAt } = await import('./engine/ports.js'), s = window.__game.sim; return portAt(s.data, s.seed, s.leg); }),
      id: () => page.evaluate(() => window.__game.port.place.id),
      at: () => page.evaluate(() => { const { me } = window.__game.port.place; return [Math.round(me.x), Math.round(me.y)].join(); }),
      sail: async (open = false) => { await page.evaluate(() => document.querySelector('#title [data-leg]').click()); await page.waitForSelector('#sail:not([hidden])'); await page.tap(open ? '#sailopen' : '#saillegs'); if (open) await pickStrength(page, 'gentle'); await until('play'); },
      arrive: async () => { await page.evaluate(() => { const s = window.__game.sim; s.god = true; s.ship.hull = 50; s.ship.gold = 300; s.toPort = true; }); await until('port'); },
      stand: async id => { await page.evaluate(id => { const s = window.__game.port.place, p = s.land.places[id]; [s.me.x, s.me.y] = p.at.map(v => v * s.map.px); }, id); await page.waitForFunction(id => { const b = document.getElementById('portdo'); return !b.hidden && b.textContent === window.__game.port.place.land.places[id].button; }, id, { timeout: 4000 }); } };
  };
  const start = async (page, query = '') => { await page.addInitScript(s => { if (!localStorage.getItem('broadside.save')) localStorage.setItem('broadside.save', JSON.stringify(s)); }, SAVE); await page.goto(base + query); };

  await Promise.all(PHONES.map(async ([w, h, side, low]) => { // side by side: each has its own phone
    const { context, page } = await newPage(browser, 2, { width: w, height: h }), k = kit(page), size = `${w} × ${h}`; await start(page);
    await page.addStyleTag({ content: `:root { --safe-l: ${side}px; --safe-r: ${side}px; --safe-b: ${low}px; }` });
    for (const id of DATA.ports.deck) { // PORT-6: at every port everything is on the screen, big enough, and nothing lies on another
      await page.goto(`${base}?port=${id}&seed=3`); await page.addStyleTag({ content: `:root { --safe-l: ${side}px; --safe-r: ${side}px; --safe-b: ${low}px; }` }); await page.evaluate(() => document.querySelector('#title [data-leg]').click()); await k.until('play'); await k.arrive(); await k.walk();
      ok(await k.id() === id, `?port=${id} goes there, ${size}`); await page.evaluate(() => { const s = window.__game.port.place; s.off.clear(); document.querySelector('[data-sign="bottle"]').hidden = false; }); // a test run has no bottle: its place is there all the same
      if (shotsDir) await page.screenshot({ path: join(shotsDir, `port-${id}-${w}.png`) });
      for (const place of ['', 'shipwright', 'tavern', 'bottle', 'castOff']) { // '': where they arrive
        if (place) await k.stand(place); await k.frames(100); if (shotsDir) await page.screenshot({ path: join(shotsDir, `port-${id}-${place || 'arrive'}-${w}.png`) });
        const bad = await page.evaluate(([side, low, place]) => {
          const out = [], box = e => e.getBoundingClientRect(), over = (p, q) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1, all = [...document.querySelectorAll('#portwalk button, #portsay span, #hud .bars, #hud .chip')].filter(e => e.getClientRects().length);
          for (const e of all) { const r = box(e), n = e.id || e.className; if (r.left < side - 0.5 || r.right > innerWidth - side + 0.5 || r.top < 0 || r.bottom > innerHeight - low + 0.5) out.push(`${n} outside`); if (e.tagName === 'BUTTON' && (r.width < 44 || r.height < 44 || e.scrollWidth > e.clientWidth + 1)) out.push(`${n} too small`); }
          all.forEach((a, i) => { for (const b of all.slice(i + 1)) if (over(box(a), box(b))) out.push(`${a.id || a.className} on ${b.id || b.className}`); });
          const signs = [...document.querySelectorAll('#portsigns .islesign')]; if (signs.some(e => !e.getClientRects().length)) out.push('a sign is missing');
          signs.forEach((e, i) => { const r = box(e), n = e.textContent; if (r.left < side || r.right > innerWidth - side || r.top < 0 || r.bottom > innerHeight - low) out.push(`${n} is off the screen`); for (const o of [...all, ...signs.slice(i + 1)]) if (over(r, box(o))) out.push(`${n} on ${o.id || o.textContent}`); });
          if (place && signs.find(e => e.dataset.sign === place).dataset.away) out.push('its own sign points elsewhere');
          return out;
        }, [side, low, place]);
        ok(!bad.length, `PORT-5 ${id}, at ${place || 'the start'}, ${size}: all fits, the signs too ${bad.join(', ')}`);
      }
    }
    await page.goto(base); await page.addStyleTag({ content: `:root { --safe-l: ${side}px; --safe-r: ${side}px; --safe-b: ${low}px; }` }); await k.sail(); const been = [];
    for (const leg of [1, 2]) {
      await k.arrive(); await k.walk(); const was = await k.print(), id = await k.id(); been.push(id);
      ok(id === await k.due() && new Set(been).size === leg, `PORT-6 the stop after leg ${leg} is the one drawn, and not one of before (${been.join()}), ${size}`);
      ok(await page.isHidden('#port') && await page.isVisible('#castoff') && /patched the hull \(\+\d+\)/.test(await page.textContent('#portrepaired')) && await page.textContent('#gold') === '300' && await page.isVisible('#hullno'), `PORT-3 PORT-10 Cast Off, the hull, the gold and what was repaired show, ${size}`);
      for (const [place, screen, back] of [['shipwright', 'shop', '#shopback'], ['tavern', 'tavern', '#tavernmenu [data-tavleave]'], ['bottle', 'bottle', '#bottleback']]) {
        await k.stand(place); const door = await page.evaluate(id => { const p = window.__game.port.place.land.places[id]; return [(p.door || p.at[0]) * 16, p.at[1] * 16].map(Math.round).join(); }, place);
        await page.tap('#portdo'); await k.until(screen); await page.waitForSelector('#portwalk', { state: 'hidden' }); await sleep(LOCK);
        await page.tap(back); await k.walk(); ok(await k.at() === door, `PORT-5 ${place} opens, and back before the same door, ${size}`);
      }
      await openPortList(page, { keys: true }); ok(await page.evaluate(() => document.activeElement.id) === 'shipwright', `PORT-8 with the keyboard the list opens with a button in focus, ${size}`);
      for (const [button, screen, back] of [['#shipwright', 'shop', '#shopback'], ['#tavern', 'tavern', '#tavernmenu [data-tavleave]'], ['#bottlebtn', 'bottle', '#bottleback']]) { await page.tap(button); await k.until(screen); await sleep(LOCK); await page.tap(back); await page.waitForSelector('#port:not([hidden])'); ok(await page.isHidden('#portwalk'), `PORT-8 ${screen} goes back to the open list, ${size}`); }
      await page.tap('#listback'); await k.walk();
      ok(await k.print() === was, `PORT-5 all that walking changed nothing in the run, ${size}`);
      if (leg === 1) await page.tap('#castoff'); else { await k.stand('castOff'); await page.tap('#portdo'); }
      await k.until('play'); await page.waitForSelector('#portwalk', { state: 'hidden' }); ok(await page.evaluate(() => window.__game.sim.leg) === leg + 1, `PORT-3 PORT-7 Cast Off, ${leg === 1 ? 'from anywhere' : 'at the gangway'}, sails leg ${leg + 1}, ${size}`);
    }
    ok(!page.errors.length && !page.remote.length, `no page errors, nothing leaves the server, ${size} ${page.errors.join(' | ')}`); await context.close();
  }));

  { // A thumb, the keys, a phone turned upright, a pick that waits, what the tavern paid, and the ship's looks.
    const { context, page } = await newPage(browser, 2, { width: 852, height: 393 }), k = kit(page); await start(page); await k.sail(); await k.arrive(); await k.walk();
    const cdp = await context.newCDPSession(page), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), x = async () => Number((await k.at()).split(',')[0]);
    const x0 = await x(); await touch('touchStart', [{ x: 300, y: 250, id: 1 }]); await touch('touchMove', [{ x: 240, y: 250, id: 1 }]); await k.frames(400); await touch('touchEnd', []); await k.frames(60); const x1 = await x(); await k.frames(200);
    ok(x1 < x0 - 8 && await x() === x1, `PORT-5 a thumb walks the pirate, and lifting it stops (${x0}, ${x1})`);
    { // PORT-4: the first touch where the right thumb rests, or the first Enter, walks or does nothing; and a second tap on the tavern's Leave doesn't sail
      await page.evaluate(() => { const s = window.__game.port.place; [s.me.x, s.me.y] = s.land.start.map(v => v * s.map.px); }); await k.frames(100); const from = await x();
      await page.keyboard.press('Enter'); await touch('touchStart', [{ x: 760, y: 340, id: 1 }]); await touch('touchMove', [{ x: 700, y: 340, id: 1 }]); await k.frames(150); await touch('touchEnd', []); await k.frames(100);
      ok(await k.mode() === 'port' && await x() < from, 'PORT-4 on arriving, Enter does nothing and the right thumb walks');
      await k.stand('tavern'); await page.tap('#portdo'); await k.until('tavern'); await sleep(LOCK); const l = await page.locator('#tavernmenu [data-tavleave]').boundingBox(); let sails = false;
      for (const u of [0.1, 0.5, 0.9]) sails ||= await page.evaluate(([x, y]) => { const r = document.getElementById('portwalk'), was = r.hidden; r.hidden = false; const c = document.getElementById('castoff').getBoundingClientRect(); r.hidden = was; return x > c.left && x < c.right && y > c.top && y < c.bottom; }, [l.x + l.width * u, l.y + l.height / 2]);
      ok(!sails, 'PORT-4 Cast Off is not where the tavern has its Leave'); await page.tap('#tavernmenu [data-tavleave]'); await k.walk(); await k.stand('castOff'); // away from the tavern, whose button reads the same as the Shipwright's
    }
    for (const [key, less] of [['ArrowLeft', true], ['KeyD', false]]) { const from = await x(); await page.keyboard.down(key); await k.frames(300); await page.keyboard.up(key); await k.frames(60); const to = await x(); ok(less ? to < from - 5 : to > from + 5, `PORT-5 ${key} walks (${from}, ${to})`); }
    for (const key of ['Enter', 'KeyE', 'Space']) { await k.stand('shipwright'); for (let n = 0; n < 24; n++) { await page.keyboard.down(key); await sleep(40); } await page.keyboard.up(key); ok(await k.mode() === 'shop' && await page.evaluate(() => window.__game.sim.ship.gold) === 300, `PORT-5 ${key} goes inside, and held it buys nothing`); await page.tap('#shopback'); await k.walk(); }
    await k.stand('tavern'); const b = await page.locator('#portdo').boundingBox(), thumb = { x: 300, y: 250, id: 1 }; await touch('touchStart', [thumb]); await touch('touchStart', [thumb, { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 }]); await k.frames(80); await touch('touchEnd', []); await k.frames(900); ok(await k.mode() === 'tavern', 'a place\'s button works with the walking thumb down'); await page.tap('#tavernmenu [data-tavleave]'); await k.walk();
    await k.stand('bottle'); const spot = await k.at(); await page.setViewportSize({ width: 393, height: 852 }); await k.until('rotate'); await k.frames(200); await page.setViewportSize({ width: 852, height: 393 }); await k.until('port'); await k.walk(); ok(await k.at() === spot, `PORT-5 the phone upright and back: the same spot (${spot})`);
    await openPortList(page); await page.setViewportSize({ width: 393, height: 852 }); await k.until('rotate'); await page.setViewportSize({ width: 852, height: 393 }); await k.until('port'); await k.frames(200); ok(await page.isVisible('#port'), 'PORT-8 and the open list stays open'); await page.tap('#listback'); await k.walk();
    await page.evaluate(async () => { const { drawItems } = await import('./engine/sim.js'); const s = window.__game.sim; s.tavern.picker = { cards: drawItems(s, 3, [], s.rng.tavern) }; }); await openPortList(page); ok(await page.textContent('#tavernlabel') === 'Tavern (pick waiting)', 'WHL-3 the list says that a pick waits'); await page.tap('#listback'); await k.walk(); ok(await page.textContent('[data-sign="tavern"]') === 'Tavern (pick waiting)', 'WHL-3 and so does the tavern\'s sign');
    await page.evaluate(() => { window.__game.sim.tavern.picker = null; }); await k.stand('tavern'); await page.tap('#portdo'); await k.until('tavern'); await sleep(LOCK); await page.tap('#tavgames .game:nth-child(1)'); await k.until('tide'); await sleep(LOCK); await page.tap('#tideplace'); await sleep(LOCK); await page.tap('#tideleave'); await k.walk(); ok(await page.isVisible('#portpaid') && /High Tide/.test(await page.textContent('#portpaid')), `PORT-10 what leaving the tavern paid (${await page.textContent('#portpaid')})`);
    const shown = await page.evaluate(async () => { const out = []; for (const p of [{}, { sail: 'crimson' }, { trim: 'gold' }, { pattern: 'gold' }, { flag: 'skull' }, { bow: 'swan' }]) { window.__game.save.paint = { sail: 'canvas', trim: 'blue', ...p }; await new Promise(r => setTimeout(r, 120)); for (let n = 0; n < 3; n++) await new Promise(r => requestAnimationFrame(r)); const c = document.getElementById('game'); out.push([window.__game.port.shipLook, c.getContext('2d').getImageData(c.width * 0.6 | 0, 0, c.width * 0.4 | 0, c.height * 0.7 | 0).data.reduce((a, v, i) => (a * 31 + v * (i % 7 + 1)) >>> 0, 7)]); } return out; });
    ok(new Set(shown.map(v => v[1])).size === 6 && shown.every(v => v[0].startsWith('large')), `PORT-7 the large ship is drawn anew for paint, pattern, flag and figurehead (${shown.map(v => v[0]).join(' | ')})`);
    await page.evaluate(() => { window.__game.sim.stowed = 'deckCannons'; }); await openPortList(page); const gone = await page.isHidden('#bottlebtn'); await page.tap('#listback'); await k.walk(); const near = await page.evaluate(async () => { const s = window.__game.port.place, p = s.land.places.bottle; [s.me.x, s.me.y] = p.at.map(v => v * 16); await new Promise(r => setTimeout(r, 150)); for (let n = 0; n < 3; n++) await new Promise(r => requestAnimationFrame(r)); return document.getElementById('portdo').hidden ? '' : document.getElementById('portdo').textContent; }); ok(gone && await page.isHidden('[data-sign="bottle"]') && near !== 'Fill a bottle', 'KEEP-1 one thing stowed: no Bottle button, sign or place' + ` (${gone}, ${near})`);
    ok(!page.errors.length, `no page errors ${page.errors.join(' | ')}`); await context.close();
  }

  { // PORT-9: pictures that don't come: the list, a few tries, then the walk once they do. And the ordinary ship without the large one.
    const context = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, serviceWorkers: 'block' }), page = await context.newPage(), k = kit(page); let asked = 0, off = true;
    await page.route('**/art/port/*.png', r => { asked++; return off ? r.fulfill({ status: 404, body: '' }) : r.continue(); }); await page.route('**/art/portships.bin', r => r.fulfill({ status: 404, body: '' }));
    await start(page); await page.waitForFunction(() => window.__game); await k.sail(); await k.arrive(); await page.waitForSelector('#port:not([hidden])'); await sleep(3000);
    ok(await page.isHidden('#portwalk') && await page.isHidden('#listback') && asked > 0 && asked <= 9, `PORT-9 without its pictures the quick list shows (${asked} requests)`);
    await page.tap('#shipwright'); await k.until('shop'); await sleep(200); await page.tap('#shopback'); await page.waitForSelector('#port:not([hidden])'); off = false;
    await page.waitForSelector('#portwalk:not([hidden])', { timeout: 15000 }); await k.frames(100); ok(await page.evaluate(() => window.__game.port.shipLook.startsWith('small')), 'PORT-9 they come in the end: the walk, with the ordinary ship as the large one is missing'); if (shotsDir) await page.screenshot({ path: join(shotsDir, 'port-small-ship.png') });
    const small = await page.evaluate(async () => { // the quay right under the ship, and her side, with her there and with her away: for longer than the four frames of the water and the lamps take
      const [{ coverScale }, { SIZE, WATER_END }] = await Promise.all([import('./js/view.js'), import('./art/port.js')]), { land, me } = window.__game.port.place, ship = [...land.ship], [X, Y] = ship.map(q => q * 16), { scale, bufW, bufH } = coverScale(innerWidth, innerHeight, devicePixelRatio, ...SIZE), g = document.getElementById('game').getContext('2d');
      const from = (at, size, all) => Math.round(Math.min(Math.max(at - size / 2, 0), all - size)), cx = from(me.x, bufW, SIZE[0]), cy = from(me.y, bufH, SIZE[1]), strip = (y, h) => g.getImageData((X - 50 - cx) * scale, (y - cy) * scale, 100 * scale, h * scale).data.reduce((a, q) => (a * 31 + q) >>> 0, 7);
      const look = async () => { const quay = new Set(), side = new Set(), end = performance.now() + 2500; await new Promise(r => setTimeout(r, 300)); while (performance.now() < end) { await new Promise(r => requestAnimationFrame(r)); quay.add(strip(WATER_END, 10)); side.add(strip(Y - 20, 20)); } return { quay, side }; };
      const there = await look(); land.ship = [-40, ship[1]]; const away = await look(); land.ship = ship; return { quay: [...there.quay].filter(q => !away.quay.has(q)).length, side: [...there.side].filter(q => away.side.has(q)).length, seen: [there.quay.size, away.quay.size, there.side.size, away.side.size] };
    });
    ok(small.quay === 0 && small.side === 0, `PORT-7 the ordinary ship's shadow stops at the quay too (${JSON.stringify(small)})`);
    await sleep(LOCK); await page.tap('#castoff'); await k.until('play'); await context.close();
  }

  { // PORT-6: the Open Sea's three; MID-3: a run taken up again in port is at the same one, at the ship. Fetched ahead in the storm.
    const { context, page } = await newPage(browser, 2, { width: 852, height: 393 }), k = kit(page); await start(page); await k.sail(true); const seen = [];
    for (const tide of [1, 2, 3]) { await page.evaluate(t => { window.__game.sim.leg = t; }, tide); await k.arrive(); await k.walk(); seen.push(await k.id()); ok(await k.id() === await k.due() && /market's crew/.test(await page.textContent('#portrepaired')), `PORT-6 PORT-10 tide ${tide}: ${seen.at(-1)}, and the market's crew`); if (tide < 3) { await page.tap('#castoff'); await k.until('play'); } }
    ok(new Set(seen).size === 3, `PORT-6 none twice on the Open Sea (${seen.join()})`);
    const from = await k.at(); await k.stand('tavern'); await page.reload(); await page.evaluate(() => document.querySelector('#title [data-leg]').click()); await page.waitForSelector('#kept:not([hidden])'); await sleep(LOCK); await page.tap('#keptgo'); await k.until('port'); await k.walk(); ok(await k.at() === from && await k.id() === seen[2], `PORT-6 PORT-11 MID-3 taken up again, it is the same port, from the ship (${from})`);
    ok(!page.errors.length, `no page errors ${page.errors.join(' | ')}`); await context.close();
  }

  { // The autopilot (?auto=1) gets through the ports by itself.
    const { context, page } = await newPage(browser, 2, { width: 852, height: 393 }), k = kit(page); await start(page, '?auto=1&god=1&seed=4'); await k.until('play'); await page.evaluate(() => { window.__game.sim.toPort = true; });
    ok(await page.waitForFunction(() => window.__game.sim.leg === 2 && window.__game.flow.mode === 'play', null, { timeout: 15000 }).then(() => true, () => false), 'the autopilot casts off by itself'); await context.close();
  }
}
