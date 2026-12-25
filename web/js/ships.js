// The Ships screen's words (HULL-1, HULL-2, LOOK-3), kept pure so Node tests
// them. The screen itself is ships-ui.js; the rules are in web/engine/hulls.js.
import { coins } from './shipyard.js';
import { isBadgeLook, looksOf, lockedWords, lookTitle, lookName, salvageAll, salvaged } from './badges.js';
import { hullBonus, startingWeapons, topLevel } from '../engine/hulls.js';

// A hull's stats in plain words at its level (SHIP-3), one short line each, set against the other hulls.
export function statWords(data, id, level = 0) {
  const h = data.hulls[id], turns = Object.values(data.hulls).map(x => x.turnDegPerSec), sizes = Object.values(data.hulls).map(x => x.radiusPx);
  const more = hullBonus(data, id, level);
  const guns = h.randomWeapon ? ['a surprise every run'] : startingWeapons(data, id, level).map(w => data.weapons[w.id].name + (w.level > 1 ? ` level ${w.level}` : ''));
  return [
    `${h.hull + (more.maxHull || 0)} hull`,
    `Speed ${Math.round(h.speedPxPerSec * (1 + (more.speedPct || 0) / 100))}`,
    h.turnDegPerSec < Math.max(...turns) ? 'Turns slowly' : 'Turns fast',
    h.radiusPx === Math.min(...sizes) ? 'Small target' : h.radiusPx === Math.max(...sizes) ? 'Large target' : 'Medium target',
    `Guns: ${guns.join(', ')}`,
  ];
}

// HULL-7, SHIP-4: what is special about a ship at its level; '' if nothing is.
export function specialWords(data, id, level = 0) {
  const b = hullBonus(data, id, level);
  return b.pickupPct ? `Picks up from ${b.pickupPct}% further` : b.blastPct ? `Explosions ${b.blastPct}% bigger` : b.goldPct ? `Finds ${b.goldPct}% more gold`
    : b.spikeDamage ? `Spikes: ${b.spikeDamage} damage to rammers` : b.weaponSlots ? `Room for ${data.slots.weapons + b.weaponSlots} weapons, not ${data.slots.weapons}`
    : b.ghostHull ? `Sails through rocks and islands${b.hullPerSink ? `, +${b.hullPerSink} hull a sink` : ''}` : b.rerolls ? `${b.rerolls} more reroll each run` : '';
}
// What level `n` gives (SHIP-3, SHIP-4), short enough for the button.
export function levelGives(data, id, n) {
  const g = n >= topLevel(data) ? data.hulls[id].top : data.hullLevels.gives[n - 1];
  if (g.weapon) return `${data.weapons[g.weapon].name} level ${startingWeapons(data, id, n).find(w => w.id === g.weapon).level}`;
  return g.maxHull ? `+${g.maxHull} hull` : g.speedPct ? `+${g.speedPct}% speed` : g.damagePct ? `+${g.damagePct}% damage`
    : g.pickupPct ? `+${g.pickupPct}% pickup reach` : g.blastPct ? `+${g.blastPct}% blast size` : g.goldPct ? `+${g.goldPct}% gold`
    : g.spikeDamage ? `+${g.spikeDamage} spike damage` : g.hullPerSink ? `+${g.hullPerSink} hull a sink` : `+${g.rerolls} reroll a run`;
}
export const nextWords = (data, v) => (!v.owned || v.levelCost == null ? '' : levelGives(data, v.id, v.level + 1));
export const levelButton = v => (v.levelCost == null ? 'Top level' : v.levelShort ? `Need ${v.levelShort} more` : `Level ${v.level + 1}: ${v.levelCost}`);

// `v` is one entry of shipsView. The button says why when it is off.
export const buttonWords = v => (v.picked ? 'Picked' : v.owned ? 'Pick' : v.locked ? `Opens at level ${v.opens}` : v.why === 'needsWin' ? 'Beat the boss first' : v.canBuy ? `Buy for ${v.price}` : `Need ${v.short} more`);
export const priceWords = v => (v.owned ? 'Yours' : v.price ? coins(v.price) : 'A gift');

// HAUL rules: the question before a haul (`haul`) or a chosen look (`flag:fish`), and what came of it.
const lookOf = (data, key, save = {}) => { const [kind, id] = key.split(':'); return looksOf(data, save, kind).find(l => l.id === id); };
export const haulWords = (data, save) => { const n = salvageAll(data).length - salvaged(data, save).length; return n ? `${data.badges.haulCost} doubloons for one of the ${n} looks you don't have yet, each as likely. Or tap a look to choose it for ${data.badges.haulPick}. Looks only.` : 'You have every look from the sea. Well fished!'; };
export function haulMessage(data, r) {
  if (r.error === 'notSaved') return "Couldn't save: phone storage is full or blocked. Nothing was bought, no doubloons were spent.";
  if (r.error === 'poor') return 'Not enough doubloons for that yet.';
  return r.look ? `New! You fished up ${lookName(lookOf(data, r.look, r.save))}. Tap to put it on. Saved.` : '';
}
export const askWords = (data, id) => id === 'haul' ? `Lower the net for ${coins(data.badges.haulCost)}?` : id.includes(':') ? `Buy ${lookName(lookOf(data, id))} for ${coins(data.badges.haulPick)}?` : `Buy the ${data.hulls[id].name} for ${coins(data.hulls[id].price)}? A ship can't be sold back.`;

// What just happened; `r` is what changeShips returned.
export function shipsMessage(data, cmd, id, r) {
  if (r.error === 'notSaved') return `Couldn't save: phone storage is full or blocked. ${cmd === 'buy' || cmd === 'level' ? 'Nothing was bought, no doubloons were spent.' : 'Nothing was changed.'}`;
  if (r.error === 'locked' && isBadgeLook(cmd)) return lockedWords(data, looksOf(data, r.save, cmd).find(l => l.id === id));
  if (r.error) return '';
  if (cmd === 'buy') return `The ${data.hulls[id].name} is yours. You sail it from the next run on. Saved.`;
  if (cmd === 'level') return `The ${data.hulls[id].name} is now level ${r.level}: ${levelGives(data, id, r.level)}. Saved.`;
  if (cmd === 'pick') return `You sail the ${data.hulls[id].name} from the next run on. Saved.`;
  if (isBadgeLook(cmd)) return `${lookTitle(looksOf(data, r.save || {}, cmd).find(l => l.id === id)).replace(/^The /, '')}. Saved.`;
  return cmd === 'sail' ? `${data.look.sails[id]} sails. Saved.` : `${data.look.trims[id]} ${cmd === 'trim' ? 'trim' : 'flag'}. Saved.${cmd === 'pennant' && r.save && r.save.paint.flag ? ' It shows when no mast flag is on.' : ''}`;
}
