// Sound and music (SND rules) in Chromium, with its real sound engine: silent before a touch, the right tune in each place,
// the buttons on the title and both pause screens and how they fit, out of sight, and a phone with no sound at all.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { newPage, openPortList } from './browser-kit.js';
import { setSail } from './set-sail.js';
import { sound as S } from '../web/data/sound.js';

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
  // Every tune from now on, in order, '' for none: what a look now and then would miss.
  const listen = page => page.evaluate(() => { const all = window.__tunes = [window.__game.sound.now.tune], look = () => { if (window.__tunes !== all) return; const t = window.__game.sound.now.tune; if (t !== all[all.length - 1]) all.push(t); requestAnimationFrame(look); }; look(); });
  const heardSince = page => page.evaluate(() => window.__tunes.join(' > '));
  const clean = (page, what) => ok(!page.errors.length && !page.remote.length, `${what}: no errors, nothing off the phone ${page.errors.join(' ')}`);

  { // one long visit
    const { context, page } = await open('?weapon=deckCannons&god=1');
    await page.waitForTimeout(400);
    ok((await now(page)).state === '', 'nothing sounds before a touch (SND-2)');
    await page.tap('#title h1');
    ok(await tune(page, 'harbour'), 'the first touch starts the title\'s first tune, the waltz');
    await setSail(page);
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
  { // the title and the island (SND-4): the steel drums go on from one to the other
    const { context, page } = await open();
    const to = async (tap, mode) => { await page.tap(tap); await page.waitForFunction(m => window.__game.flow.mode === m, mode); await page.waitForTimeout(900); };
    await page.tap('#title h1'); ok(await tune(page, 'harbour'), 'the title: the waltz');
    await listen(page); await to('#title [data-yard]', 'shipyard'); await to('#yardback', 'title');
    ok(await heardSince(page) === 'harbour', `the Shipyard keeps the title's tune (${await heardSince(page)})`);
    await to('#ashore', 'island'); ok(await tune(page, 'steel'), 'the island has the steel drums');
    await listen(page); await to('#isleback', 'title'); await to('#title [data-ships]', 'ships'); await to('#shipsback', 'title'); await to('#ashore', 'island');
    ok(await heardSince(page) === 'steel', `the title's second visit has them too, and they never stop between the two (${await heardSince(page)})`);
    clean(page, 'the title and the island with sound'); await context.close();
  }
  { // the bosses, then the cave
    const { context, page } = await open('?boss=1&god=1');
    await setSail(page);
    await page.waitForFunction(() => window.__game.sound.now.tune !== '', null, { timeout: 15000 });
    const drawn = (await now(page)).tune;
    ok(S.turns.boss.includes(drawn), `Fort Barnacle has one of the bosses' five tunes (SND-4: ${drawn})`);
    await listen(page); await page.tap('#pausebtn'); await page.waitForTimeout(900);
    await page.setViewportSize({ width: 393, height: 852 }); await page.waitForSelector('#rotate:not([hidden])'); await page.waitForTimeout(900); await page.setViewportSize({ width: 852, height: 393 }); await page.waitForSelector('#pause:not([hidden])');
    ok(await heardSince(page) === drawn, `it plays on under the pause and with the phone upright (${await heardSince(page)})`);
    await page.tap('#pause [data-snd="music"]'); await page.waitForTimeout(300); await page.tap('#pause [data-snd="music"]'); await page.waitForFunction(() => window.__game.sound.now.tune !== '');
    ok(await heardSince(page) === `${drawn} >  > ${drawn}`, `and the music off and on brings the same one back (${await heardSince(page)})`);
    await page.tap('#quit');
    await page.waitForFunction(() => window.__game.sound.now.tune === '' && window.__game.sound.now.last.lose >= 0);
    ok(true, 'a run left ends with its own notes, and no tune over them (SND-8)');
    clean(page, 'the boss with sound');
    await page.goto(`${base}?seed=1000&leg=3&hull=frigate&god=1&whirl=0&whirlboss=ghostAdmiral`); await page.waitForFunction(() => window.__game);
    await setSail(page); await page.waitForFunction(() => window.__game.sim.whirl && window.__game.sim.whirl.open);
    await page.evaluate(() => { const s = window.__game.sim; for (const g of s.guns) g.timer = 1e9; s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; });
    await page.waitForFunction(() => window.__game.sim.arena); await listen(page);
    ok(await tune(page, 'ghost') && /^(sea > )?( > )?ghost$/.test(await heardSince(page)), `the Ghost Admiral has the ghost ship's (${await heardSince(page)})`);
    clean(page, 'the Ghost Admiral with sound');
    await page.goto(`${base}?cave=2&seed=5&god=1`); await page.waitForFunction(() => window.__game && window.__game.cave);
    await page.tap('#cavefire');
    ok(await tune(page, 'cave'), 'the cave has its own tune');
    ok((await now(page)).last.some(n => n === 'shot' || n === 'swing'), 'and its weapon is heard');
    clean(page, 'the cave with sound'); await context.close();
  }
  { // the rogue wave: its water draws back when the path shows, and it breaks when it rolls, a pause or not (SND-1)
    const { context, page } = await open('?weapon=deckCannons&god=1&seed=7&wild=2');
    await setSail(page);
    await page.waitForFunction(() => window.__game.sound.now.last.swell > 0, null, { timeout: 20000 });
    await page.tap('#pausebtn'); await page.waitForSelector('#pause:not([hidden])'); await page.waitForTimeout(3500);
    ok(!('crash' in (await page.evaluate(() => ({ ...window.__game.sound.now.last })))), 'under a pause the wave does not break');
    await page.evaluate(() => { window.__broke = null; const look = () => { const g = window.__game, q = g.sim.wild && g.sim.wild.wave; if (g.sound.now.last.crash > 0) window.__broke = q ? q.age >= q.ticks && Math.round((q.at + g.sim.data.hazards.wave.thickPx / 2) / g.sim.data.hazards.wave.speedPxPerSec * 1000) : 'gone'; else requestAnimationFrame(look); }; look(); document.getElementById('continue').click(); });
    await page.waitForFunction(() => window.__broke !== null, null, { timeout: 20000 }); const late = await page.evaluate(() => window.__broke);
    ok(typeof late === 'number' && late <= 300, `it breaks as it starts to roll (${late} ms of the game later)`);
    clean(page, 'the rogue wave with sound'); await context.close();
  }
  { // a browser without any
    const { context, page } = await open('', { init: () => { delete window.AudioContext; delete window.webkitAudioContext; } });
    await setSail(page); await page.waitForFunction(() => window.__game.sim.tick > 30);
    ok((await now(page)).state === '', 'with no sound in the browser the game sails on (SND-10)');
    clean(page, 'no sound engine'); await context.close();
  }
  { // the tavern: what a result sounds like, and never before it is on screen
    const { context, page } = await open('?god=1&seed=7');
    const heard = () => page.evaluate(() => { const n = window.__game.sound.now.last; const was = Object.keys(n); for (const k of was) delete n[k]; return was.filter(k => k !== 'tap').join(); });
    await page.tap('#title h1'); ok(await tune(page, 'harbour'), 'the title has the waltz');
    await setSail(page);
    await page.evaluate(() => { const s = window.__game.sim; s.ship.gold = 500; s.toPort = true; });
    await openPortList(page);
    ok(await tune(page, 'port'), 'the first port has the crew\'s song');
    await page.tap('#tavern'); await page.waitForTimeout(450); await page.tap('#tavgames .game:nth-child(1)'); await page.waitForTimeout(450);
    await page.tap('#tidemore'); await heard(); await page.tap('#tideplace');
    ok(await heard() === '', 'placing a stake at High Tide is only a tap');
    await page.evaluate(() => { const h = window.__game.sim.tavern.high, d = [4, 8, 3]; h.deck = [...d, ...h.deck.filter(v => !d.includes(v))]; });
    await page.setViewportSize({ width: 393, height: 852 }); await page.waitForSelector('#rotate:not([hidden])'); await page.setViewportSize({ width: 852, height: 393 }); await page.waitForSelector('#tide:not([hidden])'); // shown anew, with these cards
    await page.waitForTimeout(450);
    const first = await page.evaluate(() => window.__game.sim.tavern.high.right);
    await page.tap('#tidehigher');
    const won = await page.evaluate(r => !!window.__game.sim.tavern.high && window.__game.sim.tavern.high.right > r, first), one = await heard();
    ok(won && one === 'coin', `a right guess rings (${one})`);
    await page.waitForTimeout(450);
    await page.tap('#tidehigher'); const two = await heard();
    ok(await page.evaluate(() => window.__game.sim.tavern.last.lost) && two === 'nope', `a wrong one doesn't (${two})`);
    await page.tap('#tideback'); await page.waitForTimeout(450); await page.tap('#tavgames .game:nth-child(2)'); await page.waitForTimeout(450);
    await heard(); await page.tap('#wheelspin');
    await page.waitForFunction(() => /turns/.test(document.getElementById('wheelmsg').textContent)); await page.waitForTimeout(700);
    const turning = await page.evaluate(() => /turns/.test(document.getElementById('wheelmsg').textContent)), early = await heard();
    ok(turning && early === '', `the Wheel is silent while it turns (${early})`);
    await page.waitForFunction(() => !/turns/.test(document.getElementById('wheelmsg').textContent), null, { timeout: 9000 });
    ok(await heard() === 'chest', 'and heard when it stops');
    clean(page, 'the tavern with sound'); await context.close();
  }
  { // playtest mode has a copy of the save, but the switches are the phone's
    const { context, page } = await open();
    await page.tap('#version'); await page.tap('#testrich'); await page.tap('#testback');
    await page.tap('#title [data-snd="music"]');
    await page.reload(); await page.waitForFunction(() => window.__game);
    ok(await page.textContent('#title [data-snd="music"]') === 'Music: off', 'a switch turned in playtest mode stays turned (SND-3)');
    await context.close();
  }
  for (const breaks of ['createBuffer', 'createBufferSource', 'start']) { // SND-10: the browser's sound goes wrong once it is running
    const { context, page } = await open('?god=1', { init: `(${name => { const P = name === 'start' ? AudioBufferSourceNode : BaseAudioContext; P.prototype[name] = () => { throw new Error('broken sound'); }; }})('${breaks}')` });
    await setSail(page); await page.waitForTimeout(700);
    const drawn = () => page.evaluate(() => [window.__game.stats.frames, window.__game.sim.tick]), a = await drawn();
    await page.waitForTimeout(400); const b = await drawn();
    await page.tap('#pausebtn');
    const paused = await page.waitForSelector('#pause:not([hidden])', { timeout: 3000 }).then(() => true, () => false);
    ok(b[0] > a[0] && b[1] > a[1] && paused && !page.errors.length, `the game sails on when ${breaks} fails, menus and all ${page.errors.slice(0, 1).join('')}`);
    await context.close();
  }
  for (const [w, h, safe] of [[568, 320, ''], [667, 300, ''], [734, 316, ''], [667, 375, ''], [852, 393, ':root { --safe-l: 59px; --safe-r: 59px; --safe-b: 21px; }']]) {
    const { context, page } = await open('', { size: { width: w, height: h }, safe });
    // All on the screen, the sound buttons 44 px, none of them over another button, and their words over no other words.
    const fit = async (id, what) => {
      await page.waitForSelector(`#${id}:not([hidden])`); await page.evaluate(() => document.fonts.ready); // measured as the player sees it
      if (shotsDir) await page.screenshot({ path: join(shotsDir, `sound-${id}-${w}.png`) });
      const bad = await page.evaluate(id => {
        const all = [...document.querySelectorAll(`#${id} button, #${id} p, #${id} h1, #${id} h2`)].filter(e => e.offsetParent && e.textContent.trim()).map(e => { const g = document.createRange(); g.selectNodeContents(e); const words = [...g.getClientRects()]; return [e, e.tagName === 'BUTTON' ? e.getBoundingClientRect() : g.getBoundingClientRect(), words]; }), out = [], hit = (r, q) => q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 1 && q.bottom > r.top + 1;
        for (const [e, r, words] of all) {
          if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) out.push(`off screen: ${e.textContent}`);
          if (!e.dataset.snd) continue;
          if (r.width < 44 || r.height < 44) out.push(`small: ${e.textContent}`);
          for (const [o, q, others] of all) if (o !== e && (o.tagName === 'BUTTON' ? hit(r, q) : words.some(a => others.some(b => hit(a, b))))) out.push(`${e.textContent} over ${o.textContent.slice(0, 30)}`);
        }
        return out;
      }, id);
      ok(!bad.length, `${what} fits at ${w} × ${h}${bad.length ? `: ${bad.join('; ')}` : ''}`);
    };
    await fit('title', 'the title');
    if (w < 700 && h >= 320) { // the longest lines it can hold
      await page.evaluate(() => { localStorage.setItem('broadside.save', JSON.stringify({ version: 2, doubloons: 12345 })); }); await page.reload(); await page.waitForFunction(() => window.__game);
      await fit('title', 'the title after an old save');
      await page.evaluate(() => localStorage.clear()); await page.reload(); await page.waitForFunction(() => window.__game);
      await page.tap('#version'); for (const id of ['testgod', 'testrich', 'testopen']) await page.tap(`#${id}`); await page.tap('#teststarts button:last-child'); await page.tap('#testback');
      await fit('title', 'the title in playtest mode');
      await page.reload(); await page.waitForFunction(() => window.__game);
    }
    await setSail(page); await page.tap('#pausebtn'); await fit('pause', 'the pause screen');
    await page.goto(`${base}?cave=2&seed=5&god=1`); await page.waitForFunction(() => window.__game && window.__game.cave);
    await page.tap('#pausebtn'); await fit('cavepause', 'the cave\'s pause screen');
    await context.close();
  }
}
