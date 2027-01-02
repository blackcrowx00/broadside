// A browser smoke check in Chromium (Playwright, dev dependency only).
//   npm run check:browser [-- --shots <folder>]
// On an iPhone-sized sideways screen (844 × 390) it checks: no page errors, no
// requests leave the local server, the title screen and buttons (44 px), the
// ship moves with the keys and with a touch drag, foes come, the cannons fire
// at the nearest foe, pause and the turn-your-phone screen stop the clock, the
// level-up picker (cards, input lock, keys 1 to 3, reroll, banish, skip), the
// chest reveal (no ticks, one tap ends it, it ends by itself, turning the phone
// upright doesn't close it), the whole run (the Storm Front banner and the Port
// Buoy, the port with the Shipwright, the Tavern and Cast Off, the tavern by
// keyboard and with reduced motion, the boss, Victory, the sunk screen, the results and the banked doubloons), the Shipyard
// (by keyboard, a double tap), each leg's own colours (RUN-11: the real pixels, the change at
// Cast Off and nothing painted late), and the game loads and plays offline. It also measures frames per second with a
// few hundred foes, on the sunny sea and on the dark ones (a rough guide: headless Chromium draws in software).
// Each new weapon has its own check (weapon-checks.js), started with ?weapon=.
// The ports to walk about in (PORT-5 to PORT-11): port-checks.js.
// No sign covers the pirate at any spot of the island or a port (ISLE-10, PORT-12): sign-checks.js, in the island and port parts.
// Walking is even, on the island, in a port and in a cave (MOVE-13, ISLE-11): even-checks.js, in those three parts.
// The Ships screen, each hull at sea with its parts and paint, and the save's move to version 2: ships-checks.js.
// Fort Barnacle's warnings (BOSS-7), at two phone sizes: boss-checks.js.
// The update button, a waiting run's two choices and broken-off downloads, with two versions really served (SAFE-7 to SAFE-10): update-checks.js.
// The longest results a run can have, on every size of phone (RUN-9): results-checks.js, in the misc part.
// --shots also saves a picture of each new weapon (weapon-<key>.png), real play on legs 2 and 3, their swarms, leg 2's storm and the boss, at iPhone 15 size.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from './serve.js';
import { checkGamepad } from './gamepad-checks.js';
import { newPage as kitNewPage, fastForward, sailTo, openPortList } from './browser-kit.js';
import { checkWeapons } from './weapon-checks.js';
import { checkShips } from './ships-checks.js';
import { checkBoth as checkGames } from './games-checks.js';
import { checkCaptains } from './captains-checks.js';
import { checkCave } from './cave-checks.js';
import { checkIsland } from './island-checks.js';
import { checkPort } from './port-checks.js';
import { checkSigns } from './sign-checks.js';
import { checkFull } from './full-checks.js';
import { checkAccount } from './account-checks.js';
import { checkUpdate } from './update-checks.js';
import { checkSound } from './sound-checks.js';
import { checkMotion } from './motion-checks.js';
import { checkEven } from './even-checks.js';
import { checkResults } from './results-checks.js';
import { checkBoss, checkAdmiral, checkStrikers } from './boss-checks.js';
import { setSail } from './set-sail.js';

const args = process.argv.slice(2);
// The checks come in parts that don't depend on each other. Without --only this starts each part as a
// process of its own, three at a time, and then the frame rates alone, so nothing else slows them.
//   npm run check:browser -- --only run,seas   (just those)
const PARTS = ['open', 'run', 'ships', 'games', 'misc', 'seas', 'weapons', 'boss', 'admiral', 'strikers', 'cave', 'island', 'port', 'full', 'account', 'google', 'update', 'sound', 'motion', 'gamepad', 'play', 'fps'];
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
if (only && only.some(p => !PARTS.includes(p))) throw new Error(`--only: the parts are ${PARTS.join(', ')}`);
if (!only) {
  const one = name => new Promise(done => {
    let out = '';
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--only', name, ...args]);
    for (const s of [child.stdout, child.stderr]) s.on('data', d => { out += d; });
    child.on('close', code => { console.log(`--- ${name}\n${out.trimEnd()}`); done([name, code]); });
  });
  const queue = PARTS.filter(p => p !== 'fps'), results = [];
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) results.push(await one(queue.shift())); }));
  results.push(await one('fps'));
  const bad = results.filter(([, code]) => code !== 0).map(([name]) => name);
  console.log(bad.length ? `\nProblems in: ${bad.join(', ')}.` : `\nAll browser checks passed (${results.length} parts).`);
  process.exit(bad.length ? 1 : 0);
}
const part = name => only.includes(name);
const shotsDir = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const server = await startServer(0);
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();
const problems = [];
const ok = (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) problems.push(what); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// These checks measure the Sloop's numbers, so a page with no save gets one of a captain who has it
// (the raft everyone starts on brings a weapon at random). A new captain: walkCaptain in tests/e2e/.
const newPage = async (dsf, viewport) => {
  const r = await kitNewPage(browser, dsf, viewport);
  await r.page.addInitScript(() => { try { if (!localStorage.getItem('broadside.save')) localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: 100, hull: 'sloop' })); } catch { /* storage off */ } });
  return r;
};
const sim = (page, fn) => page.evaluate(fn);
// A level-up that came up on its own during a check: skip it so play goes on.
async function clearPicker(page) {
  for (let k = 0; k < 20 && await sim(page, () => window.__game.flow.mode === 'levelUp'); k++) { await sleep(450); await page.tap('#skip'); }
}
// What the sea is really drawn in: the commonest colour on the canvas, the palette whose deep water
// it is, and how many pixels are in none of that palette's colours. Allowed besides: white (the hit flash)
// and the sunny colours of the ship and the gems, which never change (RUN-11). A Mortar shell's see-through
// shadow mixes two colours into a new one, so it waits until none is in the air.
// `bare`: with no enemy, island or rock pile in it: their pictures have colours of their own (LOOK-6, LOOK-8; foeLook checks those).
const seaLook = (page, bare = false) => page.evaluate(async bare => {
  const { PALETTES, LEGEND } = await import('./art/palettes.js');
  const { dressShip } = await import('./js/ship-sprites.js'), { WET } = await import('./art/ships.js'), g = window.__game;
  const ship = dressShip(g.sim.hull, g.save.paint || g.sim.data.look.paint), { rgba } = ship.frames[0][0].look, gems = ['gemSmall', 'gemMedium', 'gemLarge'], inks = []; // LOOK-7: the ship's own colours
  for (let v = WET + 1; v * 4 < rgba.length; v++) inks.push('#' + [...rgba.subarray(v * 4, v * 4 + 3)].map(x => x.toString(16).padStart(2, '0')).join(''));
  const { ARMS, BOSS, EFFECTS, PICKUPS, PORT, TILES } = await import('./js/sea-art.js'), { tintFor } = await import('./js/sprites.js');
  const all = [ARMS, BOSS, EFFECTS, PICKUPS, PORT, TILES].flatMap(Object.values), under = [...Object.values(PICKUPS), PORT.portBuoy, ARMS.powderKeg, EFFECTS.crateOpen, EFFECTS.smoke, EFFECTS.splash, TILES.seaweed, ARMS.flarePatch18, ARMS.flarePatch22, ARMS.flarePatchOut18, ARMS.flarePatchOut22]; // under: what is drawn beneath the ship
  const pics = (name, list = all) => { const to = tintFor(name), out = new Set(); for (const s of list) for (const { data, sw, x, y, w, h } of s.frames ? s.frames.flat().filter(f => f.data) : []) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const o = (j * sw + i) * 4, c = data.subarray(o, o + 3); if (data[o + 3]) out.add('#' + [...(to ? to(...c) : c)].map(v => v.toString(16).padStart(2, '0')).join('')); } return [...out]; }; // LOOK-10: the exact shades of its pictures at sea
  const frame = () => new Promise(done => requestAnimationFrame(done));
  for (let k = 0; k < 600 && g.sim.shells.n; k++) { await frame(); if (!g.sim.shells.n) await frame(); } // one more, so the picture has caught up
  // 42 frames of play are long enough for a foe going down to be gone, and the see-through ring of a new level (ANIM); a new level in that time starts the count again.
  if (bare && g.flow.mode === 'play') for (let k = 0, quiet = 0, level = g.sim.ship.level; k < 900 && quiet < 42; k++) { g.sim.foes.n = 0; g.sim.terrain.all = g.sim.terrain.all.filter(t => t.kind === 'seaweed'); await frame(); if (g.sim.ship.level !== level) { level = g.sim.ship.level; quiet = 0; } else if (g.flow.mode === 'play') quiet++; }
  const mode = g.flow.mode; if (bare) { g.flow.mode = 'held'; g.sim.foes.n = 0; await frame(); await frame(); } // time stands still: a foe that came up at the edge on the last tick is gone too
  const c = document.getElementById('game'), px = new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer);
  g.flow.mode = mode;
  const n = new Map();
  for (const v of px) n.set(v, (n.get(v) || 0) + 1);
  const hex = v => '#' + [v & 255, (v >> 8) & 255, (v >> 16) & 255].map(x => x.toString(16).padStart(2, '0')).join('');
  const water = hex([...n].reduce((a, b) => (b[1] > a[1] ? b : a))[0]);
  const palette = Object.keys(PALETTES).find(k => PALETTES[k].colors[LEGEND.B] === water) || '';
  let strange = 0;
  if (palette) {
    const own = new Set([...PALETTES[palette].colors, ...pics(palette), ...pics('sunny', gems.map(n => PICKUPS[n])), ...inks, '#ffffff']), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    for (const c of new Set([...PALETTES[palette].colors, ...pics(palette, under), ...pics('sunny', gems.map(n => PICKUPS[n]))])) for (let v = 1; v <= WET; v++) { // its shadow and foam let the sea through, and the smoke, splashes, weed and fire on it; a shade more or less is rounding
      const a = rgba[v * 4 + 3] / 255, mix = rgb(c).map((q, i) => Math.round(q * (1 - a) + rgba[v * 4 + i] * a)); for (let k = 0; k < 27; k++) own.add('#' + mix.map((q, i) => Math.max(0, Math.min(255, q + Math.floor(k / 3 ** i) % 3 - 1)).toString(16).padStart(2, '0')).join('')); }
    for (const [v, k] of n) if (!own.has(hex(v))) strange += k; }
  return { palette, water, strange, info: window.__game.renderer.info };
}, bare);
// LOOK-6, LOOK-8, RUN-11: a whale, an island or a rock pile beside the ship, held still: how much of its picture's own colours, tinted for each palette, is on the screen.
const foeLook = (page, land = null) => page.evaluate(async land => {
  const { foeSprite } = await import('./js/foe-pics.js'), { tintOf } = await import('./js/sprites.js'), { PALETTES } = await import('./art/palettes.js'), { foeTypes } = await import('./engine/sim.js');
  const g = window.__game, s = g.sim, f = s.foes, k = foeTypes(s.data).types.indexOf('whale'), there = land && { ...land, x: Math.round(s.ship.x) + 80, y: Math.round(s.ship.y) }, spr = land ? (await import('./js/terrain-art.js')).layout(there)[0].spr : foeSprite('whale'), rgb = n => PALETTES[n].colors.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const mode = g.flow.mode; g.flow.mode = 'held';
  const lands = s.terrain.all; if (land) s.terrain.all = [there]; f.n = land ? 0 : 1; f.type[0] = k; f.mv[0] = 0; f.act[0] = 0; f.r[0] = 18; f.hp[0] = f.full[0] = 1e6; f.flash[0] = 0; f.slowLeft[0] = 0; f.x[0] = s.ship.x + 70; f.y[0] = s.ship.y; f.mvx[0] = 1; f.mvy[0] = 0;
  for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r));
  const c = document.getElementById('game'), px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, on = new Set(); for (let i = 0; i < px.length; i += 4) on.add(px[i] << 16 | px[i + 1] << 8 | px[i + 2]);
  f.n = 0; s.terrain.all = lands; g.flow.mode = mode; const out = {};
  for (const name of Object.keys(PALETTES)) {
    const tint = name === 'sunny' ? (...q) => q : tintOf(rgb('sunny'), rgb(name));
    out[name] = Math.max(...spr.frames.map(({ data, sw, x, y, w, h }) => { const own = new Set(); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = ((y + j) * sw + x + i) * 4; if (data[o + 3] === 255) { const [a, b, d] = tint(data[o], data[o + 1], data[o + 2]); own.add(a << 16 | b << 8 | d); } } return [...own].filter(v => on.has(v)).length / own.size; }));
  }
  return out;
}, land);
// Give the ship just enough XP for one level-up; the picker opens on the next tick.
const forceLevelUp = page => page.evaluate(async () => {
  const { dropGem } = await import('./engine/sim.js');
  const s = window.__game.sim;
  dropGem(s, s.ship.x, s.ship.y, s.ship.xpNext - s.ship.xp);
});

// --- Play check ---------------------------------------------------------
if (part('play')) {
  const { context, page } = await newPage(2);
  await page.goto(base);
  await page.waitForSelector('#title:not([hidden])');
  const sizes = await page.$$eval('button', bs => bs.filter(b => b.offsetParent).map(b => [b.textContent.trim(), b.offsetWidth, b.offsetHeight]));
  ok(sizes.length >= 1 && sizes.every(([, w, h]) => w >= 44 && h >= 44), `title buttons at least 44 px: ${sizes.map(s => `${s[0]} ${s[1]}×${s[2]}`).join(', ')}`);
  await setSail(page, { how: 'click' });
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  const scale = await page.evaluate(() => [document.getElementById('game').width, document.getElementById('game').height]);
  ok(scale[0] === 1688 && scale[1] === 780, `canvas fills the screen in device pixels (${scale.join(' × ')})`);

  // Keys move the ship.
  const x0 = await sim(page, () => window.__game.sim.ship.x);
  await page.keyboard.down('ArrowRight');
  await sleep(1000);
  await page.keyboard.up('ArrowRight');
  const x1 = await sim(page, () => window.__game.sim.ship.x);
  ok(x1 - x0 > 50, `arrow key sails the ship east (${(x1 - x0).toFixed(0)} px in 1 s)`);
  const y0 = await sim(page, () => window.__game.sim.ship.y);
  await page.keyboard.down('KeyW');
  await sleep(500);
  await page.keyboard.up('KeyW');
  ok((await sim(page, () => window.__game.sim.ship.y)) < y0 - 15, 'W sails north');

  // A touch drag steers; the pad shows; lifting stops it.
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const ty0 = await sim(page, () => window.__game.sim.ship.y);
  await touch('touchStart', 500, 260);
  await touch('touchMove', 500, 230);
  await touch('touchMove', 500, 190);
  await sleep(900);
  const padOn = await sim(page, () => window.__game.pad.active);
  const ty1 = await sim(page, () => window.__game.sim.ship.y);
  await touch('touchEnd');
  await sleep(500);
  const v = await sim(page, () => Math.hypot(window.__game.sim.ship.vx, window.__game.sim.ship.vy));
  ok(padOn && ty0 - ty1 > 40, `touch drag sails the ship north (${(ty0 - ty1).toFixed(0)} px)`);
  ok(v < 1, 'lifting the thumb stops the ship');

  // Foes come and the cannons fire at the nearest one.
  await page.evaluate(() => {
    const g = window.__game;
    g.aim = { checked: 0, good: 0 };
    let lastN = 0;
    const watch = () => {
      const s = g.sim, sh = s.shots, f = s.foes;
      if (sh.n > lastN && f.n) {
        const i = sh.n - 1;
        let best = Infinity, ang = 0;
        for (let k = 0; k < f.n; k++) { const d = Math.hypot(f.x[k] - s.ship.x, f.y[k] - s.ship.y); if (d < best) { best = d; ang = Math.atan2(f.y[k] - s.ship.y, f.x[k] - s.ship.x); } }
        let diff = Math.abs(Math.atan2(sh.vy[i], sh.vx[i]) - ang); if (diff > Math.PI) diff = 2 * Math.PI - diff;
        g.aim.checked++; if (diff < 0.2) g.aim.good++;
      }
      lastN = sh.n;
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await sleep(9000);
  await clearPicker(page);
  const st = await sim(page, () => ({ foes: window.__game.sim.foes.n, sunk: window.__game.sim.ship.sunk, aim: window.__game.aim, mode: window.__game.sim.mode }));
  ok(st.foes > 3, `foes come (${st.foes} at sea after ~11 s)`);
  ok(st.sunk > 0, `cannons sink foes (${st.sunk} sunk)`);
  ok(st.aim.checked > 3 && st.aim.good / st.aim.checked >= 0.8, `cannonballs fly at the nearest foe (${st.aim.good} of ${st.aim.checked} checked)`);

  // The level-up picker: play stops, 3 cards of 44 px or more, taps and keys locked
  // for levelUp.inputLockSec, then key 1 picks; reroll, banish and skip work.
  await forceLevelUp(page);
  await page.waitForSelector('#levelup:not([hidden])');
  const pt = await sim(page, () => window.__game.sim.tick);
  await page.keyboard.press('Digit1');
  ok(await sim(page, () => window.__game.flow.mode === 'levelUp'), 'a key right as the picker opens is ignored (input lock)');
  const cards = await page.$$eval('#levelup button', bs => bs.filter(b => !b.hidden).map(b => [b.textContent.trim().slice(0, 24), b.offsetWidth, b.offsetHeight]));
  ok(cards.length === 6 && cards.every(([, w, h]) => w >= 44 && h >= 44), `picker: 3 cards and 3 buttons, all at least 44 px (${cards.map(c => `${c[1]}×${c[2]}`).join(', ')})`);
  await sleep(500);
  ok((await sim(page, () => window.__game.sim.tick)) === pt, 'no ticks while the picker is open');
  const before = await sim(page, () => JSON.stringify([window.__game.sim.weapons, window.__game.sim.crew, window.__game.sim.ship.hull, window.__game.sim.ship.gold]));
  await page.keyboard.press('Digit1');
  await sleep(200);
  const after = await sim(page, () => JSON.stringify([window.__game.sim.weapons, window.__game.sim.crew, window.__game.sim.ship.hull, window.__game.sim.ship.gold]));
  ok(await sim(page, () => window.__game.flow.mode === 'play') && after !== before, 'key 1 picks the first card and play goes on');
  await forceLevelUp(page);
  await page.waitForSelector('#levelup:not([hidden])');
  await sleep(500);
  const rr = await sim(page, () => window.__game.sim.rerolls); // Lucky Doubloon may have added some
  await page.tap('#reroll');
  ok(await sim(page, () => window.__game.sim.rerolls) === rr - 1 && (await page.textContent('#reroll')).includes(`(${rr - 1})`), `reroll redraws and shows the rerolls left (${rr} -> ${rr - 1})`);
  await page.tap('#banish');
  await page.tap('#levelup .card[data-card="1"]');
  ok(await sim(page, () => window.__game.sim.banished.length === 1 && window.__game.sim.banishes === 0 && window.__game.flow.mode === 'levelUp'), 'banish, then a card: that card is banished and redrawn');
  const gold = await sim(page, () => window.__game.sim.ship.gold);
  await page.tap('#skip');
  ok(await sim(page, () => window.__game.flow.mode === 'play') && (await sim(page, () => window.__game.sim.ship.gold)) === gold + 5, 'skip closes the picker and gives 5 gold');

  // The chest reveal: a chest on the ship opens at once; play stops; one tap anywhere ends it.
  await clearPicker(page);
  await page.evaluate(async () => { const { dropChest } = await import('./engine/sim.js'); const s = window.__game.sim, C = s.data.chest, was = C.prizeWeights; C.prizeWeights = { 1: 1 }; dropChest(s, s.ship.x, s.ship.y); window.__luck = () => { C.prizeWeights = was; }; }); // one prize: 1 chest in 17 has 3 or 5, on a card of its own (CHEST-7)
  await page.waitForSelector('#chest:not([hidden])');
  await sim(page, () => window.__luck());
  const ct = await sim(page, () => window.__game.sim.tick);
  const prize = await page.$$eval('#chest button, #chest .prize', bs => bs.map(b => [b.textContent.trim().slice(0, 30), b.offsetWidth, b.offsetHeight]));
  ok(prize.length === 2 && prize[1][1] >= 44 && prize[1][2] >= 44 && prize[0][0].length > 0, `chest reveal: the prize (${prize[0] && prize[0][0]}) and a 44 px button`);
  await sleep(400);
  ok((await sim(page, () => window.__game.sim.tick)) === ct, 'no ticks during the chest reveal');
  await page.tap('#chest h2');
  ok(await sim(page, () => window.__game.flow.mode !== 'chest' && window.__game.sim.mode !== 'chest'), 'one tap anywhere ends the reveal');
  await clearPicker(page);
  await page.evaluate(async () => { const { dropChest } = await import('./engine/sim.js'); const s = window.__game.sim; dropChest(s, s.ship.x, s.ship.y); });
  await page.waitForSelector('#chest:not([hidden])');
  const [showSec, prizes] = await page.evaluate(async () => { const { revealFor } = await import('./js/chest.js'), s = window.__game.sim, r = s.reveals[0]; return [revealFor(s.data, r), r.items ? r.items.length : 1]; }); // CHEST-7: 3 or 5 prizes show for longer
  await sleep(1000 * showSec + 400);
  ok(await sim(page, () => window.__game.flow.mode !== 'chest'), `the reveal ends by itself after its time (${showSec} s for ${prizes} prize${prizes > 1 ? 's' : ''})`);
  await clearPicker(page);

  // Flotsam crate (HEAL-5): one is drawn on the sea; sailing over it when hurt opens it into a pack that repairs.
  await page.evaluate(async () => {
    const { dropCrate } = await import('./engine/sim.js');
    const s = window.__game.sim;
    s.ship.hull = s.ship.maxHull - 2 * s.data.healthPack.hull;
    dropCrate(s, s.ship.x + 60, s.ship.y);
  });
  await sleep(300);
  await clearPicker(page); // an open level-up stops play, so the crate could not open
  const crateHull = await sim(page, () => window.__game.sim.ship.hull);
  ok(await sim(page, () => window.__game.sim.crates.n >= 1), 'a flotsam crate floats on the sea');
  const crateAt = await sim(page, () => { const s = window.__game.sim, i = s.crates.n - 1; s.ship.x = s.crates.x[i]; s.ship.y = s.crates.y[i]; return [s.crates.x[i], s.crates.y[i]]; });
  // Over it now: it opens as soon as play goes on. A level-up or a chest that comes up just then stops play, so those are closed first.
  for (let k = 0; k < 10; k++) {
    await sleep(600);
    const mode = await sim(page, () => window.__game.flow.mode);
    if (mode === 'chest') await page.tap('#chest h2'); else if (mode === 'levelUp') await clearPicker(page); else break;
  }
  const crateLeft = await page.evaluate(([x, y]) => { const c = window.__game.sim.crates; for (let i = 0; i < c.n; i++) if (c.x[i] === x && c.y[i] === y) return true; return false; }, crateAt);
  ok(!crateLeft && (await sim(page, () => window.__game.sim.ship.hull)) > crateHull,
    `sailing over the crate opens it and repairs (${crateHull.toFixed(1)} -> ${(await sim(page, () => window.__game.sim.ship.hull)).toFixed(1)}; ${JSON.stringify([crateLeft, await sim(page, () => { const s = window.__game.sim; return [window.__game.flow.mode, s.ship.x, s.ship.y]; }), crateAt])})`);

  // Pause button stops the clock; Continue resumes.
  await page.tap('#pausebtn');
  const t0 = await sim(page, () => window.__game.sim.tick);
  await sleep(600);
  ok((await sim(page, () => window.__game.sim.tick)) === t0 && await page.isVisible('#pause'), 'pause button pauses (no ticks, menu shown)');
  const menu = await page.$$eval('#pause button', bs => bs.map(b => [b.textContent, b.offsetWidth, b.offsetHeight]));
  ok(menu.map(m => m[0]).join() === 'Continue,Quit run,Sound: on,Music: on' && menu.every(([, w, h]) => w >= 44 && h >= 44), `pause menu: ${menu.map(m => m[0]).join(' and ')}`);
  await page.tap('#continue');
  await sleep(300);
  ok((await sim(page, () => window.__game.sim.tick)) > t0 || await sim(page, () => window.__game.flow.mode === 'levelUp'), 'Continue resumes');
  await clearPicker(page);

  // Upright: the turn-your-phone screen, paused; back sideways: still paused until Continue.
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(300);
  const t1 = await sim(page, () => window.__game.sim.tick);
  await sleep(400);
  ok(await page.isVisible('#rotate') && (await sim(page, () => window.__game.sim.tick)) === t1, 'upright shows "turn your phone" and pauses');
  await page.setViewportSize({ width: 844, height: 390 });
  await sleep(300);
  ok(await page.isVisible('#pause'), 'turning back shows the pause menu, still paused');
  await page.tap('#continue');

  // Screenshots for the owner: leg 1 after a minute or so, and a leg 3 preview.
  if (shotsDir) {
    mkdirSync(shotsDir, { recursive: true });
    await page.evaluate(() => { window.__game.sim.god = true; });
    await fastForward(page, 95 * 60);
    await sleep(700);
    await page.screenshot({ path: join(shotsDir, 'leg1-play.png') });
  }
  ok(page.errors.length === 0, `no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  ok(page.remote.length === 0, `no remote requests${page.remote.length ? ': ' + page.remote.join(', ') : ''}`);
  await context.close();
}

// --- The whole run ---------------------------------------------------------
const buttonsOf = (page, id) => page.$$eval(`#${id} button`, bs => bs.filter(b => b.offsetParent).map(b => ({ text: b.textContent.trim(), w: b.offsetWidth, h: b.offsetHeight, disabled: b.disabled })));
const inside = (page, id) => page.$$eval(`#${id} h2, #${id} p, #${id} button, #${id} table`, (els) => els.filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed').every(e => {
  const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5;
}));
const toLegEnd = page => page.evaluate(() => { const s = window.__game.sim; s.god = true; s.legTick = Math.round(s.data.leg.durationSec[s.leg - 1] * s.data.sim.tickHz) - 2; });
if (part('run')) {
  const { context, page } = await newPage(2);
  await page.goto(`${base}?seed=1000`);
  await page.evaluate(() => localStorage.clear());
  await setSail(page, { how: 'click' });
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  // The Storm Front: a banner, play goes on, the Port Buoy and its arrow.
  await toLegEnd(page);
  await page.waitForSelector('#legend:not([hidden])');
  const st = await sim(page, () => { const s = window.__game.sim; return { phase: s.phase, d: Math.hypot(s.storm.bx - s.ship.x, s.storm.by - s.ship.y), flow: window.__game.flow.mode, tick: s.tick }; });
  ok(st.phase === 'storm' && Math.abs(st.d - 400) < 5, `the Storm Front begins and the Port Buoy appears ${st.d.toFixed(0)} px away`);
  ok((await page.textContent('#legend')).includes('Port Buoy') && await inside(page, 'legend'), 'a "sail for the Port Buoy" banner, on screen');
  await sleep(500);
  ok(await sim(page, () => window.__game.flow.mode) === 'play' && (await sim(page, () => window.__game.sim.tick)) > st.tick, 'play goes on under the banner');
  await sleep(1000 * (await sim(page, () => window.__game.sim.data.hud.noticeSec)));
  ok(await page.isHidden('#legend'), 'the banner goes after hud.noticeSec');
  ok((await page.textContent('#legno')).includes('Storm'), 'the HUD says Storm');
  // A chest reveal survives the phone turned upright for longer than its clock (Jack's #12 note).
  await clearPicker(page);
  await page.evaluate(async () => { const { dropChest } = await import('./engine/sim.js'); const s = window.__game.sim; dropChest(s, s.ship.x, s.ship.y); });
  await page.waitForSelector('#chest:not([hidden])');
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(1000 * (await sim(page, () => window.__game.sim.data.chest.revealSec)) + 500);
  await page.setViewportSize({ width: 844, height: 390 });
  await sleep(300);
  ok(await page.isVisible('#chest'), 'turning the phone upright during a reveal and back keeps the reveal open');
  await page.tap('#chest h2');
  await clearPicker(page);
  // Reach the buoy: the port.
  await page.evaluate(() => { const s = window.__game.sim; s.ship.hull = 50; s.ship.gold = 300; s.ship.x = s.storm.bx; s.ship.y = s.storm.by; });
  await page.waitForSelector('#portwalk:not([hidden])', { timeout: 5000 }).catch(() => {});
  for (let k = 0; k < 10 && !(await page.isVisible('#portwalk')); k++) { await clearPicker(page); if (await page.isVisible('#chest')) await page.tap('#chest h2'); await sleep(300); }
  ok(await page.isVisible('#castoff') && await page.isVisible('#quicklist'), 'reaching the buoy goes to port, to walk about in');
  await openPortList(page, { keys: true }); ok(await page.isVisible('#port'), 'PORT-8 and Quick list opens its buttons');
  const pt = await sim(page, () => window.__game.sim.tick);
  const pb = await buttonsOf(page, 'port');
  ok(pb.map(b => b.text.trim()).join() === 'Shipwright,Tavern,Bottle,Cast Off,Walk' && pb.every(b => b.w >= 44 && b.h >= 44), `port: ${pb.map(b => b.text).join(', ')}, all 44 px`);
  ok(pb.some(b => /Tavern/.test(b.text) && !b.disabled), 'the Tavern is open');
  const portLook = await seaLook(page, true); // the sea itself, without the port before it (PORT-5)
  ok(portLook.palette === 'sunny', `RUN-11 in port after leg 1 the sea is still sunny (${portLook.water})`);
  const most = await sim(page, () => window.__game.sim.ship.maxHull), mended = Math.min(most, 50 + 0.2 * most); // the chest above may have held a cursed item, with a smaller hull
  ok(await sim(page, () => window.__game.sim.ship.hull) === mended, `the free repair on arrival (${mended} of ${most})`);
  ok(await inside(page, 'port'), 'the port screen fits');
  ok(await page.evaluate(() => document.activeElement && document.activeElement.closest('#port') !== null), 'keyboard: a port button has focus');
  await sleep(300);
  ok((await sim(page, () => window.__game.sim.tick)) === pt, 'no ticks in port');
  // The Shipwright.
  await page.keyboard.press('Enter'); // the focused Shipwright button
  await page.waitForSelector('#shop:not([hidden])', { timeout: 2000 }).catch(() => {});
  ok(await page.isVisible('#shop'), 'Enter on the focused button opens the Shipwright');
  const sb = await buttonsOf(page, 'shop');
  ok(sb.length >= 2 * 4 + 3 && sb.every(b => b.w >= 44 && b.h >= 44), `Shipwright: ${sb.length} buttons, all at least 44 px (${sb.map(b => `${b.w}×${b.h}`).join(' ')})`);
  ok(await inside(page, 'shop'), 'the Shipwright fits on the screen');
  await page.tap('#offers .offer:nth-child(1) .lock');
  ok((await page.textContent('#offers .offer:nth-child(1) .lock')) === 'Locked', 'Lock toggles an offer');
  const before = await sim(page, () => ({ gold: window.__game.sim.ship.gold, owned: JSON.stringify([window.__game.sim.weapons, window.__game.sim.crew]) }));
  await page.tap('#offers .offer:nth-child(2) .buy');
  const after = await sim(page, () => ({ gold: window.__game.sim.ship.gold, owned: JSON.stringify([window.__game.sim.weapons, window.__game.sim.crew]) }));
  ok(after.gold < before.gold && after.owned !== before.owned && (await page.textContent('#offers .offer:nth-child(2) .buy')) === 'Sold', `Buy applies the upgrade and spends gold (${before.gold} -> ${after.gold})`);
  await page.tap('#shopreroll');
  ok(await sim(page, () => window.__game.sim.ship.gold) === after.gold - 5 && (await page.textContent('#offers .offer:nth-child(1) .lock')) === 'Locked', 'Reroll costs 5 gold and keeps the locked offer');
  ok(await page.isDisabled('#shopreroll') && (await page.textContent('#shopreroll')) === 'Reroll used', 'SHOP-5 one reroll a port: the button is off and says so');
  const spent = await page.evaluate(async () => { // SHOP-7: buy until the port's limit, with gold to spare
    const g = window.__game, had = g.sim.ship.gold; g.sim.ship.gold = 5000;
    const taps = () => [...document.querySelectorAll('#offers .buy:not(:disabled)')];
    document.querySelector('#offers .lock:not(:disabled)').click(); let n = 1; // one was bought above; this only redraws
    while (taps().length && n < 9) { taps()[0].click(); n++; }
    const out = { n, text: document.getElementById('shoptext').textContent, off: !taps().length && document.getElementById('shopreroll').disabled };
    g.sim.ship.gold = had; return out;
  });
  ok(spent.n === 4 && spent.off && /No buys left/.test(spent.text), `SHOP-7 four buys a port, then every Buy is off and it says so (${JSON.stringify(spent)})`);
  ok(await inside(page, 'shop'), 'the Shipwright still fits with that line');
  await page.tap('#repair');
  ok(await sim(page, () => window.__game.sim.ship.hull) === Math.min(most, mended + 10), 'Repair adds 10 hull');
  await page.tap('#shopback');
  // The tavern, by keyboard, with reduced motion (the Wheel shows its result at once).
  const LOCK = 450;
  const tav = () => sim(page, () => { const s = window.__game.sim, t = s.tavern; return { flow: window.__game.flow.mode, gold: s.ship.gold, plays: t.plays, spins: t.spins, high: t.high && { stake: t.high.stake, right: t.high.right }, last: t.last && { ...t.last }, picker: !!t.picker }; });
  const fits = async (id, what) => { const b = await buttonsOf(page, id); ok(b.length > 0 && b.every(x => x.w >= 44 && x.h >= 44) && await inside(page, id), `${what}: fits, ${b.length} buttons all 44 px`); };
  await page.evaluate(() => { window.__game.sim.ship.gold = 200; });
  await page.waitForSelector('#port:not([hidden])');
  await sleep(100);
  await page.focus('#tavern');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#tavernmenu:not([hidden])');
  await fits('tavernmenu', 'tavern menu');
  ok(/200 gold/.test(await page.textContent('#tavtext')) && /3 of 3 plays left/.test(await page.textContent('#tavtext')), 'the tavern shows the gold and the plays left');
  await page.keyboard.press('Enter'); // the first game has focus
  await page.waitForSelector('#tide:not([hidden])');
  await sleep(LOCK);
  await fits('tide', 'High Tide stake');
  ok((await page.$$eval('#tideodds td', c => c.length)) === 30 && (await page.textContent('#tideodds')).includes('6 of 9×1.54'), 'the first guess\'s odds are on screen before the stake');
  await page.focus('#tiderange');
  for (let k = 0; k < 3; k++) await page.keyboard.press('ArrowRight');
  ok(/Stake 8 gold/.test(await page.textContent('#tidestake')), 'the arrow keys move the stake slider');
  await page.focus('#tideplace');
  await page.keyboard.press('Enter');
  let tv = await tav();
  ok(tv.gold === 192 && tv.plays === 1 && tv.high && tv.high.stake === 8, 'placing the stake takes it and uses a play');
  await page.evaluate(() => { const h = window.__game.sim.tavern.high; h.deck = [4, 8, ...h.deck.filter(v => v !== 4 && v !== 8)]; });
  await sleep(LOCK);
  await page.dispatchEvent('#tidehigher', 'click'); await page.dispatchEvent('#tidehigher', 'click');
  tv = await tav();
  ok(tv.high && tv.high.right === 1, 'a double tap guesses only once');
  await fits('tide', 'High Tide guess');
  ok(/Higher: 2 of 8 cards, 25%/.test(await page.textContent('#tidehigher')) && /Cash out: 13 gold \(32%\) or 12 gold \(68%\)/.test(await page.textContent('#tidecash')), `each choice says its chance: ${await page.textContent('#tidecash')}`);
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(200);
  await page.setViewportSize({ width: 844, height: 390 }); await sleep(LOCK);
  ok(await page.isVisible('#tideguess') && (await tav()).high.right === 1, 'turning the phone keeps the play');
  await page.tap('#tidecash');
  tv = await tav();
  ok(!tv.high && (tv.gold === 204 || tv.gold === 205) && (await page.textContent('#tidepot')).includes(`Cashed out: ${tv.last.paid} gold`), `Cash Out pays (${tv.last.paid} gold)`);
  await page.tap('#tideback');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await sleep(100);
  await page.tap('#tavgames .game:nth-child(2)');
  await page.waitForSelector('#wheel:not([hidden])');
  await sleep(LOCK);
  await fits('wheel', 'the Wheel');
  ok((await page.$$eval('#wheelodds li', l => l.map(x => x.textContent))).join('|').includes('Fair Wind2 in 5 (40%)30 gold'), 'the Wheel lists every slice\'s chance and prize before the spin');
  await page.tap('#wheelspin');
  await sleep(100);
  tv = await tav();
  ok(tv.spins === 1 && !/turns/.test(await page.textContent('#wheelmsg')) && (await page.$$('#wheelodds li.won')).length === 1, `reduced motion: the result shows at once (${await page.textContent('#wheelmsg')})`);
  await page.tap('#wheel [data-tavleave]');
  // A Free Upgrade with one upgrade left: one card shows, the empty ones don't.
  await page.waitForSelector('#port:not([hidden])');
  await page.evaluate(async () => { const { drawItems } = await import('./engine/sim.js'); const s = window.__game.sim; s.tavern.picker = { cards: drawItems(s, 1, [], s.rng.tavern) }; });
  await page.tap('#tavern');
  await page.waitForSelector('#wheelpick:not([hidden])');
  const shown = await page.$$eval('#wheelpick .card', cs => cs.filter(c => c.offsetParent).length);
  ok(shown === 1, `a Free Upgrade with one upgrade left shows one card (${shown})`);
  await page.tap('#wheelpick [data-tavleave]');
  await page.waitForSelector('#port:not([hidden])');
  await page.evaluate(() => { window.__game.sim.tavern.picker = null; });
  await page.waitForSelector('#port:not([hidden])');
  ok((await tav()).flow === 'port', 'Leave goes back to the port in one tap');
  await page.emulateMedia({ reducedMotion: null });
  // RUN-11: leg 2's colours were painted ahead in port; Cast Off only swaps them, on a slow phone too.
  const cdp = await context.newCDPSession(page);
  const held = await sim(page, () => window.__game.renderer.info.held);
  ok(held.join() === 'sunny,moonlit' && await sim(page, () => window.__game.renderer.prepare(2, 0)), 'RUN-11 in port the moonlit sea is painted and waiting, and no more than two are held');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await sleep(500);
  await page.evaluate(() => {
    const g = window.__game; g.gaps = []; let last = performance.now();
    const f = now => { g.gaps.push(now - last); last = now; if (g.gaps.length < 90) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  await page.tap('#listcastoff');
  await page.waitForFunction(() => window.__game.gaps.length >= 90);
  const gaps = await sim(page, () => window.__game.gaps);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  console.log(`info Cast Off on a 4 times slower CPU: longest frame ${Math.max(...gaps).toFixed(0)} ms of ${gaps.length}`);
  const cast = await seaLook(page);
  ok(cast.palette === 'moonlit' && cast.info.held.join() === 'moonlit' && cast.info.ready, `RUN-11 from Cast Off the sea is moonlit (${cast.water}), and the sunny one is let go`);
  ok(await sim(page, () => window.__game.flow.mode === 'play' && window.__game.sim.leg === 2 && window.__game.sim.legTick > 0), 'Cast Off sails leg 2');
  // Sunk: the results screen.
  await page.evaluate(() => { const s = window.__game.sim; s.god = false; s.ship.hull = 0; });
  await page.waitForSelector('#over:not([hidden])');
  ok((await page.textContent('#overtitle')) === 'Ship sunk' && (await page.textContent('#overtext')).includes('leg 2') && await inside(page, 'over'), 'sunk: the results screen');
  await page.tap('#over [data-again]');
  ok(page.errors.length === 0, `whole run, legs 1 and 2: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  await context.close();
}
if (part('run')) {
  // The boss, Victory and the banked doubloons. A real run (no test options, so
  // it banks): the check moves it to leg 3 itself, as toLegEnd moves the clock.
  const { context, page } = await newPage(2, { width: 667, height: 375 });
  await page.goto(`${base}?seed=4242`);
  await page.evaluate(() => localStorage.clear());
  await setSail(page, { how: 'click' });
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await page.evaluate(() => { window.__game.sim.leg = window.__game.sim.data.run.legs; });
  await toLegEnd(page);
  await page.waitForFunction(() => window.__game.sim.phase === 'boss' && !document.getElementById('legend').hidden); // BOSS-26: its warning can flash by first
  ok((await page.textContent('#legendtitle')).includes('Fort Barnacle') && await sim(page, () => window.__game.sim.phase === 'boss' && !window.__game.sim.storm), 'leg 3 ends with Fort Barnacle, no storm');
  await sleep(300);
  ok(await page.isVisible('#bosshud'), 'the boss\'s hit points show in the HUD');
  // A screen over the sea hides the banner, and its clock waits (Petrel's slice playtest, note 7).
  await clearPicker(page);
  if (await sim(page, () => window.__game.flow.mode) === 'play' && await page.isVisible('#legend')) {
    await page.click('#pausebtn');
    await page.waitForSelector('#pause:not([hidden])');
    await sleep(100);
    const hid = await page.isHidden('#legend');
    await page.click('#continue');
    await sleep(100);
    ok(hid && await page.isVisible('#legend'), 'pause hides the banner, and it comes back after Continue');
  } else ok(false, 'the Fort Barnacle banner is up during play, to check it hides under pause');
  await clearPicker(page);
  await page.evaluate(async () => { const { bossIndex } = await import('./engine/sim.js'); const s = window.__game.sim; s.goldEarned = 100; s.foes.hp[bossIndex(s)] = 0; });
  await page.waitForSelector('#news:not([hidden])'); await sleep(400); await page.tap('#newslater'); // CAVE-20: this win opens the caves, and the card comes first
  await page.waitForSelector('#over:not([hidden])');
  const res = await page.evaluate(() => ({ title: document.getElementById('overtitle').textContent, rows: document.querySelectorAll('#overdmg tbody tr').length, seed: document.getElementById('overseed').textContent, coins: document.getElementById('overcoins').textContent, saved: JSON.parse(localStorage.getItem('broadside.save')) }));
  ok(res.title === 'Victory!' && res.rows >= 1 && res.seed.includes('4242'), `Victory: the results (${res.rows} weapon rows, ${res.seed})`);
  ok(res.saved && res.saved.doubloons === 15 && res.saved.version === 3 && res.coins.includes('+15'), `doubloons banked and saved: ${JSON.stringify(res.saved)}`);
  ok(await inside(page, 'over'), 'the results fit an iPhone SE');
  const ob = await buttonsOf(page, 'over');
  ok(ob.map(b => b.text).join() === 'Sail again,Shipyard' && ob.every(b => b.w >= 44 && b.h >= 44), 'results: Sail again and Shipyard, 44 px');
  await page.tap('#over [data-again]');
  ok((await page.textContent('#bank')).includes('15 doubloons'), 'the title screen shows the bank');
  await page.reload();
  ok((await page.textContent('#bank')).includes('15 doubloons'), 'and it is still there after a reload');
  ok(page.errors.length === 0, `boss and Victory: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  await context.close();
}
if (part('run')) {
  // The Shipyard from the title, by keyboard and by touch (META-3 to META-6).
  const { context, page } = await newPage(2, { width: 667, height: 375 });
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem('broadside.save', JSON.stringify({ version: 3, captainXp: 8830, doubloons: 250, ranks: { spareCharts: 99, bogus: -2 } })));
  await page.reload();
  const LOCK = 450, saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('broadside.save')));
  ok((await page.textContent('#bank')) === '250 doubloons banked', 'the title shows the bank');
  await page.focus('#title [data-yard]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#shipyard:not([hidden])');
  const b = await buttonsOf(page, 'shipyard');
  ok(b.length === 18 && b.every(x => x.w >= 44 && x.h >= 44), `the Shipyard: ${b.length} buttons all 44 px`);
  // META-9: every card can be swiped wholly into view, and everything outside the row is on screen.
  const cardsIn = await page.evaluate(() => {
    const row = document.getElementById('yardcards'), all = [...row.children], seen = all.map(c => {
      c.scrollIntoView({ inline: 'center', block: 'nearest' });
      const r = c.getBoundingClientRect(), q = c.querySelector('.buy').getBoundingClientRect(), w = row.getBoundingClientRect();
      return r.left >= w.left - 0.5 && r.right <= w.right + 0.5 && r.top >= 0 && q.bottom <= r.bottom && r.bottom <= innerHeight;
    });
    row.scrollLeft = 0;
    const rest = [...document.querySelectorAll('#shipyard header *, .yardfoot *')].filter(e => e.offsetParent && document.getElementById('shipyard').contains(e)).every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5; });
    return [seen.length, seen.every(Boolean), rest, row.scrollWidth > row.clientWidth];
  });
  ok(cardsIn.join() === '16,true,true,true', `META-9 the Shipyard's ${cardsIn[0]} cards swipe into view whole on an iPhone SE (${cardsIn.join()})`);
  ok(b.some(x => x.disabled && x.text === 'Max rank'), 'a rank over the max in the save counts as the max');
  ok(await page.evaluate(() => document.activeElement.classList.contains('buy')), 'the keyboard starts on a Buy button');
  // Opened again and tapped in one go, so that a busy computer can't let the 0.4 s run out first.
  const early = await page.evaluate(() => { document.getElementById('yardback').click(); document.querySelector('#title [data-yard]').click(); const buy = document.querySelector('#yardcards .upgrade .buy'), open = !document.getElementById('shipyard').hidden && !buy.disabled; buy.click(); return open; });
  ok(early && (await saved()).doubloons === 250, 'taps in the first 0.4 s buy nothing');
  await sleep(LOCK);
  await page.keyboard.press('Enter');
  ok((await saved()).doubloons === 210 && (await saved()).ranks.hullPlanks === 1, 'Enter buys Hull Planks and it is saved at once');
  await sleep(LOCK);
  await page.dispatchEvent('#yardcards .upgrade:nth-child(1) .buy', 'click'); await page.dispatchEvent('#yardcards .upgrade:nth-child(1) .buy', 'click');
  ok((await saved()).ranks.hullPlanks === 2, 'a double tap buys only once');
  await page.setViewportSize({ width: 375, height: 667 }); await sleep(200);
  await page.setViewportSize({ width: 667, height: 375 }); await sleep(LOCK);
  ok(await page.isVisible('#shipyard'), 'turning the phone comes back to the Shipyard');
  ok(!/refund/i.test(await page.textContent('#shipyard')), 'META-4 nothing on the Shipyard offers a refund');
  { // META-11: the Armoury's guns, in place of the cards.
    ok(await page.isHidden('#yardguns'), 'META-11 no Starting guns button without the Armoury');
    await page.evaluate(() => { const k = 'broadside.save', v = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify({ ...v, ranks: { ...v.ranks, armoury: 2 } })); });
    await page.tap('#yardback'); await page.waitForSelector('#title:not([hidden])'); await page.tap('#title [data-yard]'); await sleep(LOCK);
    await page.tap('#yardguns'); await sleep(LOCK); await page.tap('[data-gun="0:mortar"]'); await sleep(LOCK); await page.tap('[data-gun="1:parrot"]'); await sleep(LOCK);
    ok((await saved()).guns.join() === 'mortar,parrot' && (await page.textContent('#yardmsg')).includes('starts with Mortar level 3 and Parrot Familiar'), 'META-11 both guns are chosen, saved and named');
    const g = await buttonsOf(page, 'shipyard'), fits = await page.$$eval('#gunpick .swatch', all => all.every(e => e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().right <= innerWidth && e.getBoundingClientRect().bottom <= innerHeight));
    ok(g.length === 25 && g.every(x => x.w >= 44 && x.h >= 44) && fits, `META-11 its ${g.length} buttons are at least 44 px and fit an iPhone SE`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, 'guns.png') });
    await page.tap('#yardguns'); ok(await page.isVisible('#yardcards'), 'and back to the upgrades');
  }
  await page.tap('#yardback');
  await page.waitForSelector('#title:not([hidden])', { timeout: 2000 }).catch(() => {});
  ok(await page.isVisible('#title') && (await page.textContent('#bank')) === '150 doubloons banked', 'Back to the title, with the new bank');
  ok(page.errors.length === 0, `Shipyard: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  await context.close();
}
if (part('run')) {
  // The autopilot plays a whole run in the browser: storm, port and boss (fast-forwarded with the bot).
  // It is a test run (?auto=1&god=1): nothing is banked.
  const { context, page } = await newPage(2);
  await page.goto(`${base}?seed=1000&auto=1&god=1`);
  await page.evaluate(() => localStorage.setItem('broadside.save', JSON.stringify({ version: 3, doubloons: 7, ranks: {} })));
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  let ports = 0;
  for (let k = 0; k < 80 && !(await page.isVisible('#over')); k++) {
    await fastForward(page, 60 * 60);
    ports = await sim(page, () => window.__game.sim.ports);
    await sleep(150);
  }
  ok(await page.isVisible('#over') && ports === 2, `the autopilot plays a whole run in the browser (${ports} ports, ${await page.textContent('#overtitle')})`);
  const tr = await page.evaluate(() => ({ coins: document.getElementById('overcoins').textContent, saved: JSON.parse(localStorage.getItem('broadside.save')) }));
  ok(tr.coins.includes('test run, not banked') && tr.saved.doubloons === 7, `a test run banks nothing: "${tr.coins}", save ${JSON.stringify(tr.saved)}`);
  ok(page.errors.length === 0, `autopilot run: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  await context.close();
}

// --- Each leg's own colours (RUN-11) --------------------------------------
let sunnyHud = '';
if (part('seas')) for (const [leg, palette] of [[1, 'sunny'], [2, 'moonlit'], [3, 'dusk']]) {
  const { context, page } = await newPage(2);
  await page.goto(`${base}?leg=${leg}&auto=1&god=1&seed=1000`);
  await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.renderer.info.ready);
  await sim(page, () => { const r = window.__game.renderer; r.later = r.prepareWater; r.prepareWater = () => true; }); // the detailed waves (SEA-1) have shades in between: not until the look is over
  const late0 = await sim(page, () => window.__game.renderer.info.painted);
  await fastForward(page, 26 * 60); // leg 1 starts slowly: long enough for a few foes
  const foes = await sim(page, () => window.__game.sim.foes.n), look = await seaLook(page, true);
  await sim(page, () => { const r = window.__game.renderer; r.prepareWater = r.later; });
  ok(look.palette === palette && look.info.palette === palette && foes > 3, `RUN-11 ?leg=${leg} is ${palette} (water ${look.water}, ${foes} foes)`);
  ok(look.strange === 0, `RUN-11 leg ${leg}: every pixel of the sea and what's on it is a ${palette} colour, or the ship's or a gem's own (${look.strange} are not)`);
  const own = await foeLook(page), wrong = Math.max(...Object.keys(own).filter(k => k !== palette).map(k => own[k]));
  ok(own[palette] > 0.95 && wrong < 0.5, `LOOK-6 RUN-11 leg ${leg}: an enemy's picture is in the ${palette} colours (${Math.round(own[palette] * 100)}%, at most ${Math.round(wrong * 100)}% in another's)`);
  for (const land of [{ kind: 'rocks', r: 12 }, { kind: 'island', r: 24 }, { kind: 'island', r: 40 }]) {
    const has = await foeLook(page, land), other = Math.max(...Object.keys(has).filter(k => k !== palette).map(k => has[k]));
    ok(has[palette] > 0.9 && other < 0.6, `LOOK-8 RUN-11 leg ${leg}: ${land.kind} of ${land.r} px in the ${palette} colours (${Math.round(has[palette] * 100)}%, at most ${Math.round(other * 100)}% in another's)`);
  }
  const hudCss = await page.evaluate(() => ['hull', 'gold', 'pausebtn'].map(id => getComputedStyle(document.getElementById(id))).map(c => c.color + c.backgroundImage + c.backgroundColor).join());
  ok(leg === 1 ? !!(sunnyHud = hudCss) : hudCss === sunnyHud, `RUN-11 leg ${leg}: the HUD's colours are the sunny ones`);
  await sailTo(page, leg, 200);
  await sleep(1500);
  const late = await sim(page, () => window.__game.renderer.info.painted) - late0;
  ok(late === 0, `RUN-11 leg ${leg}: nothing is painted late, in play (${late} sprites)`);
  ok(page.errors.length === 0, `leg ${leg} colours: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  await context.close();
}

// SAFE-6: files cut off while the game opens, as when the offline copy takes over halfway.
if (part('open')) for (const file of ['js/render.js', 'js/main.js', 'styles.css']) for (const times of [1, 2, 99]) {
  const alone = await browser.newContext({ viewport: { width: 667, height: 375 }, serviceWorkers: 'block' }), page = await alone.newPage(); let cut = 0, opened = 0;
  await page.route(`**/${file}`, r => (cut < times ? (cut++, r.abort()) : r.continue())); page.on('request', r => { if (r.isNavigationRequest()) opened++; });
  await page.goto(base, { waitUntil: 'commit' });
  if (times < 99) {
    await page.waitForFunction(n => window.__game && performance.getEntriesByType('navigation')[0].type === 'reload' && document.styleSheets.length > 0 && n, 1, { timeout: 20000 }).catch(() => {}); await sleep(1000);
    ok(opened === times + 1 && await page.evaluate(() => !!window.__game && sessionStorage.getItem('broadside.stuck') === '0' && getComputedStyle(document.querySelector('.screen')).position === 'fixed') && await page.isHidden('#stuck'), `SAFE-6 ${file} cut off ${times === 1 ? 'once' : 'twice'}: the game starts by itself, opened ${opened} times`);
  } else {
    await page.waitForSelector('#stuck', { state: 'visible', timeout: 20000 }).catch(() => {}); await sleep(1500); const b = await page.locator('#stuck button').boundingBox();
    ok(opened === 3 && b && b.height >= 44 && b.x >= 0 && b.x + b.width <= 667, `SAFE-6 ${file} always cut off: opened ${opened} times, then "Try again" shows`);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `stuck-${file.replace(/\W/g, '-')}.png`) });
    cut = -1e9; await page.unroute(`**/${file}`); await page.click('#stuck button', { timeout: 3000 }).catch(() => {});
    ok(await page.waitForFunction(() => window.__game, null, { timeout: 15000 }).then(() => true, () => false) && await page.isHidden('#stuck'), `SAFE-6 ${file}: "Try again" starts the game`);
  }
  await alone.close();
}

// SAFE-6 with ACCT-8: the styles are cut off while a sign-in comes back from Google: the page that starts for good finishes it.
if (part('open')) {
  const alone = await browser.newContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block' }), page = await alone.newPage(), opened = [], calls = []; let cut = 0;
  await page.goto(base); await page.waitForFunction(() => window.__game); await page.evaluate(() => localStorage.setItem('broadside.google', JSON.stringify({ why: 'in', session: 's', state: 'abc', at: Date.now() })));
  await alone.route(/googleapis/, r => { calls.push(opened.length); r.abort().catch(() => {}); });
  await page.route('**/styles.css', async r => { if (cut++) return r.continue(); await sleep(1500); r.abort(); });
  page.on('request', r => { if (r.isNavigationRequest()) opened.push(new URL(r.url()).search); });
  await page.goto(`${base}?state=abc&code=xyz`, { waitUntil: 'commit' }); await page.waitForFunction(() => window.__game && window.__game.flow.mode === 'account', null, { timeout: 15000 }).catch(() => {}); await sleep(500);
  ok(opened.length === 2 && opened.every(q => q === '?state=abc&code=xyz') && calls.length > 0 && calls.every(n => n === 2) && await page.evaluate(() => window.__game.flow.mode === 'account' && !location.search), `SAFE-6 ACCT-8 styles cut off on the way back from Google: opened ${opened.join(' then ')}, and the last one signs in`);
  await alone.close();
}
// SAFE-6: a file that is cut off only after the button showed.
if (part('open')) {
  const alone = await browser.newContext({ serviceWorkers: 'block' }), page = await alone.newPage(); let opened = 0, cut = 0;
  page.on('request', r => { if (r.isNavigationRequest()) opened++; }); await page.route('**/js/render.js', async r => { if (cut++) return r.continue(); await sleep(16500); r.abort().catch(() => {}); });
  await page.goto(base, { waitUntil: 'commit' }); await sleep(15800); const shown = await page.isVisible('#stuck'); await sleep(3000);
  ok(shown && opened === 1 && await page.isVisible('#stuck'), `SAFE-6 cut off after the button showed: opened ${opened} time, and the button stays`); await alone.close();
}
// SAFE-6 with SAFE-1, with the real service worker: a run's version that was opened once without starting is cut off twice more, and is still the one that opens.
if (part('open')) {
  const alone = await browser.newContext(), page = await alone.newPage(), titles = []; let cut = 0;
  await page.goto(base); await page.waitForFunction(() => window.__game && navigator.serviceWorker.controller);
  await page.goto(`${base}version.js`); await page.evaluate(async () => {
    const now = (await caches.keys()).find(k => k.startsWith('broadside-')), a = await caches.open(now), old = await caches.open('broadside-1.0.0'), hold = await caches.open('hold-broadside');
    for (const k of await a.keys()) if (!k.url.endsWith('/js/render.js')) await old.put(k, await a.match(k)); // this one has to come over the line, where it can be cut off
    const at = new URL('./', location).href, html = await (await old.match(at)).text(); await old.put(at, new Response(html.replace('<title>Broadside', '<title>The run'), { headers: { 'content-type': 'text/html' } }));
    await hold.put('./held', new Response('1.0.0')); await hold.put('./tries', new Response('1'));
  });
  await alone.route('**/js/render.js', r => (cut++ < 2 ? r.abort() : r.continue())); page.on('domcontentloaded', async () => titles.push(await page.title().catch(() => '?')));
  await page.goto(base); await page.waitForFunction(() => window.__game, null, { timeout: 15000 }).catch(() => {}); await sleep(500);
  ok(titles.join() === 'The run,The run,The run', `SAFE-6 SAFE-1 the page's own reloads don't let a run's version go: opened ${titles.join(', ')}`); await alone.close();
}

// SAFE-6, with the real service worker: the browser's cache stops answering. Without the time limit the page stays blank for good, with no button.
if (part('open')) {
  const alone = await browser.newContext(), page = await alone.newPage(); await page.goto(base); await page.waitForFunction(() => window.__game && navigator.serviceWorker.controller);
  await alone.serviceWorkers()[0].evaluate(() => { CacheStorage.prototype.match = () => new Promise(() => {}); }); const t0 = Date.now();
  const up = await page.goto(base, { timeout: 20000 }).then(() => page.waitForFunction(() => window.__game, null, { timeout: 15000 })).then(() => true, () => false), took = Date.now() - t0;
  ok(up && took > 3000 && took < 12000 && await page.isHidden('#stuck'), `SAFE-6 the phone's cache stops answering: the game opens from the internet, after ${took} ms`); await alone.close();
}

// LOOK-6, LOOK-7: without the enemies' sheet or the ships' file, or with one that never comes, the game starts with the older drawings.
if (part('seas')) for (const what of ['foes.png', 'ships.bin', 'people.png', 'bits.png', 'menu.png']) for (const how of ['missing', 'never']) {
  const alone = await browser.newContext({ viewport: { width: 852, height: 393 }, serviceWorkers: 'block' }), page = await alone.newPage(), wrong = []; page.on('pageerror', e => wrong.push(String(e)));
  await page.route(`**/art/${what}`, r => (how === 'missing' ? r.fulfill({ status: 404, body: '' }) : new Promise(() => {})));
  await page.goto(`${base}?leg=1&god=1&seed=1000`, { waitUntil: 'commit' }); const t0 = Date.now(), up = await page.waitForFunction(() => window.__game, null, { timeout: 20000 }).then(() => true, () => false);
  const took = Date.now() - t0, old = up && await page.evaluate(async what => { const { foeSprite } = await import('./js/foe-pics.js'), E = await import('./art/sprites/enemies.js'); if (what === 'foes.png') return foeSprite('shark') === E.shark; if (what === 'bits.png') { const A = await import('./js/sea-art.js'); return A.TILES.seaweed === (await import('./art/sprites/tiles.js')).seaweed && A.PICKUPS.chest === (await import('./art/sprites/pickups.js')).chest; } if (what === 'menu.png') { const m = await import('./js/menu-art.js'), F = await import('./art/sprites/flags.js'); return !Object.keys(m.FINE).length && m.FLAG_ART.skull === F.skull; } if (what === 'people.png') return (await import('./js/foot-art.js')).FOOT.pirateSouth === (await import('./art/sprites/foot.js')).pirateSouth; const { shipArt } = await import('./js/ship-pics.js'); return !shipArt('sloop') && !shipArt('galleon'); }, what);
  ok(up && old && took < 12000 && !wrong.length, `${{ 'foes.png': 'LOOK-6', 'ships.bin': 'LOOK-7', 'bits.png': 'LOOK-10 LOOK-11', 'menu.png': 'LOOK-12' }[what] || 'LOOK-9'} ${what} ${how === 'missing' ? 'is missing' : 'never comes'}: the game starts in ${took} ms, with the older drawings ${wrong.join(' | ')}`); await alone.close();
}

// The ship and the gems, pixel for pixel the same on every leg (RUN-11): stopped, on a clear sea.
if (part('seas')) {
  const seen = [];
  for (const leg of [1, 2, 3]) {
    const { context, page } = await newPage(2);
    await page.goto(`${base}?leg=${leg}&god=1&seed=1000`);
    await setSail(page, { how: 'click' });
    await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.renderer.info.ready);
    const got = await page.evaluate(async () => {
      const { PALETTES, LEGEND } = await import('./art/palettes.js');
      const s = window.__game.sim, G = s.data.gems.value, ink = [];
      const clear = () => { for (const k of ['foes', 'crates', 'shots', 'foeShots', 'coins', 'gems', 'packs']) s[k].n = 0; };
      s.waves = false; s.data = structuredClone(s.data); s.data.flotsam.everySec = 1e6; s.data.terrain.enabled = false;
      clear(); await new Promise(r => setTimeout(r, 1500)); clear(); // smoke and splashes are over
      const at = [[-120, 30], [-100, 30], [-80, 30]]; // out of the ship's reach
      at.forEach(([x, y], i) => { s.gems.x[i] = s.ship.x + x; s.gems.y[i] = s.ship.y + y; s.gems.val[i] = [G.small, G.medium, G.large][i]; });
      s.gems.n = 3;
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (c, ...a) { if (c.width <= 128 && c.height <= 128) ink.push(c); return draw.call(this, c, ...a); };
      await new Promise(r => setTimeout(r, 1200));
      CanvasRenderingContext2D.prototype.drawImage = draw;
      const hex = d => '#' + [d[0], d[1], d[2]].map(x => x.toString(16).padStart(2, '0')).join('');
      const colours = new Set(); // a canvas of no size is an icon's, freed once drawn (icons.js): not the sea's
      for (const c of new Set(ink)) { if (!c.width) continue; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 255) colours.add(hex(d.subarray(i, i + 3))); }
      const { COLORS } = await import('./art/ships.js'), sunny = new Set([...PALETTES.sunny.colors, ...COLORS.map(hex)]);
      const { dressShip } = await import('./js/ship-sprites.js'), { PICKUPS: P } = await import('./js/sea-art.js');
      for (const s of [P.gemSmall, P.gemMedium, P.gemLarge]) for (const f of s.frames) for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) { const o = (y * f.sw + x) * 4; if (f.data[o + 3]) sunny.add(hex(f.data.subarray(o, o + 3))); } // LOOK-11: their pictures' own colours
      const sizes = new Set(ink.map(c => `${c.width}x${c.height}`)), g = window.__game; // each of the four must be there
      const there = [dressShip(g.sim.hull, g.save.paint).frames.flat(), ...['gemSmall', 'gemMedium', 'gemLarge'].map(n => [P[n]])].filter(l => l.some(p => sizes.has(`${p.w}x${p.h}`))).length;
      return { drawn: new Set(ink).size, there, off: [...colours].filter(x => !sunny.has(x)).length, colours: [...colours].sort().join() };
    });
    seen.push(got);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `steady-leg${leg}.png`) });
    ok(got.there === 4 && got.off === 0, `RUN-11 leg ${leg}: the ship and the three gems are in their sunny colours (${got.there} of 4 there, ${got.drawn} pictures, ${got.off} colours off)`);
    await context.close();
  }
  ok(seen.every(x => x.colours === seen[0].colours), 'RUN-11 the ship and the gems have the same colours on all three legs');
}

// A first frame stamped earlier than the page's own clock (browsers do that) must not run the
// pictures backwards: an island in view from the start used to throw then.
if (part('seas')) {
  const { context, page } = await newPage(2);
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    let n = 0;
    window.requestAnimationFrame = f => raf(t => f(n++ === 0 ? t - 60 : t));
  });
  await page.goto(`${base}?leg=2&auto=1&god=1&seed=1000`);
  await sleep(500);
  const inView = await sim(page, () => window.__game.sim.terrain.all.some(t => t.kind === 'island' && Math.abs(t.x) < 200 && Math.abs(t.y) < 130));
  ok(inView && page.errors.length === 0, `an early first frame draws an island without errors${page.errors.length ? ': ' + page.errors[0] : inView ? '' : ' (no island in view: pick another seed)'}`);
  await context.close();
}

// Seaweed, rocks and islands (TERR rules): really drawn, on every leg, with nothing painted late.
if (part('seas')) for (const leg of [1, 2, 3]) {
  const { context, page } = await newPage(2);
  await page.goto(`${base}?leg=${leg}&god=1&seed=1000`);
  await setSail(page, { how: 'click' });
  await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.renderer.info.ready);
  for (const kind of ['seaweed', 'rocks', 'island']) {
    const got = await page.evaluate(async kind => {
      const s = window.__game.sim;
      const { refreshTerrain } = await import('./engine/terrain.js');
      const { layout } = await import('./js/terrain-art.js');
      s.waves = false;
      // Sail on, a square at a time, until there is one of this kind; then stop beside it.
      let t;
      for (let k = 0; k < 200 && !(t = s.terrain.all.find(f => f.kind === kind)); k++) { s.ship.x += s.data.terrain.cellPx; refreshTerrain(s); }
      s.foes.n = 0; s.ship.vx = s.ship.vy = 0; s.ship.x = t.x - t.r - 40; s.ship.y = t.y + 10;
      await new Promise(r => setTimeout(r, 1200)); // the camera is there
      s.foes.n = 0;
      const seen = []; let wide = 0;
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (c, ...a) { if (a.length === 2) { seen.push(`${c.width}x${c.height}`); wide++; } return draw.call(this, c, ...a); };
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      CanvasRenderingContext2D.prototype.drawImage = draw;
      const want = layout(t).map(q => `${q.spr.w}x${q.spr.h}`), had = {};
      for (const k of seen) had[k] = (had[k] || 0) + 1;
      const need = {}; for (const k of want) need[k] = (need[k] || 0) + 1;
      return { pieces: want.length, wide, missing: Object.keys(need).filter(k => (had[k] || 0) < need[k]) };
    }, kind);
    if (shotsDir) await page.screenshot({ path: join(shotsDir, `terrain-leg${leg}-${kind}.png`) });
    ok(got.pieces > 0 && got.missing.length === 0, `TERR-7 leg ${leg}: ${kind} is drawn beside the ship (${got.pieces} pieces${got.missing.length ? `; missing ${got.missing}` : ''})`);
  }
  await context.close();
}

// --- Each new weapon ---------------------------------------------------------
if (part('weapons')) await checkWeapons({ browser, base, ok, shotsDir });
if (part('ships')) await checkShips({ browser, base, ok, shotsDir });
if (part('games')) { await checkGames({ browser, base, ok, shotsDir }); await checkCaptains({ browser, base, ok, shotsDir }); }
if (part('boss')) await checkBoss({ browser, base, ok, shotsDir });
if (part('admiral')) await checkAdmiral({ browser, base, ok, shotsDir });
if (part('cave')) { await checkCave({ browser, base, ok, shotsDir }); await checkEven({ browser, base, ok, where: 'cave' }); }
if (part('island')) { await checkIsland({ browser, base, ok, shotsDir }); await checkSigns({ browser, base, ok, shotsDir, where: 'island' }); await checkEven({ browser, base, ok, where: 'island' }); }
if (part('port')) { await checkPort({ browser, base, ok, shotsDir }); await checkSigns({ browser, base, ok, shotsDir, where: 'port' }); await checkEven({ browser, base, ok, where: 'port' }); }
if (part('full')) await checkFull({ browser, base, ok, shotsDir });
if (part('motion')) await checkMotion({ browser, base, ok, shotsDir });
if (part('account')) await checkAccount({ browser, base, ok, shotsDir });
if (part('google')) await checkAccount({ browser, base, ok, shotsDir, google: true });
// Newer versions: the button, the choices and broken downloads (SAFE-7 to SAFE-10).
if (part('update')) await checkUpdate({ browser, ok, shotsDir });
if (part('gamepad')) await checkGamepad({ browser, base, ok, shotsDir });
if (part('sound')) await checkSound({ browser, base, ok, shotsDir });
if (part('strikers')) await checkStrikers({ browser, base, ok, shotsDir });

// Screenshots of legs 2 and 3 (iPhone 15 size), sailed there from leg 1 so the ship is as strong as it would be.
if (shotsDir && part('misc')) {
  const { context, page } = await newPage(2, { width: 852, height: 393 });
  for (const [name, leg, sec] of [['leg2-play', 2, 165], ['leg2-shoal', 2, 197.5], ['leg2-storm', 2, 270.2], ['leg3-play', 3, 140], ['leg3-fleet', 3, 152.5], ['leg3-boss', 3, 281]]) {
    const wall = name === 'leg2-storm'; // no autopilot here: the ship lies still until the storm wall is close
    await page.goto(`${base}?god=1&seed=1000${wall ? '' : '&auto=1'}`);
    if (wall) await setSail(page, { how: 'click' });
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
    await sailTo(page, leg, sec);
    await sleep(500);
    if (wall) for (let k = 0; k < 12; k++) { await sleep(400); await clearPicker(page); }
    await page.screenshot({ path: join(shotsDir, `${name}.png`) });
  }
  ok(page.errors.length === 0, 'leg 2 and 3 screenshots: no page errors');
  await context.close();
}

// --- Offline check -------------------------------------------------------
if (part('misc')) {
  const { context, page } = await newPage(2);
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by the service worker
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('#title:not([hidden])', { timeout: 5000 }).catch(() => {});
  const shown = await page.isVisible('#title');
  if (shown) await setSail(page, { how: 'click' });
  await sleep(1500);
  const ticks = await sim(page, () => window.__game && window.__game.sim.tick).catch(() => 0);
  ok(shown && ticks > 30, `plays offline after the first visit (${ticks} ticks)`);
  ok(page.errors.length === 0, `offline: no page errors${page.errors.length ? ': ' + page.errors.join(' | ') : ''}`);
  await context.close();
}

// --- The ten Content cards (GUN-11 to GUN-17, CREW-6 to CREW-9) on every screen that shows cards, smallest phone and iPhone 15 ---
if (part('misc')) for (const size of [{ width: 667, height: 375 }, { width: 852, height: 393 }]) {
  const { context, page } = await newPage(2, size);
  await page.goto(`${base}?god=1&seed=1000`);
  await setSail(page, { how: 'click' });
  await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.sim.tick > 5);
  await page.evaluate(() => { const s = window.__game.sim; s.waves = false; s.foes.n = 0; s.ship.xpNext = 1e9; }); // no level-up of its own in the way
  const W = ['swivelGun', 'grapeshot', 'chainShot', 'harpoonLine', 'boardingCrew', 'signalFlares'], C = ['spyglass', 'ironFigurehead', 'quartermaster', 'shipsCat'];
  const items = [...W.map(id => ({ kind: 'newWeapon', id, level: 1 })), ...C.map(id => ({ kind: 'newCrew', id, level: 1 })), { kind: 'weaponLevel', id: 'boardingCrew', level: 4 }, { kind: 'weaponLevel', id: 'harpoonLine', level: 6 }].map((x, i) => (i % 4 ? { ...x, tier: i % 4 } : x)); // RAR-8: each tier in turn
  // Every card: words and an icon, and nothing sticking out of it.
  const cardsFit = sel => page.$$eval(sel, els => els.filter(e => e.offsetParent).map(e => {
    const r = e.getBoundingClientRect(), c = e.querySelector('canvas'), px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const good = [...e.querySelectorAll('b, i, .what, .form, #chestwhat, canvas, button')].filter(x => x.offsetParent || !x.matches('.form')).every(x => { const q = x.getBoundingClientRect(); return x.scrollWidth <= x.clientWidth + 1 || getComputedStyle(x).display === 'inline' ? q.left >= r.left - 0.5 && q.right <= r.right + 0.5 && q.top >= r.top - 0.5 && q.bottom <= r.bottom + 0.5 : false; });
    return good && e.querySelector('b').textContent.length > 3 && e.querySelector('.what, #chestwhat').textContent.length > 5 && px.some(v => v > 0);
  }));
  // RAR-8: the tier's word shows, in the card's corner, on none of its other words and off its picture.
  const tiersClear = sel => page.$$eval(sel, els => els.filter(e => e.offsetParent).map(e => {
    const t = e.querySelector('.tier'), q = t && t.getBoundingClientRect(), r = e.getBoundingClientRect(); if (!t || !t.textContent) return 'no word';
    if (q.left < r.left || q.right > r.right || q.top < r.top) return 'sticks out';
    const hit = [...e.querySelectorAll('b, i, .what, canvas, .key, button')].find(x => { const o = x.getBoundingClientRect(); return o.width && o.left < q.right && o.right > q.left && o.top < q.bottom && o.bottom > q.top; });
    return hit ? `${t.textContent} on ${hit.tagName} of ${e.querySelector('b').textContent}` : '';
  }));
  const good = { picker: 0, chest: 0, shop: 0, wheel: 0 };
  const tally = async (key, id, sel, n) => { const f = await cardsFit(sel), t = await tiersClear(sel); if (t.some(Boolean)) f.push(...t); if (f.length === n && f.every(Boolean) && await inside(page, id)) good[key] += n; else console.log(`     ${key}: ${JSON.stringify(f)}`); };
  const pic = async name => { if (shotsDir) await page.screenshot({ path: join(shotsDir, `cards-${name}-${size.width}.png`) }); };
  for (let k = 0; k < items.length; k += 3) {
    await page.evaluate(cards => { const s = window.__game.sim; s.pendingLevels = 1; s.picker = { id: ++s.pickers, cards }; s.mode = 'levelUp'; }, items.slice(k, k + 3));
    await page.waitForSelector('#levelup:not([hidden])');
    await tally('picker', 'levelup', '#levelup .card', 3);
    if (k === 3) await pic('picker');
    await clearPicker(page);
  }
  // CURSE-2: the cursed cards, on the level-up picker only.
  good.cursed = 0; const curses = Object.keys(await sim(page, () => window.__game.sim.data.curses.items)).map(id => ({ kind: 'cursed', id }));
  for (let k = 0; k < curses.length; k += 3) {
    await page.evaluate(cards => { const s = window.__game.sim; s.pendingLevels = 1; s.picker = { id: ++s.pickers, cards }; s.mode = 'levelUp'; }, curses.slice(k, k + 3));
    await page.waitForSelector('#levelup:not([hidden])');
    await tally('cursed', 'levelup', '#levelup .card', 3);
    await pic(`cursed${k}`);
    await clearPicker(page);
  }
  ok(good.cursed === 6, `CURSE-2 the six cursed cards show both sides and fit at ${size.width} × ${size.height}`); delete good.cursed;
  // CURSE-9: the pause screen lists the cursed items aboard, with both sides; with none, nothing.
  for (const ids of [[], ['sirensLantern', 'widowsPowder']]) {
    await page.evaluate(x => { window.__game.sim.curses = x; }, ids);
    await page.tap('#pausebtn'); await page.waitForSelector('#pause:not([hidden])');
    const text = await page.textContent('#curselist'), names = await sim(page, () => window.__game.sim.curses.map(id => window.__game.sim.data.curses.items[id].name));
    ok(names.length === ids.length && names.every(n => text.includes(n)) && (ids.length > 0 || text === '') && await inside(page, 'pause'), `CURSE-9 pause with ${ids.length} cursed items aboard lists them and fits at ${size.width} × ${size.height}`);
    if (ids.length) await pic('pause-cursed');
    await page.tap('#continue'); await page.waitForSelector('#pause', { state: 'hidden' });
  }
  await page.evaluate(() => { window.__game.sim.curses = []; });
  for (const item of items) {
    await page.evaluate(x => { const s = window.__game.sim; s.reveals.push({ id: ++s.chestsOpened, kind: 'upgrade', item: x }); s.mode = 'chest'; }, item);
    await page.waitForSelector('#chest:not([hidden])');
    await tally('chest', 'chest', '#chest .prize', 1);
    await page.tap('#chestgo');
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
  }
  // The chest screen for every evolution (EVO-5 to EVO-14): the longest words of all.
  const recipes = await sim(page, () => [...window.__game.sim.data.evo.recipes, ...window.__game.sim.data.evo.unions]); // UNI-3
  let evos = 0;
  for (const r of recipes) {
    await page.evaluate(x => { const s = window.__game.sim; s.reveals.push({ id: ++s.chestsOpened, kind: 'evolution', from: x.weapon, crew: x.crew, with: x.with, becomes: x.becomes }); s.mode = 'chest'; }, r);
    await page.waitForSelector('#chest:not([hidden])');
    const f = await cardsFit('#chest .prize');
    if (f.length === 1 && f[0] && await inside(page, 'chest') && (await page.textContent('#chesthead')) === (r.with ? 'Union!' : 'Evolution!')) evos++; else console.log(`     chest: ${r.becomes} ${JSON.stringify(f)}`);
    if (r.becomes === 'boardingParty') await pic('evolution');
    await page.tap('#chestgo');
    await page.waitForFunction(() => window.__game.flow.mode === 'play');
  }
  ok(evos === recipes.length, `the chest shows all ${recipes.length} evolutions with their words and icons, and they fit at ${size.width} × ${size.height}`);
  await page.evaluate(() => { const s = window.__game.sim; s.ship.gold = 500; s.toPort = true; });
  await openPortList(page);
  for (let k = 0; k < items.length; k += 4) {
    await page.evaluate(offers => { window.__game.sim.shop.offers = offers; }, items.slice(k, k + 4));
    await page.tap('#shipwright');
    await page.waitForSelector('#shop:not([hidden])');
    await tally('shop', 'shop', '#offers .offer', 4);
    if (k === 0) await pic('shop');
    await page.tap('#shopback');
  }
  for (let k = 0; k < items.length; k += 3) {
    await page.evaluate(cards => { window.__game.sim.tavern.picker = { cards }; }, items.slice(k, k + 3));
    await page.tap('#tavern');
    await page.waitForSelector('#wheelpick:not([hidden])');
    await tally('wheel', 'wheelpick', '#wheelpickcards .card', 3);
    await page.evaluate(() => { window.__game.sim.tavern.picker = null; window.__game.flow.mode = 'port'; });
    await page.waitForSelector('#port:not([hidden])');
  }
  ok(Object.values(good).every(n => n === items.length) && page.errors.length === 0, `the ten new cards show their words and icons and fit at ${size.width} × ${size.height}: ${JSON.stringify(good)}`);
  await context.close();
}

// --- EVO-16: the shop with a final form named on all four offers: every button whole on the smallest phones ---
if (part('misc')) for (const size of [{ width: 568, height: 320 }, { width: 667, height: 300 }, { width: 667, height: 341 }]) {
  const { context, page } = await newPage(2, size);
  await page.goto(`${base}?god=1&seed=9`); await setSail(page, { how: 'click' }); await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await page.evaluate(() => { const s = window.__game.sim; s.ship.gold = 500; s.toPort = true; }); await openPortList(page);
  await page.evaluate(() => { const s = window.__game.sim, o = s.shop.offers[0], of = i => (o.item ? { ...o, item: i } : { ...o, ...i }); s.shop.offers = [{ kind: 'weaponLevel', id: 'deckCannons', level: 6, tier: 1 }, { kind: 'newWeapon', id: 'powderKegs', tier: 1 }, { kind: 'newCrew', id: 'masterGunner', level: 1, tier: 2 }, { kind: 'newWeapon', id: 'harpoonLine', tier: 0 }].map(of); });
  await page.tap('#shipwright'); await page.waitForSelector('#shop:not([hidden])');
  const r = await page.evaluate(() => ({ lines: [...document.querySelectorAll('#offers .form')].filter(e => e.offsetParent && e.textContent).length,
    off: [...document.querySelectorAll('#shop h2, #shop p, #shop .form, #shop button')].filter(e => { const b = e.getBoundingClientRect(); return b.top < 0 || b.left < 0 || b.bottom > innerHeight || b.right > innerWidth || (e.tagName === 'BUTTON' && b.height < 43.9) || e.scrollWidth > e.clientWidth + 1; }).map(e => e.textContent) }));
  ok(r.lines === 4 && !r.off.length, `EVO-16 the shop fits with four final forms, Back to port and all, at ${size.width} × ${size.height}${r.off.length ? `: ${r.off.join('; ')}` : ''}`);
  if (shotsDir) await page.screenshot({ path: join(shotsDir, `shop-forms-${size.width}.png`) });
  await context.close();
}

// --- The results with a full ship: 6 weapons and 2 evolutions' rows, and the most there can be (6 that all evolved, 12 rows, and the Galleon's 7, 14 rows), on the smallest phone ---
if (part('misc')) for (const want of [8, 12, 14]) {
  const { context, page } = await newPage(2, { width: 667, height: 375 });
  await page.goto(`${base}?god=1&weapon=${want === 8 ? 'deckCannons:6,powderKegs:6,mortar,chainShot,grapeshot,swivelGun' : 'deckCannons:6,powderKegs:6,harpoonLine:6,chainShot:6,boardingCrew:6,signalFlares:6'}${want === 14 ? ',grapeshot:6&hull=galleon' : ''}`);
  await setSail(page, { how: 'click' });
  await page.waitForFunction(() => window.__game.flow.mode === 'play' && window.__game.sim.tick > 10);
  await page.evaluate(async n => {
    const { recomputeStats } = await import('./engine/sim.js');
    const s = window.__game.sim;
    s.weapons = s.weapons.map((w, k) => (k < n ? { id: s.data.evo.recipes.find(r => r.weapon === w.id).becomes, from: w.id } : w));
    recomputeStats(s);
    s.dmgTotal.fill(123456);
  }, want - (want === 14 ? 7 : 6));
  await sleep(300);
  await page.evaluate(() => { const s = window.__game.sim; s.god = false; s.ship.hull = 0; });
  await page.waitForSelector('#over:not([hidden])');
  const rows = await page.$$eval('#overdmg tbody tr', r => r.length);
  ok(rows === want && await inside(page, 'over'), `the results fit an iPhone SE with ${rows} weapon rows`);
  if (shotsDir) await page.screenshot({ path: join(shotsDir, `results-full-${want}.png`) });
  await context.close();
}

if (part('misc')) await checkResults({ browser, base, ok, shotsDir });

// --- Frames per second with a crowd -------------------------------------
// The later rows carry all six new weapons at level 8 (GUN-12 to GUN-17), then six evolved ones.
const SIX = ['swivelGun', 'grapeshot', 'chainShot', 'harpoonLine', 'boardingCrew', 'signalFlares'].map(id => `${id}:8`).join();
const EVOLVED = 'starfall,mastBreaker,scrapStorm,tideTakerLine,boardingParty,stormParrot';
if (part('fps')) for (const [target, leg, sea, weapons] of [[300, 1, 'sunny'], [600, 1, 'sunny'], [300, 2, 'moonlit'], [600, 2, 'moonlit'], [600, 3, 'dusk'], [240, 3, 'dusk', SIX], [600, 3, 'dusk', SIX], [240, 3, 'dusk', EVOLVED], [600, 3, 'dusk', EVOLVED]]) {
  const { context, page } = await newPage(3);
  await page.goto(`${base}?target=${target}&leg=${leg}&god=1&auto=1&debug=1${weapons ? `&weapon=${weapons}` : ''}`);
  await page.waitForFunction(() => window.__game.flow.mode === 'play');
  await sleep(3000);
  const samples = [];
  for (let k = 0; k < 6; k++) { await sleep(1000); samples.push(await sim(page, () => ({ ...window.__game.stats, foes: window.__game.sim.foes.n }))); }
  const avg = key => samples.reduce((a, s) => a + s[key], 0) / samples.length;
  console.log(`fps  ${target} foes (alive ${Math.round(avg('foes'))}), ${sea} sea${weapons === SIX ? ', all six new weapons at level 8' : weapons ? ', six evolved weapons' : ''}, iPhone size at 3x: ${avg('fps').toFixed(1)} fps average, lowest ${Math.min(...samples.map(s => s.fps))}; sim ${avg('simMs').toFixed(2)} ms, draw ${avg('drawMs').toFixed(2)} ms a frame`);
  ok(await sim(page, () => window.__game.renderer.info.palette) === sea && page.errors.length === 0, `${target} foes on the ${sea} sea: no page errors`);
  await context.close();
}

await browser.close();
server.close();
console.log(problems.length ? `\n${problems.length} problem(s).` : '\nAll browser checks passed.');
process.exit(problems.length ? 1 : 0);
