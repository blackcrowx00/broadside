// Browser checks for Fort Barnacle's warnings (BOSS-7), at iPhone SE and iPhone 15 size
// (with its notch and home bar), started with ?boss=<seconds alive>. `npm run
// check:browser` runs it with the rest; on its own, for the pictures (boss-<message>-<phone>.png):
//   node tools/boss-checks.js [--shots <folder>] [--legs 1,2,3]
// --legs draws the same moments in those legs' colours too (the boss itself only comes on the last).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.js';
import { newPage } from './browser-kit.js';
import { DATA } from '../web/data/index.js';

const B = DATA.boss;
const PHONES = [
  { name: 'se', width: 667, height: 375, safe: [0, 0, 0, 0] },
  { name: 'iphone15', width: 852, height: 393, safe: [59, 59, 0, 21] },
];
// from: when the message starts (seconds alive); lasts: how long to look at most.
const MESSAGES = [
  { key: 'calm', text: B.name, from: 20, angry: false, shot: false },
  { key: 'getting-angry', text: 'Getting angry!', from: B.enrageAfterSec - B.enrageWarnSec, angry: false },
  { key: 'angry', text: 'ANGRY!', from: B.enrageAfterSec, angry: true },
  { key: 'storm-coming', text: 'Storm coming! Sink the fort!', from: B.squallAfterSec - B.squallWarnSec, angry: true },
  { key: 'squall', text: 'Storm! Losing hull!', from: B.squallAfterSec, angry: true, losing: true },
];

export async function checkBoss({ browser, base, ok, shotsDir, legs = [DATA.run.legs] }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  for (const phone of PHONES) for (const leg of legs) for (const m of MESSAGES) {
    const { context, page } = await newPage(browser, 2, { width: phone.width, height: phone.height });
    const [l, r, t, b] = phone.safe;
    await page.addInitScript(css => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }),
      `:root { --safe-l: ${l}px; --safe-r: ${r}px; --safe-t: ${t}px; --safe-b: ${b}px; }`);
    await page.addInitScript(() => { // how often each size of picture is drawn
      window.__drawn = {};
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (c, ...a) { const k = `${c.width}x${c.height}`; window.__drawn[k] = (window.__drawn[k] || 0) + 1; return draw.call(this, c, ...a); };
    });
    await page.goto(`${base}?seed=1000&hull=frigate&boss=${m.from - DATA.hud.noticeSec}`); // the banner is up first
    await page.click('[data-leg="1"]');
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    // The fort in sight, no escorts, a hull that lasts, and big numbers in the readout; on another leg's sea if asked.
    await page.evaluate(async leg => {
      const { bossIndex } = await import('./engine/sim.js');
      const s = window.__game.sim, i = bossIndex(s);
      s.waves = false; s.leg = leg; s.ship.gold = 1888; s.ship.sunk = 2888; s.ship.xpNext = 1e9; s.crates.n = 0; s.data = structuredClone(s.data); s.data.flotsam.everySec = 1e6;
      s.foes.x[i] = s.ship.x + 105; s.foes.y[i] = s.ship.y + 40;
    }, leg);
    await page.waitForFunction(from => { // not async: a promise would count as true
      const s = window.__game.sim;
      return s.tick - s.boss.born >= (from + 0.4) * s.data.sim.tickHz && window.__game.renderer.info.ready && document.getElementById('legend').hidden;
    }, m.from, { polling: 50 });
    const late = await page.evaluate(() => { window.__drawn = {}; return window.__game.renderer.info.painted; });
    const h0 = await page.evaluate(() => window.__game.sim.ship.hull);
    await page.waitForTimeout(350);
    const see = await page.evaluate(() => {
      const box = id => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return { on: e.getClientRects().length > 0, l: r.left, r: r.right, t: r.top, b: r.bottom, cut: e.scrollWidth > e.clientWidth + 1 }; };
      const info = window.__game.renderer.info, px = info.scale / devicePixelRatio;
      const c = document.getElementById('bossangry'), ink = c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v > 0);
      const rr = document.querySelector('.readout').getBoundingClientRect();
      const size = 52; // the Frigate's sprite, the biggest ship
      return { text: document.getElementById('bossname').textContent, name: box('bossname'), bar: box('bossbar'), hud: box('bosshud'), claw: box('bossclaw'), face: box('bossangry'), pause: box('pausebtn'), ink,
        readoutBottom: rr.bottom, shipTop: innerHeight / 2 - (size / 2 + 6) * px, w: innerWidth, h: innerHeight, over: window.__drawn['14x13'] || 0, painted: window.__game.renderer.info.painted,
        hull: window.__game.sim.ship.hull };
    });
    const at = `BOSS-7 ${phone.name}${legs.length > 1 ? ` leg ${leg}'s sea` : ''}, "${m.text}"`;
    ok(see.text === m.text && see.name.on && !see.name.cut, `${at}: the words are up ("${see.text}")`);
    ok(see.face.on === m.angry && see.claw.on === !m.angry && (!m.angry || see.ink) && (see.over > 0) === m.angry, `${at}: the angry face is ${m.angry ? 'by the bar and over the fort' : 'nowhere'}`);
    ok(see.name.l >= l && see.name.r <= Math.min(phone.width - r, see.pause.l) && see.hud.t >= see.readoutBottom && see.name.b <= see.bar.t + 1 && see.hud.b < see.shipTop,
      `${at}: clear of the readout, the pause button, the notch and the ship (bar ends at ${see.hud.b.toFixed(0)}, the biggest ship starts at ${see.shipTop.toFixed(0)})`);
    ok(see.painted === late, `${at}: nothing painted late (${see.painted - late})`);
    if (m.losing) ok(see.hull < h0, `${at}: the hull is going down (${(h0 - see.hull).toFixed(2)})`);
    if (shotsDir && m.shot !== false) await page.screenshot({ path: join(shotsDir, `boss-${m.key}-${phone.name}${legs.length > 1 ? `-leg${leg}` : ''}.png`) });
    ok(page.errors.length === 0, `${at}: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
    await context.close();
  }
  // The next run starts with the last one's warning gone, from the very first moment.
  const { context, page } = await newPage(browser, 1, { width: 667, height: 375 });
  await page.goto(`${base}?seed=1000&leg=${DATA.run.legs}`);
  await page.click('[data-leg="1"]');
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await page.evaluate(() => { const s = window.__game.sim; s.waves = false; s.legTick = Math.round(s.data.leg.durationSec * s.data.sim.tickHz) - 2; });
  await page.waitForFunction(() => window.__game.sim.phase === 'boss');
  await page.evaluate(sec => { const s = window.__game.sim; s.boss.born = s.tick - sec * s.data.sim.tickHz; }, B.enrageAfterSec + 1);
  await page.waitForFunction(() => document.getElementById('bossname').textContent === 'ANGRY!');
  await page.evaluate(() => { window.__game.sim.ship.hull = 0.001; window.__game.sim.boss.born -= 1e6; });
  await page.waitForFunction(() => [...document.querySelectorAll('[data-again]')].some(b => b.offsetParent));
  await page.evaluate(() => [...document.querySelectorAll('[data-again]')].find(b => b.offsetParent).click());
  const next = await page.evaluate(() => { document.querySelector('[data-leg="1"]').click(); return { mode: window.__game.flow.mode, up: !document.getElementById('bosshud').hidden }; });
  ok(next.mode === 'play' && !next.up, `BOSS-7 the next run starts without the last one's warning`);
  await context.close();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), arg = n => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : null; };
  const server = await startServer(0), browser = await chromium.launch();
  let bad = 0;
  await checkBoss({ browser, base: `http://localhost:${server.address().port}/`, shotsDir: arg('shots'), legs: arg('legs') ? arg('legs').split(',').map(Number) : undefined,
    ok: (c, what) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}`); if (!c) bad++; } });
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
}
