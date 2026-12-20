// From the Lab prototype (our own code), unchanged.
// Uniform spatial grid for "who is near this point?" questions.
//
// The world is endless, so the grid wraps: cell (cx, cy) lives in table slot
// (cx mod side, cy mod side). Two far-apart cells can share a slot, which is
// harmless because every query still checks the real distance.
//
// It is rebuilt every tick with a counting sort into flat typed arrays, so a
// rebuild allocates nothing: count per cell, prefix-sum, then drop each index
// into its cell's run of the items array.
export function createGrid(cellSize, bits, capacity) {
  const side = 1 << bits;
  const cells = side * side;
  return {
    cellSize, inv: 1 / cellSize, bits, mask: side - 1, side, cells,
    start: new Int32Array(cells + 1), // items[start[c] .. start[c+1]) are in cell c
    fill: new Int32Array(cells),
    items: new Int32Array(capacity),
    cellOf: new Int32Array(capacity),
    maxR: 0, // biggest radius stored, so queries know how far to look
  };
}

export function cellIndex(g, cx, cy) {
  return (cx & g.mask) | ((cy & g.mask) << g.bits);
}

export function buildGrid(g, xs, ys, rs, n) {
  const { start, fill, items, cellOf, inv } = g;
  start.fill(0);
  let maxR = 0;
  for (let i = 0; i < n; i++) {
    const c = cellIndex(g, Math.floor(xs[i] * inv), Math.floor(ys[i] * inv));
    cellOf[i] = c;
    start[c + 1]++;
    if (rs[i] > maxR) maxR = rs[i];
  }
  for (let c = 0; c < g.cells; c++) start[c + 1] += start[c];
  fill.set(start.subarray(0, g.cells));
  for (let i = 0; i < n; i++) items[fill[cellOf[i]]++] = i;
  g.maxR = maxR;
}

// Writes the indices of circles that overlap circle (x, y, r) into out and
// returns how many. Stops at maxOut.
export function queryCircle(g, xs, ys, rs, x, y, r, out, maxOut) {
  const { inv, start, items } = g;
  const reach = r + g.maxR;
  let x0 = Math.floor((x - reach) * inv), x1 = Math.floor((x + reach) * inv);
  let y0 = Math.floor((y - reach) * inv), y1 = Math.floor((y + reach) * inv);
  if (x1 - x0 >= g.side) x1 = x0 + g.side - 1; // never visit a wrapped slot twice
  if (y1 - y0 >= g.side) y1 = y0 + g.side - 1;
  let n = 0;
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const c = cellIndex(g, cx, cy);
      for (let k = start[c], end = start[c + 1]; k < end; k++) {
        const i = items[k];
        const dx = xs[i] - x, dy = ys[i] - y, rr = r + rs[i];
        if (dx * dx + dy * dy <= rr * rr) {
          out[n++] = i;
          if (n >= maxOut) return n;
        }
      }
    }
  }
  return n;
}
