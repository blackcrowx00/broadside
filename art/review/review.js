// Broadside art pass 1: review page. Draws every sprite from the game's art data.
import { PALETTES, SLOTS, LEGEND } from '../../web/art/palettes.js';
import { sloop } from '../../web/art/sprites/player.js';
import * as EN from '../../web/art/sprites/enemies.js';
import { fortBarnacle } from '../../web/art/sprites/boss.js';
import * as PK from '../../web/art/sprites/pickups.js';
import * as FX from '../../web/art/sprites/effects.js';
import * as TL from '../../web/art/sprites/tiles.js';
import { CONCEPT, CONCEPT_STYLE } from './concept.js';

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

// ---------- sea scene ----------
const GW = 256, GH = 128, TS = 16;
const seaCv = document.getElementById('sea');
let seaX = null;
// corners of land for the island tiles (17 x 9 corner points for 16 x 8 tiles)
const LAND = new Set(['12,1', '13,1', '14,1', '11,2', '12,2', '13,2', '14,2', '15,2', '12,3', '13,3', '14,3', '1,6', '2,6', '1,7', '2,7']);
const isLand = (cx, cy) => LAND.has(cx + ',' + cy) ? 1 : 0;
const ISLES = [[214, 34, 36], [24, 104, 22]]; // centre and keep-out radius of each island
const SHORE = Array.from({ length: 16 }, (_, i) => TL['shore' + i]);
const PROPS = [['palm', 205, 30], ['palm', 218, 38], ['palm', 197, 41], ['rocks0', 112, 22], ['rocks1', 60, 112], ['palm', 27, 106], ['rocks0', 236, 104]];

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const TYPES = {
  rowboat: { spr: EN.rowboat, hp: 1, r: 8, speed: 13, gem: 'gemSmall' },
  shark: { spr: EN.shark, hp: 1, r: 6, speed: 20, gem: 'gemSmall' },
  fire: { spr: EN.fireShip, hp: 2, r: 10, speed: 10, gem: 'gemMedium', coin: true },
  serpent: { spr: EN.serpent, hp: 3, r: 10, speed: 11, gem: 'gemMedium' },
  ghost: { spr: EN.ghostShip, hp: 3, r: 10, speed: 8, gem: 'gemLarge', coin: true },
  boss: { spr: fortBarnacle, hp: 36, r: 18, speed: 7, gem: 'gemLarge', coin: true },
};
const LOOP = 32;
let S; // scene state
function resetScene() {
  S = { t: 0, rnd: mulberry(7), foes: [], balls: [], fx: [], drops: [], nextVolley: 0.6, spawns: {}, bossDone: false, crowd: S?.crowd || false };
  if (S.crowd) addCrowd();
}
function shipAt(t) {
  const w = (2 * Math.PI) / 16;
  const x = 104 + 64 * Math.sin(w * t), y = 76 + 24 * Math.sin(2 * w * t);
  const dx = 64 * w * Math.cos(w * t), dy = 24 * 2 * w * Math.cos(2 * w * t);
  const ang = Math.atan2(dy, dx);
  const dir = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
  return { x, y, dir };
}
function spawn(kind, x, y) {
  const T = TYPES[kind];
  S.foes.push({ kind, T, x, y, hp: T.hp, hit: 0, sink: -1, phase: S.rnd() * 3, flip: false });
}
function edgeSpawn(kind) {
  const r = S.rnd(), side = Math.floor(S.rnd() * 4);
  const [x, y] = side === 0 ? [-14, 10 + r * 110] : side === 1 ? [GW + 14, 10 + r * 110] : side === 2 ? [r * GW, -10] : [r * GW, GH + 18];
  spawn(kind, x, y);
}
function addCrowd() { for (let i = 0; i < 150; i++) edgeSpawn('rowboat'); }
const PLAN = [
  // kind, start, end, every
  ['rowboat', 0, 29, 0.45], ['shark', 1, 29, 1.6], ['serpent', 6, 26, 4], ['fire', 8, 27, 2.8], ['ghost', 14, 27, 3.4],
];
function step(dt) {
  S.t += dt;
  if (S.t > LOOP) { resetScene(); return; }
  const ship = shipAt(S.t);
  // spawns
  for (const [kind, a, b, every] of PLAN) {
    const due = Math.floor((Math.min(S.t, b) - a) / every);
    if (S.t < a) continue;
    S.spawns[kind] = S.spawns[kind] ?? -1;
    while (S.spawns[kind] < due && S.foes.length < (S.crowd ? 240 : 48)) { S.spawns[kind]++; edgeSpawn(kind); }
  }
  if (S.t > 19 && !S.boss) { S.boss = true; spawn('boss', GW + 30, 84); }
  // enemies move towards the ship
  for (const f of S.foes) {
    if (f.sink >= 0) { f.sink += dt; continue; }
    const dx = ship.x - f.x, dy = ship.y - f.y, d = Math.hypot(dx, dy) || 1;
    const sp = f.T.speed * (S.crowd && f.kind === 'rowboat' ? 0.7 : 1);
    if (d > 16) { f.x += dx / d * sp * dt; f.y += dy / d * sp * dt; }
    if (f.kind === 'boss') f.x = Math.max(f.x, 196);
    // boats go round the islands, not over them
    for (const [ix, iy, ir] of ISLES) {
      const ex = f.x - ix, ey = f.y - iy, ed = Math.hypot(ex, ey) || 1;
      if (ed < ir) { f.x = ix + ex / ed * ir; f.y = iy + ey / ed * ir; }
    }
    f.flip = dx < 0;
    f.hit = Math.max(0, f.hit - dt);
  }
  // all-round volleys: 8 balls, one each way
  S.nextVolley -= dt;
  if (S.nextVolley <= 0) {
    S.nextVolley = 0.85;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, cx = Math.cos(a), cy = Math.sin(a);
      const mx = ship.x + cx * 11, my = ship.y - 5 + cy * 8;
      S.balls.push({ x: mx, y: my, vx: cx * 95, vy: cy * 95, life: 0.75 });
      S.fx.push({ kind: 'flash', k, x: mx, y: my, t: 0, dur: 0.15 });
      S.fx.push({ kind: 'smoke', x: mx + cx * 3, y: my + cy * 3, t: 0, dur: 0.6, vx: cx * 6, vy: cy * 6 - 4 });
    }
  }
  // cannonballs
  for (const b of S.balls) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    for (const f of S.foes) {
      if (f.sink >= 0 || b.life <= 0) continue;
      const fy = f.y - (f.kind === 'boss' ? 14 : 5);
      if (Math.hypot(f.x - b.x, fy - b.y) < f.T.r) {
        b.life = -1; b.hitFoe = true; f.hp--; f.hit = 0.12;
        S.fx.push({ kind: 'hit', x: b.x, y: b.y, t: 0, dur: 0.2 });
        if (f.hp <= 0) { f.sink = 0; S.fx.push({ kind: 'splash', x: f.x, y: f.y, t: 0, dur: 0.4 }); }
      }
    }
    if (b.life <= 0 && !b.hitFoe) S.fx.push({ kind: 'splash', x: b.x, y: b.y + 3, t: 0, dur: 0.4 });
  }
  S.balls = S.balls.filter(b => b.life > 0);
  // sunk enemies drop gems (and sometimes coins)
  for (const f of S.foes) if (f.sink > 1.1 && !f.gone) {
    f.gone = true;
    S.drops.push({ kind: f.T.gem, x: f.x, y: f.y - 2, t: S.rnd() * 2 });
    if (f.T.coin) S.drops.push({ kind: 'doubloon', x: f.x + 8, y: f.y - 4, t: 0 });
  }
  S.foes = S.foes.filter(f => !f.gone);
  for (const e of S.fx) { e.t += dt; if (e.vx) { e.x += e.vx * dt; e.y += e.vy * dt; } }
  S.fx = S.fx.filter(e => e.t < e.dur);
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
function drawScene(t) {
  const x = seaX;
  if (!x) return;
  const wf = Math.floor(t * TL.deepWater.fps) % 3;
  // sea and island
  for (let ty = 0; ty < GH / TS; ty++) for (let tx = 0; tx < GW / TS; tx++) {
    x.drawImage(img(TL.deepWater.frames[wf]), tx * TS, ty * TS);
    const idx = isLand(tx, ty) | isLand(tx + 1, ty) << 1 | isLand(tx, ty + 1) << 2 | isLand(tx + 1, ty + 1) << 3;
    if (idx) x.drawImage(img(SHORE[idx].frames[Math.floor(t * 2) % 2]), tx * TS, ty * TS);
  }
  for (const [n, px, py] of PROPS) {
    const spr = n.startsWith('rocks') ? TL.rocks : TL.palm;
    drawSprite(x, spr, spr.frames[n === 'rocks1' ? 1 : 0], px, py);
  }
  // splashes on the water
  for (const e of S.fx) if (e.kind === 'splash') drawSprite(x, FX.splash, FX.splash.frames[Math.min(3, Math.floor(e.t / e.dur * 4))], e.x, e.y);
  // drops
  for (const g of S.drops) {
    const spr = PK[g.kind];
    const fr = g.kind === 'doubloon' ? frameAt(spr, g.t) : (Math.floor(g.t * 3) % 6 < 3 ? Math.floor(g.t * 3) % 3 : 0);
    drawSprite(x, spr, spr.frames[fr], g.x, g.y + (Math.floor(g.t * 2) % 2));
  }
  // enemies and the ship, back to front
  const ship = shipAt(S.t);
  const list = S.foes.map(f => ({ y: f.y, f })).concat([{ y: ship.y, ship }]).sort((a, b) => a.y - b.y);
  for (const it of list) {
    if (it.ship) {
      const fr = sloop.frames[ship.dir][frameAt(sloop, t)];
      drawSprite(x, sloop, fr, ship.x, ship.y);
      continue;
    }
    const f = it.f, spr = f.T.spr;
    const fr = spr.frames[Math.floor((t + f.phase) * spr.fps) % spr.frames.length];
    if (f.sink >= 0) {
      const sink = Math.min(spr.h, f.sink * spr.h * 0.9);
      drawSprite(x, spr, fr, f.x, f.y + sink, { flip: f.flip, clipY: f.y + 1 });
      if (Math.floor(f.sink * 8) % 2 === 0) { x.fillStyle = col('L'); x.fillRect(Math.round(f.x - 4 + (f.sink * 20) % 8), Math.round(f.y), 1, 1); x.fillRect(Math.round(f.x + 3), Math.round(f.y - 1), 1, 1); }
    } else drawSprite(x, spr, fr, f.x, f.y, { flip: f.flip, white: f.hit > 0.05 });
  }
  // cannonballs, flashes, smoke, hits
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
    } else if (e.kind === 'smoke') drawSprite(x, FX.smoke, FX.smoke.frames[Math.min(3, Math.floor(e.t / e.dur * 4))], e.x, e.y);
    else if (e.kind === 'hit') drawSprite(x, FX.hit, FX.hit.frames[Math.min(2, Math.floor(e.t / e.dur * 3))], e.x, e.y);
  }
}
function setupSea() {
  const avail = seaCv.parentElement.parentElement.clientWidth - 12;
  seaX = fit(seaCv, GW, GH, scaleFor(GW, avail, 4));
}
resetScene();
setupSea();
let simT = 0;
addAnim(seaCv, (t, dt = 0) => {
  if (dt) step(dt);
  drawScene(S.t);
});
// a still picture for people who prefer less motion
if (!playing) { for (let i = 0; i < 240; i++) step(0.05); redrawAll(); }

// ---------- before and after ----------
const PAIRS = [
  ['Player ship', CONCEPT.sloop, () => sloop.frames[0][0], sloop, '16 × 16, faces right only, no animation', '32 × 32, 8 directions, 3 frames, guns all round'],
  ['Rowboat raiders', CONCEPT.raider, () => EN.rowboat.frames[0], EN.rowboat, '16 × 16, still', '24 × 24, rowing in 3 frames'],
  ['Fire ship', CONCEPT.fire, () => EN.fireShip.frames[0], EN.fireShip, '16 × 16, one flame shape', '32 × 32, flames flicker in 3 frames'],
  ['Sea serpent', CONCEPT.serpent, () => EN.serpent.frames[0], EN.serpent, '16 × 16, still', '32 × 32, coils roll in 4 frames'],
  ['Fort Barnacle', CONCEPT.boss, () => fortBarnacle.frames[0], fortBarnacle, '24 × 24, a boat with a fort', '48 × 48, a crab wearing a fort, 3 frames'],
  ['XP gem', CONCEPT.gemL, () => PK.gemLarge.frames[0], PK.gemLarge, '8 × 8', '8, 12 and 16 pixels, with sparkles'],
  ['Doubloon', CONCEPT.coin, () => PK.doubloon.frames[0], PK.doubloon, '8 × 8, still', '12 × 12, spins in 4 frames'],
  ['Palm', CONCEPT.palm, () => TL.palm.frames[0], TL.palm, '16 × 16', '16 × 16, drawn by hand: four lit fronds, a curved shaded trunk, a sand foot'],
];
const pairsEl = document.getElementById('pairs');
const pairCanvases = [];
for (const [name, cg, , spr, before, after] of PAIRS) {
  const card = document.createElement('div'); card.className = 'pair';
  const h = document.createElement('h3'); h.textContent = name; h.style.marginTop = '0';
  const two = document.createElement('div'); two.className = 'two';
  const mk = (label) => { const fg = document.createElement('figure'); const cv = document.createElement('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', name + ', ' + label); const fc = document.createElement('figcaption'); fc.textContent = label; fg.append(cv, fc); two.append(fg); return cv; };
  const a = mk('Concept'), b = mk('Pass 1');
  const p = document.createElement('p'); p.append('Before: ' + before + '. After: ' + after + '.');
  card.append(h, two, p); pairsEl.append(card);
  pairCanvases.push({ a, b, cg, spr });
}
let pairScale = 3;
function drawPairs(t) {
  for (const { a, b, cg, spr } of pairCanvases) {
    const ci = conceptImg(cg);
    const ax = fit(a, ci.width + 2, ci.height + 2, pairScale);
    ax.fillStyle = CONCEPT_STYLE.pal[CONCEPT_STYLE.map.b][0]; ax.fillRect(0, 0, ci.width + 2, ci.height + 2);
    ax.drawImage(ci, 1, 1);
    const g = spr.dirs ? spr.frames[0][frameAt(spr, t)] : spr.frames[frameAt(spr, t)];
    const bx = fit(b, spr.w + 2, spr.h + 2, pairScale);
    bx.fillStyle = col('B'); bx.fillRect(0, 0, spr.w + 2, spr.h + 2);
    bx.drawImage(img(g), 1, 1);
  }
}
// only resize the canvases when the scale changes; otherwise just redraw
let pairsDrawn = false;
addAnim(pairsEl, (t) => {
  if (!pairsDrawn) { drawPairs(t); pairsDrawn = true; return; }
  for (const { b, spr } of pairCanvases) {
    const x = b.getContext('2d');
    const g = spr.dirs ? spr.frames[0][frameAt(spr, t)] : spr.frames[frameAt(spr, t)];
    x.fillStyle = col('B'); x.fillRect(0, 0, spr.w + 2, spr.h + 2);
    x.drawImage(img(g), 1, 1);
  }
});

// ---------- turning ----------
const DIRNAMES = ['East', 'South-east', 'South', 'South-west', 'West', 'North-west', 'North', 'North-east'];
const tt = document.getElementById('turntable');
let ttX = null;
const ORDER = [0, 7, 6, 5, 4, 3, 2, 1]; // turn to the left, round and round
addAnim(tt, (t) => {
  if (!ttX) return;
  const d = ORDER[Math.floor(t / 0.6) % 8];
  ttX.fillStyle = col('B'); ttX.fillRect(0, 0, 40, 40);
  ttX.drawImage(img(TL.deepWater.frames[Math.floor(t * 3) % 3]), 4, 4);
  ttX.drawImage(img(TL.deepWater.frames[Math.floor(t * 3) % 3]), 20, 4);
  ttX.drawImage(img(TL.deepWater.frames[Math.floor(t * 3) % 3]), 4, 20);
  ttX.drawImage(img(TL.deepWater.frames[Math.floor(t * 3) % 3]), 20, 20);
  ttX.fillStyle = col('B'); ttX.fillRect(0, 0, 40, 4); ttX.fillRect(0, 36, 40, 4); ttX.fillRect(0, 0, 4, 40); ttX.fillRect(36, 0, 4, 40);
  ttX.drawImage(img(sloop.frames[d][frameAt(sloop, t)]), 4, 4);
});
const dirsEl = document.getElementById('dirs');
const dirCanvases = [];
for (let d = 0; d < 8; d++) {
  const fg = document.createElement('figure'); const cv = document.createElement('canvas');
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Sloop facing ' + DIRNAMES[d]);
  const fc = document.createElement('figcaption'); fc.textContent = DIRNAMES[d];
  fg.append(cv, fc); dirsEl.append(fg); dirCanvases.push(cv);
}
function drawDirs() {
  const avail = dirsEl.clientWidth;
  const sc = avail < 420 ? scaleFor(32, (avail - 24) / 4, 2) : 2;
  for (let d = 0; d < 8; d++) {
    const x = fit(dirCanvases[d], 32, 32, sc);
    x.fillStyle = col('B'); x.fillRect(0, 0, 32, 32);
    x.drawImage(img(sloop.frames[d][0]), 0, 0);
  }
}

// ---------- every sprite ----------
const SHEETS = [
  ['Player sloop', sloop, 'Ship, 32 × 32. 8 directions × 3 frames: bob and wake.'],
  ['Rowboat raiders', EN.rowboat, 'Enemy, 24 × 24. 3 frames: dig, pull, lift.'],
  ['Shark fin', EN.shark, 'Enemy, 16 × 16. 3 frames.'],
  ['Fire ship', EN.fireShip, 'Enemy, 32 × 32. 3 frames of flicker.'],
  ['Sea serpent', EN.serpent, 'Enemy, 32 × 32. 4 frames.'],
  ['Ghost ship', EN.ghostShip, 'Enemy, 32 × 32. 4 frames: glow and fade.'],
  ['Fort Barnacle', fortBarnacle, 'Boss, 48 × 48. 3 frames: idle, claws up, looking round.'],
  ['XP gem, small', PK.gemSmall, 'Pickup, 8 × 8. 3 frames.'],
  ['XP gem, medium', PK.gemMedium, 'Pickup, 12 × 12. 3 frames.'],
  ['XP gem, large', PK.gemLarge, 'Pickup, 16 × 16. 3 frames.'],
  ['Doubloon', PK.doubloon, 'Pickup, 12 × 12. 4 frames of spin.'],
  ['Cannonball', PK.cannonball, 'Shot, 8 × 8.'],
  ['Muzzle flash', FX.flash, 'Effect, 16 × 16. 3 frames. Turned in quarter turns for N, S, W.'],
  ['Muzzle flash, diagonal', FX.flashDiag, 'Effect, 16 × 16. 3 frames. Turned for the other diagonals.'],
  ['Smoke puff', FX.smoke, 'Effect, 16 × 16. 4 frames.'],
  ['Splash', FX.splash, 'Effect, 16 × 16. 4 frames.'],
  ['Hit flash', FX.hit, 'Effect, 16 × 16. 3 frames, plus a white flash of the enemy.'],
  ['Deep water', TL.deepWater, 'Tile, 16 × 16. 3 frames; repeats with no seams.'],
  ['Shallow water', TL.shallowWater, 'Tile, 16 × 16. 3 frames.'],
  ['Shore pieces', 'shore', 'Tiles, 16 × 16. 16 pieces, one for each mix of land corners, 2 frames of foam. Any island shape works.'],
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
  return spr.dirs ? spr.frames.flat() : spr.frames;
}
function drawStrips() {
  for (const it of sheetItems) {
    const fr = framesOf(it.spr);
    const w = fr[0][0].length, h = fr[0].length, gap = 2;
    const avail = it.card.clientWidth - 24;
    const sc = w >= 32 ? 1.5 : 2;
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
  const g = spr.dirs ? spr.frames[Math.floor(t / 1.8) % 8][k] : spr.frames[spr === TL.rocks ? Math.floor(t / 1.5) % 2 : k];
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
  pairScale = w < 520 ? 3 : 4;
  pairsDrawn = false;
  setupSea();
  ttX = fit(tt, 40, 40, w < 520 ? 6 : 8);
  drawDirs();
  sizePreviews();
  drawStrips();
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
    for (const o of document.querySelectorAll('[data-style]')) o.setAttribute('aria-pressed', String(o === b));
    pairsDrawn = false;
    drawDirs(); drawStrips(); drawPals(); redrawAll();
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
  if (S.crowd) addCrowd(); else S.foes = S.foes.filter((f, i) => i < 48);
  redrawAll();
});
kick();
