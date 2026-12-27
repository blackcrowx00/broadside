// Builds the owner's two pages, index.html (islands and the Sloop) and enemies.html (every enemy in looks B and C): node art/review/sketches/build.js (add `islands` or `enemies` for one of them)
// One self-contained file: pictures and fonts inside, and the game's own sea (web/js/water.js).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pic, hex } from './r3.js';
import { shipSheet, shipCell, CELL, FRAMES as SF } from './sloop.js';
import { islandLayers, spritePic, W, H, PX, FRAMES as WF, SUN } from './island.js';
import { FOES, FRAMES as FF, foeCell, foeSize } from './foes.js';
import * as BOSSES from '../../../web/art/sprites/boss.js';
import { createIsland } from '../../../web/engine/island.js';
import * as FOOT from '../../../web/art/sprites/foot.js';
import * as TILES from '../../../web/art/sprites/tiles.js';
import * as FOES_NOW from '../../../web/art/sprites/enemies.js';
import { sloop } from '../../../web/art/sprites/player.js';
import { LEGEND, PALETTES } from '../../../web/art/palettes.js';
import { island as I } from '../../../web/data/island.js';
import { foot } from '../../../web/data/cave.js';

const ONLY = process.argv[2];
const here = path.dirname(fileURLToPath(import.meta.url)), read = f => fs.readFileSync(path.join(here, f)), uri = (b, t) => `data:${t};base64,${b.toString('base64')}`, png = p => uri(p.png(), 'image/png');
const put = (pic, spr, k, x, y, flip) => pic.put({ ...spritePic(typeof k === 'number' ? spr.frames[k] : k, flip), ax: (spr.anchor || [0, 0])[0], ay: (spr.anchor || [0, 0])[1] }, x, y);

// the island as it is today, put together the way web/js/island-ui.js does it: 6 frames, 2 across
function today() {
  const s = createIsland({ island: I, foot, sim: { tickHz: 60 } }), { map } = s, sheet = new Pic(W * 2, H * 3);
  for (let f = 0; f < 6; f++) {
    const pic = new Pic(W, H), P = (spr, k, x, y, flip) => put(pic, spr, k, x, y, flip), all = [];
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
      const sh = s.shore[ty * map.w + tx]; P(TILES.deepWater, f % 3, tx * PX, ty * PX); if (sh) { const t = TILES[`shore${sh}`]; P(t, f % t.frames.length, tx * PX, ty * PX); } if (s.kind(tx, ty) === '=') P(FOOT.pier, 0, tx * PX, ty * PX);
      const c = I.map[ty][tx], x = (tx + 0.5) * PX, y = (ty + 0.5) * PX;
      if (c === 'T') all.push([y, TILES.palm, 0, x, y + 6]); else if (c === 'o') all.push([y, FOOT.caveRock, 0, x, y]); else if (c === 'b') all.push([y, FOOT.barrel, 0, x, y]); else if (c === '=' && ty % 2 === 0 && sh < 15) all.push([y - 8, FOOT.pierPost, 0, s.kind(tx - 1, ty) === '=' ? x + 8 : x - 8, y]);
    }
    for (const p of Object.values(I.places)) if (p.sprite) all.push([p.base * PX, FOOT[p.sprite], 0, (p.solid[0] + p.solid[2] / 2) * PX, p.base * PX - 4]);
    all.push([I.start[1] * PX + 4, FOOT.pirateSouth, 0, I.start[0] * PX, I.start[1] * PX + 8], [I.start[1] * PX + 5, FOOT.catSit, 0, I.start[0] * PX - 15, I.start[1] * PX + 10]);
    for (const [, ...a] of all.sort((p, q) => p[0] - q[0])) P(...a);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; sheet.set((f % 2) * W + x, (f >> 1) * H + y, [...pic.d.slice(o, o + 3)]); }
  }
  return sheet;
}
const art = { today: png(today()) }, meta = { W, H, PX, WF, SF, ship: I.ship.map(v => v * PX), start: I.start.map(v => v * PX), cell: { T: 36, ...CELL }, foes: {} };
{ const p = new Pic(36 * 3, 36 * 16); sloop.frames.forEach((fr, d) => fr.forEach((g, f) => put(p, {}, g, f * 36, d * 36))); art.shipT = png(p); art.moorT = art.shipT; }
for (const k of ONLY === 'enemies' ? ['B', 'C'] : ['A', 'B', 'C']) {
  const { pic, top, wash } = islandLayers(k), c = CELL[k], m = new Pic(c * SF, c); for (let f = 0; f < SF; f++) shipCell(m, f * c, 0, k, 12, f, { sun: SUN, sailing: false });
  Object.assign(art, { ['ground' + k]: png(pic), ['top' + k]: png(top), ['wash' + k]: png(wash), ['ship' + k]: png(shipSheet(k)), ['moor' + k]: png(m) });
}
for (const n of ['rowboat', 'shark', 'pirateSloop']) { const s = FOES_NOW[n], fr = s.dirs ? s.frames[4] : s.frames, p = new Pic(s.w * fr.length, s.h); fr.forEach((g, f) => put(p, {}, g, f * s.w, 0, !s.dirs)); art[n] = png(p); meta.foes[n] = { w: s.w, h: s.h, n: fr.length, ax: s.anchor[0], ay: s.anchor[1], fps: s.fps || 6 }; }
const C = PALETTES.sunny.colors; meta.sea = Object.fromEntries(['b', 'B', 'a', 'A', 'L'].map(k => [k, C[LEGEND[k]]]));

const FONTS = `@font-face{font-family:OD;src:url(${uri(read('../fonts/opendyslexic-latin-400-normal.woff2'), 'font/woff2')})}@font-face{font-family:PS;src:url(${uri(read('../fonts/press-start-2p-latin-400-normal.woff2'), 'font/woff2')})}`;
const water = read('../../../web/js/water.js').toString().replace(/^export /gm, '');
const page = (from, to, art, meta) => { const html = read(from).toString().replace('/*FONTS*/', () => FONTS).replace('/*WATER*/', () => water).replace('/*DATA*/', () => `const ART=${JSON.stringify(art)},M=${JSON.stringify(meta)};`); fs.writeFileSync(path.join(here, to), html); console.log(to, Math.round(html.length / 1024), 'KB'); };
if (ONLY !== 'enemies') page('page.html', 'index.html', art, meta);

if (ONLY === 'islands') process.exit();
// every enemy: today's drawing (from the game's own files), then looks B and C
const old = { ...FOES_NOW, ...BOSSES }, art2 = {}, foes = {};
const span = p => { let a = p.h, b = 0; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.d[(y * p.w + x) * 4 + 3]) { a = Math.min(a, y); b = y + 1; } return [a, b]; }; // first and last row with anything in it
for (const id of Object.keys(FOES)) {
  const d = { ...FOES[id], ...foeSize(id) }; let up = 0, down = 0; const fit = (p, ay) => { const [a, b] = span(p); up = Math.max(up, ay - a); down = Math.max(down, b - ay); };
  const o = old[id], fr = o.dirs ? o.frames[0] : o.frames, list = Array.isArray(fr) ? fr : [fr], p = new Pic(o.w * list.length, o.h); list.forEach((g, f) => put(p, {}, g, f * o.w, 0)); art2['T' + id] = png(p); fit(p, o.anchor[1]);
  for (const k of ['B', 'C']) { const q = new Pic(d.w * FF, d.h); for (let f = 0; f < FF; f++) foeCell(q, f * d.w, 0, id, k, f); art2[k + id] = png(q); fit(q, d.ay); }
  foes[id] = { name: d.name, w: d.w, h: d.h, ow: o.w, oh: o.h, on: list.length, ay: d.ay, oay: o.anchor[1], up, down, fps: o.fps || 5, group: d.boss ? 'boss' : d.big ? 'big' : /ghostBoat|boneBoat|drownedSailor|triton/.test(id) ? 'crew' : 'foe' };
}
for (const k of ['ground', 'top', 'wash']) for (const c of ['B', 'C']) art2[k + c] = art[k + c]; Object.assign(art2, { today: art.today, shipB: art.shipB, shipT: art.shipT, moorB: art.moorB, moorT: art.moorT });
page('enemies-page.html', 'enemies.html', art2, { ...meta, foes, FF });
