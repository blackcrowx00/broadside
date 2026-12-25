// The mast flags a ship's badge earns (BDG rules), 8 x 5 cloths, and the captain levels' three (CPT-9),
// the admiral's larger and the legend's the largest. All outlined, waving in 3 frames.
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
  anchor: ['444EE444', '444EE444', 'E4EEEE4E', 'EE4EE4EE', '4EEEEEE4'],
  admiral: ['uuuuuuuuuuuu', 'uRRRRYRRRR..', 'uRRRYYYRRR..', 'uRYYYFYYY...', 'uRRRYYYRRR..', 'uRRRYRYRRR..', 'uuuuuuuuuuuu'],
  legend: ['yYYYYYYYYYYYYY', 'YmmmYmYmYmmmm.', 'YmmmYYYYYmmm..', 'YmmmEEEEEmm...', 'YmmmEREREmm...', 'YmmmEEEEEmmm..', 'YmmmmEmEmmmmm.', 'yYYYYYYYYYYYYY'],
  // Salvage Hauls (HAUL rules).
  fish: ['44444444', '4444yY44', 'Y4yYYEY4', 'yYYYYYYY', 'Y4yYYYY4'],
  heart: ['mrrmmrrm', 'rRRrrRRr', 'mrRRRRrm', 'mmrRRrmm', 'mmmrrmmm'],
  moon: ['444YY444', '44YF44E4', '44YF4444', '44YF44E4', '444YY444'],
  cat: ['mEmmmmEm', 'mEEEEEEm', 'mEGEEGEm', 'mEEEEEEm', 'mmEEEEmm'],
  wisp: ['44444444', '444ee444', '44eEEe44', '444eeZ44', '4444Z444'],
};
export function flag(name) {
  const { w: W, h: H } = flagSize(name);
  return [0, 1, 2].map(f => {
    const g = Array.from({ length: H }, () => Array(W).fill('.'));
    CLOTHS[name].forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== '.') g[y + 2 + (x < 2 ? 0 : Math.round(0.8 * Math.sin(x / CLOTHS[name][0].length * 2 * Math.PI - f * 2 * Math.PI / 3)))][x + 1] = c;
    }));
    const out = g.map(r => r.slice());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (g[y + b]?.[x + a] ?? '.') !== '.')) out[y][x] = 'O';
    return out.map(r => r.join(''));
  });
}
export const FLAGS = Object.keys(CLOTHS);
export const flagSize = name => ({ w: CLOTHS[name][0].length + 2, h: CLOTHS[name].length + 4, anchor: [0, 1], fps: 6 });
