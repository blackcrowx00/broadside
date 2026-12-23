// Sailing badges (BDG rules): what a save has earned and the words for it, kept pure so Node tests it.
// The numbers and names are in web/data/badges.js. The simulation never reads any of this.
const KINDS = ['flag', 'pattern'], LIST = { flag: 'flags', pattern: 'patterns' };
const secOf = (save, hull) => { const n = Number(((save && save.sailed) || {})[hull]); return n > 0 && Number.isFinite(n) ? n : 0; };

// BDG-1: the save's `sailed` ({ hullId: seconds }) with one more run in it.
export function addSailed(save, hull, sec) {
  const all = save.sailed && typeof save.sailed === 'object' && !Array.isArray(save.sailed) ? save.sailed : {};
  return { ...all, [hull]: Math.round(secOf(save, hull) + Math.max(0, sec)) };
}
export const minutesOf = (data, save, hull) => Math.min(data.badges.fullMinutes, Math.floor(secOf(save, hull) / 60));
const needs = (data, kind) => (kind === 'flag' ? data.badges.flagMinutes : data.badges.fullMinutes);

// BDG-2, BDG-3: every flag or pattern with whose badge it is and the minutes still to sail (0: it is yours).
export function looksOf(data, save, kind) {
  const B = data.badges, on = (save.paint || {})[kind];
  return Object.entries(B[LIST[kind]]).map(([id, name]) => {
    const hull = Object.keys(B.ships).find(h => B.ships[h][kind] === id) || null;
    return { kind, id, name, hull, on: on === id, left: hull ? Math.max(0, needs(data, kind) - minutesOf(data, save, hull)) : 0 };
  });
}
export const isBadgeLook = kind => KINDS.includes(kind);
export const firstLook = (data, kind) => Object.keys(data.badges[LIST[kind]])[0];
export const knownLook = (data, kind, id) => typeof id === 'string' && Object.hasOwn(data.badges[LIST[kind]], id);

// BDG-6: how far this run brought the ship's badge, and what it earned. `before` and `after` are saves.
export function badgeWords(data, before, after, hull) {
  const got = KINDS.flatMap(kind => looksOf(data, after, kind).filter((l, k) => l.hull === hull && !l.left && looksOf(data, before, kind)[k].left).map(l => lookName(l)));
  const m = minutesOf(data, after, hull), name = data.hulls[hull].name;
  return got.length ? `New for your ships: ${got.join(' and ')}!` : m >= data.badges.fullMinutes ? '' : `${name} badge: ${m} of ${data.badges.fullMinutes} minutes sailed`;
}
export const lookName = l => (l.kind === 'flag' ? `the ${l.name} flag` : `${l.name} sails`);
export const lockedWords = (data, l) => `${lookName(l)[0].toUpperCase()}${lookName(l).slice(1)}: sail the ${data.hulls[l.hull].name} ${l.left} more ${l.left === 1 ? 'minute' : 'minutes'}.`;
