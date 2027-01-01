// Shows the sample of port-island.js in the real game, for the owner to compare: node art/tools/port-island-look.js <folder>
// The game in web/ stays as it is. This script opens it in a browser and hands it the sample's map and pictures in place of the Sunny harbor's,
// so the ship, the walkers, the signs, the HUD and the buttons in both pictures are the game's own. It writes compare.png and island.png.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { Pic } from '../review/sketches/r3.js';
import { startServer } from '../../tools/serve.js';

const [dir] = process.argv.slice(2), here = path.dirname(fileURLToPath(import.meta.url)), web = f => fs.readFileSync(path.join(here, '../../web', f), 'utf8'); if (!dir) throw new Error('node art/tools/port-island-look.js <folder>');
const work = path.join(dir, 'parts'); execFileSync(process.execPath, [path.join(here, 'port-island.js'), work], { stdio: 'inherit' });
const { size: [W, H], things, land } = JSON.parse(fs.readFileSync(path.join(work, 'port.json'), 'utf8'));
const swap = (text, from, to) => { if (!text.includes(from)) throw new Error(`the game has changed: ${from}`); return text.replace(from, to); };
const js = text => ({ contentType: 'text/javascript', body: text }), png = body => ({ contentType: 'image/png', body });
const SAMPLE = {
  'js/port-ui.js': js(swap(web('js/port-ui.js'), 'b.drawImage(pic.ground', 'window.__game.renderer.prepareWater(\'clear\', 400); window.__game.renderer.isleSea(b, cx, cy, view.w, view.h, time, \'clear\', calm); b.drawImage(pic.ground')), // the game's own sea round it, as on the start island
  'art/port.js': js(`export const SIZE = [${W}, ${H}], FRAMES = 4;\nexport const PORTS = { sunny: { tint: null, things: ${JSON.stringify(things)} } };`),
  'data/ports.js': js(`${web('data/ports.js')}\nObject.assign(ports.list.sunny, ${JSON.stringify(land)}, { places: places(${JSON.stringify(land.places)}) });`),
  'art/port/sunny-ground.png': png(fs.readFileSync(path.join(work, 'ground.png'))), 'art/port/sunny-things.png': png(fs.readFileSync(path.join(work, 'things.png'))), 'art/port/sunny-moves.png': png(new Pic(W * 2, H * 2).png()), // nothing moves in the sample but the ship and the sea
};
const SAVE = { version: 3, captainXp: 8830, bossWins: 1, hull: 'sloop', hulls: ['junkyardRaft', 'sloop', 'galleon'], doubloons: 321 };
const server = await startServer(0), base = `http://localhost:${server.address().port}/`, browser = await chromium.launch(), errors = [];
async function port(sample, viewport = { width: 844, height: 390 }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), page = await context.newPage(); page.on('pageerror', e => errors.push(String(e)));
  if (sample) for (const [file, answer] of Object.entries(SAMPLE)) await page.route(base + file, r => r.fulfill(answer));
  await page.addInitScript(s => localStorage.setItem('broadside.save', JSON.stringify(s)), SAVE); await page.goto(`${base}?port=sunny&seed=3&sea=clear`); await page.waitForFunction(() => window.__game);
  await page.evaluate(() => document.querySelector('#title [data-leg]').click()); await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await page.evaluate(() => { const s = window.__game.sim; s.god = true; s.ship.hull = 62; s.ship.gold = 140; s.toPort = true; }); await page.waitForSelector('#quicklist', { state: 'visible', timeout: 15000 });
  await page.evaluate(() => { window.__game.port.place.off.clear(); document.querySelector('[data-sign="bottle"]').hidden = false; }); // a test run has no bottle: its place is there all the same
  const stand = async (x, y, cat = [-17, 6]) => { await page.evaluate(([x, y, [a, b]]) => { const s = window.__game.port.place; [s.me.x, s.me.y, s.cat.x, s.cat.y] = [x, y, x + a, y + b]; }, [x, y, cat]); await page.waitForTimeout(700); };
  await page.waitForTimeout(900); return { page, stand, shot: () => page.screenshot(), close: () => context.close() };
}
export { port, land, browser, server, errors, work, dir, W, H };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const today = await port(false), before = await today.shot(); await today.close();
  const above = await port(true), after = await above.shot(); await above.close();
  const whole = await port(true, { width: W * 2, height: H * 2 }); await whole.page.addStyleTag({ content: '#hud, #pausebtn, #portwalk button, #portsay { visibility: hidden !important; }' }); await whole.page.waitForTimeout(400); fs.writeFileSync(path.join(dir, 'island.png'), await whole.shot()); await whole.close();
  const url = b => `data:image/png;base64,${b.toString('base64')}`, font = fs.readFileSync(path.join(here, '../review/fonts/opendyslexic-latin-400-normal.woff2')).toString('base64'), page = await browser.newPage({ viewport: { width: 1768, height: 1000 } });
  await page.setContent(`<style>@font-face { font-family: OD; src: url(data:font/woff2;base64,${font}); } body { margin: 0; padding: 28px 40px 40px; background: #f6efe0; color: #1f1220; font: 40px/1.3 OD; } h1 { margin: 20px 0 12px; font: inherit; font-size: 46px; } img { display: block; width: 1688px; height: 780px; border-radius: 10px; }</style><h1 style="margin-top:0">Today</h1><img src="${url(before)}"><h1>From above</h1><img src="${url(after)}">`);
  await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: path.join(dir, 'compare.png'), fullPage: true });
  await browser.close(); server.close(); if (errors.length) throw new Error(errors.join('\n')); console.log('compare.png and island.png');
}
