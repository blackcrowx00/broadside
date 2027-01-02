// Draws the three ports to walk about in (PORT-5 to PORT-7) and the ships at their docks: node art/tools/ports.js [sunny lantern cove ships]
// They grew from the sketches the owner loved (art/review/sketches/port.js) and use its tools. Every scene is 512 x 256:
// a ground (a picture without the ship and the walkers), four frames of only what changes from it, and a sheet of the things
// walkers can go behind, with the doors. web/art/port.js says where each thing lies and goes; web/data/ports.js holds the maps.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Mesh, turned, noise, hash, fbm, Pic, hex } from '../review/sketches/r3.js';
import * as I from '../review/sketches/island.js';
import { person } from '../review/sketches/people.js';
import * as T from '../review/sketches/port.js';
import { QUAY, LIP, BOLLARDS, drawShips } from './portships.js';
import { ports as MAPS } from '../../web/data/ports.js';
// What is laid out in a port is counted, each thing once: art/tools/ports-laid.json, which a test reads (PORT-5). So nothing goes missing without a word.
const LAID = { on: false, n: {} }, counted = (from, names) => Object.fromEntries(names.map(k => [k, (...a) => { laid(k); return from[k](...a); }])), laid = k => { if (LAID.on) LAID.n[k] = (LAID.n[k] || 0) + 1; };
const { mix, code, step, allMats, sky, cloud, sea, mirror, layer, stand, made, post, foam, lamps, halo, strings, rockface, spikes, crags, planks } = T, { door, win, lantern, openDoors } = I;
const { bollard, box, stall, basket, tavern, ribs, tall, shack, lampPost, skiff, ladder, chest, gull } = counted(T, ['bollard', 'box', 'stall', 'basket', 'tavern', 'ribs', 'tall', 'shack', 'lampPost', 'skiff', 'ladder', 'chest', 'gull']), { barrel, bush, palm, house, coil } = counted(I, ['barrel', 'bush', 'palm', 'house', 'coil']);

const W = 512, H = 256, N = 4, PI = Math.PI, { sin, cos, max, min, floor, abs, hypot } = Math; T.size(W, H);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../web/art'), berth = id => MAPS.list[id].ship[0] * 16, EDGE = MAPS.list.sunny.ship[1] * 16 + QUAY, BASE = 172; // px: where the ship's anchor lies across, the quay's far edge, the foot of the buildings' front walls
const blend = (c, k) => c.map((v, i) => min(255, v * k[i]));

// ---------- townsfolk (nobody a player can be) ----------
const SKIN = '#f0b890', TAN = '#c98a5c', DEEP = '#8a5638', FOLK = {
  grocer: { skin: DEEP, coat: '#e0963a', vest: '#f4eee0', legs: '#6b4a34', hat: 'scarf', hatC: '#d8483e', hair: '#3a2030', long: true }, fisher: { skin: TAN, coat: '#4c8a8c', vest: '#e8d8b0', legs: '#5a4a3a', hat: 'scarf', hatC: '#e6c25a', hair: '#8a8088', beard: 'long' },
  hand: { skin: SKIN, coat: '#e6e2da', stripes: '#c8463e', vest: null, legs: '#46506e', hat: 'scarf', hatC: '#3f7a56', hair: '#4a3020', beard: 'short', bare: true }, cook: { skin: SKIN, coat: '#9a5a8c', vest: '#f4eee0', legs: '#4a3a5a', hat: 'scarf', hatC: '#f4eee0', hair: '#a8582c', long: true },
};
const folk = (M, n, x, y, z, heading, o) => laid(n) ?? stand(M, person(FOLK[n], o), x, y, z, { heading });

// ---------- things ----------
const MORE = { bottle: { ramp: ['#1c5a48', '#2f8a62', '#5cc48a', '#b4f0c4', '#f2fff0'], pri: 1.6, edge: '#123a34' }, cork: { ramp: ['#8a5a34', '#c08c54', '#e0b47c'], pri: 1.6 }, scroll: { ramp: ['#c9a878', '#f0dcb0', '#fff6dc'], pri: 1.8 }, soot: { ramp: ['#1b1420', '#2a1f2c', '#3c2e3a'] } };
const bottleSpot = lamp => M => { laid('bottle'); // the message in a bottle: it stands on a barrel, with paper and more bottles beside it
  barrel(M, 0, 0, 0, 1.2); const B = (x, y, z, s) => { M.group().tube([[x, y, z], [x, y, z + 0.6 * s], [x, y, z + 6.4 * s], [x, y, z + 7.8 * s], [x, y, z + 8.6 * s], [x, y, z + 11 * s]], t => (t < 0.62 ? 3 : t < 0.8 ? 2.2 : 1.35) * s, 'bottle', 12); M.group().tube([[x, y, z + 11 * s], [x, y, z + 13 * s]], 1.1 * s, 'cork', 7); };
  B(-0.6, -1, 13, 1.15); M.group().tube([[-2.3, -4.6, 15.4], [1.4, -4.6, 19.4]], 1.25, 'scroll', 7);
  box(M, 8, -3, 0, 12, 8); B(11.6, 2, 8, 0.72); if (lamp) { M.group().tube([[17, 4, 8], [17, 4, 9.6]], 2.4, 'iron', 7); M.group().ball([17, 4, 12.4], [2.1, 2.1, 2.7], 'lamp', 0, 0, 7); M.group().tube([[17, 4, 15], [17, 4, 16.6]], t => 2.4 - 1.6 * t, 'iron', 7); } else B(16.4, 3, 8, 0.72); 
};
function yard(M, { walls = 'board', roof = 'blue', stone = false } = {}) { // the shipwright's: an open bay with a hull on the stocks, and an office with a door
  M.group().box(-46, 12, 25, 27, 0, 37, walls, 'beam'); M.group().box(-46, -43, 0, 26, 0, 37, walls); M.group().box(12, 46, 0, 26, 0, 37, walls); if (stone) M.group().box(11.5, 46.5, -0.8, 26, 0, 6, 'block');
  M.group().box(-43, 12, 0.5, 25, 0, 0.6, 'soot'); for (const x of [-44.5, -16, 12.5, 44.8]) { M.group().box(x - 1.8, x + 1.8, -1.6, 1.6, 0, 37, 'beam'); } for (const [x, s] of [[-44.5, 1], [12.5, -1]]) M.group().tube([[x, -0.4, 25], [x + s * 10, -0.4, 36]], 1.1, 'beam', 5);
  ribs(M, -16, 13, 0.8, 23, 0.86); door(M, 31, 13, 25.5); win(M, 19, 15); lantern(M, 41, -1.4, 22); M.group().box(20, 43, -2.6, 0, 28.6, 30, 'beam');
  M.group().tube([[-16, -2, 37], [-16, -2, 33]], 0.4, 'iron', 4); M.group().ball([-16, -2, 31], [1.6, 1.6, 2.2], 'lamp', 0, 0, 7);
  for (const [x, l] of [[-38, 9], [-34, 12], [-30, 8]]) M.group().tube([[x, 24.4, 33], [x, 24.4, 33 - l]], 0.7, 'iron', 5); // tools on the back wall
  const U = new Mesh(); house(U, { w: 94, d: 28, wall: 3, ridge: 25, roof, walls, base: 'beam', eave: 4 }); M.add(U, p => [p[0], p[1], p[2] + 36]);
}
const inn = (M, o) => { tavern(M, o); for (const x of [-3, 24.5]) { M.group().tube([[x, -4, 24], [x, -4, 21]], 0.4, 'iron', 4); M.group().ball([x, -4, 19.4], [1.5, 1.5, 2], 'lamp', 0, 0, 6); } };
const table = (M, x, y) => { laid('table'); M.group().tube([[x, y, 0], [x, y, 9]], 1.6, 'beam', 7); M.group().tube([[x, y, 9], [x, y, 10.6]], 8.5, 'board', 16); M.group().surf((u, v) => { const a = u * 2 * PI; return [x + cos(a) * 8.5 * v, y + sin(a) * 8.5 * v, 10.7]; }, 16, 2, 'board', (u, v) => [cos(u * 2 * PI) * v * 9, sin(u * 2 * PI) * v * 9]); for (const [a, b] of [[-3, -2], [3.5, 1]]) M.group().tube([[x + a, y + b, 10.6], [x + a, y + b, 14]], 1.5, 'gold', 8); };
const cask3 = M => { barrel(M, 0, 0); barrel(M, 11, 3); barrel(M, 5, -8); barrel(M, 5.5, 0, 11, 0.95); }, crates = M => { box(M, 0, 0, 0, 16); box(M, 18, 3, 0, 12); box(M, 2, 2, 14.4, 11); };
const cannonballs = (M, x, y) => { laid('cannonballs'); for (const [a, b, c] of [[0, 0, 0], [5, 0, 0], [2.5, 4, 0], [2.5, 1.4, 4]]) M.group().ball([x + a, y + b, c + 2.6], 2.6, 'iron', 0, 0, 8); };
const anchor = (M, x, y) => { laid('anchor'); M.group().tube([[x + 4, y, 1.6], [x + 30, y + 6, 1.6]], 1.4, 'iron', 7); M.group().tube([[x, y + 11, 1.4], [x, y + 3, 1.4], [x + 4, y - 1, 1.4], [x + 8, y - 8, 1.4], [x + 15, y - 9, 1.4]], 1.6, 'iron', 7); M.group().tube([[x + 25, y - 3, 2.6], [x + 23, y + 13, 2.6]], 1.3, 'board', 6); M.group().tube(Array.from({ length: 13 }, (_, i) => [x + 32 + 2.6 * cos(i / 6 * PI), y + 6 + 5 * sin(i / 6 * PI), 1.4]), 0.8, 'iron', 5); };
const net = (M, x0, y0, w, d) => { laid('net'); M.group().surf((u, v) => { const x = x0 + w * u, y = y0 + d * v; return [x, y, 0.8 + 5 * sin(PI * u) * sin(PI * v) * (0.5 + noise(x / 7, y / 7, 3))]; }, 20, 14, 'net', (u, v) => [u * w, v * d]); for (const [a, b] of [[0.1, 0.12], [0.45, 0], [0.86, 0.2], [0.72, 0.86]]) M.group().ball([x0 + a * w, y0 + b * d, 2.4], 2.2, 'red2', 0, 0, 6); };

// ---------- lamplight ----------
// On walls a lamp shines sideways and down, not up onto the roof; on the floor it lies as a flat pool around where the lamp stands.
const GLOWS = new Set(['#ffe9a0', '#ffe58a', '#ffd35a', '#ff9a3a', '#ffdf7e', '#ffd76a']), blink = (f, i) => 1 + 0.07 * sin(2 * PI * f / N + i * 2.1);
const warm = (c, s) => (s ? [c[0] * (1 + 0.62 * s) + 34 * s, c[1] * (1 + 0.52 * s) + 20 * s, c[2] * (1 - 0.08 * s) + 2 * s].map(v => min(255, v)) : c), bands = (s, x, y, n = 5) => floor(min(1, s) * n + ((x + y) % 2 ? 0.62 : 0.3)) / n;
function lightUp(img, L, f, r, k = 1, floorAt = null, pools = []) {
  return { ...img, col: img.col.map((c, o) => { if (!c || GLOWS.has(code(c))) return c; const x = o % W, y = floor(o / W); let s = 0;
    if (floorAt && floorAt[o]) pools.forEach((l, i) => { const d = hypot(x - l.x, (y - l.y) * 2.3) / (l.r * blink(f, i)); if (d < 1) s += (1 - d) * l.k; });
    else L.forEach((l, i) => { const R = r * (0.55 + 0.6 * l.k) * (l.k === 1 ? blink(f, i) : 1), dy = y - l.y, d = hypot(x - l.x, dy < 0 ? dy * 2.6 : dy * 1.15) / R; if (d < 1) s += (1 - d) * l.k; });
    return warm(c, bands(s, x, y) * k); }) };
}
const poolsOf = (lc, things, r) => [...lc.filter(l => l.k === 1).map(l => ({ x: l.x, y: l.y > 125 ? BASE + 6 : EDGE + 8, r, k: 0.85 })), ...things.flatMap(t => lamps(t.imgs[0]).filter(l => l.k === 1).map(l => ({ x: l.x, y: t.y - 4, r: r * 1.15, k: 0.8 })))];
const floorOf = (walk, img) => Uint8Array.from(img.col, (c, o) => (c && walk.col[o] && o >= (EDGE - 2) * W && code(c) === code(walk.col[o]) ? 1 : 0));

// ---------- putting a port together ----------
// What stands by itself: `put(y, fn(mesh, worldY), { door })`, y being where it meets the ground, in px down the picture.
class Stage {
  constructor(view, mats, opts = {}) { this.V = view; this.S = sin(view * PI / 180); this.mats = mats; this.opts = opts; this.things = []; this.doors = []; }
  y(px) { return (H - px) / this.S; }
  draw(M) { return layer(M, this.mats, this.V, this.opts); }
  put(px, fn) { const M = new Mesh(); fn(M, this.y(px)); const t = { y: px, M, imgs: [this.draw(M)] }; this.things.push(t); return t; }
  // a building stands in the ground picture; only the door and the wall around it lie over whoever goes in. `build` draws everything that touches it.
  way(id, build, x, w = 34, h = 46) { this.doors.push({ id, build, x, w, h }); }
  finish(cover, L = [], r = 40) { LAID.on = false; // the door pictures, all lit by the lamps, and the shadows of the things on the ground
    const cut = (img, x0, y0, x1, y1) => ({ ...img, col: img.col.map((c, o) => { const x = o % W, y = (o - x) / W; return x >= x0 && x < x1 && y >= y0 && y < y1 ? c : null; }) });
    const all = this.things.map(t => ({ y: t.y, imgs: t.imgs })), shade = new Uint8Array(W * H); for (const t of this.things) t.imgs[0].shadow.forEach((v, o) => { if (v && o > (EDGE + 5) * W && cover[o]) shade[o] = 1; });
    for (const d of this.doors) all.push({ y: BASE, door: d.id, imgs: [0, 0.35, 0.7, 1].map(o => { openDoors(o); const img = this.draw(d.build()); openDoors(0); return cut(img, d.x - d.w / 2, BASE - d.h, d.x + d.w / 2, BASE + 3); }) });
    return { shade, things: all.map(t => ({ ...t, imgs: t.imgs.map(i => (L.length ? lightUp(i, L, 0, r) : i)) })) };
  }
}
const cover = img => Uint8Array.from(img.col, c => (c ? 1 : 0));
const shadeOn = (p, shade, k) => { for (let o = 0; o < W * H; o++) if (shade[o]) for (let i = 0; i < 3; i++) p.d[o * 4 + i] = Math.round(p.d[o * 4 + i] * k[i]); };
const bollards = (M, st, id, more = [236]) => { for (const x of [...BOLLARDS.map(b => berth(id) + b), ...more]) stand(M, made(B => bollard(B, 0, 0)), x, st.y(EDGE + 5), 0, { scale: 1.1 }); };
const posts = (M, st, id, at, r) => { // the quay's posts: where the ship lies they are a thing by themselves, for they stand before her
  const own = at.filter(x => x - berth(id) > BOLLARDS[0] && x - berth(id) < BOLLARDS[1]); for (const x of at) if (!own.includes(x)) post(M, x, st.y(EDGE) - 1, -8, 9, r);
  st.put(EDGE, (M, y) => own.forEach(x => post(M, x, y - 1, 2, 9, r)));
};

// ---------- sunny harbor: a bright morning on the quay ----------
function sunny() {
  const mats = allMats(null, { glass: { ramp: ['#27486a', '#3f7396', '#6fb0c8', '#c4ecee'], pri: 1.2 }, ...MORE }), st = new Stage(22, mats), hor = 60, bg = new Pic(W, H), edge = st.y(EDGE), base = st.y(BASE);
  sky(bg, ['#2f86d6', '#3f97de', '#56a9e6', '#74bdec', '#97d1f1', '#bbe3f4', '#d8f0f3', '#eef7ea'], hor);
  for (const [x, y, s, k] of [[330, 51, 13, 1], [262, 54, 9, 2], [484, 52, 12, 4], [298, 24, 15, 3], [212, 14, 9, 5], [420, 16, 9, 7]]) cloud(bg, x, y, s, k, ['#8fb4dc', '#aecbe8', '#cfe2f2', '#ecf5fa', '#ffffff']);
  for (const [col, a, b, h, k] of [['#8cc0d8', 280, 512, 12, 3], ['#5fa3b8', 316, 440, 11, 5]]) for (let x = a; x < b; x++) { const t = (x - a) / (b - a), y = hor - h * sin(PI * t) ** 0.7 * (0.45 + 0.8 * fbm(x / 22, 0, k)); for (let j = Math.round(y); j < hor + 1; j++) bg.set(x, j, mix(hex(col), [255, 255, 255], j - y < 1 && k === 5 ? 0.3 : 0.12 * noise(x / 4, j / 3, k))); }
  // the hill behind the street, houses climbing it, and the point with the lighthouse
  const town = new Mesh(), low = new Mesh(), DX = 78, coast = x => 260 + max(0, x - 178) * 0.5 + max(0, x - 250) ** 2 * 0.075 + 12 * (noise((x - DX) / 14, 2, 8) - 0.5), hill = (x, y) => { const d = y - coast(x), q = x - DX, up = 60 * Math.exp(-(((max(0, q + 20)) / 110) ** 2)) + 24 * Math.exp(-(((q - 150) / 50) ** 2)); return min(d * 0.5, 8) - 10 + max(0, up - max(0, q - 185) * 0.6) * min(1, max(0, d / 85)) ** 0.8 + (fbm(x / 20, y / 20, 5) - 0.5) * 7 * min(1, max(0, d / 20)); };
  town.group().surf((u, v) => { const x = -20 + 356 * u, y = 254 + 190 * v; return [x, y, hill(x, y)]; }, 96, 60, 'shore');
  const home = (x, y, w, h, walls, roof, k = 0.8) => stand(town, made(M => { house(M, { w, d: 20, wall: h, ridge: h + 15, roof, walls }); door(M, -w * 0.2, 7, 15); win(M, w * 0.22, 11); if (h > 24) for (const s of [-1, 1]) win(M, s * w * 0.24, h - 7); }), x, y, hill(x, y - 2) - 1.5, { scale: k });
  home(207, 308, 30, 30, 'ochre', 'tile', 0.95); home(236, 330, 32, 19, 'plaster', 'blue', 0.9); home(182, 356, 30, 22, 'rose', 'blue', 0.85); home(214, 366, 28, 20, 'plaster', 'tile', 0.8); home(260, 340, 26, 18, 'ochre', 'tile', 0.8); home(26, 326, 32, 20, 'plaster', 'tile', 0.95); home(76, 330, 30, 28, 'rose', 'blue', 0.95);
  home(24, 372, 30, 24, 'rose', 'tile', 1); home(62, 396, 30, 30, 'plaster', 'blue', 0.95); home(100, 384, 28, 22, 'ochre', 'tile', 0.95); home(140, 402, 28, 20, 'plaster', 'tile', 0.9); home(2, 410, 30, 28, 'ochre', 'blue', 0.9);
  for (const [x, y, s, w] of [[44, 366, 1.1, 1], [244, 370, 0.95, 1], [196, 392, 0.85, -1], [50, 316, 0.85, -1], [120, 372, 1, 1], [82, 410, 0.9, -1], [164, 404, 0.9, 1]]) stand(town, palm(x + 9, 1.15, w), x, y, hill(x, y), { scale: s });
  for (let i = 0; i < 54; i++) { const x = hash(i, 61) * 293 - 6, y = 292 + hash(i, 62) * 112, z = hill(x, y); if (z > 2) stand(town, made(M => bush(M, 0, 0, 3 + 3 * hash(i, 63), i)), x, y, z); }
  stand(town, made(M => { M.group().tube([[0, 0, -4], [0, 0, 3]], 9, 'block', 14); for (let i = 0; i < 5; i++) M.group().tube([[0, 0, 3 + i * 9], [0, 0, 12 + i * 9]], t => 6.6 - (i + t) * 0.5, i % 2 ? 'trimRed' : 'plaster', 14); M.group().tube([[0, 0, 48], [0, 0, 50]], 6.4, 'beam', 14); M.group().tube([[0, 0, 50], [0, 0, 57]], 3, 'lamp', 10); M.group().tube([[0, 0, 57], [0, 0, 63]], t => 5.4 - 5 * t, 'trimRed', 12); door(M, 0, 5, 12); }), 272, 384, hill(272, 384), { scale: 1.05 });
  // the quay and the street
  low.group().box(-20, 540, -30, edge, -12, 0, 'pave'); low.group().box(-20, 192, edge, base + 6, -12, 0, 'pave'); low.group().box(192, 540, edge - 5, edge + 1, -2, 2.4, 'cap'); const quay = st.draw(low);
  const front = () => { const M = new Mesh(); stand(M, made(B => yard(B)), 52, base, 0, { scale: 1.06 }); stand(M, made(B => inn(B, { walls: 'plaster', roof: 'tile' })), 148, base, 0, { scale: 1.4 }); return M; };
  low.add(front()); st.way('shipwright', front, 52 + 31 * 1.06); st.way('tavern', front, 148 - 8 * 1.4, 32);
  bollards(low, st, 'sunny'); stand(low, made(M => coil(M, 0, 0)), 300, st.y(EDGE + 8), 0, { scale: 1.4 }); stand(low, made(M => coil(M, 0, 0)), 470, st.y(EDGE + 8), 0, { scale: 1.3 });
  folk(low, 'fisher', 214, st.y(EDGE + 4), 0, 2.2, { armR: 2 }); low.group().tube([[217, st.y(EDGE + 2), 13], [240, st.y(EDGE - 14), 34]], 0.5, 'beam', 4); for (const [x, y] of [[196, 3], [203, 5]]) basket(low, x, st.y(EDGE + y));
  net(low, 196, 8, 54, 44); anchor(low, 366, 14);
  // what stands about
  st.put(BASE + 2, (M, y) => stand(M, made(bottleSpot(false)), 268, y, 0, { scale: 1.12 }));
  st.put(246, (M, y) => { stand(M, made(B => stall(B, 'cloth2', [['gold', 1.8], ['red2', 1.8], ['bush', 2.2]])), 300, y, 0, { scale: 1.2 }); folk(M, 'grocer', 336, y + 5, 0, -0.35, { armL: 2 }); basket(M, 262, y + 4); });
  st.put(250, (M, y) => { stand(M, made(cask3), 14, y + 8, 0, { scale: 1.35 }); stand(M, made(crates), 40, y, 0, { scale: 1.2 }); });
  st.put(250, (M, y) => { stand(M, made(crates), 462, y, 0, { scale: 1.2 }); stand(M, made(B => { barrel(B, 0, 0); barrel(B, 11, -2); }), 436, y, 0, { scale: 1.25 }); cannonballs(M, 414, y); });
  st.put(BASE + 7, (M, y) => { stand(M, made(B => { barrel(B, 0, 0); barrel(B, 9, 4, 0, 0.9); }), 172, y + 6, 0, { scale: 1.2 }); });
  st.put(231, (M, y) => { stand(M, made(B => table(B, 0, 0)), 146, y, 0, { scale: 1.15 }); folk(M, 'hand', 160, y + 6, 0, -1.2); });
  const A = st.draw(town), B = st.draw(low), done = st.finish(cover(quay)), wet = (x, y) => !B.col[y * W + x] && y > hor, frames = [];
  for (let f = 0; f < N; f++) { LAID.on = !f;
    const p = new Pic(W, H); p.d.set(bg.d);
    sea(p, f, { y0: hor, y1: EDGE + 6, far: '#d4eef0', ramp: ['#58b8dc', '#3fa9d6', '#2f9bd0', '#2a94c6', '#2fa3c4', '#3fb8c6', '#5accc8', '#7adccc'], glint: '#eefcff', is: wet, gleam: 1 });
    mirror(p, A, 0, H, f, { a: 0.3, foot: 112, is: (x, y) => wet(x, y) && x > 190 && x < 322, long: 0.7 }); p.put(A, 0, H); foam(p, A, f, (x, y) => wet(x, y) && x > 196);
    const F = new Mesh(); stand(F, made(M => { post(M, 0, 0, 0, 34, 1); T.flag(M, [0, 0, 33], f, 15, 9, 'flagRed', 1); }), 118, base + 20, 86); p.put(st.draw(F), 0, H);
    p.put(B, 0, H); shadeOn(p, done.shade, [0.74, 0.7, 0.8]); for (const [x, y, k] of [[322, 32, 0], [338, 38, 2], [250, 34, 1]]) gull(p, x, y, f + k); frames.push(p);
  }
  return { frames, things: done.things, tint: null };
}
function skiff0(p, st, x, y, f, o, wet, L, r) { const K = new Mesh(), Y = y + (f === 1 || f === 2 ? 1 : 0); skiff(K, x, 0, 0, 21, { heading: 0.3, ...o }); const i = layer(K, st.mats, st.V, { ay: Y, ...st.opts }), l = L ? lamps(i) : []; const k = L ? lightUp(i, l, f, r) : i; mirror(p, k, 0, Y, f, { a: 0.5, foot: Y - 1, is: wet, long: 0.8 }); p.put(k, 0, Y); return l; }

// ---------- lantern evening: dusk over the bay ----------
function evening() {
  const V = 18, dusk = c => { const l = (c[0] + c[1] + c[2]) / 765; return mix([c[0] * 0.5 + 12, c[1] * 0.4 + 8, c[2] * 0.6 + 34], [236, 140, 128], max(0, l - 0.55) * 0.62); }, mats = allMats(dusk, { ...MORE, walk: { ramp: T.own.deck.ramp, tex: (u, v) => T.own.deck.tex(u * 0.55, v * 0.34) } }), O = { sun: [-1, -0.35, 0.75], amb: 0.24, dif: 0.6 }, st = new Stage(V, mats, O), bg = new Pic(W, H), shore = 116, edge = st.y(EDGE), base = st.y(BASE);
  sky(bg, ['#1b1746', '#251c55', '#352467', '#4d2d78', '#6f3a84', '#97498a', '#c05c80', '#e27a6c', '#f79e5e', '#ffc66c'], 108, 3);
  for (let i = 0; i < 70; i++) { const y = hash(i, 5) ** 1.6 * 42, b = hash(i, 6); bg.set(hash(i, 4) * W, y, [255, 240, 220], (b > 0.8 ? 0.95 : 0.5) * (1 - y / 52)); }
  const [mx, my] = [286, 24]; for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) { const d = hypot(x, y); if (d < 12) bg.set(mx + x, my + y, hex(hypot(x + 4, y + 3) < 3.2 || hypot(x - 4, y - 1) < 2.3 || hypot(x + 1, y - 6) < 1.8 ? '#f0d8b0' : d > 10.4 && x + y > 5 ? '#e8c49c' : '#fff2cc')); else if (d < 13) bg.set(mx + x, my + y, [255, 220, 190], 0.25); }
  for (const [x, y, s, k] of [[318, 32, 8, 3], [474, 46, 12, 2], [250, 46, 10, 5], [350, 16, 7, 8], [498, 24, 7, 9]]) cloud(bg, x, y, s, k, ['#4a2c74', '#6a3880', '#954a86', '#c8647c', '#f09070'], [-0.7, 0.45]);
  for (let x = 0; x < W; x++) for (let y = Math.round(88 - 20 * fbm(x / 40, 1, 4) - 10 * sin(x / W * PI)); y < shore; y++) bg.set(x, y, hex(y < 96 ? '#5a2f6c' : '#4a2a66'));
  const far = new Mesh(), back = new Mesh(), low = new Mesh(), Y = st.y(shore);
  far.group().box(180, 540, Y - 4, Y + 60, -3, 7, 'block', 'pave'); for (let x = 186; x < 540; x += 11) post(far, x, Y - 6, -6, 9, 1.2);
  let x = 184; [[34, 1, 'wall', 'tile'], [30, 2, 'plaster', 'tile'], [27, 3, 'ochre', 'blue'], [36, 1, 'wall', 'tile'], [27, 2, 'rose', 'blue'], [38, 2, 'plaster', 'tile'], [26, 3, 'ochre', 'tile'], [36, 1, 'plaster', 'blue'], [30, 2, 'rose', 'tile'], [26, 3, 'plaster', 'blue'], [34, 2, 'ochre', 'tile'], [28, 2, 'rose', 'blue']].forEach(([w, n, a, b], k) => { w *= 0.92; stand(far, made(M => tall(M, w / 0.82, n, a, b, { k, lit: 0.8 })), x + w / 2, Y + 4 + (k % 3) * 3, 7, { scale: 0.82 }); x += w + 1.6; });
  stand(far, made(M => { M.group().box(-8, 8, 0, 16, 0, 62, 'block'); for (const z of [22, 40]) win(M, 0, z); M.group().box(-9.4, 9.4, -1.4, 17.4, 60, 63, 'beam'); for (const q of [-7, 7]) for (const y of [1, 15]) post(M, q, y, 62, 74, 1.1); M.group().ball([0, 6, 69], [3, 3, 3.4], 'gold', 0, 0, 8); M.group().tube([[0, 8, 74], [0, 8, 92]], t => 12 - 11.6 * t, 'blue', 4); }), 244, Y + 32, 7, { scale: 0.92 });
  for (let i = 0; i < 7; i++) lampPost(far, 196 + i * 48, Y - 3, 7, 22, i % 2 ? 1 : -1);
  // the old town piled up behind the street
  stand(back, made(M => tall(M, 38, 5, 'plaster', 'tile', { k: 1 })), 18, base + 66, 0, { scale: 1.2 }); stand(back, made(M => tall(M, 30, 5, 'ochre', 'blue', { k: 2 })), 66, base + 70, 0, { scale: 1.12 }); stand(back, made(M => tall(M, 34, 4, 'rose', 'tile', { k: 4 })), 110, base + 64, 0, { scale: 1.2 }); stand(back, made(M => tall(M, 30, 4, 'plaster', 'blue', { k: 5 })), 154, base + 66, 0, { scale: 1.1 }); stand(back, made(M => tall(M, 24, 3, 'ochre', 'tile', { k: 7 })), 190, base + 62, 0, { scale: 1.12 });
  // the boardwalk
  low.group().box(-20, 540, -30, edge, -4, 0, 'beam', 'walk'); low.group().box(-20, 214, edge, base + 80, -4, 0, 'beam', 'walk'); low.group().box(214, 540, edge - 4, edge + 1, -3, 2.2, 'beam'); posts(low, st, 'lantern', [214, 248, 282, 316, 418, 452, 486], 2.2); const walk = st.draw(low);
  const front = () => { const M = new Mesh(); stand(M, made(B => inn(B, { walls: 'rose', roof: 'blue' })), 56, base, 0, { scale: 1.4 }); stand(M, made(B => yard(B, { walls: 'wall', roof: 'tile', stone: true })), 152, base, 0, { scale: 1.06 }); return M; };
  low.add(front()); st.way('tavern', front, 56 - 8 * 1.4, 32); st.way('shipwright', front, 152 + 31 * 1.06); bollards(low, st, 'lantern');
  for (const [a, w] of [[224, -1], [304, 1]]) lampPost(low, a, st.y(EDGE + 4), 0, 50, w); const near = st.put(EDGE + 4, (M, y) => lampPost(M, 488, y, 0, 50, -1)); /* before her stern */ stand(low, made(M => coil(M, 0, 0)), 456, st.y(EDGE + 8), 0, { scale: 1.4 }); folk(low, 'fisher', 284, st.y(EDGE + 4), 0, 2.3);
  st.put(BASE + 2, (M, y) => stand(M, made(bottleSpot(true)), 246, y, 0, { scale: 1.12 }));
  st.put(236, (M, y) => { stand(M, made(B => { stall(B, 'cloth', [['fish', 1.9], ['red2', 1.8], ['gold', 1.8]]); for (const q of [-14, 14]) { B.group().tube([[q, 0, 26], [q, 0, 23]], 0.4, 'iron', 4); B.group().ball([q, 0, 21], [1.8, 1.8, 2.3], 'lamp', 0, 0, 7); } }), 306, y, 0, { scale: 1.2 }); folk(M, 'cook', 306, y + 26, 0, 0.1); });
  st.put(250, (M, y) => { stand(M, made(cask3), 12, y + 8, 0, { scale: 1.35 }); stand(M, made(B => { box(B, 0, 0, 0, 14); box(B, 16, 2, 0, 11); }), 40, y, 0, { scale: 1.2 }); });
  st.put(250, (M, y) => { stand(M, made(crates), 466, y, 0, { scale: 1.2 }); basket(M, 452, y, 0); basket(M, 438, y + 3, 0); });
  st.put(BASE + 8, (M, y) => { stand(M, made(B => { barrel(B, 0, 0); barrel(B, 10, 3); }), 88, y, 0, { scale: 1.15 }); });
  st.put(231, (M, y) => { stand(M, made(B => table(B, 0, 0)), 88, y, 0, { scale: 1.15 }); folk(M, 'hand', 103, y + 8, 0, -1.2); folk(M, 'grocer', 72, y + 6, 0, 1.1); M.group().ball([88, y, 14.6], [1.7, 1.7, 2.3], 'lamp', 0, 0, 7); });
  st.put(244, (M, y) => lampPost(M, 200, y, 0, 52, 1)); st.put(244, (M, y) => lampPost(M, 398, y, 0, 52, -1));
  const A = st.draw(far), B = st.draw(back), C = st.draw(low), all = { ...C, col: C.col.map((c, o) => near.imgs[0].col[o] || c) }, rest = st.things.filter(t => t !== near), ti = rest.map(t => lamps(t.imgs[0])).flat(), [la, lb, lc] = [A, B, all].map(lamps), pools = poolsOf(lc, rest, 46), flat = floorOf(walk, C), done = st.finish(cover(walk), [...lc, ...ti], 40), frames = [];
  for (let f = 0; f < N; f++) { LAID.on = !f;
    const p = new Pic(W, H), a = lightUp(A, la, f, 17), b = lightUp(B, lb, f, 24), c = lightUp(C, lc, f, 34, 1, flat, pools), wet = (x, y) => y >= shore && !C.col[y * W + x]; p.d.set(bg.d);
    sea(p, f, { y0: shore, y1: EDGE + 8, far: '#d87a78', ramp: ['#c0607c', '#9c4e84', '#7c4286', '#603880', '#4c3078', '#3e2a70', '#342666', '#2c225c'], glint: '#f2a07c', is: wet, gleam: -0.1 });
    p.put(a, 0, H); mirror(p, a, 0, H, f, { a: 0.62, foot: shore, is: wet, long: 1.15, wob: 1.2 }); const lk = skiff0(p, st, 270, 147, f, { lamp: true, heading: 0.32 }, wet, true, 34);
    p.put(b, 0, H); strings(p, f, [[60, 34, 236, 42, 10], [236, 42, 392, 46, 11], [392, 46, 512, 40, 9]]); p.put(c, 0, H); shadeOn(p, done.shade, [0.8, 0.76, 0.84]); strings(p, f, [[224, 121, 304, 121, 4]]);
    for (const [L, r] of [[la, 9], [lb, 10], [lc, 17], [lk, 16]]) halo(p, L, f, r); frames.push(p);
  }
  return { frames, things: done.things, tint: '#b79cce' };
}

// ---------- pirate cove: a town of wrecks inside a sea cave ----------
function cove() {
  const V = 18, grade = c => [c[0] * 0.62 + 6, c[1] * 0.66 + 8, c[2] * 0.76 + 24], mats = allMats(grade, { ...MORE, walk: { ramp: T.own.deck.ramp, tex: (u, v) => T.own.deck.tex(u * 0.55, v * 0.34) } }), O = { sun: [-0.8, -0.45, 1.3], amb: 0.25, dif: 0.62 }, st = new Stage(V, mats, O), shore = 116, hor = 96, bg = new Pic(W, H), edge = st.y(EDGE), base = st.y(BASE);
  mats.rock = { edge: '#120e22', ramp: ['#17162f', '#20213f', '#2c3252', '#3c4766', '#50607e', '#6a7f98', '#8fa9b8'], tex: (u, v, P) => { const x = P[0] / 11 + P[1] / 30, y = (P[2] + P[1] * 0.4) / 9, X = floor(x), Y = floor(y); let a = 9, b = 9, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const d = hypot(X + i + hash(X + i, Y + j, 1) - x, Y + j + hash(X + i, Y + j, 2) - y); if (d < a) { b = a; a = d; n = hash(X + i, Y + j, 3); } else if (d < b) b = d; } const g = fbm(P[0] / 9 + 40, P[2] / 7 + 40, 13); return g > 0.62 && P[2] > 6 ? { m: 'moss', d: (n - 0.8) * 0.3 } : (n - 0.5) * 0.3 - (b - a < 0.09 ? 0.2 : 0); } };
  // out there: the bay in the sun
  const cx = berth('cove') - 6, wide = 132; sky(bg, ['#2f86cc', '#4298d6', '#58aade', '#70bae4', '#8acaea', '#a4d8ee', '#c6e8f0'], hor, 2); for (const [x, y, s, k] of [[266, 68, 13, 3], [472, 74, 12, 4], [438, 47, 9, 5]]) cloud(bg, x, y, s, k, ['#a8cbe6', '#c6def0', '#e2f0f8', '#ffffff']);
  for (const [a, l, h] of [[226, 92, 11], [436, 78, 7]]) for (let x = a + 1; x < a + l; x++) { const y = hor - h * sin((x - a) / l * PI) ** 0.6 * (0.6 + 0.7 * fbm(x / 14, 3, 1)); for (let j = Math.round(y); j < hor; j++) bg.set(x, j, hex(j - y < 1 ? '#9fd0c8' : '#7ab8c4')); }
  const open = (x, y) => { const q = (x - cx - (y - 60) * 0.12) / (wide + 16 * (fbm(y / 17, 3, 9) - 0.5) * 2), w = (118 - y) / (104 - 16 * (fbm(x / 21, 7, 9) - 0.5) * 2); return Math.sqrt(q * q + max(0, w) ** 2.4) + (noise(x / 6, y / 6, 4) - 0.5) * 0.09; };
  const hole = (x, y) => hypot((x - 122 - y * 0.5) / 24, (y - 2) / 15) + (noise(x / 5, y / 4, 6) - 0.5) * 0.3;
  for (let y = 0; y < 18; y++) for (let x = 84; x < 170; x++) if (hole(x, y) < 1) bg.set(x, y, hex(step(['#a8dcf4', '#d4eef6', '#fbfbe8'], 0.2 + y / 16)));
  const rough = new Uint8Array(W * shore).map((_, o) => (open(o % W, floor(o / W)) > 1 && hole(o % W, floor(o / W)) > 1 ? 1 : 0)), held = [...Array(W).keys()].filter(x => rough[x]); for (const o of held) { rough[o] = 2; for (const q of [o - 1, o + 1, o - W, o + W]) if (rough[q] === 1 && abs(q % W - o % W) < 2) { rough[q] = 2; held.push(q); } } // no stone hangs in the air
  const wall = (x, y) => y < shore - 5 * noise(x / 4, 3, 5) && rough[y * W + x] === 2, rim = (x, y) => 0.42 * Math.exp(-(open(x, y) - 1) * 5.5) + 0.36 * Math.exp(-(hole(x, y) - 1) * 2.2);
  rockface(bg, wall, { k: 3, base: 0.27, light: rim }); for (let i = 0; i < 34; i++) { const a = PI * (0.1 + 0.8 * i / 33), x0 = cx + cos(a) * (wide - 2) + 8; let y = 0; while (y < 100 && wall(x0 | 0, y)) y++; if (y > 3 && y < 90 && hash(i, 8) > 0.35) for (let j = -3; j < 5 + 12 * hash(i, 9); j++) { const x = x0 + sin(j / 3 + i); bg.set(x, y + j, hex(j % 3 ? '#2f7a4c' : '#5aa855')); if (j % 3 === 1) bg.set(x + (j % 2 ? 1 : -1), y + j, hex('#7cc45c')); } }
  const seen = { w: W, h: H, ax: 0, ay: H, col: Array.from({ length: W * H }, (_, o) => (o < W * hor || wall(o % W, floor(o / W)) ? [...bg.d.subarray(o * 4, o * 4 + 3)] : null)) };
  // on the left: a galleon thrown up on the rocks long ago, huts on her back, and the shipwright's shop built against her side
  const cool = q => { for (const m of Object.values(q.mats)) if (!m.glow) { m.ramp = m.ramp.map(c => code(grade(hex(c)))); m.edge = '#120e22'; } return q; }, wreck = cool(T.ship('galleon', 2.55, 3.5, { bare: true })), Y = 280, side = wreck.mats['ship hull'], planking = side.tex, left = new Mesh(), right = new Mesh(), low = new Mesh();
  side.tex = (u, v, P) => { const d = hypot((u - 0.5) / 0.17, (v - 0.52) / 0.3) + (noise(u * 34, floor(v * 9), 4) - 0.5) * 0.7; return d < 1 ? (floor(u / 0.055) !== floor(u / 0.055 - 0.24) ? -0.12 : { m: 'ship dark', d: -0.2 }) : planking(u, v, P); };
  crags(left, [[-4, Y + 40, 4, 40, 26, 46], [44, Y + 34, -4, 40, 24, 34], [84, Y + 26, -6, 24, 18, 26], [130, Y + 40, -6, 34, 20, 40], [172, Y + 46, -8, 30, 18, 26], [112, Y + 60, 0, 30, 20, 60], [204, Y + 96, -8, 30, 20, 40], [222, Y + 78, -8, 18, 14, 26], [236, Y + 92, -10, 13, 12, 14], [246, Y + 70, -12, 9, 8, 9]]);
  left.add(turned(wreck.M, { roll: 0.05, pitch: -0.05, at: [34, Y + 14, 30] })); planks(left, -10, 62, Y + 40, 26, 90, [[4, 50], [56, 40]]); stand(left, made(M => shack(M, 34, 21, { roof: 'thatch', k: 1 })), 24, Y + 48, 90); planks(left, 20, 112, Y + 46, 24, 118, [[100, 40]]);
  for (const x of [22, 58]) post(left, x, Y + 48, 90, 118, 1.5); stand(left, made(M => shack(M, 31, 18, { roof: 'cloth2', walls: 'wall' })), 46, Y + 54, 118, { scale: 0.94 }); ladder(left, 68, Y + 44, 80, 121); stand(left, made(M => { barrel(M, 0, 0); }), 72, Y + 52, 118, { scale: 0.8 });
  // on the right: the foot of the arch, and the landing of the bridge up on it
  crags(right, [[520, Y + 74, 0, 30, 26, 92], [506, Y + 54, -8, 18, 16, 44], [524, Y + 26, -6, 24, 18, 40], [492, Y + 42, -12, 11, 9, 12]]); planks(right, 488, 540, Y + 44, 26, 118, []); for (const y of [45, 64]) right.group().tube([[491, Y + y, 115], [508, Y + y, 97]], 1.5, 'beam', 6);
  // the rope bridge under the arch
  const [b0, b1] = [108, 490], deck = t => [b0 + (b1 - b0) * t, Y + 54, 121 - 12 * 4 * t * (1 - t)], sway = f => 0.9 * sin(2 * PI * f / N), bridge = f => { const M = new Mesh(), P = (t, dy = 0, dz = 0) => { const p = deck(t); return [p[0], p[1] + dy, p[2] + dz + sway(f) * sin(PI * t * 2)]; }; for (let i = 0; i < 70; i++) { const [x, y, z] = P((i + 0.5) / 70); if (hash(i, 77) > 0.06) M.group().box(x - 1.9, x + 1.9, y - 6, y + 6, z - 1, z + 0.4, 'board'); }
    for (const s of [-6, 6]) { M.group().tube(Array.from({ length: 41 }, (_, i) => P(i / 40, s, 9 - 2.4 * sin(PI * (i / 40 * 5 % 1)))), 0.55, 'rope', 4); for (let i = 0; i <= 20; i++) M.ropes.push({ a: P(i / 20, s, 0), b: P(i / 20, s, 8), c: '#6e5a50' }); }
    for (const t of [0.16, 0.5, 0.84]) { const q = P(t, -6.4, -2); M.group().tube([q, [q[0], q[1], q[2] - 3]], 0.4, 'iron', 4); M.group().ball([q[0], q[1], q[2] - 5.4], [1.9, 1.9, 2.5], 'lamp', 0, 0, 7); } laid('hand'); stand(M, person(FOLK.hand, { step: f % 2 ? 1 : 0, armR: 2 }), ...P(0.3), { heading: 1.1, scale: 0.8 }); return M; };
  // the landing
  low.group().box(-20, 540, -30, edge, -4, 0, 'beam', 'walk'); low.group().box(-20, 204, edge, base + 30, -4, 0, 'beam', 'walk'); low.group().box(204, 540, edge - 4, edge + 1, -3, 2.2, 'beam'); posts(low, st, 'cove', [204, 392, 422], 2.3); const walk = st.draw(low);
  const front = () => { const M = new Mesh(); // the shop: ship's planks between two old ribs, under a scrap of sail; and the tavern, a hut of driftwood
    stand(M, made(B => { B.group().box(-26, 26, 0, 24, 0, 31, 'board'); for (const x of [-25, -9, 9, 25]) B.group().box(x - 1.5, x + 1.5, -1.4, 1.4, 0, 32, 'beam'); B.group().box(-28, 28, -2, 25, 31, 33, 'beam'); door(B, 0, 13, 25.5); win(B, -17.4, 15); lantern(B, 12.6, -1.8, 22); B.group().surf((u, v) => [-29 + 58 * u, 25 - 34 * v, 45 - 14 * v - 1.4 * sin(PI * u * 4) * v], 24, 8, 'cloth', (u, v) => [u * 58, v * 34]); for (const s of [-1, 1]) B.group().tube([[s * 29, -4, 0], [s * 30, -4, 20], [s * 26, -4, 38], [s * 18, -4, 48]], 1.8, 'trunk', 7); B.group().tube([[17, -2, 0], [17, -2, 14]], 0.8, 'beam', 5); B.group().tube([[14, -2.6, 12], [21, -2.6, 16]], 1.2, 'iron', 6); }), 62, base, 0, { scale: 1.06 });
    stand(M, made(B => { house(B, { w: 40, d: 20, wall: 24, ridge: 41, roof: 'thatch', walls: 'wall', base: 'beam' }); door(B, -6, 9.4, 19); win(B, 9, 13); lantern(B, 1.6, -1.6, 17); B.group().surf((u, v) => [2 + 16 * u, -0.6 - 6 * v, 22 - 3.4 * v], 8, 4, 'cloth2', u => [u * 16, 0]); B.group().box(8, 14, 8, 14, 32, 48, 'block'); B.group().tube([[19, -2, 27], [27, -2, 27]], 0.8, 'iron', 5); B.group().box(21, 27, -2.6, -1.6, 16, 25, 'beam'); B.group().box(22, 25.2, -3.2, -2.2, 17.6, 22, 'gold'); B.group().box(21.8, 25.4, -3.3, -2.2, 21.8, 23.2, 'white'); }), 160, base, 0, { scale: 1.4 }); return M; };
  low.add(front()); st.way('shipwright', front, 62, 34, 42); st.way('tavern', front, 160 - 6 * 1.4, 28, 40); bollards(low, st, 'cove', []);
  for (const [a, w] of [[214, 1], [494, -1]]) lampPost(low, a, st.y(EDGE + 4), 0, 48, w); crags(low, [[-8, base + 4, 0, 34, 14, 30]]); stand(low, made(M => coil(M, 0, 0)), 404, st.y(EDGE + 8), 0, { scale: 1.4 }); folk(low, 'fisher', 474, st.y(EDGE + 4), 0, 2.2);
  st.put(BASE + 2, (M, y) => stand(M, made(bottleSpot(true)), 231, y, 0, { scale: 1.12 }));
  st.put(BASE, (M, y) => stand(M, made(B => { barrel(B, 0, 0, 0, 0.8); B.group().tube([[0, 0, 9], [0, 0, 10.6]], 2.4, 'iron', 7); B.group().ball([0, 0, 13.4], [2.1, 2.1, 2.7], 'lamp', 0, 0, 7); B.group().tube([[0, 0, 16], [0, 0, 17.6]], t => 2.4 - 1.6 * t, 'iron', 7); }), 364, y, 0, { scale: 1.1 })); // a light by the gangway
  st.put(236, (M, y) => { stand(M, made(chest), 302, y, 0, { scale: 1.5, heading: 0.12 }); });
  st.put(250, (M, y) => { stand(M, made(crates), 18, y, 0, { scale: 1.2 }); stand(M, made(B => { barrel(B, 0, 0); barrel(B, 11, -2); }), 68, y, 0, { scale: 1.2 }); });
  st.put(250, (M, y) => { stand(M, made(cask3), 474, y + 8, 0, { scale: 1.3 }); stand(M, made(B => { box(B, 0, 0, 0, 14); }), 448, y, 0, { scale: 1.2 }); cannonballs(M, 426, y); });
  st.put(231, (M, y) => { stand(M, made(B => table(B, 0, 0)), 128, y, 0, { scale: 1.15 }); folk(M, 'grocer', 113, y + 6, 0, 1.1); M.group().ball([128, y, 14.6], [1.7, 1.7, 2.3], 'lamp', 0, 0, 7); });
  st.put(244, (M, y) => lampPost(M, 388, y, 0, 50, -1)); crags(low, [[-6, 4, -8, 40, 20, 20], [520, 4, -8, 40, 20, 20]]);
  const wreckMats = { ...mats, ...wreck.mats }, A = layer(left, wreckMats, V, O), B = st.draw(right), C = st.draw(low), ti = st.things.map(t => lamps(t.imgs[0])).flat(), [la, lb, lc] = [A, B, C].map(lamps), pools = poolsOf(lc, st.things, 42), flat = floorOf(walk, C), done = st.finish(cover(walk), [...lc, ...ti], 34), frames = [];
  const edgeRock = (x, y) => hole(x, y) > 1.12 && y < 5 + spikes(x, 5) * (x > 150 && x < 480 ? 0.62 : 0) || (y < EDGE - 10 && (x < 3 + 7 * noise(y / 13, 2, 3) - max(0, y - 90) * 0.4 || x > W - 3 - 7 * noise(y / 13, 5, 3) + max(0, y - 90) * 0.4)), dark = new Pic(W, H); rockface(dark, edgeRock, { k: 8, base: 0.16, cw: 12, ch: 12 });
  const pool = (x, y) => hypot((x - 256) / 46, (y - 206) / 15); // where the sunbeam meets the planks
  for (let f = 0; f < N; f++) { LAID.on = !f;
    const p = new Pic(W, H), a = lightUp(A, la, f, 24, 0.6), b = lightUp(B, lb, f, 24, 0.6), c = lightUp(C, lc, f, 32, 0.9, flat, pools), wet = (x, y) => y >= hor && !C.col[y * W + x] && !wall(x, y), K = st.draw(bridge(f)), lk = lamps(K), k = lightUp(K, lk, f, 16); p.d.set(bg.d);
    sea(p, f, { y0: hor, y1: EDGE + 8, far: '#dff4ee', ramp: ['#62c4dc', '#50bcd6', '#3cb0c8', '#2a98b8', '#1f82a6', '#1a7296', '#186a8c', '#1a7090'], glint: '#e2fcf6', is: wet, gleam: 0.9, tone: (c, x, y) => mix(c, [16, 22, 58], min(0.8, max(0, abs(x - cx - (y - shore) * 0.25) - wide + 28) / 150)) });
    mirror(p, seen, 0, H, f, { a: 0.4, foot: shore, is: wet, long: 1.2, wob: 1.3 }); mirror(p, b, 0, H, f, { a: 0.4, foot: 146, is: (x, y) => wet(x, y) && x > 470, long: 0.6 });
    p.put(k, 0, H); p.put(a, 0, H); p.put(b, 0, H); foam(p, B, f, wet, '#a8e4e4', 0.6); p.put(c, 0, H); shadeOn(p, done.shade, [0.76, 0.74, 0.84]);
    for (let y = 186; y < 226; y++) for (let x = 200; x < 312; x++) { const d = pool(x, y) + (noise(x / 4, y / 2, 3) - 0.5) * 0.12; if (d < 1 && C.col[y * W + x]) { const o = (y * W + x) * 4; p.set(x, y, blend([...p.d.subarray(o, o + 3)], d < 0.72 ? [1.7, 1.62, 1.3] : [1.32, 1.3, 1.14])); } }
    for (let y = 3; y < 208; y++) { const t = y / 206, l = 104 + 110 * t, r = 152 + 146 * t; for (let x = floor(l); x < r; x++) { const q = (x - l) / (r - l), s = q > 0.3 && q < 0.42 || q > 0.72 && q < 0.78 ? 0.5 : 1; if (pool(x, y) < 1) continue; p.set(x, y, [226, 246, 214], 0.36 * s * (1 - t * 0.66) * (q < 0.05 || q > 0.95 ? 0.5 : 1)); } } // the sun, through the roof
    for (let i = 0; i < 44; i++) { const y = (hash(i, 31) * 190 + 4 * f / N) % 196, x = 104 + 110 * y / 206 + hash(i, 32) * (48 + 36 * y / 206); if ((i + f) % 4) p.set(x, y, [250, 255, 226], 0.7); }
    for (let o = 0; o < W * H; o++) if (dark.d[o * 4 + 3]) p.set(o % W, floor(o / W), dark.d.subarray(o * 4, o * 4 + 3)); for (const [L, r] of [[la, 12], [lb, 12], [lc, 17], [lk, 11]]) halo(p, L, f, r); frames.push(p);
  }
  return { frames, things: done.things, tint: '#b9c2dc' };
}

// ---------- out ----------
function save(id, { frames, things, tint }) {
  const dir = path.join(root, 'port'), SHEET = 256, moves = new Pic(W * 2, H * 2), g = frames[0]; // a frame holds only what isn't as in the ground, which is frame 1
  frames.forEach((p, f) => { for (let o = 0; o < W * H; o++) { const c = p.d.subarray(o * 4, o * 4 + 3); if (c.some((v, i) => v !== g.d[o * 4 + i])) moves.d.set([...c, 255], ((floor(o / W) + (f >> 1) * H) * W * 2 + o % W + (f & 1) * W) * 4); } });
  const cells = things.flatMap((t, i) => { const boxes = t.imgs.map(img => { let x0 = W, y0 = H, x1 = 0, y1 = 0; img.col.forEach((c, o) => { if (c) { const x = o % W, y = floor(o / W); x0 = min(x0, x); x1 = max(x1, x + 1); y0 = min(y0, y); y1 = max(y1, y + 1); } }); return [x0, y0, x1 - x0, y1 - y0]; }); return t.imgs.map((img, f) => ({ i, f, img, b: boxes[f] })); }).sort((a, b) => b.b[3] - a.b[3]);
  let x = 0, y = 0, row = 0; for (const c of cells) { if (x + c.b[2] > SHEET) { x = 0; y += row; row = 0; } c.x = x; c.y = y; x += c.b[2]; row = max(row, c.b[3]); }
  const sheet = new Pic(SHEET, y + row); for (const c of cells) for (let j = 0; j < c.b[3]; j++) for (let i = 0; i < c.b[2]; i++) { const q = c.img.col[(c.b[1] + j) * W + c.b[0] + i]; if (q) sheet.set(c.x + i, c.y + j, q); }
  fs.mkdirSync(dir, { recursive: true }); for (const [n, p] of [['ground', g], ['moves', moves], ['things', sheet]]) { p.save(path.join(dir, `${id}-${n}.png`)); console.log(`${id}-${n}.png ${Math.round(fs.statSync(path.join(dir, `${id}-${n}.png`)).size / 1024)} KB`); }
  return { things: things.map((t, i) => ({ y: t.y, ...(t.door ? { door: t.door } : {}), frames: cells.filter(c => c.i === i).sort((a, b) => a.f - b.f).map(c => [c.x, c.y, c.b[2], c.b[3], c.b[0], c.b[1]]) })), tint };
}
const SCENES = { sunny, lantern: evening, cove }, only = process.argv.slice(2), file = path.join(root, 'port.js'), PORTS = fs.existsSync(file) ? { ...(await import(file)).PORTS } : {}, list = new URL('ports-laid.json', import.meta.url), OUT = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : {};
for (const [id, draw] of Object.entries(SCENES)) if (!only.length || only.includes(id)) {
  LAID.on = true; LAID.n = {}; PORTS[id] = save(id, draw()); LAID.on = false;
  const sum = createHash('sha1'); for (const n of ['ground', 'moves', 'things']) sum.update(fs.readFileSync(path.join(root, 'port', `${id}-${n}.png`))); // which pictures the count belongs to
  OUT[id] = { pictures: sum.digest('hex'), laid: Object.fromEntries(Object.entries(LAID.n).sort()) };
}
fs.writeFileSync(list, `{\n${Object.keys(SCENES).filter(id => OUT[id]).map(id => `  "${id}": ${JSON.stringify(OUT[id])}`).join(',\n')}\n}\n`);
fs.writeFileSync(file, `// Generated by art/tools/ports.js; never edit by hand. The ports to walk about in (PORT-5, PORT-6), in web/art/port/.
// <id>-ground.png: everything without the ship and the walkers; <id>-moves.png: ${N} frames, 2 across, ${N} a second, of what changes, over it.
// things, in <id>-things.png: y: what it is sorted by (null: under the rest); frames (a door's go from shut to open): [x, y, w, h in the sheet, left, top in the scene].
// tint: multiplied over the ship and the walkers, so they stand in the scene's light.
export const SIZE = [${W}, ${H}], FRAMES = ${N}, WATER_END = ${EDGE - LIP}; // the first line of the quay, in every port
export const PORTS = {\n${Object.keys(SCENES).map(id => `  ${id}: { tint: ${JSON.stringify(PORTS[id].tint)}, things: [\n${PORTS[id].things.map(t => `    ${JSON.stringify(t)},`).join('\n')}\n  ] },`).join('\n')}\n};\n`);
if (!only.length || only.includes('ships')) await drawShips();
