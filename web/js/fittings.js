// The Fittings screen's words (FIT rules), kept pure so Node tests them. The screen itself is
// fittings-ui.js; the rules are in web/engine/fittings.js.
import { coins } from './shipyard.js';

const partOf = (data, id) => data.fittings.parts[id];
export const effectWords = o => Object.entries(o).map(([k, v]) => {
  const n = Math.abs(v), more = v > 0 ? 'more' : 'less';
  if (k === 'bowDamage') return `Foes that hit your bow take ${n} damage`;
  if (k === 'weedProof') return 'Seaweed can\'t slow you';
  if (k === 'speedPct') return `Sails ${n}% ${v > 0 ? 'faster' : 'slower'}`;
  if (k === 'maxHull') return `${n} ${more} hull`;
  if (k === 'damagePct') return `${n}% ${more} damage`;
  if (k === 'goldPct') return `${n}% ${more} gold`;
  if (k === 'rerolls') return `${n} ${more} rerolls`;
  if (k === 'cooldownCutPct') return `Guns load ${n}% ${v > 0 ? 'faster' : 'slower'}`;
  throw new Error(`no words for ${k}`);
}).join(', ');
export const givesWords = (data, id) => effectWords(partOf(data, id).gives);
export const costsWords = (data, id) => effectWords(partOf(data, id).costs);

// `v` is one entry of fittingsView. The button says why when it is off.
export const fitButton = v => (v.locked ? `Opens at level ${v.opens}` : !v.owned ? (v.canBuy ? `Buy for ${v.price}` : `Need ${v.short} more`) : v.on ? 'Take off' : v.full ? 'Slots full' : 'Fit it');
export const fitState = v => (!v.owned ? coins(v.price) : v.on ? 'Fitted' : 'In the hold');
export const slotWords = (data, view) => `${view.filter(v => v.on).length} of ${data.fittings.slots} slots used`;
export const fittedNames = (data, ids) => ids.map(id => partOf(data, id).name).join(' and ');

// What just happened; `r` is what changeFittings returned.
export function fittingsMessage(data, cmd, id, r) {
  if (r.error === 'notSaved') return `Couldn't save: phone storage is full or blocked. ${cmd === 'buy' ? 'Nothing was bought, no doubloons were spent.' : 'Nothing was changed.'}`;
  if (r.error) return '';
  const name = partOf(data, id).name;
  if (cmd === 'buy') return r.on ? `${name} bought and fitted. Saved.` : `${name} bought. Take a part off to fit it. Saved.`;
  return r.on ? `${name} fitted, from the next run on. Saved.` : `${name} taken off. Saved.`;
}
