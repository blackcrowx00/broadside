// Ship fittings (FIT rules). Pure, like hulls.js: every function takes the bank and returns a new
// one. The numbers are in web/data/fittings.js; web/js/save.js writes the result.
//
// The save's `fittings` is { paid: { partId: doubloons }, on: [partId] }: what was paid says which
// are owned, and `on` which are fitted. It is there only once a part is bought.
import { featureOpen, featureOpensAt } from './captain.js';
const partsOf = data => data.fittings.parts;
const has = (data, id) => typeof id === 'string' && Object.hasOwn(partsOf(data), id);
const plain = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// FIT-1, FIT-2: a list of fitted parts made safe: known ones, each once, no more than the slots.
export const cleanFitted = (data, list) => [...new Set((Array.isArray(list) ? list : []).filter(id => has(data, id)))].slice(0, data.fittings.slots);

// FIT-8: the save's record made safe. A price that can't be read becomes today's; a newer game's parts are kept.
export function cleanFittings(data, v) {
  const paid = {};
  for (const [id, c] of Object.entries(plain(plain(v).paid))) {
    if (!has(data, id)) paid[id] = c;
    else paid[id] = Number.isSafeInteger(c) && c >= 0 ? c : partsOf(data)[id].price;
  }
  return { paid, on: cleanFitted(data, (Array.isArray(plain(v).on) ? v.on : []).filter(id => Object.hasOwn(paid, id))) };
}
export const ownsFitting = (data, bank, id) => has(data, id) && Object.hasOwn(cleanFittings(data, bank.fittings).paid, id);
// CPT-4: whether the captain's level has opened them; until then none can be bought, and none counts.
const open = (data, bank) => featureOpen(data, bank.captainXp, 'fittings');
export const fittedOn = (data, bank) => (open(data, bank) ? cleanFittings(data, bank.fittings).on : []);

// FIT-1: buy a part, once; it goes on at once if a slot is free. { bank, cost, on } or { error }: 'unknown', 'locked' (CPT-4), 'owned' or 'short'.
export function buyFitting(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  if (!open(data, bank)) return { error: 'locked' };
  if (ownsFitting(data, bank, id)) return { error: 'owned' };
  const cost = partsOf(data)[id].price;
  if (bank.doubloons < cost) return { error: 'short', short: cost - bank.doubloons };
  const F = cleanFittings(data, bank.fittings), on = F.on.length < data.fittings.slots;
  return { bank: { ...bank, doubloons: bank.doubloons - cost, fittings: { paid: { ...F.paid, [id]: cost }, on: on ? [...F.on, id] : F.on } }, cost, on };
}

// FIT-2: put an owned part on, or take it off. { bank, on } or { error }: 'unknown', 'notOwned' or 'full'.
export function toggleFitting(data, bank, id) {
  if (!has(data, id)) return { error: 'unknown' };
  if (!ownsFitting(data, bank, id)) return { error: 'notOwned' };
  const F = cleanFittings(data, bank.fittings), was = F.on.includes(id);
  if (!was && F.on.length >= data.fittings.slots) return { error: 'full' };
  return { bank: { ...bank, fittings: { ...F, on: was ? F.on.filter(x => x !== id) : [...F.on, id] } }, on: !was };
}

// FIT-7: what was paid for this game's parts, and the bank without them.
export const paidForFittings = (data, bank) => Object.entries(cleanFittings(data, bank.fittings).paid).reduce((sum, [id, c]) => sum + (has(data, id) ? c : 0), 0);
export function returnFittings(data, bank) {
  const paid = Object.fromEntries(Object.entries(cleanFittings(data, bank.fittings).paid).filter(([id]) => !has(data, id)));
  const next = { ...bank };
  if (Object.keys(paid).length) next.fittings = { paid, on: [] }; else delete next.fittings;
  return next;
}

// FIT-4: what the fitted parts add to a run, and take from it, as crew-style effect keys (CREW-2).
export function fittingBonus(data, list) {
  const out = {};
  for (const id of cleanFitted(data, list)) for (const part of [partsOf(data)[id].gives, partsOf(data)[id].costs]) {
    for (const k in part) out[k] = (out[k] || 0) + part[k];
  }
  return out;
}

// What the Fittings screen shows for each part.
export function fittingsView(data, bank) {
  const on = fittedOn(data, bank), locked = !open(data, bank), opens = featureOpensAt(data, 'fittings');
  return Object.entries(partsOf(data)).map(([id, p]) => {
    const owned = ownsFitting(data, bank, id), short = owned ? 0 : Math.max(0, p.price - bank.doubloons);
    return { id, name: p.name, price: p.price, owned, on: on.includes(id), full: on.length >= data.fittings.slots, opens, locked, canBuy: !owned && !locked && !short, short };
  });
}
