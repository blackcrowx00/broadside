// Browser checks for Fort Barnacle's words and warnings (BOSS-7, BOSS-14 to BOSS-21), at iPhone SE and iPhone 15 size
// (with its notch and home bar), started with ?boss=<seconds alive>. `npm run
// check:browser` runs it with the rest; on its own, for the pictures (boss-<message>-<phone>.png):
//   node tools/boss-checks.js [--shots <folder>] [--legs 1,2,3]   (--admiral: the Ghost Admiral's instead; --strikers <boss id>: that whirlpool boss's)
// --legs draws the same moments in those legs' colours too (the boss itself only comes on the last).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.js';
import { newPage } from './browser-kit.js';
import { DATA } from '../web/data/index.js';
import { setSail } from './set-sail.js';

const B = DATA.boss;
const PHONES = [
  { name: 'se', width: 667, height: 375, safe: [0, 0, 0, 0] },
  { name: 'iphone15', width: 852, height: 393, safe: [59, 59, 0, 21] },
];
// from: when the message starts (seconds alive); stage: the one it has just reached; attack: whose warning is on the water.
const B3 = B.stageAttacks.length - 1;
const MESSAGES = [
  ...B.stageAttacks[B3].map(k => ({ key: k, text: B.name, from: 20, attack: k })),
  { key: 'cracking', text: `${B.name} is cracking!`, from: 20, stage: 1 },
  { key: 'broken-open', text: `${B.name} is cracking!`, from: 20, stage: B3 },
  { key: 'dazed', text: B.name, from: 20, daze: true },
  { key: 'storm-coming', text: 'Storm coming! Sink the fort!', from: B.squallAfterSec - B.squallWarnSec },
  { key: 'squall', text: 'Storm! Losing hull!', from: B.squallAfterSec, losing: true },
];

// BOSS-26 and BOSS-8: the sea stirs, then the fort comes up while the ship sails and nothing hits it.
async function checkEntrance({ browser, base, ok, shotsDir }) {
  for (const size of [{ width: 568, height: 320 }, { width: 852, height: 393 }]) {
    const { context, page } = await newPage(browser, 2, size), name = `${size.width}x${size.height}`;
    await page.goto(`${base}?seed=9&leg=${DATA.run.legs}&hull=frigate`); await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.renderer.info.ready);
    await page.evaluate(() => { const s = window.__game.sim, D = s.data.leg.durationSec; s.god = true; s.legTick = Math.round(((Array.isArray(D) ? D[s.leg - 1] : D) - 1.5) * s.data.sim.tickHz); });
    await page.waitForFunction(() => document.getElementById('legendtitle').textContent === 'The sea is stirring!' && !document.getElementById('legend').hidden, null, { timeout: 5000 }).catch(() => {});
    const inside = () => page.evaluate(() => { const r = document.getElementById('legend').getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
    ok(await page.textContent('#legendtitle') === 'The sea is stirring!' && await inside(), `BOSS-26 ${name}: the sea stirs, and its banner fits`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `omen-${name}.png`) });
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => { const g = window.__game, s = g.sim; if (s.boss && g.flow.mode !== 'play') { window.__shut = true; s.reveals = []; s.pendingLevels = 0; s.mode = 'sea'; g.flow.mode = 'play'; } return s.boss && s.boss.ticks > 5; });
    const shut = await page.evaluate(() => !!window.__shut);
    if (shut) { await page.keyboard.up('ArrowUp'); await page.keyboard.down('ArrowUp'); } // only when a screen opened just now (a level-up from the swept-up gems): the game forgets a held key then. Otherwise the held key must go on steering
    const a = await page.evaluate(() => ({ y: window.__game.sim.ship.y, bar: parseFloat(document.getElementById('bossbar').style.width) }));
    await page.waitForFunction(() => window.__game.sim.boss.ticks > 130);
    const c = await page.evaluate(() => { const s = window.__game.sim; return { y: s.ship.y, hp: s.foes.hp[0], full: s.boss.maxHp, phase: s.boss.phase, bar: parseFloat(document.getElementById('bossbar').style.width) }; });
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `rise-${name}.png`) });
    ok(a.y - c.y > 20 && c.phase === 'intro' && c.hp === c.full && c.bar > a.bar && c.bar < 100, `BOSS-8 ${name}: the ship sails while the fort comes up unhurt and its bar fills (${shut ? 'after a screen' : 'key held all along'}, ${JSON.stringify([a, c])})`);
    await page.keyboard.up('ArrowUp'); await page.waitForFunction(() => window.__game.sim.boss.phase !== 'intro');
    ok(!page.errors.length, `BOSS-8 ${name}: no errors`); await context.close();
  }
}

export async function checkBoss({ browser, base, ok, shotsDir, legs = [DATA.run.legs] }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  await checkEntrance({ browser, base, ok, shotsDir });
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
    await page.goto(`${base}?seed=1000&hull=frigate&boss=${m.from - B.introSec}`); // the banner is up first
    await setSail(page, { how: 'click' });
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    // The fort in sight, a hull that lasts, and big numbers in the readout; on another leg's sea if asked.
    await page.evaluate(async leg => {
      const { bossIndex } = await import('./engine/sim.js');
      const s = window.__game.sim, i = bossIndex(s);
      s.leg = leg; s.boss.phase = 'rest'; s.boss.rest = 1e9; s.data = structuredClone(s.data); s.data.boss.speedPxPerSec = 0; // it waits
      for (const g of s.guns) g.timer = 1e9;
      s.boss.arena.x = s.ship.x + 60; s.boss.arena.y = s.ship.y; s.ship.gold = 1888; s.ship.sunk = 2888; s.ship.xpNext = 1e9;
      s.foes.x[i] = s.ship.x + 105; s.foes.y[i] = s.ship.y + 40;
    }, leg);
    await page.waitForFunction(from => { // not async: a promise would count as true
      const s = window.__game.sim;
      return s.tick - s.boss.born >= (from + 0.4) * s.data.sim.tickHz && window.__game.renderer.info.ready && document.getElementById('legend').hidden;
    }, m.from, { polling: 50 });
    await page.evaluate(async ({ m, sec }) => {
      const { bossIndex } = await import('./engine/sim.js');
      const s = window.__game.sim, B = s.boss, i = bossIndex(s);
      if (m.stage) s.foes.hp[i] = B.maxHp * (1 - m.stage / 3) - 1; // it cracks now
      if (m.attack) { s.data.boss.stageAttacks = [[m.attack]]; s.data.boss[`${m.attack}WarnSec`] = sec; s.foes.hp[i] = B.maxHp; B.stage = 0; B.rest = 0; }
      if (m.daze) { B.phase = 'daze'; B.ticks = -1e6; }
    }, { m, sec: 3 });
    await page.waitForTimeout(100);
    const late = await page.evaluate(() => { window.__drawn = {}; return window.__game.renderer.info.painted; });
    const h0 = await page.evaluate(() => window.__game.sim.ship.hull);
    await page.waitForTimeout(350);
    const see = await page.evaluate(() => {
      const box = id => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return { on: e.getClientRects().length > 0, l: r.left, r: r.right, t: r.top, b: r.bottom, cut: e.scrollWidth > e.clientWidth + 1 }; };
      const info = window.__game.renderer.info, px = info.scale / devicePixelRatio;
      const s = window.__game.sim;
      const rr = document.querySelector('.readout').getBoundingClientRect();
      const size = 52; // the Frigate's sprite, the biggest ship
      return { text: document.getElementById('bossname').textContent, name: box('bossname'), bar: box('bossbar'), hud: box('bosshud'), claw: box('bossclaw'), pause: box('pausebtn'), phase: s.boss.phase, stage: s.boss.stage, warns: s.warns.map(w => w.shape),
        readoutBottom: rr.bottom, shipTop: innerHeight / 2 - (size / 2 + 6) * px, w: innerWidth, h: innerHeight, over: window.__drawn['44x18'] || 0, painted: window.__game.renderer.info.painted,
        hull: window.__game.sim.ship.hull };
    });
    const at = `BOSS-7 ${phone.name}${legs.length > 1 ? ` leg ${leg}'s sea` : ''}, "${m.text}" (${m.key})`;
    ok(see.text === m.text && see.name.on && !see.name.cut, `${at}: the words are up ("${see.text}")`);
    ok(see.claw.on && (see.over > 0) === !!m.daze, `${at}: the stars are ${m.daze ? 'over the dazed fort' : 'nowhere'}`);
    if (m.attack) ok(see.phase === 'warn' && see.warns.length > 0 && see.warns.every(w => w === { charge: 'lane', slams: 'circle', crabs: 'bubbles', ring: 'gap', spiral: 'spin' }[m.attack]), `${at}: the ${m.attack} shows on the water (${see.warns})`);
    if (m.stage) ok(see.stage === m.stage, `${at}: the shell is at stage ${see.stage + 1}`);
    ok(see.name.l >= l && see.name.r <= Math.min(phone.width - r, see.pause.l) && see.hud.t >= see.readoutBottom && see.name.b <= see.bar.t + 1 && see.hud.b < see.shipTop,
      `${at}: clear of the readout, the pause button, the notch and the ship (bar ends at ${see.hud.b.toFixed(0)}, the biggest ship starts at ${see.shipTop.toFixed(0)})`);
    ok(see.painted === late, `${at}: nothing painted late (${see.painted - late})`);
    if (m.losing) ok(see.hull < h0, `${at}: the hull is going down (${(h0 - see.hull).toFixed(2)})`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `boss-${m.key}-${phone.name}${legs.length > 1 ? `-leg${leg}` : ''}.png`) });
    ok(page.errors.length === 0, `${at}: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
    await context.close();
  }
  // The next run starts with the last one's warning gone, from the very first moment.
  const { context, page } = await newPage(browser, 1, { width: 667, height: 375 });
  await page.goto(`${base}?seed=1000&leg=${DATA.run.legs}`);
  await setSail(page, { how: 'click' });
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await page.evaluate(() => { const s = window.__game.sim; s.waves = false; s.legTick = Math.round(s.data.leg.durationSec[s.leg - 1] * s.data.sim.tickHz) - 2; });
  await page.waitForFunction(() => window.__game.sim.phase === 'boss');
  await page.evaluate(sec => { const s = window.__game.sim; s.boss.born = s.tick - sec * s.data.sim.tickHz; }, B.squallAfterSec + 1);
  await page.waitForFunction(() => document.getElementById('bossname').textContent === 'Storm! Losing hull!');
  await page.evaluate(() => { window.__game.sim.ship.hull = 0.001; window.__game.sim.boss.born -= 1e6; });
  await page.waitForFunction(() => [...document.querySelectorAll('[data-again]')].some(b => b.offsetParent));
  await page.evaluate(() => [...document.querySelectorAll('[data-again]')].find(b => b.offsetParent).click());
  const next = await page.evaluate(() => { document.querySelector('[data-leg="1"]').click(); return { mode: window.__game.flow.mode, up: !document.getElementById('bosshud').hidden }; });
  ok(next.mode === 'play' && !next.up, `BOSS-7 the next run starts without the last one's warning`);
  await context.close();
}

// The Ghost Admiral (ADM rules): each moment of its fight, met through a real whirlpool.
const MOMENTS = [
  { key: 'broadside', text: 'Hit the ghost!', shapes: ['lane', 'lane', 'lane'], set: m => { m.strikes = 0; m.next = m.ticks + 1; } },
  { key: 'shells', text: 'Hit the ghost!', shapes: ['circle'], set: m => { m.strikes = 1; m.next = m.ticks + 1; } },
  { key: 'return', text: 'It fades!', shapes: ['circle', 'bubbles', 'bubbles', 'bubbles'], set: m => { m.phase = 'fade'; m.ticks = 59; } },
  { key: 'ram', text: 'It rams!', shapes: ['lane', 'bubbles', 'bubbles', 'bubbles'], set: m => { m.sets = 1; m.phase = 'fade'; m.ticks = 59; } },
  { key: 'dazed', text: 'Hit it now!', shapes: [], set: m => { m.phase = 'daze'; m.ticks = -1e6; } },
];
export async function checkAdmiral({ browser, base, ok, shotsDir }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  for (const phone of PHONES) {
    const [l, r, t, b] = phone.safe;
    const { context, page } = await newPage(browser, 2, { width: phone.width, height: phone.height });
    await page.goto(`${base}?seed=1000&leg=3&hull=frigate&god=1&whirl=0&whirlboss=ghostAdmiral`);
    await page.addStyleTag({ content: `:root { --safe-l: ${l}px; --safe-r: ${r}px; --safe-t: ${t}px; --safe-b: ${b}px; }` });
    await setSail(page, { how: 'click' });
    await page.waitForFunction(() => window.__game.sim.whirl && window.__game.sim.whirl.open);
    await page.evaluate(() => { const s = window.__game.sim; for (const g of s.guns) g.timer = 1e9; s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; });
    await page.waitForFunction(() => window.__game.sim.arena && document.getElementById('legendtitle').textContent === 'The Ghost Admiral!');
    ok(await page.isVisible('#legend'), `Ghost Admiral, ${phone.name}: the banner names it`);
    await page.waitForFunction(() => document.getElementById('legend').hidden, null, { timeout: 8000 });
    for (const m of MOMENTS) {
      await page.evaluate(({ set }) => {
        const s = window.__game.sim, A = s.arena; // the same place each time: the ship left of the middle, the ghost right of it, alone
        for (let i = s.foes.n - 1; i >= 0; i--) if (s.foes.uid[i] !== A.uid) s.foes.hp[i] = 0; else { s.foes.x[i] = A.x + 50; s.foes.y[i] = A.y + 10; s.foes.act[i] = 0; }
        s.warns = []; A.ticks = 0; s.ship.x = A.x - 45; s.ship.y = A.y; s.ship.vx = s.ship.vy = 0;
        Object.assign(A.mind, { phase: 'solid', ticks: 0, left: 0, sets: 0 });
        new Function('m', `(${set})(m)`)(A.mind);
        for (let i = 0; i < s.foes.n; i++) if (s.foes.uid[i] === A.uid && A.mind.phase === 'fade') s.foes.act[i] = 1;
      }, { set: m.set.toString() });
      await page.waitForTimeout(400);
      const see = await page.evaluate(() => {
        const box = id => { const q = document.getElementById(id).getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; };
        return { text: document.getElementById('bossname').textContent, warns: window.__game.sim.warns.map(w => w.shape), hud: box('bosshud'), name: box('bossname'), pause: box('pausebtn') };
      });
      const at = `Ghost Admiral, ${phone.name}, ${m.key}`;
      ok(see.text.startsWith(m.text), `${at}: the words are up ("${see.text}")`);
      ok(see.warns.join() === m.shapes.join(), `${at}: what shows on the water (${see.warns})`);
      ok(see.name.l >= l && see.name.r <= Math.min(phone.width - r, see.pause.l) && see.hud.t >= t, `${at}: clear of the notch and the pause button`);
      if (shotsDir) await page.screenshot({ path: join(shotsDir, `admiral-${m.key}-${phone.name}.png`) });
    }
    ok(page.errors.length === 0, `Ghost Admiral, ${phone.name}: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
    await context.close();
  }
}

// The bosses that take their strikes in turn (web/engine/strikes.js): each strike on leg 3, a while after it starts, met through a
// real whirlpool: the words, clear of the notch, and no errors. Pictures: striker-<boss>-<strike>.png.
export async function checkStrikers({ browser, base, ok, shotsDir, only }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  let n = 0;
  for (const [id, w] of Object.entries(DATA.whirlBosses)) {
    if (!w.order || (only && only !== id)) continue;
    const phone = PHONES[n++ % 2], [l, r, t, b] = phone.safe;
    const { context, page } = await newPage(browser, 2, { width: phone.width, height: phone.height });
    await page.goto(`${base}?seed=1000&leg=3&hull=frigate&god=1&whirl=0&whirlboss=${id}`);
    await page.addStyleTag({ content: `:root { --safe-l: ${l}px; --safe-r: ${r}px; --safe-t: ${t}px; --safe-b: ${b}px; }` });
    await setSail(page, { how: 'click' });
    await page.waitForFunction(() => window.__game.sim.whirl && window.__game.sim.whirl.open);
    await page.evaluate(() => { const s = window.__game.sim; for (const g of s.guns) g.timer = 1e9; s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; });
    await page.waitForFunction(name => window.__game.sim.arena && document.getElementById('legendtitle').textContent === `${name}!`, w.name);
    ok(await page.isVisible('#legend'), `${w.name}, ${phone.name}: the banner names it`);
    await page.waitForFunction(() => document.getElementById('legend').hidden, null, { timeout: 8000 });
    for (const [j, name] of [...w.order[2], 'daze'].entries()) {
      if (w.order[2].indexOf(name) < j && name !== 'daze') continue;
      await page.evaluate(async ({ j, name, crew }) => {
        const { spawnFoe } = await import('./engine/sim.js');
        const s = window.__game.sim, A = s.arena, m = A.mind; // the ship left of the middle, the boss right of it, alone
        for (let i = s.foes.n - 1; i >= 0; i--) if (s.defs[s.foes.type[i]].body) continue; else if (s.foes.uid[i] !== A.uid) s.foes.hp[i] = 0; else { s.foes.x[i] = A.x + 45; s.foes.y[i] = A.y + 5; s.foes.act[i] = 0; }
        s.warns = []; s.inks = []; A.ticks = 0; s.ship.x = A.x - 50; s.ship.y = A.y; s.ship.vx = s.ship.vy = 0;
        if (name === 'daze') Object.assign(m, { phase: 'daze', ticks: -1e6 }); else Object.assign(m, { phase: 'solid', ticks: 0, next: 1, strikes: j });
        if (name === 'mend') for (const [x, y] of [[30, -70], [80, 50], [-20, 75]]) { spawnFoe(s, crew, A.x + x, A.y + y); s.foes.hp[s.foes.n - 1] = 1e6; } // someone to mend it
      }, { j, name, crew: Object.keys(w.parts || {})[0] });
      const at = `${w.name}, ${phone.name}, ${name}`;
      for (const [k, ms] of (name === 'daze' ? [300] : [700, 1500]).entries()) {
        await page.waitForTimeout(ms);
        const see = await page.evaluate(() => {
          const box = id => { const q = document.getElementById(id).getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top }; };
          return { phase: window.__game.sim.arena.mind.phase, text: document.getElementById('bossname').textContent, hud: box('bosshud'), name: box('bossname'), pause: box('pausebtn') };
        });
        if (k === 0) {
          ok(see.phase === name && see.text.startsWith(w.says[name] || w.says.other), `${at}: the words are up ("${see.text}")`);
          ok(see.name.l >= l && see.name.r <= Math.min(phone.width - r, see.pause.l) && see.hud.t >= t, `${at}: clear of the notch and the pause button`);
        }
        if (shotsDir) await page.screenshot({ path: join(shotsDir, `striker-${id}-${name}-${k}.png`) });
      }
    }
    ok(page.errors.length === 0, `${w.name}, ${phone.name}: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
    await context.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), arg = n => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : null; };
  const server = await startServer(0), browser = await chromium.launch();
  let bad = 0;
  if (args.includes('--admiral')) { await checkAdmiral({ browser, base: `http://localhost:${server.address().port}/`, shotsDir: arg('shots'), ok: (c, what) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}`); if (!c) bad++; } }); await browser.close(); server.close(); process.exit(bad ? 1 : 0); }
  if (args.includes('--strikers')) { await checkStrikers({ browser, base: `http://localhost:${server.address().port}/`, shotsDir: arg('shots'), only: arg('strikers'), ok: (c, what) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}`); if (!c) bad++; } }); await browser.close(); server.close(); process.exit(bad ? 1 : 0); }
  await checkBoss({ browser, base: `http://localhost:${server.address().port}/`, shotsDir: arg('shots'), legs: arg('legs') ? arg('legs').split(',').map(Number) : undefined,
    ok: (c, what) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}`); if (!c) bad++; } });
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
}
