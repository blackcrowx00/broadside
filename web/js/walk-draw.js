// What the start island's screen and the ports' share: fetching a set of pictures, the signs, and drawing who walks there, in front of the signs too.
// `all` is a list of { y, draw(g, hard) }, sorted by y before it is drawn, so that what stands nearer covers what is behind it. `g` is what it
// is drawn on. `hard`: without its see-through dots, if it has any (a shadow on someone doesn't hide them).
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
// ISLE-11: to the nearest dot of the screen, not of the page: a dot of the land is no whole number of CSS px on most phones, and the signs slid
// on it. The last bit is for a sign that lies just between two dots: it always goes to the same one.
const onDot = v => { const dpr = devicePixelRatio || 1; return Math.round(v * dpr + 1e-6) / dpr; };
// Both of these give back where the signs that show are now, as [left, top, width, height] in CSS px.
export function placeSigns(signs, view, cx, cy) {
  const k = view.scale / (devicePixelRatio || 1), at = signs.map(g => [onDot((g.x - cx) * k), onDot((g.y - cy) * k), g.el.offsetWidth, g.el.offsetHeight]);
  signs.forEach((g, i) => { g.el.style.transform = `translate(${at[i][0]}px, ${at[i][1]}px) translate(-50%, -100%)`; });
  return at.filter((_, i) => !signs[i].el.hidden).map(([x, y, w, h]) => [x - w / 2, y - h, w, h]);
}
// The same, but every sign stays whole inside `area` (CSS px): one whose place is off to a side waits at that edge and points there.
export function keepSigns(signs, view, cx, cy, area) {
  const k = view.scale / (devicePixelRatio || 1);
  for (const g of signs) {
    const x = (g.x - cx) * k, half = g.el.offsetWidth / 2, away = x - half < area.left ? 'left' : x + half > area.right ? 'right' : '';
    if ((g.el.dataset.away || '') !== away) g.el.dataset.away = away;
  }
  const all = spread(signs.filter(g => !g.el.hidden).map(g => ({ el: g.el, x: (g.x - cx) * k, y: (g.y - cy) * k, w: g.el.offsetWidth, h: g.el.offsetHeight })), area);
  for (const r of all) r.el.style.transform = `translate(${onDot(r.left)}px, ${onDot(r.top)}px)`;
  return all.map(r => [r.left, r.top, r.w, r.h]);
}
// ISLE-10, PORT-12: the signs lie over the picture, so what can be seen of whoever walks there is shown once more on `el`, a canvas over the
// signs with a dot for every dot of the picture. Their shape, less the shape of all that is drawn after them, is filled with the finished
// picture: nobody sees where it begins or ends, and where a crate hides them the sign over it stays whole. It is empty and hidden while no
// sign (`signs`: as above) is within `near` CSS px of them. `all`: as drawSorted left it. `put`: as for addWalkers.
export function createFront(el, near) {
  const g = el.getContext('2d'); let full = false; el.style.visibility = 'hidden';
  return (view, cx, cy, all, put, signs) => {
    const k = view.scale / (devicePixelRatio || 1);
    const over = all.filter(o => {
      let met = false;
      if (o.shape) o.shape((spr, n, x, y, flip) => {
        const left = (Math.round(x - cx) - (flip ? spr.w - 1 - spr.anchor[0] : spr.anchor[0])) * k, top = (Math.round(y - cy) - spr.anchor[1]) * k;
        met ||= signs.some(([l, t, w, h]) => left < l + w + near && left + spr.w * k > l - near && top < t + h + near && top + spr.h * k > t - near);
      });
      return met;
    });
    if (full) g.clearRect(0, 0, el.width, el.height);
    if (full !== over.length > 0) { full = !full; el.style.visibility = full ? '' : 'hidden'; }
    if (!full) return;
    if (el.width !== view.w || el.height !== view.h) { el.width = view.w; el.height = view.h; }
    el.style.transform = `scale(${k})`; // not a width: that can be rounded, and a dot of the layer must lie on its dot of the picture
    for (const o of all.slice(all.indexOf(over[0]))) { // from the back to the front, as the picture is
      if (over.includes(o)) { g.globalAlpha = o.alpha; o.shape((...q) => put(g, ...q)); g.globalAlpha = 1; } else if (!o.shape) { g.globalCompositeOperation = 'destination-out'; o.draw(g, true); g.globalCompositeOperation = 'source-over'; }
    }
    g.globalCompositeOperation = 'source-in'; g.drawImage(view.b.canvas, 0, 0); g.globalCompositeOperation = 'source-over';
  };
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
    const draw = g => { const [x, y, w, h, left, top] = t.frames[t.door ? doorFrame(doors, t.door, t.frames.length) : 0]; g.drawImage(sheet, x, y, w, h, left - cx, top - cy, w, h); };
    if (t.y === null) draw(b); else all.push({ y: t.y, draw });
  }
}

// The captain and the cat (CAT-1). `put(g, sprite, frame, x, y, flip)` draws at a place on the land. `shape` gives their pictures to a `put` without the g, for createFront.
export function addWalkers(all, s, data, save, put, cx, cy) {
  const { me, cat: c } = s, [spr, flip] = pirateLook(me.face, pickedCaptain(data, save)), wear = cleanCat(data, save.cat);
  const going = s.enter ? s.enter.t / (s.land.enterSec * data.sim.tickHz) : 0; // on his way in he is before the wall, then lost in the dark
  const add = (o, y, alpha, dark, shape) => all.push({ y, alpha, shape, draw: g => {
    g.globalAlpha = alpha; g.fillStyle = 'rgba(31, 18, 32, 0.3)'; g.fillRect(Math.round(o.x - cx) - 6, Math.round(o.y - cy) + 3, 12, dark); // the shadow
    shape((...q) => put(g, ...q)); g.globalAlpha = 1;
  } });
  add(me, s.enter ? Infinity : me.y, going > 0.75 ? Math.max(0, 1 - (going - 0.75) * 4) : 1, 3, pen => pen(spr, me.moving ? Math.floor(s.tick / data.sim.tickHz * 8) % 4 : 0, me.x, me.y + 4, flip));
  add(c, c.y, 1, 2, pen => drawCat((spr, k, x, y, flip) => pen(spr, k, x, y + 4, flip), data, c, wear, s.tick));
}
export function drawSorted(all, g) { all.sort((p, q) => p.y - q.y); for (const o of all) o.draw(g); }
