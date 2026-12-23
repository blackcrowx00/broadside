// The Ghost Admiral and its ghost boats (ADM rules), in the Ghost Ship's colours.
import { grid, paste, rows, set, get, fromRows, clone, outline, mask, poly, stroke, ellipse, shade, fill, recolor, shift } from './pix.js';
import { rowboat } from './enemies.js';

const SAIL = ['Z', 'e', 'E', 'E'];

// ---------- the Ghost Admiral, 72 x 68: three masts of torn sails, a skull on the main sail, a high lit stern ----------
function base(sway) {
  const w = 72, h = 68, g = grid(w, h), M = () => mask(w, h);
  const sail = (pts, holes) => { const m = M(); poly(m, pts.map(([x, y]) => [x, y])); for (const [x, y] of holes) if (m[y]) m[y][x] = false; paste(g, shade(m, SAIL, { base: 1 })); };
  // torn hems: a tooth out of every few pixels along a sail's foot
  const hem = (x0, x1, y, d = 0) => { const out = []; for (let x = x0; x <= x1; x++) { const n = (x * 7 + d) % 5; for (let k = 0; k < (n < 2 ? 3 : n === 3 ? 1 : 0); k++) out.push([x, y - k]); } return out; };
  const b = sway;
  sail([[10, 14], [22, 14], [25 + b, 20], [24 + b, 28], [10, 28]], [...hem(9, 26, 27), [14, 19], [15, 19], [15, 20]]);      // mizzen
  sail([[49, 13], [60, 13], [63 + b, 19], [62 + b, 29], [49, 29]], [...hem(48, 64, 28, 2), [57, 23], [58, 23], [58, 24]]); // fore
  sail([[29, 7], [43, 7], [46 + b, 11], [45 + b, 17], [29, 17]], hem(28, 47, 16, 1));                                       // main top
  sail([[27, 18], [45, 18], [49 + b, 25], [47 + b, 35], [27, 35]], hem(26, 50, 34, 3));                                     // main
  // the skull on the main sail
  const sk = fromRows(['.oooooo.', 'oooooooo', 'oEEooEEo', 'oEEooEEo', 'ooooEooo', '.oooooo.', '.oEoEoE.', '..o.o.o.']);
  paste(g, sk, 33 + b, 21);
  // masts and yards
  const sp = M();
  stroke(sp, 16.5, 42, 16.5, 9, 0.9); stroke(sp, 36.5, 44, 36.5, 3, 1.1); stroke(sp, 54.5, 42, 54.5, 8, 0.9);
  stroke(sp, 9, 13.5, 25, 13.5, 0.6); stroke(sp, 28, 6.5, 45, 6.5, 0.6); stroke(sp, 25, 17.5, 48, 17.5, 0.6); stroke(sp, 47, 12.5, 62, 12.5, 0.6);
  stroke(sp, 62, 44, 71, 37, 0.8); // bowsprit
  const spars = fill(sp, 'o');
  for (let y = 21; y < 29; y++) for (let x = 33; x < 42; x++) spars[y][x] = '.'; // the skull stays whole
  paste(g, spars);
  // the admiral's black pennant
  for (let x = 0; x < 9; x++) for (let y = 0; y < 4 - (x >> 2); y++) set(g, 38 + x, 1 + y + ((x + b) % 4 === 3 ? 1 : 0), 'O');
  for (const [x, y] of [[40, 2], [41, 2], [40, 3], [43, 2]]) set(g, x, y, 'E');
  // hull: a high stern castle on the left, a long sweeping sheer, a beak on the right
  const m = M();
  poly(m, [[3, 31], [15, 32], [17, 39], [28, 41], [46, 42], [58, 40], [68, 36], [67, 43], [61, 52], [53, 59], [16, 59], [8, 54], [4, 46]]);
  const hull = shade(m, ['o', 'o', 'z', 'Z'], { base: 2 });
  for (let x = 3; x <= 68; x++) {
    let top = -1; for (let y = 0; y < h && top < 0; y++) if (m[y][x]) top = y;
    if (top < 0) continue;
    set(hull, x, top, 'E'); set(hull, x, top + 1, 'e'); set(hull, x, top + 2, 'o');
    for (const y of [top + 7, top + 13]) if (x > 6 && get(hull, x, y) !== '.') set(hull, x, y, 'o'); // the wales
  }
  // stern windows, lit
  for (const [wx, wy] of [[6, 36], [10, 36], [6, 41], [10, 41]]) for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) set(hull, wx + x, wy + y, y ? 'e' : 'E');
  // a row of gun ports, each with a glow
  for (let x = 20; x <= 56; x += 6) { for (let y = 0; y < 3; y++) for (let q = 0; q < 3; q++) set(hull, x + q, 50 + y, 'O'); set(hull, x + 1, 51, 'E'); set(hull, x + 2, 51, 'e'); }
  // broken planks: holes you can see through
  for (const [x, y] of [[30, 55], [31, 55], [31, 56], [48, 54], [49, 54], [49, 55], [50, 55], [14, 53], [15, 54]]) set(hull, x, y, 'O');
  paste(g, hull);
  // the figurehead: a skeleton arm holding a lantern
  for (const [x, y, c] of [[67, 38, 'E'], [68, 39, 'E'], [69, 40, 'E'], [69, 41, 'o'], [68, 42, 'E'], [69, 42, 'E'], [70, 42, 'E'], [68, 43, 'e'], [69, 43, 'E'], [70, 43, 'e'], [69, 44, 'o']]) set(g, x, y, c);
  // weed trailing at the waterline
  for (let x = 12; x < 58; x += 5) for (let y = 0; y < 2 + (x % 3); y++) if (get(g, x, 59 - y) !== '.') set(g, x, 59 - y, 'z');
  return shift(g, 0, 4);
}
export function ghostAdmiral() {
  return [0, 0, 1, 1].map((b, f) => {
    const ink = outline(base(b), 'O'), g = outline(ink, f % 2 ? 'Z' : 'z'), o = clone(g);
    for (let x = 4; x < 66; x++) if ((x + f * 3) % 7 < 4 && get(o, x, 65) === '.') set(o, x, 65, 'L');
    for (const [x, y] of [[69, 60], [70, 58], [2, 62], [1, 64]]) if (get(o, x, y - f % 2) === '.') set(o, x, y - f % 2, 'L');
    return rows(o);
  });
}

// ---------- a ghost boat, 24 x 24: the raiders' rowboat, long drowned ----------
export function ghostBoat() {
  const map = { h: 'e', W: 'E', d: 'z', w: 'Z', q: 'Z', R: 'z', r: 'o', K: 'E', k: 'Z', S: 'e', s: 'Z', E: 'E' };
  return rowboat().map(f => rows(recolor(fromRows(f), map)));
}
