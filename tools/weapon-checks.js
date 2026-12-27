// One browser check (and one iPhone 15 size picture) for each weapon added in the
// Content phase, using ?weapon=<key>:<level>, and for each of its evolutions, started
// already evolved with ?weapon=<key> (pictures: evo-<key>.png). `npm run check:browser` runs it with
// the rest; on its own, for pictures of any sea:
//   node tools/weapon-checks.js [--shots <folder>] [--legs 1,2,3] [--only chainShot,stormParrot | --only evolutions]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from './serve.js';
import { newPage } from './browser-kit.js';

// level: a level that shows it well; leg: the sea it is checked on; sprites: the sizes
// it must draw; far: how much farther off its crowd starts; extra: more foes, [type, x, y] from the ship; fresh: fire again once the crowd is there (the first volley may come before it); at(s): the moment to look at (runs in the page).
const WEAPONS = {
  swivelGun: { level: 6, leg: 1, far: 42, sprites: ['4x4'], at: s => { for (let i = 0; i < s.foes.n; i++) if (Math.hypot(s.foes.x[i] - s.ship.x, s.foes.y[i] - s.ship.y) < 32) return false; return s.shots.n >= 6; } },
  grapeshot: { level: 6, leg: 2, sprites: ['5x5'], at: s => { let far = false; for (let i = 0; i < s.shots.n; i++) far ||= Math.hypot(s.shots.x[i] - s.ship.x, s.shots.y[i] - s.ship.y) > 30; return s.shots.n >= 5 && far; } },
  chainShot: { level: 5, leg: 3, sprites: ['19x19', '7x9'], at: s => { let n = 0; for (let i = 0; i < s.foes.n; i++) if (s.foes.slowLeft[i] > 0) n++; return n >= 4 && s.shots.n > 0; } },
  harpoonLine: { level: 6, leg: 2, fresh: true, sprites: ['17x17', '3x3'], extra: [['seaSerpent', 125, -50], ['seaSerpent', -118, 30], ['seaSerpent', -30, -76]], at: s => s.harpoons.n >= 3 && s.tick - s.harpoons.since[0] > 8 },
  boardingCrew: { level: 6, leg: 1, sprites: ['14x13'], at: s => { let on = false; for (let i = 0; i < s.boarders.n; i++) on ||= s.boarders.landed[i] > 0 && s.tick - s.boarders.landed[i] > 25; return s.boarders.n >= 4 && on; } },
  signalFlares: { level: 6, leg: 3, sprites: ['9x9', '47x47'], at: s => { let n = 0; for (let i = 0; i < s.flares.n; i++) if (s.tick >= s.flares.land[i]) n++; return n >= 6 && s.flares.n > n && s.tick - s.flares.fired[s.flares.n - 1] > 12; } },
  // The evolutions. `kinds`: at least this many different pictures of a size (two sprites share it).
  stormParrot: { evo: true, leg: 2, far: 45, sprites: ['21x60'], extra: [['seaSerpent', 150, 40]], at: s => s.tick > 100 && s.guns[0].timer > 1.86 && s.guns[0].timer < 1.95 },
  tideTakerLine: { evo: true, leg: 2, sprites: ['17x17', '3x3', '59x59'], extra: [['seaSerpent', 140, -30], ['seaSerpent', 135, 45], ['seaSerpent', -130, -40], ['seaSerpent', -60, 72]],
    at: s => { if (s.harpoons.n < (window.__hooks || 0)) window.__whip = s.tick; window.__hooks = s.harpoons.n; return window.__whip && s.tick - window.__whip >= 6 && s.tick - window.__whip <= 12; } },
  mastBreaker: { evo: true, leg: 3, extra: [['whale', 130, 40], ['sloop', 128, -44], ['sloop', 150, -14], ['sloop', 146, 14]], sprites: ['27x27', '10x11'], at: s => { let n = 0; for (let i = 0; i < s.foes.n; i++) { if (s.foes.flash[i] > 0.02) return false; if (s.foes.slowLeft[i] > 0 && s.foes.slowPct[i] === 100) n++; } return n >= 3 && s.shots.n > 0; } },
  ramBattery: { evo: true, leg: 1, far: 75, sprites: ['4x4'], extra: [['crab', -34, 6]], at: s => s.guns[0].ramWait > 0.3 && s.guns[0].ramWait < 0.36 && s.shots.n >= 8 },
  boardingParty: { evo: true, leg: 1, sprites: ['14x13'], at: s => s.boarders.n >= 6 && s.tick - s.boarders.landed[0] > 25 },
  scrapStorm: { evo: true, leg: 3, sprites: ['5x5'], at: s => s.shots.n >= 18 && Math.hypot(s.shots.x[0] - s.ship.x, s.shots.y[0] - s.ship.y) > 30 },
  starfall: { evo: true, leg: 3, sprites: ['9x9', '47x47'], kinds: ['47x47', 5], at: s => { let n = 0; for (let i = 0; i < s.flares.n; i++) { const t = s.tick - s.flares.land[i]; if (t >= 6 && t <= 12) n++; } return n >= s.guns[0].flares && s.tick > 100; } },
};
// Foes to fire at, by leg: [type, x, y] from the ship, a crowd ahead (east) and some around.
const CROWD = { 1: ['raider', 'crab', 'shark'], 2: ['raider', 'mermaid', 'squid'], 3: ['sloop', 'raider', 'fireShip'] };

export async function checkWeapons({ browser, base, ok, shotsDir, legs, only }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  for (const [id, w] of Object.entries(WEAPONS)) for (const leg of legs || [w.leg]) {
    if (only && !only.split(',').includes(id) && !(only === 'evolutions' && w.evo)) continue;
    const start = w.evo ? id : `${id}:${w.level}`;
    const { context, page } = await newPage(browser, 2, { width: 852, height: 393 });
    await page.addInitScript(() => { // which pictures are drawn, by size
      window.__drawn = new Set(); window.__kinds = {};
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (c, ...a) { const size = `${c.width}x${c.height}`; window.__drawn.add(size); (window.__kinds[size] ||= new Set()).add(c); return draw.call(this, c, ...a); };
    });
    // The page's clock moves at most one tick a frame, so on a busy computer the game slows down
    // instead of skipping ticks, and no moment to look at can fall between two frames.
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window); let last = null, now = 0;
      window.requestAnimationFrame = f => raf(t => { if (last === null) now = last = t; now += Math.min(t - last, 1000 / 60); last = t; f(now); });
    });
    await page.goto(`${base}?god=1&seed=1000&leg=${leg}&weapon=${start}`);
    // Held from its first moment until the crowd is there: on a slow start the sea would fill with foes first (every
    // shot then lands close by) or a level-up open, and the moment to look at might never come.
    await page.waitForFunction(() => window.__game); // the page waits for the enemies' pictures first (LOOK-6)
    const mode = await page.evaluate(() => { document.querySelector('[data-leg="1"]').click(); const m = window.__game.flow.mode; window.__game.flow.mode = 'held'; return m; });
    ok(mode === 'play', `${id}: the run starts`);
    await page.waitForFunction(() => window.__game.renderer.info.ready);
    const late = await page.evaluate(() => window.__game.renderer.info.painted);
    await page.waitForFunction(() => !window.__game.sim.boarders.n); // on a slow start one may be out already: the four go together once all are home
    await page.evaluate(async ([kinds, extra, far, fresh]) => {
      const { spawnFoe } = await import('./engine/sim.js');
      const s = window.__game.sim, p = s.ship;
      s.ship.xpNext = 1e9; // no picker in the way
      for (const [type, x, y] of extra) spawnFoe(s, type, p.x + x, p.y + y);
      for (let k = 0; k < 22; k++) {
        const a = k < 14 ? (k % 7 - 3) * 0.13 : k * 2.4, d = (k < 14 ? 62 + 26 * Math.floor(k / 7) + (k % 3) * 8 : 58 + (k % 4) * 12) + far;
        spawnFoe(s, kinds[k % kinds.length], p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
      }
      if (fresh) { s.harpoons.n = 0; s.foes.pull.fill(0); s.guns[0].timer = 0; }
      window.__game.flow.mode = 'play';
    }, [CROWD[leg], w.extra || [], w.far || 0, !!w.fresh]);
    // Play goes on in real time until the moment to look at; then the sea holds still for the picture.
    const seen = await page.evaluate(src => new Promise(done => {
      const at = new Function(`return (${src})`)(), t0 = performance.now(), s = window.__game.sim;
      const look = () => {
        if (at(s)) { window.__game.flow.mode = 'held'; done(true); } else if (performance.now() - t0 > 40000) done(false); else requestAnimationFrame(look);
      };
      look();
    }), String(w.at));
    await page.waitForTimeout(60);
    await page.evaluate(() => { document.getElementById('pausebtn').hidden = false; }); // as in play
    const kinds = await page.evaluate(() => Object.fromEntries(Object.entries(window.__kinds).map(([k, v]) => [k, v.size])));
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `${w.evo ? 'evo' : 'weapon'}-${id}${legs ? `-leg${leg}` : ''}.png`) });
    await page.evaluate(() => { window.__game.flow.mode = 'play'; });
    await page.waitForTimeout(2500);
    const r = await page.evaluate(async () => {
      const { results } = await import('./engine/sim.js');
      const g = window.__game;
      return { weapons: g.sim.weapons, damage: results(g.sim).damage, drawn: [...window.__drawn], painted: g.renderer.info.painted };
    });
    const only1 = r.weapons.length === 1 && r.weapons[0].id === id && r.weapons[0].level === w.level;
    ok(seen && only1 && r.damage.length === 1 && r.damage[0].total > 0, `?weapon=${start} on leg ${leg}: ${r.damage.map(d => `${d.name} did ${Math.round(d.total)} damage`).join()}`);
    ok(w.sprites.every(x => r.drawn.includes(x)), `${id}: drawn with its own sprites (${w.sprites.join(', ')})`);
    if (w.kinds) ok(kinds[w.kinds[0]] >= w.kinds[1], `${id}: ${kinds[w.kinds[0]]} different ${w.kinds[0]} pictures by then (at least ${w.kinds[1]})`);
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
