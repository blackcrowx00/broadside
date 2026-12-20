// Hand-drawn enemies. They face right; the game mirrors them to face left.
// Each builder returns an array of frames (arrays of row strings).

import { grid, paste, rows, set, get, fromRows, clone, outline, mask, ellipse, stroke, poly, rect, shade, fill, recolor, shift, bands } from './pix.js';

// ---------- rowboat raiders, 24 x 24, 3 frames (oars dig, pull, lift) ----------
const BOAT = [
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '...OOOOOOOOOOOOO........',
  '..OhhhhhhhhhhhhhOOO.....',
  '.OhWdddddddddddddhhOO...',
  '.OhdddwdddddddwdddWhO...',
  '.OWddddwdddddddwddddWhO.',
  '.OhhhhhhhhhhhhhhhhhhhhO.',
  '.OWWWWWWWWWWWWWWWWWWWO..',
  '.OqqRRRRRRRRRRRRRRRrO...',
  '..OwwwwwwwwwwwwwwwwO....',
  '...OddddddddddddddO.....',
  '....OOOOOOOOOOOOOO......',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
];
const RAIDER = [
  '.OOOO..',
  'OqqRRO.',
  'ORRRrO.',
  'OKKOKO.',
  'OKKKkO.',
  '.OkkOO.',
  'OSESSsO',
  'OSSSSsK',
  'OSSSssO',
  'OssssO.',
];

function oar(g, x0, y0, x1, y1, inWater) {
  // a 1-pixel shaft in light wood with a dark edge under it, then a 2-pixel blade
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  let last = [x0, y0];
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + (x1 - x0) * s / steps), y = Math.round(y0 + (y1 - y0) * s / steps);
    if (inWater && y >= 19) break;
    set(g, x, y, s > steps - 3 ? 'W' : 'h');
    if (!'hW'.includes(get(g, x, y + 1))) set(g, x, y + 1, 'O');
    last = [x, y];
  }
  return last;
}

export function rowboat() {
  const frames = [];
  // where each oar's blade ends: back and in the water, pulling, lifted forward
  const ends = [[-5, 21, true], [-1, 21, true], [4, 17, false]];
  for (let f = 0; f < 3; f++) {
    const g = fromRows(BOAT);
    const lean = f === 1 ? 1 : 0; // they lean into the pull
    paste(g, fromRows(RAIDER), 3, 3 + lean);
    paste(g, fromRows(RAIDER), 11, 3 + lean);
    // the near rim and side again, over the crew's legs
    paste(g, fromRows(BOAT.slice(13, 19)), 0, 13);
    const [dx, ey, wet] = ends[f];
    for (const hx of [9, 17]) {
      const [lx] = oar(g, hx, 10 + lean, hx + dx, ey, wet);
      if (wet) {
        for (const [x, y] of [[lx - 1, 19], [lx + 1, 19], [lx, 20]]) if (get(g, x, y) === '.') set(g, x, y, 'L');
      } else if (get(g, hx + dx, 19) === '.') set(g, hx + dx, 19, 'a'); // a drip
    }
    // bow wave and wake
    const foam = [[[19, 18], [20, 17], [21, 17], [0, 17], [1, 18]], [[20, 18], [21, 17], [22, 16], [0, 18], [2, 19]], [[19, 18], [21, 18], [22, 17], [1, 17], [0, 19]]][f];
    for (const [x, y] of foam) if (get(g, x, y) === '.') set(g, x, y, 'L');
    frames.push(rows(g));
  }
  return frames;
}

// ---------- fire ship, 32 x 32, 3 frames (the flames flicker) ----------

function hullBurnt() {
  const m = mask(32, 32);
  poly(m, [[3, 12], [9, 12], [9, 15], [26, 15], [30, 12.5], [30, 16], [27, 21], [23, 24], [8, 24], [4, 21], [3, 17]]);
  const g = shade(m, ['o', 'd', 'w', 'W'], { base: 1 });
  // deck edge and the dark inside of the bulwark
  for (let x = 9; x <= 26; x++) { set(g, x, 15, 'w'); set(g, x, 16, 'o'); }
  for (let x = 3; x <= 8; x++) set(g, x, 12, 'w');
  // a dark wale and glowing gun ports
  for (let x = 4; x <= 27; x++) if (get(g, x, 19) !== '.') set(g, x, 19, 'O');
  for (const px of [7, 13, 19, 24]) { set(g, px, 17, 'O'); set(g, px + 1, 17, 'O'); set(g, px, 18, 'f'); set(g, px + 1, 18, 'F'); }
  // ember cracks in the planks
  for (const [x, y] of [[10, 21], [11, 21], [12, 22], [18, 21], [19, 22], [25, 20], [6, 15], [5, 16]]) set(g, x, y, 'f');
  return g;
}
function flameMask(spots) {
  const m = mask(32, 32);
  for (const [bx, by, w, h, sway] of spots) {
    poly(m, [[bx - w / 2, by], [bx - w * 0.42, by - h * 0.45], [bx + sway, by - h], [bx + w * 0.4, by - h * 0.5], [bx + w / 2, by]]);
    ellipse(m, bx, by - 1, w / 2, 2.4);
  }
  return m;
}
export function fireship() {
  const frames = [];
  const sets = [
    [[7, 14, 7, 10, -1], [14, 16, 6, 12, 1], [21, 16, 7, 9, 0], [26, 15, 4, 6, 1]],
    [[7, 14, 7, 12, 1], [14, 16, 6, 9, 0], [21, 16, 7, 11, -1], [26, 15, 4, 7, 0]],
    [[7, 14, 7, 9, 0], [14, 16, 6, 11, -1], [21, 16, 7, 12, 1], [26, 15, 4, 5, -1]],
  ];
  const sparks = [[[10, 2], [19, 4]], [[17, 1], [24, 5]], [[12, 3], [22, 2]]];
  for (let f = 0; f < 3; f++) {
    const g = grid(32, 32);
    // the broken mast behind the fire
    const mast = mask(32, 32);
    stroke(mast, 16, 15, 16, 6, 0.9);
    stroke(mast, 16, 6.5, 19.5, 3.5, 0.8);
    paste(g, shade(mast, ['O', 'o', 'd'], { base: 1 }));
    paste(g, hullBurnt());
    // flames: red edge, orange, yellow, then a pale core
    const fm = flameMask(sets[f]);
    const fire = bands(fm, ['R', 'f', 'u', 'F']);
    paste(g, fire);
    let out = outline(g, 'O');
    // flames get a dark-red outline instead of black, so they glow
    out = out.map((r, y) => r.map((c, x) => (c === 'O' && fm[y]?.[x + 1] || c === 'O' && fm[y + 1]?.[x] && !get(g, x, y + 1).match(/[Oodw]/)) ? 'r' : c));
    for (const [x, y] of sparks[f]) { set(out, x, y, 'u'); }
    // smoke-free bow wave and wake
    for (const [x, y] of [[[30, 17], [31, 16], [2, 21], [1, 22], [5, 25]], [[29, 18], [31, 17], [1, 21], [3, 25], [6, 25]], [[30, 18], [31, 16], [2, 22], [0, 21], [4, 25]]][f]) if (get(out, x, y) === '.') set(out, x, y, 'L');
    frames.push(rows(out));
  }
  return frames;
}

// ---------- ghost ship, 32 x 32, 4 frames (it glows and fades) ----------
function ghostBase() {
  const g = grid(32, 32);
  const Y = 2; // everything sits 2 pixels lower than the drawing grid below
  // sails behind the masts: torn bottoms and a few holes
  const s1 = mask(32, 32), s2 = mask(32, 32);
  poly(s1, [[6, 2], [16, 2], [18.5, 5.5], [17.5, 10], [6, 10]]);
  poly(s2, [[17, 5], [25, 5], [27.5, 8], [26.5, 12], [17, 12]]);
  // torn bottom edges and moth holes
  for (const [x, y] of [[6, 9], [7, 9], [9, 9], [12, 9], [15, 9], [16, 9], [10, 8], [17, 11], [18, 11], [20, 11], [23, 11], [24, 11], [24, 10], [26, 11], [9, 4], [10, 4], [10, 5], [21, 7], [22, 7], [21, 8]]) { s1[y][x] = false; s2[y][x] = false; }
  paste(g, shade(s2, ['Z', 'e', 'E', 'E'], { base: 1 }));
  paste(g, shade(s1, ['Z', 'e', 'E', 'E'], { base: 1 }));
  // masts and yards
  const sp = mask(32, 32);
  stroke(sp, 11.5, 15 + Y, 11.5, 0, 0.55); stroke(sp, 21.5, 15 + Y, 21.5, 3, 0.55);
  stroke(sp, 5, 2, 17.5, 2, 0.5); stroke(sp, 16, 5, 26, 5, 0.5);
  paste(g, fill(sp, 'o'));
  // a ragged black flag with a white skull dot
  for (const [x, y] of [[12, 0], [13, 0], [14, 0], [15, 1], [12, 1], [13, 1], [14, 1]]) set(g, x, y, 'O');
  set(g, 13, 0, 'E');
  // hull: curved sheer, high stern
  const m = mask(32, 32);
  poly(m, [[2, 10 + Y], [8, 10 + Y], [9.5, 13 + Y], [17, 14 + Y], [26, 13 + Y], [30, 10.5 + Y], [30, 14 + Y], [27, 19 + Y], [23, 22 + Y], [8, 22 + Y], [4, 19.5 + Y], [2, 15 + Y]]);
  const hull = shade(m, ['o', 'o', 'z', 'Z'], { base: 2 });
  // the rim (glowing) and the dark inside of the bulwark under it
  for (let x = 9; x <= 28; x++) {
    let top = -1;
    for (let y = 0; y < 32; y++) if (m[y][x]) { top = y; break; }
    if (top >= 0) { set(hull, x, top, 'e'); set(hull, x, top + 1, 'o'); }
  }
  for (let x = 2; x <= 8; x++) set(hull, x, 10 + Y, 'e');
  for (let x = 3; x <= 28; x++) if (get(hull, x, 17 + Y) !== '.') set(hull, x, 17 + Y, 'o');
  for (const px of [6, 12, 18, 23]) { set(hull, px, 15 + Y, 'e'); set(hull, px + 1, 15 + Y, 'E'); }
  for (const [x, y] of [[4, 12], [5, 12], [6, 12]]) set(hull, x, y + Y, 'e'); // stern windows
  paste(g, hull);
  return g;
}
export function ghostship() {
  const base = shift(ghostBase(), 0, 3);
  const inked = outline(base, 'O');
  const glow1 = outline(inked, 'z');
  const glow2 = outline(recolor(inked, { O: 'z' }), 'Z');
  const frames = [inked, glow1, shift(glow2, 0, -1), glow1];
  const foam = [[[30, 21], [31, 20], [1, 26]], [[29, 22], [31, 21], [0, 26]], [[30, 20], [31, 21], [1, 25]], [[29, 21], [31, 20], [0, 27]]];
  return frames.map((g, f) => {
    const o = clone(g);
    for (const [x, y] of foam[f]) if (get(o, x, y) === '.') set(o, x, y, 'L');
    return rows(o);
  });
}

// ---------- sea serpent, 32 x 32, 4 frames (the coils roll forward) ----------
const GREEN = ['g', 'G', 'v', 'V'];
export function serpent() {
  const frames = [];
  const WL = 23; // waterline
  for (let f = 0; f < 4; f++) {
    const body = mask(32, 32), fins = mask(32, 32);
    // coils: half-rings above the water that travel towards the head
    for (let k = -1; k < 3; k++) {
      const cx = 3 + k * 7 + f * 1.75;
      if (cx < 4 || cx >= 18) continue;
      const big = 0.62 + 0.38 * (cx - 4) / 14; // the tail end is thinner
      ellipse(body, cx, WL, 3.1 * big, 4.6 * big);
      // a fin on top of each coil
      poly(fins, [[cx - 2.2 * big, WL - 4.2 * big], [cx - 1.6 * big, WL - 6.8 * big], [cx + 0.2, WL - 6 * big], [cx + 1.4 * big, WL - 4.4 * big]]);
    }
    const bob = f === 1 || f === 2 ? 1 : 0;
    // neck rising out of the water, then the head
    stroke(body, 21, WL + 1, 21.5, 15 + bob, 2.4);
    stroke(body, 21.5, 15 + bob, 23.5, 10 + bob, 2.2);
    ellipse(body, 24.5, 8.5 + bob, 4.2, 3.4);
    ellipse(body, 28.4, 10 + bob, 2.9, 2.0);
    // back fins on the neck and a frill behind the head
    poly(fins, [[18.6, 18 + bob], [16.2, 15 + bob], [19.2, 13.5 + bob], [19.6, 12.6 + bob], [17.6, 10 + bob], [21, 10 + bob], [20.5, 14 + bob]]);
    poly(fins, [[21, 6 + bob], [18.5, 3 + bob], [22.5, 4.2 + bob], [23, 2 + bob], [25, 5 + bob]]);
    // cut the water away
    for (let y = WL; y < 32; y++) for (let x = 0; x < 32; x++) { body[y][x] = false; fins[y][x] = false; }
    const g = grid(32, 32);
    paste(g, shade(fins, ['r', 'R', 'q'], { base: 1 }));
    paste(g, shade(body, GREEN, { base: 2 }));
    // pale belly down the front of the neck
    for (let y = 11 + bob; y < WL; y++) {
      let edge = -1;
      for (let x = 31; x >= 18; x--) if (body[y][x]) { edge = x; break; }
      if (edge > 0 && y > 12 + bob) { set(g, edge - 1, y, 'V'); if (y > 15 + bob) set(g, edge - 2, y, 'V'); }
    }
    // mouth line, eye, nostril
    for (let x = 26; x <= 30; x++) set(g, x, 11 + bob, 'g');
    set(g, 25, 7 + bob, 'E'); set(g, 26, 7 + bob, 'O'); set(g, 25, 8 + bob, 'u'); set(g, 26, 8 + bob, 'O');
    set(g, 29, 9 + bob, 'g');
    if (f === 2) { set(g, 27, 11 + bob, 'E'); set(g, 29, 11 + bob, 'E'); } // fangs
    const out = outline(shift(g, -1, 0), 'O');
    // foam where each coil meets the water
    for (let x = 0; x < 32; x++) {
      const above = out[WL - 1][x], here = out[WL][x];
      if (here === '.' && above !== '.') set(out, x, WL, (x + f) % 3 === 0 ? 'a' : 'L');
    }
    for (let x = 0; x < 32; x++) if (out[WL][x] === 'L' && out[WL][x - 1] === '.' && x % 2) set(out, x - 1, WL + 1, 'L');
    frames.push(rows(out));
  }
  return frames;
}

// ---------- shark fin, 16 x 16, 3 frames ----------
const FIN = [
  '................',
  '................',
  '..OO............',
  '..ONOO..........',
  '..ONNnO.........',
  '...ONnnO........',
  '...ONnnnO.......',
  '...ONnnnnO......',
  '...ONnnnnMO.....',
  '...ONnnnnnMO....',
  '..ONNnnnnnnMO...',
  '..ONnnnnnnnMMO..',
];
export function shark() {
  const frames = [];
  const wake = [
    [[1, 11], [14, 11], [15, 12], [0, 12]],
    [[0, 11], [14, 12], [15, 11], [1, 12]],
    [[1, 12], [15, 11], [14, 11], [0, 11]],
  ];
  for (let f = 0; f < 3; f++) {
    const g = grid(16, 16);
    // the shark's body as a dark shape under the water
    const sh = mask(16, 16);
    ellipse(sh, 8.5, 13, 6.5, 1.6);
    poly(sh, [[0.5, 11.5], [3, 13], [0.5, 14.8]]);
    paste(g, fill(sh, 'b'));
    const bob = f === 1 ? 1 : 0;
    paste(g, fromRows(FIN.slice(0, 12 - bob)), 0, bob);
    // the water parting along the base
    for (let x = 2; x < 14; x++) if (x === 2 || x === 13 || (x + f) % 4 === 0) set(g, x, 12, 'L');
    for (const [x, y] of wake[f]) set(g, x, y, 'L');
    frames.push(rows(g));
  }
  return frames;
}

// ---------- boss: Fort Barnacle, 48 x 48, 3 frames ----------
// A giant hermit crab wearing a sunken stone fort as its shell.
const RED = ['r', 'R', 'q'];
const STONE = ['m', 'M', 'n', 'N'];
function claw(m, cx, cy, s, open, flip) {
  // a pincer: a round palm and two fat fingers with a gap between them
  const d = flip ? -1 : 1;
  ellipse(m, cx, cy, 4.4 * s, 3.6 * s);
  ellipse(m, cx + d * 5 * s, cy - 2 * s - open * 0.6, 3.4 * s, 1.7 * s);
  ellipse(m, cx + d * 4.4 * s, cy + 1.8 * s, 2.8 * s, 1.4 * s);
  // the gap
  stroke(m, cx + d * 3 * s, cy - 0.1 * s - open * 0.2, cx + d * 8 * s, cy - 0.5 * s - open * 0.4, 0.45 + open * 0.25, false);
}
export function boss() {
  const frames = [];
  const WL = 42; // waterline
  const poses = [
    { lc: [9, 33], rc: [38, 32], open: 0, eye: 0, legs: 0 },
    { lc: [8, 29], rc: [39, 27], open: 2, eye: -1, legs: 1 },
    { lc: [9, 32], rc: [38, 30], open: 1, eye: 1, legs: 0 },
  ];
  for (const P of poses) {
    const g = grid(48, 48);
    // legs behind everything: jointed, reaching down into the water
    const legs = mask(48, 48);
    const lx = P.legs;
    for (const [x0, y0, x1, y1, x2] of [[14, 37, 7, 37, 5], [16, 39, 10, 40, 8], [34, 37, 41, 37, 43], [32, 39, 38, 40, 40]]) {
      stroke(legs, x0, y0, x1 + (x1 < 24 ? -lx : lx), y1 - 1, 1.1);
      stroke(legs, x1 + (x1 < 24 ? -lx : lx), y1 - 1, x2 + (x2 < 24 ? -lx : lx), WL + 1, 0.9);
    }
    paste(g, shade(legs, ['r', 'r', 'R'], { base: 1 }));
    // crab body under the fort
    const body = mask(48, 48);
    ellipse(body, 24, 38, 11.5, 4.6);
    paste(g, shade(body, RED, { base: 1 }));
    // the fort: a round stone tower seen from a little above
    const tower = mask(48, 48);
    rect(tower, 12, 11, 35, 35);
    ellipse(tower, 24, 35, 12, 3.6);
    const t = grid(48, 48);
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
      if (!tower[y][x]) continue;
      // round shading across the tower: lit on the left
      const u = (x - 12) / 23;
      let k = u < 0.14 ? 3 : u < 0.5 ? 2 : u < 0.86 ? 1 : 0;
      // mortar lines and staggered joints
      const row = Math.floor((y - 14) / 3);
      const mortar = (y - 14) % 3 === 2;
      const joint = ((x + (row & 1) * 3) % 6) === 0;
      if (y > 15 && (mortar || joint)) k = Math.max(0, k - 1);
      t[y][x] = STONE[k];
    }
    // the top: a walkway ring round a dark floor
    const rim = (x, sgn) => 11 + sgn * 4.4 * Math.sqrt(Math.max(0, 1 - ((x + 0.5 - 24) / 12) ** 2));
    const top = mask(48, 48);
    ellipse(top, 24, 11, 12, 4.4);
    const inner = mask(48, 48);
    ellipse(inner, 24, 11, 9.4, 2.8);
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
      if (top[y][x]) t[y][x] = x < 21 ? 'N' : 'n';
      if (inner[y][x]) t[y][x] = 'm';
    }
    // merlons: teeth on the back rim stick up; teeth on the front rim are the wall's top
    for (let x = 12; x <= 35; x++) {
      const tooth = Math.floor((x - 12) / 3) % 2 === 0;
      if (!tooth) continue;
      const by = Math.round(rim(x, -1));
      for (let y = by - 3; y < by; y++) t[y][x] = x < 21 ? 'N' : x < 30 ? 'n' : 'M';
      const fy = Math.round(rim(x, 1));
      for (let y = fy - 3; y <= fy; y++) t[y][x] = x < 16 ? 'N' : x < 24 ? 'n' : x < 32 ? 'M' : 'm';
      t[fy - 3][x] = x < 30 ? 'N' : 'n';
    }
    paste(g, t);
    // flagpole and the enemy flag
    for (let y = 0; y <= 9; y++) set(g, 25, y, 'd');
    const flap = P.legs ? 1 : 0;
    for (const [x, y] of [[26, 0], [27, 0], [28, 0], [29, 0 + flap], [26, 1], [27, 1], [28, 1], [29, 1 + flap], [30, 1 + flap], [26, 2], [27, 2], [28, 2], [29, 2 + flap]]) set(g, x, y, 'R');
    set(g, 26, 0, 'q'); set(g, 27, 0, 'q'); set(g, 28, 1, 'E');
    // an arched door and two arrow slits
    for (let y = 25; y <= 35; y++) for (let x = 21; x <= 26; x++) {
      if (y === 25 && (x === 21 || x === 26)) continue;
      set(g, x, y, (y === 25 || x === 21) ? 'o' : 'O');
    }
    for (const [x, y] of [[16, 19], [16, 20], [31, 18], [31, 19]]) set(g, x, y, 'O');
    // barnacles: little white cones with dark mouths
    for (const [x, y] of [[14, 30], [17, 33], [29, 31], [32, 27], [33, 33], [19, 15], [30, 22]]) {
      set(g, x, y, 'E'); set(g, x + 1, y, 'N'); set(g, x, y + 1, 'N'); set(g, x + 1, y + 1, 'M');
    }
    // seaweed hanging off the teeth
    for (const [x, y0, len] of [[13, 13, 9], [28, 16, 6], [34, 13, 12]]) for (let i = 0; i < len; i++) set(g, x + ((i >> 1) & 1), y0 + i, i < 2 ? 'v' : 'G');
    // eyes on stalks peeking out of the door
    const ey = P.eye;
    for (const [sx, dx] of [[22, -1], [25, 1]]) {
      for (let y = 29 + ey; y <= 34; y++) set(g, sx + (y < 31 + ey ? dx : 0), y, y < 31 + ey ? 'R' : 'r');
      const ex = sx + dx;
      set(g, ex, 27 + ey, 'E'); set(g, ex + 1, 27 + ey, 'E'); set(g, ex, 28 + ey, 'E'); set(g, ex + 1, 28 + ey, 'O');
    }
    // claws in front, the right one bigger
    const lc = mask(48, 48), rc = mask(48, 48);
    claw(lc, P.lc[0], P.lc[1], 0.8, P.open, true);
    claw(rc, P.rc[0], P.rc[1], 1.05, P.open, false);
    // arms
    stroke(lc, 14, 36, P.lc[0] + 2, P.lc[1] + 1, 1.4);
    stroke(rc, 34, 36, P.rc[0] - 2, P.rc[1] + 1, 1.7);
    paste(g, shade(lc, RED, { base: 1 }));
    paste(g, shade(rc, RED, { base: 1 }));
    // the water hides everything below the waterline
    for (let y = WL; y < 48; y++) for (let x = 0; x < 48; x++) g[y][x] = '.';
    const out = outline(g, 'O');
    for (let x = 0; x < 48; x++) if (out[WL][x] === '.' && out[WL - 1][x] !== '.') set(out, x, WL, x % 3 ? 'L' : 'a');
    frames.push(rows(out));
  }
  return frames;
}
