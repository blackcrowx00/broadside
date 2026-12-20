// Canvas 2D renderer. Reads the simulation; never changes it.
//
// Everything is drawn 1:1 into a small buffer of game pixels (a little more
// than the 360 × 165 reference view), then the buffer is copied to the screen
// at a whole-number scale with smoothing off, so the pixel art stays crisp.
// Only things on screen are drawn. Visual-only effects (muzzle flashes,
// smoke, hit sparks, splashes) are a small pool fed by the sim's events.
import { EV, MOVE, isDiving } from '../engine/sim.js';
import { createSpriteBank, rotateGrid } from './sprites.js';
import { pixelScale, dirIndex } from './view.js';
import * as PLAYER from '../art/sprites/player.js';
import * as ENEMIES from '../art/sprites/enemies.js';
import * as PICKUPS from '../art/sprites/pickups.js';
import * as EFFECTS from '../art/sprites/effects.js';
import * as TILES from '../art/sprites/tiles.js';

const FX_MAX = 160;
const FX = { FLASH: 1, SMOKE: 2, HIT: 3, SPLASH: 4 };

export function createRenderer(canvas, data, opts = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const buf = document.createElement('canvas');
  const b = buf.getContext('2d', { alpha: false });
  const bank = createSpriteBank(opts.palette || 'sunny');
  const shipSprite = PLAYER.sloop;
  const foeSprites = Object.values(data.foes).map(f => ENEMIES[f.sprite]);
  const water = TILES.deepWater;
  const waterPatterns = water.frames.map(rows => b.createPattern(bank.get(rows), 'repeat'));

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

  let scale = 1, bufW = 0, bufH = 0, time = 0, shake = 0;
  const fx = { n: 0, kind: new Uint8Array(FX_MAX), x: new Float32Array(FX_MAX), y: new Float32Array(FX_MAX), v: new Float32Array(FX_MAX), age: new Float32Array(FX_MAX) };
  let fxNext = 0;
  const order = new Int32Array(data.limits.foes);
  let hurtFlash = 0;

  function pushFx(kind, x, y, v = 0) {
    const i = fxNext; fxNext = (fxNext + 1) % FX_MAX; if (fx.n < FX_MAX) fx.n++;
    fx.kind[i] = kind; fx.x[i] = x; fx.y[i] = y; fx.v[i] = v; fx.age[i] = 0;
  }

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const v = pixelScale(w, h, devicePixelRatio || 1, data.view.refW, data.view.refH);
    scale = v.scale; bufW = v.bufW; bufH = v.bufH;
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
      else if (t === EV.SINK || t === EV.SPLASH) pushFx(FX.SPLASH, ev.x[i], ev.y[i]);
      else if (t === EV.HURT) { shake = 0.18; hurtFlash = 0.12; }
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
    drainEvents(s);
    const p = s.ship;
    let camX = Math.round(p.x - bufW / 2), camY = Math.round(p.y - bufH / 2);
    if (shake > 0) { shake -= frameDt; camX += Math.round(Math.sin(shake * 90) * 2); camY += Math.round(Math.cos(shake * 70) * 2); }
    if (hurtFlash > 0) hurtFlash -= frameDt;

    // Sea: one pattern fill, scrolled with the camera.
    const wf = Math.floor(time * water.fps) % waterPatterns.length;
    b.setTransform(1, 0, 0, 1, 0, 0);
    const ox = ((camX % 16) + 16) % 16, oy = ((camY % 16) + 16) % 16;
    b.translate(-ox, -oy);
    b.fillStyle = waterPatterns[wf];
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
    drawPool(s.gems, gemSprite, x0, y0, x1, y1, 0);
    drawPool(s.coins, () => PICKUPS.doubloon, x0, y0, x1, y1, 0.5);
    drawPool(s.packs, () => PICKUPS.healthPack, x0, y0, x1, y1, 0.2);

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

    // Cannonballs (the player's and the Pirate Sloops').
    const ball = PICKUPS.cannonball, ballRows = ball.frames[0];
    for (const pool of [s.shots, s.foeShots]) {
      for (let i = 0; i < pool.n; i++) bank.draw(b, ball, ballRows, pool.x[i], pool.y[i] - 3);
    }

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
      } else if (k === FX.HIT) {
        const spr = EFFECTS.hit, fr = Math.floor(fx.age[i] * spr.fps);
        if (fr < spr.frames.length) bank.draw(b, spr, spr.frames[fr], fx.x[i], fx.y[i]);
      }
    }

    // Copy the buffer to the screen at a whole-number scale.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buf, 0, 0, bufW, bufH, 0, 0, bufW * scale, bufH * scale);
    return n;
  }

  return { draw, resize, get info() { return { scale, bufW, bufH }; } };
}
