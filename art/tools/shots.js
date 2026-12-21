// Screenshots of the game's screens (and the port on an iPhone SE) for the owner's review page (Heron).
//   node art/tools/shots.js <folder> [prefix] [only]
// `only` = "heal" takes just the flotsam crate and Salvager shots.
// iPhone 15 sideways (852 × 393 CSS px at 2×, the notch insets emulated):
// the level-up picker, the chest reveal, a busy sea, the storm, the port, the
// Shipwright and the results (Victory). Uses the preinstalled Chromium.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from '../../tools/serve.js';
import { newPage, fastForward } from '../../tools/browser-kit.js';

const dir = process.argv[2] || 'art/review/shots';
const prefix = process.argv[3] || '';
const only = process.argv[4] || '';
mkdirSync(dir, { recursive: true });
const server = await startServer(0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAFE = ':root { --safe-l: 59px; --safe-r: 59px; --safe-t: 0px; --safe-b: 21px; }';

async function open(query, viewport = { width: 852, height: 393 }) {
  const { context, page } = await newPage(browser, 2, viewport);
  await page.addInitScript(css => {
    addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); });
  }, SAFE);
  await page.goto(base + query);
  await page.evaluate(() => localStorage.clear());
  await page.click('[data-leg="1"]');
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  return { context, page };
}
const shot = (page, name) => page.screenshot({ path: join(dir, `${prefix}${name}.png`) });
const settle = async page => { for (let k = 0; k < 20; k++) { const m = await page.evaluate(() => window.__game.flow.mode); if (m === 'play') return; if (m === 'levelUp') { await sleep(450); await page.tap('#skip'); } else if (m === 'chest') await page.tap('#chest h2'); await sleep(100); } };

if (!only) {
  // A busy leg 1 at about 3:20 with a full build, then the picker and a chest.
  const { context, page } = await open('?seed=1000&god=1');
  await page.evaluate(() => { window.__game.sim.god = true; });
  await fastForward(page, 200 * 60);
  await settle(page);
  await sleep(1200);
  await shot(page, 'sea');
  await page.evaluate(async () => { const { dropGem } = await import('./engine/sim.js'); const s = window.__game.sim; dropGem(s, s.ship.x, s.ship.y, s.ship.xpNext - s.ship.xp); });
  await page.waitForSelector('#levelup:not([hidden])');
  await sleep(600);
  await shot(page, 'picker');
  await settle(page);
  await page.evaluate(async () => { const { dropChest } = await import('./engine/sim.js'); const s = window.__game.sim; dropChest(s, s.ship.x, s.ship.y); });
  await page.waitForSelector('#chest:not([hidden])');
  await sleep(300);
  await shot(page, 'chest');
  await page.tap('#chest h2');
  await settle(page);
  // The Storm Front, then the port and the Shipwright.
  await page.evaluate(() => { const s = window.__game.sim; s.legTick = Math.round(s.data.leg.durationSec * s.data.sim.tickHz) - 2; });
  await page.waitForSelector('#legend:not([hidden])');
  await sleep(1500);
  await settle(page);
  // (for the picture only) bring the storm wall close behind the ship so it is on screen
  await page.evaluate(() => { const s = window.__game.sim, st = s.storm; st.wall = s.ship.x * st.ux + s.ship.y * st.uy - 120; });
  await sleep(1200);
  await settle(page);
  await shot(page, 'storm');
  await page.evaluate(() => { const s = window.__game.sim; s.ship.gold = 240; s.ship.hull = 60; s.ship.x = s.storm.bx; s.ship.y = s.storm.by; });
  for (let k = 0; k < 20 && !(await page.isVisible('#port')); k++) { await settle(page); await sleep(200); }
  await sleep(300);
  await shot(page, 'port');
  await page.tap('#shipwright');
  await sleep(300);
  await page.tap('#offers .offer:nth-child(1) .lock');
  await sleep(200);
  await shot(page, 'shipwright');
  await context.close();
}
if (!only) {
  // The boss and the Victory results.
  const { context, page } = await open('?leg=3&seed=4242&god=1');
  await page.evaluate(() => { window.__game.sim.god = true; });
  await fastForward(page, 150 * 60);
  await settle(page);
  await page.evaluate(() => { const s = window.__game.sim; s.legTick = Math.round(s.data.leg.durationSec * s.data.sim.tickHz) - 2; });
  await page.waitForSelector('#legend:not([hidden])');
  await sleep(1400);
  await shot(page, 'boss');
  await settle(page);
  await page.evaluate(async () => { const { bossIndex } = await import('./engine/sim.js'); const s = window.__game.sim; s.foes.hp[bossIndex(s)] = 0; });
  await page.waitForSelector('#over:not([hidden])');
  await sleep(300);
  await shot(page, 'results');
  await context.close();
}
if (!only) {
  // The port on an iPhone SE size (667 × 375), before leg 3.
  const { context, page } = await open('?leg=2&seed=77&god=1', { width: 667, height: 375 });
  await page.evaluate(() => { const s = window.__game.sim; s.god = true; s.legTick = Math.round(s.data.leg.durationSec * s.data.sim.tickHz) - 2; });
  await page.waitForSelector('#legend:not([hidden])');
  await settle(page);
  await page.evaluate(() => { const s = window.__game.sim; s.ship.x = s.storm.bx; s.ship.y = s.storm.by; });
  for (let k = 0; k < 20 && !(await page.isVisible('#port')); k++) { await settle(page); await sleep(200); }
  await sleep(300);
  await shot(page, 'port-se');
  await context.close();
}
if (!only || only === 'heal') {
  // Flotsam crates on a leg 1 sea with foes about (HEAL-2 to HEAL-5), then a picker offering the Salvager (CREW-5).
  const { context, page } = await open('?seed=1000&god=1');
  await page.evaluate(() => { window.__game.sim.god = true; });
  await fastForward(page, 70 * 60);
  await settle(page);
  await page.evaluate(async () => {
    const { dropCrate } = await import('./engine/sim.js');
    const s = window.__game.sim;
    s.ship.hull = s.ship.maxHull; // at full hull the ship sails over crates without opening them (HEAL-5)
    dropCrate(s, s.ship.x + 56, s.ship.y - 22); dropCrate(s, s.ship.x - 62, s.ship.y + 26);
  });
  await sleep(500);
  await settle(page);
  await shot(page, 'crate');
  await page.evaluate(async () => { const { dropGem } = await import('./engine/sim.js'); const s = window.__game.sim; dropGem(s, s.ship.x, s.ship.y, s.ship.xpNext - s.ship.xp); });
  await page.waitForSelector('#levelup:not([hidden])');
  // (for the picture only) put the Salvager in the first card, then redraw the cards (Banish on and off)
  await page.evaluate(() => { const s = window.__game.sim; s.picker.cards[0] = { kind: 'newCrew', id: 'salvager', level: 1 }; s.banishes = Math.max(1, s.banishes); });
  await sleep(500);
  await page.tap('#banish'); await page.tap('#banish');
  await sleep(200);
  await shot(page, 'salvager');
  await context.close();
}
await browser.close();
server.close();
console.log(`screenshots in ${dir}`);
