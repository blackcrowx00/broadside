// Upgrade tiers (RAR rules) and cursed items (CURSE rules). Pure: the tiers come from a stream of their
// own, "rarity" (the Wheel's from the tavern's), so nothing else a seed gives changes.
import { rand, pickWeighted } from './rng.js';

const legLasts = (d, leg) => { const v = d.leg.durationSec; return Array.isArray(v) ? v[Math.min(leg, v.length) - 1] : v; };
// RAR-2: how far into a run the ship is, in seconds of its legs (the arena and the port don't count).
export function runSec(s) {
  let t = s.legTick / s.data.sim.tickHz;
  for (let l = 1; l < s.leg; l++) t += legLasts(s.data, l);
  return t;
}

// RAR-7: an upgrade whose only gift can't be shared out (Lucky Doubloon's reroll) is always Rope.
const tierless = (d, item) => (item.kind === 'newCrew' || item.kind === 'crewLevel') && !!d.crew[item.id].rerollsPerLevel;

// The item with its tier. Rope is tier 0 and isn't written on the item.
export function withTier(s, item, rng, chest = false) {
  const r = s.data.rarity, now = runSec(s), open = {};
  (chest ? r.chestWeights : r.weights).forEach((w, t) => { if (w > 0 && (chest || now >= r.fromSec[t])) open[t] = w; });
  if (tierless(s.data, item) || Object.keys(open).length < 2) return item;
  const tier = Number(pickWeighted(rng, open));
  return tier ? { ...item, tier } : item;
}
export const tierOf = item => (item && item.tier) || 0;

// CURSE-1 to CURSE-4: the cursed items that could be offered now.
export function curseIds(s) {
  const c = s.data.curses, held = s.curses, bent = held.some(id => c.items[id].rule);
  if (held.length >= c.max) return [];
  return Object.keys(c.items).filter(id => !held.includes(id) && !s.banished.includes(id) && !(bent && c.items[id].rule));
}
// CURSE-1: now and then the last card is a cursed item.
export function maybeCurse(s, cards) {
  const c = s.data.curses, r = s.rng.rarity;
  if (runSec(s) < c.fromSec) return;
  const ids = curseIds(s); // drawn even with none left, so what is held doesn't move the stream
  const hit = rand(r) * 100 < c.chancePct, roll = rand(r);
  if (hit && ids.length) cards[cards.length - 1] = { kind: 'cursed', id: ids[Math.floor(roll * ids.length)] };
}
