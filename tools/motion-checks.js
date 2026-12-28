// Browser checks for the movement that is only drawn (ANIM rules). Part `motion` of tools/browser-check.js.
// A spy counts what the canvases draw, so the checks don't depend on how a picture looks.
import { join } from 'node:path';
import { setSail } from './set-sail.js';

const SPY = () => {
  const P = CanvasRenderingContext2D.prototype, rect = P.fillRect, clip = P.clip; window.__drawn = { dabs: 0, gold: 0, clips: 0 };
  // Where the ship is drawn: its pictures are cropped, so each frame has a place of its own (LOOK-7).
  window.__shipAt = async ops => { const { dressShip } = await import('./js/ship-sprites.js'), g = window.__game, d = dressShip(g.sim.hull, g.save.paint), pics = d.frames[Math.round(g.sim.ship.heading / (Math.PI / 8) + 16) % 16].flatMap(p => [p, d.white(p)]); // the hit flash too
    const got = ops.filter(o => o.pic).map(o => { const p = pics.find(p => p.w === o.w && p.h === o.h); return p && [o.x - p.x, o.y - p.y]; }).filter(Boolean); return got.at(-1); };
  window.__ops = []; // every picture and dab: where it lands in the buffer, whole pixels
  const image = P.drawImage, note = (c, pic, x, y, w, h) => { if (window.__ops.length < 20000) { const t = c.getTransform(); window.__ops.push({ pic, x: Math.round(x + t.e), y: Math.round(y + t.f), w, h }); } };
  P.drawImage = function (im, ...a) { if (a.length === 2) note(this, true, a[0], a[1], im.width, im.height); return image.call(this, im, ...a); };
  P.fillRect = function (x, y, w, h) { if (w <= 5 && h <= 5) note(this, false, x, y, w, h); if (w === 2 && h === 2) { window.__drawn.dabs++; if (/^#f/i.test(this.fillStyle)) window.__drawn.gold++; } return rect.call(this, x, y, w, h); };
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
  const during = async (page, ms) => { await drawn(page); await page.evaluate(() => { window.__ops.length = 0; }); await page.waitForTimeout(ms); return drawn(page); };

  const sea = async calm => {
    const { context, page, errors, shot } = await open('', calm), who = calm ? 'Reduce Motion: ' : '';
    await setSail(page); await page.waitForFunction(() => window.__game.flow.mode === 'play');
    if (!calm) {
      const still = await during(page, 250); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(700); const going = await during(page, 250); await shot('wake');
      ok(going.dabs > still.dabs + 10, `ANIM-1 a sailing ship leaves a wake (${still.dabs} dabs at rest, ${going.dabs} under way)`);
      await page.evaluate(() => { const s = window.__game.sim; s.ship.xp = s.ship.xpNext; }); await page.waitForSelector('#levelup:not([hidden])'); await page.waitForTimeout(700);
      await drawn(page); await page.keyboard.press('1'); await page.waitForTimeout(200); await shot('level');
      const ring = await drawn(page); ok(ring.gold > 200, `ANIM-4 a new level shows a gold ring once play goes on (${ring.gold})`);
    }
    if (await page.waitForFunction(() => window.__game.renderer.info.waterReady && window.__game.renderer.info.seaSec > 0, null, { timeout: 15000 }).then(() => true, () => false)) {
      const { seaSec, time } = await page.evaluate(() => { const { seaSec, time } = window.__game.renderer.info; return { seaSec, time }; });
      ok(Math.abs(seaSec / time - (calm ? 0.25 : 1)) < 0.01, `SEA-3 ${who}the sea moves at ${calm ? "a quarter of" : "full"} speed (${(seaSec / time).toFixed(2)})`);
    } else ok(false, `SEA-3 ${who}the waves are drawn`);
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
    await page.tap('[data-again]'); await page.waitForFunction(() => window.__game.flow.mode === 'title'); await setSail(page); await page.waitForFunction(() => window.__game.flow.mode === 'play'); await page.tap('#pausebtn'); await page.tap('#quit');
    await page.waitForFunction(() => window.__game.flow.mode === 'over', null, { polling: 20 }); await page.waitForTimeout(60);
    ok(await page.isVisible('#over'), `${who}ANIM-6 quitting goes straight to the results`);
    ok(!errors.length, `${who}no page errors at sea ${errors.join(' | ')}`); await context.close();
  };
  const fort = async () => {
    const { context, page, errors, shot } = await open('?seed=5&leg=3&boss=5&god=1');
    await setSail(page); await page.waitForFunction(() => window.__game.sim.boss);
    await page.evaluate(() => { const s = window.__game.sim, i = [...Array(s.foes.n).keys()].find(i => s.foes.mv[i] === 7); s.ship.x = s.foes.x[i] - 70; s.ship.y = s.foes.y[i] + 20; s.foes.hp[i] = 0.01; });
    await page.waitForFunction(() => window.__game.sim.ending === 'victory', null, { timeout: 9000, polling: 20 });
    const hidden = await page.evaluate(() => document.getElementById('over').hidden), seen = await during(page, 300); await shot('fort');
    ok(hidden && seen.clips > 0, 'ANIM-5 ANIM-6 the fort breaks up and goes down before the results');
    await page.waitForSelector('#over:not([hidden])', { timeout: 6000 }); ok(await page.evaluate(() => document.getElementById('over').classList.contains('win')), 'then the win is shown');
    ok(!errors.length, `no page errors at the fort ${errors.join(' | ')}`); await context.close();
  };
  const whirl = async () => { // every whirlpool boss's wreck can be drawn, whatever its picture is like
    const { context, page, errors } = await open('?seed=5&god=1');
    await setSail(page); await page.waitForFunction(() => window.__game.flow.mode === 'play');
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
  // One thing at a time, held still: the game is paused, one event is put in, and the next picture is read.
  const spots = async calm => {
    const { context, page, errors } = await open('?seed=5&hull=sloop', calm), who = calm ? 'ANIM-8 Reduce Motion: ' : '';
    await setSail(page); await page.waitForFunction(() => window.__game.sim.foes.n > 0, null, { timeout: 15000 }); await page.tap('#pausebtn');
    const got = await page.evaluate(async calm => {
      const { EV, foeTypes } = await import('./engine/sim.js'), { DATA } = await import('./data/index.js'), { foeSprite } = await import('./js/foe-pics.js');
      const P = await import('./art/sprites/pickups.js'), W = await import('./art/sprites/weapons.js');
      const s = window.__game.sim, p = s.ship, f = s.foes, defs = foeTypes(DATA).defs, out = {};
      const next = async () => { const raf = () => new Promise(r => requestAnimationFrame(r)); await raf(); await raf(); window.__ops.length = 0; await raf(); return window.__ops.slice(); };
      const put = (type, x = p.x, y = p.y, v = 0, k = 0) => { const e = s.ev, i = e.n++; e.type[i] = type; e.x[i] = x; e.y[i] = y; e.v[i] = v; e.k[i] = k; };
      const pic = (ops, spr) => ops.filter(o => o.pic && o.w === spr.w && o.h === spr.h), at = (ops, spr) => { const o = pic(ops, spr).at(-1); return o && [o.x, o.y]; };
      const away = (a, z) => a && z && [z[0] - a[0], z[1] - a[1]];
      f.n = 1; s.terrain.all = []; const base = await next(), ship = await window.__shipAt(base);
      // A foe beside the ship, unhurt and then just hit; then the same for a boss.
      const foe = async k => { f.type[0] = k; f.mv[0] = 0; f.act[0] = 0; f.x[0] = p.x + 60; f.y[0] = p.y; f.flash[0] = 0; const spr = foeSprite(defs[k].sprite), a = at(await next(), spr); f.flash[0] = 0.1; const z = at(await next(), spr); f.flash[0] = 0; return away(a, z); };
      out.flinch = await foe(defs.findIndex(d => d.sprite === 'rowboat')); out.bossFlinch = await foe(defs.findIndex(d => d.whirlHead)); f.n = 0;
      // Gems, coins, hearts.
      const n = async spr => pic(await next(), spr).length, more = async (type, spr) => { const was = await n(spr); put(type, p.x + 40); return await n(spr) - was; }, glints = o => o.filter(q => !q.pic && q.w === 5 && q.h === 1).length, g0 = glints(await next());
      put(EV.PICKUP, p.x + 40); out.glint = glints(await next()) - g0; out.coin = await more(EV.COIN, P.doubloon); out.heart = await more(EV.HEAL, P.healthPack);
      // A boss sunk: its picture and its first blast. Then a shot (sideways only) and a hit (the view shakes).
      const boom = async () => pic(await next(), W.kegBlast26).length, b0 = await boom(); put(EV.SINK, p.x + 90, p.y, 0, defs.findIndex(d => d.whirlHead)); out.blasts = await boom() - b0;
      return { ...out, ship };
    }, calm);
    const shove = async (type, v) => { // on a clean run each time, so one doesn't hide the other
      await page.reload(); await page.waitForFunction(() => window.__game); await setSail(page); await page.waitForTimeout(500); await page.tap('#pausebtn');
      return page.evaluate(async ([type, v]) => {
        const { EV } = await import('./engine/sim.js'), s = window.__game.sim, raf = () => new Promise(r => requestAnimationFrame(r));
        const ship = async () => { await raf(); await raf(); window.__ops.length = 0; await raf(); return window.__shipAt(window.__ops); };
        s.foes.n = 0; const a = await ship(), e = s.ev, i = e.n++; e.type[i] = EV[type]; e.x[i] = s.ship.x; e.y[i] = s.ship.y; e.v[i] = v; e.k[i] = 0; const z = await ship(); return [z[0] - a[0], z[1] - a[1]];
      }, [type, v]);
    };
    got.kick = await shove('FIRE', 0); got.shake = await shove('HURT', 5);
    const none = d => d && !d[0] && !d[1];
    ok(calm ? none(got.kick) : got.kick[0] === -2 && got.kick[1] === 0, `${who}ANIM-2 a shot ${calm ? 'doesn\'t push' : 'pushes'} the ship (${got.kick})`);
    ok(calm ? none(got.flinch) : got.flinch && got.flinch[0] === 2, `${who}ANIM-3 a hit foe ${calm ? 'stays put' : 'flinches'} (${got.flinch})`);
    ok(none(got.bossFlinch), `${who}ANIM-3 a boss never does (${got.bossFlinch})`);
    ok(calm ? none(got.shake) : !none(got.shake), `${who}being hurt ${calm ? 'doesn\'t shake' : 'shakes'} the view (${got.shake})`);
    ok(got.glint === 1 && got.coin === 1 && got.heart === 1, `${who}ANIM-4 a gem glints, a coin and a heart rise (${[got.glint, got.coin, got.heart]})`);
    ok(got.blasts === 1, `${who}ANIM-5 a wreck blasts (${got.blasts})`);
    ok(!errors.length, `${who}no page errors ${errors.join(' | ')}`); await context.close();
  };
  // ANIM-8: with Reduce Motion the end is drawn as done, and nothing of it is left for the next run. The second also holds without it.
  const ends = async calm => {
    const { context, page, errors, shot } = await open('?seed=5&leg=3&boss=5&god=1', calm), who = calm ? 'ANIM-8 Reduce Motion: ' : '';
    const go = async () => { await setSail(page); await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.sim.boss && window.__game.sim.mode === 'sea'); };
    await go(); // quit in the middle of a wreck
    await page.evaluate(async () => { const { EV, foeTypes } = await import('./engine/sim.js'), { DATA } = await import('./data/index.js'), s = window.__game.sim, i = s.ev.n++; s.ev.type[i] = EV.SINK; s.ev.x[i] = s.ship.x + 60; s.ev.y[i] = s.ship.y; s.ev.k[i] = foeTypes(DATA).defs.findIndex(d => d.whirlHead); });
    const mid = await during(page, 100); await page.tap('#pausebtn'); await page.tap('#quit'); await page.waitForSelector('#over:not([hidden])'); await page.tap('[data-again]'); await page.waitForFunction(() => window.__game.flow.mode === 'title');
    await go(); const fresh = await during(page, 200); ok(mid.clips > 0 && fresh.clips === 0, `${who}a wreck left by quitting isn't in the next run (${mid.clips}, then ${fresh.clips})`);
    await page.evaluate(() => { const s = window.__game.sim, i = [...Array(s.foes.n).keys()].find(i => s.foes.mv[i] === 7); s.foes.hp[i] = 0; }); await page.waitForSelector('#over:not([hidden])');
    if (calm) { const still = await during(page, 200); await shot('fort-calm'); ok(still.clips === 0, `${who}no half-sunk fort behind the results (${still.clips})`); }
    await page.tap('[data-again]'); await page.waitForFunction(() => window.__game.flow.mode === 'title'); await go(); const next = await during(page, 200); ok(next.clips === 0, `${who}no old wreck in the next run (${next.clips})`);
    if (calm) {
      await page.evaluate(() => { const s = window.__game.sim; s.god = false; s.ship.hull = 0; }); await page.waitForSelector('#over:not([hidden])'); const sunk = await during(page, 200); await shot('sunk-calm');
      ok(sunk.clips === 0 && !(await page.evaluate(async () => { return !!(await window.__shipAt(window.__ops)); })), `${who}the sunk ship is gone, not half drawn`);
    }
    ok(!errors.length, `${who}no page errors ${errors.join(' | ')}`); await context.close();
  };
  // ANIM-9: the same seed, played by the same bot, once drawn and once not, ends the same.
  const same = async () => {
    const { context, page, errors } = await open('');
    const [a, z, foes] = await page.evaluate(async () => {
      const { createRun, step } = await import('./engine/sim.js'), { DATA } = await import('./data/index.js'), { botInput } = await import('./engine/bot.js'), { createRenderer } = await import('./js/render.js');
      const play = draw => { const s = createRun(DATA, { seed: 11, leg: 1, god: true }), r = draw && createRenderer(document.createElement('canvas'), DATA); let most = 0; for (let t = 0; t < 2400 && s.mode === 'sea'; t++) { step(s, botInput(s)); most = Math.max(most, s.foes.n); if (draw) { if (t % 4 === 0) r.draw(s, 4 / 60); } else s.ev.n = 0; } const { data, ev, ...rest } = s; return [JSON.stringify(rest), most]; };
      const one = play(true), two = play(false); return [one[0], two[0], one[1]];
    });
    ok(a === z && a.length > 1000 && foes > 3 && !errors.length, `ANIM-9 the same run, drawn or not, ends the same (${foes} foes at most) ${errors.join(' | ')}`); await context.close();
  };
  const cave = async calm => {
    const { context, page, errors, shot } = await open('?cave=2&seed=4&god=1', calm), who = calm ? 'ANIM-8 Reduce Motion: ' : ''; await page.waitForFunction(() => window.__game.cave);
    await page.evaluate(() => { window.__game.cave.foes.length = 0; });
    const feet = async ms => { await page.evaluate(() => { window.__ops.length = 0; }); await page.waitForTimeout(ms); return page.evaluate(() => window.__ops.filter(o => !o.pic && o.w === 2 && o.h === 1).length); };
    const still = await feet(250); await page.keyboard.down('ArrowRight'); const walk = await feet(500); await page.keyboard.up('ArrowRight'); ok(still === 0 && walk > 5, `${who}ANIM-7 feet kick up dust (${still} standing, ${walk} walking)`);
    await page.waitForTimeout(500); await page.tap('#pausebtn');
    const got = await page.evaluate(async () => {
      const F = (await import('./js/foot-art.js')).FOOT, s = window.__game.cave, raf = () => new Promise(r => requestAnimationFrame(r)), x = s.me.x + 20, y = s.me.y;
      const next = async () => { await raf(); await raf(); window.__ops.length = 0; await raf(); return window.__ops.slice(); };
      const gold = o => o.filter(q => !q.pic && q.w === 2 && q.h === 2).length;
      let o = await next(); const spot = q => q.pic && q.w === F.slime.w && q.h === F.slime.h; const before = o.filter(spot).length, g0 = gold(o);
      s.ev.push({ k: 'beaten', x, y, kind: 'slime' }); o = await next(); const thrown = o.filter(spot).length - before;
      s.ev.push({ k: 'chest', x, y, prize: 'gold' }); o = await next(); const flecks = gold(o) - g0;
      return { thrown, flecks };
    });
    // The shake swings through nothing now and then, so the hit is tried at five moments: one that moves is enough, and with Reduce Motion none may.
    const moved = [];
    for (let k = 0; k < 5; k++) {
      await page.keyboard.press('p'); await page.waitForFunction(() => window.__game.flow.mode === 'cave'); await page.waitForTimeout(260 + k * 13); await page.keyboard.press('p'); await page.waitForFunction(() => window.__game.flow.mode === 'cavePaused');
      moved.push(await page.evaluate(async () => {
        const s = window.__game.cave, raf = () => new Promise(r => requestAnimationFrame(r));
        const places = async () => { await raf(); await raf(); window.__ops.length = 0; await raf(); return window.__ops.filter(q => q.pic).slice(0, 40).map(q => `${q.x},${q.y}`).join(' '); };
        const a = await places(), still = a === await places(); s.ev.push({ k: 'ouch', x: s.me.x, y: s.me.y, n: 1 }); return [still, a !== await places()];
      }));
    }
    ok(got.thrown === 1, `${who}ANIM-7 a beaten foe is thrown (${got.thrown})`); ok(got.flecks >= 12, `${who}ANIM-7 a chest throws gold (${got.flecks})`);
    ok(moved.every(m => m[0]) && moved.some(m => m[1]) === !calm, `${who}ANIM-7 a hit ${calm ? 'doesn\'t shake' : 'shakes'} the cave (${moved.map(m => +m[1])})`); await shot(`cave${calm ? '-calm' : ''}`);
    ok(!errors.length, `${who}no page errors in the cave ${errors.join(' | ')}`); await context.close();
  };
  await Promise.all([sea(false), sea(true), fort()]); await Promise.all([whirl(), cave(false), cave(true)]); await Promise.all([spots(false), spots(true)]); await Promise.all([ends(false), ends(true), same()]);
}
