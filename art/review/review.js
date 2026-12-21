// Broadside art pass 2: review page. Draws every sprite from the game's art data.
import { PALETTES, SLOTS, LEGEND } from '../../web/art/palettes.js';
import * as PL from '../../web/art/sprites/player.js';
import * as EN from '../../web/art/sprites/enemies.js';
import { fortBarnacle } from '../../web/art/sprites/boss.js';
import * as PK from '../../web/art/sprites/pickups.js';
import * as FX from '../../web/art/sprites/effects.js';
import * as PT from '../../web/art/sprites/port.js';
import * as TL from '../../web/art/sprites/tiles.js';
import * as IC from '../../web/art/sprites/icons.js';
import * as AR from '../../web/art/sprites/weapons.js';
import * as SK from '../../web/art/sprites/sinking.js';
import { CONCEPT, CONCEPT_STYLE } from './concept.js';
import { fortBarnaclePass1 } from './boss-pass1.js';

// ---------- colours and sprite images ----------
const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
let style = 'sunny';
const RGB = {};
for (const k in PALETTES) RGB[k] = PALETTES[k].colors.map(hexRGB);

const cache = new Map(); // rows array -> Map(key -> canvas)
function img(grid, variant = '') {
  let m = cache.get(grid);
  if (!m) { m = new Map(); cache.set(grid, m); }
  const key = style + variant;
  let cv = m.get(key);
  if (cv) return cv;
  const h = grid.length, w = grid[0].length;
  cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  const id = x.createImageData(w, h);
  const pal = RGB[style], white = pal[LEGEND.E];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const c = grid[j][i];
    if (c === '.') continue;
    const rgb = variant === 'white' ? white : pal[LEGEND[c]];
    if (!rgb) continue;
    const p = (j * w + i) * 4;
    id.data[p] = rgb[0]; id.data[p + 1] = rgb[1]; id.data[p + 2] = rgb[2]; id.data[p + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  m.set(key, cv);
  return cv;
}
// concept sprites use Maggie's own palette and letters
const conceptCache = new Map();
function conceptImg(grid) {
  if (conceptCache.has(grid)) return conceptCache.get(grid);
  const h = grid.length, w = grid[0].length;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const c = grid[j][i];
    if (c === '.') continue;
    const k = CONCEPT_STYLE.map[c];
    if (k === undefined) continue;
    x.fillStyle = CONCEPT_STYLE.pal[k][0]; x.fillRect(i, j, 1, 1);
  }
  conceptCache.set(grid, cv);
  return cv;
}
const col = (code) => PALETTES[style].colors[LEGEND[code]];

// quarter turns of a grid, clockwise
function rot90(g) { const h = g.length, w = g[0].length; const out = []; for (let i = 0; i < w; i++) { let s = ''; for (let j = h - 1; j >= 0; j--) s += g[j][i]; out.push(s); } return out; }
const rotN = (g, n) => { let r = g; for (let k = 0; k < n; k++) r = rot90(r); return r; };

// ---------- the player's ship: class, upgrade parts and colour swaps ----------
const CLASSES = { sloop: PL.sloop, brigantine: PL.brigantine, frigate: PL.frigate };
const cfg = { cls: 'sloop', sail: 'canvas', trim: 'blue', pattern: 'band', armour: false, cannons: false, figurehead: false };
// recoloured copies of a grid, made once per dye
const dyeCache = new Map();
function dyed(grid, key, map) {
  if (!key) return grid;
  let m = dyeCache.get(grid);
  if (!m) { m = new Map(); dyeCache.set(grid, m); }
  let g = m.get(key);
  if (!g) { g = grid.map(r => r.replace(/./g, c => map[c] ?? c)); m.set(key, g); }
  return g;
}
function dyeFor(c) {
  const key = c.sail + '/' + c.trim;
  if (key === 'canvas/blue') return [null, null];
  return [key, { ...PL.SAIL_DYES[c.sail], ...PL.TRIM_DYES[c.trim] }];
}
// draw ship S facing dir, frame f, with the top-left at (px, py)
function drawShipAt(x, c, dir, f, px, py) {
  const S = CLASSES[c.cls];
  const [key, map] = dyeFor(c);
  x.drawImage(img(dyed(S.frames[dir][f], key, map)), Math.round(px), Math.round(py));
  for (const part of PL.PART_ORDER) {
    const on = part === c.pattern || c[part] === true;
    const p = on && S.parts[part][dir];
    if (!p) continue;
    x.drawImage(img(dyed(p.rows, key, map)), Math.round(px + p.x), Math.round(py + p.y + S.bob[f]));
  }
}

// ---------- canvas set-up: whole device pixels per game pixel ----------
const dpr = () => Math.max(1, window.devicePixelRatio || 1);
function fit(cv, gw, gh, cssScale) {
  const d = dpr();
  const S = Math.max(1, Math.round(cssScale * d));
  cv.width = gw * S; cv.height = gh * S;
  cv.style.width = (gw * S / d) + 'px'; cv.style.height = (gh * S / d) + 'px';
  const x = cv.getContext('2d');
  x.setTransform(S, 0, 0, S, 0, 0);
  x.imageSmoothingEnabled = false;
  return x;
}
// the largest whole scale (in device pixels) that fits a width in CSS pixels
function scaleFor(gw, availCss, maxCss) {
  const d = dpr();
  const S = Math.max(1, Math.floor(Math.min(availCss, gw * maxCss) * d / gw));
  return S / d;
}
function blit(x, cvImg, px, py, flip = false) {
  if (!flip) { x.drawImage(cvImg, Math.round(px), Math.round(py)); return; }
  x.save(); x.translate(Math.round(px) + cvImg.width, Math.round(py)); x.scale(-1, 1); x.drawImage(cvImg, 0, 0); x.restore();
}

// ---------- the animation loop: runs only while something animated is on screen ----------
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
let playing = !reduce.matches;
const anims = []; // { el, visible, draw(t) }
const io = new IntersectionObserver((es) => {
  for (const e of es) { const a = anims.find(a => a.el === e.target); if (a) a.visible = e.isIntersecting; }
  kick();
});
function addAnim(el, draw) { const a = { el, visible: false, draw }; anims.push(a); io.observe(el); draw(0); return a; }
let raf = 0, clock = 0, last = 0;
function frame(ts) {
  raf = 0;
  const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
  last = ts;
  clock += dt;
  let any = false;
  for (const a of anims) if (a.visible) { any = true; a.draw(clock, dt); }
  if (any && playing) raf = requestAnimationFrame(frame); else last = 0;
}
function kick() { if (playing && !raf && anims.some(a => a.visible)) raf = requestAnimationFrame(frame); }
function redrawAll() { for (const a of anims) a.draw(clock, 0); }
const frameAt = (spr, t) => Math.floor(t * spr.fps) % (spr.dirs ? spr.frames[0].length : spr.frames.length);

// ---------- sea scene: 360 x 165 game pixels, the game's pass 2 view ----------
const GW = 360, GH = 165, TS = 16;
const seaCv = document.getElementById('sea');
let seaX = null;
// corners of land for the island tiles (24 x 12 corner points)
const LAND = new Set(['18,1', '19,1', '20,1', '17,2', '18,2', '19,2', '20,2', '21,2', '18,3', '19,3', '20,3', '1,8', '2,8', '1,9', '2,9']);
const isLand = (cx, cy) => LAND.has(cx + ',' + cy) ? 1 : 0;
const ISLES = [[310, 36, 38], [24, 136, 22]]; // centre and keep-out radius of each island
const SHORE = Array.from({ length: 16 }, (_, i) => TL['shore' + i]);
const PROPS = [['palm', 300, 30], ['palm', 314, 40], ['palm', 292, 42], ['rocks0', 170, 22], ['rocks1', 70, 150], ['palm', 27, 138], ['rocks0', 330, 140]];
const BUOY = [GW + 70, 24]; // the port buoy, off screen to the north-east: the arrow points to it

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const TYPES = {
  rowboat: { spr: EN.rowboat, hp: 1, r: 8, speed: 13, gem: 'gemSmall' },
  shark: { spr: EN.shark, hp: 1, r: 6, speed: 20, gem: 'gemSmall' },
  crab: { spr: EN.crab, hp: 1, r: 6, speed: 16, gem: 'gemSmall' },
  seaHorse: { spr: EN.seaHorse, hp: 1, r: 6, speed: 14, gem: 'gemSmall' },
  squid: { spr: EN.squid, hp: 2, r: 8, speed: 11, gem: 'gemMedium' },
  mermaid: { spr: EN.mermaid, hp: 2, r: 8, speed: 10, gem: 'gemMedium', coin: true },
  pirate: { spr: EN.pirateSloop, hp: 3, r: 11, speed: 12, gem: 'gemMedium', coin: true },
  fire: { spr: EN.fireShip, hp: 2, r: 10, speed: 10, gem: 'gemMedium', coin: true },
  serpent: { spr: EN.serpent, hp: 3, r: 10, speed: 11, gem: 'gemMedium' },
  ghost: { spr: EN.ghostShip, hp: 3, r: 10, speed: 8, gem: 'gemLarge', coin: true },
  whale: { spr: EN.whale, hp: 8, r: 16, speed: 6, gem: 'gemLarge', coin: true },
  tuna: { spr: EN.tuna, hp: 1, r: 7, speed: 22, drop: 'healthPack', friendly: true },
  boss: { spr: fortBarnacle, hp: 40, r: 20, speed: 7, gem: 'gemLarge', coin: true },
};
const LOOP = 36;
let S; // scene state
function resetScene() {
  S = { t: 0, rnd: mulberry(7), foes: [], balls: [], fx: [], smoke: [], drops: [], nextVolley: 0.5, spawns: {}, crowd: S?.crowd || false };
  if (S.crowd) addCrowd();
}
function shipAt(t) {
  const w = (2 * Math.PI) / 18;
  const x = 160 + 92 * Math.sin(w * t), y = 100 + 30 * Math.sin(2 * w * t);
  const dx = 92 * w * Math.cos(w * t), dy = 30 * 2 * w * Math.cos(2 * w * t);
  const ang = Math.atan2(dy, dx);
  const dir = ((Math.round(ang / (Math.PI / 8)) % 16) + 16) % 16;
  return { x, y, dir };
}
function spawn(kind, x, y) {
  const T = TYPES[kind];
  S.foes.push({ kind, T, x, y, hp: T.hp, hit: 0, sink: -1, phase: S.rnd() * 3, flip: false, dir: 0, vy: (S.rnd() - 0.5) * 12 });
}
function edgeSpawn(kind) {
  const r = S.rnd(), side = Math.floor(S.rnd() * 4);
  const [x, y] = side === 0 ? [-16, 14 + r * 140] : side === 1 ? [GW + 16, 14 + r * 140] : side === 2 ? [r * GW, -12] : [r * GW, GH + 20];
  spawn(kind, x, y);
}
function addCrowd() { for (let i = 0; i < 150; i++) edgeSpawn('rowboat'); }
const PLAN = [
  // kind, start, end, every
  ['rowboat', 0, 32, 0.6], ['crab', 1, 30, 1.4], ['shark', 2, 30, 2.2], ['seaHorse', 3, 28, 2.4], ['squid', 5, 28, 3.2],
  ['mermaid', 7, 28, 4], ['pirate', 4, 28, 3.6], ['fire', 10, 26, 4.5], ['serpent', 12, 26, 6], ['ghost', 15, 28, 5], ['whale', 9, 22, 20],
];
const TUNA_AT = [3, 12, 21]; // harmless tuna swim across now and then
function step(dt) {
  S.t += dt;
  if (S.t > LOOP) { resetScene(); return; }
  const ship = shipAt(S.t);
  // spawns
  for (const [kind, a, b, every] of PLAN) {
    if (S.t < a) continue;
    const due = Math.floor((Math.min(S.t, b) - a) / every);
    S.spawns[kind] = S.spawns[kind] ?? -1;
    while (S.spawns[kind] < due && S.foes.length < (S.crowd ? 240 : 56)) { S.spawns[kind]++; edgeSpawn(kind); }
  }
  for (const at of TUNA_AT) if (S.t >= at && !S.spawns['tuna' + at]) { S.spawns['tuna' + at] = 1; spawn('tuna', -14, 40 + S.rnd() * 90); }
  if (S.t > 20 && !S.boss) { S.boss = true; spawn('boss', GW + 34, 112); }
  // enemies move towards the ship; tuna just swim past
  for (const f of S.foes) {
    if (f.sink >= 0) { f.sink += dt; continue; }
    if (f.T.friendly) { f.x += f.T.speed * dt; f.y += f.vy * dt * 0.3; f.flip = false; if (f.x > GW + 20) f.gone = true; continue; }
    const dx = ship.x - f.x, dy = ship.y - f.y, d = Math.hypot(dx, dy) || 1;
    const sp = f.T.speed * (S.crowd && f.kind === 'rowboat' ? 0.7 : 1);
    if (d > 18) { f.x += dx / d * sp * dt; f.y += dy / d * sp * dt; }
    if (f.kind === 'boss') f.x = Math.max(f.x, 290);
    // boats go round the islands, not over them
    for (const [ix, iy, ir] of ISLES) {
      const ex = f.x - ix, ey = f.y - iy, ed = Math.hypot(ex, ey) || 1;
      if (ed < ir) { f.x = ix + ex / ed * ir; f.y = iy + ey / ed * ir; }
    }
    f.flip = dx < 0;
    f.dir = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
    f.hit = Math.max(0, f.hit - dt);
  }
  // the cannons fire at the closest enemies, whichever way the ship points (owner, 2026-12-20)
  S.nextVolley -= dt;
  if (S.nextVolley <= 0) {
    S.nextVolley = 0.5;
    const near = S.foes.filter(f => f.sink < 0 && f.x > -8 && f.x < GW + 8 && f.y > -8 && f.y < GH + 8)
      .map(f => ({ f, d: Math.hypot(f.x - ship.x, f.y - 5 - ship.y) })).sort((a, b) => a.d - b.d).slice(0, 3);
    for (const { f } of near) {
      const ty = f.y - (f.kind === 'boss' ? 16 : 5);
      const a = Math.atan2(ty - (ship.y - 5), f.x - ship.x);
      const k = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
      const cx = Math.cos(a), cy = Math.sin(a);
      const mx = ship.x + cx * 10, my = ship.y - 5 + cy * 6;
      S.balls.push({ x: mx, y: my, vx: cx * 120, vy: cy * 120, life: 1.2 });
      S.fx.push({ kind: 'flash', k, x: mx, y: my, t: 0, dur: 0.15 });
      // smoke drifts away from the hull and sits on the water layer, under the ships
      S.smoke.push({ x: mx + cx * 4, y: my + cy * 4 + 3, t: 0, dur: 0.45, vx: cx * 10, vy: cy * 10 - 3 });
    }
  }
  // cannonballs
  for (const b of S.balls) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    for (const f of S.foes) {
      if (f.sink >= 0 || b.life <= 0) continue;
      const fy = f.y - (f.kind === 'boss' ? 16 : f.kind === 'whale' ? 6 : 5);
      if (Math.hypot(f.x - b.x, fy - b.y) < f.T.r) {
        b.life = -1; b.hitFoe = true; f.hp--; f.hit = 0.12;
        S.fx.push({ kind: 'hit', x: b.x, y: b.y, t: 0, dur: 0.2 });
        if (f.hp <= 0) { f.sink = 0; S.fx.push({ kind: 'splash', x: f.x, y: f.y, t: 0, dur: 0.4 }); }
      }
    }
    if (b.life <= 0 && !b.hitFoe) S.fx.push({ kind: 'splash', x: b.x, y: b.y + 3, t: 0, dur: 0.4 });
  }
  S.balls = S.balls.filter(b => b.life > 0);
  // sunk enemies drop gems (and sometimes coins); a tuna leaves a health pack
  for (const f of S.foes) if (f.sink > 1.1 && !f.gone) {
    f.gone = true;
    if (f.T.drop) S.drops.push({ kind: f.T.drop, x: f.x, y: f.y - 4, t: 0 });
    if (f.T.gem) S.drops.push({ kind: f.T.gem, x: f.x, y: f.y - 2, t: S.rnd() * 2 });
    if (f.T.coin) S.drops.push({ kind: 'doubloon', x: f.x + 8, y: f.y - 4, t: 0 });
  }
  S.foes = S.foes.filter(f => !f.gone);
  for (const e of S.fx) e.t += dt;
  S.fx = S.fx.filter(e => e.t < e.dur);
  for (const e of S.smoke) { e.t += dt; e.x += e.vx * dt; e.y += e.vy * dt; }
  S.smoke = S.smoke.filter(e => e.t < e.dur);
  // drops float, then get pulled into the ship
  for (const g of S.drops) {
    g.t += dt;
    const dx = ship.x - g.x, dy = ship.y - 4 - g.y, d = Math.hypot(dx, dy);
    if (d < 40) { const sp = 30 + (40 - d) * 3; g.x += dx / d * sp * dt; g.y += dy / d * sp * dt; }
    if (d < 5) g.got = true;
  }
  S.drops = S.drops.filter(g => !g.got);
}
function drawSprite(x, spr, grid, px, py, { flip = false, white = false, clipY = null } = {}) {
  const im = img(grid, white ? 'white' : '');
  const ax = flip ? spr.w - spr.anchor[0] : spr.anchor[0];
  if (clipY == null) { blit(x, im, px - ax, py - spr.anchor[1], flip); return; }
  x.save(); x.beginPath(); x.rect(0, 0, GW, Math.round(clipY)); x.clip();
  blit(x, im, px - ax, py - spr.anchor[1], flip);
  x.restore();
}
function drawWater(x, t, w, h) {
  const wf = Math.floor(t * TL.deepWater.fps) % 3;
  for (let ty = 0; ty < Math.ceil(h / TS); ty++) for (let tx = 0; tx < Math.ceil(w / TS); tx++) x.drawImage(img(TL.deepWater.frames[wf]), tx * TS, ty * TS);
}
function drawScene(t) {
  const x = seaX;
  if (!x) return;
  // sea and islands
  drawWater(x, t, GW, GH);
  for (let ty = 0; ty < Math.ceil(GH / TS); ty++) for (let tx = 0; tx < Math.ceil(GW / TS); tx++) {
    const idx = isLand(tx, ty) | isLand(tx + 1, ty) << 1 | isLand(tx, ty + 1) << 2 | isLand(tx + 1, ty + 1) << 3;
    if (idx) x.drawImage(img(SHORE[idx].frames[Math.floor(t * 2) % 2]), tx * TS, ty * TS);
  }
  for (const [n, px, py] of PROPS) {
    const spr = n.startsWith('rocks') ? TL.rocks : TL.palm;
    drawSprite(x, spr, spr.frames[n === 'rocks1' ? 1 : 0], px, py);
  }
  // splashes and smoke on the water layer, under every ship
  for (const e of S.fx) if (e.kind === 'splash') drawSprite(x, FX.splash, FX.splash.frames[Math.min(3, Math.floor(e.t / e.dur * 4))], e.x, e.y);
  for (const e of S.smoke) drawSprite(x, FX.smoke, FX.smoke.frames[Math.min(3, Math.floor(e.t / e.dur * 4))], e.x, e.y);
  // drops
  for (const g of S.drops) {
    const spr = PK[g.kind];
    const fr = g.kind === 'doubloon' || g.kind === 'healthPack' ? frameAt(spr, g.t) : (Math.floor(g.t * 3) % 6 < 3 ? Math.floor(g.t * 3) % 3 : 0);
    drawSprite(x, spr, spr.frames[fr], g.x, g.y + (Math.floor(g.t * 2) % 2));
  }
  // enemies and the ship, back to front
  const ship = shipAt(S.t);
  const list = S.foes.map(f => ({ y: f.y, f })).concat([{ y: ship.y, ship }]).sort((a, b) => a.y - b.y);
  for (const it of list) {
    if (it.ship) {
      const SH = CLASSES[cfg.cls];
      drawShipAt(x, cfg, ship.dir, frameAt(SH, t), ship.x - SH.anchor[0], ship.y - SH.anchor[1]);
      continue;
    }
    const f = it.f, spr = f.T.spr;
    const n = spr.dirs ? spr.frames[0].length : spr.frames.length;
    const k = Math.floor((t + f.phase) * spr.fps) % n;
    const fr = spr.dirs ? spr.frames[f.dir][k] : spr.frames[k];
    const flip = spr.dirs ? false : f.flip;
    if (f.sink >= 0) {
      const sink = Math.min(spr.h, f.sink * spr.h * 0.9);
      drawSprite(x, spr, fr, f.x, f.y + sink, { flip, clipY: f.y + 1 });
      if (Math.floor(f.sink * 8) % 2 === 0) { x.fillStyle = col('L'); x.fillRect(Math.round(f.x - 4 + (f.sink * 20) % 8), Math.round(f.y), 1, 1); x.fillRect(Math.round(f.x + 3), Math.round(f.y - 1), 1, 1); }
    } else drawSprite(x, spr, fr, f.x, f.y, { flip, white: f.hit > 0.05 });
  }
  // cannonballs, flashes, hits
  for (const b of S.balls) drawSprite(x, PK.cannonball, PK.cannonball.frames[0], b.x, b.y);
  for (const e of S.fx) {
    if (e.kind === 'flash') {
      const diag = e.k % 2 === 1, q = diag ? ((e.k - 7 + 8) % 8) / 2 : e.k / 2;
      const spr = diag ? FX.flashDiag : FX.flash;
      const g = rotN(spr.frames[Math.min(2, Math.floor(e.t / e.dur * 3))], q);
      // the muzzle point (3, 8) turns with the picture
      let [ax, ay] = spr.anchor;
      for (let r = 0; r < q; r++) [ax, ay] = [15 - ay, ax];
      blit(x, img(g), e.x - ax, e.y - ay);
    } else if (e.kind === 'hit') drawSprite(x, FX.hit, FX.hit.frames[Math.min(2, Math.floor(e.t / e.dur * 3))], e.x, e.y);
  }
  // the off-screen arrow, pinned to the screen edge, points at the port buoy
  const ang = Math.atan2(BUOY[1] - ship.y, BUOY[0] - ship.x);
  const ad = ((Math.round(ang / (Math.PI / 8)) % 16) + 16) % 16;
  const m = 10, cx = Math.cos(ang), cy = Math.sin(ang);
  const sx = cx > 0 ? (GW - m - ship.x) / cx : cx < 0 ? (m - ship.x) / cx : 1e9;
  const sy = cy > 0 ? (GH - m - ship.y) / cy : cy < 0 ? (m - ship.y) / cy : 1e9;
  const s = Math.min(sx, sy);
  const ar = PT.portArrow;
  x.drawImage(img(ar.frames[ad][Math.floor(t * 2) % 2]), Math.round(ship.x + cx * s - ar.anchor[0]), Math.round(ship.y + cy * s - ar.anchor[1]));
}
function setupSea() {
  const avail = seaCv.parentElement.parentElement.clientWidth - 12;
  seaX = fit(seaCv, GW, GH, scaleFor(GW, avail, 4));
}
resetScene();
setupSea();
addAnim(seaCv, (t, dt = 0) => {
  if (dt) step(dt);
  drawScene(S.t);
});
// a still picture for people who prefer less motion
if (!playing) { for (let i = 0; i < 300; i++) step(0.05); redrawAll(); }

// ---------- your ship: class, colours and upgrade parts ----------
const DIR16 = ['East', 'East-south-east', 'South-east', 'South-south-east', 'South', 'South-south-west', 'South-west', 'West-south-west', 'West', 'West-north-west', 'North-west', 'North-north-west', 'North', 'North-north-east', 'North-east', 'East-north-east'];
const SAIL_NAMES = { canvas: 'Canvas', crimson: 'Crimson', sunflower: 'Sunflower', emerald: 'Emerald', royal: 'Royal blue', violet: 'Violet', storm: 'Storm grey' };
const TRIM_NAMES = { blue: 'Blue', red: 'Red', gold: 'Gold', green: 'Green', violet: 'Violet', white: 'White' };
const PATTERN_NAMES = { plain: 'Plain', band: 'Band', stripes: 'Stripes', emblem: 'Emblem' };
const CLASS_NAMES = { sloop: 'Sloop', brigantine: 'Brigantine', frigate: 'Frigate' };
const PART_NAMES = { figurehead: 'Figurehead', armour: 'Armour', cannons: 'Extra cannons' };
function buttonGroup(el, opts, get, set, swatch) {
  el.textContent = '';
  for (const [key, label] of Object.entries(opts)) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn';
    if (swatch) { const i = document.createElement('i'); i.className = 'chip'; i.dataset.code = swatch(key); b.append(i); }
    b.append(label);
    b.addEventListener('click', () => { set(key); sync(); });
    b.dataset.key = key;
    el.append(b);
  }
  const sync = () => { for (const b of el.children) b.setAttribute('aria-pressed', String(get(b.dataset.key))); onShipChange(); };
  el._sync = () => { for (const b of el.children) b.setAttribute('aria-pressed', String(get(b.dataset.key))); };
  el._sync();
}
function paintChips() {
  for (const i of document.querySelectorAll('.chip')) i.style.background = col(i.dataset.code);
}
buttonGroup(document.getElementById('pickClass'), CLASS_NAMES, k => cfg.cls === k, k => { cfg.cls = k; });
buttonGroup(document.getElementById('pickSail'), SAIL_NAMES, k => cfg.sail === k, k => { cfg.sail = k; }, k => PL.SAIL_DYES[k].S || 'S');
buttonGroup(document.getElementById('pickTrim'), TRIM_NAMES, k => cfg.trim === k, k => { cfg.trim = k; }, k => PL.TRIM_DYES[k].P || 'P');
buttonGroup(document.getElementById('pickPattern'), PATTERN_NAMES, k => cfg.pattern === k, k => { cfg.pattern = k; });
buttonGroup(document.getElementById('pickParts'), PART_NAMES, k => cfg[k], k => { cfg[k] = !cfg[k]; });
document.getElementById('allParts').addEventListener('click', () => {
  const on = !(cfg.armour && cfg.cannons && cfg.figurehead);
  cfg.armour = cfg.cannons = cfg.figurehead = on;
  document.getElementById('pickParts')._sync(); onShipChange();
});
const tt = document.getElementById('turntable');
let ttX = null, ttScale = 6;
const TT = 60; // turntable size in game pixels
addAnim(tt, (t) => {
  if (!ttX) return;
  const SH = CLASSES[cfg.cls];
  // turn to the left, one sixteenth of a turn every 0.35 s
  const d = (16 - Math.floor(t / 0.35) % 16) % 16;
  drawWater(ttX, t, TT, TT);
  drawShipAt(ttX, cfg, d, frameAt(SH, t), (TT - SH.w) / 2, (TT - SH.h) / 2 + 4);
});
const dirsEl = document.getElementById('dirs');
const dirCanvases = [];
for (let d = 0; d < 16; d++) {
  const fg = document.createElement('figure'); const cv = document.createElement('canvas');
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Ship facing ' + DIR16[d]);
  const fc = document.createElement('figcaption'); fc.textContent = ['E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW', 'N', 'NNE', 'NE', 'ENE'][d];
  fg.append(cv, fc); dirsEl.append(fg); dirCanvases.push(cv);
}
function drawDirs() {
  const SH = CLASSES[cfg.cls];
  const avail = dirsEl.clientWidth;
  const per = avail < 420 ? 4 : 8;
  const sc = scaleFor(SH.w, (avail - (per - 1) * 8) / per, 2);
  for (let d = 0; d < 16; d++) {
    const x = fit(dirCanvases[d], SH.w, SH.h, sc);
    x.fillStyle = col('B'); x.fillRect(0, 0, SH.w, SH.h);
    drawShipAt(x, cfg, d, 0, 0, 0);
  }
}
// the three classes side by side, with the same colours and parts
const lineup = document.getElementById('lineup');
let lineupX = null;
const LW = 150, LH = 58;
addAnim(lineup, (t) => {
  if (!lineupX) return;
  drawWater(lineupX, t, LW, LH);
  let px = 4;
  for (const k of ['sloop', 'brigantine', 'frigate']) {
    const SH = CLASSES[k];
    drawShipAt(lineupX, { ...cfg, cls: k }, 0, frameAt(SH, t), px, LH - SH.h - (k === 'frigate' ? 0 : k === 'brigantine' ? 4 : 8));
    px += SH.w + 4;
  }
});
function onShipChange() { drawDirs(); redrawAll(); }

// ---------- new enemies and pickups, on a strip of sea ----------
const NEW = [
  ['Squid', EN.squid], ['Crab', EN.crab], ['Mermaid', EN.mermaid], ['Pirate sloop', EN.pirateSloop], ['Sea horse', EN.seaHorse],
  ['Tuna (harmless)', EN.tuna], ['Health pack', PK.healthPack], ['Whale', EN.whale], ['Port buoy', PT.portBuoy], ['Off-screen arrow', PT.portArrow],
];
const newEl = document.getElementById('newfoes');
const newItems = [];
for (const [name, spr] of NEW) {
  const fg = document.createElement('figure');
  const cv = document.createElement('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', name + ', animated');
  const fc = document.createElement('figcaption'); fc.textContent = name;
  fg.append(cv, fc); newEl.append(fg);
  newItems.push({ cv, spr, name });
}
function sizeNew() {
  const wide = document.documentElement.clientWidth >= 700;
  for (const it of newItems) {
    const w = it.spr.w + 8, h = Math.max(it.spr.h + 6, 28);
    it.w = w; it.h = h;
    it.x = fit(it.cv, w, h, it.spr.w >= 48 ? (wide ? 3 : 2) : (wide ? 4 : 3));
  }
}
addAnim(newEl, (t) => {
  for (const it of newItems) {
    if (!it.x) continue;
    const { x, spr, w, h } = it;
    drawWater(x, t, w, h);
    let g;
    if (spr === PT.portArrow) g = spr.frames[Math.floor(t / 0.5) % 16][Math.floor(t * 2) % 2];
    else if (spr.dirs) g = spr.frames[Math.floor(t / 0.8) % spr.dirs][frameAt(spr, t)];
    else g = spr.frames[frameAt(spr, t)];
    // floating things sit in the middle; the rest sit with their waterline 3 pixels above the bottom
    const centred = spr === PT.portArrow || spr === PK.healthPack || spr.dirs;
    x.drawImage(img(g), Math.round((w - spr.w) / 2), centred ? Math.round((h - spr.h) / 2) : h - 3 - spr.anchor[1]);
  }
});

// ---------- before and after ----------
const PAIRS = [
  ['Fort Barnacle', CONCEPT.boss, fortBarnaclePass1, fortBarnacle, 'Concept: 24 × 24, a boat with a fort. Pass 1: 48 × 48, but a stone tower sat on top of a red crab, two pictures stacked.', 'Pass 2: 56 × 56, one creature: the hermit crab peeks out of a spiral shell that is the fort, lit from one side, with barnacles, coral and weed across the stone and the claws alike.'],
  ['Player ship', CONCEPT.sloop, null, PL.sloop, 'Concept: 16 × 16, faces right only, no animation.', 'Pass 2: 36 × 36 sloop, 16 directions, rigging, planked deck, gun ports, a flag, a wake, and parts to upgrade.'],
  ['Rowboat raiders', CONCEPT.raider, null, EN.rowboat, 'Concept: 16 × 16, still.', 'Now: 24 × 24, rowing in 3 frames.'],
  ['Fire ship', CONCEPT.fire, null, EN.fireShip, 'Concept: 16 × 16, one flame shape.', 'Now: 32 × 32, flames flicker in 3 frames.'],
  ['Sea serpent', CONCEPT.serpent, null, EN.serpent, 'Concept: 16 × 16, still.', 'Now: 32 × 32, coils roll in 4 frames.'],
  ['XP gem', CONCEPT.gemL, null, PK.gemLarge, 'Concept: 8 × 8.', 'Now: 8, 12 and 16 pixels, with sparkles.'],
];
const pairsEl = document.getElementById('pairs');
const pairCanvases = [];
for (const [name, cg, mid, spr, before, after] of PAIRS) {
  const card = document.createElement('div'); card.className = 'pair' + (mid ? ' wide' : '');
  const h = document.createElement('h3'); h.textContent = name; h.style.marginTop = '0';
  const two = document.createElement('div'); two.className = 'two';
  const mk = (label) => { const fg = document.createElement('figure'); const cv = document.createElement('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', name + ', ' + label); const fc = document.createElement('figcaption'); fc.textContent = label; fg.append(cv, fc); two.append(fg); return cv; };
  const a = mk('Concept'), m = mid ? mk('Pass 1') : null, b = mk('Pass 2');
  const p1 = document.createElement('p'); p1.textContent = before;
  const p2 = document.createElement('p'); p2.textContent = after;
  card.append(h, two, p1, p2); pairsEl.append(card);
  pairCanvases.push({ a, m, b, cg, mid, spr });
}
let pairScale = 3;
const pairFrame = (spr, t) => spr.dirs ? spr.frames[0][frameAt(spr, t)] : spr.frames[frameAt(spr, t)];
function drawPairs(t) {
  for (const P of pairCanvases) {
    const ci = conceptImg(P.cg);
    const ax = fit(P.a, ci.width + 2, ci.height + 2, pairScale);
    ax.fillStyle = CONCEPT_STYLE.pal[CONCEPT_STYLE.map.b][0]; ax.fillRect(0, 0, ci.width + 2, ci.height + 2);
    ax.drawImage(ci, 1, 1);
    const sc = P.mid ? (document.documentElement.clientWidth >= 700 ? pairScale + 1 : pairScale) : pairScale;
    if (P.m) P.mx = fit(P.m, P.mid.w + 2, P.mid.h + 2, sc);
    P.bx = fit(P.b, P.spr.w + 2, P.spr.h + 2, sc);
    redrawPair(P, t);
  }
}
function redrawPair(P, t) {
  if (P.mx) { P.mx.fillStyle = col('B'); P.mx.fillRect(0, 0, P.mid.w + 2, P.mid.h + 2); P.mx.drawImage(img(pairFrame(P.mid, t)), 1, 1); }
  P.bx.fillStyle = col('B'); P.bx.fillRect(0, 0, P.spr.w + 2, P.spr.h + 2);
  P.bx.drawImage(img(pairFrame(P.spr, t)), 1, 1);
}
let pairsDrawn = false;
addAnim(pairsEl, (t) => {
  if (!pairsDrawn) { drawPairs(t); pairsDrawn = true; return; }
  for (const P of pairCanvases) redrawPair(P, t);
});

// ---------- every sprite ----------
const SHEETS = [
  ['Chest (pass 3)', PK.chest, 'Pickup, 16 × 12. 4 frames: it bobs and a glint runs over the lid.'],
  ['Flotsam crate (0.1.8)', PK.crate, 'Pickup, 16 × 14. 4 frames: it bobs (rest, up, rest, low) and the foam moves.'],
  ['Crate breaking open (0.1.8)', FX.crateOpen, 'Effect, 20 × 20. 5 frames: a flash, boards and splinters fly out, a ring of foam.'],
  ['Powder keg (pass 3)', AR.powderKeg, '12 × 13. Frames 1-2 afloat; 3-4 armed: the fuse sparks and the band glows.'],
  ['Parrot (pass 3)', AR.parrot, '18 × 12, faces right. 4 frames: wings up, level, down, level.'],
  ['Mortar shell (pass 3)', AR.mortarShell, '7 × 7. 2 frames: the fuse spits.'],
  ['Keg blast (pass 3)', AR.kegBlast26, 'Radius 26 (there is a 34 too). 5 frames: flash, fireball, smoke ring with splinters, fading smoke.'],
  ['Mortar blast (pass 3)', AR.shellBlast26, 'Radius 26 (and 34). 5 frames: a white flash and a ring of sea thrown up.'],
  ["Fort Barnacle's shot (pass 3)", AR.bossShot, '10 × 10. 3 frames: a red-hot stone that flickers.'],
  ["Pirate sloop's ball (pass 3)", AR.foeBall, '7 × 7: tarred iron with a red glint, so it never looks like yours.'],
  ['Storm (pass 3)', FX.stormCloud, 'Tile, 32 × 32, repeats with no seams. 3 frames of rain. Drawn at part strength behind the wall.'],
  ['Storm front (pass 3)', FX.stormPuff, '16 × 16. 3 frames: billows laid along the wall line.'],
  ['Lightning (pass 3)', FX.lightning, '10 × 26. Strike and afterglow, now and then along the wall.'],
  ...['rowboat', 'shark', 'seaHorse', 'crab', 'fireShip', 'serpent', 'tuna'].map(n => [`${n} sinking (pass 3)`, SK[n], 'Leg 1 foe going under: it tips, darkens and slides below, leaving foam and bubbles. 6 frames. Every foe has one.']),
  ['Sloop', PL.sloop, 'Player ship, 36 × 36. 16 directions × 3 frames: bob and wake. Plus 6 upgrade parts per direction.'],
  ['Brigantine', PL.brigantine, 'Player ship, 44 × 44. 16 directions × 3 frames, plus parts.'],
  ['Frigate', PL.frigate, 'Player ship, 52 × 52. 16 directions × 3 frames, plus parts.'],
  ['Pirate sloop', EN.pirateSloop, 'Enemy, 36 × 36. 8 directions × 3 frames. Black sails, tarred hull, red trim.'],
  ['Squid', EN.squid, 'Enemy, 24 × 24. 4 frames: tentacles lash.'],
  ['Crab', EN.crab, 'Enemy, 20 × 16. 4 frames: scuttle and snip.'],
  ['Mermaid', EN.mermaid, 'Enemy, 24 × 24. 4 frames: hair, tail and trident.'],
  ['Sea horse', EN.seaHorse, 'Enemy, 16 × 24. 4 frames: bob and flutter.'],
  ['Whale', EN.whale, 'Enemy, 48 × 32 (large). 4 frames: tail up, spout.'],
  ['Tuna', EN.tuna, 'Harmless fish, 24 × 16. 4 frames: a happy hop. Drops a health pack.'],
  ['Rowboat raiders', EN.rowboat, 'Enemy, 24 × 24. 3 frames: dig, pull, lift.'],
  ['Shark fin', EN.shark, 'Enemy, 16 × 16. 3 frames.'],
  ['Fire ship', EN.fireShip, 'Enemy, 32 × 32. 3 frames of flicker.'],
  ['Sea serpent', EN.serpent, 'Enemy, 32 × 32. 4 frames.'],
  ['Ghost ship', EN.ghostShip, 'Enemy, 32 × 32. 4 frames: glow and fade.'],
  ['Fort Barnacle', fortBarnacle, 'Boss, 56 × 56. 4 frames: idle, claws up, looks right, looks left.'],
  ['Health pack', PK.healthPack, 'Pickup, 12 × 12. 4 frames: a heart in a bubble.'],
  ['XP gem, small', PK.gemSmall, 'Pickup, 8 × 8. 3 frames.'],
  ['XP gem, medium', PK.gemMedium, 'Pickup, 12 × 12. 3 frames.'],
  ['XP gem, large', PK.gemLarge, 'Pickup, 16 × 16. 3 frames.'],
  ['Doubloon', PK.doubloon, 'Pickup, 12 × 12. 4 frames of spin.'],
  ['Cannonball', PK.cannonball, 'Shot, 8 × 8.'],
  ['Port buoy', PT.portBuoy, 'Marker, 16 × 16. 3 frames: bob and blink.'],
  ['Off-screen arrow', PT.portArrow, 'Marker, 15 × 15. 16 directions × 2 frames (the second glows).'],
  ['Muzzle flash', FX.flash, 'Effect, 16 × 16. 3 frames. Turned in quarter turns for N, S, W.'],
  ['Muzzle flash, diagonal', FX.flashDiag, 'Effect, 16 × 16. 3 frames. Turned for the other diagonals.'],
  ['Smoke puff', FX.smoke, 'Effect, 10 × 10 (was 16). 4 frames, the last one thinned out.'],
  ['Splash', FX.splash, 'Effect, 16 × 16. 4 frames.'],
  ['Hit flash', FX.hit, 'Effect, 16 × 16. 3 frames, plus a white flash of the enemy.'],
  ['Deep water', TL.deepWater, 'Tile, 16 × 16. 3 frames; repeats with no seams.'],
  ['Shallow water', TL.shallowWater, 'Tile, 16 × 16. 3 frames.'],
  ['Shore pieces', 'shore', 'Tiles, 16 × 16. 16 pieces, one for each mix of land corners, 2 frames of foam.'],
  ['Palm', TL.palm, 'Island prop, 16 × 16.'],
  ['Rocks', TL.rocks, 'Prop, 16 × 16. Two shapes.'],
];
const grid = document.getElementById('sheetgrid');
const sheetItems = [];
for (const [name, spr, meta] of SHEETS) {
  const card = document.createElement('div'); card.className = 'sheet';
  const top = document.createElement('div'); top.className = 'top';
  const prev = document.createElement('canvas'); prev.setAttribute('role', 'img'); prev.setAttribute('aria-label', name + ', animated');
  const txt = document.createElement('div');
  const n = document.createElement('div'); n.className = 'name px'; n.textContent = name;
  const m = document.createElement('div'); m.className = 'meta'; m.textContent = meta;
  txt.append(n, m); top.append(prev, txt);
  const strip = document.createElement('canvas'); strip.className = 'strip'; strip.setAttribute('role', 'img'); strip.setAttribute('aria-label', name + ', every frame');
  card.append(top, strip); grid.append(card);
  sheetItems.push({ card, prev, strip, spr, name });
}
function framesOf(spr) {
  if (spr === 'shore') return SHORE.map(s => s.frames[0]);
  // ships: first frame of every direction (the strip would be too long with all three)
  if (spr.dirs && spr.frames[0].length === 3) return spr.frames.map(f => f[0]);
  return spr.dirs ? spr.frames.flat() : spr.frames;
}
function drawStrips() {
  for (const it of sheetItems) {
    const fr = framesOf(it.spr);
    const w = fr[0][0].length, h = fr[0].length, gap = 2;
    const avail = it.card.clientWidth - 24;
    const sc = w >= 32 ? 1 : 2;
    const cols = Math.max(1, Math.min(fr.length, Math.floor((avail / sc + gap) / (w + gap))));
    const rowsN = Math.ceil(fr.length / cols);
    const gw = cols * (w + gap) - gap, gh = rowsN * (h + gap) - gap;
    const realSc = scaleFor(gw, avail, sc);
    const x = fit(it.strip, gw, gh, realSc);
    fr.forEach((g, k) => {
      const px = (k % cols) * (w + gap), py = Math.floor(k / cols) * (h + gap);
      x.fillStyle = col('B'); x.fillRect(px, py, w, h);
      x.drawImage(img(g), px, py);
    });
  }
}
function prevScale(spr) { const w = spr === 'shore' ? 48 : spr.w; return w >= 48 ? 2 : w >= 32 ? 3 : 4; }
const prevCtx = new Map();
function sizePreviews() {
  for (const it of sheetItems) {
    const w = it.spr === 'shore' ? 48 : it.spr.w, h = it.spr === 'shore' ? 48 : it.spr.h;
    prevCtx.set(it, fit(it.prev, w, h, prevScale(it.spr)));
  }
}
function drawPreview(it, t) {
  const x = prevCtx.get(it);
  if (!x) return;
  if (it.spr === 'shore') {
    // a little island made from the shore pieces
    const C = ['0000', '0110', '0111', '0010'];
    const L = (cx, cy) => +(C[cy]?.[cx] ?? 0);
    for (let ty = 0; ty < 3; ty++) for (let tx = 0; tx < 3; tx++) {
      x.drawImage(img(TL.deepWater.frames[Math.floor(t * 3) % 3]), tx * 16, ty * 16);
      const idx = L(tx, ty) | L(tx + 1, ty) << 1 | L(tx, ty + 1) << 2 | L(tx + 1, ty + 1) << 3;
      if (idx) x.drawImage(img(SHORE[idx].frames[Math.floor(t * 2) % 2]), tx * 16, ty * 16);
    }
    return;
  }
  const spr = it.spr;
  const tile = spr === TL.deepWater || spr === TL.shallowWater;
  x.fillStyle = col('B'); x.fillRect(0, 0, spr.w, spr.h);
  const k = frameAt(spr, t);
  const g = spr.dirs ? spr.frames[Math.floor(t / (spr.dirs === 16 ? 0.5 : 1)) % spr.dirs][k] : spr.frames[spr === TL.rocks ? Math.floor(t / 1.5) % 2 : k];
  if (spr === FX.hit && Math.floor(t * 1.5) % 3 === 2) {
    // show the white flash on a rowboat too
    x.drawImage(img(EN.rowboat.frames[0], 'white'), -4, -4);
    return;
  }
  x.drawImage(img(g), 0, 0);
  if (tile) x.drawImage(img(g), 0, 0);
}
sizePreviews();
for (const it of sheetItems) addAnim(it.card, (t) => drawPreview(it, t));

// ---------- palettes ----------
const palsEl = document.getElementById('pals');
function drawPals() {
  palsEl.textContent = '';
  for (const key of ['sunny', 'moonlit', 'dusk']) {
    const d = document.createElement('details');
    if (key === style) d.open = true;
    const s = document.createElement('summary'); s.className = 'px'; s.textContent = PALETTES[key].name + ' (' + PALETTES[key].colors.length + ' colours)';
    const ul = document.createElement('ul'); ul.className = 'pal';
    PALETTES[key].colors.forEach((hex, i) => {
      const li = document.createElement('li');
      const sw = document.createElement('i'); sw.style.background = hex;
      const sp = document.createElement('span'); sp.textContent = SLOTS[i][0] + ' ' + hex;
      li.title = SLOTS[i][1]; li.setAttribute('aria-label', SLOTS[i][1] + ' ' + hex);
      li.append(sw, sp); ul.append(li);
    });
    d.append(s, ul); palsEl.append(d);
  }
}
drawPals();

// ---------- layout, buttons ----------
function layout() {
  const w = document.documentElement.clientWidth;
  pairScale = w < 520 ? 2 : 3;
  pairsDrawn = false;
  setupSea();
  const ttAvail = Math.min(tt.parentElement.parentElement.clientWidth - 12, 420);
  ttScale = scaleFor(TT, ttAvail, 6);
  ttX = fit(tt, TT, TT, ttScale);
  lineupX = fit(lineup, LW, LH, scaleFor(LW, lineup.parentElement.parentElement.clientWidth - 12, 4));
  drawDirs();
  sizeNew();
  sizePreviews();
  drawStrips();
  paintChips();
  redrawAll();
}
layout();
let lastW = document.documentElement.clientWidth;
new ResizeObserver(() => {
  const w = document.documentElement.clientWidth;
  if (w !== lastW) { lastW = w; layout(); }
}).observe(document.body);

for (const b of document.querySelectorAll('[data-style]')) {
  b.addEventListener('click', () => {
    style = b.dataset.style;
    for (const o of document.querySelectorAll('[data-style]')) o.setAttribute('aria-pressed', String(o.dataset.style === style));
    pairsDrawn = false;
    drawDirs(); drawStrips(); drawPals(); paintChips(); redrawAll();
  });
}
const playBtn = document.getElementById('play');
function syncPlay() { playBtn.textContent = playing ? 'Pause' : 'Play'; playBtn.setAttribute('aria-pressed', String(!playing)); }
playBtn.addEventListener('click', () => { playing = !playing; syncPlay(); last = 0; kick(); });
syncPlay();
reduce.addEventListener?.('change', () => { playing = !reduce.matches; syncPlay(); kick(); });
const crowdBtn = document.getElementById('crowd');
crowdBtn.addEventListener('click', () => {
  S.crowd = !S.crowd;
  crowdBtn.setAttribute('aria-pressed', String(S.crowd));
  if (S.crowd) addCrowd(); else S.foes = S.foes.filter((f, i) => i < 56);
  redrawAll();
});
kick();

// ---------- pass 3: the icons ----------
const iconGrid = document.getElementById('icons');
if (iconGrid) {
  const draws = [];
  for (const [name, spr] of Object.entries(IC)) {
    const fig = document.createElement('figure');
    const c = document.createElement('canvas'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', name);
    const sc = spr.w <= 10 ? 4 : spr.w <= 16 ? 3 : 2;
    const cap = document.createElement('figcaption'); cap.textContent = name;
    fig.append(c, cap); iconGrid.append(fig);
    draws.push(() => { const x = fit(c, spr.w, spr.h, sc); x.clearRect(0, 0, spr.w, spr.h); x.drawImage(img(spr.frames[0]), 0, 0); });
  }
  const drawIcons = () => draws.forEach(d => d());
  drawIcons();
  for (const b of document.querySelectorAll('[data-style]')) b.addEventListener('click', () => setTimeout(drawIcons, 0));
}
