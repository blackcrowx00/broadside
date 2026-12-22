// The player's ship, dressed: one hull's drawings in the chosen paint (LOOK-3),
// with the LOOK-1 parts laid over it (art/README.md). A part is its own small
// picture drawn after the hull, so a new look needs no new painting: every part
// is painted ahead with the hull (`jobs`), and changing the look never stutters.
import * as PLAYER from '../art/sprites/player.js';
import { createSpriteBank } from './sprites.js';

export const PARTS = PLAYER.PART_ORDER.filter(p => p !== 'plain'); // LOOK-1: `plain` is not used

// { ...the hull's sprite, frames, parts, white, jobs }. `white(rows)` is the grid the hit
// flash is painted from: the drawing before paint, so one set of white pictures serves every
// colour. `jobs`: [grid, flip, white] for everything this ship can draw (seas.js).
export function dressShip(hull, paint) {
  const spr = PLAYER[hull], dye = { ...PLAYER.SAIL_DYES[paint.sail], ...PLAYER.TRIM_DYES[paint.trim] };
  const from = new Map(), jobs = [], codes = Object.keys(dye).join('');
  const re = codes ? new RegExp(`[${codes}]`, 'g') : null;
  const coat = rows => { // each pixel is swapped once, from its original code
    const out = re ? rows.map(r => r.replace(re, c => dye[c])) : rows;
    from.set(out, rows);
    jobs.push([out, false, false], [rows, false, true]);
    return out;
  };
  const frames = spr.frames.map(f => f.map(coat));
  const parts = Object.fromEntries(PARTS.map(p => [p, spr.parts[p].map(a => a && { x: a.x, y: a.y, rows: coat(a.rows) })]));
  return { ...spr, frames, parts, jobs, white: rows => from.get(rows) };
}

// Draw it with its anchor on (x, y): direction `dir`, frame `fr`, the parts in `look`.
export function drawShip(ctx, bank, ship, x, y, dir, fr, look, white = false) {
  const left = Math.round(x) - ship.anchor[0], top = Math.round(y) - ship.anchor[1];
  const pic = rows => (white ? bank.get(ship.white(rows), false, true) : bank.get(rows));
  ctx.drawImage(pic(ship.frames[dir][fr]), left, top);
  for (const name of look) {
    const a = ship.parts[name][dir];
    if (a) ctx.drawImage(pic(a.rows), left + a.x, top + a.y + ship.bob[fr]);
  }
}

// A still picture of a hull in its paint for the HTML screens (the Ships screen and the title):
// seen from the side, bow a little toward the viewer, plain, cropped to the drawing, `scale` CSS px per art px.
const POSE = { dir: 1, frame: 0 };
export function shipPicture(canvas, data, hull, paint, scale) {
  const key = `${hull}:${paint.sail}:${paint.trim}`;
  if (canvas.dataset.shown === key) return;
  canvas.dataset.shown = key;
  const ship = dressShip(hull, paint), rows = ship.frames[POSE.dir][POSE.frame], k = Math.max(1, Math.round(scale * (devicePixelRatio || 1)));
  const used = rows.map((r, y) => (/[^.]/.test(r) ? y : -1)).filter(y => y >= 0), top = used[0], h = used.at(-1) - top + 1;
  const left = Math.min(...rows.map(r => r.search(/[^.]/)).filter(x => x >= 0)), w = Math.max(...rows.map(r => r.search(/\.*$/))) - left;
  const art = createSpriteBank('sunny').get(rows);
  canvas.width = w * k; canvas.height = h * k;
  canvas.style.width = `${w * scale}px`; canvas.style.height = `${h * scale}px`;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(art, left, top, w, h, 0, 0, w * k, h * k);
  canvas.setAttribute('aria-label', `${data.hulls[hull].name}, ${data.look.sails[paint.sail].toLowerCase()} sails, ${data.look.trims[paint.trim].toLowerCase()} flag and trim`);
}
