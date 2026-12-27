// The browser checks for Bones, Three Kegs and the Bounty Wager (DICE, KEG and WAGE
// rules). `npm run check:browser` runs them with the rest; on their own:
//   node tools/games-checks.js [--shots <folder>]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from './serve.js';
import { newPage } from './browser-kit.js';
import { setSail } from './set-sail.js';

const SIZES = [{ width: 568, height: 320 }, { width: 667, height: 300 }, { width: 667, height: 375 }, { width: 852, height: 393 }], LOCK = 450;
const SAFE = ':root { --safe-l: 59px; --safe-r: 59px; --safe-t: 0px; --safe-b: 21px; }';
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function checkGames({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  for (const size of SIZES) {
    const { context, page } = await newPage(browser, 2, size), at = ` at ${size.width} × ${size.height}`;
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    if (size.width > 800) await page.addInitScript(css => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }); }, SAFE);
    await page.goto(`${base}?seed=7&god=1`);
    // On screen: nothing past the edge, nothing cut off, every button at least 44 px.
    const look = async (id, name) => {
      const bad = await page.evaluate(i => {
        const el = document.getElementById(i), out = [], cs = getComputedStyle(document.documentElement), side = parseFloat(cs.getPropertyValue('--safe-l')) || 0;
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) out.push(`scrolls ${el.scrollHeight} in ${el.clientHeight}`);
        for (const x of el.querySelectorAll('button, p, h2, .seat, .die')) { if (!x.offsetParent) continue; const r = x.getBoundingClientRect(); if (r.left < side - 1 || r.right > innerWidth - side + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push(`off the edge: ${x.id || x.className || x.textContent.slice(0, 20)}`); if (x.tagName === 'BUTTON' && (r.width < 44 || r.height < 44)) out.push(`small: ${x.id}`); if (x.scrollWidth > x.clientWidth + 1 && x.clientWidth) out.push(`cut off: ${x.id || x.textContent.slice(0, 20)}`); }
        return out;
      }, id);
      ok(!bad.length, `${name} fits${at}${bad.length ? `: ${bad.join('; ')}` : ''}`);
      if (shotsDir) await page.screenshot({ path: join(shotsDir, `games-${name.replaceAll(' ', '-')}-${size.width}.png`) });
    };
    const g = fn => page.evaluate(fn), mode = () => g(() => window.__game.flow.mode), open = async n => { await sleep(LOCK); await page.tap(`#tavgames .game:nth-child(${n})`); await sleep(LOCK); };
    await page.waitForSelector('#title:not([hidden])'); await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await g(() => { const s = window.__game.sim; s.ship.gold = 500; s.toPort = true; });
    await page.waitForSelector('#port:not([hidden])'); await sleep(LOCK); await page.tap('#tavern'); await sleep(LOCK);
    await look('tavernmenu', 'the menu with five games');
    const back = async gold => { await page.tap('#tavernmenu [data-tavleave]'); await sleep(LOCK); await page.evaluate(n => { window.__game.sim.ship.gold = n; }, gold); await page.tap('#tavern'); await sleep(LOCK); };
    await back(20); await look('tavernmenu', 'the menu when short of gold'); ok((await page.$$('#tavgames .game:disabled')).length === 5, `TAV-4 all five are greyed out${at}`); await back(500);

    // Bones: played by the page's own buttons to its end.
    await open(3); await look('bones', 'Bones before the stake');
    await page.tap('#bonesstake .big'); await sleep(LOCK); await look('bones', 'Bones opening');
    ok((await page.$$('.seat .die.hid')).length === 6 && !(await page.isVisible('#bonesback')), `DICE-1 the regulars' six dice are hidden, and Back is away during a game${at}`);
    let shows = 0, bids = 0;
    for (let k = 0; k < 80 && await g(() => !!window.__game.sim.tavern.bones); k++) {
      if (await page.isVisible('#bonesnext')) { if (!shows++) await look('bones', 'Bones after a call'); await page.tap('#bonesnext'); }
      else if (!await page.isDisabled('#bonescall') && (k % 3 === 2 || await page.isDisabled('#bonesbid'))) await page.tap('#bonescall');
      else { await page.tap('#bonesbid'); if (bids++ === 1) { await sleep(LOCK); await look('bones', 'Bones in a round'); } }
      await sleep(LOCK);
    }
    ok(shows > 0 && await page.isVisible('#bonesover'), `DICE-3 a whole game by taps: ${(await page.textContent('#bonesover'))}${at}`);
    await look('bones', 'Bones over'); await page.tap('#bonesback');

    // Three Kegs: no tap counts until they stand still; then the right keg pays double.
    await open(4); await look('kegs', 'Three Kegs before the stake');
    const before = await g(() => window.__game.sim.ship.gold);
    await page.tap('#kegsstake .big'); await sleep(500); await look('kegs', 'Three Kegs the coin shown');
    ok((await page.$$('.keg:disabled')).length === 3, `KEG-2 the kegs can't be tapped while they move${at}`); await sleep(1700); if (shotsDir) await page.screenshot({ path: join(shotsDir, `games-kegs-moving-${size.width}.png`) });
    await page.waitForSelector('.keg:not(:disabled)', { timeout: 12000 }); await sleep(LOCK);
    const end = await g(() => window.__game.sim.tavern.kegs.end), spots = await page.$$eval('.keg', bs => bs.map(b => b.getBoundingClientRect().left)), order = [...spots].sort((a, b) => a - b);
    await (await page.$$('.keg'))[spots.indexOf(order[end])].tap(); await sleep(200);
    const stake = await g(() => window.__game.sim.tavern.last.stake);
    ok(await g(() => window.__game.sim.ship.gold) === before + stake && await page.$eval('.keg.up.has', b => getComputedStyle(b.querySelector('.coin')).visibility) === 'visible', `KEG-3 the keg on the coin's spot pays double, and the coin is under it${at}`);
    await look('kegs', 'Three Kegs won'); await page.tap('#kegsback');

    // The Bounty Wager: placed in port, then its banners at sea.
    await open(5); await look('wager', 'the Bounty Wager'); await page.tap('#wagerstake .big'); await sleep(LOCK); await look('wager', 'the Bounty Wager placed'); ok(await g(() => !document.getElementById('wagerstake').offsetParent), `the stake is gone once the bet stands${at}`);
    await page.tap('#wager [data-tavleave]'); await sleep(LOCK); await page.tap('#castoff'); await sleep(200);
    await g(() => { const s = window.__game.sim; s.phase = 'waves'; s.pendingElites = 1; s.legTick = 61 * s.data.sim.tickHz; });
    const legend = async re => { try { await page.waitForFunction(r => new RegExp(r).test(document.getElementById('legendtitle').textContent), re, { timeout: 15000 }); return true; } catch { return false; } };
    ok(await legend('bounty is here'), `WAGE-4 the elite's coming is announced${at}: ${await page.textContent('#legendtext')}`); if (shotsDir) await page.screenshot({ path: join(shotsDir, `games-wager-sea-${size.width}.png`) });
    await g(() => { const s = window.__game.sim, i = [...s.foes.uid].indexOf(s.wager.uid); s.ship.hull = s.ship.maxHull; s.foes.hp[i] = 0; });
    ok(await legend('Bet won'), `WAGE-4 and so is the win${at}`);
    // The Cursed Treasure (TREA-3 to TREA-5): announced, then the choice by taps, both curses.
    await page.goto(`${base}?seed=9&god=1&leg=2`); await page.waitForSelector('#title:not([hidden])'); await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await g(() => { const s = window.__game.sim; s.treasure.at = s.legTick + 5; }); ok(await legend('glows'), `TREA-5 the treasure is announced${at}`);
    for (const curse of ['hull', 'hunter']) {
      await page.evaluate(c => { const s = window.__game.sim; Object.assign(s.treasure, { state: 'afloat', at: s.legTick, curse: c }); s.ship.x = s.treasure.x; s.ship.y = s.treasure.y; }, curse);
      await page.waitForSelector('#treasure:not([hidden])'); await sleep(LOCK); await look('treasure', `the Cursed Treasure ${curse}`);
      await page.tap(curse === 'hull' ? '#treasureleave' : '#treasuretake'); await page.waitForFunction(() => window.__game.flow.mode === 'play', null, { timeout: 5000 });
    }
    ok(await g(() => window.__game.sim.treasure.state === 'taken' && !!window.__game.sim.hunter) && await legend('hunted'), `TREA-4 taking it calls the hunter, and a banner says so${at}`);
    ok(!errors.length, `no errors on the games' screens${at} ${errors.join(' ')}`);
    await context.close();
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const i = process.argv.indexOf('--shots');
  const server = await startServer(0), browser = await chromium.launch();
  let bad = 0;
  await checkGames({ browser, base: `http://localhost:${server.address().port}/`, shotsDir: i > 0 ? process.argv[i + 1] : null,
    ok: (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) bad++; } });
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
}
