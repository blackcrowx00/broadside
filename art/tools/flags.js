// The mast flags a ship's badge earns (BDG rules): 8 x 5 cloths, outlined, waving in 3 frames.
// They fly to the right; the game mirrors them to fly to the left. Column 0 is at the mast.
const CLOTHS = {
  skull: ['mmmmmmmm', 'mmEEEmmm', 'mmEmEmmm', 'mmEEEmmm', 'mmmEmmmm'],
  patchwork: ['SSSSSrrS', 'SyySSrrS', 'SyySSSSS', 'SSSSvvSS', 'SrSSvvSS'],
  swords: ['mEmmmmEm', 'mmEmmEmm', 'mmmEEmmm', 'myEmmEym', 'mymmmmym'],
  cross: ['PPPYYPPP', 'PPPYYPPP', 'YYYYYYYY', 'PPPYYPPP', 'PPPYYPPP'],
  bars: ['RRRRRRRR', 'EEEEEEE.', 'RRRRRR..', 'EEEEEEE.', 'RRRRRRRR'],
  fireball: ['444ff444', '44fFFf44', '4fFEEFf4', '44fFFf44', '444ff444'],
  scales: ['GvGvGvGv', 'vGvYYGvG', 'GvYYYYGv', 'vGvYYGvG', 'GvGvGvGv'],
  crown: ['RRRRRRRR', 'RYRYYRYR', 'RYYYYYYR', 'RyyyyyyR', 'RRRRRRRR'],
  wisp: ['44444444', '444ee444', '44eEEe44', '444eeZ44', '4444Z444'],
};
const W = 10, H = 9;
export function flag(name) {
  return [0, 1, 2].map(f => {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    CLOTHS[name].forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== '.') g[y + 2 + (x < 2 ? 0 : Math.round(0.8 * Math.sin(x / 8 * 2 * Math.PI - f * 2 * Math.PI / 3)))][x + 1] = c;
    }));
    const out = g.map(r => r.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (g[y + b]?.[x + a] ?? '.') !== '.')) out[y][x] = 'O';
    return out.map(r => r.join(''));
  });
}
export const FLAGS = Object.keys(CLOTHS), FLAG_SIZE = { w: W, h: H, anchor: [0, 1], fps: 6 };
