// Walking about on land where there are places to go: the start island (ISLE rules) and the ports (PORT-5 to PORT-11).
// Pure, like cave.js, and no part of the run: nothing here reads or changes it.
//
// `land` is the place as its data has it (web/data/island.js, a port of web/data/ports.js): start, places, doorSec, enterSec.
// `map` is what walk.js walks on. `off`: the places that aren't there just now.
import { moveBody } from './walk.js';
import { createCat, catStep } from './cat.js';

export function createAshore(data, land, map) {
  const px = map.px, me = { x: land.start[0] * px, y: land.start[1] * px, r: data.foot.radiusPx, face: Math.PI / 2, moving: false };
  return { data, land, tick: 0, map, me, cat: createCat(me), enter: null, inside: '', off: new Set() };
}

// ISLE-2, PORT-5: one tick of walking, as in the cave.
export function ashoreStep(s, { mx = 0, my = 0 }) {
  if (s.enter) { s.cat.moving = false; s.cat.still++; return walkIn(s); } // the cat waits outside
  const m = s.me, d = Math.hypot(mx, my), v = s.data.foot.speedPxPerSec / s.data.sim.tickHz / Math.max(1, d);
  s.tick++;
  m.moving = d > 0;
  if (!m.moving) { catStep(s); return s; }
  m.face = Math.atan2(my, mx);
  moveBody(s.map, m, mx * v, my * v, true);
  catStep(s); // CAT-1
  return s;
}

// ISLE-7: the pirate walks to the door and through it; then `inside` names the place. False where there is no door.
export function ashoreEnter(s, id) {
  const p = s.land.places[id];
  if (s.enter || !p.door) return false;
  s.enter = { id, t: 0, x: s.me.x, y: s.me.y };
  return true;
}
function walkIn(s) {
  const E = s.enter, p = s.land.places[E.id], px = s.map.px, k = Math.min(1, ++E.t / (s.land.enterSec * s.data.sim.tickHz)), m = s.me;
  const go = (from, to, u) => from + (to - from) * Math.max(0, Math.min(1, u));
  s.tick++; m.moving = true; m.face = -Math.PI / 2;
  m.x = go(E.x, p.door * px, k * 2); m.y = go(E.y, p.base * px - 7, k * 1.5 - 0.5); // to the front of it, then in
  if (k === 1) { s.inside = E.id; s.enter = null; m.moving = false; }
  return s;
}
// Out again: before the door, looking away from it.
export function ashoreLeave(s) {
  const id = s.inside || (s.enter && s.enter.id); s.enter = null; s.inside = '';
  if (!id) return s;
  const p = s.land.places[id]; [s.me.x, s.me.y] = [p.door * s.map.px, p.at[1] * s.map.px]; s.me.face = Math.PI / 2; s.me.moving = false;
  return s;
}
// ISLE-6: how far each door is open, 0 to 1, moved on by dt seconds: open while the pirate is near it or in it.
export function ashoreDoors(s, open, dt, shut = () => false) {
  const near = s.enter ? s.enter.id : s.inside || ashoreNear(s), step = dt / s.land.doorSec;
  for (const [id, p] of Object.entries(s.land.places)) if (p.door) open[id] = Math.max(0, Math.min(1, (open[id] || 0) + (id === near && !shut(id) ? step : -step)));
  return open;
}

// ISLE-3: the place whose button shows, or null.
export function ashoreNear(s) {
  let best = null, least = Infinity;
  for (const [id, p] of Object.entries(s.land.places)) {
    if (s.off.has(id)) continue;
    const d = Math.hypot(p.at[0] * s.map.px - s.me.x, p.at[1] * s.map.px - s.me.y);
    if (d <= p.near * s.map.px && d < least) { least = d; best = id; }
  }
  return best;
}
