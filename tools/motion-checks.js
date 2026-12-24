// Browser checks for the movement that is only drawn (ANIM rules). Part `motion` of tools/browser-check.js.
// A spy counts what the canvases draw, so the checks don't depend on how a picture looks.
import { join } from 'node:path';

const SPY = () => {
  const P = CanvasRenderingContext2D.prototype, rect = P.fillRect, clip = P.clip; window.__drawn = { dabs: 0, gold: 0, clips: 0 };
  P.fillRect = function (x, y, w, h) { if (w === 2 && h === 2) { window.__drawn.dabs++; if (/^#f/i.test(this.fillStyle)) window.__drawn.gold++; } return rect.call(this, x, y, w, h); };
  P.clip = function (...a) { window.__drawn.clips++; return clip.apply(this, a); };
};

export async function checkMotion({ browser, base, ok, shotsDir }) {
  const open = async (url, calm = false) => {
    const context = await browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, reducedMotion: calm ? 'reduce' : 'no-preference' }), page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(SPY); await page.goto(base + url); await page.waitForFunction(() => window.__game && window.__game.renderer.info);
    return { context, page, errors, shot: n => (shotsDir ? page.screenshot({ path: join(shotsDir, `motion-${n}.png`) }) : null) };
  };
  const drawn = page => page.evaluate(() => { const d = window.__drawn; window.__drawn = { dabs: 0, gold: 0, clips: 0 }; return d; });
  const during = async (page, ms) => { await drawn(page); await page.waitForTimeout(ms); return drawn(page); };

  const sea = async calm => {
    const { context, page, errors, shot } = await open('', calm), who = calm ? 'Reduce Motion: ' : '';
    await page.tap('[data-leg="1"]'); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    if (!calm) {
      const still = await during(page, 250); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(700); const going = await during(page, 250); await shot('wake');
      ok(going.dabs > still.dabs + 50, `ANIM-1 a sailing ship leaves a wake (${still.dabs} dabs at rest, ${going.dabs} under way)`);
      await page.evaluate(() => { const s = window.__game.sim; s.ship.xp = s.ship.xpNext; }); await page.waitForSelector('#levelup:not([hidden])'); await page.waitForTimeout(700);
      await drawn(page); await page.keyboard.press('1'); await page.waitForTimeout(200); await shot('level');
      const ring = await drawn(page); ok(ring.gold > 200, `ANIM-4 a new level shows a gold ring once play goes on (${ring.gold})`);
    }
    await page.evaluate(() => { const s = window.__game.sim; s.tick = s.data.sim.tickHz * 180; s.ship.hull = 0; });
    await page.waitForFunction(() => window.__game.flow.mode === 'over', null, { polling: 20 }); await page.waitForTimeout(60);
    const at = await page.evaluate(() => [document.getElementById('over').hidden, (JSON.parse(localStorage.getItem('broadside.save')) || {}).captainXp >= 30]);
    if (calm) ok(!at[0], 'ANIM-8 with Reduce Motion on the results show at once');
    else {
      ok(at[0] && at[1], 'ANIM-6 the ship goes down first, with the run already saved');
      const down = await during(page, 300); await shot('down'); ok(down.clips > 0, 'ANIM-6 it is drawn sinking');
      await page.waitForSelector('#over:not([hidden])', { timeout: 6000 }); ok(await page.evaluate(() => document.activeElement.closest('#over') !== null), 'ANIM-6 then the results come, ready for the keys');
      const after = await during(page, 200); ok(after.clips === 0, 'and the sunk ship stays gone');
    }
    await page.tap('[data-again]'); await page.waitForFunction(() => window.__game.flow.mode === 'title'); await page.tap('[data-leg="1"]'); await page.waitForFunction(() => window.__game.flow.mode === 'play'); await page.tap('#pausebtn'); await page.tap('#quit');
    await page.waitForFunction(() => window.__game.flow.mode === 'over', null, { polling: 20 }); await page.waitForTimeout(60);
    ok(await page.isVisible('#over'), `${who}ANIM-6 quitting goes straight to the results`);
    ok(!errors.length, `${who}no page errors at sea ${errors.join(' | ')}`); await context.close();
  };
  const fort = async () => {
    const { context, page, errors, shot } = await open('?seed=5&leg=3&boss=5&god=1');
    await page.tap('[data-leg="1"]'); await page.waitForFunction(() => window.__game.sim.boss);
    await page.evaluate(() => { const s = window.__game.sim, i = [...Array(s.foes.n).keys()].find(i => s.foes.mv[i] === 7); s.ship.x = s.foes.x[i] - 70; s.ship.y = s.foes.y[i] + 20; s.foes.hp[i] = 0.01; });
    await page.waitForFunction(() => window.__game.sim.ending === 'victory', null, { timeout: 9000, polling: 20 });
    const hidden = await page.evaluate(() => document.getElementById('over').hidden), seen = await during(page, 300); await shot('fort');
    ok(hidden && seen.clips > 0, 'ANIM-5 ANIM-6 the fort breaks up and goes down before the results');
    await page.waitForSelector('#over:not([hidden])', { timeout: 6000 }); ok(await page.evaluate(() => document.getElementById('over').classList.contains('win')), 'then the win is shown');
    ok(!errors.length, `no page errors at the fort ${errors.join(' | ')}`); await context.close();
  };
  const whirl = async () => { // every whirlpool boss's wreck can be drawn, whatever its picture is like
    const { context, page, errors } = await open('?seed=5&god=1');
    await page.tap('[data-leg="1"]'); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    const seen = await page.evaluate(async () => {
      const { foeTypes, EV } = await import('./engine/sim.js'), { DATA } = await import('./data/index.js'), s = window.__game.sim, out = [];
      for (const [k, d] of foeTypes(DATA).defs.entries()) if (d.whirlHead) {
        const e = s.ev, i = e.n++; e.type[i] = EV.SINK; e.x[i] = s.ship.x + 40; e.y[i] = s.ship.y; e.k[i] = k; window.__drawn.clips = 0;
        await new Promise(r => setTimeout(r, 120)); out.push([foeTypes(DATA).types[k], window.__drawn.clips]);
      }
      return out;
    });
    ok(seen.length >= 7 && seen.every(x => x[1] > 0) && !errors.length, `ANIM-5 every whirlpool boss goes down (${seen.map(x => x[0]).join(', ')}) ${errors.join(' | ')}`); await context.close();
  };
  const cave = async calm => {
    const { context, page, errors, shot } = await open('?cave=2&seed=4&god=1', calm); await page.waitForFunction(() => window.__game.cave);
    await drawn(page); await page.evaluate(() => { const s = window.__game.cave; s.ev.push({ k: 'chest', x: s.me.x + 16, y: s.me.y, prize: 'gold' }, { k: 'ouch', x: s.me.x, y: s.me.y, n: 1 }); for (const kind of new Set(s.foes.map(f => f.kind))) s.ev.push({ k: 'beaten', x: s.me.x + 20, y: s.me.y, kind }); });
    await page.waitForTimeout(150); await shot(`cave${calm ? '-calm' : ''}`); const seen = await drawn(page);
    ok(seen.dabs > 20 && !errors.length, `ANIM-7 ${calm ? 'Reduce Motion: ' : ''}a chest throws gold, and beaten foes fly (${seen.dabs}) ${errors.join(' | ')}`); await context.close();
  };
  await Promise.all([sea(false), sea(true), fort()]); await Promise.all([whirl(), cave(false), cave(true)]);
}
