// The start island's screen (ISLE rules): walk about, and a button by each place. Draws it too.
// The rules are in web/engine/island.js, the map in web/data/island.js. Its two looks (ISLE-9) are pictures in
// web/art/island/, over the game's own sea; until they are in, and the waves worked out, the plain tiles show.
import { createIsland, islandStep, islandNear, islandEnter, islandLeave, islandDoors } from '../engine/island.js';
import * as FOOT from '../art/sprites/foot.js';
import * as TILES from '../art/sprites/tiles.js';
import { flowEvent } from './flow.js';
import { onTap } from './tap.js';
import { createClock, advanceFoot } from './loop.js';
import { createFootView, pirateLook } from './foot-view.js';
import { createSpriteBank } from './sprites.js';
import { dressShip, drawShip, paintKey } from './ship-sprites.js';
import { drawCat } from './cat.js';
import { cleanCat } from '../engine/cat.js';
import { coins } from './shipyard.js';
import { THINGS, SIZE, FOAM_FRAMES } from '../art/island.js';
import { isleLook, nextIsle } from './looks.js';
import { wantsCalm } from './motion.js';
import { createRetry } from './retry.js';

const SHIP_DIR = 12; // moored with its bow to the beach (12 of 16 is north)

export function createIslandUI({ data, flow, canvas, input, getSave, getHull, open, shut = () => '', setLook, sea }) {
  const $ = id => document.getElementById(id), I = data.island, label = id => shut(id) || I.places[id].button, px = data.foot.tilePx, clock = createClock(data.sim.tickHz);
  const s = createIsland(data);
  let view = null, bank = null, ship = null, shipKey = '', time = 0, near = null, look = '', calm = false;
  // ISLE-9: a look's pictures, fetched when it is first shown. Null until all are in.
  // A load that fails waits before the next try, longer each time.
  const pics = {}, tries = createRetry(I.retrySec, I.retryMostSec), picsOf = id => { const p = pics[id] || (tries.may(id, time) ? (pics[id] = load(id)) : null); return p && p.ready ? p : null; };
  function load(id) {
    const p = { ready: false };
    Promise.all(['ground', 'foam', 'things'].map(async n => { const i = p[n] = new Image(); i.src = new URL(`../art/island/${id}-${n}.png`, import.meta.url).href; await i.decode(); })).then(() => { p.ready = true; }, () => { delete pics[id]; tries.failed(id, time); });
    return p;
  }
  const showLook = id => { look = id; $('islelook').dataset.look = id; $('islelook').setAttribute('aria-label', `Look: ${I.looks[id]}`); picsOf(id); };
  const signs = Object.entries(I.places).map(([id, p]) => {
    const el = document.createElement('span');
    el.className = 'islesign'; el.dataset.sign = id; el.textContent = p.name;
    $('islesigns').append(el);
    const at = p.sign || [p.at[0], p.base - 2.6];
    return { el, x: at[0] * px, y: at[1] * px };
  });
  // CAVE-20: a board across a place that isn't open yet, saying when it is.
  for (const [id, p] of Object.entries(I.places)) if (p.shutSign) {
    const el = document.createElement('span');
    el.className = 'islesign board'; el.dataset.shut = id;
    $('islesigns').append(el);
    signs.push({ el, x: p.shutSign[0] * px, y: p.shutSign[1] * px });
  }
  const doors = {};
  const act = () => { if (flow.mode !== 'island' || !near || s.enter) return; const id = near; input.reset(); if (shut(id) || !islandEnter(s, id)) open[id](); };
  $('ashore').addEventListener('click', () => { flowEvent(flow, 'island'); });
  const changeLook = () => { if (flow.mode !== 'island') return; const id = nextIsle(data, look); setLook(id); showLook(id); $('islelook').blur(); }; // so Enter uses the place
  $('islelook').addEventListener('click', changeLook);
  $('isleback').addEventListener('click', () => { if (flow.mode === 'island') flowEvent(flow, 'title'); });
  onTap($('isledo'), act);

  function draw(dt) {
    time += dt;
    const { b } = view, { map, me } = s, [cx, cy] = view.camera(map, me.x, me.y), save = getSave(), hull = getHull();
    const put = (spr, k, x, y, flip = false) => bank.draw(b, spr, spr.frames[k], x - cx, y - cy, flip);
    const wave = Math.floor(time * 3) % 3, surf = Math.floor(time * 2), pic = picsOf(look), wet = !!pic && sea.draw(b, cx, cy, view.w, view.h, time, calm);
    for (let ty = Math.floor(cy / px); ty * px < cy + view.h; ty++) for (let tx = Math.floor(cx / px); tx * px < cx + view.w; tx++) {
      const shore = tx < 0 || ty < 0 || tx >= map.w || ty >= map.h ? 0 : s.shore[ty * map.w + tx];
      if (!wet) put(TILES.deepWater, wave, tx * px, ty * px);
      if (pic) continue;
      if (shore) { const spr = TILES[`shore${shore}`]; put(spr, surf % spr.frames.length, tx * px, ty * px); }
      if (s.kind(tx, ty) === '=') put(FOOT.pier, 0, tx * px, ty * px);
    }
    const all = [], doorAt = (id, n) => Math.round((doors[id] || 0) * (n - 1));
    if (pic) {
      const f = Math.floor(time * (calm ? 0.8 : 3.2)) % FOAM_FRAMES, [W, H] = SIZE;
      b.drawImage(pic.ground, -cx, -cy); b.drawImage(pic.foam, (f % 2) * W, (f >> 1) * H, W, H, -cx, -cy, W, H);
      for (const t of THINGS[look]) { const paint = () => { const [x, y, w, h, left, top] = t.frames[t.door ? doorAt(t.door, t.frames.length) : 0]; b.drawImage(pic.things, x, y, w, h, left - cx, top - cy, w, h); }; if (t.y === null) paint(); else all.push({ y: t.y, draw: paint }); }
    } else I.map.forEach((row, ty) => [...row].forEach((c, tx) => {
      const x = (tx + 0.5) * px, y = (ty + 0.5) * px;
      if (c === 'T') all.push({ y, draw: () => put(TILES.palm, 0, x, y + 6) });
      else if (c === 'o') all.push({ y, draw: () => put(FOOT.caveRock, 0, x, y) });
      else if (c === 'b') all.push({ y, draw: () => put(FOOT.barrel, 0, x, y) });
      else if (c === '=' && ty % 2 === 0 && s.shore[ty * map.w + tx] < 15) all.push({ y: y - 8, draw: () => put(FOOT.pierPost, 0, s.kind(tx - 1, ty) === '=' ? x + 8 : x - 8, y) });
    }));
    for (const [id, p] of Object.entries(I.places)) if (p.sprite && (!pic || id === 'gunner')) { const y = p.base * px, spr = FOOT[p.sprite]; all.push({ y, draw: () => put(spr, doorAt(id, spr.frames.length), (p.solid[0] + p.solid[2] / 2) * px, y - 4) }); }
    // Your ship, in its own paint, at the pier (ISLE-4).
    if (shipKey !== paintKey(hull, save.paint)) { shipKey = paintKey(hull, save.paint); ship = dressShip(hull, save.paint); }
    all.push({ y: I.ship[1] * px, draw: () => drawShip(b, bank, ship, I.ship[0] * px - cx, I.ship[1] * px - cy, SHIP_DIR, Math.floor(time * 2) % 3, []) });
    const [spr, flip] = pirateLook(FOOT, me.face);
    const going = s.enter ? s.enter.t / (I.enterSec * data.sim.tickHz) : 0;
    all.push({ y: s.enter ? Infinity : me.y, draw: () => { // on his way in he is before the wall, then lost in the dark
      if (going > 0.75) b.globalAlpha = Math.max(0, 1 - (going - 0.75) * 4);
      b.fillStyle = 'rgba(31, 18, 32, 0.3)'; b.fillRect(Math.round(me.x - cx) - 6, Math.round(me.y - cy) + 3, 12, 3);
      put(spr, me.moving ? Math.floor(s.tick / data.sim.tickHz * 8) % 4 : 0, me.x, me.y + 4, flip);
      b.globalAlpha = 1;
    } });
    const c = s.cat; // CAT-1
    all.push({ y: c.y, draw: () => { b.fillStyle = 'rgba(31, 18, 32, 0.3)'; b.fillRect(Math.round(c.x - cx) - 6, Math.round(c.y - cy) + 3, 12, 2); drawCat((spr, k, x, y, flip) => put(spr, k, x, y + 4, flip), data, c, cleanCat(data, save.cat), s.tick); } });
    all.sort((p, q) => p.y - q.y);
    for (const o of all) o.draw();
    view.show();
    const k = view.scale / (devicePixelRatio || 1);
    for (const g of signs) g.el.style.transform = `translate(${Math.round((g.x - cx) * k)}px, ${Math.round((g.y - cy) * k)}px) translate(-50%, -100%)`;
  }

  return {
    get island() { return s; },
    resize() { if (view) view.resize(); },
    key(e) { if (e.code === 'KeyL' && !e.ctrlKey && !e.metaKey && !e.altKey) { if (!e.repeat) changeLook(); return true; } if (e.code !== 'Enter' && e.code !== 'KeyE' && e.code !== 'Space') return false; if (!e.repeat) act(); return true; },
    show(mode) {
      const here = mode === 'island';
      $('isle').hidden = $('isleback').hidden = $('islelook').hidden = !here;
      if (!here) { $('isledo').hidden = true; near = null; sea.free(); return; }
      calm = wantsCalm(); showLook(isleLook(data, getSave()));
      if (!view) { view = createFootView(canvas, data); bank = createSpriteBank(); }
      view.resize();
      $('islebank').textContent = coins(getSave().doubloons);
      for (const { el } of signs) if (el.dataset.shut) { el.textContent = shut(el.dataset.shut); el.hidden = !el.textContent; }
      if (document.activeElement) document.activeElement.blur(); // so Enter uses the place, not the last button
      islandLeave(s); clock.acc = 0; input.reset();
    },
    // Every frame. True if the island was drawn (so the sea isn't).
    frame(dt, mode) {
      if (mode !== 'island' || !view) return false;
      advanceFoot(clock, () => { islandStep(s, input.read()); return true; }, dt);
      if (s.inside) { const id = s.inside; islandLeave(s); view.fit(); draw(dt); open[id](); return true; }
      near = s.enter ? null : islandNear(s); islandDoors(s, doors, dt, shut);
      $('isledo').hidden = !near;
      if (near && $('isledo').textContent !== label(near)) $('isledo').textContent = label(near);
      view.fit(); draw(dt);
      return true;
    },
  };
}
