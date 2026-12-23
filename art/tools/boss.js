// Boss: Fort Barnacle, 56 x 56, 4 frames, in three looks: whole, cracked, and broken open (BOSS-19).
// Pass 2 redraw: one creature, not a tower on a crab. The hermit crab's shell
// IS the fort: a spiral of stonework whorls that winds up to a little
// watchtower, with battlements along its ridge and cannons in its sides. The
// crab fills the shell's mouth. Every part is sculpted in one space with one
// light (top left), one depth test and one outline (see sculpt.js).
import { ell, tube, chain, sculpt, finish, lightCode } from './sculpt.js';
import { set, get, rows } from './pix.js';

const STONE = ['m', 'M', 'n', 'N'];
const RED = ['r', 'r', 'R', 'R', 'q'];
const IRON = ['O', 'm', 'M'];
const WL = 52; // waterline row

// stone painted with courses that spiral round the shell, and staggered joints
function masonry(cx, cy) {
  return (x, y, hit) => {
    const base = lightCode(hit.n, STONE);
    const k = STONE.indexOf(base);
    const s = y - cy + (x - cx) * 0.22;
    const course = Math.floor(s / 3);
    const mortar = ((s % 3) + 3) % 3 < 1;
    const joint = ((x + (course & 1) * 2) % 5) === 0;
    if (hit.w < 0.3) return base; // keep the rim clean
    if (mortar || joint) return STONE[Math.max(0, k - 1)];
    return base;
  };
}

function shellParts(bob, stage) {
  const P = [];
  const Y = bob;
  // the whorls, biggest at the front, winding up and back to the left
  const W0 = { c: [28, 37.5 + Y, 0], r: [18, 13.5, 13] };
  const W1 = { c: [21, 26 + Y, -3], r: [13, 9.5, 9] };
  const W2 = { c: [16.5, 16.5 + Y, -6], r: [8, 6.5, 6] };
  P.push(ell('w2', W2.c, W2.r, STONE, { paint: masonry(24, 30 + Y) }));
  P.push(ell('w1', W1.c, W1.r, STONE, { paint: masonry(24, 30 + Y) }));
  // the mouth of the shell: a dark opening with a lit lip, facing us
  const MX = 30, MY = 42.5 + Y, MRX = 11, MRY = 7.5;
  P.push(ell('w0', W0.c, W0.r, STONE, {
    paint: (x, y, hit) => {
      const dx = (x + 0.5 - MX) / MRX, dy = (y + 0.5 - MY) / MRY, q = dx * dx + dy * dy;
      if (q < 0.74) return q < 0.5 ? 'O' : 'o';
      if (q < 1.0) return dx + dy < -0.2 ? 'N' : 'M'; // the lip: lit on its top left
      return masonry(24, 30 + Y)(x, y, hit);
    },
  }));
  // the watchtower at the tip of the spiral (it falls at the last stage, BOSS-19)
  if (stage < 2) {
  P.push(tube('tower', [15, 13 + Y, -2], [15, 6 + Y, -2], 3.4, 3.2, STONE, { paint: masonry(15, 10 + Y) }));
  P.push(ell('towertop', [15, 6 + Y, -2], [3.2, 1.3, 1], ['M', 'm'], { bias: 2 }));
  for (const mx of [12.5, 15, 17.5]) P.push(tube('merlon', [mx, 6 + Y, 0], [mx, 4 + Y, 0], 0.9, 0.9, STONE, { bias: 0.5 }));
  }
  // battlements along the ridge of the big whorl
  for (const mx of [[26, 31, 36, 41], [26, 31, 41], [31]][stage]) {
    const top = W0.c[1] - W0.r[1] * Math.sqrt(Math.max(0, 1 - ((mx - W0.c[0]) / W0.r[0]) ** 2));
    P.push(tube('merlon', [mx, top + 2.4, 6], [mx, top - 1.4, 6], 1.5, 1.4, STONE));
  }
  // cannons in the shell's flank and in the second whorl
  P.push(tube('gun', [14, 39 + Y, 9], [7, 41 + Y, 12], 1.6, 1.5, IRON));
  P.push(tube('gun', [15, 27 + Y, 6], [9, 29 + Y, 8], 1.3, 1.2, IRON));
  P.push(tube('gun', [38, 31 + Y, 9], [43, 33 + Y, 12], 1.3, 1.2, IRON));
  return { P };
}

function crabParts(pose, bob) {
  const P = [];
  const Y = bob;
  // the body fills the shell's mouth
  P.push(ell('body', [30, 45 + Y, 12], [8, 5, 5], RED, { lift: -0.08 }));
  // eyes on stalks
  const look = pose.look;
  for (const [sx, tx] of [[28, 27], [32, 33.5]]) {
    P.push(tube('stalk', [sx, 42 + Y, 15], [tx + look, 36 + Y + pose.eyeUp, 16], 1.3, 1.1, RED));
    const ex = tx + look, ey = 35 + Y + pose.eyeUp;
    // dark crab eyes with a glint, so they stand out on the pale stone
    P.push(ell('eye', [ex, ey, 17], [2.1, 2.1, 1.6], ['O'], {
      paint: (x, y) => (x === Math.floor(ex - 0.6 + look * 0.6) && y === Math.floor(ey - 0.6)) ? 'E' : 'O',
    }));
  }
  // walking legs reaching down into the water
  const lg = pose.legs;
  P.push(...chain('leg', [[23, 47 + Y, 9], [15 - lg, 48 + Y, 8], [11 - lg, WL + 1, 7]], 1.7, 1.0, RED));
  P.push(...chain('leg', [[25, 49 + Y, 10], [20 - lg, 51 + Y, 9], [18 - lg, WL + 1, 8]], 1.5, 1.0, RED));
  P.push(...chain('leg', [[37, 47 + Y, 9], [45 + lg, 48 + Y, 8], [49 + lg, WL + 1, 7]], 1.7, 1.0, RED));
  P.push(...chain('leg', [[35, 49 + Y, 10], [40 + lg, 51 + Y, 9], [42 + lg, WL + 1, 8]], 1.5, 1.0, RED));
  // the big claw on the right, the small one on the left
  const B = pose.big, S = pose.small;
  P.push(tube('arm', [34, 46 + Y, 13], [B.x - 1, B.y + 3, 15], 2.4, 2.2, RED));
  P.push(ell('claw', [B.x, B.y, 16], [5.2, 4.6, 5], RED));
  P.push(tube('claw', [B.x + 2.0, B.y - 3, 17], [B.x + 5 + B.open, B.y - 10, 16], 2.2, 0.9, RED));
  P.push(tube('claw', [B.x - 2.4, B.y - 2.6, 17], [B.x - 4.4, B.y - 8, 16], 1.8, 0.8, RED));
  P.push(tube('arm', [26, 46 + Y, 13], [S.x + 1, S.y + 2.5, 15], 2.0, 1.8, RED));
  P.push(ell('claw2', [S.x, S.y, 16], [4.2, 3.4, 4], RED));
  P.push(tube('claw2', [S.x - 1.6, S.y - 2.4, 17], [S.x - 4 - S.open, S.y - 7.6, 16], 1.7, 0.8, RED));
  P.push(tube('claw2', [S.x + 2.0, S.y - 2.0, 17], [S.x + 3.2, S.y - 6.2, 16], 1.4, 0.7, RED));
  return P;
}

const POSES = [
  { bob: 0, look: 0, eyeUp: 0, legs: 0, big: { x: 39, y: 42, open: 0 }, small: { x: 21, y: 44, open: 0 } },
  { bob: -1, look: 0, eyeUp: -1, legs: 1, big: { x: 40, y: 38, open: 2.2 }, small: { x: 20, y: 41, open: 1.6 } },
  { bob: -1, look: 1, eyeUp: 0, legs: 0, big: { x: 40, y: 40, open: 0.6 }, small: { x: 21, y: 43, open: 0 } },
  { bob: 0, look: -1, eyeUp: 0, legs: 1, big: { x: 39, y: 41, open: 1.2 }, small: { x: 21, y: 44, open: 0.6 } },
];

// Cracks by stage: each a line of points down the stone; at the last one a fire shows through them.
const CRACKS = [[[34, 26], [32, 28], [34, 30], [31, 33]], [[14, 22], [17, 24], [15, 27], [18, 30]], [[43, 32], [40, 34], [42, 37], [39, 40]], [[20, 32], [17, 35], [20, 37], [16, 41]], [[13, 14], [16, 16], [14, 18], [17, 20]], [[27, 27], [25, 30], [28, 32]]];

export function boss(stage = 0) {
  return POSES.map((pose, f) => {
    const { P } = shellParts(pose.bob, stage);
    P.push(...crabParts(pose, pose.bob));
    const S = sculpt(56, 56, P, { water: WL });
    const g = finish(S, { lines: { w0: 'm', w1: 'm', w2: 'm', tower: 'm', merlon: 'm', body: 'r', claw: 'r', claw2: 'r', arm: 'r', leg: 'r', stalk: 'r' }, gap: 1.2, noLine: ['towertop'] });
    const Y = pose.bob;
    // the flag on the watchtower: the pole, then a pennant that flaps
    const flap = f % 2;
    if (stage < 2) {
    for (let y = 0; y <= 3 + Y; y++) set(g, 15, y, 'd');
    for (const [x, y] of [[16, 0], [17, 0], [18, 0], [19, flap], [16, 1], [17, 1], [18, 1], [19, 1 + flap], [20, 1 + flap], [16, 2], [17, 2]]) set(g, x, y, 'R');
    set(g, 16, 0, 'q'); set(g, 17, 0, 'q');
    }
    // arrow slits in the stone
    for (const [x, y] of [[15, 9], [15, 10], [23, 20], [23, 21], [12, 33], [12, 34]]) set(g, x, y + Y, 'O');
    // barnacles on the stone and on the claws: one cluster shape, light on the top left
    const barn = (x, y) => { if (get(g, x, y) === '.' || get(g, x, y) === 'O') return; set(g, x, y, 'E'); set(g, x + 1, y, 'N'); set(g, x, y + 1, 'N'); set(g, x + 1, y + 1, 'm'); };
    for (const [x, y] of [[11, 44], [19, 33], [42, 31], [12, 25], [19, 18], [33, 22], [8, 29]]) barn(x, y + Y);
    barn(Math.round(pose.big.x) - 2, Math.round(pose.big.y) - 3);
    barn(Math.round(pose.small.x) + 1, Math.round(pose.small.y) - 2);
    // red coral growing on the stone, the same red as the crab
    for (const [x, y] of [[9, 37], [10, 36], [10, 38], [25, 24], [26, 23], [44, 34], [45, 35], [20, 13]]) if (!'.O'.includes(get(g, x, y + Y))) set(g, x, y + Y, y % 2 ? 'R' : 'q');
    // seaweed hanging from the battlements, down the stone and over the big claw
    const weed = [[19, 13, 9], [12, 27, 9], [43, 30, 6], [25, 23, 5]];
    for (const [x, y0, len] of weed) for (let i = 0; i < len; i++) {
      const xx = x + ((((i + f) >> 1) & 1) ? 1 : 0), yy = y0 + i + Y;
      const here = get(g, xx, yy);
      if (here === '.' || here === 'O' || here === 'o') continue;
      set(g, xx, yy, i < 2 ? 'V' : i < len - 2 ? 'v' : 'G');
    }
    for (const line of CRACKS.slice(0, [0, 3, 6][stage])) for (let k = 1; k < line.length; k++) {
      const [x0, y0] = line[k - 1], [x1, y1] = line[k], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let j = 0; j <= n; j++) {
        const x = Math.round(x0 + (x1 - x0) * j / n), y = Math.round(y0 + (y1 - y0) * j / n) + Y;
        if (!'mMnNEVvG'.includes(get(g, x, y)) || get(g, x, y) === '.') continue;
        set(g, x, y, stage < 2 ? 'O' : (j + k + f) % 3 ? 'f' : 'F');
        if ('mMnN'.includes(get(g, x + 1, y))) set(g, x + 1, y, 'O');
        if ('mMnN'.includes(get(g, x - 1, y))) set(g, x - 1, y, stage < 2 ? 'E' : 'O'); // a lit edge, so the crack stands out
      }
    }
    // foam where the boss meets the sea
    for (let x = 0; x < 56; x++) if (get(g, x, WL) === '.' && get(g, x, WL - 1) !== '.') set(g, x, WL, (x + f) % 3 ? 'L' : 'a');
    for (const [x, y] of [[[3, 52], [54, 53]], [[2, 53], [55, 52]], [[4, 53], [53, 52]], [[3, 52], [54, 52]]][f]) set(g, x, y, 'L');
    return rows(g);
  });
}
