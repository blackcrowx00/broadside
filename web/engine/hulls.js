// Hull classes and ship levels (docs/RULES.md, "Hull classes": HULL and SHIP rules). Pure, like
// shipyard.js: every function takes the bank ({ doubloons, hulls, hull, paid, ... })
// and returns a new one. The numbers are in web/data/hulls.js; web/js/save.js
// writes the result.
import { isOpen, levelAt, opensAt } from './captain.js';
const has = (data, id) => typeof id === 'string' && Object.hasOwn(data.hulls, id);

// Hulls that cost nothing are owned once their level opens them (CPT-4); the first is the raft everyone starts on (HULL-1).
const isFree = (data, id) => data.hulls[id].price === 0;
export const firstHull = data => Object.keys(data.hulls).find(id => isFree(data, id));

// `id` if it is a hull of this game, or else the Sloop, whose numbers are ship.* (a run started with no hull named).
export const knownHull = (data, id) => (has(data, id) ? id : data.ship.hullId);

// HULL-3: a hull's base max hull, speed, turn rate and body radius. The Sloop's are the ship.* values.
export const hullBase = (data, id) => (has(data, id) && id !== data.ship.hullId ? data.hulls[id] : data.ship);
// SHIP-4: with every level bought, the ship's `top.weapon` begins one level up.
export function startingWeapons(data, id, level = 0) {
  const top = cleanLevel(data, level) === topLevel(data) ? data.hulls[knownHull(data, id)].top.weapon : null;
  const list = hullBase(data, id) === data.ship ? [{ id: data.run.startWeapon, level: 1 }] : data.hulls[id].startWeapons;
  return list.map(w => ({ id: w.id, level: w.level + (w.id === top ? 1 : 0) }));
}

// --- Ship levels (SHIP rules) ---
export const topLevel = data => data.hullLevels.costs.length;
export const cleanLevel = (data, n) => (Number.isFinite(Number(n)) ? Math.min(topLevel(data), Math.max(0, Math.floor(Number(n)))) : 0);

// HULL-7, SHIP-3, SHIP-4: what a ship at this level adds to a run, as crew-style effect keys (CREW-2).
export function hullBonus(data, id, level = 0) {
  const h = data.hulls[knownHull(data, id)], n = cleanLevel(data, level), out = {};
  for (const part of [h.special, ...data.hullLevels.gives.slice(0, n), n === topLevel(data) ? h.top : null]) {
    for (const k in part || {}) if (typeof part[k] === 'number') out[k] = (out[k] || 0) + part[k];
  }
  return out;
}

// SHIP-6: the save's `hullLevels` is { hullId: [doubloons paid for level 1, 2, ...] }, so one
// record says both the level and what Refund All owes. Made safe here: a price that can't be read
// becomes today's, ships with no level are left out, and a newer game's ships are kept as they are.
export function cleanHullLevels(data, v) {
  const out = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const id of Object.keys(v)) {
    if (!has(data, id)) out[id] = v[id];
    else if (Array.isArray(v[id]) && v[id].length) out[id] = v[id].map((c, k) => (Number.isSafeInteger(c) && c >= 0 ? c : data.hullLevels.costs[k] || 0));
  }
  return out;
}
const levelsPaid = (data, bank, id) => cleanHullLevels(data, bank.hullLevels)[id] || [];
export const levelOf = (data, bank, id) => (has(data, id) ? cleanLevel(data, levelsPaid(data, bank, id).length) : 0);

// SHIP-1, SHIP-2: buy an owned ship's next level. { bank, cost, level } or { error }:
// 'unknown', 'notOwned', 'max' or 'short' (with how many doubloons are missing).
export function buyLevel(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  if (!ownsHull(data, bank, id)) return { error: 'notOwned' };
  const level = levelOf(data, bank, id) + 1;
  if (level > topLevel(data)) return { error: 'max' };
  const cost = data.hullLevels.costs[level - 1];
  if (bank.doubloons < cost) return { error: 'short', short: cost - bank.doubloons };
  const hullLevels = { ...cleanHullLevels(data, bank.hullLevels), [id]: [...levelsPaid(data, bank, id), cost] };
  return { bank: { ...bank, doubloons: bank.doubloons - cost, hullLevels }, cost, level };
}

// SHIP-5: what was paid for the levels, and the bank with every ship back to level 0.
export const paidForLevels = (data, bank) => Object.keys(data.hulls).reduce((sum, id) => sum + levelsPaid(data, bank, id).reduce((a, c) => a + c, 0), 0);
export function returnLevels(data, bank) {
  const left = cleanHullLevels(data, bank.hullLevels), next = { ...bank };
  for (const id in data.hulls) delete left[id];
  if (Object.keys(left).length) next.hullLevels = left; else delete next.hullLevels;
  return next;
}

// META-7: the owned hulls in a save, made safe: always the free ones, each once. A
// hull this version doesn't know (a newer save) can't be picked but is kept.
export function cleanHulls(data, list) {
  const out = Object.keys(data.hulls).filter(id => isFree(data, id));
  for (const id of Array.isArray(list) ? list : []) if (typeof id === 'string' && id && !out.includes(id)) out.push(id);
  return out;
}
// CPT-4: a ship isn't the player's before its level, whatever the save says.
export const ownsHull = (data, bank, id) => has(data, id) && isOpen(data, bank.captainXp, id) && cleanHulls(data, bank.hulls).includes(id);
// META-7: the picked hull; one that is unknown or not owned becomes the raft.
export const pickedHull = (data, bank) => (ownsHull(data, bank, bank.hull) ? bank.hull : firstHull(data));

// HULL-2: pick an owned hull. { bank } or { error }: 'unknown', 'notOwned' or 'picked' (it already is).
export function pickHull(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  if (!ownsHull(data, bank, id)) return { error: 'notOwned' };
  if (pickedHull(data, bank) === id) return { error: 'picked' };
  return { bank: { ...bank, hull: id } };
}

// HULL-14: a ship that must be earned: it can't be bought before the save's `bossWins` reaches `needsWins`.
export const needsWin = (data, bank, id) => (data.hulls[id].needsWins || 0) > 0 && !(Number(bank.bossWins) >= data.hulls[id].needsWins);

// HULL-1: buy a hull, once and for good, and pick it. { bank, cost } or { error }:
// 'unknown', 'locked' (its level isn't reached), 'needsWin' (HULL-14), 'owned' or 'short' (with how many doubloons are missing).
export function buyHull(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  if (!isOpen(data, bank.captainXp, id)) return { error: 'locked' };
  if (ownsHull(data, bank, id)) return { error: 'owned' };
  if (needsWin(data, bank, id)) return { error: 'needsWin' };
  const cost = data.hulls[id].price;
  if (bank.doubloons < cost) return { error: 'short', short: cost - bank.doubloons };
  const paid = bank.paid || {};
  return { bank: { ...bank, doubloons: bank.doubloons - cost, hulls: [...cleanHulls(data, bank.hulls), id], hull: id, paid: { ...paid, hulls: { ...paid.hulls, [id]: cost } } }, cost };
}

// What was paid for the bought hulls of this game (only used if meta.refundHulls is on, HULL-5).
export function paidForHulls(data, bank) {
  const paid = (bank.paid && bank.paid.hulls) || {};
  return cleanHulls(data, bank.hulls).filter(id => has(data, id) && !isFree(data, id))
    .reduce((sum, id) => sum + (Object.hasOwn(paid, id) ? paid[id] : data.hulls[id].price), 0);
}
// Every bought hull of this game given back (the same switch). The raft is picked.
export function returnHulls(data, bank) {
  const hulls = cleanHulls(data, bank.hulls).filter(id => !has(data, id) || isFree(data, id));
  const paid = { ...(bank.paid && bank.paid.hulls) };
  for (const id in data.hulls) delete paid[id];
  return { ...bank, hulls, hull: firstHull(data), paid: { ...bank.paid, hulls: paid } };
}

// What the Ships screen shows for each hull. `why` says why it can't be bought: 'locked' (until level `opens`), then 'needsWin' (HULL-14), 'short' or null.
export function shipsView(data, bank) {
  const picked = pickedHull(data, bank);
  return Object.entries(data.hulls).map(([id, h]) => {
    const owned = ownsHull(data, bank, id), opens = opensAt(data, id), locked = levelAt(data, bank.captainXp) < opens, short = owned || locked ? 0 : Math.max(0, h.price - bank.doubloons);
    const win = !owned && needsWin(data, bank, id), level = levelOf(data, bank, id), cost = owned && level < topLevel(data) ? data.hullLevels.costs[level] : null;
    return { id, name: h.name, price: h.price, owned, picked: id === picked, opens, locked, canBuy: !owned && !locked && !win && !short, why: locked ? 'locked' : win ? 'needsWin' : short ? 'short' : null, short,
      level, levelCost: cost, levelShort: cost == null ? 0 : Math.max(0, cost - bank.doubloons) }; // SHIP-1: levelCost is null when there is none to buy
  });
}
