// Draws the player's nine ships large, moored in port (PORT-7): node art/tools/portships.js (art/tools/ports.js runs it too)
// The same models, colours and file format as the ships at sea (shippics.js), but one direction, seen from the quay, with
// the sails drawn halfway up. Each comes with her own gangway and mooring ropes, so that every hull, from the raft to the
// galleon, meets the same quay: its edge is QUAY px below the anchor (and its lip LIP px nearer: the water ends there), the gangway's foot FOOT px to the left, the bollards at BOLLARDS.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Mesh, turned, render, hash, noise } from '../review/sketches/r3.js';
import { CLASSES, PALETTE, FRAMES, model, materials, figure, stemOf, pennant, mastTop } from './shipmodel.js';
import { hullW } from './fleet.js';

export const SCALE = 3.6, HEADING = -2.8, VIEW = 19, QUAY = 18, LIP = 4, FOOT = -62, BOLLARDS = [-104, 78];
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../web/art'), HULLS = ['junkyardRaft', 'sloop', 'schooner', 'brigantine', 'bombKetch', 'frigate', 'turtleShip', 'galleon', 'flyingDutchman'];
const PARTS = { stripes: { stripes: 1 }, emblem: { emblem: 1 }, fullSails: { full: 1, emblem: 1 }, armour: { armour: 1 }, cannons: { cannons: 1 }, figurehead: { figurehead: 1 } }, BOWS = ['mermaid', 'serpent', 'swan'];
const W = 300, H = 240, AX = 160, AY = 176, S = Math.sin(VIEW * Math.PI / 180), C = Math.cos(VIEW * Math.PI / 180), FURL = 0.62, BOB = [0, 0, -1, -1]; // she lies quiet, and breathes
const pose = m => turned(m, { heading: HEADING, scale: SCALE, at: [0, 0, -0.6] }), spot = p => pose({ t: [{ p: [p, p, p], n: [p, p, p], uv: [], g: 0 }], ropes: [] }).t[0].p[0];
const onQuay = (x, down, z = 7) => [x, -(down + z * C) / S, z]; // a spot on the quay, from where it lies in the picture

function moored(hull) { // her sails hang drawn up, her jibs are down
  const K = structuredClone(CLASSES[hull]); K.moored = { furl: FURL, brace: 0.95 }; K.jibs = [];
  for (const m of K.masts || []) for (const s of m.sails) if (s.type === 'square') { s.zB = s.zT - (s.zT - s.zB) * FURL; s.foot = s.hw + (s.foot - s.hw) * FURL; s.bulge *= 0.7; } else { s.zB = s.zT - (s.zT - s.zB) * 0.8; s.len *= 0.94; }
  return K;
}
function paints(K, o) { // the emblem and the stripes stay round and even on the shorter sails
  const M = materials(K, o); for (const k of ['square0', 'square1', 'square2', 'square3']) { const { tex } = M[k]; M[k] = { ...M[k], tex: (u, v) => tex(u, v * FURL) }; } return M;
}
const sideOf = K => (K.raft ? { W: () => K.beam, rail: () => K.fb + 1 } : { W: hullW(K), rail: x => K.fb + K.sheer * 1.2 * (x / K.xb) ** 2 + (x < K.xs * 0.6 ? 0.8 : 0) });
function ashore(K) { // the gangway, and the ropes to the bollards
  const M = new Mesh(), { W: w, rail } = sideOf(K), gx = K.raft ? 3 : 2.5, a = onQuay(FOOT, QUAY + 5), b = spot([gx, w(gx) - 1.2, rail(gx) + 0.5]), q = (t, side, up = 0) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return [a[0] + (b[0] - a[0]) * t + n[0] * side, a[1] + (b[1] - a[1]) * t + n[1] * side, a[2] + (b[2] - a[2]) * t + up]; };
  const wide = 13; M.group().quad(q(0, -wide), q(1, -wide), q(1, wide), q(0, wide), 'gang'); for (const s of [-wide, wide]) M.group().tube([q(0, s, -1), q(1, s, -1)], 1.3, 'spar', 6);
  for (let i = 1; i < 8; i++) M.group().tube([q(i / 8, -wide, 0.6), q(i / 8, wide, 0.6)], 0.8, 'spar', 5);
  for (const s of [-wide, wide]) { for (const t of [0.04, 0.5, 0.95]) M.group().tube([q(t, s), q(t, s, 11)], 0.8, 'spar', 6); for (const [t0, t1] of [[0.04, 0.5], [0.5, 0.95]]) M.group().tube(Array.from({ length: 9 }, (_, i) => q(t0 + (t1 - t0) * i / 8, s, 10 - 3 * Math.sin(Math.PI * i / 8))), 0.6, 'rope', 5); }
  for (const [x, at] of [[K.xb - 2, BOLLARDS[0]], [K.xs + 1.5, BOLLARDS[1]]]) { const p = spot([x, K.raft ? K.beam : w(x), rail(x)]), e = onQuay(at, QUAY, 13); M.group().tube(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return p.map((v, k) => v + (e[k] - v) * t - (k === 2 ? 7 * Math.sin(Math.PI * t) : 0)); }), 0.75, 'rope', 5); }
  return M;
}
const O = { w: W, h: H, ax: AX, ay: AY, view: VIEW, sun: [-1, -0.5, 1.2], outline: 1, amb: 0.3, dif: 0.66 }, ids = img => Uint8Array.from(img.col, q => (q ? q[2] : 0));
function bodyOf(hull, o, land = true, line = null) { // `line`: where she meets the water (lineOf); the dark edge goes there, and the water laps at her planks
  const K = moored(hull), M = pose(model(K, o, HEADING)), mats = paints(K, o); mats.gang = { ...mats.deck, edge: mats.hull.edge, tex: (u, v) => (hash(u * 8, v * 3) - 0.5) * 0.1 + 0.05 };
  M.t = M.t.filter(t => !['shirt', 'shirt2', 'skin'].includes(t.m)); if (land) M.add(ashore(K)); // her crew has gone to the tavern
  const ix = ids(render(M, { ...O, mats, lines: 2.6 })), kind = o.bow || (o.figurehead && !K.raft && 'gilded');
  if (kind) { const F = new Mesh(); figure(F, kind, stemOf(K)); ids(render(pose(F), { ...O, mats, shadows: false })).forEach((v, i) => { if (v) ix[i] = v; }); }
  if (line) line.y.forEach((y, x) => { if (y > 0 && ix[y * W + x] === line.was[x]) ix[y * W + x] = 0; }); return ix;
}
const flagOf = (K, f) => { const M = new Mesh(); pennant(M, mastTop(K), 2 * Math.PI * f / FRAMES, 7); return ids(render(pose(M), { ...O, mats: materials(K, {}), shadows: false })); };
// Where the hull meets the water: for every column its lowest dot (0: no hull there), and what was drawn there. `wet`: the ship without gangway and ropes.
function lineOf(hull, wet) {
  const K = CLASSES[hull], { W: w } = sideOf(K), end = []; for (let i = 0; i <= 40; i++) for (const s of [-1, 1]) { const x = K.xs + (K.xb - K.xs) * i / 40, p = spot([x, s * w(x), 0]); end.push(AX + p[0]); }
  const x0 = Math.ceil(Math.min(...end)), x1 = Math.floor(Math.max(...end)), y = Array.from({ length: W }, (_, x) => { if (x < x0 || x > x1) return 0; for (let y = H - 1; y > AY - 30; y--) if (wet[y * W + x]) return y; return 0; });
  return { x0, x1, y, was: y.map((v, x) => wet[v * W + x]) };
}
// The water round her: her dark reflection, broken up by the ripples (number 1, the shadow), the foam that laps along her side
// (2 and 3, the whites) and a few ripples that run out from it (4 and 5, the light blues). The body lies over it.
function waterOf({ x0, x1, y: foot }, f) {
  const out = new Uint8Array(W * H), ph = 2 * Math.PI * f / FRAMES, set = (x, y, v) => { x = Math.round(x); if (x > 0 && x < W - 1 && y < AY + QUAY - LIP) out[y * W + x] = v; }, sway = f === 1 || f === 2 ? 1 : 0;
  for (let x = x0; x <= x1; x++) { const deep = 12 + 3 * Math.sin(x * 0.11); for (let k = -1; k < deep; k++) { const y = foot[x] + k, s = k < 2 ? 0 : Math.sin(y * 1.5 + ph) * 1.6; if (k < 4 || hash(y * 3 + (f % 2), (x + 13 * hash(y, 5)) / 14, 3) > 0.02 + k * 0.045) set(x + s, y, 1); } }
  for (const [d, n, v] of [[9, 0.56, 5], [5, 0.5, 4]]) for (let x = x0 - 3; x <= x1 + 3; x++) { const X = Math.max(x0, Math.min(x1, x)), y = foot[X] + d - (X === x ? 0 : 2); if (noise((x + d * 7) / 6 + f * 0.35, d + Math.floor(y / 2) * 0.9, 21) > n + 0.1 * Math.sin(ph + d)) set(x, y, v); }
  for (let x = x0 - 2; x <= x1 + 2; x++) { const X = Math.max(x0, Math.min(x1, x)), y = foot[X], n = noise(x / 4.5 + sway * 0.6, 3 + sway * 0.4, 17); if (X !== x) { set(x, y, 3); continue; } if (n > 0.3) set(x, y, n > 0.42 ? 2 : 3); if (n > 0.56 + 0.06 * Math.sin(ph)) set(x, y + 1, n > 0.7 ? 2 : 3); }
  return out;
}

function build(hull) {
  const K = moored(hull), bytes = [];
  const keep = px => {
    let x0 = W, y0 = H, x1 = -1, y1 = -1; px.forEach((v, o) => { if (v) { const x = o % W, y = (o - x) / W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }); if (x1 < 0) return null;
    if (!x0 || !y0 || x1 === W - 1 || y1 === H - 1) throw new Error(`${hull}: a picture runs out of its cell (${[x0, y0, x1, y1]})`);
    for (let y = y0; y <= y1; y++) bytes.push(...px.subarray(y * W + x0, y * W + x1 + 1)); return [x0 - AX, y0 - AY, x1 - x0 + 1, y1 - y0 + 1];
  };
  const dressed = o => { const line = lineOf(hull, bodyOf(hull, o, false)); return { line, ix: bodyOf(hull, o, true, line) }; }, { line, ix: base } = dressed({}), patch = px => px.map((v, o) => (v === base[o] ? 0 : v));
  const each = fn => Array.from({ length: FRAMES }, (_, f) => keep(fn(f)));
  const at = { body: [keep(base)], water: [each(f => waterOf(line, f))], flag: [each(f => flagOf(K, f))], parts: {}, bows: {} };
  for (const [p, o] of Object.entries(PARTS)) at.parts[p] = [keep(patch(dressed(o).ix))]; for (const bow of BOWS) at.bows[bow] = [keep(patch(dressed({ bow }).ix))];
  const all = [...at.body, ...at.water[0], ...at.flag[0], ...Object.values(at.parts).flat(), ...Object.values(at.bows).flat()].filter(Boolean), x = Math.max(...all.map(b => Math.max(-b[0], b[0] + b[2]))), y = Math.max(...all.map(b => b[1] + b[3])), top = Math.max(...all.map(b => -b[1])) + 1;
  const m = spot(mastTop(K)), file = zlib.deflateRawSync(Buffer.from(bytes), { level: 9 });
  const spr = { w: 2 * x, h: top + y, anchor: [x, top], fps: 2, dirs: 1, bob: BOB, size: bytes.length, mast: [[Math.round(m[0]) + x, Math.round(-(m[1] * S + m[2] * C)) + top]], at };
  console.log(hull, `${spr.w} x ${spr.h}, body ${at.body[0]}`, `${Math.round(file.length / 1024)} KB`); return [spr, file];
}
export async function drawShips() {
  const out = Object.fromEntries(HULLS.map(h => [h, null])), queue = [...HULLS];
  await Promise.all([1, 2, 3, 4].map(async () => { for (let h; (h = queue.shift());) out[h] = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { portship: h } }); w.on('message', ok); w.on('error', no); }); }));
  const { COLORS } = await import('../../web/art/ships.js'); if (PALETTE.some(([c], i) => [1, 3, 5].some((k, j) => parseInt(c.slice(k, k + 2), 16) !== COLORS[i][j]))) throw new Error('the colours are not those of web/art/ships.js: run art/tools/shippics.js first');
  let from = 0; const files = []; for (const h of HULLS) { const [spr, file] = out[h]; files.push(file); out[h] = { pack: [from, file.length], ...spr }; from += file.length; }
  fs.writeFileSync(path.join(root, 'portships.bin'), Buffer.concat(files));
  fs.writeFileSync(path.join(root, 'portships.js'), `// Generated by art/tools/portships.js; never edit by hand. The player's ships large, moored in port (PORT-7); the pixels are in
// web/art/portships.bin. Laid out as SHIPS in web/art/ships.js, with the same colour numbers, but one direction (bow to the left).
// The gangway and the mooring ropes are part of the ship. From the anchor, the quay's edge lies ${QUAY} px down and the gangway's foot ${-FOOT} px to the left.
export const SHIPS = {\n${Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
}
if (!isMainThread && workerData?.portship) parentPort.postMessage(build(workerData.portship));
else if (process.argv[1] === fileURLToPath(import.meta.url)) await drawShips();
