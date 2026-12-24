// Captain levels (CPT rules). Pure: the save holds one number, the XP earned so far; the level, the
// rank and what is open all come from it. The numbers are in web/data/captain.js.
const whole = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.min(Number.MAX_SAFE_INTEGER, Math.floor(Number(v))) : 0);
export const cleanXp = v => (typeof v === 'number' || typeof v === 'string' ? whole(v) : 0);
export const topRank = data => data.captain.levels.length;

// CPT-2: what it costs to reach level L from the one before (level 1 is where everyone starts).
export const costOf = (data, L) => (L <= 1 ? 0 : L === 2 ? data.captain.firstCost : data.captain.costBase + data.captain.costStep * (L - 3));

// CPT-1: what a finished run earns, line by line, from the engine's results(). A lost or quit run counts too.
export function runXp(data, r) {
  const c = data.captain, lines = [
    { id: 'minutes', n: Math.floor(r.timeAtSeaSec / 60), each: c.xpPerMinute },
    { id: 'legs', n: r.legsDone, each: c.xpPerLeg },
    { id: 'whirls', n: r.whirlsWon, each: c.xpPerWhirl },
    { id: 'win', n: r.win ? 1 : 0, each: c.xpForWin },
  ].map(l => ({ ...l, xp: l.n * l.each }));
  return { lines, xp: lines.reduce((a, l) => a + l.xp, 0) };
}

// Where this much XP stands: the level, its rank, and the XP into the next one (`need` 0 at the top, CPT-6).
export function standing(data, xp) {
  let level = 1, left = cleanXp(xp);
  while (level < topRank(data) && left >= costOf(data, level + 1)) { level++; left -= costOf(data, level); }
  const top = level === topRank(data);
  return { level, rank: data.captain.levels[level - 1].rank, into: top ? 0 : left, need: top ? 0 : costOf(data, level + 1), top };
}
export const levelAt = (data, xp) => standing(data, xp).level;

// CPT-4: the level a ship opens at. One the list doesn't name is open from the start.
export const opensAt = (data, hull) => Math.max(1, data.captain.levels.findIndex(l => l.hull === hull) + 1);
export const isOpen = (data, xp, hull) => levelAt(data, xp) >= opensAt(data, hull);
// The same for a Shipyard upgrade (META-3).
export const yardOpensAt = (data, id) => Math.max(1, data.captain.levels.findIndex(l => l.yard && l.yard.includes(id)) + 1);
// The same for a part of the game: 'bounty' (BNTY-1), 'caves' (CAVE-20), 'fittings' (FIT-1) or 'wild' (WILD-1).
export const featureOpensAt = (data, id) => Math.max(1, data.captain.levels.findIndex(l => [].concat(l.feature || []).includes(id)) + 1);
// WHIRL-10, CPT-4: the whirlpool bosses this captain can't meet yet (a boss's `feature` is a level's prize).
export const lockedBosses = (data, xp) => Object.keys(data.whirlBosses).filter(id => data.whirlBosses[id].feature && !featureOpen(data, xp, data.whirlBosses[id].feature));
export const featureOpen = (data, xp, id) => levelAt(data, xp) >= featureOpensAt(data, id);
// The XP that reaches the top level (TEST-7).
export const topXp = data => data.captain.levels.reduce((sum, _, k) => sum + costOf(data, k + 1), 0);

// CPT-5: a level's prize can be had once it is built: a ship in the game's data, or anything not marked `soon`.
const built = (data, l) => (l.hull ? Object.hasOwn(data.hulls, l.hull) : !l.soon);

// CPT-7: the Voyage log, a row a level. `state` is 'open', 'next', 'locked', or 'soon' (reached, not built yet).
export function voyageLog(data, xp) {
  const at = levelAt(data, xp);
  return data.captain.levels.map((l, k) => ({
    level: k + 1, rank: l.rank, opens: l.opens, hull: l.hull || null, built: built(data, l), rankOnly: !!l.rankOnly, here: k + 1 === at,
    state: k + 1 > at ? (k === at ? 'next' : 'locked') : built(data, l) ? 'open' : 'soon',
  }));
}

// The levels gained going from one amount of XP to a larger one, for the results screen.
export const gained = (data, before, after) => voyageLog(data, after).slice(levelAt(data, before), levelAt(data, after));
