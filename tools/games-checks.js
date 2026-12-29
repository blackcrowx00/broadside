// The browser checks for Bones, Three Kegs and the Bounty Wager (DICE, KEG and WAGE
// rules). `npm run check:browser` runs them with the rest; on their own:
//   node tools/games-checks.js [--shots <folder>]
// And TAV-14: every tavern screen, in every state, at every iPhone's size (only this part: --fit, and one size: --size 693x270).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from './serve.js';
import { newPage, openPortList } from './browser-kit.js';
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
    await openPortList(page); await sleep(LOCK); await page.tap('#tavern'); await sleep(LOCK);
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
    await page.tap('#wager [data-tavleave]'); await sleep(LOCK); await page.tap('#listcastoff'); await sleep(200);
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

// TAV-14: every iPhone held sideways: [width, height, side safe area, bottom safe area]. Two with a Home button; three
// with Display Zoom or a small screen; the rest by size, each also as low as Safari's bars make it.
const PHONES = [[568, 320, 0, 0], [667, 375, 0, 0], [693, 320, 50, 21], [693, 270, 50, 21], [812, 375, 50, 21], [812, 325, 50, 21],
  [852, 393, 59, 21], [852, 343, 59, 21], [852, 290, 59, 21], [874, 402, 62, 21], [874, 330, 62, 21], [932, 430, 59, 21], [956, 440, 62, 21]];
// What each screen must show, how many, and the least width and height in px. Never words alone.
const PICTURE = { tavernmenu: ['.game canvas', 5, 30, 30], tide: ['#tideodds .seacell, .seacard.face', 1, 36, 20], tideplay: ['.seacard.face', 1, 44, 56], wheel: ['#wheelart', 1, 150, 150], wheelpick: ['.card canvas', 3, 28, 28],
  bones: ['.art .die', 3, 24, 24], bonesplay: ['.seat .die', 5, 24, 24], kegs: ['.keg canvas', 3, 40, 40], kegsplay: ['.keg canvas', 3, 60, 60], wager: ['.art canvas', 1, 44, 44] };

export async function checkBoth(kit) { await checkGames(kit); await checkTavernFits(kit); }

export async function checkTavernFits({ browser, base, ok, shotsDir }) {
  const one = process.argv.indexOf('--size'), queue = PHONES.filter(p => one < 0 || `${p[0]}x${p[1]}` === process.argv[one + 1]);
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await oneSize(queue.shift()); }));

  async function oneSize([width, height, side, foot]) {
    const { context, page } = await newPage(browser, width > 700 ? 3 : 2, { width, height }), at = ` at ${width} × ${height}`;
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.addInitScript(css => { addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }); }, `:root { --safe-l: ${side}px; --safe-r: ${side}px; --safe-t: 0px; --safe-b: ${foot}px; }`);
    await page.goto(`${base}?seed=7&god=1`);
    await page.waitForSelector('#title:not([hidden])'); await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await page.evaluate(() => { const s = window.__game.sim; s.ship.gold = 500; s.toPort = true; });
    await openPortList(page); await sleep(LOCK); await page.evaluate(() => document.querySelector('#tavern').click()); await sleep(LOCK);
    const press = async sel => { await page.evaluate(q => { const b = [...document.querySelectorAll(q)].find(x => x.offsetParent && !x.disabled); if (!b) throw new Error(`no ${q}`); b.click(); }, sel); await sleep(LOCK); };
    const fresh = () => page.evaluate(async () => { const { newTavern } = await import('./engine/tavern.js'); window.__game.sim.tavern = newTavern(); });
    const look = async (id, name, kind = id) => {
      const bad = await page.evaluate(([i, side, foot, [pic, many, minW, minH]]) => {
        const el = document.getElementById(i), out = [], what = x => x.id || x.className || `${x.tagName} ${x.textContent.slice(0, 20)}`;
        if (!el.offsetParent && getComputedStyle(el).display === 'none') return ['not shown'];
        const off = r => r.left < side - 1 || r.right > innerWidth - side + 1 || r.top < -1 || r.bottom > innerHeight - foot + 1;
        for (const x of [el, ...el.querySelectorAll('*')]) {
          if (x !== el && !x.getClientRects().length) continue;
          const cs = getComputedStyle(x), r = x.getBoundingClientRect();
          if (/auto|scroll|hidden/.test(cs.overflowY) && (x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1)) out.push(`${what(x)} needs ${x.scrollWidth} × ${x.scrollHeight} and has ${x.clientWidth} × ${x.clientHeight}`);
          if (x === el || cs.visibility === 'hidden') continue;
          if (x.matches('button, p, h2, table, canvas, .die, .seat, .seacard, #wheelodds') && off(r)) out.push(`off the screen: ${what(x)} ends at ${Math.round(r.right)}, ${Math.round(r.bottom)}`);
          if (x.tagName === 'BUTTON' && (r.width < 43.9 || r.height < 43.9)) out.push(`small button: ${what(x)} ${r.width.toFixed(1)} × ${r.height.toFixed(1)}`);
          if (x.tagName === 'BUTTON' && (x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1) && !x.matches('.keg')) out.push(`cut off: ${what(x)}`);
          if ([...x.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(cs.fontSize) < 11.9) out.push(`small words: ${what(x)} ${cs.fontSize}`);
        }
        // Words over words, or over another button (kegs do cross while they swap).
        const own = [...el.querySelectorAll('button, p, h2, table, #wheelodds, #wheelart, .seat, .art')].filter(x => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');
        own.forEach((a, k) => own.slice(k + 1).forEach(b => {
          if (a.contains(b) || b.contains(a) || (a.matches('.keg') && b.matches('.keg'))) return; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
          const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w > 1 && h > 1.5) out.push(`${what(a)} lies over ${what(b)} by ${w.toFixed(0)} × ${h.toFixed(0)}`);
        }));
        const pics = [...el.querySelectorAll(pic)].filter(x => {
          const r = x.getBoundingClientRect(); if (r.width < minW || r.height < minH || off(r) || getComputedStyle(x).visibility === 'hidden') return false;
          return x.tagName !== 'CANVAS' || (x.width > 0 && x.getContext('2d').getImageData(0, 0, x.width, x.height).data.some((v, k) => k % 4 === 3 && v > 0));
        });
        if (pics.length < many) out.push(`its picture is missing or tiny: ${pics.length} of ${many} "${pic}" of at least ${minW} × ${minH} (${[...el.querySelectorAll(pic)].slice(0, 3).map(x => { const r = x.getBoundingClientRect(); return `${r.width.toFixed(0)} × ${r.height.toFixed(0)}`; }).join(', ') || 'none'})`);
        return out;
      }, [id, side, foot, PICTURE[kind]]);
      ok(!bad.length, `TAV-14 ${name}${at}${bad.length ? `: ${bad.slice(0, 5).join('; ')}` : ''}`);
      if (shotsDir) await page.screenshot({ path: join(shotsDir, `fit-${width}x${height}-${name.replace(/[^a-zA-Z]+/g, '-')}.png`) });
    };
    await look('tavernmenu', 'the menu');

    await press('#tavgames .game:nth-child(1)'); await look('tide', 'High Tide before the stake');
    await page.evaluate(() => { const r = document.getElementById('tiderange'); r.value = 40; r.dispatchEvent(new Event('input')); }); await press('#tideplace');
    // Three right guesses, by turns to one of the highest cards left and one of the lowest.
    const up = await page.evaluate(() => { const h = window.__game.sim.tavern.high, face = h.deck[0], rest = h.deck.slice(1).sort((a, b) => a - b), up = face <= 5; h.deck = [face, ...(up ? [rest.pop(), rest.shift(), rest.pop()] : [rest.shift(), rest.pop(), rest.shift()]), ...rest]; return up; });
    for (const higher of [up, !up, up]) await press(higher ? '#tidehigher' : '#tidelower');
    await look('tide', 'High Tide guessing', 'tideplay'); await press('#tidecash'); await look('tide', 'High Tide over', 'tideplay'); await fresh(); await press('#tide [data-tavback]');

    await press('#tavgames .game:nth-child(2)'); await look('wheel', 'the Wheel before the spin');
    await page.evaluate(async () => { // the next spin gives the Free Upgrade: the most to show
      const { makeRng, randInt } = await import('./engine/rng.js'), s = window.__game.sim; s.ship.hull = 5;
      for (let k = 1; ; k++) { const v = randInt(makeRng(k), 100); if (v >= 80 && v < 90) { s.rng.tavern = makeRng(k); return; } }
    });
    await press('#wheelspin'); await look('wheel', 'the Wheel turning');
    await page.waitForFunction(() => !!document.querySelector('#wheelodds .won'), null, { timeout: 15000 }); await sleep(LOCK);
    await look('wheel', 'the Wheel stopped'); await press('#wheelcards'); await look('wheelpick', 'the Free Upgrade');
    await press('#wheelpick .card'); await look('tavernmenu', 'the menu with what was won'); await fresh();

    await press('#tavgames .game:nth-child(3)'); await look('bones', 'Bones before the stake');
    await press('#bonesstake .big'); await look('bones', 'Bones opening', 'bonesplay'); await press('#bonesbid'); await look('bones', 'Bones in a round', 'bonesplay');
    if (await page.evaluate(() => !window.__game.sim.tavern.bones.show)) await press('#bonescall');
    await look('bones', 'Bones after a call', 'bonesplay');
    for (let k = 0; k < 60 && await page.evaluate(() => !!window.__game.sim.tavern.bones); k++) await press(await page.isVisible('#bonesnext') ? '#bonesnext' : await page.isDisabled('#bonescall') ? '#bonesbid' : '#bonescall');
    await look('bones', 'Bones over'); await press('#bones [data-tavback]');

    await press('#tavgames .game:nth-child(4)'); await look('kegs', 'Three Kegs before the stake');
    await press('#kegsstake .big'); await look('kegs', 'Three Kegs with the coin shown', 'kegsplay'); await page.waitForSelector('.keg:not(:disabled)', { timeout: 15000 });
    await look('kegs', 'Three Kegs to pick from', 'kegsplay'); await press('.keg'); await look('kegs', 'Three Kegs over', 'kegsplay'); await fresh(); await press('#kegs [data-tavback]');

    await press('#tavgames .game:nth-child(5)'); await look('wager', 'the Bounty Wager before the stake'); await press('#wagerstake .big'); await look('wager', 'the Bounty Wager placed'); await press('#wager [data-tavback]');
    await page.evaluate(() => { window.__game.sim.ship.gold = 20; }); await press('#tavernmenu [data-tavleave]'); await page.evaluate(() => document.querySelector('#tavern').click()); await sleep(LOCK); await look('tavernmenu', 'the menu when short of gold');

    // The last resort: lower than any iPhone, the game scrolls under a finger and Leave stays where it is.
    if (width === 693 && height === 270) {
      await page.evaluate(() => { window.__game.sim.ship.gold = 500; }); await fresh(); await press('#tavernmenu [data-tavleave]'); await page.evaluate(() => document.querySelector('#tavern').click()); await sleep(LOCK); await press('#tavgames .game:nth-child(1)');
      await page.setViewportSize({ width: 693, height: 200 }); await sleep(300);
      const cdp = await context.newCDPSession(page), drag = async (x, y, up) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let k = 1; k <= 8; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - up * k / 8 }] }); await sleep(20); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(300); };
      const seen = () => page.evaluate(() => { const r = document.getElementById('tideplace').getBoundingClientRect(), l = document.getElementById('tideleave').getBoundingClientRect(); return { place: r.bottom <= innerHeight, leave: l.top >= 0 && l.bottom < 60 && document.elementFromPoint(l.left + l.width / 2, l.top + l.height / 2)?.id === 'tideleave' }; });
      const was = await seen(); await drag(340, 150, 130); await drag(340, 150, 130); const now = await seen();
      ok(!was.place && now.place && was.leave && now.leave, `TAV-14 lower still (693 × 200), a finger scrolls to the stake and Leave stays: ${JSON.stringify([was, now])}`);
      if (shotsDir) await page.screenshot({ path: join(shotsDir, 'fit-scrolled.png') });
    }
    ok(!errors.length, `TAV-14 no errors${at} ${errors.join(' ')}`);
    await context.close();
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const i = process.argv.indexOf('--shots');
  const server = await startServer(0), browser = await chromium.launch();
  let bad = 0;
  const fitOnly = process.argv.includes('--fit');
  await (fitOnly ? checkTavernFits : checkBoth)({ browser, base: `http://localhost:${server.address().port}/`, shotsDir: i > 0 ? process.argv[i + 1] : null,
    ok: (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) bad++; } });
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
}
