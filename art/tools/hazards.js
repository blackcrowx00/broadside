// The wild seas' dangers (WILD rules). Spiky rocks are violet spears with blood-red tips, so nobody
// takes them for the round grey rocks, which never hurt.
import { grid, mask, poly, get, set, outline, rows } from './pix.js';

// One spear: its foot from x0 to x1 at y, its tip at (tx, ty); lit on the left.
function spear(g, x0, x1, y, tx, ty) {
  const mid = (x0 + x1) / 2 + 0.5, w = g[0].length, h = g.length;
  const lay = (pts, code) => { const m = poly(mask(w, h), pts); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (m[j][i]) set(g, i, j, code(i, j)); };
  const red = ty + (y - ty) * 0.32;
  lay([[x0, y], [tx, ty], [mid, y]], (i, j) => (j < red ? 'q' : '3'));
  lay([[mid - 0.5, y], [tx, ty], [x1, y]], (i, j) => (j < red ? 'r' : j > y - 3 ? '1' : '2'));
}
export function spikyRock() {
  return [0, 1].map(k => {
    const g = grid(28, 28);
    spear(g, 3, 10, 21, 2, 8); spear(g, 18, 25, 21, 26.5, 7);
    spear(g, 8, 20, 21, 14.5, 1);
    spear(g, 5, 13, 23, 8, 11); spear(g, 14, 23, 23, 20, 12);
    const o = outline(g, 'O');
    for (let x = 1; x < 27; x++) { // foam round the foot
      let foot = -1;
      for (let y = 27; y >= 0; y--) if (get(o, x, y) !== '.') { foot = y; break; }
      if (foot > 18 && foot < 27 && (x + k) % 5 !== 0) set(o, x, foot + 1, 'L');
    }
    return rows(o);
  });
}
