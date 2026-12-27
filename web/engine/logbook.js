// The Captain's Log (LOG rules). Pure. In the save, once a run is banked, `log` is { foes: { type: sunk },
// have: [itemId] (weapons, final forms, crew and cursed items sailed with), ships: { hullId: { runs, leg,
// whirls, wins, storm } }, best: [run], open: [run] } (the Open Sea's own best runs, OSEA-12). The numbers are in web/data/logbook.js.
const plain = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const count = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
const counts = v => Object.fromEntries(Object.entries(plain(v)).map(([k, n]) => [k, count(n)]).filter(([, n]) => n));
const SHIP = ['runs', 'leg', 'whirls', 'wins', 'storm'], RUN = ['storm', 'leg', 'gold', 'sec', 'level', 'sunk'];

// LOG-5: a win before a loss, then the higher Storm level, the further leg, the more gold and the shorter time.
const better = (a, b) => (b.win - a.win) || b.storm - a.storm || b.leg - a.leg || b.gold - a.gold || a.sec - b.sec;
// OSEA-12: on the Open Sea, a win, then the higher Storm level, then who lasted longest, then the gold.
const lasted = (a, b) => (b.win - a.win) || b.storm - a.storm || b.sec - a.sec || b.gold - a.gold;
const cleanRun = r => { const o = plain(r); return { win: o.win ? 1 : 0, ...Object.fromEntries(RUN.map(k => [k, count(o[k])])), hull: String(o.hull || ''), captain: String(o.captain || ''), day: /^\d{4}-\d\d-\d\d$/.test(o.day) ? o.day : '' }; };
export function cleanLog(data, v) {
  const o = plain(v), open = (Array.isArray(o.open) ? o.open : []).map(cleanRun).filter(r => r.leg).sort(lasted).slice(0, data.logbook.bestRuns);
  return {
    foes: counts(o.foes), have: [...new Set((Array.isArray(o.have) ? o.have : []).filter(id => typeof id === 'string'))],
    ships: Object.fromEntries(Object.entries(plain(o.ships)).map(([id, s]) => [id, { ...counts(s), ...Object.fromEntries(SHIP.map(k => [k, count(plain(s)[k])])) }])),
    best: (Array.isArray(o.best) ? o.best : []).map(cleanRun).filter(r => r.leg).sort(better).slice(0, data.logbook.bestRuns),
    ...(open.length ? { open } : {}), // a save from before the Open Sea stays as it was
  };
}
// One finished run into the log. `r` is what results() gave; `day` (YYYY-MM-DD) comes from the phone's clock.
export function addToLog(data, v, r, day = '') {
  const log = cleanLog(data, v), was = log.ships[r.hull] || Object.fromEntries(SHIP.map(k => [k, 0]));
  for (const [id, n] of Object.entries(counts(r.sunkBy))) log.foes[id] = (log.foes[id] || 0) + n;
  log.have = [...new Set([...log.have, ...(r.aboard || [])])];
  if (r.hull) log.ships[r.hull] = { ...was, runs: was.runs + 1, leg: Math.max(was.leg, count(r.leg)), whirls: was.whirls + count(r.whirlsWon), wins: was.wins + (r.win ? 1 : 0), storm: Math.max(was.storm, r.win ? count(r.storm) : 0) };
  const list = r.openSea ? 'open' : 'best';
  return cleanLog(data, { ...log, [list]: [...(log[list] || []), { win: r.win, storm: r.storm, leg: r.leg, gold: r.goldAtSea, sec: r.openSea ? r.lastedSec : r.timeAtSeaSec, level: r.level, sunk: r.foesSunk, hull: r.hull, captain: r.captain, day }] });
}
// LOG-4: a ship's stars, each { words, got }. The minutes are the badge's own (BDG-1).
export function shipStars(data, save, hull) {
  const s = cleanLog(data, save.log).ships[hull] || {}, minutes = count(plain(save.sailed)[hull]) / 60;
  return data.logbook.stars.map(({ key, count: need, words }) => ({ words, got: (key === 'minutes' ? minutes : s[key] || 0) >= need }));
}
