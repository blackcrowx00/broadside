// The browser checks for what is chosen between runs: the captains and the bottle (CAPN and KEEP rules), the Storm level dial (DIAL rules), the Captain's Log (LOG rules) and a run taken up again (MID rules).
// `npm run check:browser` runs them with the games; on their own: node tools/captains-checks.js [--shots <folder>]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA } from '../web/data/index.js';
import { startServer } from './serve.js';
import { newPage } from './browser-kit.js';
import { setSail } from './set-sail.js';

const SIZES = [{ width: 568, height: 320 }, { width: 667, height: 300 }, { width: 667, height: 375 }, { width: 852, height: 393 }], LOCK = 450, KEY = 'broadside.save';
const SAFE = ':root { --safe-l: 59px; --safe-r: 59px; --safe-t: 0px; --safe-b: 21px; }';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = { version: 3, doubloons: 150, captainXp: 900, hulls: ['sloop'], hull: 'sloop', bossWins: 0, deeds: { sunk: 1200, legs: 3, whirls: 1, gold: 800, level: 19 }, bottle: { found: ['mortar', 'sailmaker', 'parrot'], paid: { sailmaker: 120 }, on: 'sailmaker' } };

export async function checkCaptains({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  for (const size of SIZES) {
    const { context, page } = await newPage(browser, 2, size), at = ` at ${size.width} × ${size.height}`, errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    if (size.width > 800) await page.addInitScript(css => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }); }, SAFE);
    const start = async save => { await page.goto(`${base}?seed=9`); await page.evaluate(([k, s]) => { localStorage.setItem('broadside.run', ''); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, save]); await page.reload(); await page.waitForSelector('#title:not([hidden])'); await sleep(LOCK); };
    const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
    // Each piece whole on screen once scrolled to, no words cut off, and every button at least 44 px.
    const look = async (id, name) => {
      const bad = await page.evaluate(i => {
        const el = document.getElementById(i), out = [], cs = getComputedStyle(document.documentElement), side = parseFloat(cs.getPropertyValue('--safe-l')) || 0, name = x => (x.textContent || x.id).trim().slice(0, 24);
        for (const x of el.querySelectorAll('button, h2, p, .part, .entry')) {
          if (!x.offsetParent) continue; x.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          const r = x.getBoundingClientRect(); if (r.left < side - 1 || r.right > innerWidth - side + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push(`off: ${name(x)}`);
          if (x.tagName === 'BUTTON' && (r.height < 43.9 || r.width < 43.9)) out.push(`small: ${name(x)}`);
          if (x.scrollWidth > x.clientWidth + 1 || (x.scrollHeight > x.clientHeight + 1 && x.tagName !== 'H2')) out.push(`cut: ${name(x)}`);
        }
        for (const x of el.querySelectorAll('.row, [id$=page], [id$=tabs]')) { x.scrollLeft = 0; x.scrollTop = 0; } el.scrollTop = 0;
        return out;
      }, id);
      ok(!bad.length, `${name} fits${at}${bad.length ? `: ${bad.join('; ')}` : ''}`);
      if (shotsDir) await page.screenshot({ path: join(shotsDir, `captains-${name.replaceAll(' ', '-')}-${size.width}x${size.height}.png`) });
    };

    // PROG-1, PROG-2, PROG-3: no bar's words are wider than the bar, a minute short of the full bar on every ship, when they are longest.
    await start({ ...SAVE, sailed: Object.fromEntries(Object.entries(DATA.badges.sailMinutes).map(([id, m]) => [id, (m - 1) * 60])) }); await page.tap('#title [data-ships]'); await sleep(LOCK);
    const bars = await page.$$eval('#ships .progbar', m => m.filter(x => x.offsetParent).map(x => { const c = document.createRange(); c.selectNodeContents(x); return [x.textContent, c.getBoundingClientRect().width, x.clientWidth]; }));
    const wide = bars.filter(b => b[1] > b[2] + 0.5); ok(bars.some(b => /^99\/100$/.test(b[0])) && !wide.length, `PROG-1 every bar on the Ships screen holds its words${at}${wide.length ? `: ${JSON.stringify(wide)}` : ''}`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `captains-bars-${size.width}x${size.height}.png`) });

    // SEA-1, SEA-2: the waves are ready while the title waits, and once a run is banked the next one has the next sea.
    if (size === SIZES[0]) {
      const seen = [], sea = () => page.evaluate(() => window.__game.renderer.info.water); await start(SAVE);
      ok(await page.waitForFunction(() => window.__game.renderer.info.waterReady, null, { timeout: 15000 }).then(() => true, () => false), 'SEA-2 the waves are ready while the title waits');
      for (let k = 0; k < 2; k++) {
        await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.flow.mode === 'play'); seen.push(await sea());
        await page.tap('#pausebtn'); await sleep(LOCK); await page.tap('#quit'); await page.waitForSelector('#over:not([hidden])'); seen.push(await sea()); await page.reload(); await page.waitForSelector('#title:not([hidden])'); await sleep(LOCK);
      }
      ok(seen.join() === [0, 0, 1, 1].map(k => DATA.look.waters[k]).join(), `SEA-1 the next run has the next sea, and the results keep the run's (${seen.join()})`);
    }

    await start(SAVE); await page.tap('#title [data-ships]'); await sleep(LOCK); await page.tap('#shipscaptains'); await sleep(LOCK);
    await look('captains', 'the Captains screen');
    ok(await page.$eval('#captaincards .part:nth-child(3) .buy', b => b.disabled && b.textContent === '3 of 5'), `CAPN-3 a closed captain shows the count${at}`);
    // PROG-4: the bar is drawn, part of the way, behind the words of a captain still to earn.
    const drawn = await page.$$eval('#captaincards .buy.progbar', b => b.map(x => [getComputedStyle(x).backgroundImage, parseFloat(x.style.getPropertyValue('--p'))]));
    ok(drawn.length > 0 && drawn.every(d => d[0].includes('linear-gradient')) && drawn.some(d => d[1] > 0 && d[1] < 100 && d[0].includes(`${d[1]}%`)), `PROG-4 a closed captain's bar is drawn${at}: ${JSON.stringify(drawn[0])}`);
    await page.tap('#captaincards .part:nth-child(2) .buy'); await sleep(LOCK); ok((await saved()).skipper === 'polly', `CAPN-2 a tap chooses and saves${at}`);
    await page.tap('#keepcards .keep:nth-child(1)'); await sleep(LOCK); let s = await saved(); ok(s.doubloons === 30 && s.bottle.on === 'mortar', `KEEP-3 a tap buys a keepsake, which comes along${at}`);
    ok(await page.$eval('#keepcards .keep:nth-child(3)', b => b.disabled && /Need 90 more/.test(b.textContent)), `KEEP-3 one too dear says what is missing${at}`);
    await page.tap('#captainsback'); await sleep(200); await page.tap('#shipsback'); await sleep(200); await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    ok(await page.evaluate(() => { const g = window.__game.sim; return g.weapons.map(w => w.id).join() === 'deckCannons,parrot,mortar'; }), `CAPN-4 KEEP-4 the run has the captain's weapon and the keepsake${at}`);
    await page.evaluate(() => { const g = window.__game.sim; g.god = true; g.toPort = true; }); await page.waitForSelector('#port:not([hidden])'); await sleep(LOCK);
    await look('port', 'the port with a bottle'); await page.tap('#bottlebtn'); await sleep(LOCK); await look('bottle', 'the bottle');
    // KEEP-1: a full ship, a union among its weapons: the title and Not now stay in place while the items scroll, also when the save fails.
    const deck = await page.evaluate(() => { const g = window.__game.sim, d = g.data, was = [g.weapons, g.crew], guns = Object.keys(d.weapons).filter(id => d.weapons[id].kind && !['mortar', 'parrot'].includes(id)), crew = Object.keys(d.crew).filter(id => typeof d.crew[id] === 'object' && id !== 'sailmaker'); window.__was = was;
      g.weapons = guns.slice(0, 6).map((id, k) => ({ id, level: 1, ...(k ? {} : { from: guns[0], also: guns[6] }) })); g.crew = crew.slice(0, 6).map(id => ({ id, level: 1 })); return g.weapons.length + g.crew.length; });
    const open = async () => { await page.tap('#bottleback'); await sleep(LOCK); await page.tap('#bottlebtn'); await sleep(LOCK); };
    const steady = () => page.evaluate(() => { const o = []; for (const q of ['#bottle h2', '#bottlemsg', '#bottleback']) { const e = document.querySelector(q); if (!e.offsetParent) continue; const r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) o.push(`${q} ${Math.round(r.top)} to ${Math.round(r.bottom)}`); } const l = document.getElementById('bottleitems'); if (l.clientHeight < 60) o.push(`items only ${l.clientHeight} high`); return o; });
    await open(); let off = await steady(); ok(deck === 12 && await page.locator('#bottleitems .keep').count() === 13 && !off.length, `KEEP-1 a full ship leaves the title and Not now in place${at} ${off.join('; ')}`); await look('bottle', 'the bottle of a full ship');
    await page.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full'); }; }); await page.tap('#bottleitems .keep'); await sleep(LOCK);
    off = await steady(); ok(/Couldn't save/.test(await page.textContent('#bottlemsg')) && !off.length, `KEEP-1 so does a failed save${at} ${off.join('; ')}`); await look('bottle', 'the bottle after a failed save');
    await page.evaluate(() => { Storage.prototype.setItem = window.__set; const g = window.__game.sim; [g.weapons, g.crew] = window.__was; }); await open();
    await page.tap('#bottleitems .keep'); await sleep(200); s = await saved();
    ok(s.bottle.found.includes('deckCannons') && await page.evaluate(() => window.__game.flow.mode === 'port' && document.getElementById('bottlebtn').hidden), `KEEP-1 one thing stowed, saved at once, and the bottle is gone${at}`);
    // The Storm level dial (DIAL-2, DIAL-4): not there before a win, then up and down by taps, saved, and in the run.
    await start({ ...SAVE, skipper: 'pip', bottle: undefined }); ok(await page.$eval('#stormbtn', b => b.hidden), `DIAL-4 no dial before the first win${at}`);
    await start({ ...SAVE, bossWins: 2, stormWon: 3, storm: 2 }); await look('title', 'the title with the dial');
    ok(await page.evaluate(() => { const a = document.getElementById('rankbtn').getBoundingClientRect(); return [...document.querySelectorAll('.sounds button')].every(b => { const r = b.getBoundingClientRect(); return r.right <= a.left + 1 || r.bottom <= a.top + 1 || r.top >= a.bottom - 1; }); }), `the Sound switch is clear of the rank${at}`);
    await page.tap('#stormbtn'); await sleep(200); await page.tap('#stormmore'); await page.tap('#stormmore'); await look('storm', 'the Storm level screen');
    ok(await page.$eval('#stormmore', b => b.disabled) && (await saved()).storm === 4, `DIAL-2 up to the highest open level, and saved${at}`);
    await page.tap('#stormless'); await page.tap('#stormback'); await sleep(200); await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.flow.mode === 'play'); ok(await page.evaluate(() => window.__game.sim.stormLevel === 3), `DIAL-1 the run is at the level chosen${at}`);
    // The Captain's Log (LOG-6): every page, with nothing found and with everything, and a run written into it.
    const full = await page.evaluate(() => { const d = window.__game.sim.data; return { foes: Object.fromEntries(window.__game.sim.types.map(t => [t, 1234])), have: [...Object.keys(d.weapons), ...Object.keys(d.crew), ...Object.keys(d.evo), ...Object.keys(d.curses.items)], ships: Object.fromEntries(Object.keys(d.hulls).map(h => [h, { runs: 123, leg: 3, whirls: 9, wins: 0, storm: 0 }])), best: Array.from({ length: 10 }, (_, k) => ({ win: 1, storm: 10, leg: 3, gold: 1234 - k, sec: 900, level: 33, sunk: 2345, hull: 'flyingDutchman', captain: 'ironbeard', day: '2026-12-25' })) }; });
    for (const [log, what] of [[undefined, 'empty'], [full, 'full']]) {
      await start({ ...SAVE, log }); await page.tap('#rankbtn'); await sleep(200); await look('voyage', 'the Voyage log'); await page.tap('#logbtn'); await sleep(200);
      for (const p of await page.$$eval('#logtabs button', b => b.map(x => x.dataset.page))) {
        await page.click(`#logtabs [data-page="${p}"]`); await look('log', `the ${what} log ${p}`);
        ok(await page.$$eval('#logpage canvas', c => c.every(x => !x.hidden && x.width > 0)), `LOG-6 every ${p} entry has its picture${at}`);
        if (p === 'foes') { // the page's own entries, not what the last page left behind, and really drawn (LOOK-6)
          const [all, cards, drawn] = await page.evaluate(() => [Number(document.getElementById('logcount').textContent.split(' of ')[1]), document.querySelectorAll('#logpage .entry').length, [...document.querySelectorAll('#logpage canvas')].filter(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v)).length]);
          ok(all > 30 && cards === all && drawn === all, `LOG-6 LOOK-6 the ${what} log lists every foe, ${drawn} of ${all} drawn${at}`);
        }
      }
    }
    await page.tap('#logback'); await sleep(200); await page.tap('#voyageback'); await sleep(200); await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.flow.mode === 'play'); await page.evaluate(() => { window.__game.sim.ship.hull = 0; });
    await page.waitForSelector('#over:not([hidden])', { timeout: 15000 }); const kept = (await saved()).log; ok(kept.ships.sloop.runs === 124 && kept.best.length === 10, `LOG-1 a finished run is in the log${at}`);
    // A run in progress (MID rules): the page is closed in the middle of it and opened again.
    const at2 = () => page.evaluate(() => { const g = window.__game.sim; return JSON.stringify([g.seed, g.tick, g.leg, g.mode, g.ship.gold, g.ship.hull, g.foes.n]); }), mode = () => page.evaluate(() => window.__game.flow.mode), again = async () => { await page.reload(); await page.waitForFunction(() => window.__game); await page.waitForSelector('#title:not([hidden])'); await sleep(LOCK); };
    await start({ ...SAVE, bottle: undefined }); await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.sim.tick > 120); await page.tap('#pausebtn'); await sleep(300); let was = await at2();
    const keptSame = () => page.evaluate(() => { const k = JSON.parse(localStorage.getItem('broadside.run') || 'null'), g = window.__game.sim; return !!k && k.end.timeAtSeaSec === g.tick / g.data.sim.tickHz; }); ok(await keptSame(), `MID-2 the pause menu writes the run at once${at}`);
    await again(); ok(/waiting/.test(await page.textContent('#titleline')), `MID-3 the title says a run is waiting${at}`); await look('title', 'the title with a run waiting');
    await setSail(page, { how: 'click' }); await sleep(LOCK); await look('kept', 'the waiting run'); const runIs = () => page.evaluate(() => JSON.parse(localStorage.getItem('broadside.run')).id), idWas = await runIs(); await page.tap('#keptgo'); await sleep(300); ok(await runIs() === idWas && idWas.length > 8, `MID-4 it keeps its own id${at}`); ok(await mode() === 'paused' && await at2() === was, `MID-1 MID-3 it is the same run, paused${at}`);
    await page.tap('#continue'); await page.waitForFunction(t => window.__game.sim.tick > t, JSON.parse(was)[1] + 30); ok(true, `it sails on${at}`);
    await page.evaluate(() => { const g = window.__game.sim; g.god = true; g.ship.gold = 200; g.toPort = true; }); await page.waitForSelector('#port:not([hidden])'); ok(await keptSame(), `MID-2 the port writes the run at once${at}`); await sleep(LOCK); await page.tap('#tavern'); await sleep(LOCK); await page.tap('#tavgames .game:nth-child(3)'); await sleep(LOCK); await page.tap('#bonesstake .big'); await sleep(LOCK);
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); was = await at2();
    await again(); await setSail(page, { how: 'click' }); await sleep(LOCK); await page.tap('#keptgo'); await sleep(LOCK); ok(await mode() === 'bones' && await at2() === was, `MID-2 MID-3 kept in the background, and back in the same game of Bones${at}`); await look('bones', 'Bones taken up again');
    await again(); // the title: nothing is put away as this page closes
    await page.evaluate(k => { const v = JSON.parse(localStorage.getItem(k)); v.version = '0'; v.end.doubloons = 7; localStorage.setItem(k, JSON.stringify(v)); }, 'broadside.run'); const had = (await saved()).doubloons;
    await again(); ok((await saved()).doubloons === had + 7 && /updated.* 7 doubloons/.test(await page.textContent('#titleline')), `MID-5 a run from before an update is banked, and the title says so${at}`); await look('title', 'the title after an update');
    await setSail(page, { how: 'click' }); await sleep(300); ok(await mode() === 'play', `and Set sail starts anew${at}`);
    // MID-4: the game open in two windows, and a phone that can't write.
    await start({ ...SAVE, bottle: undefined, doubloons: 150 }); await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.sim.tick > 60); await page.evaluate(() => { window.__game.sim.goldEarned = 640; }); await page.tap('#pausebtn'); await sleep(LOCK);
    const other = await page.context().newPage(); await other.goto(page.url()); await other.waitForSelector('#title:not([hidden])'); await other.waitForFunction(() => window.__game); /* its buttons do nothing before that */ await sleep(LOCK); await other.evaluate(() => document.querySelector('[data-leg="1"]').click()); await sleep(LOCK);
    await other.evaluate(() => { const real = Storage.prototype.setItem; window.__real = real; Storage.prototype.setItem = function (k, v) { if (k === 'broadside.save') throw new Error('full'); real.call(this, k, v); }; document.querySelector('#keptend').click(); }); await sleep(200);
    ok(await other.evaluate(() => window.__game.flow.mode === 'kept' && /couldn't be banked/.test(document.querySelector('#keptpays').textContent) && !!localStorage.getItem('broadside.run')) && (await saved()).doubloons === 150, `MID-4 a pay the phone can't keep is said, and the run waits${at}`);
    { const fits = await other.evaluate(() => { const s = document.querySelector('#kept'); return s.scrollWidth <= s.clientWidth && s.scrollHeight <= s.clientHeight; }); ok(fits, `and that screen fits${at}`); if (shotsDir) await other.screenshot({ path: join(shotsDir, `captains-kept-stuck-${size.width}x${size.height}.png`) }); }
    ok(await other.evaluate(() => { const k = 'broadside.run', was = localStorage.getItem(k), v = JSON.parse(was); v.version = '0'; window.__real.call(localStorage, k, JSON.stringify(v)); document.querySelector('#keptback').click(); document.querySelector('[data-leg="1"]').click(); const hidden = document.querySelector('#keptgo').offsetParent === null; window.__real.call(localStorage, k, was); return hidden && window.__game.flow.mode === 'kept'; }), `MID-5 a run from before an update can't be gone on with${at}`);
    await other.evaluate(() => { Storage.prototype.setItem = window.__real; }); await sleep(LOCK); await other.click('#keptback'); await sleep(LOCK); await other.evaluate(() => document.querySelector('[data-leg="1"]').click()); await sleep(LOCK); await other.click('#keptend'); await other.click('#saillegs'); await other.waitForFunction(() => window.__game.flow.mode === 'play'); ok((await saved()).doubloons === 214, `MID-4 it is paid once there is room${at}`);
    await other.close(); await page.bringToFront(); await page.evaluate(() => document.querySelector('#quit').click()); await page.waitForSelector('#over:not([hidden])', { timeout: 15000 }); ok((await saved()).doubloons === 214 && /banked before/.test(await page.textContent('#overcoins')), `MID-4 the same run, ended in another window, isn't paid again${at}`);
    // RUN-9: the most a run can say at once: a win, a full ship, new captains, a Storm level, a badge and a captain's level.
    await start({ ...SAVE, captainXp: 100, skipper: 'polly', deeds: { sunk: 1200, legs: 4, whirls: 2, gold: 1990, level: 24 }, bossWins: 1, stormWon: 8, storm: 9, sailed: { sloop: 1190 } }); await page.evaluate(() => { document.querySelector('[data-leg="1"]').click(); document.querySelector('#saillegs').click(); }); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await page.evaluate(async () => { const g = window.__game.sim, d = g.data, { recomputeStats } = await import('./engine/sim.js');
      g.weapons = Object.keys(d.weapons).filter(id => d.weapons[id].kind).slice(0, 7).map(id => ({ id, level: 1 })); recomputeStats(g); g.guns.forEach(w => { g.dmgTicks[w.code] = 9999; }); g.dmgTotal.fill(123456); g.seed = 4294967295; g.hullLevel = 10; g.startGuns = ['harpoonLine', 'boardingCrew']; g.fittings = Object.keys(d.fittings.list || d.fittings.parts).slice(0, 2);
      g.ship.level = 30; g.goldEarned = 4000; g.ship.sunk = 2000; g.whirls.push({ result: 'win' }); g.tick += 60 * 60 * 20; g.mode = 'over'; g.result = 'win'; g.ending = 'victory'; });
    await page.waitForSelector('#news:not([hidden])', { timeout: 8000 }); await sleep(LOCK); await page.tap('#newslater'); // CAVE-20: the caves' card comes first
    await page.waitForSelector('#over:not([hidden])', { timeout: 8000 }).catch(() => {}); await sleep(LOCK); const said = await page.textContent('#overbadge');
    ok(/new captains/.test(said) && /Storm level 10 is open/.test(said) && await page.locator('#overdmg tbody tr').count() >= 7 && await page.isVisible('#overup'), `CAPN-3 DIAL-2 the results tell what opened${at}: "${said}"`); await look('over', 'the results with everything at once');
    ok(await page.evaluate(() => { const o = document.getElementById('over'); return o.scrollHeight <= o.clientHeight + 1 && [...o.querySelectorAll('button')].every(b => b.getBoundingClientRect().bottom <= innerHeight - 2); }), `RUN-9 and its buttons stay clear of the edge${at}: ${await page.textContent('#overseed')}`);
    // DIAL-4: the title with the longest rank, a big bank and a Storm level: nothing lies over anything else.
    await start({ ...SAVE, doubloons: 98765, captainXp: 999999, bossWins: 9, stormWon: 9, storm: 10 }); const over = await page.evaluate(() => { const all = [...document.querySelectorAll('#title button, #title .bankline, #title h1, #title p')].filter(e => e.offsetParent), o = []; all.forEach((a, i) => all.slice(i + 1).forEach(b => { if (a.contains(b) || b.contains(a)) return; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 0.5 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 0.5) o.push(`${a.id || a.textContent.trim()} on ${b.id || b.textContent.trim()}`); })); return o; });
    ok(!over.length, `DIAL-4 a full title has nothing on top of anything${at}: ${over.join('; ')}`); await look('title', 'the title with a big bank');
    ok(!errors.length, `no errors on the captains' screens${at} ${errors.join(' ')}`);
    await context.close();
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const i = process.argv.indexOf('--shots');
  const server = await startServer(0), browser = await chromium.launch();
  let bad = 0;
  await checkCaptains({ browser, base: `http://localhost:${server.address().port}/`, shotsDir: i > 0 ? process.argv[i + 1] : null,
    ok: (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) bad++; } });
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
}
