// The review page's "Content" section: the Content phase's icons and sprites,
// animated at phone scale on all three seas side by side. Draws from the game's
// art data; layRope() and the marker, patch and anchor use here are the pattern
// art/README.md describes for the game.
import { PALETTES, LEGEND } from '../../web/art/palettes.js';
import * as PL from '../../web/art/sprites/player.js';
import * as EN from '../../web/art/sprites/enemies.js';
import * as PK from '../../web/art/sprites/pickups.js';
import * as FX from '../../web/art/sprites/effects.js';
import * as TL from '../../web/art/sprites/tiles.js';
import * as IC from '../../web/art/sprites/icons.js';
import * as AR from '../../web/art/sprites/weapons.js';
import { fortBarnacle } from '../../web/art/sprites/boss.js';

const SEAS = ['sunny', 'moonlit', 'dusk'];
// The dark palettes as they were before this pass, for the before-and-after only.
const OLD = {
  sunny: {},
  moonlit: { d: '#231b31', w: '#382c48', W: '#53465f', h: '#7a6c88', r: '#4a1230', R: '#8a2446', m: '#191f33', M: '#2f3953', n: '#535f86', N: '#8c98bf', T: '#5f5a76', i: '#8a86a2', 7: '#04060e', 8: '#151b31', 9: '#04060e' },
  dusk: { d: '#46282f', r: '#561634', R: '#8e3650', m: '#262236', M: '#454056', n: '#71667e', N: '#a898a8', 4: '#202638', 5: '#3e4a66', 7: '#1c0e22', 8: '#3a1d3a', 9: '#1c0e22' },
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const cache = new Map();
function img(g, sea, old = false) {
  let m = cache.get(g); if (!m) cache.set(g, m = {});
  const key = sea + old;
  if (m[key]) return m[key];
  const c = document.createElement('canvas'); c.width = g[0].length; c.height = g.length;
  const x = c.getContext('2d'), id = x.createImageData(c.width, c.height);
  g.forEach((r, j) => [...r].forEach((ch, i) => {
    if (ch === '.') return;
    id.data.set([...rgb((old && OLD[sea][ch]) || PALETTES[sea].colors[LEGEND[ch]]), 255], (j * c.width + i) * 4);
  }));
  x.putImageData(id, 0, 0);
  return (m[key] = c);
}
function fit(cv, w, h, css) {
  const d = Math.max(1, devicePixelRatio || 1), k = Math.max(1, Math.floor(css * d));
  cv.width = w * k; cv.height = h * k; cv.style.width = w * k / d + 'px'; cv.style.height = h * k / d + 'px';
  const x = cv.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.imageSmoothingEnabled = false;
  return x;
}
const loopF = (s, t, n = s.frames.length) => Math.floor(t * s.fps) % n;
// draw frame grid g of sprite s with its anchor on (px, py)
function put(P, s, g, px, py, flip = false) {
  const { x, sea, old } = P, im = img(g, sea, old), ax = flip ? s.w - 1 - s.anchor[0] : s.anchor[0], X = Math.round(px) - ax, Y = Math.round(py) - s.anchor[1];
  if (!flip) { x.drawImage(im, X, Y); return; }
  x.save(); x.translate(X + s.w, Y); x.scale(-1, 1); x.drawImage(im, 0, 0); x.restore();
}
const play = (P, s, t, px, py, flip) => put(P, s, s.dirs ? s.frames[0][Math.floor(t * s.fps) % s.frames[0].length] : s.frames[loopF(s, t)], px, py, flip);
// a one-shot effect that started at t0
const once = (P, s, t, px, py) => { const f = Math.floor(t * s.fps); if (t >= 0 && f < s.frames.length) put(P, s, s.frames[f], px, py); };
function water(P, t, w, h) {
  const im = img(TL.deepWater.frames[loopF(TL.deepWater, t)], P.sea);
  for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) P.x.drawImage(im, x, y);
}
const dir16 = a => ((Math.round(a / (Math.PI / 8)) % 16) + 16) % 16;

// The harpoon's rope: stamps every 2 px along the longer axis, the dark edge
// first, then light and mid strands in turn. sag: px it droops in the middle.
export function layRope(P, x0, y0, x1, y1, sag = 0) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 2)), R = AR.rope;
  const at = k => { const u = k / n; return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 4 * sag * u * (1 - u)]; };
  for (let k = 0; k <= n; k++) put(P, R, R.frames[0], ...at(k));
  for (let k = 0; k <= n; k++) put(P, R, R.frames[1 + (k >> 1) % 2], ...at(k));
}
// a marker sits just over the foe's drawing
const mark = (P, m, t, foe, x, y) => play(P, m, t, x, y - foe.anchor[1] - 1);

// ---------- the busy sea: 360 x 165 game px, 6 seconds, then again ----------
const GW = 360, GH = 165, LOOP = 6;
const arc = (u, h) => 4 * h * u * (1 - u);
function scene(P, T) {
  const t = T % LOOP, SX = 180, SY = 90;
  water(P, T, GW, GH);
  // burning patches first: they lie on the water, under everything afloat
  const PATCH = [[132, 128, 18, 0.3], [226, 134, 22, 0.8]];
  for (const [x, y, r, t0] of PATCH) {
    const a = t - t0 - 0.5, loop = AR[`flarePatch${r}`], out = AR[`flarePatchOut${r}`], burn = 3.6;
    if (a >= 0 && a < burn) put(P, loop, loop.frames[loopF(loop, a)], x, y); else once(P, out, a - burn, x, y);
  }
  // things to pick up
  play(P, PK.gemSmall, T, 28, 84); play(P, PK.gemMedium, T, 46, 90); play(P, PK.gemLarge, T, 66, 86);
  play(P, PK.doubloon, T, 336, 84); play(P, PK.crate, T, 314, 88); play(P, PK.healthPack, T, 292, 84);
  // foes: chain shot slows these two
  const chainAt = t - 0.6, cx = SX - chainAt * 110, cy = SY - 5 - chainAt * 46;
  const slow = x => cx < x && t > 0.6 && t < 5;
  const sway = Math.sin(T * 2) * 2;
  play(P, EN.rowboat, slow(116) ? T * 0.5 : T, 116 + sway, 68); play(P, EN.squid, slow(74) ? T * 0.5 : T, 74, 50);
  if (slow(116)) mark(P, FX.slowed, T, EN.rowboat, 116 + sway, 68);
  if (slow(74)) mark(P, FX.slowed, T, EN.squid, 74, 50);
  // Mast Breaker stops these two
  const bigAt = t - 1.4, bx = SX + bigAt * 110, by = SY - 5 - bigAt * 50, held = x => t > 1.4 && bx > x && t < 5;
  play(P, EN.seaHorse, held(262) ? 0 : T, 262, 56, true); play(P, EN.fireShip, T, 310, 40, true);
  if (held(262)) mark(P, FX.stopped, T, EN.seaHorse, 262, 56);
  if (held(310)) mark(P, FX.stopped, T, EN.fireShip, 310, 40);
  // foes in the burning patches
  play(P, EN.crab, T, 128, 130); play(P, EN.rowboat, T, 218, 138, true); play(P, EN.shark, T, 236, 130, true);
  // a boarded pirate sloop, and Storm Parrot's mark
  const PX = 52, PY = 138; put(P, EN.pirateSloop, EN.pirateSloop.frames[0][loopF(EN.rowboat, T) % 3], PX, PY);
  play(P, EN.serpent, T, 180, 38);
  // the harpooned mermaid, dragged in from t = 2.0 for half a second
  const hu = Math.min(1, Math.max(0, (t - 2) / 0.5)), hx = 322 - 70 * hu, hy = 118 - 10 * hu;
  if (t < 5.6) play(P, EN.mermaid, T, hx, hy, true);
  // your ship
  const sl = PL.sloop; put(P, sl, sl.frames[0][loopF(EN.rowboat, T) % 3], SX, SY);
  // boarders leap over, fight, leap home
  const deck = [[PX - 8, PY - 6], [PX + 7, PY - 4]], home = [SX - 6, SY - 6];
  deck.forEach(([dx, dy], i) => {
    const a = t - 0.4 - i * 0.15, L = AR.boarderLeap, F = AR.boarder;
    if (a < 0) return;
    const leap = (u, from, to, flip) => put(P, L, L.frames[u < 0.5 ? 0 : 1], from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u - arc(u, 22), flip);
    if (a < 0.4) leap(a / 0.4, home, [dx, dy], true);
    else if (a < 4.4) put(P, F, F.frames[loopF(F, a + i * 0.3)], dx, dy, i === 1);
    else if (a < 4.8) leap((a - 4.4) / 0.4, [dx, dy], home, false);
  });
  // harpoon and rope
  if (t > 1.7 && t < 2.5) {
    const u = Math.min(1, (t - 1.7) / 0.3), fx = SX + 8, fy = SY - 6, tx = hx - 6, ty = hy - 8;
    const x = fx + (tx - fx) * u, y = fy + (ty - fy) * u, d = dir16(Math.atan2(ty - fy, tx - fx)), H = AR.harpoon, [ex, ey] = H.eye[d];
    layRope(P, fx, fy, x + ex, y + ey, t < 2 ? 7 : 0);
    put(P, H, H.frames[d][0], x, y);
  }
  once(P, AR.whipBlast28, t - 2.5, 252, 104);
  // flares on their way
  for (const [x, y, , t0] of PATCH) { const u = (t - t0) / 0.5; if (u > 0 && u < 1) play(P, AR.flare, T, SX + (x - SX) * u, SY - 6 + (y - SY + 6) * u - arc(u, 30)); }
  // chains
  if (chainAt > 0 && chainAt < 1.5) play(P, AR.chain8, T, cx, cy);
  if (bigAt > 0 && bigAt < 1.6) play(P, AR.chain12, T, bx, by);
  // Swivel Gun to the east, Grapeshot to the west
  for (let k = 0; k < 4; k++) { const u = ((T * 2 + k / 4) % 1); for (const o of [-2, 3]) put(P, AR.swivelBall, AR.swivelBall.frames[0], SX + 14 + u * 100, SY - 4 + o); }
  const gu = (t - 3.4) / 0.32; if (gu > 0 && gu < 1) for (let k = 0; k < 7; k++) { const a = Math.PI + (k - 3) * 0.145; play(P, AR.grapePellet, T, SX + Math.cos(a) * (10 + 80 * gu), SY - 5 + Math.sin(a) * (10 + 80 * gu)); }
  // foe shots
  for (const [s, x0, y0] of [[AR.foeBall, 0, 24], [AR.bossShot, 40, 14]]) { const u = (T / 3) % 1; play(P, s, T, x0 + 150 * u, y0 + 6 * u); }
  play(P, AR.foeBall, T, 344 - ((T * 30) % 40), 146); play(P, AR.bossShot, T, 300 - ((T * 30) % 40), 152); play(P, PK.cannonball, T, 160, 112);
  once(P, FX.stormBolt, t - 3.0, 180, 32);
  const su = (t - 3.9) / 0.5; if (su > 0 && su < 1) play(P, AR.flare, T, SX + 34 * su, SY - 6 - 40 * su - arc(su, 30));
  once(P, AR.starBlast22, t - 4.4, 214, 44); once(P, AR.starBlast18, t - 4.6, 98, 44);
}

// ---------- sprite cards, one patch of each sea ----------
const strip = (s, w = s.w + 8, h = s.h + 8) => ({ w, h, draw: (P, t) => play(P, s, t, w / 2 - s.w / 2 + s.anchor[0], h / 2 - s.h / 2 + s.anchor[1]) });
const effect = (s, every = 1.1) => ({ w: s.w + 4, h: s.h + 4, draw: (P, t) => once(P, s, t % every, 2 + s.anchor[0], 2 + s.anchor[1]) });
const patch = (r) => ({ w: 2 * r + 12, h: 2 * r + 12, draw: (P, t) => {
  const a = t % 5, L = AR[`flarePatch${r}`], c = r + 6;
  if (a < 4) play(P, L, a, c, c); else once(P, AR[`flarePatchOut${r}`], a - 4, c, c);
  play(P, EN.crab, t, c - r * 0.4, c - 1); play(P, EN.rowboat, t, c + r * 0.3, c + r * 0.55, true);
} });
const CARDS = [
  ['Swivel Gun ball', '4 × 4, pale steel, so the quick stream reads on every sea.', { w: 40, h: 24, draw: (P, t) => { for (let k = 0; k < 3; k++) for (const o of [-2, 3]) put(P, AR.swivelBall, AR.swivelBall.frames[0], ((t * 60 + k * 16) % 48) - 4, 12 + o); } }],
  ['Grape pellet', '5 × 5, brass. Scrap Storm uses the same one.', { w: 40, h: 40, draw: (P, t) => { const u = (t * 1.6) % 1; for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.145; play(P, AR.grapePellet, t, -4 + Math.cos(a) * 44 * u, 20 + Math.sin(a) * 44 * u); } } }],
  ['Chain Shot', '19 × 19, 8 spinning frames.', strip(AR.chain8)],
  ['Mast Breaker chain', '27 × 27, drawn at its own size instead of stretched.', strip(AR.chain12)],
  ['Harpoon and rope', '17 × 17, 16 directions. The rope hangs loose in flight and pulls tight in the drag.', { w: 72, h: 44, draw: (P, t) => {
    const a = t % 2, u = Math.min(1, a / 0.35), d = a < 1.6 ? 1 : 1, x = 10 + 50 * u, y = 10 + 22 * u, [ex, ey] = AR.harpoon.eye[d];
    layRope(P, 2, 6, x + ex, y + ey, a < 0.8 ? 6 : 0); put(P, AR.harpoon, AR.harpoon.frames[d][0], x, y); } }],
  ['Boarder', '14 × 13, 4 fighting frames and 2 leaping, always in your blue.', { w: 40, h: 24, draw: (P, t) => { play(P, AR.boarder, t, 11, 18); play(P, AR.boarderLeap, t * 0.4, 29, 16); } }],
  ['Flare', '9 × 9, 3 frames.', strip(AR.flare, 24, 24)],
  ['Burning patch, 18', 'Drawn under the foes and mostly clear, so they stay readable.', patch(18)],
  ['Burning patch, 22', 'After the +4 upgrade.', patch(22)],
  ["Storm Parrot's bolt", '21 × 60. Blue-white; the storm wall\'s lightning stays yellow.', effect(FX.stormBolt)],
  ['Slowed and stopped', 'Blue chevrons mean slowed, a pale anchor means stopped.', { w: 60, h: 38, draw: (P, t) => { play(P, EN.rowboat, t * 0.5, 15, 33); mark(P, FX.slowed, t, EN.rowboat, 15, 33); play(P, EN.crab, 0, 44, 33); mark(P, FX.stopped, t, EN.crab, 44, 33); } }],
  ["Starfall's landing", 'Radius 18 and 22. A gold star, so it is never mistaken for a keg.', effect(AR.starBlast22)],
  ['Tide-Taker whip', 'Radius 28. The rope cracks round and drags the sea with it.', effect(AR.whipBlast28)],
];
const DARK = [
  ['Pirate sloop', EN.pirateSloop], ["Pirate sloop's ball", AR.foeBall], ['Your cannonball', PK.cannonball], ['Crab', EN.crab], ['Whale', EN.whale],
  ['Fort Barnacle', fortBarnacle], ["Fort Barnacle's shot", AR.bossShot], ['Rowboat', EN.rowboat], ['Crate', PK.crate], ['Large gem', PK.gemLarge], ['Doubloon', PK.doubloon],
];

// ---------- icons ----------
const ICONS = [
  ['New weapons', [['swivelGun', 'Swivel Gun'], ['grapeshot', 'Grapeshot'], ['chainShot', 'Chain Shot'], ['harpoonLine', 'Harpoon Line'], ['boardingCrew', 'Boarding Crew'], ['signalFlares', 'Signal Flares']]],
  ['New crew', [['spyglass', 'Spyglass'], ['ironFigurehead', 'Iron Figurehead'], ['quartermaster', 'Quartermaster'], ['shipsCat', "Ship's Cat"]]],
  ['New evolutions', [['stormParrot', 'Storm Parrot'], ['tideTakerLine', 'Tide-Taker Line'], ['mastBreaker', 'Mast Breaker'], ['ramBattery', 'Ram Battery'], ['boardingParty', 'Boarding Party'], ['scrapStorm', 'Scrap Storm'], ['starfall', 'Starfall']]],
  ['The Shipyard', [['hullPlanks', 'Hull Planks'], ['gunCrew', 'Gun Crew'], ['sailCloth', 'Sail Cloth'], ['longGlass', 'Long Glass'], ['spareCharts', 'Spare Charts']]],
];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const canvas = (label) => { const c = el('canvas'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); return c; };

const items = []; // { cv, w, h, scale(), draw(P, t), sea, old }
const root = document.getElementById('content-body');
const iconBox = document.getElementById('content-icons');
for (const [title, list] of ICONS) {
  iconBox.append(el('h3', '', title));
  const g = el('div', 'icongrid');
  for (const [id, name] of list) {
    const f = el('figure'), c = canvas(name + ' icon'), s = IC[id];
    f.append(c, el('figcaption', '', name)); g.append(f);
    items.push({ cv: c, w: 16, h: 16, scale: () => 4, sea: 'sunny', still: true, draw: P => { P.x.clearRect(0, 0, 16, 16); P.x.drawImage(img(s.frames[0], 'sunny'), 0, 0); } });
  }
  iconBox.append(g);
}
const seaBox = document.getElementById('content-seas');
for (const sea of SEAS) {
  const f = el('figure'); f.id = 'content-sea-' + sea; f.style.margin = '0 0 14px';
  const st = el('div', 'stage'), c = canvas(`All the new weapons at work on the ${PALETTES[sea].name} sea`);
  st.append(c); f.append(st, el('figcaption', 'cap', PALETTES[sea].name)); seaBox.append(f);
  items.push({ cv: c, w: GW, h: GH, scale: () => Math.min(3, seaBox.clientWidth / GW), sea, draw: scene });
}
function trio(box, name, note, d, olds = [false]) {
  const card = el('div', 'sheet'); card.append(el('div', 'name px', name));
  if (note) card.append(el('div', 'meta', note));
  for (const old of olds) {
    const row = el('div', 'trio');
    if (olds.length > 1) row.append(el('span', 'small', old ? 'Before' : 'After'));
    for (const sea of olds.length > 1 ? SEAS.slice(1) : SEAS) {
      const c = canvas(`${name} on the ${PALETTES[sea].name} sea${olds.length > 1 ? (old ? ', before' : ', after') : ''}`); row.append(c);
      items.push({ cv: c, w: d.w, h: d.h, scale: () => Math.min(3, (box.clientWidth - 110) / 3 / d.w, 300 / 3 / d.w), sea, old, draw: (P, t) => { water(P, t, d.w, d.h); d.draw(P, t); } });
    }
    card.append(row);
  }
  box.append(card);
}
for (const [name, note, d] of CARDS) trio(root, name, note, d);
const darkBox = document.getElementById('content-dark');
for (const [name, s] of DARK) trio(darkBox, name, '', strip(s, Math.max(24, s.w + 6), Math.max(20, s.h + 6)), [true, false]);

// ---------- drawing: only what is on screen, only while the page is playing ----------
function paint(it, t) { if (it.x) it.draw({ x: it.x, sea: it.sea, old: it.old }, t); }
function size() { for (const it of items) { it.x = fit(it.cv, it.w, it.h, it.scale()); paint(it, clock); } }
const playBtn = document.getElementById('play'), mine = document.getElementById('content-play');
const paused = () => playBtn.getAttribute('aria-pressed') === 'true';
let clock = 2.75, last = 0, frozen = false; // starts at a busy moment, for people who prefer no motion
const io = new IntersectionObserver(es => { for (const e of es) items.find(i => i.cv === e.target).on = e.isIntersecting; }, { rootMargin: '40px' });
for (const it of items) io.observe(it.cv);
function tick(ts) {
  const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
  if (!frozen && !paused()) { clock += dt; for (const it of items) if (it.on && !it.still) paint(it, clock); }
  requestAnimationFrame(tick);
}
const sync = () => { mine.textContent = paused() ? 'Play' : 'Pause'; };
mine.addEventListener('click', () => { playBtn.click(); sync(); });
playBtn.addEventListener('click', () => setTimeout(sync, 0));
sync(); size(); requestAnimationFrame(tick);
let lastW = document.documentElement.clientWidth;
addEventListener('resize', () => { const w = document.documentElement.clientWidth; if (w !== lastW) { lastW = w; size(); } });
// for art/tools/shots-content.js: hold every picture at one moment
window.__content = { at(t) { frozen = true; clock = t; for (const it of items) paint(it, t); } };
