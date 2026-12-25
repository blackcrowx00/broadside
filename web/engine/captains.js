// Captains to choose (CAPN rules) and keepsakes (KEEP rules). Pure, like fittings.js: every function takes the
// bank and returns a new one. The numbers are in web/data/captains.js; web/js/save.js writes the result.
//
// In the save: `skipper` is the captain chosen (only once it isn't the first), `deeds` the counts that open
// them, and `bottle` { found: [itemId], paid: { itemId: doubloons }, on: itemId } the keepsakes.
const plain = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const count = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
const listOf = data => data.captains.list;
export const firstCaptain = data => Object.keys(listOf(data))[0];
export const knownCaptain = (data, id) => (typeof id === 'string' && Object.hasOwn(listOf(data), id) ? id : firstCaptain(data));

// CAPN-3: what the player has done in all their finished runs. `level` is the best of any run; the rest add up.
export const DEEDS = ['sunk', 'legs', 'whirls', 'gold', 'level', 'wins'];
export function cleanDeeds(v) { const o = plain(v); return { ...o, ...Object.fromEntries(DEEDS.map(k => [k, count(o[k])])) }; }
export function addDeeds(v, r) {
  const d = cleanDeeds(v);
  return { ...d, sunk: d.sunk + count(r.foesSunk), legs: d.legs + count(r.legsDone), whirls: d.whirls + count(r.whirlsWon), gold: d.gold + count(r.goldAtSea), level: Math.max(d.level, count(r.level)), wins: d.wins + (r.win ? 1 : 0) };
}
// A win from before the deeds were counted is known from the save's `bossWins` (HULL-14).
const done = (bank, key) => Math.max(cleanDeeds(bank.deeds)[key], key === 'wins' ? count(bank.bossWins) : 0);
export function captainOpen(data, bank, id) {
  const c = Object.hasOwn(listOf(data), id) ? listOf(data)[id] : null;
  return !!c && (!c.deed || done(bank, c.deed.key) >= c.deed.count);
}
// CAPN-2: the captain who sails: the one chosen if open, else the first.
export const pickedCaptain = (data, bank) => { const id = knownCaptain(data, bank.skipper); return captainOpen(data, bank, id) ? id : firstCaptain(data); };
export function pickCaptain(data, bank, id) {
  if (typeof id !== 'string' || !Object.hasOwn(listOf(data), id)) return { error: 'unknown' };
  if (!captainOpen(data, bank, id)) return { error: 'locked' };
  return { bank: { ...bank, skipper: id } };
}
export const captainsView = (data, bank) => Object.entries(listOf(data)).map(([id, c]) => ({
  id, name: c.name, open: captainOpen(data, bank, id), on: pickedCaptain(data, bank) === id, deed: c.deed || null, done: c.deed ? Math.min(c.deed.count, done(bank, c.deed.key)) : 0,
}));
export const newCaptains = (data, before, after) => Object.keys(listOf(data)).filter(id => !captainOpen(data, before, id) && captainOpen(data, after, id));

// CAPN-4: what a captain adds to a run, and takes from it.
export function captainBonus(data, id) {
  const out = {}, c = listOf(data)[knownCaptain(data, id)];
  for (const part of [c.gives, c.costs]) for (const k in part) out[k] = (out[k] || 0) + part[k];
  return out;
}

// --- Keepsakes ---
const kindOf = (data, id) => (typeof id !== 'string' ? null : Object.hasOwn(data.weapons, id) && data.weapons[id].kind ? 'weapon' : Object.hasOwn(data.crew, id) && typeof data.crew[id] === 'object' ? 'crew' : null);
export const keepsakeKind = kindOf;
// Nothing stowed or bought is ever lost (as with fittings, FIT-3): one this version doesn't know, from a newer game,
// stays in the save but is never shown or put aboard, and a damaged price becomes the usual one.
export function cleanBottle(data, v) {
  const b = plain(v), paid = {};
  for (const [id, c] of Object.entries(plain(b.paid))) paid[id] = !kindOf(data, id) || (Number.isSafeInteger(c) && c >= 0) ? c : data.captains.keepsake.price;
  const found = [...new Set([...(Array.isArray(b.found) ? b.found : []), ...Object.keys(paid)])].filter(id => typeof id === 'string');
  return { found, paid, on: kindOf(data, b.on) && Object.hasOwn(paid, b.on) ? b.on : null };
}
export const keepsakeOn = (data, bank) => cleanBottle(data, bank.bottle).on;
// KEEP-2: what is aboard that can go in the bottle: weapons as their base weapon, and crew, not found before.
export function stowable(data, sim, bank) {
  const known = cleanBottle(data, bank.bottle).found;
  return [...new Set([...sim.weapons.flatMap(w => [w.from || w.id, w.also]), ...sim.crew.map(c => c.id)])].filter(id => kindOf(data, id) && !known.includes(id));
}
export function stow(data, bank, id) {
  if (!kindOf(data, id)) return { error: 'unknown' };
  const b = cleanBottle(data, bank.bottle);
  if (b.found.includes(id)) return { error: 'found' };
  return { bank: { ...bank, bottle: { ...b, found: [...b.found, id] } } };
}
// KEEP-3: buy a found one, once; it is taken along at once.
export function buyKeepsake(data, bank, id) {
  const b = cleanBottle(data, bank.bottle), cost = data.captains.keepsake.price;
  if (!kindOf(data, id) || !b.found.includes(id)) return { error: 'unknown' };
  if (Object.hasOwn(b.paid, id)) return { error: 'owned' };
  if (bank.doubloons < cost) return { error: 'short', short: cost - bank.doubloons };
  return { bank: { ...bank, doubloons: bank.doubloons - cost, bottle: { ...b, paid: { ...b.paid, [id]: cost }, on: id } }, cost };
}
// KEEP-4: take an owned one along, or leave it at home.
export function toggleKeepsake(data, bank, id) {
  const b = cleanBottle(data, bank.bottle);
  if (!kindOf(data, id) || !Object.hasOwn(b.paid, id)) return { error: 'notOwned' };
  return { bank: { ...bank, bottle: { ...b, on: b.on === id ? null : id } }, on: b.on !== id };
}
export const keepsakesView = (data, bank) => {
  const b = cleanBottle(data, bank.bottle), price = data.captains.keepsake.price;
  return b.found.filter(id => kindOf(data, id)).map(id => ({ id, kind: kindOf(data, id), name: (data.weapons[id] || data.crew[id]).name, price, owned: Object.hasOwn(b.paid, id), on: b.on === id, short: Math.max(0, price - bank.doubloons) }));
};

// CAPN-4, KEEP-4: put the captain's weapon and the keepsake aboard: { weapons, crew }. One aboard already, or with no slot free, changes nothing.
export function boardExtras(data, weapons, crew, slots, captain, keepsake) {
  const w = weapons.map(x => ({ ...x })), c = crew.map(x => ({ ...x })), level = data.captains.keepsake.level;
  const arm = (id, l) => { if (w.length < slots && !w.some(x => x.id === id || x.from === id || x.also === id)) w.push({ id, level: l }); };
  const own = listOf(data)[knownCaptain(data, captain)].weapon;
  if (own) arm(own, 1);
  const kind = kindOf(data, keepsake);
  if (kind === 'weapon') arm(keepsake, level);
  if (kind === 'crew' && c.length < data.slots.crew && !c.some(x => x.id === keepsake)) c.push({ id: keepsake, level });
  return { weapons: w, crew: c };
}
