// The Shipyard (docs/RULES.md, section 8: META-3 to META-5): permanent ranks
// bought with doubloons between runs. Pure: every function takes the bank
// ({ doubloons, ranks: { upgradeId: rank }, ... }) and returns a new one, never
// changing the old; any other keys in the bank are carried along untouched.
// The numbers are in web/data/meta.js. web/js/save.js writes the result.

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

// The doubloons spent on these ranks (META-4).
export function spentOn(data, ranks) {
  let sum = 0;
  for (const id in yardOf(data)) for (let r = rankOf(data, ranks, id); r > 0; r--) sum += rankCost(data, id, r);
  return sum;
}

// META-3: buy the next rank. { bank, cost, rank }, or { error }: 'unknown',
// 'max' (every rank owned) or 'short' (with how many doubloons are missing).
export function buyRank(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  const rank = rankOf(data, bank.ranks, id) + 1;
  if (rank > yardOf(data)[id].maxRanks) return { error: 'max' };
  const cost = rankCost(data, id, rank);
  if (bank.doubloons < cost) return { error: 'short', short: cost - bank.doubloons };
  return { bank: { ...bank, doubloons: bank.doubloons - cost, ranks: { ...cleanRanks(data, bank.ranks), [id]: rank } }, cost, rank };
}

// What Refund All would pay now (META-4).
export const refundValue = (data, ranks) => Math.floor(spentOn(data, ranks) * data.meta.refundShare);

// META-4: every rank back to 0 and the doubloons returned. { bank, back } or { error: 'nothing' }.
export function refundAll(data, bank) {
  if (!spentOn(data, bank.ranks)) return { error: 'nothing' };
  const back = refundValue(data, bank.ranks), ranks = cleanRanks(data, bank.ranks);
  for (const id in yardOf(data)) delete ranks[id];
  return { bank: { ...bank, doubloons: bank.doubloons + back, ranks }, back };
}

// META-5, RUN-2: the bonuses these ranks give, as crew-style effect keys (CREW-2).
export function shipyardBonus(data, ranks) {
  const out = { damagePct: 0, cooldownCutPct: 0, speedPct: 0, pickupPct: 0, maxHull: 0, hullPerSec: 0, rerolls: 0 };
  const yard = yardOf(data);
  for (const id in yard) for (const k in out) if (typeof yard[id][k] === 'number') out[k] += yard[id][k] * rankOf(data, ranks, id);
  return out;
}

// What the Shipyard screen shows for each upgrade. `cost` is the next rank's
// (null at the max); `why` says why it can't be bought: 'max', 'short' or null.
export function yardView(data, bank) {
  return Object.entries(yardOf(data)).map(([id, u]) => {
    const rank = rankOf(data, bank.ranks, id), top = rank >= u.maxRanks;
    const cost = top ? null : rankCost(data, id, rank + 1), short = top ? 0 : Math.max(0, cost - bank.doubloons);
    return { id, name: u.name, rank, max: u.maxRanks, cost, canBuy: !top && !short, why: top ? 'max' : short ? 'short' : null, short };
  });
}
