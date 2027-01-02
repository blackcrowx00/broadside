// The results screen with as much to tell as a run can have (RUN-9), on every size of phone from 568 × 320 up, with a notch at the side and the home bar.
// `npm run check:browser` runs it in its misc part; on its own: node tools/results-checks.js [--shots <folder>]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA } from '../web/data/index.js';
import { startServer } from './serve.js';
import { newPage } from './browser-kit.js';

// [width, height, notch on both sides, home bar]. USUAL: what most phones and an iPad have, where an ordinary run keeps the usual layout.
const USUAL = [[667, 375, 0, 0], [812, 375, 50, 21], [844, 390, 47, 21], [852, 393, 59, 21], [1024, 768, 0, 20]];
const SIZES = [[568, 320, 0, 0], [568, 320, 59, 21], [640, 360, 0, 0], [667, 300, 0, 0], [667, 341, 0, 0], [667, 353, 0, 0], [667, 365, 0, 0], [734, 316, 0, 0], [740, 360, 0, 0], [812, 325, 50, 21], [812, 375, 50, 0], [874, 402, 62, 21], [896, 414, 48, 21], [915, 412, 0, 0], [932, 430, 59, 21], ...USUAL];
// The most rows of damage: a Galleon's 7 slots, all evolved, two of them unions of two weapons each (which frees a slot to fill again), and the Ram Bow.
const both = id => [id, DATA.evo.recipes.find(r => r.weapon === id).becomes];
const LONE = ['deckCannons', 'swivelGun', 'grapeshot', 'chainShot', 'harpoonLine', 'boardingCrew'].flatMap(both), UNIONS = ['mortar', 'powderKegs', 'parrot', 'signalFlares', 'volcanoMortar', 'firebird'];
const ALL = { hull: 'galleon', hullLevel: DATA.hullLevels.costs.length, skipper: 'polly', stormLevel: 10, keepsake: 'boardingCrew', fittings: ['ramBow', 'copperBottom'], startGuns: ['harpoonLine', 'boardingCrew'] };
const LONGEST = Object.entries(DATA.openSea.strengths).sort((a, b) => a[1].name.length - b[1].name.length).at(-1)[0]; // OSEA-25: the longest name of a strength
const upTo = l => { const c = DATA.captain; let xp = c.firstCost; for (let k = 3; k <= l; k++) xp += c.costBase + c.costStep * (k - 3); return xp; }; // the XP that reaches level l
const RUNS = { // `xp` and `sailed`: what the save had before; `sim`: how the run ended
  'an ordinary run': { xp: upTo(9) + 20, sailed: 0, rows: LONE.slice(0, 6), sunk: 800, gold: 420, min: 9, sim: { hull: 'sloop' } },
  'two levels, a badge and a bounty': { xp: upTo(8) - 1, sailed: 19, rows: LONE.slice(0, 6), sunk: 1100, gold: 1500, min: 14, whirls: 3, bounty: true, up: 2, sim: { hull: 'sloop' } },
  'the first win, three levels at once': { xp: 0, sailed: 9, rows: LONE.slice(0, 9), sunk: 1100, gold: 2500, min: 16, whirls: 3, level: 30, win: true, up: 3, sim: { hull: 'junkyardRaft' } },
  'a win on a Galleon with everything': { xp: upTo(8) - 1, sailed: 80, rows: [...LONE, ...both('parrot')], sunk: 2345, gold: 12345, min: 16, whirls: 3, bounty: true, level: 33, win: true, up: 2, sim: { ...ALL, stormLevel: 9 } },
  'hours on the Open Sea, and 17 weapons\' lines': { xp: upTo(6) - 1, sailed: 84, rows: [...LONE.slice(0, 10), ...UNIONS, 'ramBow'], sunk: 12345, gold: 23456, min: 75, whirls: 6, level: 44, openSea: true, up: 4, sim: ALL },
  'the Open Sea won with everything': { xp: upTo(8) - 1, sailed: 80, rows: [...LONE.slice(0, 10), ...UNIONS, 'ramBow'], sunk: 12345, gold: 23456, min: 38, whirls: 6, bounty: true, level: 44, openSea: true, win: true, up: 2, sim: { ...ALL, stormLevel: 9 } },
};

export async function checkResults({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  for (const [name, r] of Object.entries(RUNS)) {
    const { context, page } = await newPage(browser, 2, { width: 844, height: 390 });
    await page.goto(`${base}?seed=9`);
    await page.evaluate(([xp, hull, min]) => localStorage.setItem('broadside.save', JSON.stringify({ version: 3, doubloons: 12345, captainXp: xp, hull, hulls: ['sloop', 'galleon'], bossWins: 0, deeds: { sunk: 10, legs: 4, whirls: 0, gold: 10, level: 2 }, sailed: { [hull]: min * 60 } })), [r.xp, r.sim.hull, r.sailed]);
    await page.reload(); await page.evaluate(() => { document.querySelector('[data-leg="1"]').click(); document.querySelector('#saillegs').click(); }); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await page.evaluate(r => {
      const g = window.__game.sim; Object.assign(g, r.sim, { seed: 4294967295, goldEarned: r.gold, tavernNet: -r.gold >> 1, tick: 3600 * r.min + 59, leg: 3, ports: 2 }); g.ship.level = r.level || 12; g.ship.sunk = r.sunk;
      g.dmgIds.forEach((id, k) => { const on = r.rows.includes(id); g.dmgTicks[k] = on ? 9999 : 0; g.dmgTotal[k] = on ? 123456 : 0; });
      for (let k = 0; k < (r.whirls || 0); k++) g.whirls.push({ result: 'win' }); if (r.bounty) g.bounty = { state: 'sunk' }; if (r.openSea) { g.openSea = true; g.strength = r.strength; g.leg = 8; }
      g.mode = 'over'; g.result = r.win ? 'win' : 'loss'; g.ending = r.win ? 'victory' : 'sunk';
    }, { ...r, strength: LONGEST });
    await page.waitForFunction(() => window.__game.flow.mode === 'news' || !document.getElementById('over').hidden, null, { timeout: 8000 }); // CAVE-20: the caves' card may come first
    if (await page.evaluate(() => window.__game.flow.mode === 'news')) { await page.waitForTimeout(450); await page.tap('#newslater'); }
    await page.waitForSelector('#over:not([hidden])');
    const said = await page.evaluate(() => [...document.querySelectorAll('#over .sum p, #overseed')].filter(e => e.offsetParent).map(e => e.textContent).join(' | ')), rows = await page.locator('#overdmg tbody tr').count();
    ok(rows === r.rows.length && (!r.up || /Opened: /.test(said)) && (!r.bounty || /for the bounty/.test(said)) && (!r.win || /Storm level \d+ is open/.test(said)) && (!r.up || /New for your ships/.test(said)) && (!r.openSea || said.includes(`Open Sea, ${DATA.openSea.strengths[LONGEST].name}`)), `RUN-9 ${name}: ${rows} lines of damage, and "${said}"`);
    for (const [width, height, side, low] of SIZES) {
      await page.evaluate(([side, low]) => { const s = document.getElementById('insets') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'insets' })); s.textContent = `:root { --safe-l: ${side}px; --safe-r: ${side}px; --safe-b: ${low}px; }`; }, [side, low]);
      await page.setViewportSize({ width: width + 1, height }); await page.setViewportSize({ width, height }); await page.waitForFunction(w => innerWidth === w, width); await page.waitForTimeout(60);
      const got = await page.evaluate(([side, low]) => {
        const o = document.getElementById('over'), box = e => e.getBoundingClientRect(), on = [...o.querySelectorAll('button, h2, #overicon, p, .sum, table, tr')].filter(e => e.offsetParent), out = [], name = e => e.id || e.textContent.trim().slice(0, 20);
        for (const e of on) { const b = box(e); if (b.left < side - .5 || b.right > innerWidth - side + .5 || b.top < -.5 || b.bottom > innerHeight - low + .5) out.push(`off the screen: ${name(e)}`); if (e.tagName === 'BUTTON' && (b.width < 43.9 || b.height < 43.9)) out.push(`too small: ${name(e)}`); }
        for (const e of o.querySelectorAll('.sum, #overdmg')) if (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1) out.push(`cut: ${e.id || 'the run'}`);
        const parts = [o.querySelector('.overhead'), o.querySelector('.sum'), document.getElementById('overdmg'), document.getElementById('overseed'), ...o.querySelectorAll('button')]; // nothing lies on anything else
        parts.forEach((a, i) => parts.slice(i + 1).forEach(z => { const p = box(a), q = box(z); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) out.push(`${name(a)} on ${name(z)}`); }));
        return { out, tight: o.classList.contains('tight') };
      }, [side, low]);
      const at = `${width} × ${height}${side ? ', a notch' : ''}${low ? ', the home bar' : ''}`, plain = !r.win && !r.openSea && USUAL.some(u => u.join() === [width, height, side, low].join());
      ok(!got.out.length && !(plain && got.tight), `RUN-9 ${name}: all of it is whole at ${at}${got.tight ? ' (the tight layout)' : ''}${got.out.length ? `: ${got.out.join('; ')}` : ''}`);
      if (shotsDir) await page.screenshot({ path: join(shotsDir, `results-${Object.keys(RUNS).indexOf(name)}-${width}x${height}${side ? 'n' : ''}.png`) });
    }
    ok(!page.errors.length, `${name}: no errors ${page.errors.join(' | ')}`); await context.close();
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const i = process.argv.indexOf('--shots'), server = await startServer(0), browser = await chromium.launch(); let bad = 0;
  await checkResults({ browser, base: `http://localhost:${server.address().port}/`, shotsDir: i > 0 ? process.argv[i + 1] : null, ok: (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) bad++; } });
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
}
