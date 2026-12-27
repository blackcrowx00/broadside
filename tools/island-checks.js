// The start island (ISLE rules) in Chromium: walking there with a real touch, every place's button and the way back,
// the ship at the pier (ISLE-4), a run that ends at home, and that its buttons and signs fit small and large phones.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { newPage } from './browser-kit.js';
import { setSail } from './set-sail.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function checkIsland({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  const { context, page } = await newPage(browser, 2, { width: 852, height: 393 });
  await page.goto(base);
  await page.waitForFunction(() => window.__game);
  await page.evaluate(() => localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: 8830, hull: 'sloop', hulls: ['junkyardRaft', 'sloop', 'galleon'], doubloons: 321 })));
  await page.reload(); await page.waitForFunction(() => window.__game);
  const mode = () => page.evaluate(() => window.__game.flow.mode), home = () => page.waitForFunction(() => window.__game.flow.mode === 'island' && !document.getElementById('isleback').hidden);
  ok(await page.isHidden('#isle') && await page.isHidden('#isleback') && await page.isHidden('#isledo'), 'the title shows none of the island\'s buttons');
  await page.tap('#ashore'); await home();
  ok(await page.textContent('#islebank') === '321 doubloons', 'the bank shows');
  ok(await page.isHidden('#isledo') && await page.isHidden('#hud') && await page.isHidden('#pausebtn'), 'no button away from a place, and none of the sea\'s');
  if (shotsDir) await page.screenshot({ path: join(shotsDir, 'island.png') });
  // ISLE-9: the look changes at a tap, is another picture, and is there after a reload.
  const shot = () => page.evaluate(() => { const c = document.getElementById('game'); return [...c.getContext('2d').getImageData(c.width / 2, c.height * 0.1, 60, 40).data].join(); });
  await page.waitForTimeout(1500); const green = await shot(), words = await page.getAttribute('#islelook', 'aria-label'); if (shotsDir) await page.screenshot({ path: join(shotsDir, 'island-green.png') });
  await page.tap('#islelook'); await page.waitForTimeout(700); const rocky = await shot(); if (shotsDir) await page.screenshot({ path: join(shotsDir, 'island-rocky.png') });
  ok(words === 'Look: Green' && await page.getAttribute('#islelook', 'aria-label') === 'Look: Rocky' && green !== rocky, 'ISLE-9 the button changes the look at once');
  await page.reload(); await page.waitForFunction(() => window.__game); await page.tap('#ashore'); await home();
  ok(await page.getAttribute('#islelook', 'aria-label') === 'Look: Rocky', 'ISLE-9 and the save keeps it');
  await page.keyboard.press('l'); ok(await page.getAttribute('#islelook', 'aria-label') === 'Look: Green', 'ISLE-9 L on a keyboard changes it too'); await page.keyboard.press('l');
  { // ISLE-9: pictures that don't come: the plain tiles, and only a few tries
    const alone = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, serviceWorkers: 'block' }), q = await alone.newPage(); let asked = 0; await q.route('**/art/island/*.png', r => { asked++; return r.fulfill({ status: 404, body: '' }); });
    await q.goto(base); await q.waitForFunction(() => window.__game); await q.tap('#ashore'); await q.waitForTimeout(3500);
    const drawn = await q.evaluate(() => { const c = document.getElementById('game'); return new Set(c.getContext('2d').getImageData(0, c.height / 2 | 0, c.width, 1).data).size > 20; });
    ok(asked > 0 && asked <= 9 && drawn, `ISLE-9 without its pictures the plain tiles show (${asked} requests)`); await alone.close();
  }
  const cdp = await context.newCDPSession(page), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const at = () => page.evaluate(() => [window.__game.island.me.x, window.__game.island.me.y]);
  const from = await at();
  await touch('touchStart', [{ x: 300, y: 250, id: 1 }]); await touch('touchMove', [{ x: 360, y: 250, id: 1 }]); await sleep(300); await touch('touchEnd', []);
  await sleep(60); const now = await at(); await sleep(200);
  ok(now[0] > from[0] + 8 && JSON.stringify(await at()) === JSON.stringify(now), 'a thumb walks the pirate, and lifting it stops');
  const stand = async id => { await page.evaluate(id => { const s = window.__game.island, p = s.data.island.places[id]; [s.me.x, s.me.y] = p.at.map(v => v * 16); }, id); await page.waitForFunction(id => { const b = document.getElementById('isledo'); return !b.hidden && b.textContent === window.__game.island.data.island.places[id].button; }, id); };
  for (const [id, screen, back] of [['ships', 'ships', 'shipsback'], ['shipyard', 'shipyard', 'yardback'], ['voyage', 'voyage', 'voyageback'], ['cave', 'cavestart', 'caveback'], ['museum', 'museum', 'museumback'], ['gunner', 'combos', 'combosback']]) {
    await stand(id); const was = await page.evaluate(id => { const p = window.__game.island.data.island.places[id]; return [(p.door || p.at[0]) * 16, p.at[1] * 16]; }, id);
    ok(await page.textContent('#isledo') === (id === 'voyage' ? 'Read the Voyage log' : id === 'gunner' ? 'Ask about combos' : 'Go inside'), `ISLE-6 ${id}: its button`);
    await page.tap('#isledo'); await page.waitForSelector(`#${screen}:not([hidden])`);
    ok(await page.isHidden('#isle') && await page.isHidden('#isledo'), `${id} opens its screen`);
    await page.tap(`#${back}`); await home();
    ok(JSON.stringify(await at()) === JSON.stringify(was), `${id}: and back before the same door`);
  }
  // With the walking thumb still down: once, and nothing on the screen it opens (tap.js).
  await stand('voyage');
  const b = await page.locator('#isledo').boundingBox(), thumb = { x: 300, y: 250, id: 1 };
  await touch('touchStart', [thumb]); await touch('touchStart', [thumb, { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 }]); await sleep(80); await touch('touchEnd', []); await sleep(500);
  ok(await mode() === 'voyage', 'a place\'s button works with the walking thumb down');
  await page.tap('#voyageback'); await home();
  // A held Enter opens a place and stops there.
  for (const [id, screen, back] of [['voyage', 'voyage', 'voyageback'], ['cave', 'caveStart', 'caveback']]) {
    await stand(id);
    for (let k = 0; k < 24; k++) { await page.keyboard.down('Enter'); await sleep(40); } // past the walk in (ISLE-7)
    await page.keyboard.up('Enter');
    ok(await mode() === screen, `${id}: a held Enter opens it and no more`);
    await page.tap(`#${back}`); await home();
  }
  // ISLE-4: the ship at the pier is the picked one.
  await stand('sail'); await sleep(100);
  const picture = () => page.evaluate(() => { const c = document.getElementById('game'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.reduce((a, v, i) => (a * 31 + v * (i % 7 + 1)) >>> 0, 7); });
  const look = async () => { const seen = new Set(); for (let k = 0; k < 8; k++) { seen.add(await picture()); await sleep(130); } return seen; };
  const sloop = await look();
  await stand('ships'); await page.tap('#isledo'); await page.waitForSelector('#ships:not([hidden])'); await sleep(450);
  await page.evaluate(() => document.querySelector('.hullcard:has([data-hull="galleon"]) .buy').click());
  ok(await page.evaluate(() => window.__game.save.hull) === 'galleon', 'the Galleon is picked');
  await page.tap('#shipsback'); await home(); await stand('sail'); await sleep(100);
  const galleon = await look();
  ok(![...galleon].some(v => sloop.has(v)), 'and lies at the pier in place of the Sloop');
  if (shotsDir) await page.screenshot({ path: join(shotsDir, 'island-pier.png') });
  await page.keyboard.press('Enter'); await page.waitForSelector('#sail:not([hidden])'); ok(await page.isHidden('#isle'), 'OSEA-1 Enter at the pier asks which voyage');
  await page.tap('#sailback'); await home(); await stand('sail'); await page.keyboard.press('Enter'); await page.waitForSelector('#sail:not([hidden])'); await sleep(100); await page.keyboard.press('Enter'); // the first of the two, Three Legs
  await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.sim.tick > 10);
  ok(await page.evaluate(() => window.__game.sim.hull) === 'galleon' && await page.isVisible('#hud') && await page.isHidden('#isle'), 'Enter at the pier sets sail in it');
  await page.tap('#pausebtn'); await page.tap('#quit'); await page.waitForSelector('#over:not([hidden])'); await page.tap('[data-again]'); await home();
  ok(await mode() === 'island', 'after the run, home to the island');
  await page.tap('#isleback'); await page.waitForSelector('#title:not([hidden])');
  await setSail(page); await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await page.tap('#pausebtn'); await page.tap('#quit'); await page.waitForSelector('#over:not([hidden])'); await page.tap('[data-again]'); await page.waitForSelector('#title:not([hidden])');
  ok(true, 'a run from the title ends on the title');
  ok(page.errors.length === 0 && page.remote.length === 0, `no page errors, nothing leaves the server ${page.errors.join(' | ')}`);
  await context.close();
  for (const [w, h, side, low, isNew] of [[568, 320, 0, 0], [568, 320, 0, 0, true], [667, 375, 0, 0], [852, 393, 59, 21], [932, 430, 59, 21]]) {
    const { context, page } = await newPage(browser, 2, { width: w, height: h });
    // The biggest phone, and the smallest a second time, have a new captain, so the cave is still shut there (CAVE-20).
    const shut = w === 932 || isNew;
    if (!shut) await page.addInitScript(() => localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: 8830 })));
    await page.goto(base); await page.addStyleTag({ content: `:root { --safe-l: ${side}px; --safe-r: ${side}px; --safe-b: ${low}px; }` });
    await page.waitForFunction(() => window.__game);
    const cut = await page.evaluate(([side, low]) => [...document.querySelectorAll('#title button, #title p, #title h1')].filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.top < 0 || r.bottom > innerHeight - low || r.left < side || r.right > innerWidth - side); }).map(e => e.id || e.textContent.slice(0, 20)), [side, low]);
    ok(!cut.length, `${w} x ${h}: the title fits ${cut.join(', ')}`);
    await page.tap('#ashore'); await page.waitForSelector('#isleback:not([hidden])'); await sleep(100);
    const signs = await page.evaluate(() => [...document.querySelectorAll('.islesign')].filter(e => { const r = e.getBoundingClientRect(), t = document.getElementById('isleback').getBoundingClientRect(); return (r.right > t.left && r.left < t.right && r.top < t.bottom) || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth; }).map(e => e.textContent));
    ok(!signs.length, `${w} x ${h}: every sign shows from the start ${signs.join(', ')}`);
    const hid = await page.evaluate(() => { const l = document.getElementById('islelook').getBoundingClientRect(); return [...document.querySelectorAll('.islesign')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.left < l.right && l.left < r.right && r.top < l.bottom && l.top < r.bottom; }).map(e => e.textContent); });
    ok(!hid.length, `ISLE-9 ${w} x ${h}: the Look button covers no sign ${hid.join(', ')}`);
    const met = await page.evaluate(() => { const R = [...document.querySelectorAll('.islesign')].map(e => [e.textContent, e.getBoundingClientRect()]).filter(([, r]) => r.width); return R.flatMap(([a, p], i) => R.slice(i + 1).filter(([, q]) => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom).map(([b]) => `${a} on ${b}`)).filter(m => /gunner/.test(m)).join(', '); });
    ok(!met, `ISLE-8 ${w} x ${h}: the gunner's sign lies on no other ${met}`);
    const board = await page.evaluate(() => { // CAVE-20: the board across the cave's mouth, there only while it is shut
      const e = document.querySelector('.islesign.board'); if (e.hidden || !e.offsetParent) return '';
      const s = window.__game.island, a = e.getBoundingClientRect(), n = document.querySelector('[data-sign="cave"]').getBoundingClientRect();
      return `${e.textContent}|${Math.abs((a.left + a.right) / 2 - (n.left + n.right) / 2) < 12 && a.top > n.top}`;
    });
    ok(board === (shut ? 'Opens at level 3|true' : ''), `${w} x ${h}: ${shut ? 'a board on the cave says when it opens' : 'no board on an open cave'} ${board}`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `island-${w}${shut ? '-shut' : ''}.png`) });
    for (const id of ['sail', 'ships', 'shipyard', 'voyage', 'cave', 'cat', 'gunner', 'museum']) {
      await page.evaluate(id => { const s = window.__game.island; [s.me.x, s.me.y] = s.data.island.places[id].at.map(v => v * 16); }, id);
      await page.waitForFunction(([id, shut]) => { const b = document.getElementById('isledo'); return !b.hidden && b.textContent === (shut && id === 'cave' ? 'Opens at level 3' : window.__game.island.data.island.places[id].button); }, [id, shut]);
      const bad = await page.evaluate(([side, low]) => {
        const s = window.__game.island, out = [], R = id => document.getElementById(id).getBoundingClientRect(), a = R('isledo'), b = R('isleback'), l = R('islelook'), c = document.querySelector('#isle .chip').getBoundingClientRect();
        for (const [n, r] of [['button', a], ['Title', b], ['Look', l], ['bank', c]]) if (r.left < side - 0.5 || r.right > innerWidth - side + 0.5 || r.top < 0 || r.bottom > innerHeight - low + 0.5) out.push(`${n} outside`);
        for (const [n, r] of [['button', a], ['Title', b], ['Look', l]]) if (r.width < 44 || r.height < 44) out.push(`${n} too small`);
        const over = (p, q) => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom; if (over(a, b) || over(b, c) || over(l, a) || over(l, b) || over(l, c)) out.push('overlap');
        return out;
      }, [side, low]);
      ok(!bad.length, `${w} x ${h}: at ${id} ${bad.join(', ')}`);
    }
    // The museum (CAVE-36) and the cave's start screen with every start and today's cave (CAVE-38): all of it on the screen, and big enough to tap.
    await page.evaluate(() => { const s = window.__game.save; s.cave = { best: 31, treasures: 2, relics: Object.keys(s && window.__game.island.data.cave.relics).slice(0, 11), day: null }; });
    const fits = id => page.evaluate(([id, side, low]) => [...document.querySelectorAll(`#${id} button, #${id} p, #${id} header span`)].filter(e => { const r = e.getBoundingClientRect(); return r.height && r.width && (r.left < side - 0.5 || r.right > innerWidth - side + 0.5 || r.top < 0 || r.bottom > innerHeight - low + 0.5 || (e.tagName === 'BUTTON' && (r.width < 44 || r.height < 44 || e.scrollWidth > e.clientWidth + 1))); }).map(e => e.textContent), [id, side, low]);
    await page.tap('#isledo'); await page.waitForSelector('#museum:not([hidden])'); await page.tap('[data-relic="relicStar"]');
    ok(/Frozen Star/.test(await page.textContent('#relictext')) && await page.textContent('#museumcount') === '11 of 12', `${w} x ${h}: the museum tells about a relic`);
    const m = await fits('museum'); ok(!m.length, `${w} x ${h}: the museum fits ${m.join(', ')}`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `museum-${w}.png`) });
    await page.tap('#museumback'); await page.waitForSelector('#isleback:not([hidden])');
    // ISLE-8: the old gunner's twelve recipes, whole cards, the last one by scrolling.
    await page.evaluate(() => { const s = window.__game.island; window.__game.save.log = { have: ['grapeshot', 'scrapStorm'] }; [s.me.x, s.me.y] = s.data.island.places.gunner.at.map(v => v * 16); });
    await page.waitForFunction(() => document.getElementById('isledo').textContent === 'Ask about combos'); if (shotsDir) { await sleep(200); await page.screenshot({ path: join(shotsDir, `gunner-${w}.png`) }); }
    await page.tap('#isledo'); await page.waitForSelector('#combos:not([hidden])'); const g = await fits('combos');
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `combos-${w}.png`) });
    const recipes = await page.evaluate(() => { const L = document.getElementById('combolist'), all = [...L.children], box = L.getBoundingClientRect(), cut = all.filter(e => e.scrollWidth > e.clientWidth + 1 || [...e.querySelectorAll('span, b')].some(x => x.scrollWidth > x.clientWidth + 1)).length; L.scrollTop = 1e5; const r = all.at(-1).getBoundingClientRect(); return [all.length, all.filter(e => e.matches('.made')).map(e => e.dataset.combo).join(), cut, r.bottom <= box.bottom + 1 && r.top >= box.top - 1 && box.height > 90].join(); });
    ok(recipes === '12,scrapStorm,0,true' && !g.length, `ISLE-8 ${w} x ${h}: the gunner's recipes fit and scroll (${recipes}) ${g.join(', ')}`);
    await page.tap('#combosback'); await page.waitForSelector('#isleback:not([hidden])');
    // CAT-2, CAT-3: the cat's screen: all on the screen and big enough to tap; try on, buy, take off, and the cat wears it on the island.
    await page.evaluate(() => { const s = window.__game.island; window.__game.save.doubloons = 65; localStorage.setItem('broadside.save', JSON.stringify(window.__game.save)); [s.me.x, s.me.y] = s.data.island.places.cat.at.map(v => v * 16); });
    await page.waitForFunction(() => document.getElementById('isledo').textContent === 'Dress the cat'); await page.tap('#isledo'); await page.waitForSelector('#cat:not([hidden])'); await sleep(450);
    const look = () => page.evaluate(() => document.getElementById('catlook').toDataURL()), bare = await look();
    await page.tap('[data-thing="hatCrown"]'); const crown = await look(), bar = await page.textContent('#catbar'), off = await page.isDisabled('#catdo'); let k = await fits('cat');
    ok(crown !== bare && bar === '65/200' && off && !k.length, `CAT-3 ${w} x ${h}: a crown can be tried on but not paid yet (${bar}) ${k.join(', ')}`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `cat-${w}-try.png`) });
    await page.tap('[data-thing="hatStraw"]'); await page.tap('#catdo'); await sleep(450); await page.tap('[data-thing="bowRed"]'); await page.tap('#catdo'); await sleep(450); k = await fits('cat');
    const kept = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('broadside.save')); return [s.doubloons, s.cat.hat, s.cat.bow].join(); });
    ok(kept === '5,hatStraw,bowRed' && await page.textContent('#catdo') === 'Take off' && !k.length, `CAT-3 ${w} x ${h}: a hat and a bow bought and on (${kept}) ${k.join(', ')}`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `cat-${w}.png`) });
    await page.tap('#catdo'); ok(await look() !== bare && (await page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')).cat.bow)) === '', `CAT-3 ${w} x ${h}: and the bow comes off`);
    await page.tap('#catback'); await page.waitForSelector('#isleback:not([hidden])'); await sleep(1600); if (shotsDir) await page.screenshot({ path: join(shotsDir, `cat-island-${w}.png`) });
    if (!shut) {
      await page.evaluate(() => { const s = window.__game.island; [s.me.x, s.me.y] = s.data.island.places.cave.at.map(v => v * 16); }); await page.waitForFunction(() => document.getElementById('isledo').textContent === 'Go inside'); await sleep(450);
      await page.tap('#isledo'); await page.waitForSelector('#cavestart:not([hidden])'); await page.tap('[data-from="day"]');
      ok(/same cave/.test(await page.textContent('#cavedaynote')) && await page.locator('#cavefrom button').count() === 6, `${w} x ${h}: today's cave can be picked`);
      const c = await fits('cavestart'); ok(!c.length, `${w} x ${h}: the start screen fits ${c.join(', ')}`);
      await page.tap('[data-gun="grape"]'); await page.waitForFunction(() => window.__game.cave); ok(await page.evaluate(() => /^\d{4}-\d\d-\d\d$/.test(window.__game.cave.day) && window.__game.cave.level === 1), 'and opens at level 1');
    }
    await context.close();
  }
  // CAVE-20: who gets the caves with the update has the card on the title, once; others never.
  for (const [who, save, due] of [['level 3', { captainXp: 340 }, true], ['level 3 and been down', { captainXp: 340, cave: { best: 2 } }, false], ['level 2', { captainXp: 120 }, false], ['level 20', { captainXp: 8830 }, false]]) {
    const { context, page } = await newPage(browser, 2, { width: 568, height: 320 }); await page.goto(base); await page.waitForFunction(() => window.__game);
    await page.evaluate(s => localStorage.setItem('broadside.save', JSON.stringify({ version: 3, ...s })), save); await page.reload(); await page.waitForFunction(() => window.__game); await page.waitForTimeout(150);
    const mode = () => page.evaluate(() => window.__game.flow.mode), first = await mode(); let after = ''; if (first === 'news') { await page.tap('#newslater'); await page.waitForSelector('#title:not([hidden])'); await page.reload(); await page.waitForFunction(() => window.__game); await page.waitForTimeout(150); after = await mode(); }
    ok(first === (due ? 'news' : 'title') && (!due || after === 'title') && !page.errors.length, `CAVE-20 ${who}: ${due ? 'the card shows on the title, once' : 'no card'} (${first} ${after})`); await context.close();
  }

  { // CAVE-20: a phone whose storage is full never gets the card on the title, so nobody is stuck on it
    const { context, page } = await newPage(browser, 2, { width: 568, height: 320 }); await page.goto(base); await page.waitForFunction(() => window.__game);
    await page.evaluate(() => localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: 340 })));
    await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    await page.reload(); await page.waitForFunction(() => window.__game); await page.waitForTimeout(150);
    const mode = () => page.evaluate(() => window.__game.flow.mode), first = await mode(); await page.tap('#ashore'); await page.waitForTimeout(100); await page.tap('#isleback'); await page.waitForTimeout(150);
    ok(first === 'title' && await mode() === 'title' && !page.errors.length, `CAVE-20 full storage: no card on the title, and none after the island (${first} ${await mode()})`); await context.close();
  }

  // CAVE-20 in one visit: shut, the board and the Voyage log; then a run that reaches level 3, and it is open at home.
  // The results of that run (RUN-9) fit too, with one or two levels gained, a badge, and a full ship's weapons.
  for (const [w, h] of [[568, 320], [667, 300], [734, 316], [667, 375]]) for (const two of [false, true]) {
    const { context, page } = await newPage(browser, 2, { width: w, height: h }), size = `${w} x ${h}, ${two ? 'two levels' : 'one level'}`;
    await page.goto(base); await page.waitForFunction(() => window.__game);
    await page.evaluate(async two => {
      const { costOf } = await import('./engine/captain.js'), { DATA } = await import('./data/index.js');
      let xp = -1; for (let l = 1; l <= (two ? 2 : 3); l++) xp += costOf(DATA, l);
      localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: xp, hull: 'sloop', sailed: { sloop: 1190 } })); // the first badge is a moment away
    }, two);
    await page.reload(); await page.waitForFunction(() => window.__game);
    await page.tap('#ashore'); await page.waitForSelector('#isleback:not([hidden])');
    const stand = id => page.evaluate(id => { const s = window.__game.island; [s.me.x, s.me.y] = s.data.island.places[id].at.map(v => v * 16); }, id);
    const words = t => page.waitForFunction(t => !document.getElementById('isledo').hidden && document.getElementById('isledo').textContent === t, t, { timeout: 5000 }).then(() => true, () => false);
    await stand('cave');
    const shutNow = await words('Opens at level 3') && await page.isVisible('.islesign.board');
    await page.tap('#isledo'); await page.waitForFunction(() => window.__game.flow.mode !== 'island');
    const led = await page.evaluate(() => window.__game.flow.mode);
    ok(shutNow && led === 'voyage', `${size}: below level 3 the board hangs, and the button leads to the Voyage log (${led})`);
    if (led !== 'voyage') { await context.close(); continue; }
    await page.tap('#voyageback'); await stand('sail'); await words('Set sail'); await page.tap('#isledo'); await page.tap('#saillegs'); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await page.tap('#pausebtn'); await page.waitForSelector('#pause:not([hidden])');
    await page.evaluate(two => { const s = window.__game.sim; s.tick = s.data.sim.tickHz * 60 * (two ? 30 : 3); }, two);
    await page.tap('#quit'); await page.waitForSelector('#news:not([hidden])');
    ok(await page.evaluate(() => document.getElementById('over').hidden && [...document.querySelectorAll('#news button, #news .newscard')].every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })), `${size}: the card says that the caves are open, and fits`);
    if (shotsDir) await page.screenshot({ path: `${shotsDir}/news-${w}.png` });
    await page.tap('#newslater'); await page.waitForSelector('#over:not([hidden])');
    const up = await page.textContent('#overup'), badge = await page.isVisible('#overbadge');
    ok(/^Level 3: .*the caves/.test(up) && /Sloop/.test(up) === two && badge, `${size}: the results say so (${up})`);
    for (const rows of [1, 9, 12]) {
      const out = await page.evaluate(rows => {
        const table = document.getElementById('overdmg'), body = table.querySelector('tbody'); while (body.children.length < rows) body.append(body.children[0].cloneNode(true));
        table.classList.toggle('many', rows > 9);
        return [...document.querySelectorAll('#over button, #over h2, #over p, #over table, #over .sum')].filter(e => e.offsetParent).filter(e => { const r = e.getBoundingClientRect(); return r.top < 0 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight; }).map(e => e.id || e.textContent.slice(0, 20));
      }, rows);
      ok(!out.length, `${size}: the results fit with ${rows} weapon${rows > 1 ? 's' : ''} ${out.join(', ')}`);
      if (shotsDir) await page.screenshot({ path: join(shotsDir, `over-${w}x${h}-${two ? 2 : 1}-${rows}.png`) });
    }
    await page.tap('[data-again]'); await page.waitForSelector('#isleback:not([hidden])'); await stand('cave');
    ok(await words('Go inside') && !await page.isVisible('.islesign.board'), `${size}: home again, the board is gone and the cave is open`);
    ok(!page.errors.length, `${size}: no page errors ${page.errors.join(' | ')}`);
    await context.close();
  }
}
