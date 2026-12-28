// The cave on foot (CAVE rules) in Chromium: from the title with real touches, both thumbs at once, the ladder's
// question, the results, and that its buttons clear each other and the safe areas on small and large phones.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { newPage } from './browser-kit.js';
import { setSail } from './set-sail.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function checkCave({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  const mode = page => page.evaluate(() => window.__game.flow.mode);
  const errors = (page, what) => ok(page.errors.length === 0 && page.remote.length === 0, `${what}: no page errors, nothing leaves the server${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  {
    const { context, page } = await newPage(browser, 2, { width: 852, height: 393 });
    await page.addInitScript(() => { if (!localStorage.getItem('broadside.save')) localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: 8830, doubloons: 7 })); }); // the cave is open (CAVE-20)
    await page.goto(`${base}?seed=15`);
    await page.waitForFunction(() => window.__game);
    ok(await page.isHidden('#cavefire') && await page.isHidden('#cavedo') && await page.isHidden('#cavehud'), 'the title shows none of the cave\'s buttons');
    const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')));
    const toCave = async () => { await page.evaluate(() => { const s = window.__game.island; [s.me.x, s.me.y] = [18.5 * 16, 7.4 * 16]; }); await page.waitForSelector('#isledo:not([hidden])'); await page.tap('#isledo'); await page.waitForSelector('#cavestart:not([hidden])'); };
    await page.tap('#ashore'); await toCave();
    ok(await page.locator('.cavegun').count() === 3, 'three guns to choose from');
    await page.tap('#caveback'); await page.waitForSelector('#isleback:not([hidden])');
    await toCave(); await page.tap('[data-gun="grape"]');
    await page.waitForSelector('#cavefire:not([hidden])');
    ok(await page.evaluate(() => window.__game.cave.gun === 'grape' && window.__game.cave.level === 1), 'down on level 1 with the grapeshot');
    ok(await page.evaluate(() => { const r = document.getElementById('cavefire').getBoundingClientRect(); return r.right < innerWidth / 4 && r.top > innerHeight / 2; }), 'Fire is at the bottom left');
    // One thumb walks while the other fires.
    const cdp = await context.newCDPSession(page), box = await page.locator('#cavefire').boundingBox();
    const fire = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 }, touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const from = await page.evaluate(() => { const c = window.__game.cave; c.foes.length = 0; return { y: c.me.y, x: c.me.x, shots: c.shots }; });
    await touch('touchStart', [{ x: 250, y: 200, id: 1 }]);
    await touch('touchMove', [{ x: 250, y: 260, id: 1 }]);
    await sleep(150);
    await touch('touchStart', [{ x: 250, y: 260, id: 1 }, fire]);
    await sleep(250);
    const mid = await page.evaluate(() => ({ y: window.__game.cave.me.y, shots: window.__game.cave.shots, pad: window.__game.pad.active }));
    ok(mid.y > from.y + 4 && mid.pad, `the pad walks (${from.y.toFixed(0)} to ${mid.y.toFixed(0)})`);
    ok(mid.shots < from.shots, 'and Fire works with the other thumb down');
    await touch('touchEnd', []);
    await sleep(80);
    const still = await page.evaluate(() => [window.__game.cave.me.x, window.__game.cave.me.y, window.__game.cave.shots]);
    await sleep(700);
    ok(JSON.stringify(await page.evaluate(() => [window.__game.cave.me.x, window.__game.cave.me.y, window.__game.cave.shots])) === JSON.stringify(still), 'thumbs up: it stands still and stops firing');
    // The ladder's button with the walking thumb still down: once, and nothing on the screen it opens (tap.js).
    await page.evaluate(() => { const c = window.__game.cave; c.me.x = (c.up % c.map.w + 0.5) * 16; c.me.y = (Math.floor(c.up / c.map.w) + 0.5) * 16; });
    await page.waitForSelector('#cavedo:not([hidden])');
    const b2 = await page.locator('#cavedo').boundingBox(), leave = { x: b2.x + b2.width / 2, y: b2.y + b2.height / 2, id: 2 }, pad = { x: 250, y: 200, id: 1 };
    await touch('touchStart', [pad]); await touch('touchStart', [pad, leave]); await sleep(80); await touch('touchEnd', []); await sleep(80);
    ok(await mode(page) === 'caveAsk', 'the ladder\'s button works with the walking thumb down');
    await sleep(450);
    ok(await mode(page) === 'caveAsk', 'and does nothing more');
    await page.tap('#cavestay'); await page.waitForSelector('#caveask', { state: 'hidden' });
    await page.mouse.move(fire.x, fire.y); await page.mouse.down(); await sleep(60); await page.mouse.move(fire.x + 300, fire.y - 100); await page.mouse.up(); await sleep(60);
    still[2] = await page.evaluate(() => window.__game.cave.shots); await sleep(600);
    ok(await page.evaluate(() => window.__game.cave.shots) === still[2], 'a mouse that slides off Fire stops firing');
    await page.evaluate(() => { const c = window.__game.cave; c.shots = 6; });
    still[2] = 6;
    // By keyboard.
    await page.keyboard.down('ArrowRight'); await sleep(60); await page.keyboard.up('ArrowRight'); await page.keyboard.press('Space'); await sleep(80);
    ok(await page.evaluate(n => window.__game.cave.shots === n - 1, still[2]), 'Space fires too');
    // The bomb and the bag (CAVE-28, CAVE-29), with the walking thumb down and by key; and a weapon to take (CAVE-24).
    await page.evaluate(() => { const c = window.__game.cave; c.foes.length = 0; c.bombs = 3; c.food = 2; c.me.hp = 20; });
    const at = async id => { const b = await page.locator(id).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 }; }, bag = () => page.evaluate(() => { const c = window.__game.cave; return [c.bombs, c.food, c.me.hp].join(); });
    for (const [id, want] of [['#cavebomb', '2,2,20'], ['#caveeat', '2,1,32']]) { const b = await at(id); await touch('touchStart', [pad]); await touch('touchStart', [pad, b]); await sleep(60); await touch('touchEnd', []); await sleep(500); ok(await bag() === want, `${id} works with the other thumb down, once (${await bag()})`); }
    await page.keyboard.press('b'); await sleep(80); await page.keyboard.press('f'); await sleep(80); ok(await bag() === '1,0,44', `and by B and F (${await bag()})`);
    await page.evaluate(() => { const c = window.__game.cave; c.foes.length = 0; c.arm0 = { t: c.up + c.map.w, kind: 'axe' }; c.me.x = (c.up % c.map.w + 0.5) * 16; c.me.y = (Math.floor(c.up / c.map.w) + 2.3) * 16; });
    await page.waitForFunction(() => document.getElementById('cavedo').textContent === 'Take Rusty Axe'); await page.tap('#cavedo');
    await page.waitForFunction(() => document.getElementById('cavesword').textContent === 'Rusty Axe'); ok(await page.evaluate(() => window.__game.cave.arm0.kind) === 'sword', 'Take swaps the weapons');
    await page.evaluate(() => { const c = window.__game.cave; c.arm = 'sword'; c.arm0 = null; });
    // The ladder asks before it ends the trip.
    const toLadder = () => page.evaluate(() => { const c = window.__game.cave; c.foes.length = 0; c.me.x = (c.up % c.map.w + 0.5) * 16; c.me.y = (Math.floor(c.up / c.map.w) + 0.5) * 16; });
    await page.evaluate(() => { window.__game.cave.gold = 42; });
    await toLadder(); // the button may still say "Take" for a frame, from the weapon before
    ok(await page.waitForFunction(() => { const b = document.getElementById('cavedo'); return !b.hidden && b.textContent === 'Leave the cave'; }, null, { timeout: 5000 }).then(() => true, () => false), 'at the ladder its button shows');
    await page.tap('#cavedo'); await page.waitForSelector('#caveask:not([hidden])');
    ok((await page.textContent('#caveasktext')).includes('42 gold') && await page.isHidden('#cavefire'), 'it asks first');
    await page.tap('#cavestay'); await page.waitForSelector('#caveask', { state: 'hidden' });
    ok(await mode(page) === 'cave', 'Stay goes on');
    // A way down, by its button.
    await page.evaluate(() => { const c = window.__game.cave; c.way = { t: c.up + c.map.w, falls: 0 }; c.me.y = (Math.floor(c.up / c.map.w) + 1.5) * 16; });
    await page.waitForFunction(() => document.getElementById('cavedo').textContent === 'Climb down' && !document.getElementById('cavedo').hidden);
    await page.tap('#cavedo');
    await page.waitForFunction(() => window.__game.cave.level === 2);
    ok(true, 'Climb down goes to level 2');
    await page.tap('#pausebtn'); await page.waitForSelector('#cavepause:not([hidden])');
    const t = await page.evaluate(() => window.__game.cave.tick); await sleep(300);
    ok(await page.evaluate(() => window.__game.cave.tick) === t, 'paused: nothing moves');
    await page.tap('#caveon'); await page.waitForSelector('#cavepause', { state: 'hidden' });
    await toLadder(); await page.waitForSelector('#cavedo:not([hidden])'); await page.tap('#cavedo'); await page.tap('#caveleave');
    await page.waitForSelector('#caveover:not([hidden])');
    ok(/42 gold/.test(await page.textContent('#cavetext')), 'the results say what came up');
    { const k = await kept(); ok(k.doubloons === 11 && k.cave.best === 2 && !k.cave.trip, `banked: 4 doubloons, the deepest level, and no trip left (${JSON.stringify(k.cave)}, ${k.doubloons})`); }
    await page.tap('#caveagain'); await page.waitForSelector('#cavefire:not([hidden])');
    ok(await page.evaluate(() => window.__game.cave.level === 1 && window.__game.cave.gold === 0), 'Go again starts afresh');
    // Stop for now, close the game, and go on (CAVE-23); then a start lower down (CAVE-22).
    await page.evaluate(() => { const c = window.__game.cave; c.foes.length = 0; c.gold = 60; c.way = { t: c.up + c.map.w, falls: 0 }; c.me.y = (Math.floor(c.up / c.map.w) + 1.5) * 16; c.me.x = (c.up % c.map.w + 0.5) * 16; });
    await page.waitForFunction(() => document.getElementById('cavedo').textContent === 'Climb down'); await page.tap('#cavedo'); await page.waitForFunction(() => window.__game.cave.level === 2);
    await page.tap('#pausebtn'); await page.waitForSelector('#cavepause:not([hidden])'); await page.tap('#cavestop'); await page.waitForSelector('#isleback:not([hidden])');
    await page.reload(); await page.waitForFunction(() => window.__game); await page.tap('#ashore'); await toCave();
    ok(/level 2 .* 60 gold/.test(await page.textContent('#cavetrip')), 'after a reload the trip is offered');
    await page.tap('#cavetrip'); await page.waitForSelector('#cavefire:not([hidden])');
    ok(await page.evaluate(() => window.__game.cave.level === 2 && window.__game.cave.gold === 60), 'and goes on with its gold');
    await page.tap('#pausebtn'); await page.waitForSelector('#cavepause:not([hidden])'); await page.tap('#cavestop'); await page.waitForSelector('#isleback:not([hidden])');
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('broadside.save')); s.cave.best = 13; localStorage.setItem('broadside.save', JSON.stringify(s)); });
    await page.reload(); await page.waitForFunction(() => window.__game); await page.tap('#ashore'); await toCave();
    ok(await page.locator('#cavefrom button').count() === 4, 'three places to start from, and today\'s cave');
    await page.tap('[data-from="11"]'); await page.tap('[data-gun="keg"]'); await page.waitForSelector('#cavefire:not([hidden])');
    { const k = await kept(); ok(await page.evaluate(() => window.__game.cave.level === 11 && window.__game.cave.sword === 1) && k.doubloons === 14 && k.cave.trip.level === 11, `a new trip from level 11; half the old one's gold is banked (${k.doubloons})`); }
    await page.tap('#pausebtn'); await page.waitForSelector('#cavepause:not([hidden])'); await page.tap('#cavequit'); await page.waitForSelector('#caveover:not([hidden])');
    await page.tap('#cavehome'); await page.waitForSelector('#isleback:not([hidden])'); await page.tap('#isleback'); await page.waitForSelector('#title:not([hidden])');
    // The sea still works after it.
    await setSail(page); await page.waitForFunction(() => window.__game.sim.tick > 20);
    ok(await page.isHidden('#cavehud') && await page.isHidden('#cavefire') && await page.isVisible('#hud'), 'and then the sea, with its own HUD');
    errors(page, 'the cave');
    await context.close();
  }
  // The cave and the museum joined up (CAVE-36, CAVE-38): a relic walked over is in the save at once, stays through "Stop for now" and
  // a new trip, stands in the museum, and today's cave keeps its best.
  {
    const { context, page } = await newPage(browser, 1, { width: 568, height: 320 });
    await page.addInitScript(() => { if (!localStorage.getItem('broadside.save')) localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: 8830, cave: { best: 3, relics: ['relicStar'] } })); });
    await page.goto(base); await page.waitForFunction(() => window.__game);
    const cave = () => page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')).cave), has = (c, id) => (c.relics || []).includes(id);
    const start = async () => { if (await page.isHidden('#isle')) await page.tap('#ashore'); await page.waitForSelector('#isleback:not([hidden])'); await page.evaluate(() => { const s = window.__game.island; [s.me.x, s.me.y] = s.data.island.places.cave.at.map(v => v * 16); }); await page.waitForFunction(() => !document.getElementById('isledo').hidden && document.getElementById('isledo').textContent === window.__game.island.data.island.places.cave.button); await page.tap('#isledo'); await page.waitForSelector('#cavestart:not([hidden])'); };
    const walkOver = id => page.evaluate(id => { const c = window.__game.cave; c.foes = []; c.relic = { t: Math.floor(c.me.y / 16) * c.map.w + Math.floor(c.me.x / 16), id }; }, id);
    const stop = async () => { await page.tap('#pausebtn'); await page.waitForSelector('#cavepause:not([hidden])'); await page.tap('#cavestop'); await page.waitForFunction(() => document.getElementById('cavepause').hidden); };
    await start(); await page.tap('#caveguns button'); await page.waitForFunction(() => window.__game.cave && window.__game.cave.level === 1);
    ok(await page.evaluate(() => window.__game.cave.have.includes('relicStar')), 'a new trip knows what is in the museum');
    await walkOver('relicFrog'); await page.waitForFunction(() => window.__game.cave.relics.length === 1); await sleep(100);
    { const c = await cave(); ok(has(c, 'relicFrog') && has(c, 'relicStar') && c.trip.found === true, 'a relic is in the save the moment it is picked up'); }
    await stop(); if (await page.isHidden('#cavestart')) await start(); await page.tap('#cavetrip'); await page.waitForFunction(() => window.__game.cave && window.__game.cave.level === 1 && !window.__game.cave.relics.length);
    ok(await page.evaluate(() => { const c = window.__game.cave; return c.relic === null && c.found && c.have.includes('relicFrog'); }), 'going on with the trip: no second relic on that level');
    await stop(); if (await page.isHidden('#cavestart')) await start(); await page.tap('[data-from="day"]'); await page.tap('#caveguns button'); await page.waitForFunction(() => window.__game.cave && window.__game.cave.day);
    ok(has(await cave(), 'relicFrog'), 'a new trip in its place loses no relic');
    await walkOver('relicCrab'); await page.waitForFunction(() => window.__game.cave.relics.length === 1); await page.evaluate(() => { window.__game.cave.gold = 60; });
    await page.tap('#pausebtn'); await page.waitForSelector('#cavepause:not([hidden])'); await page.tap('#cavequit'); await page.waitForSelector('#caveover:not([hidden])');
    { const c = await cave(); ok(c.day && c.day.deepest === 1 && c.day.gold === 30 && has(c, 'relicCrab'), "today's cave keeps its best"); }
    ok(/Cave of the day/.test(await page.textContent('#cavecount')), 'and its results name the day');
    await page.tap('#cavehome'); if (await page.isHidden('#title')) { await page.waitForSelector('#isleback:not([hidden])'); await page.tap('#isleback'); } await page.waitForSelector('#title:not([hidden])');
    await start(); await page.tap('[data-from="day"]'); ok(/Your best so far: level 1, 30 gold/.test(await page.textContent('#cavedaynote')), 'the start screen tells your best of the day');
    await page.tap('#caveback'); if (await page.isHidden('#title')) { await page.waitForSelector('#isleback:not([hidden])'); } else { await page.tap('#ashore'); await page.waitForSelector('#isleback:not([hidden])'); }
    await page.evaluate(() => { const s = window.__game.island; [s.me.x, s.me.y] = s.data.island.places.museum.at.map(v => v * 16); }); await page.waitForFunction(() => document.getElementById('isledo').textContent === window.__game.island.data.island.places.museum.button); await page.tap('#isledo'); await page.waitForSelector('#museum:not([hidden])');
    ok(await page.textContent('#museumcount') === '3 of 12', 'and all three stand in the museum');
    errors(page, 'relics and the museum'); await context.close();
  }
  // Every button in reach and clear of the others, inside the safe areas.
  for (const [w, h, side, low] of [[568, 320, 0, 0], [667, 375, 0, 0], [852, 393, 59, 21], [932, 430, 59, 21]]) {
    const { context, page } = await newPage(browser, 1, { width: w, height: h });
    await page.addInitScript(() => localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: 8830, cave: { best: 25, treasures: 12, trip: { v: 1, seed: 5, gun: 'keg', level: 24, from: 1, hp: 60, maxHp: 60, shots: 3, sword: 3, gear: { boots: 3, coat: 3, pouch: 3, charm: 3 }, gold: 1234, smashed: 1, beaten: 1, deepest: 24, tick: 9, loot: 1, mind: 1, uid: 0 } } }))); // the fullest start screen
    await page.goto(`${base}?cave=3&seed=5`);
    await page.addStyleTag({ content: `:root { --safe-l: ${side}px; --safe-r: ${side}px; --safe-b: ${low}px; }` });
    await page.waitForFunction(() => window.__game.cave);
    await page.evaluate(() => { const c = window.__game.cave; c.foes.length = 0; c.me.y -= 16; c.gold = 1234; });
    await page.waitForSelector('#cavedo:not([hidden])');
    const bad = await page.evaluate(([side, low]) => {
      const out = [], els = ['cavefire', 'cavedo', 'cavebomb', 'caveeat', 'pausebtn', 'cavesay'].map(id => [id, document.getElementById(id).getBoundingClientRect()]).concat([['bars', document.querySelector('#cavehud .bars').getBoundingClientRect()], ['chips', document.querySelector('#cavehud .readout').getBoundingClientRect()]]);
      for (const [id, r] of els) if (r.left < side - 0.5 || r.right > innerWidth - side + 0.5 || r.top < -0.5 || r.bottom > innerHeight - low + 0.5 || !r.width) out.push(`${id} outside`);
      for (const [id, r] of els.slice(0, 5)) if (r.width < 44 || r.height < 44) out.push(`${id} too small`);
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i][1], b = els[j][1]; if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) out.push(`${els[i][0]} over ${els[j][0]}`); }
      return out;
    }, [side, low]);
    ok(!bad.length, `${w} x ${h}: buttons in reach, none over another ${bad.join(', ')}`);
    // The special levels' words fit too (CAVE-17): the longest messages, and the count of foes left beside the bars.
    for (const [kind, level] of [['infested', 24], ['dark', 24], ['treasure', 24]]) {
      const cut = await page.evaluate(async ([kind, level, side]) => {
        const c = window.__game.cave, was = [c.special, c.level, c.sword]; c.special = kind; c.level = level; c.sword = 3; c.ore = 25;
        while (c.foes.length < 28) c.foes.push({ id: 900 + c.foes.length, kind: 'slime', x: c.me.x, y: -500, r: 6, hp: 99, awake: false, phase: 'go', left: 9, ready: 0, dx: 0, dy: 0, face: 1, hitAt: -99, pushX: 0, pushY: 0 });
        c.ev.push({ k: 'fell', n: 3, x: c.me.x, y: c.me.y });
        await new Promise(r => setTimeout(r, 120));
        const box = id => document.getElementById(id).getBoundingClientRect(), say = box('cavesay'), out = [], bars = [...document.querySelectorAll('#cavehud .chip')].map(e => e.getBoundingClientRect());
        const text = document.getElementById('cavesay').textContent;
        if (!text.includes(`level ${level}`)) out.push(`said: ${text}`);
        if (say.left < side || say.right > innerWidth - side) out.push('the message is cut off');
        for (const r of [...bars, box('pausebtn'), box('cavefire'), box('cavebomb'), box('caveeat')]) if (r.left < say.right && say.left < r.right && r.top < say.bottom && say.top < r.bottom) out.push('the message covers something');
        for (const r of bars) if (r.right > box('pausebtn').left) out.push('the bars reach Pause');
        c.ore = 0; c.foes.length = 0; [c.special, c.level, c.sword] = was; return out;
      }, [kind, level, side]);
      ok(!cut.length, `${w} x ${h}: the ${kind} level's words fit ${cut.join(', ')}`);
    }
    // In a level's corners the pirate is still in the middle of the screen, clear of every button.
    const clear = await page.evaluate(async () => {
      const c = window.__game.cave, at = [c.me.x, c.me.y], out = [], { FOOT } = await import('./js/foot-art.js'), coat = new Set();
      for (const spr of [FOOT.pirateSouth, FOOT.pirateEast, FOOT.pirateNorth]) { const f = spr.frames[0]; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const o = ((f.y + y) * f.sw + f.x + x) * 4, [r, g, b, a] = f.data.subarray(o, o + 4); if (a === 255 && b > r + 90 && b > 150) coat.add(`${r},${g},${b}`); } }
      for (const [x, y] of [[24, 40], [c.map.w * 16 - 24, 40], [24, c.map.h * 16 - 24], [c.map.w * 16 - 24, c.map.h * 16 - 24]]) {
        [c.me.x, c.me.y] = [x, y]; let there = false;
        for (const end = performance.now() + 1000; !there && performance.now() < end;) { // a busy computer may need more than a frame or two
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const g = document.getElementById('game'), p = g.getContext('2d').getImageData(g.width / 2 - 30, g.height / 2 - 60, 60, 80).data, seen = new Set();
        for (let i = 0; i < p.length; i += 4) seen.add(`${p[i]},${p[i + 1]},${p[i + 2]}`);
        there = [...coat].filter(k => seen.has(k)).length >= 2; // two shades of the pirate's blue coat
        }
        out.push(there);
      }
      [c.me.x, c.me.y] = at; return out;
    });
    ok(clear.every(Boolean), `${w} x ${h}: the pirate is mid-screen in every corner ${clear}`);
    // Each sword is in the pirate's hand (CAVE-15): its own colours show around them.
    const blades = await page.evaluate(async () => {
      const c = window.__game.cave, out = [], was = c.sword, face = c.me.face; c.me.face = 0; c.me.swingAt = -999;
      const near = () => { const g = document.getElementById('game'), p = g.getContext('2d').getImageData(g.width / 2 - 60, g.height / 2 - 90, 120, 140).data, n = {}; for (let i = 0; i < p.length; i += 4) { const k = `${p[i]},${p[i + 1]},${p[i + 2]}`; n[k] = (n[k] || 0) + 1; } return n; };
      const seen = [];
      for (const arm of ['sword', 'axe', 'pike']) for (const k of [1, 2, 3]) { c.sword = k; c.arm = arm; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); seen.push(JSON.stringify(near())); }
      c.sword = was; c.arm = 'sword'; c.me.face = face; return new Set(seen).size;
    });
    ok(blades === 9, `${w} x ${h}: each of the nine weapons looks different in the hand (${blades})`);
    await page.evaluate(() => { const c = window.__game.cave; c.sword = 3; c.ore = 25; for (const k in c.gear) c.gear[k] = 3; });
    for (const [id, open] of [['cavestart', 'caveStart'], ['caveask', 'caveAsk'], ['cavepause', 'cavePaused'], ['caveover', 'caveOver']]) {
      await page.evaluate(m => { window.__game.flow.mode = m; }, open);
      await page.waitForSelector(`#${id}:not([hidden])`);
      const cut = await page.evaluate(([id, side, low]) => [...document.querySelectorAll(`#${id} button, #${id} p, #${id} h2`)].filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.top < 0 || r.bottom > innerHeight - low || r.left < side || r.right > innerWidth - side); }).map(e => e.id || e.textContent.slice(0, 20)), [id, side, low]);
      ok(!cut.length, `${w} x ${h}: ${id} fits ${cut.join(', ')}`);
      if (shotsDir && (w === 568 || w === 852)) await page.screenshot({ path: join(shotsDir, `${id}-${w}.png`) });
    }
    errors(page, `${w} x ${h}`);
    await context.close();
  }
  // The other bosses (CAVE-30): each wakes, shows its name, moves and falls without an error, and the way down opens.
  for (const [level, name] of [[5, 'Old Pincers'], [10, 'The Puffcap King'], [15, 'The Bone Bosun'], [20, 'Shatterhorn']]) {
    const { context, page } = await newPage(browser, 1, { width: 568, height: 320 });
    await page.goto(`${base}?cave=${level}&seed=5&god=1`); await page.waitForFunction(() => window.__game.cave);
    await page.evaluate(() => { const c = window.__game.cave, b = c.foes[c.foes.length - 1]; c.foes = [b]; c.me.x = b.x - 40; c.me.y = b.y; b.awake = true; });
    await page.waitForSelector('#caveboss:not([hidden])'); ok(await page.textContent('#cavebossname') === name, `level ${level}: ${name} is there`);
    for (const move of ['charge', 'slam', 'throws']) { await page.evaluate(move => { const b = window.__game.cave.foes[0]; Object.assign(b, { phase: 'warn', move, left: 20 }); }, await page.evaluate(m => { const c = window.__game.cave; return c.data.cave.foes[c.foes[0].kind][m] ? m : 'throws'; }, move).then(async m => (await page.evaluate(k => { const c = window.__game.cave; return !!c.data.cave.foes[c.foes[0].kind][k]; }, m)) ? m : 'charge')); await page.waitForTimeout(700); }
    await page.evaluate(() => { const c = window.__game.cave, b = c.foes.find(f => f.most > 140); b.hp = 1; b.x = c.me.x + 20; b.y = c.me.y; b.phase = 'go'; b.left = 999; });
    await page.waitForFunction(() => window.__game.cave.way && window.__game.cave.bosses === 1); ok(true, `level ${level}: beaten, and the way down is open`);
    errors(page, `the boss on level ${level}`); await context.close();
  }
  // Puzzles (CAVE-39) with real touches: a lever's button, on the smallest phone too, and a stone pushed by the walking thumb.
  for (const [w, h] of [[568, 320], [852, 393]]) {
    const { context, page } = await newPage(browser, 1, { width: w, height: h });
    const { makeLevel } = await import('../web/engine/cavegen.js'), { DATA } = await import('../web/data/index.js');
    const find = kind => { for (let seed = 1; seed < 400; seed++) for (let level = 2; level < 5; level++) if (makeLevel(DATA, seed, level).puzzle?.kind === kind) return [seed, level]; throw new Error(`no ${kind}`); };
    const open = async kind => { const [seed, level] = find(kind); await page.goto(`${base}?cave=${level}&seed=${seed}&god=1`); await page.waitForFunction(() => window.__game && window.__game.cave && window.__game.cave.puzzle); await page.evaluate(() => { const c = window.__game.cave; c.foes = []; c.traps = []; c.me.swingAt = 1e9; }); };
    const stand = t => page.evaluate(t => { const c = window.__game.cave; [c.me.x, c.me.y] = [(t % c.map.w + 0.5) * 16, (Math.floor(t / c.map.w) + 0.5) * 16]; }, t);
    await open('levers');
    for (let i = 0; i < 3; i++) {
      const o = await page.evaluate(i => { const P = window.__game.cave.puzzle; return P.levers.find(l => l.sign === P.order[i]); }, i); await stand(o.t);
      await page.waitForFunction(sign => document.getElementById('cavedo').textContent === `Pull the ${sign} lever`, o.sign); const r = await page.locator('#cavedo').boundingBox();
      ok(r.height >= 44 && r.x >= 0 && r.x + r.width <= w && r.y + r.height <= h, `${w} x ${h}: the ${o.sign} lever's button fits`); await page.tap('#cavedo'); await page.waitForFunction(n => window.__game.cave.puzzle.pulled === n, i + 1); await sleep(450);
    }
    ok(await page.evaluate(() => window.__game.cave.puzzle.open), `${w} x ${h}: three levers open the door`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `vault-${w}.png`) });
    await open('stones');
    const [behind, dx, dy] = await page.evaluate(() => { const c = window.__game.cave, o = c.puzzle.stones[0], f = o.plate - o.home, up = Math.abs(f) >= c.map.w, d = Math.sign(f) * (up ? c.map.w : 1); return [o.home - d, up ? 0 : Math.sign(f), up ? Math.sign(f) : 0]; });
    await stand(behind); const cdp = await context.newCDPSession(page), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), x = w * 0.55, y = h * 0.6;
    await touch('touchStart', [{ x, y, id: 1 }]); await touch('touchMove', [{ x: x + dx * 60, y: y + dy * 60, id: 1 }]); await page.waitForFunction(() => window.__game.cave.puzzle.stones[0].down); await touch('touchEnd', []);
    ok(true, `${w} x ${h}: the walking thumb pushes a stone onto its plate`);
    errors(page, `puzzles at ${w} x ${h}`); await context.close();
  }
  // The raft and the cart (CAVE-41, CAVE-42) with real touches, on the smallest phone too.
  for (const [w, h] of [[568, 320], [852, 393]]) {
    const { context, page } = await newPage(browser, 1, { width: w, height: h });
    const { makeLevel } = await import('../web/engine/cavegen.js'), { DATA } = await import('../web/data/index.js');
    const open = async site => { let at = null; for (let seed = 1; !at && seed < 400; seed++) for (let level = 2; level < 10 && !at; level++) if (makeLevel(DATA, seed, level).site === site) at = [seed, level]; if (!at) throw new Error(`no ${site}`); await page.goto(`${base}?cave=${at[1]}&seed=${at[0]}&god=1`); await page.waitForFunction(site => window.__game && window.__game.cave && window.__game.cave.site === site, site); await page.evaluate(() => { const c = window.__game.cave; c.foes = []; c.traps = []; c.me.swingAt = 1e9; }); };
    const stand = t => page.evaluate(t => { const c = window.__game.cave; [c.me.x, c.me.y] = [(t % c.map.w + 0.5) * 16, (Math.floor(t / c.map.w) + 0.5) * 16]; }, t);
    const tap = async words => { await page.waitForFunction(t => !document.getElementById('cavedo').hidden && document.getElementById('cavedo').textContent === t, words); const r = await page.locator('#cavedo').boundingBox(); ok(r.height >= 44 && r.x >= 0 && r.x + r.width <= w && r.y + r.height <= h, `${w} x ${h}: "${words}" fits`); await page.tap('#cavedo'); };
    await open('wreck'); if (shotsDir) await page.screenshot({ path: join(shotsDir, `wreck-${w}.png`) });
    await open('lake'); await stand(await page.evaluate(() => window.__game.cave.raft.pier)); await tap('Take the raft'); await page.waitForFunction(() => window.__game.cave.aboard === 'raft');
    const [dx, dy, x0, y0] = await page.evaluate(() => { const c = window.__game.cave, i = c.raft.isle[0], x = (i % c.map.w + 0.5) * 16 - c.me.x, y = (Math.floor(i / c.map.w) + 0.5) * 16 - c.me.y, d = Math.hypot(x, y); return [x / d, y / d, c.me.x, c.me.y]; });
    const cdp = await context.newCDPSession(page), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), x = w * 0.55, y = h * 0.6;
    await touch('touchStart', [{ x, y, id: 1 }]); await touch('touchMove', [{ x: x + dx * 60, y: y + dy * 60, id: 1 }]); await page.waitForFunction(([x, y]) => { const c = window.__game.cave; return Math.hypot(c.me.x - x, c.me.y - y) > 30 && c.raft.x === c.me.x; }, [x0, y0]); await touch('touchEnd', []);
    ok(true, `${w} x ${h}: the walking thumb steers the raft`); if (shotsDir) await page.screenshot({ path: join(shotsDir, `raft-${w}.png`) });
    await page.evaluate(() => { const c = window.__game.cave, t = c.raft.isle[0] - c.map.w; [c.me.x, c.me.y] = [(t % c.map.w + 0.5) * 16, (Math.floor(t / c.map.w) + 0.5) * 16]; [c.raft.x, c.raft.y] = [c.me.x, c.me.y]; });
    await tap('Step ashore'); ok(await page.waitForFunction(() => { const c = window.__game.cave; return !c.aboard && c.map.block[Math.floor(c.me.y / 16) * c.map.w + Math.floor(c.me.x / 16)] === 0; }), `${w} x ${h}: ashore on the island`);
    await open('mine'); await stand(await page.evaluate(() => window.__game.cave.cart.rails[0])); await tap('Ride the cart'); await page.waitForFunction(() => window.__game.cave.aboard === 'cart'); if (shotsDir) { await sleep(400); await page.screenshot({ path: join(shotsDir, `cart-${w}.png`) }); }
    ok(await page.waitForFunction(() => { const c = window.__game.cave, t = c.cart.rails.at(-1); return !c.aboard && Math.floor(c.me.y / 16) * c.map.w + Math.floor(c.me.x / 16) === t; }), `${w} x ${h}: the cart runs to the end of the rails`);
    errors(page, `the lake and the mine at ${w} x ${h}`); await context.close();
  }
  // The trader and a shrine (CAVE-31, CAVE-32): each opens from its button, sells or deals once, fits every phone, and lets you walk on.
  for (const [w, h, side, low] of [[568, 320, 0, 0], [667, 375, 0, 0], [852, 393, 59, 21], [932, 430, 59, 21]]) {
    const { context, page } = await newPage(browser, 1, { width: w, height: h });
    await page.goto(`${base}?cave=22&seed=5&god=1`); await page.addStyleTag({ content: `:root { --safe-l: ${side}px; --safe-r: ${side}px; --safe-b: ${low}px; }` }); await page.waitForFunction(() => window.__game.cave);
    const set = spot => page.evaluate(spot => { const c = window.__game.cave; c.foes = []; c.gold = 400; c.deal = ''; c.arm0 = null; c.traps = []; let t = c.up + c.map.w * 2; while (c.map.block[t]) t++; c.spot = { met: false, t, ...spot }; c.me.x = (t % c.map.w + 0.5) * 16; c.me.y = (Math.floor(t / c.map.w) + 0.5) * 16; }, spot);
    const cut = () => page.evaluate(([side, low]) => [...document.querySelectorAll('#cavedeal button, #cavedeal p, #cavedeal h2')].filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.top < 0 || r.bottom > innerHeight - low || r.left < side || r.right > innerWidth - side || (e.tagName === 'BUTTON' && r.height < 44)); }).map(e => e.id || e.textContent.slice(0, 20)), [side, low]);
    await set({ kind: 'trader', wares: [{ kind: 'whetstone', price: 192, sold: false }, { kind: 'gear', gear: 'charm', price: 288, sold: false }, { kind: 'powder', price: 1172, sold: false }] });
    await page.waitForSelector('#cavedo:not([hidden])'); ok(await page.textContent('#cavedo') === 'Trade', `${w} x ${h}: the trader's button`);
    await page.tap('#cavedo'); await page.waitForSelector('#cavedeal:not([hidden])'); const out = await cut(); ok(!out.length, `${w} x ${h}: the trader's stall fits ${out.join(', ')}`);
    await page.tap('.caveware >> nth=0'); ok(await page.evaluate(() => window.__game.cave.gold === 208 && window.__game.cave.ore === 5) && (await page.textContent('.caveware >> nth=0')).includes('Sold'), `${w} x ${h}: it sells`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `cave-trader-${w}.png`) });
    ok(await page.evaluate(() => [...document.querySelectorAll('.caveware')].every(b => b.disabled)), 'and not what costs too much');
    await page.tap('#cavewalkon'); await page.waitForSelector('#cavedeal', { state: 'hidden' });
    for (const deal of ['greed', 'fury', 'path']) {
      await set({ kind: 'shrine', deal }); await page.waitForTimeout(80); await page.tap('#cavedo'); await page.waitForSelector('#cavedeal:not([hidden])'); const off = await cut(); ok(!off.length, `${w} x ${h}: the ${deal} deal fits ${off.join(', ')}`);
      if (deal === 'path') await page.evaluate(() => { window.__game.cave.way = null; });
      await page.tap('#cavewares button'); await page.waitForSelector('#cavedeal', { state: 'hidden' }); ok(await page.evaluate(d => window.__game.cave.deal === d, deal) && await mode(page) === 'cave', `${w} x ${h}: the ${deal} deal is struck`);
    }
    errors(page, `the trader and shrines at ${w} x ${h}`); await context.close();
  }
  // The boss (CAVE-19): its name and health show clear of everything else, small phones too; it goes when it is beaten.
  for (const [w, h, side] of [[568, 320, 0], [932, 430, 59]]) {
    const { context, page } = await newPage(browser, 1, { width: w, height: h });
    await page.goto(`${base}?cave=25&seed=5&god=1`);
    await page.addStyleTag({ content: `:root { --safe-l: ${side}px; --safe-r: ${side}px; }` });
    await page.waitForFunction(() => window.__game.cave);
    ok(await page.isHidden('#caveboss'), `${w} x ${h}: no bar while the boss sleeps`);
    await page.evaluate(() => { const c = window.__game.cave; c.gold = 12345; c.sword = 3; c.foes = c.foes.filter(f => f.kind === 'cinderbones'); const b = c.foes[0]; b.awake = true; b.x = c.me.x + 60; b.y = c.me.y + 40; c.ev.push({ k: 'locked', x: 0, y: 0 }); });
    await page.waitForSelector('#caveboss:not([hidden])'); await page.waitForSelector('#cavesay:not([hidden])');
    const over = await page.evaluate(side => {
      const box = e => e.getBoundingClientRect(), b = box(document.getElementById('caveboss')), out = [];
      if (b.left < side || b.right > innerWidth - side || b.top < 0) out.push('outside');
      for (const e of [...document.querySelectorAll('#cavehud .chip, #cavehud .bars, #cavesay'), document.getElementById('pausebtn')]) { const r = box(e); if (r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom) out.push(e.id || e.className); }
      return out;
    }, side);
    ok(await page.textContent('#cavebossname') === 'Cinderbones' && !over.length, `${w} x ${h}: the boss's bar is clear of everything ${over.join(', ')}`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `cave-boss-${w}.png`) });
    await page.evaluate(() => { const c = window.__game.cave, b = c.foes[0]; b.hp = 1; b.x = c.me.x + 20; b.y = c.me.y; });
    await page.waitForFunction(() => window.__game.cave.bossBeaten); await page.waitForSelector('#caveboss', { state: 'hidden' });
    ok(true, `${w} x ${h}: beaten, its bar goes`);
    errors(page, `the boss at ${w} x ${h}`);
    await context.close();
  }
  { // CAVE-33: the chest that bites, asleep, on the very spot of a real chest: the same picture on the screen, with no shadow to tell; awake it is another
    const { context, page } = await newPage(browser, 1, { width: 852, height: 393 });
    await page.goto(`${base}?cave=7&seed=4&god=1`); await page.waitForFunction(() => window.__game.cave && window.__game.cave.tick > 10);
    const got = await page.evaluate(async () => {
      const game = window.__game, s = game.cave, frame = () => new Promise(r => requestAnimationFrame(r)), W = s.map.w, t0 = Math.floor(s.me.y / 16) * W + Math.floor(s.me.x / 16); game.flow.mode = 'cavePaused'; // drawn, and time stands still
      const free = [2, -2, 3, -3, 2 * W, -2 * W].map(d => t0 + d).find(t => s.map.block[t] === s.map.block[t0]); s.things = []; s.drops = []; s.traps = []; if (s.bird) s.bird.x = -999;
      const x = (free % W + 0.5) * 16, y = (Math.floor(free / W) + 0.5) * 16, c = document.getElementById('game'), read = async () => { await frame(); await frame(); return [...c.getContext('2d').getImageData(0, 0, c.width, c.height).data].join(); };
      const mimic = awake => ({ kind: 'mimic', id: 0, x, y, awake, phase: awake ? 'rest' : 'go', left: 9, face: 1, hitAt: -99, r: 6, hp: 9, full: 9 }), old = s.chest.t;
      s.foes = []; s.chest.t = -1; const bare = await read(); s.chest.t = free; s.chest.open = false; const real = await read(); s.chest.t = -1;
      const same = async f => { s.foes = [f]; for (let k = 0; k < 6; k++) { f.id = k; if (await read() === real) return true; } return false; }; // the eyes are out for a moment, by its number
      const out = { shows: bare !== real, still: await (async () => { s.foes = []; for (let k = 0; k < 10; k++) if (await read() === bare) return true; return false; })(), asleep: await same(mimic(false)), awake: await same(mimic(true)) }; s.chest.t = old; return out;
    });
    ok(got.shows && got.still && got.asleep && !got.awake, `CAVE-33 asleep, the chest that bites looks exactly like a real one on the screen; awake it doesn't ${JSON.stringify(got)}`);
    errors(page, 'the chest that bites'); await context.close();
  }
  // The bot plays it in the page, on every look.
  for (const level of [1, 6, 11, 16, 21, 25, 'dark']) {
    const { context, page } = await newPage(browser, 2, { width: 852, height: 393 });
    await page.goto(`${base}?cave=${level === 'dark' ? 3 : level}&seed=${level === 'dark' ? 3 : level}&auto=1&god=1&debug=1`);
    await page.waitForFunction(() => window.__game.cave);
    if (level === 'dark') await page.evaluate(() => { window.__game.cave.special = 'dark'; });
    await page.waitForFunction(() => window.__game.cave.tick > 240);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `cave-${level}.png`) });
    ok(await page.evaluate(() => window.__game.stats.fps) > 20, `level ${level} by itself: ${await page.evaluate(() => window.__game.stats.fps)} fps`);
    errors(page, `level ${level}`);
    await context.close();
  }
}
