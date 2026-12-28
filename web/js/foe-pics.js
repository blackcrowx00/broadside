// The enemies' pictures (LOOK-6): one sheet, web/art/foes.png, laid out in web/art/foes.js. The page waits for it before
// it draws anything, but not for long: without it, the older letter-grid sprites show, so the game always starts.
import * as ENEMIES from '../art/sprites/enemies.js';
import * as BOSS from '../art/sprites/boss.js';
import * as SINKING from '../art/sprites/sinking.js';
import { FOE_PICS, SHEET } from '../art/foes.js';

const WAIT_MS = 2000; // after the code is in; index.html has the sheet on its way before that
let pics = null; // name -> sprite, once the sheet is in

// `sheet`: { data, width } of the whole picture. A frame is { data, sw, x, y, w, h }; sprites.js paints it.
export function cutFoes(sheet, table = FOE_PICS) {
  const out = {};
  for (const [name, { at, ...spr }] of Object.entries(table)) {
    const all = at.map(([x, y]) => ({ data: sheet.data, sw: sheet.width, x, y, w: spr.w, h: spr.h })), n = all.length / (spr.dirs || 1);
    out[name] = { ...spr, frames: spr.dirs ? Array.from({ length: spr.dirs }, (_, d) => all.slice(d * n, d * n + n)) : all };
  }
  return out;
}

// False for a sheet that broke off on its way: its lowest picture is then empty.
export function whole(cut) {
  const f = Object.values(cut).flatMap(s => s.frames.flat()).reduce((a, b) => (b.y + b.h > a.y + a.h ? b : a));
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.data[((f.y + y) * f.sw + f.x + x) * 4 + 3]) return true;
  return false;
}

// One sheet from web/art, cut up; null if it is missing, broken or slow.
export async function fetchSheet(file, size, table) {
  const img = new Image(); let timer = 0;
  img.src = new URL(`../art/${file}`, import.meta.url).href;
  try {
    await Promise.race([img.decode(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('slow')), WAIT_MS); })]);
    const c = document.createElement('canvas'); [c.width, c.height] = size;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const cut = cutFoes(g.getImageData(0, 0, ...size), table); c.width = c.height = 0; return whole(cut) ? cut : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
export async function loadFoePics() { pics = await fetchSheet('foes.png', SHEET, FOE_PICS); return !!pics; }

export const foeSprite = name => pics?.[name] || ENEMIES[name] || BOSS[name] || null;
export const sinkSprite = name => (pics && pics[`${name}Sinks`]) || SINKING[name] || null;
