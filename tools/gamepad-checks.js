// The gamepad (GPAD rules) in Chromium, with a pretend one: a run, its menus, every screen between runs, the island
// and the cave, without a single touch. On its own: node tools/browser-check.js --only gamepad
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { newPage, openPortList } from './browser-kit.js';
import { setSail } from './set-sail.js';
import { DATA } from '../web/data/index.js';

const sleep = ms => new Promise(r => setTimeout(r, ms)), LOCK = 500;
const SAVE = { version: 3, doubloons: 5000, captainXp: 8830, bossWins: 1, hull: 'sloop', hulls: ['junkyardRaft', 'sloop'] };
export async function checkGamepad({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  await Promise.all([{ width: 568, height: 320 }, { width: 852, height: 393 }].map(async size => { // side by side: each has its own phone
    const { context, page } = await newPage(browser, 2, size), at = ` at ${size.width} × ${size.height}`;
    await page.addInitScript(() => {
      const g = window.__pad = { index: 0, id: 'pretend', mapping: 'standard', connected: false, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
      Object.defineProperty(navigator, 'getGamepads', { value: () => [g.connected ? g : null], configurable: true });
      window.__awake = 0; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { window.__awake++; const l = new EventTarget(); l.release = async () => { window.__awake--; }; return l; } } });
    });
    const set = (b, v) => page.evaluate(([b, v]) => { window.__pad.buttons[b] = { pressed: v, value: +v }; }, [b, v]);
    const frames = n => page.evaluate(n => new Promise(r => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n);
    const press = async b => { await set(b, true); await frames(3); await set(b, false); await frames(3); };
    const stick = (x, y) => page.evaluate(([x, y]) => { window.__pad.axes[0] = x; window.__pad.axes[1] = y; }, [x, y]);
    const mode = () => page.evaluate(() => window.__game.flow.mode), on = () => page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? a.id || a.textContent.trim().slice(0, 30) : ''; });
    const until = m => page.waitForFunction(m => window.__game.flow.mode === m, m, { timeout: 5000 }).then(() => sleep(LOCK));
    const shot = async n => { if (shotsDir) await page.screenshot({ path: join(shotsDir, `gamepad-${n}-${size.width}.png`) }); };
    // The way from the marked button to another, by the game's own rule: [the next push or -1, the buttons no push leads to].
    const way = sel => page.evaluate(async sel => {
      const { nextBox } = await import('./js/gamepad.js'), root = document.activeElement.closest('.screen'), all = [...root.querySelectorAll('button, input[type=range]')].filter(e => !e.disabled && e.getClientRects().length), boxes = all.map(e => e.getBoundingClientRect());
      const first = new Map([[all.indexOf(document.activeElement), -1]]), line = [...first.keys()];
      for (const i of line) for (const [dir, b] of [['up', 12], ['down', 13], ['left', 14], ['right', 15]]) { if (all[i].type === 'range' && b > 13) continue; const rest = boxes.map((_, k) => k).filter(k => k !== i), k = rest[nextBox(boxes[i], rest.map(k => boxes[k]), dir)]; if (k != null && !first.has(k)) { first.set(k, first.get(i) < 0 ? b : first.get(i)); line.push(k); } }
      return [sel ? first.get(all.indexOf(document.querySelector(sel))) ?? null : -1, all.filter((_, i) => !first.has(i)).map(e => e.id || e.textContent.trim().slice(0, 20))];
    }, sel);
    const reach = async sel => { for (let k = 0; k < 40; k++) { const [b] = await way(sel); if (b === -1) return true; if (b == null) return false; await press(b); } return false; };
    const all = async name => { const [, lost] = await way(); ok(!lost.length, `GPAD-3 every button of ${name} can be reached${at}${lost.length ? `: not ${lost.join(', ')}` : ''}`); };

    await page.goto(`${base}?seed=9&god=0`); await page.evaluate(s => localStorage.setItem('broadside.save', JSON.stringify(s)), SAVE); await page.reload(); await page.waitForFunction(() => window.__game); await frames(3);
    ok(!await page.evaluate(() => document.body.classList.contains('padon')), `GPAD-6 without a gamepad nothing is marked${at}`);
    await page.evaluate(() => { window.__pad.connected = true; }); await press(0); ok(await mode() === 'title' && /Set sail/i.test(await on()), `GPAD-5 the first press only wakes it, on Set sail${at}`); await shot('title'); await all('the title');
    // Every button of the title can be reached, and every screen from it opens and goes back.
    for (const [sel, screen] of [['#title [data-ships]', 'ships'], ['#title [data-yard]', 'shipyard'], ['#rankbtn', 'voyage'], ['#stormbtn', 'storm'], ['#accountbtn', 'account'], ['#version', 'playtest']]) {
      const there = await reach(sel); await press(0); const open = await mode(); await sleep(LOCK); if (screen === 'ships') await shot('ships'); await all(screen); await press(1); await frames(3); ok(there && open === screen && await mode() === 'title', `GPAD-3 GPAD-4 ${screen} opens with A and closes with B${at}${there ? '' : ' (not reached)'}`);
    }
    await reach('#title [data-ships]'); await press(0); await sleep(LOCK);
    for (const [sel, screen] of [['#shipsparts', 'fittings'], ['#shipshaul', 'hauls'], ['#shipscaptains', 'captains']]) { const there = await reach(sel); await press(0); const open = await mode(); await sleep(LOCK); await all(screen); await press(1); ok(there && open === screen && await mode() === 'ships', `GPAD-4 ${screen} and back to the ships${at}`); await sleep(LOCK); }
    ok(await reach('[data-paint="trim:red"]'), `GPAD-3 the paint can be reached${at}`); await press(0); await frames(3); ok(await page.evaluate(() => { const b = document.activeElement, r = b.getBoundingClientRect(); return b.getAttribute('aria-pressed') === 'true' && r.top >= 0 && r.bottom <= innerHeight; }), `it is pressed, still marked, and on screen${at}`); await shot('paint');
    await press(1); ok(await mode() === 'title', `back at the title${at}`);

    // A run: steer, pause, a level-up while steering, a chest, the port and the tavern's slider.
    await reach('#title [data-leg]'); await press(0); await until('sail'); await sleep(LOCK); await all('sail'); ok(await reach('#sailopen'), `GPAD-3 OSEA-1 the Open Sea can be reached${at}`);
    await press(0); await until('strength'); await sleep(LOCK); await shot('strength'); await all('strength'); const there = []; for (const id of Object.keys(DATA.openSea.strengths)) there.push(await reach(`[data-strength="${id}"]`)); ok(there.every(Boolean), `GPAD-3 OSEA-20 each strength can be reached${at}`); await press(1); await until('sail'); ok(await mode() === 'sail', `GPAD-4 OSEA-20 B goes back to the voyages${at}`);
    await reach('#sailopen'); await press(0); await until('strength'); await sleep(LOCK); await reach('[data-strength="medium"]'); await press(0); await until('play'); ok(await page.evaluate(() => window.__game.sim.strength) === 'medium', `OSEA-20 A sails the one that is marked${at}`);
    await press(9); await until('paused'); await reach('#quit'); await press(0); await page.waitForSelector('#over:not([hidden])', { timeout: 9000 }); await sleep(LOCK); await reach('#over [data-again]'); await press(0); await until('title'); await sleep(LOCK); await reach('#title [data-leg]'); await press(0); await until('sail'); await sleep(LOCK); await press(1); await until('title'); await sleep(LOCK); await reach('#title [data-leg]'); await press(0); await until('sail'); await sleep(LOCK); await reach('#saillegs'); await press(0); await until('play'); await stick(1, 0); await sleep(700); const v = await page.evaluate(() => [window.__game.sim.ship.vx, window.__game.sim.ship.vy, window.__awake]); ok(v[0] > 40 && Math.abs(v[1]) < 5, `GPAD-1 the stick steers (${v[0].toFixed(0)} px a second)${at}`); ok(v[2] === 1, `GPAD-7 the screen is kept on${at}`);
    await page.evaluate(() => { const s = window.__game.sim; s.ship.xp = s.ship.xpNext; const f = s.gems; f.n = f.n; }); await page.evaluate(async () => { const { dropGem } = await import('./engine/sim.js'); const s = window.__game.sim; dropGem(s, s.ship.x, s.ship.y, 5); });
    await until('levelUp'); const card = await on(); await sleep(900); ok(await on() === card && card, `GPAD-3 a stick still held doesn't move the choice (${card.slice(0, 14)})${at}`); await shot('levelup'); await all('the level-up');
    await stick(0, 0); await frames(3); await press(15); ok(await on() !== card, `then it moves${at}`); await press(1); ok(await mode() === 'levelUp', `GPAD-4 B doesn't skip a level-up${at}`); await press(0); await frames(3); ok(await mode() === 'play' || (await mode()) === 'levelUp', `A picks the card${at}`);
    while (await mode() === 'levelUp') { await sleep(LOCK); await press(0); }
    await press(9); ok(await mode() === 'paused' && await page.isVisible('#pause .padhint') && await page.evaluate(() => window.__awake) === 0, `GPAD-2 GPAD-6 Start pauses, and the menu says what the buttons do${at}`); await shot('pause'); await all('the pause menu');
    ok(await page.evaluate(() => { const e = document.querySelector('#pause'); return e.scrollHeight <= e.clientHeight + 1; }), `the pause menu fits${at}`); await press(9); ok(await mode() === 'play', `Start goes on${at}`);
    const unplug = async wait => { await page.evaluate(() => { window.__pad.connected = false; }); await frames(wait); await page.evaluate(() => { dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad: window.__pad })); }); await frames(3); };
    for (const wait of [0, 3]) { await unplug(wait); ok(await mode() === 'paused', `GPAD-5 it goes away: the game pauses (told ${wait} frames later)${at}`); await page.evaluate(() => { window.__pad.connected = true; }); await press(0); await press(1); ok(await mode() === 'play', `and it wakes again${at}`); }
    await page.touchscreen.tap(300, 200); await unplug(3); ok(await mode() === 'play', `GPAD-5 a player who went back to touch isn't paused${at}`); await page.evaluate(() => { window.__pad.connected = true; }); await press(0);
    await page.evaluate(() => { const s = window.__game.sim; s.god = true; s.ship.gold = 200; s.toPort = true; }); await until('port'); await press(1); ok(await mode() === 'port', `GPAD-4 B doesn't cast off${at}`); await shot('port');
    // PORT-5: the stick walks, A goes inside, B comes back; the open list closes with B.
    const quay = () => page.waitForSelector('#quicklist', { state: 'visible', timeout: 5000 }).then(() => sleep(LOCK)), pirate = () => page.evaluate(() => window.__game.port.place.me.x); await quay(); const x0 = await pirate(); await stick(-1, 0); await sleep(400); await stick(0, 0); ok(await pirate() < x0 - 8, `GPAD-1 PORT-5 the stick walks about the port${at}`);
    await page.evaluate(() => { const s = window.__game.port.place, p = s.land.places.shipwright; [s.me.x, s.me.y] = p.at.map(v => v * 16); }); await frames(3); await press(0); await until('shop'); await press(1); await until('port'); await quay(); ok(await page.isVisible('#portwalk'), `GPAD-8 PORT-5 A goes inside, B comes back to the walk${at}`);
    await openPortList(page); await press(1); ok(await page.isVisible('#port'), `GPAD-6 after a touch B only brings the mark back${at}`); await press(1); await quay(); ok(await mode() === 'port' && await page.isHidden('#port'), `GPAD-4 PORT-8 B closes the open list, and no more${at}`); await openPortList(page); await press(1); await all('the port');
    await reach('#shipwright'); await press(0); await until('shop'); await all('the Shipwright'); await reach('#shopreroll'); await page.touchscreen.tap(2, size.height - 2); const gold = () => page.evaluate(() => window.__game.sim.ship.gold), g0 = await gold(); await press(0); const g1 = await gold(); await reach('#shopreroll'); await press(0);
    ok(g1 === g0 && await gold() < g0 && await page.evaluate(() => document.body.classList.contains('padon')), `GPAD-6 after a touch the first press only brings the mark back; the next one buys (${g0}, ${g1}, ${await gold()})${at}`); await press(1); await until('port');
    ok(await reach('#tavern'), `the tavern can be reached${at}`); await press(0); await until('tavern'); ok(await reach('#tavgames .game:nth-child(1)'), `its games too${at}`); await press(0); await sleep(LOCK); await frames(3);
    if (await page.isVisible('#tiderange')) { await all('High Tide'); await reach('#tiderange'); const was = await page.inputValue('#tiderange'); await press(15); const more = await page.inputValue('#tiderange'); await press(14); ok(Number(more) === Number(was) + 1 && await page.inputValue('#tiderange') === was, `GPAD-3 left and right move the stake${at}`); } else ok(false, `High Tide's stake shows${at}`);
    await press(1); await sleep(LOCK); await reach('#tavgames .game:nth-child(4)'); await press(0); await until('kegs'); await all('Three Kegs'); await reach('#kegs .big'); await press(0); await sleep(700); const k = () => page.evaluate(() => { const t = window.__game.sim.tavern; return !!t.kegs; }), on0 = await k(); await press(0); await press(0);
    ok(on0 && await k() && await mode() === 'kegs', `GPAD-3 A while the kegs swap never leaves the stake${at}`); await page.waitForFunction(() => [...document.querySelectorAll('#kegs button')].some(b => !b.disabled && b.getClientRects().length && !b.closest('header')), null, { timeout: 15000 }); await sleep(LOCK); await press(0); await sleep(LOCK); ok(!await k() || await mode() === 'kegs', `then a keg can be picked${at}`); await press(1);
    await sleep(LOCK); ok(await mode() === 'tavern', `B: back to the tavern${at}`); await sleep(LOCK); await press(1); ok(await mode() === 'port', `B: back to the port${at}`); await sleep(LOCK); ok(await reach('#listcastoff'), `Cast Off can be reached${at}`); await press(0); await until('play');
    await page.touchscreen.tap(300, 200); ok(!await page.evaluate(() => document.body.classList.contains('padon')), `GPAD-6 a touch takes the marks away${at}`);

    // The island and the cave.
    await page.reload(); await page.waitForFunction(() => window.__game); await page.evaluate(() => { window.__pad.connected = true; }); await press(0); await reach('#ashore'); await press(0); await until('island'); const x = await page.evaluate(() => window.__game.island.me.x); await stick(1, 0); await sleep(300); await stick(0, 0); ok(await page.evaluate(x => window.__game.island.me.x > x + 5, x), `GPAD-8 the stick walks on the island${at}`); await press(1); ok(await mode() === 'title', `GPAD-8 B on the island goes to the title${at}`); await reach('#ashore'); await press(0); await until('island');
    await page.evaluate(() => { const s = window.__game.island; [s.me.x, s.me.y] = s.data.island.places.cat.at.map(v => v * 16); }); await page.waitForFunction(() => { const b = document.getElementById('isledo'); return !b.hidden && b.textContent === 'Dress the cat'; }); await press(0); await until('cat');
    const tried = await reach('[data-thing="hatWool"]'); await press(0); await frames(3); await all('the cat\'s screen'); await press(1); await frames(3); ok(tried && await mode() === 'island', `CAT-2 GPAD-4 the cat's screen opens with A, and B goes back to the island${at}`); await sleep(LOCK);
    await page.evaluate(() => { const s = window.__game.island, p = s.data.island.places.cave; [s.me.x, s.me.y] = p.at.map(v => v * 16); }); await page.waitForFunction(() => { const b = document.getElementById('isledo'); return !b.hidden && b.textContent === 'Go inside'; }); await press(0); await until('caveStart'); await shot('cavestart'); await all('the cave\'s start'); ok(await reach('#caveguns .cavegun:nth-child(2)'), `a cave gun can be reached${at}`); await press(0); await until('cave');
    const cave = () => page.evaluate(() => { const s = window.__game.cave; return [s.shots, s.bombs, s.food, s.me.x, s.me.y]; }); await page.evaluate(() => { const s = window.__game.cave; s.god = true; s.shots = 20; s.bombs = 2; });
    const c0 = await cave(); await stick(0.95, 0.3); await sleep(250); await stick(0, 0); await set(2, true); await sleep(1500); await set(2, false); await press(1); const c1 = await cave(); ok(c1[0] < c0[0] - 1 && c1[1] === c0[1] - 1 && Math.hypot(c1[3] - c0[3], c1[4] - c0[4]) > 3, `GPAD-8 walk, fire while held, and one bomb (${c0} -> ${c1})${at}`);
    await press(9); ok(await mode() === 'cavePaused' && await page.isVisible('#cavepause .padhint'), `GPAD-2 Start pauses the cave${at}`); await shot('cavepause'); ok(await page.evaluate(() => { const e = document.querySelector('#cavepause'); return e.scrollHeight <= e.clientHeight + 1; }), `that menu fits${at}`); await press(1); ok(await mode() === 'cave', `B goes on${at}`);
    ok(!page.errors.length && !page.remote.length, `no page errors${at}${page.errors.length ? `: ${page.errors.slice(0, 3)}` : ''}`);
    await context.close();
  }));
  // MOVE-1: a phone that never says it was turned is seen all the same.
  const { context, page } = await newPage(browser, 1, { width: 667, height: 375 });
  await page.addInitScript(() => { MediaQueryList.prototype.addEventListener = MediaQueryList.prototype.addListener = () => {}; });
  await page.goto(base); await page.waitForFunction(() => window.__game); await setSail(page); await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await page.setViewportSize({ width: 375, height: 667 }); await sleep(200); ok(await page.evaluate(() => window.__game.flow.mode) === 'rotate', 'MOVE-1 turned upright without a word: "Turn your phone" shows');
  await page.setViewportSize({ width: 667, height: 375 }); await sleep(200); ok(await page.evaluate(() => window.__game.flow.mode) === 'paused', 'MOVE-1 and back: paused, until Continue');
  await context.close();
}
