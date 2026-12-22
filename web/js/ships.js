// The Ships screen's words (HULL-1, HULL-2, LOOK-3), kept pure so Node tests
// them. The screen itself is ships-ui.js; the rules are in web/engine/hulls.js.
import { coins } from './shipyard.js';

// A hull's stats in plain words, one short line each, set against the other hulls.
export function statWords(data, id) {
  const h = data.hulls[id], turns = Object.values(data.hulls).map(x => x.turnDegPerSec), sizes = Object.values(data.hulls).map(x => x.radiusPx);
  const guns = h.startWeapons.map(w => data.weapons[w.id].name + (w.level > 1 ? ` level ${w.level}` : ''));
  return [
    `${h.hull} hull`,
    `Speed ${h.speedPxPerSec}, turns ${h.turnDegPerSec < Math.max(...turns) ? 'slowly' : 'fast'}`,
    h.radiusPx === Math.min(...sizes) ? 'Smallest to hit' : h.radiusPx === Math.max(...sizes) ? 'Easiest to hit' : 'A bit easier to hit',
    `Starts with ${guns.join(' and ')}`,
  ];
}

// `v` is one entry of shipsView. The button says why when it is off.
export const buttonWords = v => (v.picked ? 'Picked' : v.owned ? 'Pick' : v.canBuy ? `Buy for ${v.price}` : `Need ${v.short} more`);
export const priceWords = v => (v.owned ? 'Yours' : coins(v.price));

export const askWords = (data, id) => `Buy the ${data.hulls[id].name} for ${coins(data.hulls[id].price)}?${data.meta.refundHulls ? '' : ' A ship can\'t be sold back.'}`;

// What just happened; `r` is what changeShips returned.
export function shipsMessage(data, cmd, id, r) {
  if (r.error === 'notSaved') return `Couldn't save: this phone's storage is full or blocked. ${cmd === 'buy' ? 'Nothing was bought and no doubloons were spent.' : 'Nothing was changed.'}`;
  if (r.error) return '';
  if (cmd === 'buy') return `The ${data.hulls[id].name} is yours. You sail it from the next run on. Saved.`;
  if (cmd === 'pick') return `You sail the ${data.hulls[id].name} from the next run on. Saved.`;
  return cmd === 'sail' ? `${data.look.sails[id]} sails. Saved.` : `${data.look.trims[id]} flag and trim. Saved.`;
}
