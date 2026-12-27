// The pirate on foot and the cave (0.7.0): hand-drawn grids, one character per pixel (web/art/palettes.js).
import { clone, stroke, poly, get, fromRows, rows, outline, paste, grid, flipX, mask, ellipse, rect, shade, recolor, shift } from './pix.js';

const G = text => fromRows(text.trim().split('\n').map(l => l.trim()));
const pad = (g, w, h, x, y) => paste(grid(w, h), g, x, y);

// ---- the pirate, 18 x 22, feet at (9, 20): down, up and right (flip for left), 4 frames: stand, step, stand, step
const BODY = {
  down: G(`
    .....dddddd.....
    ...ddwwwwwwdd...
    .ddwwwwwwwwwwdd.
    dyywwwwEEwwwwyyd
    .yyyyyyEEyyyyyy.
    ...kKKKKKKKKk...
    ...KKOKKKKOKK...
    ...KKOKKKKOKK...
    ...kKKkkkkKKk...
    ....dwwwwwwd....
    ..pPPdwwwwdPPp..
    .pPPllEwwEllPPp.
    .pPpPlErrElPpPp.
    .kKpPlErrElPpKk.
    ..kpdyyYYyydpk..
    ...pPPPppPPPp...`),
  up: G(`
    .....dddddd.....
    ...ddwwwwwwdd...
    .ddwwwwwwwwwwdd.
    dwwwwwwwwwwwwwwd
    .yyyyyyyyyyyyyy.
    ...dwwwwwwwwd...
    ...dwwwwwwwwd...
    ...kwwdwwdwwk...
    ....dwwwwwwd....
    ....pdwwwwdp....
    ..pPPPPPPPPPPp..
    .pPPPPPppPPPPPp.
    .pPpPPPppPPPpPp.
    .kKpPPPppPPPpKk.
    ..kpdyyyyyydpk..
    ...pPPPppPPPp...`),
  right: G(`
    ....ddddd.......
    ..ddwwwwwdd.....
    .dwwwwwwwwwdd...
    dwwwwwwwwwwwwdd.
    .yyyyyyyyyyyyyy.
    ...wwkKKKKKK....
    ...wwKKKKOKK....
    ...wkKKKKOKKk...
    ...wwKKkKKKK....
    ....wwwwwwww....
    ...pPPPPwwwE....
    ...pPPPPlEEE....
    ...pPpPPlErr....
    ...pPkKPlErr....
    ...ppkkyyyYy....
    ...pPPPPpPP.....`),
};
const LEGS = {
  down: [G('...www....www...\n...wWw....wWw...\n...ddd....ddd...'), G('...www....www...\n...ddd....wWw...\n..........ddd...'), G('...www....www...\n...wWw....ddd...\n...ddd..........')],
  right: [G('....www.www.....\n....wWw.wWw.....\n....ddd.dddd....'), G('...www...www....\n..wWw.....wWw...\n..dd......ddd...'), G('.....wwwww......\n.....wWwWw......\n.....ddddd......')],
};
LEGS.up = LEGS.down;
export const pirate = way => [0, 1, 0, 2].map((leg, f) => {
  const g = grid(18, 22);
  paste(g, LEGS[way][leg], 1, 17);
  paste(g, BODY[way], 1, f % 2 ? 0 + 1 : 1);
  return rows(outline(f % 2 ? shift(g, 0, 0) : g));
});
// lying flat, when a trip ends badly
export const pirateDown = () => { const g = G(`
    ..........dd........
    .kKKk....dwwd.......
    KKKKKPPPPdwwwyd..ww.
    KOkKwEEPPPPppywwwWwd
    KKkKwEErPPPPpywwwWwd
    .kKKkPPPPPPpp....ww.
    ....kKKk............`); return [rows(outline(pad(g, 22, 10, 1, 1)))]; };

// the sword's sweep: a bright crescent pointing right, 3 frames; the renderer turns it in quarter turns and eighths
export const slash = (reach = 21, wide = 1, [light, mid, dark] = 'ESN') => [0, 1, 2].map(f => {
  const n = reach * 2 + 6, c = n / 2, g = grid(n, n), a0 = (-1.25 + f * 0.25) * wide, a1 = [-0.1, 0.9, 1.25][f] * wide;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (a < a0 || a > a1) continue;
    const t = (a - a0) / (a1 - a0), w = 1 + t * 5 * (f === 2 ? 0.5 : 1);
    if (r <= reach && r >= reach - w) g[y][x] = r > reach - 1.4 ? light : r > reach - 3 ? mid : dark;
  }
  return rows(g);
});

// ---- foes (faces right; flip for left)
const crabBody = G(`
  ...O..O...
  ...E..E...
  ..RRqqRR..
  .RqqqqqqR.
  rRRqqqqRRr
  .rRRRRRRr.
  ..rrrrrr..`);
export const caveCrab = () => [0, 1].map(f => {
  const g = pad(crabBody, 20, 14, 5, 4);
  const claw = G('.qq\nqRR\n.rR');
  paste(g, claw, 1, f ? 3 : 4, { flip: true }); paste(g, claw, 16, f ? 4 : 3);
  for (const [i, x] of [3, 5].entries()) { const y = 10 + ((i + f) % 2); g[y][x] = 'r'; g[y + 1][x - 1] = 'r'; g[y][19 - x] = 'r'; g[y + 1][20 - x] = 'r'; }
  return rows(outline(g));
});
const blob = (w, h, rx, ry, cy) => {
  const m = ellipse(mask(w, h), w / 2, cy, rx, ry); rect(m, 0, Math.min(h - 1, h - 2), w, h, false);
  const g = shade(m, ['g', 'G', 'v', 'V'], { rim: 2, base: 2 });
  return g;
};
export const slime = () => [[7, 6, 9], [8, 5, 10], [6, 7.5, 7.5]].map(([rx, ry, cy], f) => { // rest, squash, hop
  const g = blob(20, 17, rx, ry, cy), y = Math.round(cy - 1);
  for (const x of [8, 12]) { g[y][x] = 'O'; g[y + 1][x] = 'O'; }
  g[Math.round(cy - ry + 2)][6 + (f === 2)] = 'E'; g[Math.round(cy - ry + 2)][7 + (f === 2)] = 'E';
  return rows(outline(g));
});
export const slimelet = () => [[4, 3.5, 6], [5, 3, 6.5], [3.5, 4.5, 5]].map(([rx, ry, cy]) => {
  const g = blob(13, 11, rx, ry, cy), y = Math.round(cy - 1);
  g[y][5] = g[y][8] = 'O'; g[Math.round(cy - ry + 1)][5] = 'E';
  return rows(outline(g));
});
const SNAKE = [`
  ................
  ...........YYu..
  ..........YYOYu.
  ..yYy.....yYYYYr
  .yYyYy...yYyyy..
  .Yy.yYy.yYy.....
  yY...yYyYy......
  y.....yyy.......`, `
  ................
  ...........YYu..
  ..........YYOYu.
  .....yYy..yYYYY.
  ....yYyYyyYyyy..
  y..yYy.yYYy.....
  yYyYy...yy......
  .yyy............`, `
  .........YYu....
  ........YYOYu...
  ........yYRRRR..
  ........yYyrr...
  .........yYy....
  ..yYYYYYYYYYy...
  .yYyyyyyyyyyYy..
  ..yYYYYYYYYYy...`, `
  ................
  ................
  ................
  ............YYu.
  yYyYyYyYyYyYYOYu
  .yYyYyYyYyYyYRRR
  ............yrr.
  ................`]; // slither, slither, coiled to strike, striking
export const snake = () => SNAKE.map(t => rows(outline(pad(G(t), 19, 12, 1, 2))));
// ---- one more foe for each place (CAVE-18)
export const bat = () => [`
  1..............1
  21............12
  2221..1..1..1222
  .2221.1221.1222.
  .122212222122221
  ..1.22F22F221.1.
  .....222222.....
  ......2EE2......
  .......11.......`, `
  ................
  ................
  ......1..1......
  ......1221......
  .22212222221222.
  222222F22F222222
  221.12222221.122
  21....2EE2....12
  1......11......1`, `
  ................
  ................
  .....1....1.....
  .....12..21.....
  ....12222221....
  ...1212222121...
  ...1221221221...
  ...1221111221...
  ....11....11....`].map(t => rows(outline(pad(G(t), 18, 11, 1, 1)))); // wings up, wings down, asleep
export const puffcap = () => [[0, 0], [1, 1]].map(([big]) => { // at rest, swollen
  const g = grid(22, 20), stalk = shade(rect(mask(22, 20), 8, 11, 13, 17), ['s', 'S', 'E'], { rim: 1, base: 1 }); paste(g, stalk);
  const cap = ellipse(mask(22, 20), 11, big ? 9 : 10, big ? 9.6 : 7.6, big ? 8 : 6); rect(cap, 0, 13, 22, 19, false);
  paste(g, shade(cap, ['r', 'R', 'q'], { rim: 2, base: 1 }));
  for (const [x, y] of big ? [[5, 8], [10, 4], [15, 8], [10, 9]] : [[6, 9], [10, 6], [14, 9]]) paste(g, G('EE\nES'), x, y);
  for (const x of [9, 12]) { g[14][x] = 'O'; g[15][x] = big ? 'O' : 'S'; }
  return rows(outline(g));
});
export const ghost = () => [0, 1].map(f => {
  const m = ellipse(mask(18, 20), 9, 8, 6.4, 6.6); rect(m, 3, 8, 14, 15);
  for (let x = 3; x < 15; x++) if (((x + f * 2) >> 1) % 2) { m[15][x] = false; m[14][x] = false; } else m[16][x] = true;
  const g = shade(m, ['Z', 'e', 'E'], { rim: 2, base: 1 });
  for (const x of [6, 10]) paste(g, G('OO\nOO\nOO'), x, 7);
  g[11][8] = 'z'; g[11][9] = 'z'; g[12][8] = 'z'; g[12][9] = 'z';
  return rows(outline(g, 'z'));
});
const GOLEM = up => { const g = grid(28, 26), rock = (cx, cy, rx, ry) => paste(g, shade(ellipse(mask(28, 26), cx, cy, rx, ry), ['4', '5', '6', 'N'], { rim: 2, base: 1 }));
  rock(14, 14, 7.5, 7); rock(14, 7, 4.8, 4.2); rock(up ? 5 : 5, up ? 6 : 15, 3, 4); rock(23, up ? 6 : 15, 3, 4);
  for (const [x, y] of [[8, up ? 5 : 6], [17, up ? 5 : 6], [12, 0]]) paste(g, G('.A.\nALA\nALB\nBAB'), x, y);
  for (const x of [12, 15]) { g[7][x] = 'F'; g[8][x] = 'f'; }
  paste(g, G('.A.\nALA\n.B.'), 13, 13); return g; };
export const golem = () => [[0, 0], [0, 1], [1, 0]].map(([up, leg]) => { // stand, step, arms up to slam
  const g = GOLEM(up);
  for (const [x, y] of leg ? [[9, 20], [16, 21]] : [[9, 21], [16, 21]]) paste(g, G('4554\n4554\n4444'), x, y);
  return rows(outline(g));
});
// The other bosses (CAVE-30), in the same six poses.
const POSES = ['stand', 'step', 'up', 'charge', 'dazed', 'asleep'];
export const boneBosun = () => POSES.map(p => CAPTAIN(p, { coats: ['l', 'P', 'p', 'L'], fire: false }));
export const pincers = () => POSES.map((pose, f) => { // a crab as big as a cart, barnacles on its shell
  const g = grid(60, 42), low = { step: 1, charge: 2, dazed: 3, asleep: 7 }[pose] || 0, red = ['r', 'R', 'q'];
  if (pose !== 'asleep') for (const [i, x] of [13, 18, 23].entries()) for (const s of [0, 1]) { const y = 30 + ((i + f) % 2) * 2, a = s ? 59 - x : x, b = s ? 59 - x + 7 : x - 7; paste(g, shade(stroke(mask(60, 42), a, y - 3, b, y + 1, 1.6), red, { rim: 1, base: 1 })); paste(g, shade(stroke(mask(60, 42), b, y + 1, b + (s ? 1 : -1), y + 6, 1.3), red, { rim: 1, base: 1 })); }
  const claw = (x, y, flip) => { const m = ellipse(mask(60, 42), x, y, 8, 6.5); poly(m, flip ? [[x + 1, y - 1], [x + 9, y - 6], [x + 9, y - 1]] : [[x - 1, y - 1], [x - 9, y - 6], [x - 9, y - 1]], false); paste(g, shade(m, red, { rim: 2, base: 2 })); };
  const cy = pose === 'up' ? 9 : pose === 'charge' ? 20 : pose === 'asleep' ? 33 : 18 + (f % 2);
  for (const s of [0, 1]) paste(g, shade(stroke(mask(60, 42), s ? 43 : 17, 24 + low, s ? 49 : 11, cy + 3, 2.4), red, { rim: 1, base: 1 }));
  claw(10, cy, false); claw(50, cy, true);
  const shell = ellipse(mask(60, 42), 30, 23 + low, 16, 11.5); paste(g, shade(shell, ['r', 'R', 'R', 'q'], { rim: 3, base: 3 }));
  for (const [x, y] of [[22, 15], [34, 14], [28, 18], [39, 20]]) paste(g, G('.NN.\nNOON\nnNNn'), x, y + low);
  for (const x of [24, 34]) { if (pose === 'asleep') { paste(g, G('OOO'), x, 27 + low); continue; } paste(g, G(pose === 'dazed' ? 'O.O\n.O.\nO.O' : 'EEE\nEOO\nEOO'), x, 24 + low); paste(g, G(x === 24 ? 'OO..\n..OO' : '..OO\nOO..'), x - (x === 24 ? 0 : 1), 22 + low); }
  paste(g, G('OSOSOSO'), 27, 30 + low); return rows(outline(g));
});
export const puffKing = () => POSES.map((pose, f) => { // an old puffcap with a crown on
  const g = grid(52, 52), big = pose === 'up' || pose === 'charge' ? 1 : 0, low = pose === 'asleep' ? 5 : pose === 'dazed' ? 2 : f % 2 && !big ? 1 : 0;
  paste(g, shade(rect(ellipse(mask(52, 52), 26, 45, 12, 4.5), 16, 28 + low, 35, 45), ['s', 'S', 'E'], { rim: 3, base: 2 }));
  const cap = ellipse(mask(52, 52), 26, 27 + low, 21 + big * 3, 16 + big * 2); rect(cap, 0, 31 + low, 52, 52, false);
  paste(g, shade(cap, ['r', 'R', 'R', 'q'], { rim: 3, base: 3 }));
  for (const [x, y] of [[10, 22], [20, 16], [32, 19], [40, 25], [25, 25], [14, 28]]) paste(g, G('.EE.\nEEES\nEEES\n.SS.'), x, y + low - big);
  paste(g, G('Y..Y..Y..Y\nYu.Yu.Yu.Y\nYuYYRYYuYY\nYYuYYYYuYY\nyyyyyyyyyy'), 21, 7 + low - big * 2);
  for (const x of [20, 29]) paste(g, G(pose === 'asleep' ? '....\nOOOO' : pose === 'dazed' ? 'O..O\n.OO.\nO..O' : 'OOO.\nOFO.\nOOO.'), x, 34 + low);
  paste(g, G(big ? '.OOO.\nOrrrO\n.OOO.' : 'O...O\n.OOO.'), 24, 39 + low); return rows(outline(g));
});
export const shatterhorn = () => POSES.map((pose, f) => { // a golem grown out of the wall, with horns of crystal
  const g = grid(60, 54), low = { step: 1, charge: 3, dazed: 3, asleep: 7 }[pose] || 0, C = ['4', '5', '6', 'N'];
  const rock = (cx, cy, rx, ry) => paste(g, shade(ellipse(mask(60, 54), cx, cy, rx, ry), C, { rim: 3, base: 2 })), shard = (x0, y0, x1, y1, r) => paste(g, shade(poly(mask(60, 54), [[x0 - r, y0], [x1, y1], [x0 + r, y0]]), ['B', 'L', 'A', 'E'], { rim: 1, base: 1 }));
  if (pose !== 'asleep') for (const [x, d] of [[21, f % 2], [39, 1 - f % 2]]) rock(x, 46 + d, 6, 5);
  const up = pose === 'up', ay = up ? 13 : pose === 'charge' ? 27 : pose === 'asleep' ? 43 : 33; rock(9, ay, 7, 8); rock(51, ay, 7, 8);
  for (const x of [15, 45]) shard(x, 24 + low, x + (x < 30 ? -4 : 4), 9 + low, 4);
  rock(30, 32 + low, 17, 13); rock(30, 17 + low, 10, 8.5);
  shard(22, 13 + low, 13, 1 + low, 3.5); shard(38, 13 + low, 47, 1 + low, 3.5); shard(30, 11 + low, 30, 2 + low, 2.5);
  for (const x of [24, 33]) paste(g, G(pose === 'asleep' ? '....\nOOOO' : pose === 'dazed' ? 'O..O\n.OO.\nO..O' : 'OOOO\nOFFO\nOffO'), x, 16 + low);
  paste(g, G('..A..\n.ALA.\nALELB\nALLLB\n.BLB.\n..B..'), 28, 29 + low); return rows(outline(g));
});
export const spore = () => ['V', 'v'].map(c => rows(outline(pad(G(`.${c}V.\n${c}EVv\nvVvG\n.vG.`), 8, 8, 2, 2))));
export const splinter = () => { const a = outline(pad(G('...LE\n..LEL\n.ALL.\nBAL..\nBB...'), 9, 9, 2, 2)); return [rows(a), rows(flipX(a))]; };
export const sporeCloud = () => [0, 1, 2].map(k => { const g = grid(11, 10); for (const [x, y] of [[2, 5], [5, 2 + k % 2], [7, 5], [4, 6 - k % 2]]) paste(g, G('.v.\nvVv\n.G.'), x, y); return rows(g); });
// Cinderbones, the captain at the bottom (CAVE-19), 48 x 50, feet at (24, 47).
const CAPTAIN = (pose, { coats = ['x', '1', 'r', 'R'], fire = true } = {}) => {
  const g = grid(48, 50), low = { step: 0, up: 0, charge: 2, dazed: 3, asleep: 12 }[pose] || 0;
  const bone = (x0, y0, x1, y1, r = 1.7) => paste(g, shade(stroke(mask(48, 50), x0, y0 + low, x1, y1 + low, r), ['s', 'S', 'E'], { rim: 1, base: 1 }));
  const coat = pts => paste(g, shade(poly(mask(48, 50), pts.map(([x, y]) => [x, y + low])), coats, { rim: 2, base: 2 }));
  if (pose !== 'asleep') { // legs and boots
    const [a, z] = pose === 'step' ? [-3, 2] : pose === 'charge' ? [-4, 5] : [0, 0];
    bone(20, 36, 19 + a, 43 - low); bone(28, 36, 29 + z, 43 - low);
    for (const x of [15 + a, 26 + z]) paste(g, G('.dwwWd.\n.dwwWd.\nddwwWWd\ndddwwww'), x, 43);
  }
  coat([[15, 21], [33, 21], [37, 40], [32, 37], [29, 41], [24, 37], [19, 41], [16, 37], [11, 40]]);
  const ribs = G('OSSESSSO\nOOOEOOOO\nOSSESSSO\nOOOEOOOO\nOSSESSSO\nOOOEOOOO\n.OSESSO.'); paste(g, ribs, 20, 23 + low);
  paste(g, G('yYYyuuyYYYy\nyyyyYYyyyyy'), 18, 31 + low);
  for (const x of [13, 30]) paste(g, G('yYuYy\n.yYy.'), x, 20 + low); // epaulettes
  if (pose === 'up') { bone(14, 22, 7, 15); bone(7, 15, 8, 6); bone(34, 22, 41, 15); bone(41, 15, 40, 6); for (const x of [5, 37]) paste(g, G('.SES.\nSESES\nSSSSS\n.S.S.'), x, 2); }
  else if (pose === 'charge') { bone(14, 23, 9, 30); bone(34, 23, 41, 24); bone(41, 24, 45, 20); paste(g, G('.SES\nSESE\nSSSS'), 42, 18 + low); }
  else { const d = pose === 'step' ? 1 : 0; bone(14, 23, 9, 29 + d); bone(9, 29 + d, 10, 35 + d); bone(34, 23, 39, 29 - d); bone(39, 29 - d, 38, 35 - d); for (const [x, e] of [[7, d], [36, -d]]) paste(g, G('.SES.\nSESES\nS.S.S'), x, 35 + e + low); }
  const hx = pose === 'charge' ? 3 : 0, hy = low + (pose === 'dazed' ? 2 : pose === 'asleep' ? 3 : 0);
  const skull = ellipse(mask(48, 50), 24 + hx, 14 + hy, 7.6, 6.2); rect(skull, 20 + hx, 17 + hy, 27 + hx, 21 + hy);
  paste(g, shade(skull, ['s', 'S', 'E'], { rim: 2, base: 1 }));
  const shut = pose === 'asleep', eye = shut ? 'OOOO' : pose === 'dazed' ? 'O..O\n.OO.\nO..O' : 'OOOO\nOfFO\nOffO\n.OO.';
  paste(g, G(eye), 18 + hx, (shut ? 15 : 12) + hy); paste(g, G(eye), 26 + hx, (shut ? 15 : 12) + hy);
  paste(g, G('.O.\nO.O'), 23 + hx, 16 + hy); paste(g, G('OSOSOSOS'), 20 + hx, 19 + hy);
  if (!fire) { // the bosun: a red scarf, knotted at the side
    const scarf = ellipse(mask(48, 50), 24 + hx, 10 + hy, 8.4, 5.6); rect(scarf, 0, 12 + hy, 48, 50, false);
    paste(g, shade(scarf, ['r', 'R', 'q'], { rim: 2, base: 1 })); paste(g, G('.RRr\nRRr.\n.Rrr\n..rR'), 31 + hx, 10 + hy);
    for (const [x, y] of [[19, 7], [24, 6], [28, 9], [22, 10]]) g[y + hy][x + hx] = 'S';
    return rows(outline(g));
  }
  const hat = poly(mask(48, 50), [[10, 11], [14, 5], [20, 2], [24, 1], [28, 2], [34, 5], [38, 11], [31, 9.5], [24, 9], [17, 9.5]].map(([x, y]) => [x + hx, y + hy + 1]));
  paste(g, shade(hat, ['O', 'o', 'x', '1'], { rim: 1, base: 1 }));
  for (let x = 12; x < 37; x++) { const y = Math.round(10.6 - Math.sin((x - 11) / 26 * Math.PI) * 1.4); if (get(g, x + hx, y + hy) !== '.') g[y + hy][x + hx] = x % 3 ? 'Y' : 'u'; }
  paste(g, G('.EE.\nEOOE\nEEEE\n.EE.'), 22 + hx, 4 + hy);
  const out = grid(48, 50); paste(out, outline(g));
  if (!shut) for (const [x, y, k] of [[13, 1, 0], [30, 1, 1], [9, 20, 2], [35, 19, 0]]) paste(out, G(['..F..\n.fF..\nfFEf.\nqffq.', '..F..\n..Ff.\n.fEFf\n.qffq', '.F...\n.fF..\n.fEf.\n.qfq.'][k]), x + (y < 5 ? hx : 0), y + (y < 5 ? hy : low));
  return rows(out);
};
export const cinderbones = () => POSES.map(p => CAPTAIN(p));
export const fireSlime = () => slime().map(r => rows(recolor(fromRows(r), { g: 'r', G: 'R', v: 'f', V: 'F' })));
export const flame = () => ['..F....\n.fF.f..\n.fFFf..\nqfFEFf.\nqfEEFfq\n.qfFfq.', '....F..\n..f.Ff.\n.fFFFf.\n.fFEFfq\nqfFEEfq\n.qfFfq.', '...F...\n.f.Ff..\n.fFFf.f\nqfFEFf.\nqfEEFfq\n.qfFfq.'].map(t => rows(outline(pad(G(t), 9, 8, 1, 1), 'r')));
const BONES = up => G(`
  ....nSSSSSn...
  ...nSEEEEESn..
  ...SEEEEEEES..
  ...SEOOEEOOS..
  ...SEORESOROS.
  ...nSEEOOEESn.
  ....nSEOEOS...
  .....nSSSS....
  ${up ? 'S...nSnSnSn...' : '....nSnSnSnn..'}
  ${up ? '.S.n.SSSSS.n..' : '..Sn.SSSSS.nS.'}
  ${up ? '..S..nSnSn..S.' : '..S..nSnSn..S.'}
  ${up ? '.....SSSSS..S.' : '..S..SSSSS..S.'}
  .....nSSSn....`);
const SHINS = [G('.....S...S....\n.....S...S....\n....nS..nS....'), G('....S.....S...\n....S......S..\n...nS......nS.')];
export const skeleton = () => [[0, 0], [0, 1], [1, 0]].map(([up, leg]) => { // stand, step, arm back to throw
  const g = grid(18, 21);
  paste(g, SHINS[leg], 2, 16); paste(g, BONES(up), 2, leg ? 2 : 3 - 0);
  if (up) paste(g, G('EE.\nESE\n.EE'), 0, 8);
  return rows(outline(recolor(g, { R: 'q' })));
});
export const bone = () => { const g = outline(pad(G('EE....EE\nESEEEEEE\nEEEEEESE\nEE....EE'), 10, 10, 1, 3)); const t = g[0].map((_, x) => g.map(r => r[x])); return [rows(g), rows(t)]; };

// ---- things: rocks, crates, pots; the ways up and down; the chests; what drops
export const caveRock = () => { const m = ellipse(mask(16, 16), 8, 9.5, 6.8, 5.6); ellipse(m, 6.5, 7, 4.2, 4); const g = shade(m, ['m', 'M', 'n', 'N'], { rim: 2, base: 2 });
  for (const [x, y] of [[9, 7], [10, 8], [10, 9], [11, 10], [5, 11], [6, 12]]) g[y][x] = 'M';
  return [rows(outline(g))]; };
export const caveCrate = () => [rows(outline(pad(G(`
  WhhhhhhhhhhW
  hWWWWWWWWWWw
  hWhwwwwwwhWw
  hWwhWWWWhwWw
  hWwWhWWhWwWw
  hWwWWhhWWwWw
  hWwWWhhWWwWw
  hWwWhWWhWwWw
  hWwhWWWWhwWw
  hWhwwwwwwhWw
  hWWWWWWWWWWw
  WwwwwwwwwwwW`), 16, 16, 2, 2)))];
export const cavePot = () => [rows(outline(pad(G(`
  ...qffq...
  ..rRRRRr..
  ...rRRr...
  ..fffRRr..
  .fffRRRRr.
  fFfRRRRRRr
  yYyYyYyYyY
  ffRRRRRRRr
  .fRRRRRRr.
  ..RRRRRr..
  ...rrrr...`), 16, 16, 3, 3)))];
export const shard = () => [G('nN\nMn'), G('hW\nWw'), G('fR\nRr')].map(g => rows(outline(pad(g, 4, 4, 1, 1))));
const LADDER = 'h....h\nWhhhhW\nh....h\nh....h\nWhhhhW\nh....h\nh....h\nWhhhhW\nh....h\nh....h\nWhhhhW\nh....h\nh....h\nWhhhhW\nh....h';
export const ladderUp = () => { const g = grid(16, 30); paste(g, outline(pad(G(LADDER), 8, 17, 1, 1)), 4, 13); // it leans on the wall, in a shaft of daylight
  paste(g, outline(pad(G(LADDER), 8, 17, 1, 1)), 4, 0); return [rows(g)]; };
export const hatch = () => { // a square shaft with a ladder's top showing
  const g = shade(rect(mask(16, 16), 1, 2, 15, 15), ['w', 'W', 'h'], { rim: 1, base: 1 });
  for (let y = 4; y < 13; y++) for (let x = 3; x < 13; x++) g[y][x] = y < 6 ? 'd' : 'O';
  paste(g, G('h....h\nWhhhhW\nh....h\nw....w\nwwwwww\nw....w\nd....d'), 5, 3);
  return [rows(outline(g))]; };
export const hole = () => { const m = ellipse(mask(18, 16), 9, 8, 8, 6.5), g = shade(m, ['d', 'O', 'O'], { rim: 1, base: 1 });
  const rim = outline(g, 'M'); for (const [x, y] of [[2, 3], [15, 4], [13, 14], [3, 13]]) rim[y][x] = 'n';
  return [rows(rim)]; };
const chestArt = open => pad(open ? G(`
  .dwwwwwwwwwwd.
  dWWWWWWWWWWWWd
  dwwwwwwwwwwwwd
  yYuYYuuYuYYuYy
  yYYuYYuYYuYYYy
  wWWWWyYYyWWWWw
  wWWWWyOOyWWWWw
  wWWWWyyyyWWWWw
  wWWWWWWWWWWWWw
  yYYYYYYYYYYYYy`) : G(`
  .dwwwwwwwwwwd.
  dWhhhhhhhhhhWd
  wWWWWWWWWWWWWw
  yYYYYYYYYYYYYy
  wwwwwyYYywwwww
  wWWWWyOOyWWWWw
  wWWWWyyyyWWWWw
  wWWWWWWWWWWWWw
  yYYYYYYYYYYYYy`), 16, 14, 1, open ? 2 : 3);
export const caveChest = () => [rows(outline(chestArt(false))), rows(outline(chestArt(true)))];
export const coins = () => [rows(outline(pad(G('..uY..\n.YuYy.\nuYyuYY\nYYyYYy\n.yy.yy'), 9, 8, 1, 1)))];
export const meat = () => [rows(outline(pad(G('..qRR....\n.qERRr...\n.RRRRr...\n.RRRrrE..\n..rrr.EEE\n......EE.\n......E..'), 11, 9, 1, 1)))];
export const powder = () => [rows(outline(pad(G('..WW..\n.dyyd.\nhWWWWw\nhWOOWw\nhWWWWw\n.wwww.'), 9, 9, 1, 1)))];
export const torch = () => [0, 1, 2].map(f => rows(outline(pad(G(['..F..\n.fFf.\n.FEF.\nfFEFf\n.fFf.', '...F.\n..Ff.\n.fFF.\n.FEFf\n.fFf.', '.F...\n.fF..\n.FFf.\nfFEF.\n.fFf.'][f] + '\n.WWW.\n..W..\n..W..\n..w..'), 8, 12, 1, 1))));

// CAVE-31: the trader, hooded, behind a rug with things on it. CAVE-32: an old idol, its eyes out or lit. CAVE-33: a chest with teeth.
export const trader = () => [0, 1].map(f => {
  const g = grid(28, 28), hood = shade(poly(mask(28, 28), [[14, 1 + f * 0.5], [20, 6], [22, 18], [6, 18], [8, 6]]), ['4', 'v', 'g', 'G'], { rim: 2, base: 1 }); paste(g, hood);
  paste(g, G('.OOOOOO.\nOOOOOOOO\nOOYOOYOO\nOOOOOOOO\n.OkKKkO.\n..kKKk..'), 10, 6 + f);
  paste(g, G('.rRRRRRRRRRRRRRRRRRRRRr.\nrRYRRYRRYRRYRRYRRYRRYRRr\nrRRRRRRRRRRRRRRRRRRRRRRr\nYrYrYrYrYrYrYrYrYrYrYrYr'), 2, 20);
  paste(g, G('.y.\nyYy\nyYy'), 5, 18); paste(g, G('hWh\nwWw'), 11, 19); paste(g, G('.S.\nOOO\nOOO'), 16, 18); paste(g, G('LA\nBL'), 21, 19);
  paste(g, G(f ? '.Y.\nYEY\nyYy\n.w.' : '.y.\nyYy\nyYy\n.w.'), 23, 9); return rows(outline(g));
});
export const shrine = () => [0, 1].map(lit => {
  const g = grid(22, 28), C = ['4', '5', '6', 'N'], e = lit ? 'F' : 'O';
  paste(g, shade(rect(mask(22, 28), 2, 22, 19, 26), C, { rim: 1, base: 1 })); paste(g, shade(rect(mask(22, 28), 4, 18, 17, 21), C, { rim: 1, base: 1 }));
  paste(g, shade(rect(ellipse(mask(22, 28), 11, 8, 7, 7), 4, 8, 17, 17), C, { rim: 2, base: 2 }));
  for (const x of [6, 12]) paste(g, G(`4444\nO${e}${e}O\nO${e}${e}O`), x, 7); paste(g, G('.44.\n4554'), 9, 10); paste(g, G('OOOOOOOO\nOEOEOEOO\nOOOOOOOO'), 7, 13);
  paste(g, G('G.\nvG'), 3, 20); paste(g, G('.G\nGv\n.G'), 17, 15); return rows(outline(g));
});
export const mimic = () => { // shut like any chest, peeping, then with its mouth open: walking and biting
  const shut = chestArt(false), peep = clone(shut); for (const x of [4, 10]) { peep[7][x] = 'F'; peep[7][x + 1] = 'E'; }
  const gape = up => { const g = grid(16, 14 + 6); paste(g, G('.dwwwwwwwwwwd.\ndWhhhhhhhhhhWd\nwWWEFWWWWFEWWw\nyYYYYYYYYYYYYy\nE.ES.E.SE.SE.E'), 1, up ? 0 : 3); paste(g, G('OrrrrrrrrrrrrO\nErESrqqqqrESrE\nwEwwwRqqRwwwEw\nwWWWWWqqWWWWWw\nyYYYYYRRYYYYYy'), 1, up ? 11 : 10); rect(mask(16, 20), 0, 0, 0, 0); for (let y = up ? 5 : 8; y < (up ? 11 : 10); y++) for (let x = 2; x < 14; x++) if (g[y][x] === '.') g[y][x] = 'O'; for (const x of [3, 11]) paste(g, G('ww'), x, up ? 16 : 15 ); return g; };
  const tall = c => { const g = grid(16, 20); paste(g, c, 0, 4); return g; };
  const step = gape(false), hop = grid(16, 20); paste(hop, step, 0, 0); return [tall(shut), tall(peep), step, gape(true)].map(g => rows(outline(g)));
};
// CAVE-34: a monkey: sitting, running, and running with a bag of gold on its back.
export const monkey = () => [0, 1, 2, 3, 4].map(f => {
  const g = grid(22, 18), run = f > 0, b = f % 2;
  if (run) { paste(g, G(b ? 'w......\n.w.....\n.w.....\n..ww...' : '.ww....\nw......\nw......\n.www...'), 0, b ? 5 : 6); paste(g, shade(ellipse(mask(22, 18), 9.5, 10.5, 5, 3.6), ['w', 'W', 'h'], { rim: 1, base: 1 })); paste(g, G(b ? 'ww....ww\nw......w' : '.ww..ww.\n..w.w...'), 6, 13); }
  else { paste(g, shade(ellipse(mask(22, 18), 10, 11.5, 4.4, 4.6), ['w', 'W', 'h'], { rim: 1, base: 1 })); paste(g, G('w..\nw..\nw..\n.ww'), 3, 10); paste(g, G('ww..ww'), 7, 15); }
  paste(g, G('..wwww..\nKwWWWWwK\nkWKKKKWk\n.KOKKOK.\n.KOKKOK.\n..KkkK..'), run ? 12 : 7, run ? 4 : 2);
  if (f > 2) paste(g, G('..y..\n.yYy.\nyYYYy\nyYuYy\n.yyy.'), 5, b ? 3 : 4);
  return rows(outline(g));
});
// The swords in the pirate's hand (CAVE-15), 41 x 41 with the hand in the middle: 8 ways, from right, clockwise.
// Drawn once pointing right and once down to the right; the rest are quarter turns of those.
const SWORDS = {
  rusty: [G(`
    ..y...........
    wwyWnWWnWWnW..
    wwyWWWwWWwWWW.
    ..y...........`), ['W', 'n', 'w', 'y']],
  steel: [G(`
    ...Y............
    ..Y.........EN..
    ddYNEEEEEEEEEEN.
    ddYnNNNNNNNNNn..
    ...Y............`), ['E', 'N', 'n', 'Y']],
  kraken: [G(`
    ...j..............
    ..jX....e...e..ee.
    ddjeZeeeZeeeZeeeee
    ddjzZZZZZZZZZZZZe.
    ..jXz..z..z..z....
    ...j..............`), ['e', 'Z', 'z', 'j']],
};
const quarter = g => g.map((_, y) => g.map((_, x) => g[g.length - 1 - x][y])); // clockwise
export const sword = name => {
  const [art, [light, mid, dark, guard]] = SWORDS[name], len = art[0].length - 4, mid0 = art.length >> 1;
  const east = grid(39, 39); paste(east, art, 17, 19 - mid0);
  const slant = grid(39, 39);
  const n = Math.round(len * 0.72);
  for (let i = 0; i <= n; i++) { slant[20 + i][20 + i] = i === n ? light : mid; slant[20 + i][21 + i] = light; if (i < n - 1) slant[21 + i][20 + i] = dark; }
  if (name === 'kraken') for (let i = 3; i < n - 1; i += 3) { slant[22 + i][20 + i] = 'z'; slant[20 + i][22 + i] = 'e'; }
  for (const [x, y] of [[22, 18], [21, 19], [19, 21], [18, 22]]) slant[y][x] = guard;
  slant[19][19] = 'd'; slant[18][18] = 'd'; slant[18][19] = 'd'; slant[20][20] = guard;
  const out = []; let a = east, b = slant;
  for (let i = 0; i < 4; i++) { out.push(a, b); a = quarter(a); b = quarter(b); }
  return out.map(g => rows(outline(pad(g, 41, 41, 1, 1))));
};

// Axes and pikes (CAVE-24), as the swords are: the strength's own metal, and the slanted ones are the straight one turned.
const METAL = { rusty: ['W', 'n', 'w'], steel: ['E', 'N', 'n'], kraken: ['e', 'Z', 'z'] };
const HAFT = { axe: G(`
  ..........aab...
  .........aabbc..
  hWWWWWWWWWabbbc.
  wwwwwwwwwwabbbc.
  .........aabbc..
  ..........aab...`), pike: G(`
  .................bc......
  hWWWhWWWhWWWhWWWhaaaaab..
  wwwwwwwwwwwwwwwwwabbbbbba
  .................bc......`) };
export const longArm = (kind, metal) => {
  const [a, b, c] = METAL[metal], art = HAFT[kind].map(r => r.map(v => ({ a, b, c })[v] || v)), east = grid(47, 47);
  paste(east, art, kind === 'pike' ? 14 : 19, 23 - (art.length >> 1));
  const slant = grid(47, 47);
  for (let y = 0; y < 47; y++) for (let x = 0; x < 47; x++) { const u = (x - 23 + y - 23) * Math.SQRT1_2, v = (y - 23 - x + 23) * Math.SQRT1_2; slant[y][x] = get(east, Math.round(23 + u), Math.round(23 + v)) || '.'; }
  const out = []; let e = east, s = slant;
  for (let i = 0; i < 4; i++) { out.push(e, s); e = quarter(e); s = quarter(s); }
  return out.map(g => rows(outline(pad(g, 49, 49, 1, 1))));
};

// ---- the cave's extras (0.8.2): spikes, a cracked wall, veins and what they hold, bombs, bread
export const spikes = () => [0, 1, 2].map(k => { // holes, tips, up
  const g = grid(16, 20);
  for (const [x, y] of [[2, 8], [9, 8], [5, 13], [12, 13]]) {
    paste(g, G('OOOO\ndOOd'), x - 1, y);
    if (k === 1) paste(g, G('.E\nEn'), x, y - 1);
    if (k === 2) paste(g, outline(pad(G('.E.\n.E.\nENn\nENn\nENn\nNnM\nNnM'), 5, 9, 1, 1)), x - 2, y - 7);
  }
  return rows(g); });
export const crack = () => [rows(G(`
  ................
  .......O........
  ......OO........
  ......O...O.....
  .......O.O......
  ...O...OOO......
  ....OOOO..O.....
  ......OO...OO...
  .......O.....O..
  ......OOO.......
  .....O..OO......
  ....O....O......
  ...OO....OO.....
  ..........O.....
  ...........O....
  ................`))];
const vein = (bits, at) => { const g = fromRows(caveRock()[0].map ? caveRock()[0] : caveRock()[0].split('\n')); for (const [x, y] of at) paste(g, G(bits), x, y); return [rows(g)]; };
export const caveOre = () => vein('Yq\nqW', [[4, 5], [9, 4], [7, 8], [11, 9], [3, 10]]);
export const caveGem = () => vein('.E.\nLXL\n.l.', [[3, 6], [8, 3], [9, 8]]);
export const ore = () => [rows(outline(pad(G('.qYq..\nqYqqW.\nqqWqqW\n.WqWW.'), 8, 7, 1, 1)))];
export const gem = () => [rows(outline(pad(G('.EXXL.\nEXLLXl\nLXXLLl\n.LXLl.\n..Ll..'), 8, 8, 1, 1)))];
export const bread = () => [rows(outline(pad(G('..hhhh..\n.hWhWhW.\nhWhWhWWw\nWWWWWWWw\n.wwwwww.'), 10, 8, 1, 1)))];
export const bomb = () => ['', 'F', 'q'].map((c, k) => rows(outline(pad(G(`
  .....${['..', 'fq', 'FE'][k]}
  ....W${c || '.'}.
  .OmmO..
  OmnnmO.
  OmnmmO.
  OmmmOO.
  .OOOO..`), 11, 11, 2, 2), 'n')));

// ---- tiles, 16 x 16, by look: 4 floors, a wall's face (seen when there is floor below it) and its top
const LOOKS = {
  sand: { floor: ['t', 'T', 'i'], wall: ['d', 'w', 'W', 'h'], top: ['d', 'w'] },
  moss: { floor: ['g', 'z', 'G'], wall: ['O', 'm', 'M', 'n'], top: ['O', 'g'] },
  crypt: { floor: ['M', 'n', 'N'], wall: ['O', 'm', 'M', 'n'], top: ['O', 'm'] },
  crystal: { floor: ['4', '5', '6'], wall: ['O', '1', '2', '3'], top: ['O', '1'] },
  ember: { floor: ['O', 'd', 'w'], wall: ['O', 'r', 'd', 'w'], top: ['O', 'r'] },
  hull: { floor: ['w', 'W', 'h'], wall: ['O', 'd', 'w', 'W'], top: ['O', 'd'] }, // inside a wreck (CAVE-40)
};
const noise = seed => { let s = seed; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216; }; };
export function caveTiles(look) {
  const { floor: [lo, mid, hi], wall: W, top } = LOOKS[look], out = {};
  out.floor = [1, 2, 3, 4].map(k => {
    const r = noise(k * 77 + look.length), g = grid(16, 16, mid);
    if (look === 'sand') { for (let i = 0; i < 3 + k; i++) { const x = r() * 14 | 0, y = r() * 15 | 0; g[y][x] = lo; g[y][x + 1] = r() < 0.5 ? lo : hi; } if (k === 4) paste(g, G('.i.i.\niiiii\n.iii.\n..i..'), 5, 6); }
    else if (look === 'hull') { // planks along the ship, with nails; one with a hole patched
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (y % 4 === 3) g[y][x] = lo;
      for (let y = 0; y < 4; y++) { const x = (y * 7 + k * 5) % 16; for (let i = 0; i < 3; i++) g[y * 4 + i][x] = lo; g[y * 4 + 1][(x + 2) % 16] = 'd'; }
      if (k === 4) { box(g, 4, 4, 12, 7, 'h'); box(g, 4, 8, 12, 11, 'h'); for (const [x, y] of [[4, 4], [11, 4], [4, 10], [11, 10]]) g[y][x] = 'd'; }
    } else if (look === 'crypt') { // flagstones
      for (let i = 0; i < 16; i++) { g[15][i] = lo; g[7][i] = lo; if (i < 7) g[i][(k * 5) % 13 + 1] = lo; else if (i > 7) g[i][(k * 5 + 7) % 13 + 1] = lo; }
      for (let i = 0; i < 4; i++) g[r() * 15 | 0][r() * 16 | 0] = hi;
      if (k === 4) for (const [x, y] of [[3, 2], [4, 3], [4, 4], [5, 5]]) g[y][x] = 'm';
    } else if (look === 'moss') { // damp stone with tufts
      for (let i = 0; i < 5 + k; i++) { const x = r() * 14 | 0, y = r() * 15 | 0; g[y][x] = r() < 0.5 ? lo : hi; g[y][x + 1] = g[y][x]; }
      if (k > 2) paste(g, G('.v...\nv.v.v\nGvGvG\n.GGG.'), k === 3 ? 2 : 7, k === 3 ? 9 : 4);
      if (k === 4) paste(g, G('.R.\nRSR\n.s.'), 2, 10);
    } else if (look === 'ember') { // black rock, with fire in its cracks
      for (let i = 0; i < 5; i++) { const x = r() * 14 | 0, y = r() * 15 | 0; g[y][x] = i % 2 ? lo : hi; g[y][x + 1] = g[y][x]; }
      if (k > 2) paste(g, G(k === 3 ? 'r......\n.rq....\n...qr..\n....r..' : '.r....r.\n..rq.qr.\n...fFq..\n..rq.r..\n.r......'), 4, 6);
    } else { for (let i = 0; i < 6; i++) { const x = r() * 15 | 0, y = r() * 15 | 0; g[y][x] = lo; g[y][x + 1] = lo; g[y + 1][x] = lo; } if (k === 4) paste(g, G('..3..\n.232.\n12321\n.121.'), 5, 6); if (k === 2) g[4][11] = hi; }
    return rows(g);
  });
  out.face = [1, 2].map(k => { // stones, lit at the top, dark at the foot
    const g = grid(16, 16, W[1]);
    if (look === 'hull') { // the ship's side: long planks, and a round window now and then
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) g[y][x] = y % 5 === 4 ? W[0] : y % 5 === 0 ? W[3] : W[2];
      for (let x = 0; x < 16; x++) g[15][x] = W[0];
      if (k === 2) paste(g, G('.yYy.\ny123y\nY133Y\ny113y\n.yYy.'), 5, 5);
      return rows(g);
    }
    for (let row = 0; row < 4; row++) for (let n = -1; n < 3; n++) {
      const x0 = n * 8 + (row + k) % 2 * 4, y0 = row * 4;
      for (let y = 0; y < 3; y++) for (let x = 0; x < 7; x++) if (x0 + x >= 0 && x0 + x < 16) g[y0 + y][x0 + x] = W[row === 3 ? (y ? 1 : 2) : y === 0 ? 3 : 2];
    }
    if (look === 'moss' && k === 2) paste(g, G('GvG.vGvG\nvG.G.Gv.\nG....G..\n.....v..'), 4, 0);
    if (look === 'ember' && k === 2) paste(g, G('.q...\n.fq..\n..Fq.\n..fq.\n...q.'), 6, 4);
    if (look === 'crystal' && k === 2) paste(g, G('..E..\n.EL3.\n.L33.\nEL332\nL3332\n.332.'), 5, 5);
    for (let x = 0; x < 16; x++) g[15][x] = W[0];
    return rows(g);
  });
  out.top = [1, 2].map(k => { const r = noise(k * 991), g = grid(16, 16, top[0]); for (let i = 0; i < 5; i++) { const x = r() * 14 | 0, y = r() * 15 | 0; g[y][x] = top[1]; g[y][x + 1] = top[1]; } return rows(g); });
  return out;
}
export const LOOK_NAMES = Object.keys(LOOKS);
export { flipX };

// ---- the start island (0.7.1): a boat shed, the Shipyard's hut, a cave mouth, a notice board, the pier
const planks = (g, x0, y0, x1, y1, [dark, mid, light], step = 4) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) g[y][x] = (y - y0) % step === step - 1 ? dark : (y - y0) % step === 0 ? light : mid; };
const box = (g, x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) g[y][x] = c; };
// a roof seen from the front, in rows of shingles, narrower at the top
function roof(g, x0, x1, y0, y1, slope, [dark, mid, light]) {
  for (let y = y0; y < y1; y++) { const k = Math.round((y1 - 1 - y) * slope); for (let x = x0 + k; x < x1 - k; x++) g[y][x] = (y - y0) % 4 === 3 ? dark : (x + ((y - y0) >> 2) * 3) % 6 === 0 ? dark : (y - y0) % 4 === 0 ? light : mid; }
}
// A doorway with its door shut, half open and open (ISLE-6): one leaf that swings in to the left, and a lamp inside.
function leaf(g, x0, y0, x1, y1, k, draw) {
  if (!k) { draw(); return; }
  box(g, x0, y0, x1, y1, 'O'); box(g, x0, y1 - 3, x1, y1, 'd');
  const w = k === 1 ? Math.ceil((x1 - x0) / 2) : 2;
  if (k === 2) { g[y0 + 4][x1 - 4] = 'Y'; g[y0 + 5][x1 - 4] = 'f'; g[y0 + 5][x1 - 5] = 'y'; g[y0 + 5][x1 - 3] = 'y'; }
  planks(g, x0, y0, x0 + w, y1, ['d', 'w', 'W'], 5);
}
const DOORS = [0, 1, 2];
export const yardHut = () => DOORS.map(k => {
  const g = grid(54, 50);
  planks(g, 5, 22, 49, 48, ['w', 'W', 'h']); box(g, 5, 22, 7, 48, 'w'); box(g, 47, 22, 49, 48, 'd');
  roof(g, 1, 53, 4, 23, 0.5, ['r', 'R', 'q']);
  box(g, 1, 22, 53, 24, 'd');
  box(g, 21, 30, 33, 48, 'd'); leaf(g, 22, 31, 32, 48, k, () => { planks(g, 22, 31, 32, 48, ['d', 'w', 'W'], 5); g[40][30] = 'Y'; g[41][30] = 'y'; });
  for (const x of [10, 38]) { box(g, x, 30, x + 8, 38, 'd'); box(g, x + 1, 31, x + 7, 37, 'F'); box(g, x + 1, 31, x + 7, 32, 'E'); box(g, x + 3, 31, x + 4, 37, 'd'); box(g, x + 1, 34, x + 7, 35, 'd'); }
  paste(g, outline(pad(G('.NNNNN..\n.nMMMn.N\n..nMMnn.\n...MM...\n..nMMn..\n.NNNNNN.'), 10, 8, 1, 1)), 22, 11); // an anvil on the gable
  return rows(outline(g));
});
export const boatShed = () => DOORS.map(k => {
  const g = grid(54, 46);
  roof(g, 1, 53, 4, 19, 0.4, ['l', 'P', 'p']);
  recolor(g, {});
  box(g, 4, 19, 50, 44, 'O'); box(g, 5, 20, 49, 43, 'd'); // open at the front, dark inside
  for (const x of [3, 25, 48]) { box(g, x, 18, x + 3, 45, 'W'); box(g, x, 18, x + 1, 45, 'h'); }
  box(g, 1, 18, 53, 20, 'w');
  const boat = G(`
    .......d..........
    .......dSS........
    .......dSSS.......
    .......dSSSS......
    .......dSSSSS.....
    .......d..........
    hhhhhhhhhhhhhhhhhh
    .WWWWWWWWWWWWWWWW.
    ..wWWWWWWWWWWWWw..
    ...wwwwwwwwwwww...`);
  paste(g, boat, 7, 31); paste(g, boat, 29, 31);
  box(g, 6, 41, 24, 43, 'w'); box(g, 29, 41, 47, 43, 'w');
  // Two barn doors: one leaf before each boat, that slides behind the posts.
  for (const x of [6, 28]) { const w = k === 0 ? 19 : k === 1 ? 9 : 0, x1 = x + w; if (!w) continue;
    for (let j = x; j < x1; j++) for (let y = 20; y < 44; y++) g[y][j] = (j - x) % 4 === 3 ? 'w' : 'W';
    box(g, x, 20, x1, 22, 'h'); box(g, x, 31, x1, 33, 'h'); box(g, x, 42, x1, 44, 'w'); box(g, x1 - 1, 20, x1, 44, 'd');
    if (!k) { box(g, x + 15, 35, x + 17, 38, 'y'); g[35][x + 15] = 'Y'; } }
  return rows(outline(g));
});
export const caveMouth = () => {
  const m = mask(54, 48); ellipse(m, 27, 32, 26, 22); ellipse(m, 16, 22, 12, 12); ellipse(m, 36, 18, 13, 14); rect(m, 0, 46, 54, 48, false);
  const g = shade(m, ['m', 'M', 'n', 'N'], { rim: 3, base: 2 });
  for (const [x, y, n] of [[8, 26, 5], [40, 14, 6], [18, 15, 4], [44, 30, 5], [31, 9, 4]]) for (let i = 0; i < n; i++) { g[y + i][x + (i >> 1)] = 'M'; }
  const dark = mask(54, 48); ellipse(dark, 27, 34, 10, 12); rect(dark, 17, 34, 37, 46); rect(dark, 0, 46, 54, 48, false);
  paste(g, outline(fill2(dark, 'O'), 'm'), 0, 0);
  paste(g, G(LADDER), 24, 32); box(g, 24, 46, 30, 47, 'd');
  for (const x of [13, 40]) paste(g, outline(pad(G('..F..\n.fFf.\n.FEF.\n.fFf.\n.WWW.\n..W..\n..w..'), 7, 9, 1, 1)), x - 1, 27);
  for (const [x, y] of [[4, 44], [6, 43], [46, 44], [49, 43]]) { g[y][x] = 'v'; g[y - 1][x + 1] = 'V'; g[y][x + 1] = 'G'; }
  return [rows(outline(g))];
};
const fill2 = (m, c) => m.map(r => r.map(v => (v ? c : '.')));
export const noticeBoard = () => { const g = grid(24, 26);
  box(g, 3, 8, 5, 25, 'w'); box(g, 19, 8, 21, 25, 'w'); planks(g, 1, 4, 23, 18, ['w', 'W', 'h']); box(g, 0, 2, 24, 4, 'w');
  box(g, 4, 6, 11, 15, 'S'); box(g, 13, 7, 20, 13, 's'); for (const y of [8, 10, 12]) box(g, 5, y, 10, y + 1, 'c'); box(g, 14, 9, 19, 10, 'c'); box(g, 14, 11, 17, 12, 'c'); g[6][7] = 'R'; g[7][16] = 'R';
  return [rows(outline(pad(g, 26, 28, 1, 1)))]; };
export const pier = () => { const g = grid(16, 16, 'W'); // planks across; posts are drawn apart
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) g[y][x] = y % 5 === 4 ? 'd' : y % 5 === 0 ? 'h' : 'W';
  g[2][3] = 'w'; g[2][12] = 'w'; g[7][8] = 'w'; g[12][5] = 'w'; return [rows(g)]; };
export const pierPost = () => [rows(outline(pad(G('hhW\nWWw\nWWw\nWWw\nWww\nwwd\nwwd'), 5, 9, 1, 1)))];
export const barrel = () => [rows(outline(pad(G(`
  ..WWWWWW..
  .WhhhhhhW.
  WWWWWWWWWw
  nnnnnnnnnM
  WhWWhWWWww
  WhWWhWWWww
  WhWWhWWWww
  nnnnnnnnnM
  wWWWWWWWww
  .wwwwwwww.`), 14, 14, 2, 2)))];
// The museum on the start island (CAVE-36): a stone front with two pillars and a gold crab over the door.
export const museum = () => DOORS.map(k => {
  const g = grid(44, 40);
  for (let y = 0; y < 11; y++) box(g, 21 - y * 2, 2 + y, 23 + y * 2, 3 + y, y < 2 ? 'E' : 'S'); // the gable
  box(g, 1, 13, 43, 16, 's'); box(g, 1, 15, 43, 16, 'c');
  box(g, 4, 16, 40, 36, 's'); box(g, 17, 20, 27, 36, 'O'); leaf(g, 18, 21, 26, 36, k, () => { planks(g, 18, 21, 26, 36, ['d', 'w', 'W'], 5); box(g, 21, 21, 23, 36, 'd'); g[29][20] = 'Y'; g[29][23] = 'Y'; });
  for (const x of [6, 12, 29, 35]) { box(g, x, 16, x + 4, 36, 'S'); box(g, x, 16, x + 1, 36, 'E'); box(g, x + 3, 16, x + 4, 36, 'c'); box(g, x - 1, 16, x + 5, 18, 'E'); box(g, x - 1, 34, x + 5, 36, 's'); }
  box(g, 2, 36, 42, 38, 's'); box(g, 1, 38, 43, 39, 'c');
  paste(g, G('Y....Y\nYy..Yy\n.YYYY.\nYYYYYY\n.y..y.'), 19, 7);
  return rows(outline(g));
});
// Puzzle rooms (CAVE-39): the barred door, a stone to push, its plate, and levers with a sign each.
export const vaultDoor = () => { const g = grid(16, 16, 'O');
  for (const x of [1, 5, 9, 13]) { box(g, x, 0, x + 2, 16, 'n'); box(g, x, 0, x + 1, 16, 'N'); }
  for (const y of [3, 11]) { box(g, 0, y, 16, y + 2, 'M'); box(g, 0, y, 16, y + 1, 'n'); }
  box(g, 5, 6, 11, 11, 'y'); box(g, 5, 6, 11, 7, 'u'); box(g, 6, 7, 10, 10, 'Y'); box(g, 7, 8, 9, 11, 'O'); return [rows(g)]; };
export const pushStone = () => { const m = rect(mask(16, 18), 1, 1, 15, 17), g = shade(m, ['m', 'M', 'n', 'N'], { rim: 1, base: 2 });
  box(g, 2, 12, 14, 16, 'M'); box(g, 4, 4, 12, 5, 'M'); box(g, 4, 9, 12, 10, 'N'); box(g, 4, 4, 5, 10, 'M'); box(g, 11, 4, 12, 10, 'N'); box(g, 7, 6, 9, 8, 'j'); g[6][7] = 'J'; return [rows(outline(g))]; };
export const plate = () => [false, true].map(down => { const g = grid(16, 16); box(g, 1, 1, 15, 15, 'm'); box(g, 2, 2, 14, 14, down ? 'n' : 'M'); if (down) { box(g, 2, 2, 14, 3, 'N'); box(g, 4, 5, 12, 6, 'M'); box(g, 4, 10, 12, 11, 'N'); } else { box(g, 4, 4, 12, 12, 'm'); box(g, 5, 5, 11, 11, 'M'); } box(g, 7, 7, 9, 9, down ? 'J' : 'X'); return rows(g); });
const SIGNS = { sun: 'Y.Y.Y\n.YuY.\nYuuuY\n.YuY.\nY.Y.Y', moon: '.LL..\nLL...\nLL...\nLLL.L\n.LLL.', star: '..q..\n.qqq.\nqqqqq\n.qqq.\n.q.q.' };
const DIM = { Y: 'M', u: 'n', L: 'n', q: 'M' };
export const signs = () => Object.values(SIGNS).flatMap(t => [recolor(G(t), DIM), G(t)].map(g => rows(outline(pad(g, 7, 7, 1, 1)))));
export const lever = () => Object.values(SIGNS).flatMap(t => [false, true].map(down => { const g = grid(15, 21);
  box(g, 2, 14, 13, 19, 'M'); box(g, 2, 14, 13, 15, 'N'); box(g, 2, 18, 13, 19, 'm'); // the foot
  for (let i = 0; i < 6; i++) { const x = down ? 8 + i : 6 - i + 1, y = 13 - i; g[y][x] = 'n'; g[y][x + (down ? -1 : 1)] = 'M'; }
  const kx = down ? 12 : 2; box(g, kx, 6, kx + 2, 8, down ? 'V' : 'R'); g[6][kx] = down ? 'E' : 'q';
  box(g, 4, 0, 11, 7, 'd'); paste(g, G(t), 5, 1);
  return rows(outline(pad(g, 17, 23, 1, 1))); }));
// The lake, its raft, and the mine's rails and cart (CAVE-41, CAVE-42).
export const water = () => [0, 1, 2, 3].map(k => { const g = grid(16, 16, 'b'); for (let i = 0; i < 4; i++) { const x = (i * 5 + k * 2) % 12, y = 2 + i * 4 + (k + i) % 2; for (let n = 0; n < 4; n++) g[y][x + n] = 'B'; if (i === k) { g[y][x + 1] = 'a'; g[y][x + 2] = 'A'; } } return rows(g); });
export const shore = () => { const g = grid(16, 16); box(g, 0, 0, 16, 2, 'O'); for (let x = 0; x < 16; x++) if (x % 5 !== 2) g[2 + (x % 7 === 3 ? 1 : 0)][x] = 'a'; return [rows(g)]; };
export const raft = () => { const g = grid(24, 20); for (let i = 0; i < 5; i++) { box(g, 1 + i % 2, 1 + i * 3, 22 + i % 2, 4 + i * 3, 'W'); box(g, 1 + i % 2, 1 + i * 3, 22 + i % 2, 2 + i * 3, 'h'); box(g, 1 + i % 2, 3 + i * 3, 22 + i % 2, 4 + i * 3, 'w'); } box(g, 5, 1, 7, 16, 'i'); box(g, 17, 1, 19, 16, 'i'); return [rows(outline(pad(g, 26, 22, 1, 1)))]; };
export const rails = () => { const N = 1, S = 2, E = 4, W = 8; return [E | W, N | S, N | E, N | W, S | E, S | W].map(to => { const g = grid(16, 16), v = to & (N | S), h = to & (E | W);
  const tie = (x, y, a, b) => box(g, x, y, x + a, y + b, 'w');
  if (h === (E | W)) for (const x of [1, 6, 11]) tie(x, 2, 3, 12); else if (v === (N | S)) for (const y of [1, 6, 11]) tie(2, y, 12, 3);
  else { if (to & N) tie(2, 1, 12, 3); else tie(2, 12, 12, 3); if (to & E) tie(12, 2, 3, 12); else tie(1, 2, 3, 12); tie(6, 6, 4, 4); }
  const line = (x0, y0, x1, y1) => { box(g, x0, y0, x1, y1, 'n'); };
  if (h === (E | W)) { line(0, 4, 16, 5); line(0, 11, 16, 12); } else if (v === (N | S)) { line(4, 0, 5, 16); line(11, 0, 12, 16); }
  else { const up = to & N, right = to & E, y = up ? [0, 12] : [4, 16], far = up ? 11 : 4, near = up ? 4 : 11, left = right ? 4 : 11, inner = right ? 11 : 4;
    line(left, up ? 0 : far, left + 1, up ? far + 1 : 16); line(right ? left : 0, far, right ? 16 : left + 1, far + 1); line(inner, up ? 0 : near, inner + 1, up ? near + 1 : 16); line(right ? inner : 0, near, right ? 16 : inner + 1, near + 1); }
  return rows(g); }); };
export const cart = () => [20, 16].map(w => { const g = grid(20, 16), x = (20 - w) / 2; box(g, x + 1, 2, x + w - 1, 11, 'M'); box(g, x, 1, x + w, 3, 'n'); box(g, x + 1, 1, x + w - 1, 2, 'N'); box(g, x + 1, 9, x + w - 1, 11, 'm'); for (const k of [x + 3, x + w - 5]) { box(g, k, 4, k + 2, 8, 'm'); box(g, k, 11, k + 3, 14, 'O'); g[12][k + 1] = 'n'; } return rows(outline(pad(g, 22, 18, 1, 1))); });

// ---- the Ship's Cat (CAT rules): the owner's tortoiseshell. Down (its face), up and right (flip for left), 4 frames of
// walking, and one sitting down. CAT_WEAR says where a hat's brim and a bow's knot go on each, in the sprite's pixels.
const CAT_HEAD = { // ears first
  down: G(`
    O.......O
    OO.....OO
    OkOOWOOkO
    OOOOWhOOO
    OOOWWhOOO
    OVOOhWOVO
    OvOOOOOvO
    OmOEkEOWO
    .OOOEOOO.`),
  up: G(`
    O.......O
    OO.....OO
    OOOOOOOOO
    OOmOOOWOO
    OOOOOWWOO
    OmOOOOWOO
    OOOOOOOOO
    .OOmOOOO.`),
  right: G(`
    .O...O..
    .OO.OO..
    .OkOOOO.
    OOOWWhOO
    OOWWhOVO
    OmOOOOvk
    OOOWOEE.
    .OOOOO..`),
};
const CAT_SIDE = G(`
  ..OOOOOOOOO.
  .OOWWOOmOOOO
  OOWWhOOOOWOO
  OOOWOOOOWWOO
  .OOOOmOOOOO.`);
const CAT_TAIL = G('OO..\nOmO.\n.OO.\n.OO.\n..OO\n...O');
const PAWS = {
  right: ['OO.OO...OO.OO\nEE.EE...EE.EE', '.OOO....OO..OO\nEE.EE..EE...EE', '..OOO....OOO..\n..EEE....EEE..'],
  down: ['OO...OO\nEE...EE', 'OO...OO\nEE.....', 'OO...OO\n.....EE'],
};
export const CAT_WEAR = { catSouth: { hat: [10, 4], bow: [10, 12] }, catNorth: { hat: [10, 4], bow: [10, 11] }, catEast: { hat: [14, 4], bow: [13, 11] }, catSit: { hat: [10, 3], bow: [10, 11] } };
const catFront = (way, leg) => { const g = grid(20, 18), up = way === 'up';
  if (up) paste(g, G('.OO\nOmO\nOO.\n.OO\n..O\n.OO\nOO.'), 15, 5); else paste(g, G('OO\nmO\nOO'), 15, 7);
  paste(g, G('.OOOOOOO.\nOOWOOOOmO\nOOOOOWOOO\nOmOOOWWOO\n.OOOOOOO.'), 6, 10);
  paste(g, G(PAWS.down[leg]), 7, 15); paste(g, CAT_HEAD[way], 6, 3);
  return rows(g); };
export const catSouth = () => [0, 1, 0, 2].map(l => catFront('down', l));
export const catNorth = () => [0, 1, 0, 2].map(l => catFront('up', l));
export const catEast = () => [0, 1, 0, 2].map((l, f) => { const g = grid(20, 18); paste(g, CAT_TAIL, 0, 4 + f % 2); paste(g, CAT_SIDE, 2, 9); paste(g, G(PAWS.right[l]), 2, 14); paste(g, CAT_HEAD.right, 10, 3); return rows(g); });
export const catSit = () => [0, 1].map(f => { const g = grid(20, 18); // its tail tip twitches
  paste(g, G('..OOOOO..\n.OOWOOOO.\n.OWWhOOO.\nOOOWOOOOO\nOOOOOOWOO\nOmOOOWWOO\nOEEOOOEEO'), 6, 10); paste(g, G(f ? '...O\n..OO\nOOO.' : '....\n...O\nOOOO'), 14, 13); paste(g, CAT_HEAD.down, 6, 2); return rows(g); });
// What it can wear: a hat's anchor is the middle of its brim, a bow's its knot.
export const CAT_THINGS = {
  hatWool: [G('...EE...\n..EssE..\n..RRRR..\n.qRRRRr.\n.RqRRrR.\nEsEsEsEs'), [4, 5]],
  hatStraw: [G('...hihi...\n..hihihi..\n..RRRRRR..\nhihihihihi\n.yyyyyyyy.'), [5, 3]],
  hatPirate: [G('....OOO....\n..OOOOOOO..\n.OOOEOEOOO.\nOOOOOEOOOOO\nYOOOEOEOOOY\n.YYYYYYYYY.'), [5, 5]],
  hatCrown: [G('Y..Y..Y\nuY.Y.Yy\nYuYYYYy\nYRYlYRy\nyyyyyyy'), [3, 4]],
};
for (const [name, c] of Object.entries({ bowRed: 'qRr', bowBlue: 'lPp', bowViolet: '321', bowGold: 'uYy' })) CAT_THINGS[name] = [recolor(G('AB...BC\nABBABBC\nBC...CC'), { A: c[0], B: c[1], C: c[2] }), [3, 1]];
export const catBasket = () => { const g = grid(24, 18), m = ellipse(mask(24, 18), 12, 11, 11, 6), b = shade(m, ['d', 'w', 'W', 'h'], { rim: 1, base: 2 }); paste(g, outline(b));
  for (let y = 8; y < 17; y++) for (let x = 1; x < 23; x++) if (g[y][x] === 'W' && (x + (y >> 1) * 2) % 4 === 0) g[y][x] = 'w';
  const c = ellipse(mask(24, 18), 12, 9, 8.5, 3.5); paste(g, shade(c, ['r', 'r', 'R', 'q'], { rim: 1, base: 2 })); return [rows(g)]; };
// The old gunner on the start island (ISLE-8): a white beard, a red scarf on his head, and his little gun beside him.
export const oldGunner = () => { const g = grid(32, 22);
  paste(g, G(`
    .....RRRR......
    ...RRqqRRRR....
    ...RRRRRRRRRr..
    ...KKKKKKKK.rr.
    ...KOKKKKOK....
    ...EKKKKKKE....
    ..EEEKkkKEEE...
    ..EEEEEEEEEE...
    ...sEEEEEEs....
    ..WWsEEEEsWWw..
    .WWWWsEEsWWWWw.
    .WwWWSssSWWwWw.
    .WwWWSSSSWWwWw.
    .KKwWSSSSWWwKK.
    .Kkwyyuuyywwkk.
    ...wWWWwWWWw...
    ...pPPp.pPPp...
    ...pPP...PPp...
    ...ddd...ddd...
    ..dddd...dddd..`), 1, 1);
  paste(g, G(`
    ............
    .......5....
    M55555565.5.
    5nnnnnnn6O6.
    5555555555O5
    M444444445.4
    .hWWWWWWWw..
    .WWWWWWWWw..
    .OnO..OnO...
    ..O....O....`), 18, 11);
  return [rows(outline(g))]; };
