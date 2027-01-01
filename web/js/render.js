// Canvas 2D renderer. Reads the simulation; never changes it.
//
// Everything is drawn 1:1 into a small buffer of game pixels (about the
// reference view, view.refW × view.refH; view.js), then the buffer is copied to the screen
// at a whole-number scale with smoothing off, so the pixel art stays crisp.
// Only things on screen are drawn. Visual-only effects (muzzle flashes,
// smoke, hit sparks, splashes) are a small pool fed by the sim's events.
import { EV, MOVE, isDiving, bossIndex, foeTypes, dmgIdsOf, weaponKind, evolvedStats, allRecipes } from '../engine/sim.js';
import { createSpriteBank, rotateGrid } from './sprites.js';
import { createSeas, paletteOf } from './seas.js';
import { createWater } from './water.js';
import { createHurt, createBars, foeShare, barWide } from './hurt.js';
import { PALETTES, LEGEND } from '../art/palettes.js';
import { seaScale, dirIndex, screenOf, misfits } from './view.js';
import { buoyArrow } from './hud.js';
import { bountyIndex } from '../engine/bounty.js';
import { terrainSprites, OVERHANG, layout } from './terrain-art.js';
import { dressShip, drawShip as drawDressed, paintKey } from './ship-sprites.js';
import { createLookWatch } from './looks.js';
import { MOTION, createWake, kick, flinch, wreck, wantsCalm, riseShare, omenDark } from './motion.js';
import { rising, omenLeft } from '../engine/fort.js';
import { ARMS, BOSS, EFFECTS, PICKUPS, PORT, TILES } from './sea-art.js';
import { foeSprite, sinkSprite } from './foe-pics.js';
import { treasureAfloat } from '../engine/treasure.js';
import { marketHere } from '../engine/opensea.js';

const FX_MAX = 160;
const FX = { FLASH: 1, SMOKE: 2, HIT: 3, SPLASH: 4, BLAST: 5, SHELL_BLAST: 6, SINK: 7, CRATE: 8, HOOK: 9, HOME: 10, PATCH_OUT: 11, BOLT: 12, WHIP: 13, STAR: 14, CRIT: 15, GLINT: 16, RISE: 17, LEVEL: 18, WRECK: 19 }, armPieces = () => [0, 1, 2, 3].map(k => foeSprite(`armPiece${k}`)); // LOOK-6, KRAK-2
// Drawing-only settings for Heron's pass 3 sprites (kegs, parrots, shells,
// blasts, the chest, the storm wall, sinking foes).
const LOOK = { shadow: { sunny: 'rgba(20, 10, 30, 0.35)' }, shadowAlpha: 0.45, shellArcPx: 26, stormAlpha: 0.62, stormPuffGapPx: 11, stormPuffBackPx: 4, lightningEverySec: 2.3,
  // Heron's Content art: the harpoon's flight out and how long a hook with nothing to drag shows (seconds), its rope's slack,
  // a boarder's leap (seconds, height), and a flare's arc.
  hookFlySec: 0.08, hookHoldSec: 0.22, ropeSagPx: 7, hookUpPx: 8, leapSec: 0.25, leapUpPx: 22, flareArcPx: 30 };
const STILL = [0, 0];
const PATCH = () => [ARMS.flarePatch18, ARMS.flarePatch22], PATCH_OUT = () => [ARMS.flarePatchOut18, ARMS.flarePatchOut22]; // asked for when drawn: their pictures come later (LOOK-10)
const CHAINS = () => [ARMS.chain8, ARMS.chain12], STARS = () => [ARMS.starBlast18, ARMS.starBlast22];
const nearestR = (list, r) => list.reduce((a, c) => (Math.abs(c.r - r) < Math.abs(a.r - r) ? c : a));
const BLASTS = { keg: ['kegBlast26', 'kegBlast34'], shell: ['shellBlast26', 'shellBlast34'] };
// The blast sprite drawn nearest the blast's radius.
const blastSprite = (kind, radius) => BLASTS[kind].map(n => ARMS[n]).reduce((a, c) => (Math.abs(c.r - radius) < Math.abs(a.r - radius) ? c : a));

const TREASURE_GLOW = '#c79bff';
const MARKET_GLOW = 'rgba(255, 214, 107, .85)'; // OSEA-6: a ring of lamplight on the water
export function createRenderer(canvas, data) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const buf = document.createElement('canvas');
  const b = buf.getContext('2d', { alpha: false });
  const arms = armPieces();
  const foeSprites = foeTypes(data).defs.map(f => foeSprite(f.sprite)); // LOOK-6
  const FORT_LOOKS = ['fortBarnacle', 'fortBarnacle1', 'fortBarnacle2'].map(foeSprite); // by stage (BOSS-19)
  const defs = foeTypes(data).defs;
  const shutSprites = foeTypes(data).defs.map(f => foeSprite(f.shutSprite)); // FOE-23
  const sinkSprites = foeTypes(data).defs.map(f => sinkSprite(f.sprite)); // the boss has none: the run ends
  const shellBlast = dmgIdsOf(data).map(id => weaponKind(data, id) === 'mortar'); // by a blast event's source (k)
  // Which picture a weapon's shots get, by a shot's source (src). A chain's is the one nearest its size (EVO-10).
  const chainR = id => { const e = allRecipes(data).find(x => x.becomes === id); return e ? evolvedStats(data, e.weapon, id).shotRadiusPx : data.weapons[id].shotRadiusPx; };
  const SHOT = { swivel: () => ARMS.swivelBall, grapeshot: () => ARMS.grapePellet, chain: id => nearestR(CHAINS(), chainR(id)) }; // the rest fire cannonballs
  const shotSprites = dmgIdsOf(data).map(id => { const pick = SHOT[weaponKind(data, id)]; return pick ? pick(id) : PICKUPS.cannonball; });
  const bossShot = foeTypes(data).defs.map(f => !!f.boss); // by a foe shot's kind
  // The safe areas in CSS px (STORM-8), read from the page's --safe-* variables.
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:var(--safe-t) var(--safe-r) var(--safe-b) var(--safe-l)';
  document.body.append(probe);
  let safe = [0, 0, 0, 0], dpr = 1, safeAt = -1, covered = 0, arrowAt = null; // covered: CSS px a banner takes at the bottom
  const readSafe = () => { const cs = getComputedStyle(probe); safe = [cs.paddingLeft, cs.paddingRight, cs.paddingTop, cs.paddingBottom].map(x => parseFloat(x) || 0); };
  const water = TILES.deepWater;

  // Muzzle flashes in 8 directions: flash (east) and flashDiag (north-east) turned in quarter turns.
  // A quarter turn clockwise moves pixel (x, y) of a size-n grid to (n - 1 - y, x).
  const flashes = []; // flashes[dir8] = { frames, anchor }
  for (let d = 0; d < 8; d++) {
    const diag = d % 2 === 1; // SE, SW, NW, NE
    const base = diag ? EFFECTS.flashDiag : EFFECTS.flash;
    const turns = diag ? ((d + 1) / 2) % 4 : d / 2; // E + 1 turn = S; NE + 1 turn = SE
    let [ax, ay] = base.anchor;
    for (let t = 0; t < turns; t++) [ax, ay] = [base.h - 1 - ay, ax];
    flashes[d] = { frames: base.frames.map(rows => rotateGrid(rows, turns)), anchor: [ax, ay] };
  }

  // RUN-11: one sea per palette (seas.js): its sprites, water and storm patterns, and the mark
  // where a Mortar shell will land (dark on the sunny sea; on the dark seas, the palette's foam).
  // The ship and the gems look the same on every leg: their grids are `steady` (sprites.js).
  const steady = new WeakSet([PICKUPS.gemSmall, PICKUPS.gemMedium, PICKUPS.gemLarge].flatMap(g => g.frames));
  const makeSea = name => {
    const bank = createSpriteBank(name, steady);
    const pattern = rows => b.createPattern(bank.get(rows), 'repeat');
    const foam = parseInt(PALETTES[name].colors[LEGEND.L].slice(1), 16);
    const colors = Object.fromEntries(['B', 'b', 'a', 'A', 'L'].map(c => [c, PALETTES[name].colors[LEGEND[c]]]));
    return { bank, colors, tiles: {}, water: water.frames.map(pattern), storm: EFFECTS.stormCloud.frames.map(pattern),
      red: PALETTES[name].colors[LEGEND.q], gold: PALETTES[name].colors[LEGEND.u], foam: PALETTES[name].colors[LEGEND.L], white: PALETTES[name].colors[LEGEND.E], shallows: PALETTES[name].colors[LEGEND.A], slate: ['4', '5', '6'].map(c => PALETTES[name].colors[LEGEND[c]]), swell: PALETTES[name].colors[LEGEND.b], ink: PALETTES[name].colors[LEGEND.O],
      shadow: LOOK.shadow[name] || `rgba(${foam >> 16}, ${(foam >> 8) & 255}, ${foam & 255}, ${LOOK.shadowAlpha})` };
  };
  // Every sprite a leg can draw, to paint ahead. A sprite drawn below belongs in this list
  // (`npm run check:browser` counts the ones painted late).
  const jobs = [];
  const need = (spr, { flip = false, white = false } = {}) => {
    for (const fr of spr.frames) for (const rows of spr.dirs ? fr : [fr]) {
      jobs.push([rows]);
      if (flip) jobs.push([rows, true]);
      if (white) { jobs.push([rows, false, true]); if (flip) jobs.push([rows, true, true]); }
    }
  };
  for (const spr of new Set([...foeSprites, ...FORT_LOOKS])) need(spr, { flip: !spr.dirs, white: true });
  for (const spr of shutSprites) if (spr) need(spr, { flip: true, white: true });
  for (const spr of new Set(sinkSprites)) if (spr) need(spr, { flip: true });
  for (const fl of flashes) for (const rows of fl.frames) jobs.push([rows]);
  need(ARMS.parrot, { flip: true });
  need(ARMS.boarder, { flip: true });
  need(ARMS.boarderLeap, { flip: true });
  for (const spr of [PORT.portBuoy, PORT.marketShip, EFFECTS.smoke, EFFECTS.splash, EFFECTS.hit, EFFECTS.crateOpen, EFFECTS.stormPuff, EFFECTS.lightning,
    PICKUPS.gemSmall, PICKUPS.gemMedium, PICKUPS.gemLarge, PICKUPS.doubloon, PICKUPS.healthPack, PICKUPS.chest, PICKUPS.crate, PICKUPS.cannonball,
    ARMS.swivelBall, ARMS.grapePellet, ...CHAINS(), EFFECTS.slowed, EFFECTS.stopped, EFFECTS.dazed, EFFECTS.stormBolt, ARMS.whipBlast28, ...STARS(), ARMS.harpoon, ARMS.rope, ARMS.flare, ...PATCH(), ...PATCH_OUT(), ARMS.powderKeg, ARMS.mortarShell, ARMS.bossShot, ARMS.foeBall, ...Object.values(BLASTS).flat().map(n => ARMS[n])]) need(spr);
  for (const spr of terrainSprites()) need(spr); // TERR rules
  for (const spr of [BOSS.whirlpool, ...arms]) need(spr); // WHIRL-2, KRAK-2
  const waves = createWater((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, () => performance.now()); // SEA rules
  let style = data.look.waters[0], seaSec = 0;
  const seas = createSeas(makeSea, jobs, () => performance.now());
  // The player's ship: its hull (HULL-3) in the chosen paint (LOOK-3), with the run's parts (LOOK-1, LOOK-2).
  let ship = null, dressed = '';
  const lookNow = createLookWatch(data);
  function dress(hull, paint) {
    const key = paintKey(hull, paint);
    if (key === dressed) return;
    dressed = key;
    ship = dressShip(hull, paint);
    for (const [rows, , white] of ship.jobs) if (!white) steady.add(rows);
    seas.setShip(ship.jobs);
  }
  const hurt = createHurt(), foeBars = createBars(data.hud.foeBars); let hurtFor = null; // FOE-26
  let sea = null, bank = null; // the ones being drawn, set by draw()
  const hudBank = createSpriteBank('sunny'); // the Port Buoy arrow is part of the HUD, which stays Sunny

  let scale = 1, bufW = 0, bufH = 0, time = 0, shake = 0, fitted = null; // fitted: the size it was last made for (FULL-5)
  const fx = { n: 0, kind: new Uint8Array(FX_MAX), x: new Float32Array(FX_MAX), y: new Float32Array(FX_MAX), v: new Float32Array(FX_MAX), age: new Float32Array(FX_MAX) };
  let fxNext = 0, lastShipX = 0;
  const wake = createWake(); // ANIM-1
  let run = null, calm = false, kickAt = -1, kickTo = 0, pickAt = -1, endAge = 0; // ANIM-2, ANIM-4, ANIM-6
  const order = new Int32Array(data.limits.foes);
  const DEEP = '#0b1626';
  let rumbleAt = Infinity; // BOSS-26: the next tremble
  let hurtFlash = 0;

  function pushFx(kind, x, y, v = 0) {
    const i = fxNext; fxNext = (fxNext + 1) % FX_MAX; if (fx.n < FX_MAX) fx.n++;
    fx.kind[i] = kind; fx.x[i] = x; fx.y[i] = y; fx.v[i] = v; fx.age[i] = 0;
  }

  function resize() {
    const at = screenOf(canvas), v = seaScale(at.w, at.h, at.dpr, data.view, data.spawn.ringMarginPx);
    dpr = at.dpr; fitted = { ...at, devW: v.devW, devH: v.devH };
    scale = v.scale; bufW = v.bufW; bufH = v.bufH;
    readSafe();
    canvas.width = v.devW; canvas.height = v.devH;
    buf.width = bufW; buf.height = bufH;
    ctx.imageSmoothingEnabled = false;
    b.imageSmoothingEnabled = false;
  }
  resize();

  function drainEvents(s) {
    const ev = s.ev;
    for (let i = 0; i < ev.n; i++) {
      const t = ev.type[i];
      if (t === EV.FIRE) {
        const a = ev.v[i];
        const mx = ev.x[i] + Math.cos(a) * 8, my = ev.y[i] + Math.sin(a) * 8 - 4;
        pushFx(FX.FLASH, mx, my, dirIndex(a, 8));
        pushFx(FX.SMOKE, mx, my + 3, 0);
        if (time - kickAt >= MOTION.kickGapSec) { kickAt = time; kickTo = a; } // ANIM-2
      } else if (t === EV.FOE_FIRE) {
        pushFx(FX.SMOKE, ev.x[i], ev.y[i], 0);
      } else if (t === EV.HIT) pushFx(ev.k[i] ? FX.CRIT : FX.HIT, ev.x[i], ev.y[i] - 4); // GUN-18
      else if (t === EV.SINK || t === EV.STORM_SINK) {
        // pass 3: the foe goes under (facing the ship, as it was chasing it), with a splash
        const k = ev.k[i], big = defs[k];
        if ((big.boss && !big.whirl) || big.whirlHead) { if (big.whirl || !calm) pushFx(FX.WRECK, ev.x[i], ev.y[i], k); shake = 0.5; } // ANIM-5; the fort's fall ends the run, so ANIM-8 skips it
        else if (sinkSprites[k]) pushFx(FX.SINK, ev.x[i], ev.y[i], (k + 1) * (ev.x[i] > lastShipX ? -1 : 1));
        else pushFx(FX.SPLASH, ev.x[i], ev.y[i]);
      } else if (t === EV.SPLASH) pushFx(FX.SPLASH, ev.x[i], ev.y[i]);
      else if (t === EV.CRATE_OPEN) pushFx(FX.CRATE, ev.x[i], ev.y[i]); // a crate breaks open (HEAL-5)
      else if (t === EV.HURT) { shake = 0.18; hurtFlash = 0.12; }
      else if (t === EV.BOMB) { pushFx(FX.BLAST, ev.x[i], ev.y[i], ev.v[i]); pushFx(FX.SPLASH, ev.x[i], ev.y[i]); } // FOE-22
      else if (t === EV.BLAST) {
        pushFx(shellBlast[ev.k[i]] ? FX.SHELL_BLAST : FX.BLAST, ev.x[i], ev.y[i], ev.v[i]);
      }
      else if (t === EV.HARPOON) pushFx(FX.HOOK, ev.x[i], ev.y[i], ev.k[i]);
      else if (t === EV.BOARDER_HOME) pushFx(FX.HOME, ev.x[i], ev.y[i]);
      else if (t === EV.FLARE_OUT) pushFx(FX.PATCH_OUT, ev.x[i], ev.y[i], ev.v[i]);
      else if (t === EV.BOLT) pushFx(FX.BOLT, ev.x[i], ev.y[i]);
      else if (t === EV.WHIP) pushFx(FX.WHIP, ev.x[i], ev.y[i], ev.v[i]);
      else if (t === EV.STAR) pushFx(FX.STAR, ev.x[i], ev.y[i], ev.v[i]);
      else if (t === EV.WAVE) shake = Math.max(shake, 0.12);
      else if (t === EV.SLAM) { shake = Math.max(shake, 0.12); pushFx(FX.SPLASH, ev.x[i], ev.y[i]); }
      else if (t === EV.LOB) pushFx(FX.SMOKE, ev.x[i], ev.y[i], 0);
      else if (t === EV.PICKUP) { if (time - pickAt >= MOTION.pickGapSec) { pickAt = time; pushFx(FX.GLINT, ev.x[i], ev.y[i] - 4, i); } } // ANIM-4
      else if (t === EV.COIN) pushFx(FX.RISE, ev.x[i], ev.y[i] - 10, 0);
      else if (t === EV.HEAL) pushFx(FX.RISE, ev.x[i], ev.y[i] - 10, 1);
      else if (t === EV.LEVEL) pushFx(FX.LEVEL, ev.x[i], ev.y[i]);
    }
    ev.n = 0;
  }

  function drawPool(pool, pick, x0, y0, x1, y1, offset) {
    for (let i = 0; i < pool.n; i++) {
      const x = pool.x[i], y = pool.y[i];
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const spr = pick(pool, i);
      const f = spr.frames[bank.frameAt(spr, time, i * 0.37 + offset)];
      bank.draw(b, spr, f, x, y);
    }
  }
  const gemSprite = (p, i) => (p.val[i] >= data.gems.value.large ? PICKUPS.gemLarge : p.val[i] >= data.gems.value.medium ? PICKUPS.gemMedium : PICKUPS.gemSmall);

  // In the moment after a run ends (ANIM-6) the ship goes down, or the beaten fort does.
  // `paint`: { sail, trim }. `hull`: between runs, the hull to have ready for the next one; no ship is drawn then.
  function draw(s, frameDt, { paint = data.look.paint, hull = null } = {}) {
    if (misfits(canvas, fitted, screenOf(canvas))) resize(); // FULL-5
    if (s !== run) { run = s; calm = wantsCalm(); wake.clear(); fx.n = fxNext = 0; shake = hurtFlash = endAge = 0; kickAt = pickAt = -1; rumbleAt = Infinity; } // the setting is read once a run (ANIM-8)
    dress(hull || s.hull, paint);
    const look = lookNow(s);
    time += frameDt;
    if (s.mode === 'over') endAge = calm ? MOTION.endSec : endAge + frameDt; // ANIM-8: no moment, so the end is drawn as done
    sea = seas.use(paletteOf(data, s.leg)); // RUN-11: the leg number changes at Cast Off, and the colours with it
    bank = sea.bank;
    drainEvents(s);
    const p = s.ship;
    lastShipX = p.x;
    let camX = Math.round(p.x - bufW / 2), camY = Math.round(p.y - bufH / 2);
    if (calm) shake = 0; // ANIM-8
    if (shake > 0) { shake -= frameDt; camX += Math.round(Math.sin(shake * 90) * 2); camY += Math.round(Math.cos(shake * 70) * 2); }
    if (hurtFlash > 0) hurtFlash -= frameDt;

    // Sea: its waves (SEA rules), or one pattern fill until they are worked out, scrolled with the camera.
    const wf = Math.floor(time * water.fps) % sea.water.length;
    b.setTransform(1, 0, 0, 1, 0, 0);
    const ox = ((camX % 16) + 16) % 16, oy = ((camY % 16) + 16) % 16;
    if (waves.ready(style)) seaSec = waves.draw(b, camX, camY, bufW, bufH, time, style, sea.colors, sea.tiles, calm); // SEA-3
    else { b.translate(-ox, -oy); b.fillStyle = sea.water[wf]; b.fillRect(0, 0, bufW + 16, bufH + 16); }
    b.setTransform(1, 0, 0, 1, -camX, -camY);

    const m = 40, x0 = camX - m, x1 = camX + bufW + m, y0 = camY - m, y1 = camY + bufH + m;

    // Seaweed, rocks and islands (TERR rules): the ground everything else is drawn over.
    for (const t of s.terrain.all) {
      const far = t.r + OVERHANG;
      if (t.x + far < camX || t.x - far > camX + bufW || t.y + far < camY || t.y - far > camY + bufH) continue;
      for (const q of layout(t)) bank.draw(b, q.spr, q.spr.frames[q.sway ? q.at + Math.floor(time * q.spr.fps + q.sway) % 2 : q.at < 0 ? bank.frameAt(q.spr, time) : q.at], t.x + q.x, t.y + q.y);
    }

    if (s.whirl && s.whirl.open) drawWhirl(s.whirl);
    if (s.arena) drawInk(s);
    drawOmen(s, camX, camY); // BOSS-26, BOSS-8

    // Signal Flares' burning patches (GUN-17) lie on the water, under everything afloat; then each burns out.
    const fl = s.flares;
    for (let i = 0; i < fl.n; i++) {
      if (s.tick < fl.land[i]) continue;
      const spr = nearestR(PATCH(), fl.r[i]);
      bank.draw(b, spr, spr.frames[bank.frameAt(spr, time, fl.num[i] * 1.7)], fl.x[i], fl.y[i]); // each at its own point in the loop
    }
    for (let i = 0; i < fx.n; i++) {
      if (fx.kind[i] !== FX.PATCH_OUT) continue;
      const spr = nearestR(PATCH_OUT(), fx.v[i]), fr = Math.floor(fx.age[i] * spr.fps);
      if (fr < spr.frames.length) bank.draw(b, spr, spr.frames[fr], fx.x[i], fx.y[i]);
    }

    // Water layer: smoke and splashes sit under the ships (art/README.md).
    for (let i = 0; i < fx.n; i++) {
      const k = fx.kind[i];
      if (k !== FX.SMOKE && k !== FX.SPLASH) continue;
      const spr = k === FX.SMOKE ? EFFECTS.smoke : EFFECTS.splash;
      const fr = Math.floor(fx.age[i] * spr.fps);
      if (fr >= spr.frames.length) continue;
      bank.draw(b, spr, spr.frames[fr], fx.x[i], fx.y[i]);
    }
    // Sinking foes (pass 3): on the water, under the ships still afloat.
    for (let i = 0; i < fx.n; i++) {
      if (fx.kind[i] !== FX.SINK) continue;
      const v = fx.v[i], spr = sinkSprites[Math.abs(v) - 1], fr = Math.floor(fx.age[i] * spr.fps);
      if (fr < spr.frames.length) bank.draw(b, spr, spr.frames[fr], fx.x[i], fx.y[i], v < 0);
    }
    // OSEA-6: the Floating Market lies under all that floats, so its dock never hides the ship, a foe or a gem. The ring shows how near it opens.
    if (marketHere(s)) {
      const mk = PORT.marketShip, X = Math.round(s.market.x), Y = Math.round(s.market.y), r = s.data.openSea.market.touchPx + 4 + Math.round(2 * Math.sin(time * 3));
      b.fillStyle = MARKET_GLOW; for (let k = 0; k < 56; k++) { const a = k * Math.PI / 28 + time * 0.15; b.fillRect(X + Math.round(Math.cos(a) * r) - 1, Y + Math.round(Math.sin(a) * r) - 1, 2, 2); }
      bank.draw(b, mk, mk.frames[bank.frameAt(mk, time)], X, Y);
    }
    for (let i = 0; i < fx.n; i++) if (fx.kind[i] === FX.WRECK && fx.age[i] < MOTION.wreckSec) drawWreck(fx.x[i], fx.y[i], fx.v[i], fx.age[i]);
    // ANIM-1: the wake, two lines of foam that spread and break up behind the ship.
    if (!hull) {
      wake.sail(p.x, p.y, time);
      b.fillStyle = sea.foam;
      wake.each(time, (x, y, u) => b.fillRect(Math.round(x), Math.round(y), u < 0.4 ? 2 : 1, u < 0.4 ? 2 : 1)); // whole colours only (RUN-11)
    }
    drawPool(s.gems, gemSprite, x0, y0, x1, y1, 0);
    drawPool(s.coins, () => PICKUPS.doubloon, x0, y0, x1, y1, 0.5);
    drawPool(s.packs, () => PICKUPS.healthPack, x0, y0, x1, y1, 0.2);
    // Chests (FOE-5), afloat.
    drawPool(s.chests, () => PICKUPS.chest, x0, y0, x1, y1, 0.1);
    if (treasureAfloat(s)) { // TREA-5: it glows
      const t = s.treasure, X = Math.round(t.x), Y = Math.round(t.y), r = 14 + Math.round(2 * Math.sin(time * 3));
      b.fillStyle = TREASURE_GLOW; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + time * 0.6; b.fillRect(X + Math.round(Math.cos(a) * r) - 1, Y - 3 + Math.round(Math.sin(a) * r * 0.7) - 1, 2, 2); }
      bank.draw(b, PICKUPS.cursedChest, PICKUPS.cursedChest.frames[bank.frameAt(PICKUPS.cursedChest, time)], X, Y);
    }
    // Flotsam crates (HEAL-5), afloat and bobbing.
    drawPool(s.crates, () => PICKUPS.crate, x0, y0, x1, y1, 0.3);

    // Powder Kegs afloat (frames 2-3 once armed: the fuse sparks), and the shadows where Mortar shells will land.
    const kg = s.kegs, keg = ARMS.powderKeg;
    for (let i = 0; i < kg.n; i++) {
      const f = (kg.age[i] >= kg.arm[i] ? 2 : 0) + (Math.floor(time * keg.fps + i * 0.37) % 2);
      bank.draw(b, keg, keg.frames[f], kg.x[i], kg.y[i]);
    }
    const sh = s.shells;
    b.fillStyle = sea.shadow;
    for (let i = 0; i < sh.n; i++) {
      const k = Math.min(1, sh.age[i] / sh.flight[i]), r = 2 + Math.round(3 * k);
      b.fillRect(Math.round(sh.tx[i]) - r, Math.round(sh.ty[i]) - 1, 2 * r, 2);
    }

    // FOE-22: where a bomb will land, a red ring that fills up as it falls.
    const bm = s.bombs;
    for (let i = 0; i < bm.n; i++) {
      b.fillStyle = sea.red;
      b.globalAlpha = 0.28; disc(bm.x[i], bm.y[i], bm.r[i] * Math.min(1, bm.age[i] / bm.flight[i]));
      b.globalAlpha = 1; ring(bm.x[i], bm.y[i], bm.r[i], 2);
    }

    const pool = s.arena || (s.boss && s.boss.arena); // attacks.js: what shows on the water stays inside the ring
    if (pool && s.warns.length) {
      b.save(); b.beginPath(); b.arc(pool.x, pool.y, pool.r + 4, 0, 2 * Math.PI); b.clip();
      for (const w of s.warns) drawWarning(w);
      b.restore();
    }

    if (s.arena && s.arena.pull) drawPull(s, s.arena);
    if (s.arena && s.arena.mind.phase === 'mend') drawMend(s, s.arena);

    const wave = !s.arena && s.wild && s.wild.wave;
    if (wave && wave.at < wave.len / 2) drawWarning({ shape: 'lane', ...wave }); // WILD-2: red until it has rolled past the middle

    // Foes, back to front.
    const f = s.foes;
    let n = 0;
    for (let i = 0; i < f.n; i++) {
      const x = f.x[i], y = f.y[i];
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      order[n++] = i;
    }
    const sorted = order.subarray(0, n).sort((a, c) => f.y[a] - f.y[c]);
    let shipDrawn = !!hull;
    const drawShip = () => {
      shipDrawn = true;
      const fr = Math.hypot(p.vx, p.vy) > 1 ? bank.frameAt(ship, time) : 0;
      const dir = dirIndex(p.heading, ship.dirs);
      if (s.mode === 'over' && s.ending === 'sunk') { sinkShip(p, dir, fr, look); return; }
      const [kx, ky] = calm ? [0, 0] : kick(time - kickAt, kickTo);
      drawDressed(b, bank, ship, p.x + kx, p.y + ky, dir, fr, look, hurtFlash > 0);
    };
    const drawFoe = i => {
      if (f.mv[i] === MOVE.spikes) { drawSpikes(f, i); return; }
      if (f.mv[i] === MOVE.fixed && f.aux[i] === 2 && f.hp[i] > 0) { drawDownArm(s, i); return; } // KRAK-2
      const spr = (f.mv[i] === MOVE.shell && f.act[i] && shutSprites[f.type[i]]) || (f.mv[i] === MOVE.boss && s.boss && FORT_LOOKS[s.boss.stage]) || foeSprites[f.type[i]];
      const stopped = f.slowLeft[i] > 0 && f.slowPct[i] >= 100; // EVO-10: its picture holds still too
      const t = (stopped ? 0 : time) + (f.uid[i] % 7) * 0.13;
      const white = f.flash[i] > 0;
      let mx = f.mvx[i], my = f.mvy[i];
      if (Math.abs(mx) < 0.05 && Math.abs(my) < 0.05) { mx = p.x - f.x[i]; my = p.y - f.y[i]; }
      const [ox, oy] = white && !calm && !defs[f.type[i]].boss ? flinch(f.x[i] - p.x, f.y[i] - p.y) : STILL; // ANIM-3
      const fx0 = f.x[i] + ox, fy0 = f.y[i] + oy;
      if (f.mv[i] === MOVE.boss && rising(s)) { drawRise(s); return; } // BOSS-8
      const diving = isDiving(s, i);
      if (diving) b.globalAlpha = 0.35;
      if (spr.dirs) { // the pirate sloop: 8 drawn directions, never mirrored
        const frames = spr.frames[dirIndex(Math.atan2(my, mx), spr.dirs)];
        bank.draw(b, spr, frames[bank.frameAt(spr, t)], fx0, fy0, false, white);
      } else {
        const flip = f.mv[i] === MOVE.swimPast ? f.hx[i] < 0 : mx < 0;
        bank.draw(b, spr, spr.frames[bank.frameAt(spr, t)], fx0, fy0, flip, white);
      }
      if (diving) b.globalAlpha = 1;
    };
    for (let k = 0; k < n; k++) {
      const i = sorted[k];
      if (!shipDrawn && f.y[i] > p.y && !(s.arena && s.arena.pull != null)) drawShip(); // the big bosses never hide the ship
      if (f.mv[i] !== MOVE.thief) drawFoe(i);
    }
    if (!shipDrawn) drawShip();
    for (let k = 0; k < n; k++) if (f.mv[sorted[k]] === MOVE.thief) drawFoe(sorted[k]); // FOE-19: gulls fly over everything afloat
    // FOE-26: a small bar over every foe that took a hit and lived. The ones with a bar of their own at the top, and a boss's body, have none.
    if (s !== hurtFor) { hurtFor = s; hurt.clear(); foeBars.clear(); }
    for (let i = 0; i < f.n; i++) {
      const d = defs[f.type[i]], left = foeShare(s, i, hurt);
      if (left >= 1 || d.boss || d.body || f.mv[i] === MOVE.spikes || f.mv[i] === MOVE.fixed || (s.bounty && f.uid[i] === s.bounty.uid) || isDiving(s, i) || f.x[i] < x0 || f.x[i] > x1 || f.y[i] < y0 || f.y[i] > y1) continue;
      const w = barWide(f.r[i]), x = Math.round(f.x[i] - w / 2), y = Math.round(f.y[i] - (foeSprites[f.type[i]].anchor || [0, f.r[i]])[1]) - 4;
      foeBars.add(f.uid[i], x, y, w, left);
    }
    hurt.done(); foeBars.draw(b, frameDt, sea.ink, sea.red);

    drawBoarders(s);
    if (wave && wave.age >= wave.ticks) drawWave(wave);
    if (!s.arena && s.wild && s.wild.twister) drawTornado(s.wild.twister);

    // The Port Buoy (STORM-3).
    if (s.storm) {
      const by = PORT.portBuoy;
      bank.draw(b, by, by.frames[bank.frameAt(by, time)], s.storm.bx, s.storm.by);
    }


    // Cannonballs: the player's; the Pirate Sloops' (tarred, a red glint); Fort Barnacle's volley (red-hot stones).
    drawShots(s.shots, false);
    const fs = s.foeShots, hot = ARMS.bossShot, tar = ARMS.foeBall;
    for (let i = 0; i < fs.n; i++) {
      if (bossShot[fs.kind[i]]) bank.draw(b, hot, hot.frames[bank.frameAt(hot, time, i * 0.37)], fs.x[i], fs.y[i] - 3);
      else bank.draw(b, tar, tar.frames[0], fs.x[i], fs.y[i] - 3);
    }

    // Mortar shells in their arc, and the parrots (they fly clockwise round the ship).
    const shell = ARMS.mortarShell;
    for (let i = 0; i < sh.n; i++) {
      const k = Math.min(1, sh.age[i] / sh.flight[i]);
      const x = sh.sx[i] + (sh.tx[i] - sh.sx[i]) * k, y = sh.sy[i] + (sh.ty[i] - sh.sy[i]) * k - 4 * LOOK.shellArcPx * k * (1 - k);
      bank.draw(b, shell, shell.frames[bank.frameAt(shell, time, i * 0.5)], x, y);
    }
    // Bomb Barge bombs, in a high arc, and their rings once more: a crowd must not hide them.
    for (let i = 0; i < bm.n; i++) {
      b.fillStyle = sea.red; ring(bm.x[i], bm.y[i], bm.r[i], 1);
      const k = Math.min(1, bm.age[i] / bm.flight[i]);
      bank.draw(b, shell, shell.frames[bank.frameAt(shell, time, i * 0.5)], bm.sx[i] + (bm.x[i] - bm.sx[i]) * k, bm.sy[i] - 8 + (bm.y[i] - bm.sy[i] + 8) * k - 4 * LOOK.flareArcPx * k * (1 - k));
    }
    // FOE-21: each beat of a drum rolls out to the end of its reach.
    for (let k = 0; k < n; k++) {
      const i = sorted[k], reach = defs[f.type[i]].auraPx;
      if (!reach || f.hp[i] <= 0) continue;
      const u = (time * 1.2 + f.uid[i] * 0.3) % 1;
      b.fillStyle = sea.gold; b.globalAlpha = 0.5 * (1 - u); ring(f.x[i], f.y[i], 10 + (reach - 10) * u, 1); b.globalAlpha = 1;
    }
    // Signal Flares on their way, in a higher arc, and the harpoons.
    for (let i = 0; i < fl.n; i++) {
      const k = (s.tick - fl.fired[i]) / (fl.land[i] - fl.fired[i]);
      if (k >= 1) continue;
      const x = fl.sx[i] + (fl.x[i] - fl.sx[i]) * k, y = fl.sy[i] - 6 + (fl.y[i] - fl.sy[i] + 6) * k - 4 * LOOK.flareArcPx * k * (1 - k);
      bank.draw(b, ARMS.flare, ARMS.flare.frames[bank.frameAt(ARMS.flare, time, i)], x, y);
    }
    drawHooks(s);
    const pp = s.parrots, bird = ARMS.parrot;
    for (let i = 0; i < pp.n; i++) bank.draw(b, bird, bird.frames[bank.frameAt(bird, time, i * 1.5)], pp.x[i], pp.y[i] - 4, pp.y[i] > p.y);

    // The storm wall (STORM-4): everything behind the line is under the storm.
    if (s.storm) drawStorm(s.storm, camX, camY);
    if (s.arena || s.boss) drawArenaWall(s.arena || s.boss.arena, camX, camY); // WHIRL-9, BOSS-9

    // Flashes and hit sparks on top.
    for (let i = 0; i < fx.n; i++) {
      const k = fx.kind[i];
      fx.age[i] += frameDt;
      if (k === FX.FLASH) {
        const fl = flashes[fx.v[i]], fr = Math.floor(fx.age[i] * EFFECTS.flash.fps);
        if (fr < fl.frames.length) {
          const c = bank.get(fl.frames[fr]);
          b.drawImage(c, Math.round(fx.x[i]) - fl.anchor[0], Math.round(fx.y[i]) - fl.anchor[1]);
        }
      } else if (k === FX.BLAST || k === FX.SHELL_BLAST) {
        const spr = blastSprite(k === FX.BLAST ? 'keg' : 'shell', fx.v[i]), fr = Math.floor(fx.age[i] * spr.fps);
        if (fr < spr.frames.length) bank.draw(b, spr, spr.frames[fr], fx.x[i], fx.y[i]);
      } else if (k === FX.CRATE) {
        const spr = EFFECTS.crateOpen, fr = Math.floor(fx.age[i] * spr.fps);
        if (fr < spr.frames.length) bank.draw(b, spr, spr.frames[fr], fx.x[i], fx.y[i]);
      } else if (k === FX.CRIT) { // GUN-18: a gold four-pointed star, bigger than a plain hit's spark
        const u = fx.age[i] / 0.22, x = Math.round(fx.x[i]), y = Math.round(fx.y[i]), r = Math.round(9 - 5 * u);
        if (u < 1) for (const [col, len, wide] of [[sea.gold, r, 3], [sea.white, r - 2, 1]]) {
          b.fillStyle = col; const h = wide >> 1;
          b.fillRect(x - len, y - h, 2 * len + 1, wide); b.fillRect(x - h, y - len, wide, 2 * len + 1);
        }
      } else if (k === FX.GLINT) { // ANIM-4
        const u = fx.age[i] / MOTION.pickSec, x = Math.round(fx.x[i]), y = Math.round(fx.y[i]), r = u < 0.5 ? 2 : 1;
        if (u < 1) { b.fillStyle = sea.white; b.fillRect(x - r, y, 2 * r + 1, 1); b.fillRect(x, y - r, 1, 2 * r + 1); }
      } else if (k === FX.RISE) {
        const u = fx.age[i] / MOTION.riseSec, spr = fx.v[i] ? PICKUPS.healthPack : PICKUPS.doubloon;
        if (u < 1) bank.draw(b, spr, spr.frames[bank.frameAt(spr, time)], fx.x[i], fx.y[i] - MOTION.risePx * u * (2 - u));
      } else if (k === FX.LEVEL) {
        const u = fx.age[i] / MOTION.levelSec;
        if (u < 1) { b.globalAlpha = 1 - u; b.fillStyle = sea.gold; ring(p.x, p.y, 8 + (MOTION.levelPx - 8) * u, 2); b.fillStyle = sea.white; ring(p.x, p.y, 4 + (MOTION.levelPx - 8) * u, 1); b.globalAlpha = 1; }
      } else if (k === FX.HIT) {
        const spr = EFFECTS.hit, fr = Math.floor(fx.age[i] * spr.fps);
        if (fr < spr.frames.length) bank.draw(b, spr, spr.frames[fr], fx.x[i], fx.y[i]);
      }
    }

    drawShots(s.shots, true); // chains go over the hit sparks, or a crowd's sparks would hide them

    // The evolutions' one-shots, over the crowd: Tide-Taker's whip, Starfall's landing, Storm Parrot's bolt (its foot on the foe).
    for (let i = 0; i < fx.n; i++) {
      const k = fx.kind[i];
      if (k !== FX.WHIP && k !== FX.STAR && k !== FX.BOLT) continue;
      const spr = k === FX.WHIP ? ARMS.whipBlast28 : k === FX.STAR ? nearestR(STARS(), fx.v[i]) : EFFECTS.stormBolt, fr = Math.floor(fx.age[i] * spr.fps);
      if (fr < spr.frames.length) bank.draw(b, spr, spr.frames[fr], fx.x[i], fx.y[i]);
    }

    // Slowed foes (GUN-14), or stopped ones (EVO-10): a marker just over each one's drawing. Not on a diving mermaid.
    for (let k = 0; k < n; k++) {
      const i = sorted[k];
      if (f.slowLeft[i] <= 0 || f.hp[i] <= 0 || isDiving(s, i)) continue;
      const spr = f.slowPct[i] >= 100 ? EFFECTS.stopped : EFFECTS.slowed;
      bank.draw(b, spr, spr.frames[bank.frameAt(spr, time, f.uid[i] * 0.37)], f.x[i], f.y[i] - foeSprites[f.type[i]].anchor[1] - 1);
    }

    // BOSS-14: stars over the fort while it is dazed.
    const bi = bossIndex(s);
    if (bi >= 0 && s.boss.phase === 'daze') bank.draw(b, EFFECTS.dazed, EFFECTS.dazed.frames[bank.frameAt(EFFECTS.dazed, time)], f.x[bi], f.y[bi] - foeSprites[f.type[bi]].anchor[1] + 6);

    if (s.arena && s.arena.mind.phase === 'daze') for (let i = 0; i < f.n; i++) if (f.uid[i] === s.arena.uid) bank.draw(b, EFFECTS.dazed, EFFECTS.dazed.frames[bank.frameAt(EFFECTS.dazed, time)], f.x[i], f.y[i] - foeSprites[f.type[i]].anchor[1] + 8); // ADM-7

    // STORM-8: the arrow to the buoy while it is off the drawn screen, inside the safe areas.
    // The same arrow points to an open whirlpool (WHIRL-2), or else to the Bounty Captain.
    const bi2 = bountyIndex(s); // BNTY-6
    arrowAt = null;
    const goal = s.storm ? { x: s.storm.bx, y: s.storm.by } : s.whirl && s.whirl.open ? s.whirl : marketHere(s) ? s.market : bi2 >= 0 ? { x: f.x[bi2], y: f.y[bi2] } : treasureAfloat(s) ? s.treasure : null; // TREA-5
    if (goal && s.mode !== 'over') {
      if (time - safeAt > 0.5 || time < safeAt) { safeAt = time; readSafe(); } // the safe areas can change (rotation, page styles)
      const k = dpr / scale; // game px per CSS px
      const a = buoyArrow({ w: canvas.width / scale, h: canvas.height / scale, cx: p.x - camX, cy: p.y - camY,
        bx: goal.x - camX, by: goal.y - camY, safe: [safe[0], safe[1], safe[2], Math.max(safe[3], covered)].map(v => v * k), inset: data.hud.buoyArrowInsetPx * k });
      if (a.show) {
        arrowAt = { x: a.x / k, y: a.y / k };
        const ar = PORT.portArrow, frames = ar.frames[dirIndex(a.angle, ar.dirs)];
        hudBank.draw(b, ar, frames[hudBank.frameAt(ar, time)], a.x + camX, a.y + camY);
      }
    }

    // Copy the buffer to the screen at a whole-number scale.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buf, 0, 0, bufW, bufH, 0, 0, bufW * scale, bufH * scale);
    return n;
  }

  // Draws something that goes under: only what is over the water line at y shows.
  function sinking(x, y, wide, tall, down, drawIt) {
    const w = Math.ceil(wide * 0.5 * (1 - 0.3 * down));
    b.save(); b.beginPath(); b.rect(Math.round(x - wide), Math.round(y - 2 * tall), 2 * Math.ceil(wide), 2 * tall + 2); b.clip();
    drawIt(Math.round(down * tall)); b.restore();
    b.fillStyle = sea.foam;
    for (let k = 0; k < 9; k++) { const a = k * 0.7 + time * 3; disc(x + Math.cos(a) * w, y + 1 + Math.sin(a) * w * 0.25, k % 3 ? 1 : 2); }
  }
  // BOSS-26: the water darkens and bubbles before Fort Barnacle comes. BOSS-8: then its shadow grows, and a ring of foam runs out over the arena.
  function drawOmen(s, camX, camY) {
    const left = omenLeft(s), up = rising(s) ? riseShare(s) : -1, dark = up >= 0 ? 0.3 * (1 - up) : omenDark(left, data.boss.omenSec), p = s.ship;
    if (dark <= 0) return;
    b.fillStyle = DEEP; b.globalAlpha = dark; b.fillRect(camX, camY, bufW, bufH); b.globalAlpha = 1;
    b.fillStyle = sea.foam;
    if (up < 0) {
      if (!calm && s.mode === 'sea' && left < rumbleAt) { rumbleAt = left - 2.4; shake = Math.max(shake, 0.14); }
      const n = Math.round(13 + 35 * (1 - left / data.boss.omenSec));
      for (let k = 0; k < n; k++) { // each in its own place on the sea, popping in its own time
        const u = (time * 0.9 + k * 0.37) % 1, gx = 47 + k * 61 % 53, X = Math.floor(p.x / 160) * 160 + (k * 83 % 640) - 240 + gx % 7, Y = Math.floor(p.y / 160) * 160 + (k * 137 % 400) - 120;
        ring(X, Y - u * 3, 1 + 3 * u, 1);
      }
      return;
    }
    const A = s.boss.arena, sec = up * data.boss.introSec, r = data.boss.riseRadiusPx;
    if (sec < 0.9 && !calm) { ring(A.x, A.y, 10 + (A.r - 10) * sec / 0.9, 3); ring(A.x, A.y, Math.max(4, (A.r - 10) * (sec - 0.12) / 0.9), 1); }
    b.fillStyle = DEEP; b.globalAlpha = 0.55; disc(A.x, A.y, 8 + (r - 14) * up); b.globalAlpha = 1;
    b.fillStyle = sea.foam;
    for (let k = 0; k < 3; k++) ring(A.x, A.y, r * (0.35 + 0.65 * ((time * 0.7 + k / 3) % 1)), 1);
    for (let k = 0; k < 14; k++) { const a = k * 2.4 + time * 0.5, u = (time * 1.4 + k * 0.29) % 1; ring(A.x + Math.cos(a) * r * 0.75 * ((k * 0.37) % 1), A.y + Math.sin(a) * r * 0.75 * ((k * 0.37) % 1) - u * 4, 1 + 3 * u, 1); }
    if (!calm && up > 0.55) shake = Math.max(shake, 0.05);
  }
  // BOSS-8: in the last part of its way up the fort breaks the surface.
  function drawRise(s) {
    const from = 0.55, u = (riseShare(s) - from) / (1 - from), i = bossIndex(s);
    if (u <= 0 || i < 0) return;
    const spr = foeSprites[s.foes.type[i]], x = s.foes.x[i], y = s.foes.y[i], down = (1 - Math.min(1, u * 1.15)) ** 2;
    sinking(x, y + 10, spr.w, spr.anchor[1] + 10, down, d => bank.draw(b, spr, spr.frames[bank.frameAt(spr, time)], x, y + d));
  }
  // ANIM-5: a boss breaks up: blasts all over it while it goes down.
  function drawWreck(x, y, type, age) {
    const spr = defs[type].whirl ? foeSprites[type] : FORT_LOOKS.at(-1), W = wreck(age), blast = ARMS[BLASTS.keg[0]], tall = spr.anchor[1];
    const rows = spr.dirs ? spr.frames[0][0] : spr.frames[0];
    sinking(x, y, spr.w, tall, W.down, d => bank.draw(b, spr, rows, x, y + d, false, age < 0.08));
    for (const [across, up, since] of W.blasts) { const fr = Math.floor(since * blast.fps); if (fr < blast.frames.length) bank.draw(b, blast, blast.frames[fr], x + across * spr.w, y - up * tall * (1 - W.down)); }
  }
  // ANIM-6: the ship goes down with all it carries.
  function sinkShip(p, dir, fr, look) {
    const down = Math.min(1, endAge / MOTION.downSec) ** 2;
    if (down < 1) sinking(p.x, p.y + 5, ship.w, ship.anchor[1] + 5, down, d => drawDressed(b, bank, ship, p.x, p.y + d, dir, fr, look, endAge < 0.08));
  }

  // Circles in whole game pixels, like the sprites: a filled one, and an outline `w` px wide.
  function disc(cx, cy, r) {
    cx = Math.round(cx); cy = Math.round(cy);
    for (let y = -Math.floor(r); y <= r; y++) { const h = Math.floor(Math.sqrt(r * r - y * y)); b.fillRect(cx - h, cy + y, 2 * h + 1, 1); }
  }
  function ring(cx, cy, r, w) {
    cx = Math.round(cx); cy = Math.round(cy);
    const n = Math.ceil(r * 6);
    for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; b.fillRect(cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), w, w); }
  }

  // WHIRL-2, WHIRL-4: the whirlpool, and flecks of foam that show how far it pulls.
  function drawWhirl(w) {
    const spr = BOSS.whirlpool, reach = data.whirl.pullPx;
    b.fillStyle = sea.foam; b.globalAlpha = 0.55;
    for (let k = 0; k < 42; k++) {
      const u = (time * 0.28 + k * 0.381966) % 1, d = reach - (reach - 34) * u, a = k * 2.399963 + time * 0.5 + 2.6 * u;
      const x = Math.round(w.x + Math.cos(a) * d), y = Math.round(w.y + Math.sin(a) * d);
      b.fillRect(x, y, u > 0.5 ? 3 : 2, 1);
    }
    b.globalAlpha = 1;
    bank.draw(b, spr, spr.frames[bank.frameAt(spr, time)], w.x, w.y);
  }

  // Attacks show on the water first: a red shape that fills up until it lands.
  function drawWarning(w) {
    const u = Math.min(1, w.age / w.ticks);
    if (w.shape === 'gap' || w.shape === 'spin' || w.shape === 'bubbles') { drawTell(w, u); return; }
    const path = k => {
      b.beginPath();
      if (w.shape === 'lane') {
        const c = Math.cos(w.a), n = Math.sin(w.a), h = w.wide / 2, L = w.len * k;
        b.moveTo(w.x - n * h, w.y + c * h); b.lineTo(w.x + c * L - n * h, w.y + n * L + c * h);
        b.lineTo(w.x + c * L + n * h, w.y + n * L - c * h); b.lineTo(w.x + n * h, w.y - c * h);
      } else if (w.shape === 'arc') { b.moveTo(w.x, w.y); b.arc(w.x, w.y, w.r * k, w.a - w.spread / 2, w.a + w.spread / 2); } else b.arc(w.x, w.y, w.r * k, 0, 2 * Math.PI);
      b.closePath();
    };
    b.fillStyle = w.ink ? sea.ink : sea.red; b.strokeStyle = w.ink ? sea.ink : sea.red; b.lineWidth = 2;
    b.globalAlpha = 0.16; path(1); b.fill();
    b.globalAlpha = 0.34; path(u); b.fill();
    b.globalAlpha = 1; path(1); b.stroke();
    if (w.bolt && w.ticks - w.age <= 7) for (const [col, wide] of [[sea.gold, 3], [sea.white, 1]]) { // POS-5: down it comes
      b.strokeStyle = col; b.lineWidth = wide; b.beginPath(); b.moveTo(w.x + 14, w.y - 110);
      for (let k = 1; k <= 7; k++) b.lineTo(w.x + (k < 7 ? (k % 2 ? -7 : 8) + 14 * (1 - k / 7) : 0), w.y - 110 * (1 - k / 7));
      b.stroke();
    }
  }

  // BONE-4: sparks run from each of the crew to the ship they mend.
  function drawMend(s, A) {
    const f = s.foes, i = foeAt(f, A.uid, 0);
    if (i < 0) return;
    for (let j = 0; j < f.n; j++) {
      if (j === i || f.hp[j] <= 0) continue;
      const dx = f.x[i] - f.x[j], dy = f.y[i] - f.y[j], n = Math.max(3, Math.round(Math.hypot(dx, dy) / 9));
      for (let k = 0; k < n; k++) { const u = (k / n + time * 0.9) % 1; b.fillStyle = k % 2 ? sea.gold : sea.white; disc(f.x[j] + dx * u, f.y[j] + dy * u - Math.sin(u * Math.PI) * 14, k % 2 ? 2 : 1); }
    }
  }

  // DAVY-4: the water runs to the boss: flecks of foam that stretch as they near it.
  function drawPull(s, A) {
    const f = s.foes, i = foeAt(f, A.uid, 0);
    if (i < 0) return;
    b.save(); b.beginPath(); b.arc(A.x, A.y, A.r + 4, 0, 2 * Math.PI); b.clip();
    b.strokeStyle = sea.foam; b.lineWidth = 1;
    for (let k = 0; k < 48; k++) {
      const a = k * 2.399963, u = (time * 0.45 + k * 0.754878) % 1, d = 2 * A.r * (1 - u) + 20, long = 5 + 8 * u, c = Math.cos(a), n = Math.sin(a);
      b.globalAlpha = 0.7 * Math.min(1, u * 4);
      b.beginPath(); b.moveTo(f.x[i] + c * d, f.y[i] + n * d); b.lineTo(f.x[i] + c * (d + long), f.y[i] + n * (d + long)); b.stroke();
    }
    b.restore(); b.globalAlpha = 1;
  }

  // WILD-3: the rogue wave, a wall of water with foam breaking along its front.
  function drawWave(q) {
    const T = data.hazards.wave.thickPx, c = Math.cos(q.a), n = Math.sin(q.a), h = q.wide / 2;
    const band = (from, to, color, alpha) => {
      b.fillStyle = color; b.globalAlpha = alpha; b.beginPath();
      for (const [d, side] of [[from, -h], [to, -h], [to, h], [from, h]]) b.lineTo(q.x + c * (q.at + d) - n * side, q.y + n * (q.at + d) + c * side);
      b.closePath(); b.fill();
    };
    band(-T / 2 - 14, -T / 2, sea.foam, 0.25); // the wash behind it
    band(-T / 2, T / 2, sea.swell, 0.9);
    band(-T / 6, T / 2, sea.shallows, 0.95);
    b.globalAlpha = 1;
    for (let pass = 0; pass < 2; pass++) for (let k = 0, side = -h; side <= h; side += 5, k++) {
      const up = Math.sin(k * 1.9 + time * 9) * 2, d = T / 2 - 2 + up - pass * 2;
      b.fillStyle = pass ? sea.white : sea.foam;
      disc(q.x + c * (q.at + d) - n * side, q.y + n * (q.at + d) + c * side, (pass ? 2 : 4) + (k % 3 === 0 ? 1 : 0));
    }
  }

  // WILD-8, WILD-9: the tornado, a funnel of turning bands, and flecks of foam that show how far it reaches.
  function drawTornado(q) {
    const N = data.hazards.tornado, t = q.age / data.sim.tickHz, up = Math.min(1, t / N.formSec), left = N.formSec + N.staySec - t, all = Math.min(up, Math.max(0, left)), x = Math.round(q.x), y = Math.round(q.y);
    b.fillStyle = sea.foam; b.globalAlpha = 0.6 * all;
    for (let k = 0; k < 36; k++) {
      const u = (time * 0.5 + k * 0.381966) % 1, d = N.reachPx - (N.reachPx - N.corePx) * u, a = k * 2.399963 + time * 2.2 + 3 * u;
      b.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), u > 0.5 ? 3 : 2, 1);
    }
    b.globalAlpha = up < 1 ? 0.4 : 0.9; b.fillStyle = sea.red; ring(x, y, N.corePx, 1);
    const levels = Math.round(17 * all);
    for (let k = 0; k < levels; k++) {
      const r = 6 + k * 1.25 + (k > 13 ? (k - 13) * 2 : 0), cx = x + Math.round(Math.sin(time * 5 + k * 0.45) * (1 + k * 0.18)), top = y - k * 3;
      b.globalAlpha = 0.82;
      for (let row = 0; row < 3; row++) {
        const w = Math.round(r - (row === 0 ? 1 : 0));
        b.fillStyle = sea.slate[1]; b.fillRect(cx - w, top - 2 + row, 2 * w, 1);
        b.fillStyle = sea.slate[0]; b.fillRect(cx + Math.round(w * 0.35), top - 2 + row, Math.round(w * 0.65), 1);
      }
      b.globalAlpha = 1; // light streaks run round it, right to left across the front
      for (let j = 0; j < 2; j++) { const v = 1 - (time * 1.9 + k * 0.21 + j * 0.5) % 1, len = Math.max(2, Math.round(r * 0.5)); b.fillStyle = j ? sea.slate[2] : sea.white; b.fillRect(cx - Math.round(r) + Math.round(v * (2 * r - len)), top - 1, len, 1); }
    }
    b.fillStyle = sea.white; b.globalAlpha = 0.9 * all;
    for (let k = 0; k < 9; k++) { const a = k * 0.7 + time * 7; disc(x + Math.cos(a) * 9, y + 1 + Math.sin(a) * 4, k % 3 === 0 ? 2 : 1); }
    b.globalAlpha = 1;
  }

  // WILD-4, WILD-6: the water boils where spiky rocks will rise; once up, they have a health bar.
  function drawSpikes(f, i) {
    const x = Math.round(f.x[i]), y = Math.round(f.y[i]), R = data.hazards.rocks, D = data.hazards.spikyRock;
    if (f.act[i]) { b.fillStyle = sea.red; ring(x, y, f.r[i] + 2, 1); drawTell({ shape: 'bubbles', x, y, r: f.r[i] }, Math.min(1, f.timer[i] / R.riseSec)); return; }
    const spr = foeSprite(D.sprite), up = Math.min(1, (f.timer[i] - R.riseSec) * 6), left = R.riseSec + R.staySec - f.timer[i];
    if (left < 2 && Math.floor(time * 8) % 2) b.globalAlpha = 0.5; // about to go
    bank.draw(b, spr, spr.frames[bank.frameAt(spr, time, f.uid[i] * 0.3)], x, y + Math.round((1 - up) * 6), false, f.flash[i] > 0);
    b.globalAlpha = 1;
    const w = 20, top = y - spr.anchor[1] - 5, hp = f.hp[i] / f.full[i];
    b.fillStyle = sea.ink; b.fillRect(x - w / 2 - 1, top - 1, w + 2, 4);
    b.fillStyle = sea.red; b.fillRect(x - w / 2, top, Math.max(1, Math.round(w * Math.min(1, hp))), 2);
  }

  // The warnings that only tell (BOSS-16 to BOSS-18).
  function drawTell(w, u) {
    const slice = (r0, r1, a0, a1) => { b.beginPath(); b.arc(w.x, w.y, r1, a0, a1); b.arc(w.x, w.y, r0, a1, a0, true); b.closePath(); };
    if (w.shape === 'bubbles') { // the water boils
      b.fillStyle = sea.foam;
      ring(w.x, w.y, w.r * (0.5 + 0.5 * u), 1);
      for (let k = 0; k < 6; k++) { const a = k * 2.4 + 1, v = (time * 2 + k * 0.17) % 1; disc(w.x + Math.cos(a) * w.r * 0.6, w.y + Math.sin(a) * w.r * 0.5 - v * 5, 1 + 2 * v * u); }
      return;
    }
    const r0 = data.boss.radiusPx + 2, h = w.spread / 2;
    b.fillStyle = sea.red;
    b.globalAlpha = 0.25 + 0.25 * Math.sin(time * 22); disc(w.x, w.y, r0 + 3 * u); // the glow
    b.globalAlpha = 1; ring(w.x, w.y, r0 + 3 * u, 2);
    if (w.shape === 'gap') { // red all round but for the gap, which has a gold edge and arrows
      b.globalAlpha = 0.12 + 0.2 * u; slice(r0, w.r, w.a + h, w.a - h + 2 * Math.PI); b.fill();
      b.globalAlpha = 1; b.strokeStyle = sea.gold; b.lineWidth = 2; slice(r0, w.r, w.a - h, w.a + h); b.stroke();
      b.fillStyle = sea.gold;
      for (let k = 0; k < 4; k++) { const r = r0 + 14 + k * 24 + (time * 24) % 24, c = Math.cos(w.a), n = Math.sin(w.a); for (const side of [-1, 1]) for (let j = 0; j < 6; j++) b.fillRect(Math.round(w.x + c * (r - j) - n * side * j), Math.round(w.y + n * (r - j) + c * side * j), 2, 2); }
      return;
    }
    // Two arms, with the water they will sweep first filling up the way they turn.
    for (const side of [Math.PI / 2, -Math.PI / 2]) {
      const a = w.a + side, e = a + w.dir * 0.9 * u;
      b.globalAlpha = 0.28; slice(r0, 400, Math.min(a, e), Math.max(a, e)); b.fill();
      b.globalAlpha = 1; for (let r = r0; r < 200; r += 5) b.fillRect(Math.round(w.x + Math.cos(e) * r), Math.round(w.y + Math.sin(e) * r), 2, 2);
    }
  }

  function drawInk(s) { // KRAK-5
    b.fillStyle = sea.ink;
    for (const k of s.inks) {
      b.globalAlpha = Math.min(0.7, k.left / 40);
      disc(k.x, k.y, k.r);
      for (let j = 0; j < 7; j++) { const a = j * 0.9 + k.x; disc(k.x + Math.cos(a) * k.r * 0.86, k.y + Math.sin(a) * k.r * 0.86, 5); }
    }
    b.globalAlpha = 1;
  }

  // KRAK-2: an arm lying where it slammed, thick at the root, with a slow ripple.
  function drawDownArm(s, i) {
    const f = s.foes, a = f.hy[i], len = data.whirlBosses[s.arena.boss].reachPx, white = f.flash[i] > 0;
    const c = Math.cos(a), n = Math.sin(a);
    const last = arms[0].frames[0].data ? 2 : 1; // the pictures (LOOK-6) have their barnacles on a frame of their own, on top of all the rest
    for (let pass = 0; pass <= last; pass++) for (let d = len - 3; d >= 0; d -= 3) {
      const third = Math.round(d / 3) % 3 === 0; if (pass === 2 && !third) continue;
      const u = d / len, spr = arms[Math.min(3, Math.floor(u * 4))], side = Math.sin(d * 0.13 + time * 5) * 2.4 * u;
      bank.draw(b, spr, spr.frames[last === 2 ? pass : pass && third ? 2 : pass], f.x[i] + c * d - n * side, f.y[i] + n * d + c * side, false, white);
    }
  }

  // WHIRL-9: the storm all round the arena.
  function drawArenaWall(A, camX, camY) {
    b.globalAlpha = 0.86;
    b.fillStyle = sea.storm[Math.floor(time * EFFECTS.stormCloud.fps) % sea.storm.length];
    b.beginPath(); b.rect(camX, camY, bufW, bufH); b.arc(A.x, A.y, A.r + 4, 0, 2 * Math.PI, true); b.fill('evenodd');
    b.globalAlpha = 1;
    const puff = EFFECTS.stormPuff, nf = puff.frames.length, n = Math.round(2 * Math.PI * A.r / LOOK.stormPuffGapPx);
    for (let k = 0; k < n; k++) {
      const a = k / n * 2 * Math.PI + time * 0.05, r = A.r + 5 + (k * 7) % 3 * 2, x = A.x + Math.cos(a) * r, y = A.y + Math.sin(a) * r;
      if (x < camX - 16 || x > camX + bufW + 16 || y < camY - 16 || y > camY + bufH + 16) continue;
      bank.draw(b, puff, puff.frames[(Math.floor(time * puff.fps) + k) % nf], x, y);
    }
  }

  // The ship's shots: `chains` picks the Chain Shot's, or all the others.
  function drawShots(sh, chains) {
    for (let i = 0; i < sh.n; i++) {
      const spr = shotSprites[sh.src[i]];
      if (CHAINS().includes(spr) !== chains) continue;
      bank.draw(b, spr, spr.frames[spr.frames.length > 1 ? bank.frameAt(spr, time, i * 0.7) : 0], sh.x[i], sh.y[i] - 3);
    }
  }

  // A foe's pool index by uid, or -1 (it has sunk). `at` is where the sim last found it.
  function foeAt(f, uid, at) {
    if (at < f.n && f.uid[at] === uid) return at;
    for (let i = 0; i < f.n; i++) if (f.uid[i] === uid) return i;
    return -1;
  }

  // GUN-16: boarders fight on their foe's deck. The landing is instant in the rules, so the leap
  // out (and home again) is only drawn: an arc, the first picture going up, the second coming down.
  function drawBoarders(s) {
    const bd = s.boarders, f = s.foes, man = ARMS.boarder, hz = data.sim.tickHz;
    for (let i = 0; i < bd.n; i++) {
      const e = foeAt(f, bd.uid[i], bd.at[i]), since = (s.tick - bd.landed[i]) / hz;
      const up = e < 0 ? 4 : Math.round(foeSprites[f.type[e]].anchor[1] * 0.3); // how high the deck is
      const x = e < 0 ? bd.x[i] : f.x[e], y = (e < 0 ? bd.y[i] : f.y[e]) - up;
      if (since < LOOK.leapSec) drawLeap(bd.fx[i], bd.fy[i] - 6, x, y, since / LOOK.leapSec);
      else bank.draw(b, man, man.frames[bank.frameAt(man, time, bd.uid[i] * 1.3)], x, y, bd.uid[i] % 2 === 1);
    }
    for (let i = 0; i < fx.n; i++) if (fx.kind[i] === FX.HOME && fx.age[i] < LOOK.leapSec) drawLeap(fx.x[i], fx.y[i] - 6, s.ship.x, s.ship.y - 6, fx.age[i] / LOOK.leapSec);
  }
  function drawLeap(x0, y0, x1, y1, u) {
    const L = ARMS.boarderLeap;
    bank.draw(b, L, L.frames[u < 0.5 ? 0 : 1], x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 4 * LOOK.leapUpPx * u * (1 - u), x1 < x0);
  }

  // GUN-15: every hook flies out (drawing only: the hit is instant), then holds tight: on the
  // dragged foe for the drag, or for a moment where it struck a foe it sank or the boss.
  function drawHooks(s) {
    const h = s.harpoons, f = s.foes, fly = LOOK.hookFlySec;
    for (let i = 0; i < fx.n; i++) {
      if (fx.kind[i] !== FX.HOOK) continue;
      const age = fx.age[i];
      if (age < fly) drawHook(s.ship, fx.x[i], fx.y[i], age / fly, LOOK.ropeSagPx);
      else if (!fx.v[i] && age < LOOK.hookHoldSec) drawHook(s.ship, fx.x[i], fx.y[i], 1, 0);
    }
    for (let i = 0; i < h.n; i++) {
      const e = foeAt(f, h.uid[i], h.at[i]);
      if (e >= 0 && (s.tick - h.since[i]) / data.sim.tickHz >= fly) drawHook(s.ship, f.x[e], f.y[e], 1, 0);
    }
  }
  // The harpoon, `u` of the way from the ship to its foe at (x, y), and the rope: a dark edge
  // first, then light and mid strands in turn, one stamp every 2 px (art/README.md).
  function drawHook(p, x, y, u, sag) {
    const spr = ARMS.harpoon, rope = ARMS.rope, a = Math.atan2(y - p.y, x - p.x), dir = dirIndex(a, spr.dirs);
    const x0 = p.x + Math.cos(a) * 8, y0 = p.y - 6 + Math.sin(a) * 4;
    const hx = x0 + (x - x0) * u, hy = y0 + (y - LOOK.hookUpPx - y0) * u;
    const dx = hx + spr.eye[dir][0] - x0, dy = hy + spr.eye[dir][1] - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2));
    if (dx * Math.cos(a) + dy * Math.sin(a) > 0) { // not when the foe is right alongside
      for (let pass = 0; pass < 2; pass++) for (let k = 0; k <= n; k++) {
        const t = k / n;
        bank.draw(b, rope, rope.frames[pass ? 1 + (k >> 1) % 2 : 0], x0 + dx * t, y0 + dy * t + 4 * sag * t * (1 - t));
      }
    }
    bank.draw(b, spr, spr.frames[dir][0], hx, hy);
  }

  // The storm wall (pass 3): Heron's storm tile behind the wall line at part
  // opacity (foes under it still show), billowing puffs along the line, and a
  // lightning strike now and then. All in world px.
  function drawStorm(st, camX, camY) {
    const L = 4 * (bufW + bufH), ux = st.ux, uy = st.uy, vx = -uy, vy = ux;
    const px = ux * st.wall, py = uy * st.wall;
    b.globalAlpha = LOOK.stormAlpha;
    b.fillStyle = sea.storm[Math.floor(time * EFFECTS.stormCloud.fps) % sea.storm.length];
    b.beginPath();
    b.moveTo(px + vx * L, py + vy * L); b.lineTo(px - vx * L, py - vy * L);
    b.lineTo(px - vx * L - ux * L, py - vy * L - uy * L); b.lineTo(px + vx * L - ux * L, py + vy * L - uy * L);
    b.closePath(); b.fill();
    b.globalAlpha = 1;
    // Puffs along the line, only where it crosses the screen.
    const cx = camX + bufW / 2, cy = camY + bufH / 2, along = (cx - px) * vx + (cy - py) * vy;
    const gap = LOOK.stormPuffGapPx, half = Math.ceil((bufW + bufH) / gap), base = Math.floor(along / gap);
    const puff = EFFECTS.stormPuff, nf = puff.frames.length;
    for (let k = base - half; k <= base + half; k++) {
      const t = k * gap, back = LOOK.stormPuffBackPx + ((k * 7) % 3 + 3) % 3 * 2;
      const x = px + vx * t - ux * back, y = py + vy * t - uy * back;
      if (x < camX - 16 || x > camX + bufW + 16 || y < camY - 16 || y > camY + bufH + 16) continue;
      bank.draw(b, puff, puff.frames[(Math.floor(time * puff.fps) + ((k % nf) + nf)) % nf], x, y);
    }
    // A strike every lightningEverySec, at a spot along the line picked from the strike's number.
    const bolt = EFFECTS.lightning, every = LOOK.lightningEverySec, n = Math.floor(time / every), age = time - n * every;
    const fr = Math.floor(age * bolt.fps);
    if (fr < bolt.frames.length) {
      const t = along + (((n * 97) % 21) - 10) * 12;
      bank.draw(b, bolt, bolt.frames[fr], px + vx * t - ux * 14, py + vy * t - uy * 14);
    }
  }

  // Paint a leg's sprites ahead, a few a frame (RUN-11). True once they are all ready.
  const prepare = (leg, budgetMs) => seas.prepare(paletteOf(data, leg), budgetMs);
  // SEA-1: the sea to draw from now on, and the one to work out ahead.
  const setWater = name => { style = name; };
  const prepareWater = (name, budgetMs) => waves.prepare(name, budgetMs);
  // ISLE-9: the same waves round the start island, always in the sunny colours. False until they are worked out.
  let isleTiles = {};
  const isleColors = Object.fromEntries(['B', 'b', 'a', 'A', 'L'].map(c => [c, PALETTES.sunny.colors[LEGEND[c]]]));
  const isleSea = (g, x, y, w, h, sec, name, slow) => waves.ready(name) && (waves.draw(g, x, y, w, h, sec, name, isleColors, isleTiles, slow), true);
  const freeIsleSea = () => { for (const t of Object.values(isleTiles)) for (const c of t) if (c) c.width = c.height = 0; isleTiles = {}; }; // Safari is slow to free them by itself (RUN-11)
  return { draw, resize, prepare, setWater, prepareWater, isleSea, freeIsleSea, cover: px => { covered = px; }, get info() { return { seaSec, time, water: style, waterReady: waves.ready(style), arrow: arrowAt, scale, bufW, bufH, palette: seas.current, held: seas.names, ready: seas.ready(seas.current), jobs: jobs.length, ship: dressed, painted: bank ? bank.painted : 0 }; } };
}
