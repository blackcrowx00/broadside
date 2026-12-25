// The player's ship, dressed: one hull's drawings in the chosen paint (LOOK-3),
// with the LOOK-1 parts laid over it (art/README.md). A part is its own small
// picture drawn after the hull, so a new look needs no new painting: every part
// is painted ahead with the hull (`jobs`), and changing the look never stutters.
import * as PLAYER from '../art/sprites/player.js';
import * as FLAGS from '../art/sprites/flags.js';
import { PATTERNS, TO_TRIM, goldCloth } from './patterns.js';
import { createSpriteBank } from './sprites.js';
import { pennantOf } from './looks.js';

export const PARTS = PLAYER.PART_ORDER.filter(p => p !== 'plain'); // LOOK-1: `plain` is not used

// { ...the hull's sprite, frames, parts, white, jobs }. `white(rows)` is the grid the hit
// flash is painted from: the drawing before paint, so one set of white pictures serves every
// colour. `jobs`: [grid, flip, white] for everything this ship can draw (seas.js).
export function dressShip(hull, paint) {
  const spr = PLAYER[hull], flagDye = PLAYER.TRIM_DYES[pennantOf(paint)];
  // LOOK-5: the masthead's flag has codes of its own; undyed they are the trim's own blues.
  const dye = { ...PLAYER.SAIL_DYES[paint.sail], ...PLAYER.TRIM_DYES[paint.trim], ...Object.fromEntries(Object.entries(flagDye).map(([c, to]) => [PLAYER.FLAG_CODES[c], to])) };
  const from = new Map(), jobs = [], codes = Object.keys(dye).join('');
  const re = codes ? new RegExp(`[${codes}]`, 'g') : null, on = Object.hasOwn(PATTERNS, paint.pattern || '') ? PATTERNS[paint.pattern] : null;
  const sew = paint.pattern === 'gold' ? goldCloth : on && ((c, x, y) => (on(x, y) ? TO_TRIM[c] : c)); // CPT-9
  // BDG-3: a pattern's pixels of the sails take the trim's colour; (x, y) is where the grid lies in the drawing.
  const weave = (rows, x, y) => (sew ? rows.map((r, j) => r.replace(/[csSE]/g, (c, i) => sew(c, i + x, j + y))) : rows);
  const coat = (rows, x = 0, y = 0) => { // each pixel is swapped once, from its original code
    const cloth = weave(rows, x, y), out = re ? cloth.map(r => r.replace(re, c => dye[c])) : cloth === rows ? rows : cloth;
    from.set(out, rows);
    jobs.push([out, false, false], [rows, false, true]);
    return out;
  };
  const frames = spr.frames.map(f => f.map((rows, k) => coat(rows, 0, -spr.bob[k])));
  const parts = Object.fromEntries(PARTS.map(p => [p, spr.parts[p].map(a => a && { x: a.x, y: a.y, rows: coat(a.rows, a.x, a.y) })]));
  const bow = Object.hasOwn(spr.bows, paint.bow || '') ? spr.bows[paint.bow].map(a => a && { x: a.x, y: a.y, rows: coat(a.rows, a.x, a.y) }) : null; // CPT-9
  const flag = Object.hasOwn(FLAGS, paint.flag || '') ? FLAGS[paint.flag] : null; // BDG-4
  if (flag) for (const rows of flag.frames) for (const flip of [false, true]) { from.set(rows, rows); jobs.push([rows, flip, false], [rows, flip, true]); }
  return { ...spr, frames, parts, jobs, flag, bow, white: rows => from.get(rows) };
}

// BDG-4: where the flag's picture goes in the drawing. It flies toward the stern: left when the ship sails right.
function flagAt(ship, dir) {
  const [x, y] = ship.mast[dir], F = ship.flag, left = Math.cos(dir * 2 * Math.PI / ship.dirs) >= 0;
  return { x: left ? x - F.w + 1 : x, y: y - F.anchor[1], left };
}

// Draw it with its anchor on (x, y): direction `dir`, frame `fr`, the parts in `look`.
export function drawShip(ctx, bank, ship, x, y, dir, fr, look, white = false) {
  const left = Math.round(x) - ship.anchor[0], top = Math.round(y) - ship.anchor[1];
  const cloth = ship.flag && flagAt(ship, dir);
  const pic = (rows, flip = false) => (white ? bank.get(ship.white(rows), flip, true) : bank.get(rows, flip));
  ctx.drawImage(pic(ship.frames[dir][fr]), left, top);
  const head = ship.bow && !look.includes('figurehead') && ship.bow[dir]; // the Iron Figurehead takes its place
  if (head) ctx.drawImage(pic(head.rows), left + head.x, top + head.y + ship.bob[fr]);
  for (const name of look) {
    const a = ship.parts[name][dir];
    if (a) ctx.drawImage(pic(a.rows), left + a.x, top + a.y + ship.bob[fr]);
  }
  if (cloth) ctx.drawImage(pic(ship.flag.frames[fr], cloth.left), left + cloth.x, top + cloth.y + ship.bob[fr]);
}

// A still picture of a hull in its paint for the HTML screens (the Ships screen and the title):
// seen from the side, bow a little toward the viewer, plain, cropped to the drawing, `scale` CSS px per art px.
export const paintKey = (hull, p) => [hull, p.sail, p.trim, p.pennant && `flag ${p.pennant}`, p.pattern, p.flag, p.bow].filter(Boolean).join(':');
// One drawing with its flag and figurehead in the same grid, with room around it for them.
function withFlag(ship, dir, fr) {
  const head = ship.bow && ship.bow[dir];
  if (!ship.flag && !head) return ship.frames[dir][fr];
  const P = 14, at = ship.flag && flagAt(ship, dir), rows = ship.frames[dir][fr], blank = '.'.repeat(rows[0].length + 2 * P);
  const g = [...Array(P).fill(blank), ...rows.map(r => '.'.repeat(P) + r + '.'.repeat(P)), ...Array(P).fill(blank)].map(r => [...r]);
  if (head) head.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') g[y + head.y + P + ship.bob[fr]][x + head.x + P] = c; }));
  if (at) ship.flag.frames[fr].forEach((r, y) => [...(at.left ? [...r].reverse() : r)].forEach((c, x) => { if (c !== '.') g[y + at.y + P + ship.bob[fr]][x + at.x + P] = c; }));
  return g.map(r => r.join(''));
}
const POSE = { dir: 1, frame: 0 };
export function shipPicture(canvas, data, hull, paint, scale) {
  const key = paintKey(hull, paint);
  if (canvas.dataset.shown === key) return;
  canvas.dataset.shown = key;
  const ship = dressShip(hull, paint), rows = withFlag(ship, POSE.dir, POSE.frame), k = Math.max(1, Math.round(scale * (devicePixelRatio || 1)));
  const used = rows.map((r, y) => (/[^.]/.test(r) ? y : -1)).filter(y => y >= 0), top = used[0], h = used.at(-1) - top + 1;
  const left = Math.min(...rows.map(r => r.search(/[^.]/)).filter(x => x >= 0)), w = Math.max(...rows.map(r => r.search(/\.*$/))) - left;
  const art = createSpriteBank('sunny').get(rows);
  canvas.width = w * k; canvas.height = h * k;
  canvas.style.width = `${w * scale}px`; canvas.style.height = `${h * scale}px`;
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(art, left, top, w, h, 0, 0, w * k, h * k);
  canvas.setAttribute('aria-label', `${data.hulls[hull].name}, ${data.look.sails[paint.sail].toLowerCase()} sails, ${data.look.trims[paint.trim].toLowerCase()} trim, ${data.look.trims[pennantOf(paint)].toLowerCase()} flag`);
}
