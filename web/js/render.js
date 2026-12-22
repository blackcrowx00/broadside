// Canvas 2D renderer. Reads the simulation; never changes it.
//
// Everything is drawn 1:1 into a small buffer of game pixels (a little more
// than the 360 × 165 reference view), then the buffer is copied to the screen
// at a whole-number scale with smoothing off, so the pixel art stays crisp.
// Only things on screen are drawn. Visual-only effects (muzzle flashes,
// smoke, hit sparks, splashes) are a small pool fed by the sim's events.
import { EV, MOVE, isDiving, foeTypes, dmgIdsOf, weaponKind } from '../engine/sim.js';
import { createSpriteBank, rotateGrid } from './sprites.js';
import { createSeas, paletteOf } from './seas.js';
import { PALETTES, LEGEND } from '../art/palettes.js';
import { pixelScale, dirIndex } from './view.js';
import { buoyArrow } from './hud.js';
import * as BOSS from '../art/sprites/boss.js';
import * as PORT from '../art/sprites/port.js';
import * as PLAYER from '../art/sprites/player.js';
import * as ENEMIES from '../art/sprites/enemies.js';
import * as PICKUPS from '../art/sprites/pickups.js';
import * as EFFECTS from '../art/sprites/effects.js';
import * as TILES from '../art/sprites/tiles.js';
import * as ARMS from '../art/sprites/weapons.js';
import * as SINKING from '../art/sprites/sinking.js';

const FX_MAX = 160;
const FX = { FLASH: 1, SMOKE: 2, HIT: 3, SPLASH: 4, BLAST: 5, SHELL_BLAST: 6, SINK: 7, CRATE: 8 };
// Drawing-only settings for Heron's pass 3 sprites (kegs, parrots, shells,
// blasts, the chest, the storm wall, sinking foes).
const LOOK = { shadow: { sunny: 'rgba(20, 10, 30, 0.35)' }, shadowAlpha: 0.45, shellArcPx: 26, stormAlpha: 0.62, stormPuffGapPx: 11, stormPuffBackPx: 4, lightningEverySec: 2.3 };
const BLASTS = { keg: ['kegBlast26', 'kegBlast34'], shell: ['shellBlast26', 'shellBlast34'] };
// The blast sprite drawn nearest the blast's radius.
const blastSprite = (kind, radius) => BLASTS[kind].map(n => ARMS[n]).reduce((a, c) => (Math.abs(c.r - radius) < Math.abs(a.r - radius) ? c : a));

export function createRenderer(canvas, data) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const buf = document.createElement('canvas');
  const b = buf.getContext('2d', { alpha: false });
  const shipSprite = PLAYER.sloop;
  const foeSprites = foeTypes(data).defs.map(f => (f.boss ? BOSS[f.sprite] : ENEMIES[f.sprite]));
  const sinkSprites = foeTypes(data).defs.map(f => SINKING[f.sprite] || null); // the boss has none: the run ends
  const shellBlast = dmgIdsOf(data).map(id => weaponKind(data, id) === 'mortar'); // by a blast event's source (k)
  const SHOT = { swivel: ARMS.swivelBall, grapeshot: ARMS.grapePellet, chain: ARMS.chain8 }; // the rest fire cannonballs
  const shotSprites = dmgIdsOf(data).map(id => SHOT[weaponKind(data, id)] || PICKUPS.cannonball); // by a shot's source (src)
  const bossShot = foeTypes(data).defs.map(f => !!f.boss); // by a foe shot's kind
  // The safe areas in CSS px (STORM-8), read from the page's --safe-* variables.
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:var(--safe-t) var(--safe-r) var(--safe-b) var(--safe-l)';
  document.body.append(probe);
  let safe = [0, 0, 0, 0], dpr = 1, safeAt = -1;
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
  const makeSea = name => {
    const bank = createSpriteBank(name);
    const pattern = rows => b.createPattern(bank.get(rows), 'repeat');
    const foam = parseInt(PALETTES[name].colors[LEGEND.L].slice(1), 16);
    return { bank, water: water.frames.map(pattern), storm: EFFECTS.stormCloud.frames.map(pattern),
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
  need(shipSprite, { white: true });
  for (const spr of new Set(foeSprites)) need(spr, { flip: !spr.dirs, white: true });
  for (const spr of new Set(sinkSprites)) if (spr) need(spr, { flip: true });
  for (const fl of flashes) for (const rows of fl.frames) jobs.push([rows]);
  need(ARMS.parrot, { flip: true });
  for (const spr of [PORT.portBuoy, EFFECTS.smoke, EFFECTS.splash, EFFECTS.hit, EFFECTS.crateOpen, EFFECTS.stormPuff, EFFECTS.lightning,
    PICKUPS.gemSmall, PICKUPS.gemMedium, PICKUPS.gemLarge, PICKUPS.doubloon, PICKUPS.healthPack, PICKUPS.chest, PICKUPS.crate, PICKUPS.cannonball,
    ARMS.swivelBall, ARMS.grapePellet, ARMS.chain8, EFFECTS.slowed, ARMS.powderKeg, ARMS.mortarShell, ARMS.bossShot, ARMS.foeBall, ...Object.values(BLASTS).flat().map(n => ARMS[n])]) need(spr);
  const seas = createSeas(makeSea, jobs, () => performance.now());
  let sea = null, bank = null; // the ones being drawn, set by draw()
  const hudBank = createSpriteBank('sunny'); // the Port Buoy arrow is part of the HUD, which stays Sunny

  let scale = 1, bufW = 0, bufH = 0, time = 0, shake = 0;
  const fx = { n: 0, kind: new Uint8Array(FX_MAX), x: new Float32Array(FX_MAX), y: new Float32Array(FX_MAX), v: new Float32Array(FX_MAX), age: new Float32Array(FX_MAX) };
  let fxNext = 0, lastShipX = 0;
  const order = new Int32Array(data.limits.foes);
  let hurtFlash = 0;

  function pushFx(kind, x, y, v = 0) {
    const i = fxNext; fxNext = (fxNext + 1) % FX_MAX; if (fx.n < FX_MAX) fx.n++;
    fx.kind[i] = kind; fx.x[i] = x; fx.y[i] = y; fx.v[i] = v; fx.age[i] = 0;
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    dpr = devicePixelRatio || 1;
    const v = pixelScale(w, h, dpr, data.view.refW, data.view.refH);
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
      } else if (t === EV.FOE_FIRE) {
        pushFx(FX.SMOKE, ev.x[i], ev.y[i], 0);
      } else if (t === EV.HIT) pushFx(FX.HIT, ev.x[i], ev.y[i] - 4);
      else if (t === EV.SINK || t === EV.STORM_SINK) {
        // pass 3: the foe goes under (facing the ship, as it was chasing it), with a splash
        const k = ev.k[i];
        if (sinkSprites[k]) pushFx(FX.SINK, ev.x[i], ev.y[i], (k + 1) * (ev.x[i] > lastShipX ? -1 : 1));
        else pushFx(FX.SPLASH, ev.x[i], ev.y[i]);
      } else if (t === EV.SPLASH) pushFx(FX.SPLASH, ev.x[i], ev.y[i]);
      else if (t === EV.CRATE_OPEN) pushFx(FX.CRATE, ev.x[i], ev.y[i]); // a crate breaks open (HEAL-5)
      else if (t === EV.HURT) { shake = 0.18; hurtFlash = 0.12; }
      else if (t === EV.BLAST) {
        pushFx(shellBlast[ev.k[i]] ? FX.SHELL_BLAST : FX.BLAST, ev.x[i], ev.y[i], ev.v[i]);
      }
      else if (t === EV.LOB) pushFx(FX.SMOKE, ev.x[i], ev.y[i], 0);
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

  function draw(s, frameDt) {
    time += frameDt;
    sea = seas.use(paletteOf(data, s.leg)); // RUN-11: the leg number changes at Cast Off, and the colours with it
    bank = sea.bank;
    drainEvents(s);
    const p = s.ship;
    lastShipX = p.x;
    let camX = Math.round(p.x - bufW / 2), camY = Math.round(p.y - bufH / 2);
    if (shake > 0) { shake -= frameDt; camX += Math.round(Math.sin(shake * 90) * 2); camY += Math.round(Math.cos(shake * 70) * 2); }
    if (hurtFlash > 0) hurtFlash -= frameDt;

    // Sea: one pattern fill, scrolled with the camera.
    const wf = Math.floor(time * water.fps) % sea.water.length;
    b.setTransform(1, 0, 0, 1, 0, 0);
    const ox = ((camX % 16) + 16) % 16, oy = ((camY % 16) + 16) % 16;
    b.translate(-ox, -oy);
    b.fillStyle = sea.water[wf];
    b.fillRect(0, 0, bufW + 16, bufH + 16);
    b.setTransform(1, 0, 0, 1, -camX, -camY);

    const m = 40, x0 = camX - m, x1 = camX + bufW + m, y0 = camY - m, y1 = camY + bufH + m;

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
    drawPool(s.gems, gemSprite, x0, y0, x1, y1, 0);
    drawPool(s.coins, () => PICKUPS.doubloon, x0, y0, x1, y1, 0.5);
    drawPool(s.packs, () => PICKUPS.healthPack, x0, y0, x1, y1, 0.2);
    // Chests (FOE-5), afloat.
    drawPool(s.chests, () => PICKUPS.chest, x0, y0, x1, y1, 0.1);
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

    // Foes, back to front.
    const f = s.foes;
    let n = 0;
    for (let i = 0; i < f.n; i++) {
      const x = f.x[i], y = f.y[i];
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      order[n++] = i;
    }
    const sorted = order.subarray(0, n).sort((a, c) => f.y[a] - f.y[c]);
    let shipDrawn = false;
    const drawShip = () => {
      shipDrawn = true;
      const dir = dirIndex(p.heading, shipSprite.dirs);
      const frames = shipSprite.frames[dir];
      const moving = Math.hypot(p.vx, p.vy) > 1;
      const fr = moving ? bank.frameAt(shipSprite, time) : 0;
      bank.draw(b, shipSprite, frames[fr], p.x, p.y, false, hurtFlash > 0);
    };
    for (let k = 0; k < n; k++) {
      const i = sorted[k];
      if (!shipDrawn && f.y[i] > p.y) drawShip();
      const spr = foeSprites[f.type[i]];
      const t = time + (f.uid[i] % 7) * 0.13;
      const white = f.flash[i] > 0;
      let mx = f.mvx[i], my = f.mvy[i];
      if (Math.abs(mx) < 0.05 && Math.abs(my) < 0.05) { mx = p.x - f.x[i]; my = p.y - f.y[i]; }
      const diving = isDiving(s, i);
      if (diving) b.globalAlpha = 0.35;
      if (spr.dirs) { // the pirate sloop: 8 drawn directions, never mirrored
        const frames = spr.frames[dirIndex(Math.atan2(my, mx), spr.dirs)];
        bank.draw(b, spr, frames[bank.frameAt(spr, t)], f.x[i], f.y[i], false, white);
      } else {
        const flip = f.mv[i] === MOVE.swimPast ? f.hx[i] < 0 : mx < 0;
        bank.draw(b, spr, spr.frames[bank.frameAt(spr, t)], f.x[i], f.y[i], flip, white);
      }
      if (diving) b.globalAlpha = 1;
    }
    if (!shipDrawn) drawShip();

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
    const pp = s.parrots, bird = ARMS.parrot;
    for (let i = 0; i < pp.n; i++) bank.draw(b, bird, bird.frames[bank.frameAt(bird, time, i * 1.5)], pp.x[i], pp.y[i] - 4, pp.y[i] > p.y);

    // The storm wall (STORM-4): everything behind the line is under the storm.
    if (s.storm) drawStorm(s.storm, camX, camY);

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
      } else if (k === FX.HIT) {
        const spr = EFFECTS.hit, fr = Math.floor(fx.age[i] * spr.fps);
        if (fr < spr.frames.length) bank.draw(b, spr, spr.frames[fr], fx.x[i], fx.y[i]);
      }
    }

    drawShots(s.shots, true); // chains go over the hit sparks, or a crowd's sparks would hide them

    // Slowed foes (GUN-14): a marker just over each one's drawing. Not on a diving mermaid.
    for (let k = 0; k < n; k++) {
      const i = sorted[k];
      if (f.slowLeft[i] <= 0 || f.hp[i] <= 0 || isDiving(s, i)) continue;
      const spr = EFFECTS.slowed;
      bank.draw(b, spr, spr.frames[bank.frameAt(spr, time, f.uid[i] * 0.37)], f.x[i], f.y[i] - foeSprites[f.type[i]].anchor[1] - 1);
    }

    // STORM-8: the arrow to the buoy while it is off the drawn screen, inside the safe areas.
    if (s.storm && s.mode !== 'over') {
      if (time - safeAt > 0.5 || time < safeAt) { safeAt = time; readSafe(); } // the safe areas can change (rotation, page styles)
      const k = dpr / scale; // game px per CSS px
      const a = buoyArrow({ w: canvas.width / scale, h: canvas.height / scale, cx: p.x - camX, cy: p.y - camY,
        bx: s.storm.bx - camX, by: s.storm.by - camY, safe: safe.map(v => v * k), inset: data.hud.buoyArrowInsetPx * k });
      if (a.show) {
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

  // The ship's shots: `chains` picks the Chain Shot's, or all the others.
  function drawShots(sh, chains) {
    for (let i = 0; i < sh.n; i++) {
      const spr = shotSprites[sh.src[i]];
      if ((spr === SHOT.chain) !== chains) continue;
      bank.draw(b, spr, spr.frames[spr.frames.length > 1 ? bank.frameAt(spr, time, i * 0.7) : 0], sh.x[i], sh.y[i] - 3);
    }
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
  return { draw, resize, prepare, get info() { return { scale, bufW, bufH, palette: seas.current, held: seas.names, ready: seas.ready(seas.current), jobs: jobs.length, painted: bank ? bank.painted : 0 }; } };
}
