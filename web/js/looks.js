import { isBadgeLook, firstLook, knownLook, looksOf } from './badges.js';
// What the ship looks like (LOOK-1 to LOOK-3), kept pure so Node tests it. The
// simulation never reads any of this. The sprites are made in ship-sprites.js;
// the numbers and the colours' names are in web/data/looks.js.

// ISLE-9: the start island's look: the one chosen, or the first. The button goes on to the next.
export const isleLook = (data, save) => (Object.hasOwn(data.island.looks, save?.isle) ? save.isle : Object.keys(data.island.looks)[0]);
export const nextIsle = (data, id) => { const all = Object.keys(data.island.looks); return all[(all.indexOf(id) + 1) % all.length]; };

// LOOK-1: the parts this run's upgrades show on the ship, in the order they are
// drawn (PART_ORDER in web/art/sprites/player.js). Shipyard ranks don't count.
export function lookOf(data, s) {
  const L = data.look, crew = id => (s.crew.find(c => c.id === id) || { level: 0 }).level;
  const guns = s.weapons.reduce((sum, w) => sum + (w.from ? data.weapons.maxLevel * (w.also ? 2 : 1) : w.level), 0); // an evolved weapon counts as the top level
  const sails = crew('sailmaker'), out = [];
  if (sails >= L.fullSailsAtSailmaker) out.push('fullSails'); // LOOK-4
  else if (sails >= L.emblemAtSailmaker) out.push('emblem');
  else if (sails >= L.stripesAtSailmaker) out.push('stripes');
  if (crew('carpenter') + crew('shipsCook') >= L.armourAtCrewLevels) out.push('armour');
  if (guns >= L.gunsAtWeaponLevels) out.push('cannons');
  if (crew('ironFigurehead') > 0) out.push('figurehead');
  return out;
}

// LOOK-2: the look on screen follows the run's ticks, so a new part shows on the
// tick after its upgrade is taken, not while a card, chest or shop screen is open.
export function createLookWatch(data) {
  let run = null, tick = -1, look = [];
  return s => {
    if (s !== run || s.tick !== tick) { run = s; tick = s.tick; look = lookOf(data, s); }
    return look;
  };
}

const LISTS = { sail: 'sails', trim: 'trims', pennant: 'trims' };
const known = (data, part, id) => typeof id === 'string' && Object.hasOwn(data.look[LISTS[part]], id);
// META-7: the paint in a save; an unknown colour becomes the default, the other one stays.
export function cleanPaint(data, paint) {
  const p = paint && typeof paint === 'object' && !Array.isArray(paint) ? paint : {}, out = { ...p };
  for (const part of ['sail', 'trim']) out[part] = known(data, part, p[part]) ? p[part] : data.look.paint[part];
  if ('pennant' in out && (!known(data, 'pennant', out.pennant) || out.pennant === out.trim)) delete out.pennant; // LOOK-5: only there while it is another colour
  for (const kind of ['flag', 'pattern', 'bow']) if (kind in out && (!knownLook(data, kind, out[kind]) || out[kind] === firstLook(data, kind))) delete out[kind]; // BDG-5: only there when one is on
  return out;
}
// LOOK-5: the colour of the flag at the masthead: the trim's until it gets one of its own.
export const pennantOf = paint => paint.pennant || paint.trim;
// LOOK-3, LOOK-5: paint the 'sail', the 'trim' or the 'pennant'; free. { bank } or { error }: 'unknown' or 'same'.
export function setPaint(data, bank, part, id) {
  if (!Object.hasOwn(LISTS, part) || !known(data, part, id)) return { error: 'unknown' };
  const paint = cleanPaint(data, bank.paint);
  if ((part === 'pennant' ? pennantOf(paint) : paint[part]) === id) return { error: 'same' };
  return { bank: { ...bank, paint: cleanPaint(data, { ...paint, [part]: id }) } };
}
// BDG-3, CPT-9: put on an earned flag, pattern or figurehead, or 'plain' to take it off. { bank } or { error }: 'unknown', 'locked' or 'same'.
export function setBadgeLook(data, bank, kind, id) {
  if (!isBadgeLook(kind) || !knownLook(data, kind, id)) return { error: 'unknown' };
  if (looksOf(data, bank, kind).find(l => l.id === id).left) return { error: 'locked' };
  const paint = cleanPaint(data, bank.paint);
  if ((paint[kind] || firstLook(data, kind)) === id) return { error: 'same' };
  return { bank: { ...bank, paint: cleanPaint(data, { ...paint, [kind]: id }) } };
}
// Every colour of one part, for the Ships screen.
export const paintView = (data, bank, part) => Object.entries(data.look[LISTS[part]]).map(([id, name]) => ({ id, name, on: (part === 'pennant' ? pennantOf(cleanPaint(data, bank.paint)) : cleanPaint(data, bank.paint)[part]) === id }));
