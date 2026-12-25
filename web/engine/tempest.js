// The Storm level dial (DIAL rules). Pure. A run at level n gets its own copy of the game data with the first
// n steps' changes in it, so nothing else in the engine has to know. The numbers are in web/data/tempest.js.
const count = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
export const topStorm = data => data.tempest.steps.length;
export const cleanStorm = (data, v) => Math.min(topStorm(data), count(v));

// DIAL-2: the highest level that is open: 0 until the first win, then one above the highest one won at.
export const stormOpen = (data, bank) => (count(bank.bossWins) ? Math.min(topStorm(data), cleanStorm(data, bank.stormWon) + 1) : 0);
export const pickedStorm = (data, bank) => Math.min(stormOpen(data, bank), cleanStorm(data, bank.storm));
export function pickStorm(data, bank, n) {
  if (!Number.isInteger(n) || n < 0 || n > topStorm(data)) return { error: 'unknown' };
  if (n > stormOpen(data, bank)) return { error: 'locked' };
  return { bank: { ...bank, storm: n } };
}

const change = (node, path, f) => {
  const [k, ...rest] = path;
  for (const key of k === '*' ? Object.keys(node) : [k]) {
    if (rest.length) { if (node[key] && typeof node[key] === 'object') change(node[key], rest, f); continue; }
    if (Array.isArray(node[key])) node[key] = node[key].map(f); else if (typeof node[key] === 'number') node[key] = f(node[key]);
  }
};
// DIAL-1: the game data at a Storm level. Level 0 is the data itself.
export function stormData(data, level) {
  const n = cleanStorm(data, level);
  if (!n) return data;
  const d = structuredClone(data);
  for (const s of d.tempest.steps.slice(0, n)) {
    for (const [path, m] of Object.entries(s.mult || {})) change(d, path.split('.'), v => v * m);
    for (const [path, a] of Object.entries(s.add || {})) change(d, path.split('.'), v => Math.max(0, v + a));
    if (s.eliteAtSec) for (let leg = 1; leg <= d.run.legs; leg++) { const w = d.waves[`leg${leg}`]; w.elitesAtSec = [...(w.elitesAtSec || []), s.eliteAtSec].sort((a, b) => a - b); }
  }
  return d;
}
export const stormHitPct = (data, level) => data.tempest.steps.slice(0, cleanStorm(data, level)).reduce((sum, s) => sum + (s.hitPct || 0), 0);
// DIAL-3: the doubloons a run pays, with the level's part added.
export const stormPay = (data, level, doubloons) => Math.floor(doubloons * (100 + data.tempest.doubloonPct * cleanStorm(data, level)) / 100);
