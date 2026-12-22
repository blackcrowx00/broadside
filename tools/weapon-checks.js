// One browser check (and one iPhone 15 size picture) for each weapon added in the
// Content phase, using ?weapon=<key>:<level>. `npm run check:browser` runs it with
// the rest; on its own, for pictures of any sea:
//   node tools/weapon-checks.js [--shots <folder>] [--legs 1,2,3] [--only chainShot]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from './serve.js';
import { newPage } from './browser-kit.js';

// level: a level that shows it well; leg: the sea it is checked on; sprites: the sizes
// it must draw; far: how much farther off its crowd starts; extra: more foes, [type, x, y] from the ship; at(s): the moment to look at (runs in the page).
const WEAPONS = {
  swivelGun: { level: 8, leg: 1, far: 42, sprites: ['4x4'], at: s => { for (let i = 0; i < s.foes.n; i++) if (Math.hypot(s.foes.x[i] - s.ship.x, s.foes.y[i] - s.ship.y) < 32) return false; return s.shots.n >= 6; } },
  grapeshot: { level: 6, leg: 2, sprites: ['5x5'], at: s => s.shots.n >= 5 && Math.hypot(s.shots.x[0] - s.ship.x, s.shots.y[0] - s.ship.y) > 30 },
  chainShot: { level: 5, leg: 3, sprites: ['19x19', '7x9'], at: s => { let n = 0; for (let i = 0; i < s.foes.n; i++) if (s.foes.slowLeft[i] > 0) n++; return n >= 4 && s.shots.n > 0; } },
  harpoonLine: { level: 8, leg: 2, sprites: ['17x17', '3x3'], extra: [['seaSerpent', 125, -50], ['seaSerpent', -118, 30], ['seaSerpent', -30, -76]], at: s => s.harpoons.n >= 3 && s.tick - s.harpoons.since[0] > 8 },
  boardingCrew: { level: 6, leg: 1, sprites: ['14x13'], at: s => s.boarders.n >= 4 && s.tick - s.boarders.landed[0] > 25 },
  signalFlares: { level: 8, leg: 3, sprites: ['9x9', '47x47'], at: s => { let n = 0; for (let i = 0; i < s.flares.n; i++) if (s.tick >= s.flares.land[i]) n++; return n >= 6 && s.flares.n > n && s.tick - s.flares.fired[s.flares.n - 1] > 12; } },
};
// Foes to fire at, by leg: [type, x, y] from the ship, a crowd ahead (east) and some around.
const CROWD = { 1: ['raider', 'crab', 'shark'], 2: ['raider', 'mermaid', 'squid'], 3: ['sloop', 'raider', 'fireShip'] };

export async function checkWeapons({ browser, base, ok, shotsDir, legs, only }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  for (const [id, w] of Object.entries(WEAPONS)) for (const leg of legs || [w.leg]) {
    if (only && only !== id) continue;
    const { context, page } = await newPage(browser, 2, { width: 852, height: 393 });
    await page.addInitScript(() => { // which pictures are drawn, by size
      window.__drawn = new Set();
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (c, ...a) { window.__drawn.add(`${c.width}x${c.height}`); return draw.call(this, c, ...a); };
    });
    await page.goto(`${base}?god=1&seed=1000&leg=${leg}&weapon=${id}:${w.level}`);
    await page.click('[data-leg="1"]');
    await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.renderer.info.ready);
    const late = await page.evaluate(() => window.__game.renderer.info.painted);
    await page.evaluate(async ([kinds, extra, far]) => {
      const { spawnFoe } = await import('./engine/sim.js');
      const s = window.__game.sim, p = s.ship;
      s.ship.xpNext = 1e9; // no picker in the way
      for (const [type, x, y] of extra) spawnFoe(s, type, p.x + x, p.y + y);
      for (let k = 0; k < 22; k++) {
        const a = k < 14 ? (k % 7 - 3) * 0.13 : k * 2.4, d = (k < 14 ? 62 + 26 * Math.floor(k / 7) + (k % 3) * 8 : 58 + (k % 4) * 12) + far;
        spawnFoe(s, kinds[k % kinds.length], p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
      }
    }, [CROWD[leg], w.extra || [], w.far || 0]);
    // Play goes on in real time until the moment to look at; then the sea holds still for the picture.
    const seen = await page.evaluate(src => new Promise(done => {
      const at = new Function(`return (${src})`)(), t0 = performance.now(), s = window.__game.sim;
      const look = () => {
        if (at(s)) { s.mode = 'held'; done(true); } else if (performance.now() - t0 > 12000) done(false); else requestAnimationFrame(look);
      };
      look();
    }), String(w.at));
    await page.waitForTimeout(60);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `weapon-${id}${legs ? `-leg${leg}` : ''}.png`) });
    await page.evaluate(() => { window.__game.sim.mode = 'sea'; });
    await page.waitForTimeout(2500);
    const r = await page.evaluate(async () => {
      const { results } = await import('./engine/sim.js');
      const g = window.__game;
      return { weapons: g.sim.weapons, damage: results(g.sim).damage, drawn: [...window.__drawn], painted: g.renderer.info.painted };
    });
    const only1 = r.weapons.length === 1 && r.weapons[0].id === id && r.weapons[0].level === w.level;
    ok(seen && only1 && r.damage.length === 1 && r.damage[0].total > 0, `?weapon=${id}:${w.level} on leg ${leg}: ${r.damage.map(d => `${d.name} did ${Math.round(d.total)} damage`).join()}`);
    ok(w.sprites.every(x => r.drawn.includes(x)), `${id}: drawn with its own sprites (${w.sprites.join(', ')})`);
    ok(r.painted === late, `${id}: nothing painted late (${r.painted - late})`);
    await page.evaluate(() => { window.__game.sim.god = false; window.__game.sim.ship.hull = 0; });
    await page.waitForSelector('#over:not([hidden])');
    ok((await page.textContent('#overcoins')).includes('test run, not banked') && (await page.textContent('#overdmg')).includes(r.damage[0].name), `${id}: a test run, not banked; the results credit it`);
    ok(page.errors.length === 0, `${id}: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
    await context.close();
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const arg = name => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : null; };
  const server = await startServer(0), browser = await chromium.launch();
  let bad = 0;
  await checkWeapons({ browser, base: `http://localhost:${server.address().port}/`, shotsDir: arg('shots'), legs: arg('legs') && arg('legs').split(',').map(Number), only: arg('only'),
    ok: (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) bad++; } });
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
}
