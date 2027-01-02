// The Captain's Log (LOG rules). Pure. In the save, once a run is banked, `log` is { foes: { type: sunk },
// have: [itemId] (weapons, final forms, crew and cursed items sailed with), ships: { hullId: { runs, leg,
// whirls, wins, storm } }, best: [run] }. Beside `log`, the Open Sea's own best runs (OSEA-12): `seaRuns: [run]`, each with its strength, and
// `openRuns: [run]`, those without one, from before 1.4.43. The numbers are in web/data/logbook.js.
import { strengthRank } from './opensea.js';
const plain = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const count = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
const counts = v => Object.fromEntries(Object.entries(plain(v)).map(([k, n]) => [k, count(n)]).filter(([, n]) => n));
const SHIP = ['runs', 'leg', 'whirls', 'wins', 'storm'], RUN = ['storm', 'leg', 'gold', 'sec', 'level', 'sunk'];

// LOG-5: a win before a loss, then the higher Storm level, the further leg, the more gold and the shorter time.
const better = (a, b) => (b.win - a.win) || b.storm - a.storm || b.leg - a.leg || b.gold - a.gold || a.sec - b.sec;
// OSEA-12: on the Open Sea, a win, then the harder strength (a run without one after all of them), the higher Storm level, then who lasted longest, then the gold.
const lasted = data => (a, b) => (b.win - a.win) || strengthRank(data, b.strength) - strengthRank(data, a.strength) || b.storm - a.storm || b.sec - a.sec || b.gold - a.gold;
const cleanRun = r => { const o = plain(r); return { win: o.win ? 1 : 0, ...Object.fromEntries(RUN.map(k => [k, count(o[k])])), hull: String(o.hull || ''), captain: String(o.captain || ''), day: /^\d{4}-\d\d-\d\d$/.test(o.day) ? o.day : '', ...(o.strength && typeof o.strength === 'string' ? { strength: o.strength } : {}) }; };
// OSEA-12: keys of their own in the save, because an older game keeps whole keys it doesn't know but drops what is new inside one it does:
// before 1.4.13 inside `log`, and before 1.4.43 a run's strength inside `openRuns`.
export const cleanOpenRuns = (data, v) => (Array.isArray(v) ? v : []).map(cleanRun).filter(r => r.leg).sort(lasted(data)).slice(0, data.logbook.bestRuns);
export const allOpenRuns = (data, save) => cleanOpenRuns(data, [save.seaRuns, save.openRuns].flatMap(v => (Array.isArray(v) ? v : []))); // the page's list
const entry = (r, sec, day) => ({ win: r.win, storm: r.storm, leg: r.leg, gold: r.goldAtSea, sec, level: r.level, sunk: r.foesSunk, hull: r.hull, captain: r.captain, day, strength: r.strength });
export const addOpenRun = (data, v, r, day = '') => cleanOpenRuns(data, [...cleanOpenRuns(data, v), entry(r, r.lastedSec, day)]);
export function cleanLog(data, v) {
  const o = plain(v);
  return {
    foes: counts(o.foes), have: [...new Set((Array.isArray(o.have) ? o.have : []).filter(id => typeof id === 'string'))],
    ships: Object.fromEntries(Object.entries(plain(o.ships)).map(([id, s]) => [id, { ...counts(s), ...Object.fromEntries(SHIP.map(k => [k, count(plain(s)[k])])) }])),
    best: (Array.isArray(o.best) ? o.best : []).map(cleanRun).filter(r => r.leg).sort(better).slice(0, data.logbook.bestRuns),
  };
}
// One finished run into the log. `r` is what results() gave; `day` (YYYY-MM-DD) comes from the phone's clock.
export function addToLog(data, v, r, day = '') {
  const log = cleanLog(data, v), was = log.ships[r.hull] || Object.fromEntries(SHIP.map(k => [k, 0]));
  for (const [id, n] of Object.entries(counts(r.sunkBy))) log.foes[id] = (log.foes[id] || 0) + n;
  log.have = [...new Set([...log.have, ...(r.aboard || [])])];
  if (r.hull) log.ships[r.hull] = { ...was, runs: was.runs + 1, leg: Math.max(was.leg, count(r.leg)), whirls: was.whirls + count(r.whirlsWon), wins: was.wins + (r.win ? 1 : 0), storm: Math.max(was.storm, r.win ? count(r.storm) : 0) };
  return r.openSea ? log : cleanLog(data, { ...log, best: [...log.best, entry(r, r.timeAtSeaSec, day)] });
}
// LOG-4: a ship's stars, each { words, got }. The minutes are the badge's own (BDG-1).
export function shipStars(data, save, hull) {
  const s = cleanLog(data, save.log).ships[hull] || {}, minutes = count(plain(save.sailed)[hull]) / 60;
  return data.logbook.stars.map(({ key, count: need, words }) => ({ words, got: (key === 'minutes' ? minutes : s[key] || 0) >= need }));
}
