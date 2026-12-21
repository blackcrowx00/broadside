// The chest reveal's browser side, kept pure so Node tests it: the words on
// the screen and when the reveal ends by itself. main.js shows the screen; the
// engine has already decided and applied the reward (CHEST-3).
import { cardText } from './picker.js';

// CHEST-4: the reveal ends by itself `sec` seconds after it opened (real time:
// no ticks run in a reveal), unless a tap ends it sooner.
export const revealOver = (openedAt, nowSec, sec) => nowSec - openedAt >= sec - 1e-9;

// The reveal's own clock: it counts only while the reveal is on screen, so
// turning the phone upright (or the app going to the background) doesn't use it
// up. main.js calls revealTick every frame with the frame time.
export const createRevealClock = () => ({ id: 0, shownSec: 0 });
export function revealTick(clock, revealId, dtSec, showing) {
  if (clock.id !== revealId) { clock.id = revealId; clock.shownSec = 0; }
  if (showing) clock.shownSec += dtSec;
  return clock.shownSec;
}

// The reveal's title, tag line and what it gives.
export function chestText(data, reveal) {
  switch (reveal && reveal.kind) {
    case 'evolution': {
      const e = data.evo[reveal.becomes] || {};
      const from = data.weapons[reveal.from], crew = data.crew[reveal.crew];
      return { title: e.name || reveal.becomes, tag: 'Evolution!', body: `${from ? from.name : reveal.from} + ${crew ? crew.name : reveal.crew}: ${evoBlurb(e)}` };
    }
    case 'upgrade': return cardText(data, reveal.item);
    case 'gold': return { title: 'Gold', tag: 'Treasure', body: `+${reveal.gold} gold` };
  }
  return { title: '?', tag: '', body: '' };
}

// What an evolution does, in words, from its data (EVO-5, EVO-6).
const TIMES = { 2: 'twice', 3: 'three times', 4: 'four times' };
function evoBlurb(e) {
  const out = [];
  if (e.extraShots) out.push(`+${e.extraShots} shot${e.extraShots === 1 ? '' : 's'}`);
  if (e.ringEvery) out.push(`every ${e.ringEvery === 1 ? '' : ordinal(e.ringEvery) + ' '}volley a ring of ${e.ringShots} balls all around`);
  if (e.cooldownMult) {
    const k = 1 / e.cooldownMult, r = Math.round(k * 100) / 100;
    out.push(`kegs ${TIMES[r] || `${r}×`} as often`);
  }
  if (e.chainPx) out.push('each blast sets off the kegs near it');
  return out.length ? `${out.join(', ')}.` : 'a new weapon.';
}
const ordinal = n => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;
