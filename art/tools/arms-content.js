// World sprites for the Content phase: the six new weapons' shots, the boarders,
// flares and burning patches, the evolutions' blasts and bolt, and the slowed and
// stopped markers. Sizes follow docs/RULES.md section 10. Light from the top left;
// ragged edges come from a fixed hash (no randomness), so a rebuild is identical.
import { fromRows, rows, outline, grid, set, get, mask, ellipse, stroke, poly, shade, paste } from './pix.js';

function pad(src, skip = '') {
  const w = src[0].length, h = src.length;
  if (src.some(r => r.length !== w)) throw new Error('rows of different widths: ' + src.join('|'));
  const g = grid(w + 2, h + 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src[y][x] !== '.') g[y + 1][x + 1] = src[y][x];
  return rows(outline(g, 'O', { skip }));
}
const hash = (x, y, k) => { let n = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;

// ---------- Swivel ball, 4 x 4: pale steel, so a quick stream of them reads on any sea ----------
// No ink outline: side by side 5 px apart (GUN-12), outlined balls join up and look like a chain.
export const swivelBall = () => [['.EE.', 'EENN', 'ENNn', '.nn.']];
// ---------- Grape pellet, 5 x 5: brass, two frames of glint ----------
export const grapePellet = () => [pad(['uuY', 'uYy', 'Yyy']), pad(['FuY', 'uYY', 'Yyy'])];

// ---------- Spinning chain: two balls and links, 8 frames for half a turn (then it looks the same again) ----------
// Drawn for the exact reach r, so Mast Breaker's bigger chain is its own drawing, not a scaled one.
export const CHAIN_SIZES = [8, 12];
export function chain(r) {
  const S = 2 * r + 3, c = S / 2, br = r === 8 ? 2.5 : 3.6, out = [];
  for (let f = 0; f < 8; f++) {
    const a = f * Math.PI / 8, dx = Math.cos(a), dy = Math.sin(a), far = r - br;
    const g = grid(S, S);
    // links: alternately pale and dark along the chain, two pixels thick
    const m = mask(S, S); stroke(m, c - dx * far, c - dy * far, c + dx * far, c + dy * far, r === 8 ? 0.8 : 1.15);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (m[y][x]) {
      const t = (x + 0.5 - c) * dx + (y + 0.5 - c) * dy;
      g[y][x] = Math.floor(Math.abs(t) / (r === 8 ? 1.5 : 1.9)) % 2 ? 'M' : 'E';
    }
    for (const s of [-1, 1]) {
      const bx = c + s * dx * far, by = c + s * dy * far, b = mask(S, S);
      ellipse(b, bx, by, br, br);
      const bg = shade(b, ['M', 'n', 'N'], { base: 1 });
      set(bg, Math.floor(bx - br * 0.4), Math.floor(by - br * 0.4), 'E');
      paste(g, bg);
    }
    const o = outline(g, 'O');
    // a short pale swoosh behind each ball shows which way it spins (clockwise)
    for (const s of [-1, 1]) for (const [back, code] of [[0.62, 'L'], [0.8, 'L'], [0.98, 'A']]) {
      const b = a - back * (r === 8 ? 1 : 0.85) + (s < 0 ? Math.PI : 0);
      const x = Math.floor(c + Math.cos(b) * (r - 0.6)), y = Math.floor(c + Math.sin(b) * (r - 0.6));
      if (get(o, x, y) === '.') set(o, x, y, code);
    }
    out.push(rows(o));
  }
  return out;
}

// ---------- Harpoon, 17 x 17, 16 directions: a barbed head on a short shaft, flying point first ----------
// Anchored near the point (it is buried in the foe); `eye` says where the rope ties on, from the anchor.
export function harpoon() {
  const frames = [], eye = [];
  for (let d = 0; d < 16; d++) {
    const a = d * Math.PI / 8, ca = Math.cos(a), sa = Math.sin(a), c = 8.5;
    const R = (x, y) => [c + x * ca - y * sa, c + x * sa + y * ca];
    const g = grid(17, 17);
    const sh = mask(17, 17); stroke(sh, ...R(-6, 0), ...R(2, 0), 0.75);
    paste(g, shade(sh, ['w', 'W', 'h'], { base: 1 }));
    const hd = mask(17, 17); poly(hd, [R(7, 0), R(0, -3.8), R(2.2, 0), R(0, 3.8)]);
    const hg = shade(hd, ['n', 'N', 'E'], { base: 1 });
    paste(g, hg);
    frames.push([rows(outline(g, 'O'))]);
    eye.push([Math.round(-10 * ca), Math.round(-10 * sa)]);
  }
  return { frames, eye };
}
// Rope: three 3 x 3 stamps. 0 = the dark edge, 1 and 2 = a light and a mid strand (see art/README.md).
export const rope = () => [['OOO', 'OOO', 'OOO'], ['...', '.D.', '...'], ['...', '.C.', '...']];

// ---------- Boarder, 14 x 13, faces right: 4 fighting frames, and 2 leaping ----------
const B = {
  ready: [
    '............',
    '...lPPp..N..',
    '..lPPPPp.N..',
    '.pPKKoK..N..',
    '...KKKK.EN..',
    '...SESs.N...',
    '..KESEsYY...',
    '..KSESsK....',
    '...wWwd.....',
    '...ww.wd....',
    '...dd.dd....',
  ],
  up: [
    '....E.......',
    '...NEPPp....',
    '..NlPPPPp...',
    '..YYKKoK....',
    '...KKKKK....',
    '....KSESs...',
    '....SESsK...',
    '....ESEs....',
    '....wWwd....',
    '...ww..wd...',
    '...dd..dd...',
  ],
  slash: [
    '............',
    '...lPPp.....',
    '..lPPPPp..EE',
    '.p.KKoK..E.E',
    '...KKKK....E',
    '...SESsKY.EN',
    '..KESEsKYEN.',
    '..KSESs.YN..',
    '...wWwdd....',
    '..ww...wd...',
    '..dd...dd...',
  ],
  low: [
    '............',
    '............',
    '....lPPp....',
    '..plPPPPp...',
    '...pKKoK....',
    '....KKKK....',
    '...SESsKK...',
    '..KESEs.KY..',
    '..KwWwd.YNN.',
    '..ww..wd..NN',
    '..dd..dd...E',
  ],
  leap: [
    '.........N..',
    '...lPPp..N..',
    '.plPPPPpN...',
    '.p.KKoK.Y...',
    '...KKKKKK...',
    '.K.SESsK....',
    '..KESEs.....',
    '...SESs.....',
    '..wWWwdwd...',
    '.ww....dd...',
    'dd..........',
  ],
  tuck: [
    '.........EN.',
    '...lPPp.N...',
    '.plPPPPpY...',
    'p..KKoKKK...',
    '...KKKK.....',
    '.KKSESs.....',
    '...ESEswwd..',
    '...SESWWwdd.',
    '...wWwd.....',
    '....dd......',
    '............',
  ],
};
export const boarder = () => [B.ready, B.up, B.slash, B.low].map(g => pad(g));
export const boarderLeap = () => [B.leap, B.tuck].map(g => pad(g));

// ---------- Flare in flight, 9 x 9: a white-hot star, spitting ----------
export const flare = () => [
  ['...f...', '..fuf..', '.fuFuf.', 'fuFEFuf', '.fuFuf.', '..fuf..', '...f...'],
  ['f.....f', '.fu.uf.', '.uFFFu.', '..FEF..', '.uFFFu.', '.fu.uf.', 'f.....f'],
  ['...R...', '..qfq..', '.qFFFq.', 'RfFEFfR', '.qFFFq.', '..qfq..', '...R...'],
].map(g => { const o = grid(9, 9); paste(o, g, 1, 1); return rows(o); });

// ---------- Burning patches: a ring of low flames with gaps, a few embers inside ----------
// Mostly clear, and drawn on the water layer, so foes sailing over stay readable.
export const PATCH_SIZES = [18, 22];
const FLAMES = [ // big, for the ring; the bottom row is its glow on the water
  ['..f..', '.fu..', '.fuf.', 'fuFuf', 'fFEFf', '.RfR.'],
  ['...f.', '..uf.', '.fuf.', 'fuFuf', 'fFEFf', '.RfR.'],
  ['.....', '..f..', '.fuf.', '.uFuf', 'fFEFf', '.RfR.'],
  ['.f...', '.f.f.', '.fuf.', 'fuFu.', 'fFEFf', '.RfR.'],
];
const EMBERS = [['.f.', 'fuf', '.R.'], ['f..', 'fu.', '.R.'], ['...', 'fuf', '.R.'], ['..f', '.uf', '.R.']]; // small, inside
function patchFrame(r, f, strength) {
  const S = 2 * r + 3, c = r + 1, g = grid(S, S), n = r === 18 ? 11 : 13, spots = [];
  // the edge of the slick, a thin broken line between the flames
  for (let k = 0; k < 160; k++) {
    const a = k / 160 * TAU, on = (k + f * 2) % 16 < 9 * strength;
    if (on) set(g, Math.round(c + Math.cos(a) * r * 0.95), Math.round(c + Math.sin(a) * r * 0.95), 'f');
  }
  for (let k = 0; k < n; k++) { const a = (k + 0.25) / n * TAU; spots.push([c + Math.cos(a) * (r - 2.5), c + Math.sin(a) * (r - 2), k, FLAMES]); }
  for (let k = 0; k < (r === 18 ? 4 : 6); k++) { const a = k * 2.4 + 0.7, q = r * (0.2 + 0.09 * k); spots.push([c + Math.cos(a) * q, c + Math.sin(a) * q, k + 40, EMBERS]); }
  spots.sort((a, b) => a[1] - b[1]);
  for (const [x, y, k, set4] of spots) {
    if (hash(k, 3, 8) > strength) continue;
    const small = strength < 0.5 ? EMBERS : set4, t = small[(f + k * 3) % 4];
    paste(g, t, Math.round(x) - (t[0].length >> 1), Math.max(0, Math.round(y) - t.length + 2));
  }
  return rows(g);
}
export const flarePatch = r => [0, 1, 2, 3].map(f => patchFrame(r, f, 1));
export const flarePatchOut = r => [0.62, 0.38, 0.18].map((s, f) => patchFrame(r, f, s));

// ---------- Storm Parrot's bolt, 21 x 60: blue-white with violet edges, forked; 4 frames ----------
// Anchored on the foe it strikes. The storm wall's own lightning is yellow.
export function stormBolt() {
  const W = 21, H = 60, main = [[12, 0], [8, 10], [13, 18], [7, 29], [12, 37], [10, 52]];
  const forks = [[[13, 18], [17, 24], [16, 30]], [[7, 29], [3, 35], [4, 41]]];
  const line = (g, pts, code, r) => { for (let i = 1; i < pts.length; i++) { const m = mask(W, H); stroke(m, ...pts[i - 1], ...pts[i], r); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x]) g[y][x] = code; } };
  const star = (g, r, a, b) => { for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4, l = k % 2 ? r * 0.55 : r; const m = mask(W, H); stroke(m, 10.5, 52.5, 10.5 + Math.cos(t) * l, 52.5 + Math.sin(t) * l * 0.75, 0.7); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x]) g[y][x] = Math.hypot(x - 10, y - 52) < r * 0.45 ? a : b; } };
  return [0, 1, 2, 3].map(f => {
    const g = grid(W, H);
    if (f < 2) {
      line(g, main, '2', f ? 2.4 : 2.9); for (const k of forks) line(g, k, '2', 1.5);
      line(g, main, 'l', f ? 1.4 : 1.9); for (const k of forks) line(g, k, 'l', 0.8);
      line(g, main, 'E', f ? 0.7 : 1.2);
      star(g, f ? 9.5 : 7, 'E', 'l');
    } else if (f === 2) { line(g, main, '2', 1.2); line(g, main, 'l', 0.6); star(g, 8, 'l', '3'); }
    else {
      for (let k = 0; k < 14; k++) { const y = 3 + k * 3.6, x = 10 + Math.sin(k * 2.3) * 3; set(g, Math.round(x), Math.round(y), k % 2 ? '3' : 'l'); }
      for (let k = 0; k < 6; k++) set(g, Math.round(10 + Math.cos(k) * 8), Math.round(52 + Math.sin(k) * 5), '3');
    }
    return rows(g);
  });
}

// ---------- Markers over a foe: slowed (two blue chevrons, pointing down) and stopped (an anchor) ----------
export const slowed = () => [
  pad(['l...l', 'Pl.lP', '.PlP.', 'l.P.l', 'Pl.lP', '.PlP.', '..P..']),
  pad(['E...E', 'lE.El', '.lEl.', 'l.l.l', 'Pl.lP', '.PlP.', '..P..']),
];
export const stopped = () => [
  pad(['...NN...', '..N..n..', '...Nn...', '.ENNnnn.', '...Nn...', 'N..Nn..n', 'NN.Nn.nn', '.NNNnnn.', '...nn...']),
  pad(['...EE...', '..E..N..', '...EN...', '.EEENNN.', '...EN...', 'E..EN..N', 'EE.EN.NN', '.EEENNN.', '...NN...']),
];

// ---------- Marker over Fort Barnacle while it is dazed (BOSS-14): three stars circling, 4 frames ----------
const STAR = ['...E...', '...E...', 'EEuuuYY', '.EuuuY.', '..uuY..', '.uu.YY.', '.u...Y.'], FAR = ['..u..', 'uuuYY', '.uYY.', '.u.Y.'];
export const dazed = () => [0, 1, 2, 3].map(f => {
  const g = grid(44, 18);
  const all = [0, 1, 2].map(k => { const a = (k / 3 + f / 12) * 2 * Math.PI; return [Math.round(21 + Math.cos(a) * 16), Math.round(8 + Math.sin(a) * 4), Math.sin(a) < -0.3]; });
  for (const [x, y, far] of all) { const m = far ? FAR : STAR; m.forEach((row, r) => [...row].forEach((c, q) => { if (c !== '.') g[y - (m.length >> 1) + r][x - (row.length >> 1) + q] = c; })); }
  const out = g.map(r => r.slice()); // an ink edge, so they read on any sea
  for (let y = 0; y < 18; y++) for (let x = 0; x < 44; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => g[y + c] && g[y + c][x + a] && g[y + c][x + a] !== '.')) out[y][x] = 'O';
  return out.map(r => r.join(''));
});

// ---------- Starfall's landing blast: a five-pointed star bursts, then a gold ring and sparks; 5 frames ----------
export function starBlast(r) {
  const S = 2 * r + 3, c = r + 1.5;
  const star = (R, turn) => { const m = mask(S, S), p = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + turn + k * Math.PI / 5, q = k % 2 ? R * 0.42 : R; p.push([c + Math.cos(a) * q, c + Math.sin(a) * q]); } return poly(m, p); };
  const put = (g, m, code) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (m[y][x]) g[y][x] = code; };
  return [0, 1, 2, 3, 4].map(f => {
    const g = grid(S, S);
    if (f === 0) { put(g, star(r * 0.62, 0), 'u'); put(g, star(r * 0.42, 0), 'E'); }
    if (f === 1) { put(g, star(r * 1.05, 0), 'Y'); put(g, star(r * 0.9, 0), 'u'); put(g, star(r * 0.66, 0), 'F'); put(g, star(r * 0.4, 0), 'E'); }
    if (f === 2) { put(g, star(r * 1.05, 0), 'Y'); put(g, star(r * 0.88, 0), 'u'); put(g, star(r * 0.66, 0), '.'); }
    if (f >= 2) {
      const R = [0, 0, 0.8, 0.97, 1.0][f] * r;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const d = Math.hypot(x + 0.5 - c, y + 0.5 - c), n = hash(x >> 1, y >> 1, f + 60);
        if (f < 4 && d <= R && d > R - (f === 2 ? 1.8 : 1.3) && n < (f === 2 ? 0.8 : 0.5) && g[y][x] === '.') g[y][x] = n < 0.3 ? 'F' : 'Y';
      }
      for (let k = 0; k < 10; k++) { // little four-point sparks thrown outward
        const a = k / 10 * TAU + 0.31, q = r * [0, 0, 0.6, 0.76, 0.88][f] * (k % 2 ? 1 : 0.72), x = Math.floor(c + Math.cos(a) * q), y = Math.floor(c + Math.sin(a) * q);
        if (f === 4 && k % 2) continue;
        set(g, x, y, f === 4 ? 'u' : 'E');
        if (f < 4) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(g, x + i, y + j, 'u');
      }
    }
    return rows(g);
  });
}

// ---------- Tide-Taker's whip blast, radius 28: the rope cracks round and drags a curl of sea with it; 6 frames ----------
export const WHIP_R = 28;
export function whipBlast(r = WHIP_R) {
  const S = 2 * r + 3, c = r + 1;
  return [0, 1, 2, 3, 4, 5].map(f => {
    const g = grid(S, S);
    const head = -2.4 + [0.9, 2.6, 4.4, 6.0, 6.6, 6.9][f], len = [1.2, 2.6, 3.9, 4.4, 5.2, 5.6][f]; // the lash's leading end, and how much is behind it
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x - c, dy = y - c, d = Math.hypot(dx, dy);
      let back = (head - Math.atan2(dy, dx)) % TAU; if (back < 0) back += TAU;
      if (back > len) continue;
      const t = back / len; // 0 at the leading end, 1 at the tail
      const R = r * (1 - 0.1 * t), thick = [6, 9, 9, 5.5, 3, 1.6][f] * (1 - t) ** 0.8 * Math.min(1, 0.15 + back * 2.2) + 0.6;
      const n = hash(x >> 1, y >> 1, f + 80), q = (R - d) / thick;
      if (q < 0 || q > 1) continue;
      if (f >= 4) { if (n < (f === 4 ? 0.5 : 0.3)) g[y][x] = n < 0.15 ? 'E' : 'L'; continue; }
      g[y][x] = q < 0.22 ? 'E' : q < 0.5 ? 'L' : n < 0.62 ? 'A' : 'L';
    }
    if (f < 4) { // the rope itself, a sandy line spiralling in from the leading end
      const N = 90;
      for (let pass = 0; pass < 2; pass++) for (let k = 0; k < N; k++) {
        const u = k / N, a = head - u * [1.4, 2.6, 3.4, 3.6][f], q = r * (0.93 - 0.72 * u ** 1.25) * [0.75, 1, 1, 1][f];
        const x = Math.round(c + Math.cos(a) * q), y = Math.round(c + Math.sin(a) * q);
        if (!pass) { for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(g, x + i, y + j, 'O'); }
        else set(g, x, y, (k >> 2) % 2 ? 'D' : 'C');
      }
    }
    if (f >= 1 && f < 5) for (let k = 0; k < 8; k++) { // drops flung off
      const a = head - k * 0.55, q = r * (0.6 + 0.05 * f + (k % 3) * 0.1);
      const x = Math.round(c + Math.cos(a) * q), y = Math.round(c + Math.sin(a) * q); if (get(g, x, y) === '.') { set(g, x, y, 'E'); set(g, x, y + 1, 'L'); }
    }
    return rows(g);
  });
}
