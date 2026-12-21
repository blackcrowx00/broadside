// The chest reveal's browser side, kept pure so Node tests it: the words on
// the screen and when the reveal ends by itself. main.js shows the screen; the
// engine has already decided and applied the reward (CHEST-3).
import { cardText } from './picker.js';

// CHEST-4: the reveal ends by itself `sec` seconds after it opened (real time:
// no ticks run in a reveal), unless a tap ends it sooner.
export const revealOver = (openedAt, nowSec, sec) => nowSec - openedAt >= sec - 1e-9;

// The reveal's title, tag line and what it gives.
export function chestText(data, reveal) {
  switch (reveal && reveal.kind) {
    case 'evolution': {
      const e = data.evo[reveal.becomes] || {};
      const from = data.weapons[reveal.from], crew = data.crew[reveal.crew];
      return { title: e.name || reveal.becomes, tag: 'Evolution!', body: `${from ? from.name : reveal.from} + ${crew ? crew.name : reveal.crew}: ${EVO_BLURB[reveal.becomes] || 'a new weapon.'}` };
    }
    case 'upgrade': return cardText(data, reveal.item);
    case 'gold': return { title: 'Gold', tag: 'Treasure', body: `+${reveal.gold} gold` };
  }
  return { title: '?', tag: '', body: '' };
}

const EVO_BLURB = {
  thunderBattery: 'more shots, and every few volleys a ring of balls all around.',
  blackpowderWake: 'kegs twice as often, and each blast sets off the kegs near it.',
};
