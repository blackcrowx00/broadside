// Hull classes (docs/RULES.md, "Hull classes": HULL-1 to HULL-6). Pure, like
// shipyard.js: every function takes the bank ({ doubloons, hulls, hull, paid, ... })
// and returns a new one. The numbers are in web/data/hulls.js; web/js/save.js
// writes the result.
const has = (data, id) => typeof id === 'string' && Object.hasOwn(data.hulls, id);

// Hulls that cost nothing are owned from the start; the first is the Sloop (HULL-1).
const isFree = (data, id) => data.hulls[id].price === 0;
export const firstHull = data => Object.keys(data.hulls).find(id => isFree(data, id));

// `id` if it is a hull of this game, or else the Sloop.
export const knownHull = (data, id) => (has(data, id) ? id : firstHull(data));

// HULL-3: a hull's base max hull, speed, turn rate and body radius. The Sloop's are the ship.* values.
export const hullBase = (data, id) => (has(data, id) && id !== firstHull(data) ? data.hulls[id] : data.ship);
export const startingWeapons = (data, id) => (hullBase(data, id) === data.ship
  ? [{ id: data.run.startWeapon, level: 1 }]
  : data.hulls[id].startWeapons.map(w => ({ id: w.id, level: w.level })));

// META-7: the owned hulls in a save, made safe: always the free ones, each once. A
// hull this version doesn't know (a newer save) can't be picked but is kept.
export function cleanHulls(data, list) {
  const out = Object.keys(data.hulls).filter(id => isFree(data, id));
  for (const id of Array.isArray(list) ? list : []) if (typeof id === 'string' && id && !out.includes(id)) out.push(id);
  return out;
}
export const ownsHull = (data, bank, id) => has(data, id) && cleanHulls(data, bank.hulls).includes(id);
// META-7: the picked hull; one that is unknown or not owned becomes the Sloop.
export const pickedHull = (data, bank) => (ownsHull(data, bank, bank.hull) ? bank.hull : firstHull(data));

// HULL-2: pick an owned hull. { bank } or { error }: 'unknown', 'notOwned' or 'picked' (it already is).
export function pickHull(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  if (!ownsHull(data, bank, id)) return { error: 'notOwned' };
  if (pickedHull(data, bank) === id) return { error: 'picked' };
  return { bank: { ...bank, hull: id } };
}

// HULL-1: buy a hull, once and for good, and pick it. { bank, cost } or { error }:
// 'unknown', 'owned' or 'short' (with how many doubloons are missing).
export function buyHull(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  if (ownsHull(data, bank, id)) return { error: 'owned' };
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
// Every bought hull of this game given back (the same switch). The Sloop is picked.
export function returnHulls(data, bank) {
  const hulls = cleanHulls(data, bank.hulls).filter(id => !has(data, id) || isFree(data, id));
  const paid = { ...(bank.paid && bank.paid.hulls) };
  for (const id in data.hulls) delete paid[id];
  return { ...bank, hulls, hull: firstHull(data), paid: { ...bank.paid, hulls: paid } };
}

// What the Ships screen shows for each hull. `why` says why it can't be bought: 'short' or null.
export function shipsView(data, bank) {
  const picked = pickedHull(data, bank);
  return Object.entries(data.hulls).map(([id, h]) => {
    const owned = ownsHull(data, bank, id), short = owned ? 0 : Math.max(0, h.price - bank.doubloons);
    return { id, name: h.name, price: h.price, owned, picked: id === picked, canBuy: !owned && !short, why: short ? 'short' : null, short };
  });
}
