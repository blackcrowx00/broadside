// Find a new BUSY seed for tests/e2e/phone.test.js: a leg 3 bot run whose screen stays crowded.
//   node tools/busy-seed.js [seeds]     (32; about half a minute)
// It plays them in Chromium, where that test runs, because a long run can part from Node's. It ranks
// each run by its least drawn coverage over 6 s at sea, not by its foes, many of whom are off screen.
import { chromium } from 'playwright';
import { startServer } from './serve.js';
import { newPage } from './browser-kit.js';

const SEEDS = Number(process.argv[2] || 32), LEG = 3, LAST_SEC = 225;
const server = await startServer(0), browser = await chromium.launch(), found = [], seeds = Array.from({ length: SEEDS }, (_, k) => 1000 + k * 7919);
await Promise.all([0, 1, 2].map(async () => {
  while (seeds.length) {
    const seed = seeds.pop(), { context, page } = await newPage(browser, 1, { width: 852, height: 393 });
    await page.goto(`http://localhost:${server.address().port}/?leg=${LEG}&seed=${seed}&auto=1&god=1`);
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    found.push({ seed, ...(await page.evaluate(async last => {
      const { step } = await import('./engine/sim.js'), { botInput } = await import('./engine/bot.js'), s = window.__game.sim, c = [];
      for (let t = 0; t < last * 60; t++) { step(s, botInput(s)); s.ev.n = 0; if (t % 60 === 59) c.push(s.arena ? [0, 0] : [s.coverage, s.foes.n]); }
      let best = { sec: 0, cover: 0, foes: 0 };
      for (let i = 1; i + 5 < c.length; i++) { const w = c.slice(i - 1, i + 6), cover = Math.min(...w.map(x => x[0])); if (cover > best.cover) best = { sec: i + 1, cover, foes: Math.min(...w.map(x => x[1])) }; }
      return best;
    }, LAST_SEC)) });
    await context.close();
  }
}));
found.sort((a, b) => b.cover - a.cover);
for (const f of found.slice(0, 6)) console.log(`{ seed: ${f.seed}, leg: ${LEG}, sec: ${f.sec} }  at least ${(100 * f.cover).toFixed(1)}% covered and ${f.foes} foes`);
await browser.close(); server.close();
