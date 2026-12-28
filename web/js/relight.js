// The small things (icons, treasure, weapons, flags and what stands about in the caves) in the light of the new look
// (LOOK-9): rounded, lit from the upper left like the ships and the enemies, with soft edges in the thing's own colour.
// Worked out from the letter grids when one is first painted, so there is nothing more to download. Pure.
import { LEGEND } from '../art/palettes.js';
import * as ICONS from '../art/sprites/icons.js';
import * as PICKUPS from '../art/sprites/pickups.js';
import * as FLAGS from '../art/sprites/flags.js';
import * as FOOT from '../art/sprites/foot.js';
import * as PORT from '../art/sprites/port.js';
import * as SHOTS from '../art/sprites/weapons.js';
import * as EFFECTS from '../art/sprites/effects.js';
import * as BOSS from '../art/sprites/boss.js';

const pick = (from, names) => names.split(' ').map(n => from[n]);
// Not light or smoke: fire and sparks stay as they are.
export const RELIT = [...Object.values(ICONS), ...Object.values(PICKUPS), ...Object.values(FLAGS), PORT.marketShip, PORT.portBuoy, PORT.portArrow, BOSS.songBubble, ...pick(EFFECTS, 'crateOpen dazed slowed stopped stormPuff'), // LOOK-10: from portArrow on
  ...pick(SHOTS, 'parrot powderKeg harpoon chain8 chain12 boarder boarderLeap bossShot foeBall mortarShell swivelBall grapePellet rope'),
  ...pick(FOOT, 'caveChest caveRock caveCrate cavePot caveOre caveGem coins meat bread powder bomb ore gem shrine barrel lever cart raft pushStone ladderUp vaultDoor bone splinter hatCrown hatPirate hatStraw hatWool bowBlue bowGold bowRed bowViolet swordRusty swordSteel swordKraken axeRusty axeSteel axeKraken pikeRusty pikeSteel pikeKraken yardHut museum catBasket noticeBoard boatShed caveMouth hatch plate signs shard spore sporeCloud pier pierPost'),
];
const LIT = new WeakSet(RELIT.flatMap(s => (s.dirs ? s.frames.flat() : s.frames)));
// The caves' floors and walls get grain instead: grid -> [its number, what it is].
const GROUND = new Map(Object.entries(FOOT).filter(([k]) => /(Floor|Face|Top)$/.test(k)).flatMap(([k, s]) => s.frames.map((g, i) => [g, [i, k.replace(/.*(?=(Floor|Face|Top)$)/, '')]])));
export const isRelit = rows => LIT.has(rows) || GROUND.has(rows);

const roll = (a, b, c) => { let n = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(c + 1, 974634777); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
// Soft patches, 4 to a tile's side. The points on a tile's rim are the same for every tile, so no seam shows.
function grain(rows, colors, paint, [no, kind]) {
  const h = rows.length, w = rows[0].length, dot = (i, j) => (i % 4 && j % 4 ? roll(i, j, no + 7) : roll(i % 4, j % 4, 3)), ease = t => t * t * (3 - 2 * t);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const base = colors[LEGEND[rows[y][x]]];
    if (!base) continue;
    const i = x >> 2, j = y >> 2, u = ease((x % 4 + 0.5) / 4), v = ease((y % 4 + 0.5) / 4);
    const patch = (dot(i, j) * (1 - u) + dot(i + 1, j) * u) * (1 - v) + (dot(i, j + 1) * (1 - u) + dot(i + 1, j + 1) * u) * v;
    const l = Math.round(((patch - 0.5) * 1.5 + (roll(x, y, no) - 0.5) * 0.55 + (kind === 'Face' ? 0.35 - y / h * 0.9 : 0)) * 5) / 5, to = l > 0 ? SUN : DARK, t = Math.min(1, Math.abs(l)) * (kind === 'Top' ? 0.12 : 0.24);
    paint(x, y, ...base.map((c, k) => Math.round(c + (to[k] - c) * t)));
  }
}

const SUN = [255, 244, 196], DARK = [44, 16, 64], DEEP = 3;
// `colors`: [r, g, b] for each palette number. Calls paint(x, y, r, g, b) for each pixel of the grid.
export function relight(rows, colors, paint) {
  if (GROUND.has(rows)) return grain(rows, colors, paint, GROUND.get(rows));
  const h = rows.length, w = rows[0].length, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : rows[y][x]), rise = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // how far it is from its own edge: the further in, the higher
    if (rows[y][x] === '.') continue;
    let d = DEEP;
    for (let j = 1 - DEEP; j < DEEP; j++) for (let i = 1 - DEEP; i < DEEP; i++) { const c = at(x + i, y + j); if (c === '.' || c === 'O') d = Math.min(d, Math.hypot(i, j)); }
    rise[y * w + x] = Math.sqrt(d);
  }
  const up = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : rise[y * w + x]), mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const code = rows[y][x], base = code === '.' ? null : colors[LEGEND[code]];
    if (!base) continue;
    if (code === 'O') { // the outline takes on some of the colour beside it
      let n = 0; const sum = [0, 0, 0];
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = at(x + i, y + j); if (c !== '.' && c !== 'O' && colors[LEGEND[c]]) { n++; colors[LEGEND[c]].forEach((v, k) => { sum[k] += v; }); } }
      paint(x, y, ...(n ? mix(base, sum.map(v => v / n * 0.42), 0.6) : base)); continue;
    }
    const l = Math.max(-1, Math.min(1, ((up(x + 1, y) - up(x - 1, y)) * 0.55 + (up(x, y + 1) - up(x, y - 1)) * 0.8) * 0.8));
    paint(x, y, ...mix(base, l > 0 ? SUN : DARK, l > 0 ? l * 0.42 : -l * 0.42));
  }
}
