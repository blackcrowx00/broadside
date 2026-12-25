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

// CHEST-4, CHEST-7: how long this reveal stays up by itself.
export const revealFor = (data, r) => (r.items ? data.chest.manyRevealSec : data.chest.revealSec);
// CHEST-7: what the screen calls a chest with this many prizes.
<<<<<<< HEAD
export const chestHead = r => (r.kind === 'evolution' ? (r.with ? 'Union!' : 'Evolution!') : r.items && r.items.length > 3 ? `Salvage Haul! ${r.items.length} upgrades` : r.items ? `Big haul! ${r.items.length} upgrades` : 'Treasure chest!');
=======
export const chestHead = r => (r.kind === 'evolution' ? 'Evolution!' : r.items && r.items.length > 3 ? `Huge haul! ${r.items.length} upgrades` : r.items ? `Big haul! ${r.items.length} upgrades` : 'Treasure chest!');
>>>>>>> agent/skua/chests

// The reveal's title, tag line and what it gives.
export function chestText(data, reveal) {
  switch (reveal && reveal.kind) {
    case 'evolution': {
      const e = data.evo[reveal.becomes] || {};
      const from = data.weapons[reveal.from], crew = reveal.with ? data.weapons[reveal.with] : data.crew[reveal.crew]; // UNI-3
      return { title: e.name || reveal.becomes, tag: reveal.with ? 'Two weapons in one!' : 'Evolution!', body: `${from ? from.name : reveal.from} + ${crew ? crew.name : reveal.crew}: ${evoBlurb(e)}${reveal.with ? ' It frees a weapon slot.' : ''}` };
    }
    case 'upgrade': return cardText(data, reveal.item);
    case 'gold': return { title: 'Gold', tag: 'Treasure', body: `+${reveal.gold} gold` };
  }
  return { title: '?', tag: '', body: '' };
}

// What an evolution does, in words, from its data (EVO-5, EVO-6, EVO-8 to EVO-14).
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
  if (e.boltSec) out.push(`lightning strikes the toughest foe every ${e.boltSec} s`);
  if (e.gatherSec) out.push(`every ${e.gatherSec} s all gems fly to you`);
  if (e.extraHooks) out.push(plus(e.extraHooks, 'hook'));
  if (e.whipDamage) out.push('each drag ends in a whip crack that hurts every foe near');
  if (e.radiusMult) out.push('bigger chains');
  if (e.holdSec) out.push(`foes they hit stop dead for ${e.holdSec} s`);
  if (e.ramDamage) out.push(`foes that touch you take ${e.ramDamage} damage`);
  if (e.ramShots) out.push(`and set off a fan of ${e.ramShots} balls`);
  if (e.extraBoarders) out.push(plus(e.extraBoarders, 'boarder'), 'and they fight on until no foe is in reach');
  if (e.cones) out.push(`every blast fires ${e.cones} ways at once`);
  if (e.extraFlares) out.push(plus(e.extraFlares, 'flare'), 'aimed at the toughest foes');
  if (e.hopPx) out.push('every shell leaps on once more and blasts again');
  if (e.kegShare) out.push('every shell leaves a powder keg where it lands');
  if (e.trailSec) out.push('the parrots trail fire over the water');
  if (e.starDamage) out.push('and each lands with a blast');
  return out.length ? `${out.join(', ')}.` : 'a new weapon.';
}
const plus = (n, what) => `+${n} ${what}${n === 1 ? '' : 's'}`;
const ordinal = n => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;
