// Sailing badges (BDG rules) and captain prizes (CPT-9): what a save has earned and the words for it, kept pure so Node tests it.
// The numbers and names are in web/data/badges.js. The simulation never reads any of this.
import { levelAt } from '../engine/captain.js';
const KINDS = ['flag', 'pattern'], LIST = { flag: 'flags', pattern: 'patterns' };
const names = (data, kind) => ({ ...data.badges[LIST[kind]], ...data.badges.prizes[kind] });
// CPT-9: the captain level that opens this look; 0 if none does.
export const lookOpensAt = (data, kind, id) => data.captain.levels.findIndex(l => l.looks && l.looks.includes(`${kind}:${id}`)) + 1;
const secOf = (save, hull) => { const n = Number(((save && save.sailed) || {})[hull]); return n > 0 && Number.isFinite(n) ? n : 0; };

// BDG-1: the save's `sailed` ({ hullId: seconds }) with one more run in it.
export function addSailed(save, hull, sec) {
  const all = save.sailed && typeof save.sailed === 'object' && !Array.isArray(save.sailed) ? save.sailed : {};
  return { ...all, [hull]: Math.round(secOf(save, hull) + Math.max(0, sec)) };
}
export const minutesOf = (data, save, hull) => Math.min(data.badges.fullMinutes, Math.floor(secOf(save, hull) / 60));
const needs = (data, kind) => (kind === 'flag' ? data.badges.flagMinutes : data.badges.fullMinutes);

// BDG-2, BDG-3, CPT-9: every look of a kind, with whose badge it is (`hull`) or its captain level (`level`), and
// the minutes still to sail or levels still to climb (`left`; 0: it is yours).
export function looksOf(data, save, kind) {
  const B = data.badges, on = (save.paint || {})[kind];
  return Object.entries(names(data, kind)).map(([id, name]) => {
    const level = lookOpensAt(data, kind, id);
    if (level) return { kind, id, name, hull: null, level, on: on === id, left: Math.max(0, level - levelAt(data, save.captainXp)) };
    const hull = Object.keys(B.ships).find(h => B.ships[h][kind] === id) || null;
    return { kind, id, name, hull, on: on === id, left: hull ? Math.max(0, needs(data, kind) - minutesOf(data, save, hull)) : 0 };
  });
}
export const isBadgeLook = kind => KINDS.includes(kind) || kind === 'bow';
export const firstLook = (data, kind) => Object.keys(names(data, kind))[0];
export const knownLook = (data, kind, id) => typeof id === 'string' && Object.hasOwn(names(data, kind), id);

// BDG-6: how far this run brought the ship's badge, and what it earned. `before` and `after` are saves.
export function badgeWords(data, before, after, hull) {
  const got = KINDS.flatMap(kind => looksOf(data, after, kind).filter((l, k) => l.hull === hull && !l.left && looksOf(data, before, kind)[k].left).map(l => lookName(l)));
  const m = minutesOf(data, after, hull), name = data.hulls[hull].name;
  return got.length ? `New for your ships: ${got.join(' and ')}!` : m >= data.badges.fullMinutes ? '' : `${name} badge: ${m} of ${data.badges.fullMinutes} minutes sailed`;
}
export const lookName = l => (l.kind === 'flag' ? `the ${l.name} flag` : l.kind === 'bow' ? (l.id === 'plain' ? 'a bare bow' : `the ${l.name} figurehead`) : `${l.name} sails`);
export const lookTitle = l => `${lookName(l)[0].toUpperCase()}${lookName(l).slice(1)}`;
export const lockedWords = (data, l) => l.level ? `${lookTitle(l)}: opens at captain level ${l.level}.` : `${lookTitle(l)}: sail the ${data.hulls[l.hull].name} ${l.left} more ${l.left === 1 ? 'minute' : 'minutes'}.`;
