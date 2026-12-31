// The start island's screen (ISLE rules): walk about, and a button by each place. Draws it too.
// The rules are in web/engine/island.js, the map in web/data/island.js. It is drawn from pictures (ISLE-9) in
// web/art/island/, over the game's own sea; until they are in, and the waves worked out, the plain tiles show.
import { createIsland, islandStep, islandNear, islandEnter, islandLeave, islandDoors } from '../engine/island.js';
import { FOOT } from './foot-art.js';
import * as TILES from '../art/sprites/tiles.js';
import { flowEvent } from './flow.js';
import { onTap } from './tap.js';
import { createClock, advanceFoot } from './loop.js';
import { createFootView } from './foot-view.js';
import { createSpriteBank } from './sprites.js';
import { dressShip, drawShip, paintKey } from './ship-sprites.js';
import { coins } from './shipyard.js';
import { THINGS, SIZE, FOAM_FRAMES } from '../art/island.js';
import { wantsCalm } from './motion.js';
import { createPictures } from './ports.js';
import { fetchPics, addSign, placeSigns, createFront, addThings, addWalkers, drawSorted, doorFrame } from './walk-draw.js';

const LOOK = 'green'; // the owner's pick
const SHIP_DIR = 12, LONG = 34; // moored with its bow to the beach (12 of 16 is north); a ship with more than LONG px over its middle lies further out

export function createIslandUI({ data, flow, canvas, input, getSave, getHull, open, shut = () => '', sea }) {
  const $ = id => document.getElementById(id), I = data.island, label = id => shut(id) || I.places[id].button, px = data.foot.tilePx, clock = createClock(data.sim.tickHz);
  const s = createIsland(data);
  let view = null, bank = null, ship = null, shipKey = '', time = 0, near = null, calm = false;
  // ISLE-9: the island's pictures, fetched when it is first shown. Null until all are in.
  // A load that fails waits before the next try, longer each time.
  const pics = createPictures({ first: I.retrySec, most: I.retryMostSec, now: () => time, load: id => fetchPics('island', id, ['ground', 'foam', 'things']) });
  const signs = Object.entries(I.places).map(([id, p]) => addSign($('islesigns'), p.name, p.sign || [p.at[0], p.base - 2.6], px, { sign: id }));
  // CAVE-20: a board across a place that isn't open yet, saying when it is.
  for (const [id, p] of Object.entries(I.places)) if (p.shutSign) signs.push(addSign($('islesigns'), '', p.shutSign, px, { shut: id }, 'islesign board'));
  const doors = {}, front = createFront($('islefront'), data.foot.signNearPx); // ISLE-10
  const act = () => { if (flow.mode !== 'island' || !near || s.enter) return; const id = near; input.reset(); if (shut(id) || !islandEnter(s, id)) open[id](); };
  $('ashore').addEventListener('click', () => { flowEvent(flow, 'island'); });
  $('isleback').addEventListener('click', () => { if (flow.mode === 'island') flowEvent(flow, 'title'); });
  onTap($('isledo'), act);

  function draw(dt) {
    time += dt;
    const { b } = view, { map, me } = s, [cx, cy] = view.camera(map, me.x, me.y), save = getSave(), hull = getHull();
    const put = (g, spr, k, x, y, flip, hard) => bank.draw(g, spr, spr.frames[k], x - cx, y - cy, flip, hard);
    const wave = Math.floor(time * 3) % 3, surf = Math.floor(time * 2), pic = pics.get(LOOK), wet = !!pic && sea.draw(b, cx, cy, view.w, view.h, time, calm);
    for (let ty = Math.floor(cy / px); ty * px < cy + view.h; ty++) for (let tx = Math.floor(cx / px); tx * px < cx + view.w; tx++) {
      const shore = tx < 0 || ty < 0 || tx >= map.w || ty >= map.h ? 0 : s.shore[ty * map.w + tx];
      if (!wet) put(b, TILES.deepWater, wave, tx * px, ty * px);
      if (pic) continue;
      if (shore) { const spr = TILES[`shore${shore}`]; put(b, spr, surf % spr.frames.length, tx * px, ty * px); }
      if (s.kind(tx, ty) === '=') put(b, FOOT.pier, 0, tx * px, ty * px);
    }
    const all = [];
    if (pic) {
      const f = Math.floor(time * (calm ? 0.8 : 3.2)) % FOAM_FRAMES, [W, H] = SIZE;
      b.drawImage(pic.ground, -cx, -cy); b.drawImage(pic.foam, (f % 2) * W, (f >> 1) * H, W, H, -cx, -cy, W, H);
      addThings(all, THINGS[LOOK], pic.things, doors, b, cx, cy);
    } else I.map.forEach((row, ty) => [...row].forEach((c, tx) => {
      const x = (tx + 0.5) * px, y = (ty + 0.5) * px;
      if (c === 'T') all.push({ y, draw: g => put(g, TILES.palm, 0, x, y + 6) });
      else if (c === 'o') all.push({ y, draw: g => put(g, FOOT.caveRock, 0, x, y) });
      else if (c === 'b') all.push({ y, draw: g => put(g, FOOT.barrel, 0, x, y) });
      else if (c === '=' && ty % 2 === 0 && s.shore[ty * map.w + tx] < 15) all.push({ y: y - 8, draw: g => put(g, FOOT.pierPost, 0, s.kind(tx - 1, ty) === '=' ? x + 8 : x - 8, y) });
    }));
    for (const [id, p] of Object.entries(I.places)) if (p.sprite && (!pic || id === 'gunner')) { const y = p.base * px, spr = FOOT[p.sprite]; all.push({ y, draw: (g, hard) => put(g, spr, doorFrame(doors, id, spr.frames.length), (p.solid[0] + p.solid[2] / 2) * px, y - 4, false, hard) }); }
    // Your ship, in its own paint, at the pier (ISLE-4).
    if (shipKey !== paintKey(hull, save.paint)) { shipKey = paintKey(hull, save.paint); ship = dressShip(hull, save.paint, 'moored'); }
    all.push({ y: I.ship[1] * px, draw: g => drawShip(g, bank, ship, I.ship[0] * px - cx, I.ship[1] * px - cy + Math.max(0, ship.anchor[1] - LONG), SHIP_DIR, Math.floor(time * 2) % ship.bob.length, []) });
    addWalkers(all, s, data, save, put, cx, cy);
    drawSorted(all, b);
    view.show();
    front(view, cx, cy, all, put, placeSigns(signs, view, cx, cy));
  }

  return {
    get island() { return s; },
    resize() { if (view) view.resize(); },
    key(e) { if (e.code !== 'Enter' && e.code !== 'KeyE' && e.code !== 'Space') return false; if (!e.repeat) act(); return true; },
    show(mode) {
      const here = mode === 'island';
      $('isle').hidden = $('isleback').hidden = !here;
      if (!here) { $('isledo').hidden = true; near = null; sea.free(); return; }
      calm = wantsCalm(); pics.get(LOOK);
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
