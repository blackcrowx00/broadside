// What the start island's screen and the ports' share: fetching a set of pictures, the signs, and drawing who walks there.
// `all` is a list of { y, draw }, sorted by y before it is drawn, so that what stands nearer covers what is behind it.
import { pirateLook } from './foot-art.js';
import { drawCat } from './cat.js';
import { cleanCat } from '../engine/cat.js';
import { pickedCaptain } from '../engine/captains.js';

// { name: picture } once all of them are in; fails if one of them does.
export async function fetchPics(folder, id, names) {
  return Object.fromEntries(await Promise.all(names.map(async n => { const i = new Image(); i.src = new URL(`../art/${folder}/${id}-${n}.png`, import.meta.url).href; await i.decode(); return [n, i]; })));
}

export function addSign(root, text, at, px, data = {}, cls = 'islesign') {
  const el = document.createElement('span');
  el.className = cls; el.textContent = text; Object.assign(el.dataset, data); root.append(el);
  return { el, x: at[0] * px, y: at[1] * px };
}
export function placeSigns(signs, view, cx, cy) {
  const k = view.scale / (devicePixelRatio || 1);
  for (const g of signs) g.el.style.transform = `translate(${Math.round((g.x - cx) * k)}px, ${Math.round((g.y - cy) * k)}px) translate(-50%, -100%)`;
}
// The same, but every sign stays whole inside `area` (CSS px): one whose place is off to a side waits at that edge and points there.
export function keepSigns(signs, view, cx, cy, area) {
  const k = view.scale / (devicePixelRatio || 1);
  for (const g of signs) {
    const x = (g.x - cx) * k, half = g.el.offsetWidth / 2, away = x - half < area.left ? 'left' : x + half > area.right ? 'right' : '';
    if ((g.el.dataset.away || '') !== away) g.el.dataset.away = away;
  }
  spread(signs.filter(g => !g.el.hidden).map(g => ({ el: g.el, x: (g.x - cx) * k, y: (g.y - cy) * k, w: g.el.offsetWidth, h: g.el.offsetHeight })), area).forEach(r => { r.el.style.transform = `translate(${Math.round(r.left)}px, ${Math.round(r.top)}px)`; });
}
// Pure: boxes w by h whose feet hang at (x, y), moved into the area, and down where one would lie on another. Adds left and top.
export function spread(boxes, { left, right, top }, gap = 2) {
  const done = [];
  for (const r of [...boxes].sort((p, q) => p.y - q.y)) {
    r.left = Math.max(left, Math.min(right - r.w, r.x - r.w / 2)); r.top = Math.max(top, r.y - r.h);
    for (const o of done) if (r.left < o.left + o.w + gap && o.left < r.left + r.w + gap && r.top < o.top + o.h + gap && o.top < r.top + r.h + gap) r.top = o.top + o.h + gap;
    done.push(r); done.sort((p, q) => p.top - q.top);
  }
  return done;
}

// The things of a picture sheet (web/art/island.js, web/art/port.js). A door shows how far it is open; y null is under all the rest.
export const doorFrame = (doors, id, n) => Math.round((doors[id] || 0) * (n - 1));
export function addThings(all, things, sheet, doors, b, cx, cy) {
  for (const t of things) {
    const paint = () => { const [x, y, w, h, left, top] = t.frames[t.door ? doorFrame(doors, t.door, t.frames.length) : 0]; b.drawImage(sheet, x, y, w, h, left - cx, top - cy, w, h); };
    if (t.y === null) paint(); else all.push({ y: t.y, draw: paint });
  }
}

// The captain and the cat (CAT-1). `put(sprite, frame, x, y, flip)` draws at a place on the land.
export function addWalkers(all, s, data, save, put, b, cx, cy) {
  const { me, cat: c } = s, [spr, flip] = pirateLook(me.face, pickedCaptain(data, save));
  const going = s.enter ? s.enter.t / (s.land.enterSec * data.sim.tickHz) : 0;
  all.push({ y: s.enter ? Infinity : me.y, draw: () => { // on his way in he is before the wall, then lost in the dark
    if (going > 0.75) b.globalAlpha = Math.max(0, 1 - (going - 0.75) * 4);
    b.fillStyle = 'rgba(31, 18, 32, 0.3)'; b.fillRect(Math.round(me.x - cx) - 6, Math.round(me.y - cy) + 3, 12, 3);
    put(spr, me.moving ? Math.floor(s.tick / data.sim.tickHz * 8) % 4 : 0, me.x, me.y + 4, flip);
    b.globalAlpha = 1;
  } });
  all.push({ y: c.y, draw: () => { b.fillStyle = 'rgba(31, 18, 32, 0.3)'; b.fillRect(Math.round(c.x - cx) - 6, Math.round(c.y - cy) + 3, 12, 2); drawCat((spr, k, x, y, flip) => put(spr, k, x, y + 4, flip), data, c, cleanCat(data, save.cat), s.tick); } });
}
export function drawSorted(all) { all.sort((p, q) => p.y - q.y); for (const o of all) o.draw(); }
