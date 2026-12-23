// The Shipyard (docs/RULES.md, section 8: META-3 and META-5): permanent ranks
// bought with doubloons between runs. Pure: every function takes the bank
// ({ doubloons, ranks: { upgradeId: rank }, ... }) and returns a new one, never
// changing the old; any other keys in the bank are carried along untouched.
// The numbers are in web/data/meta.js. web/js/save.js writes the result.
import { levelAt, yardOpensAt } from './captain.js';

const yardOf = data => (data.meta && data.meta.shipyard) || {};
const has = (data, id) => Object.hasOwn(yardOf(data), id);

// A stored rank as a whole number, 0 or more. Anything that isn't a number is 0.
function whole(v) {
  const n = typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : 0;
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

// The rank owned of one upgrade: 0 to its maxRanks, whatever the save says.
export function rankOf(data, ranks, id) {
  if (!has(data, id) || !ranks || typeof ranks !== 'object' || !Object.hasOwn(ranks, id)) return 0;
  return Math.min(yardOf(data)[id].maxRanks, whole(ranks[id]));
}

// Ranks from a save, made safe: known upgrades 0 to max, zeros left out. An
// upgrade this version doesn't know (a newer save) has no effect but is kept.
export function cleanRanks(data, ranks) {
  const out = {};
  if (!ranks || typeof ranks !== 'object' || Array.isArray(ranks)) return out;
  for (const id of Object.keys(ranks)) {
    const n = has(data, id) ? rankOf(data, ranks, id) : whole(ranks[id]);
    if (n) out[id] = n;
  }
  return out;
}

// META-3: what rank r (1 up) of an upgrade costs.
export const rankCost = (data, id, r) => yardOf(data)[id].costBase + yardOf(data)[id].costStep * (r - 1);

// What a rank with no record cost: it was bought by a game that kept none, at the
// prices those games had (save.oldCosts), or at today's if they didn't sell it.
function unrecordedCost(data, id, r) {
  const old = data.save.oldCosts && Object.hasOwn(data.save.oldCosts, id) ? data.save.oldCosts[id] : null;
  return old ? old[0] + old[1] * (r - 1) : rankCost(data, id, r);
}

// META-7: what was paid for each rank owned, first rank first, from the
// save's record `paid.ranks` ({ upgradeId: [40, 60] }). It always covers exactly
// the ranks: ranks bought in an older game have no price in it and get theirs
// here, and prices of ranks an older game refunded are dropped. `raw` is the bank as it
// was read: ranks over a maxRanks lowered since keep their price. Only a record: nothing is ever paid back.
export function cleanPaid(data, raw) {
  const rec = raw.paid && typeof raw.paid === 'object' ? raw.paid.ranks : null;
  const known = rec && typeof rec === 'object' && !Array.isArray(rec) ? rec : {};
  const out = {};
  for (const id of Object.keys(known)) if (!has(data, id)) out[id] = known[id]; // a newer game's: kept as it is
  for (const id in yardOf(data)) {
    const rank = rankOf(data, raw.ranks, id), list = Object.hasOwn(known, id) && Array.isArray(known[id]) ? known[id] : [];
    if (!rank) continue;
    const n = rank === yardOf(data)[id].maxRanks ? Math.max(rank, list.length) : rank;
    out[id] = Array.from({ length: n }, (_, k) => (Number.isSafeInteger(list[k]) && list[k] >= 0 ? list[k] : unrecordedCost(data, id, k + 1)));
  }
  return out;
}

// META-3: buy the next rank. { bank, cost, rank }, or { error }: 'unknown',
// 'max' (every rank owned), 'locked' (its captain level isn't reached, CPT-4) or 'short' (with how many doubloons are missing).
export function buyRank(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  if (levelAt(data, bank.captainXp) < yardOpensAt(data, id)) return { error: 'locked' };
  const rank = rankOf(data, bank.ranks, id) + 1;
  if (rank > yardOf(data)[id].maxRanks) return { error: 'max' };
  const cost = rankCost(data, id, rank);
  if (bank.doubloons < cost) return { error: 'short', short: cost - bank.doubloons };
  const paid = cleanPaid(data, bank);
  return { bank: { ...bank, doubloons: bank.doubloons - cost, ranks: { ...cleanRanks(data, bank.ranks), [id]: rank }, paid: { ...bank.paid, ranks: { ...paid, [id]: [...(paid[id] || []), cost] } } }, cost, rank };
}

// META-5, RUN-2: the bonuses these ranks give, as crew-style effect keys (CREW-2).
export function shipyardBonus(data, ranks) {
  const out = { damagePct: 0, cooldownCutPct: 0, speedPct: 0, pickupPct: 0, maxHull: 0, hullPerSec: 0, rerolls: 0, banishes: 0, packPct: 0, startGold: 0, hitCutPct: 0, xpPct: 0, goldPct: 0, critPct: 0, critDamagePct: 0, guns: 0 };
  const yard = yardOf(data);
  for (const id in yard) for (const k in out) if (typeof yard[id][k] === 'number') out[k] += yard[id][k] * rankOf(data, ranks, id);
  return out;
}

// META-11: the guns a player chose, [first, second] (null: the ship's own), made safe: known weapons, no more than the Armoury's ranks.
export const gunPicks = (data, ranks) => shipyardBonus(data, ranks).guns;
export function cleanGuns(data, ranks, guns) {
  const list = Array.isArray(guns) ? guns : [];
  return Array.from({ length: gunPicks(data, ranks) }, (_, k) => (typeof list[k] === 'string' && data.weapons[list[k]] && data.weapons[list[k]].kind ? list[k] : null));
}
// Choose starting gun `slot` (0 or 1): a weapon's id, or null for none. { bank } or { error }: 'locked', 'unknown' or 'same'.
export function chooseGun(data, bank, slot, id) {
  const guns = cleanGuns(data, bank.ranks, bank.guns);
  if (!(slot in guns)) return { error: 'locked' };
  if (id !== null && !(typeof id === 'string' && Object.hasOwn(data.weapons, id) && data.weapons[id].kind)) return { error: 'unknown' };
  if (guns[slot] === id) return { error: 'same' };
  guns[slot] = id;
  return { bank: { ...bank, guns } };
}

// What the Shipyard screen shows for each upgrade. `cost` is the next rank's
// (null at the max); `why` says why it can't be bought: 'max', 'locked' (until level `opens`), 'short' or null.
export function yardView(data, bank) {
  return Object.entries(yardOf(data)).map(([id, u]) => {
    const rank = rankOf(data, bank.ranks, id), top = rank >= u.maxRanks;
    const cost = top ? null : rankCost(data, id, rank + 1), short = top ? 0 : Math.max(0, cost - bank.doubloons);
    const opens = yardOpensAt(data, id), locked = levelAt(data, bank.captainXp) < opens;
    return { id, name: u.name, rank, max: u.maxRanks, cost, opens, canBuy: !top && !locked && !short, why: top ? 'max' : locked ? 'locked' : short ? 'short' : null, short };
  });
}
