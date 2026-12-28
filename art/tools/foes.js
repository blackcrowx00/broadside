// Draws every enemy at sea for the game (LOOK-6), and the small islands and rocks (LOOK-8, art/tools/isles.js): node art/tools/foes.js
// The models are the sketches' (art/review/sketches/foes.js), each in the look the owner picked on 2026-12-27.
// It writes one sheet, web/art/foes.png, and web/art/foes.js, which says where each frame lies in it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pic } from '../review/sketches/r3.js';
import { FOES, foeSize, foeCell } from '../review/sketches/foes.js';
import { islePics } from './isles.js';
import * as ENEMIES from '../../web/art/sprites/enemies.js';
import * as BOSS from '../../web/art/sprites/boss.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../web/art'), SHEET = 1024, TURN = 4, SINK = 6, ROOM = 12;
export const PICKS = {
  B: ['rowboat', 'fireShip', 'pirateSloop', 'ghostShip', 'warDrummer', 'bombBarge', 'bountyShip', 'crab', 'tuna', 'squid', 'mermaid', 'gull', 'moonJelly', 'littleJelly', 'queenJelly', 'snapper', 'serpent', 'fortBarnacle'],
  C: ['shark', 'greatWhite', 'whale', 'seaHorse', 'crabNest', 'oldSnapper', 'spikyRock', 'krakenHead', 'ghostAdmiral', 'davyJones', 'giantSquid', 'leviathanHead', 'giantMermaid', 'poseidon', 'skeletonShip', 'ghostBoat', 'boneBoat', 'drownedSailor', 'triton', 'krakenArm', 'leviathanCoil', 'leviathanTail'],
};
const RIM = ['shark', 'greatWhite', 'whale']; // as grey as the sea: a light edge keeps them easy to see
const missed = Object.keys(FOES).filter(id => !PICKS.B.includes(id) && !PICKS.C.includes(id)); if (missed.length) throw new Error(`no look for ${missed}`);

const sprites = []; // { name, fps, dirs, cells: [Pic], ax, ay }
for (const [kind, ids] of Object.entries(PICKS)) for (const id of ids) {
  const old = ENEMIES[id] || BOSS[id], { w, h, ax, ay } = foeSize(id), rim = RIM.includes(id) ? 1 : 0;
  const cell = (f, o = {}) => { const pic = new Pic(w, h + ROOM); foeCell(pic, 0, 0, id, kind, f, { n: TURN, rim, room: ROOM, ...o }); return pic; };
  const row = (o, n = TURN) => Array.from({ length: n }, (_, f) => cell(f, o)), add = (name, cells, fps, dirs) => sprites.push({ name, cells, fps, dirs, ax: ax + (id === 'leviathanHead' ? 9 : 0), ay }); // its neck over its spot
  if (old.dirs) add(id, Array.from({ length: old.dirs }, (_, d) => row({ heading: -d * 2 * Math.PI / old.dirs })).flat(), old.fps, old.dirs);
  else add(id, row(id === 'leviathanHead' ? { look: 'head' } : {}), old.fps);
  if (id === 'fortBarnacle') for (const k of [1, 2]) add(`${id}${k}`, row({ look: k }), old.fps);
  if (ENEMIES[`${id}Shut`]) add(`${id}Shut`, row({ look: 'shut' }, 2), 3);
  if (ENEMIES[id]) { add(`${id}Sinks`, Array.from({ length: SINK }, (_, f) => cell(f, { sink: (f + 1) / SINK })), 10); if (ENEMIES[`${id}Shut`]) add(`${id}ShutSinks`, Array.from({ length: SINK }, (_, f) => cell(f, { look: 'shut', sink: (f + 1) / SINK })), 10); }
}
// A Kraken arm that lies on the water (KRAK-2) is a row of round pieces, thinner towards the tip: 0 is the dark edge, drawn
// first; 1 and 2 go on top, in the colours the raised arm has, so it is the same arm; 1 is its skin and 2 only the pale barnacles.
{
  const up = sprites.find(s => s.name === 'krakenArm').cells[0], seen = [], light = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, hash = (a, b, c) => (((a * 73 + b * 151 + c * 31) * 2654435761) >>> 0) / 4294967296;
  for (let i = 0; i < up.d.length; i += 4) { const c = [...up.d.subarray(i, i + 3)]; if (up.d[i + 3] === 255 && c[2] > c[1] + 14 && c[0] > c[1] - 14) seen.push(c); } // its skin: no foam, no water, no edge
  seen.sort((a, b) => light(a) - light(b)); const skin = t => seen[Math.round(Math.min(1, Math.max(0, t)) * (seen.length - 1))], edge = [30, 18, 44], wart = [186, 178, 176];
  [7, 6, 4.6, 3.6].forEach((r, k) => {
    const c = Math.ceil(r) + 1, disc = (R, paint) => { const p = new Pic(2 * c, 2 * c); for (let y = 0; y < 2 * c; y++) for (let x = 0; x < 2 * c; x++) { const u = x + 0.5 - c, v = y + 0.5 - c; if (u * u + v * v <= R * R) p.set(x, y, paint(u / R, v / R, x, y)); } return p; };
    const body = disc(r - 0.9, (u, v, x, y) => skin(0.62 - 0.52 * v - 0.12 * u + (hash(x, y, k * 5) - 0.5) * 0.3)), warts = new Pic(2 * c, 2 * c);
    for (const [u, v, big] of [[0.1, -0.35, k < 2], [-0.3, 0.15, 0]]) { const x = Math.round(c + u * r), y = Math.round(c + v * r); warts.set(x, y, [214, 208, 200]); warts.set(x + 1, y, wart); if (big) { warts.set(x, y + 1, wart); warts.set(x + 1, y + 1, edge); } }
    sprites.push({ name: `armPiece${k}`, cells: [disc(r, () => edge), body, warts], fps: 1, ax: c, ay: c });
  });
}
sprites.push(...islePics()); // LOOK-8
// one box for all of a sprite's frames, as small as it can be; then the tallest first, row by row
for (const s of sprites) { let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (const p of s.cells) for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.d[(y * p.w + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); } Object.assign(s, { x0, y0, w: x1 - x0, h: y1 - y0, anchor: [s.ax - x0, s.ay - y0] }); }
let x = 0, y = 0, tall = 0; for (const s of [...sprites].sort((a, b) => b.h - a.h)) s.at = s.cells.map(() => { if (x + s.w > SHEET) { x = 0; y += tall; tall = 0; } const p = [x, y]; x += s.w; tall = Math.max(tall, s.h); return p; });
const sheet = new Pic(SHEET, y + tall);
for (const s of sprites) s.cells.forEach((p, i) => { for (let j = 0; j < s.h; j++) for (let k = 0; k < s.w; k++) { const a = ((j + s.y0) * p.w + k + s.x0) * 4, b = ((s.at[i][1] + j) * SHEET + s.at[i][0] + k) * 4; sheet.d.set(p.d.subarray(a, a + 4), b); } });
sheet.save(path.join(root, 'foes.png'));
fs.writeFileSync(path.join(root, 'foes.js'), `// Generated by art/tools/foes.js; never edit by hand. Where each enemy's frames lie in web/art/foes.png (LOOK-6).
// w, h and anchor are as for the letter-grid sprites; at: [left, top] of each frame, all of one direction first.
// <name>Shut: in its shell; <name>Sinks: going down; fortBarnacle1 and 2: broken (BOSS-19); isle and rocks: LOOK-8.
export const SHEET = [${SHEET}, ${sheet.h}];
export const FOE_PICS = {\n${sprites.map(s => `  ${s.name}: ${JSON.stringify({ w: s.w, h: s.h, anchor: s.anchor, fps: s.fps, ...(s.dirs ? { dirs: s.dirs } : {}), at: s.at })},`).join('\n')}\n};\n`);
console.log(`${sprites.length} sprites, sheet ${SHEET} x ${sheet.h}, ${Math.round(fs.statSync(path.join(root, 'foes.png')).size / 1024)} KB`);
