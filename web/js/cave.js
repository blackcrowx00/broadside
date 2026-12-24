// The cave's words (CAVE rules), kept pure so Node tests them. The screens are cave-ui.js.
import { doubloonsFor } from '../engine/cavetrip.js';
import { bossAt } from '../engine/cavespots.js';
import { treasureWorth, weaponOf, sharpOf, whyNot, dealOpen } from '../engine/cave.js';

// CAVE-17, CAVE-35: how far you see on a dark level, in pixels: clear up to the first, nothing past the second. Null anywhere else.
export const sightPx = (data, special) => (special === 'dark' ? data.cave.special.dark.seePx.map(v => v + data.cave.parrot.seeMorePx) : null);

export const nearWords = { up: 'Leave the cave', down: 'Climb down', hole: 'Jump in', trader: 'Trade', shrine: 'Look closer', raft: 'Take the raft', shore: 'Step ashore', cart: 'Ride the cart' };
export const leverWords = o => `Pull the ${o.sign} lever`; // CAVE-39
export const takeWords = s => `Take ${weaponOf(s, s.arm0.kind).name}`; // CAVE-24
export const prizeWords = (data, s, prize = s.chest.prize) => ({
  sword: s.arm === 'sword' ? `You found the ${weaponOf(s).name}!` : `Better metal! Now it's a ${weaponOf(s).name}.`, health: `A hearty meal! +${data.cave.chest.maxHealth} most health.`,
  treasure: `The treasure! ${treasureWorth(s)} gold. Climb out with it, or go deeper if you dare.`,
}[prize] || gearSays(data.cave.gear[prize], s.gear[prize]));
const gearSays = (g, n) => (g ? `${g.name}${n > 1 ? ` ${n}` : ''}! ${g.what}` : '');
// What you carry, for the pause and the results screens (CAVE-16).
export const gearWords = (data, gear) => Object.entries(data.cave.gear).filter(([k]) => gear[k]).map(([k, g]) => `${g.name} ${gear[k]}`).join(' · ');

// What to say about an event, or ''.
export function caveSays(data, s, e) {
  const extra = s.special ? data.cave.special[s.special].say : s.site ? data.cave.sites.kinds[s.site].say : ''; // CAVE-17
  const boss = data.cave.foes[bossAt(data.cave, s.level)]?.name; // CAVE-19, CAVE-30
  if (boss && s.level !== data.cave.levels && (e.k === 'arrive' || e.k === 'fell')) return `${e.k === 'fell' ? 'You fell to level' : 'Level'} ${s.level}. ${boss} guards the way down.`;
  if (e.k === 'arrive' && extra) return `Level ${s.level}. ${extra}`;
  if (e.k === 'fell' && extra) return `You fell to level ${s.level}. ${extra}`;
  if (e.k === 'arrive') return s.level === data.cave.levels ? `The bottom! Something guards the treasure.` : `Level ${s.level}, ${s.is.band.name}`;
  if (e.k === 'fell' && s.level === data.cave.levels) return `You fell to the bottom! Something guards the treasure.`;
  if (e.k === 'fell') return `You fell ${e.n} levels, to level ${s.level}, ${s.is.band.name}!`;
  if (e.k === 'boss') return `${boss} wakes!`;
  if (e.k === 'calls') return `${boss} calls for help!`;
  if (e.k === 'locked') return `Locked. Beat ${boss} first.`;
  if (e.k === 'bossBeaten') return `${boss} is beaten! The chest is yours.`;
  if (e.k === 'way' && s.level === data.cave.levels) return `${boss} is beaten! And the cave goes on below.`; // CAVE-37
  if (e.k === 'barred') return s.puzzle.kind === 'levers' ? `The door shows three signs: ${s.puzzle.order.join(', ')}.` : s.puzzle.stones.length > 1 ? 'A barred door. Push each stone onto a plate.' : 'A barred door. Push the stone onto the plate.'; // CAVE-39
  if (e.k === 'wrongLever') return 'Clunk. The levers spring back. Look at the signs on the door.';
  if (e.k === 'lever' && !s.puzzle.open) return `Click! ${e.n} of ${s.puzzle.order.length}.`;
  if (e.k === 'sunk' && !s.puzzle.open) return 'The stone sinks into its plate. One more!';
  if (e.k === 'vault') return 'The barred door swings open!';
  if (e.k === 'gift') return prizeWords(data, s, e.prize);
  if (e.k === 'relic') return `${data.cave.relics[e.id].name}! It's in your museum now.`; // CAVE-36
  if (e.k === 'way') return e.hole ? 'A hole opened in the floor!' : 'You found the way down!';
  if (e.k === 'took') return `${weaponOf(s).name}: ${weaponOf(s).what}`; // CAVE-24
  if (e.k === 'stole') return e.n ? `A monkey took ${e.n} gold! Catch it and get back double.` : 'A monkey went through your pockets!'; // CAVE-34
  if (e.k === 'gone' && e.n) return 'The monkey got away.';
  if (e.k === 'bites') return 'That chest has teeth!'; // CAVE-33
  if (e.k === 'deal') return { greed: 'Gold glitters everywhere. The foes growl.', fury: 'Your blade hums. Your gun falls silent.', path: 'The idol drinks. The way on is open!' }[e.kind];
  if (e.k === 'secret') return 'A secret room!'; // CAVE-26
  if (e.k === 'sharper') return `Sharper! It hits ${sharpOf(s) * data.cave.sharpen.pct}% harder now.`; // CAVE-27
  if (e.k === 'got' && e.kind === 'ore' && sharpOf(s) < data.cave.sharpen.most) return `Ore: ${s.ore % data.cave.sharpen.ore} of ${data.cave.sharpen.ore} to sharpen your weapon.`;
  if (e.k === 'got' && e.kind === 'gem') return 'A gem!';
  if (e.k === 'got' && e.bag) return 'Food for later.'; // CAVE-29
  if (e.k === 'chest') return prizeWords(data, s);
  return '';
}
// The trader's stall and the shrine (CAVE-31, CAVE-32): the title, the text and the buttons.
export function dealWords(data, s) {
  const C = data.cave;
  if (s.spot.kind === 'shrine') {
    const D = C.deals[s.spot.deal], open = dealOpen(s);
    return { title: D.name, text: `${D.what}${open ? ' Will you take the deal?' : ' But the way on is open already.'}`, buttons: open ? [{ name: 'Take the deal', what: '', can: true }] : [] };
  }
  return { title: 'A trader in the dark', text: `"Gold is gold, up there or down here." You have ${s.gold} gold.`, buttons: s.spot.wares.map(w => {
    const g = w.kind === 'gear' ? C.gear[w.gear] : C.wares[w.kind], why = whyNot(s, w);
    return { name: g.name, what: g.what, price: { sold: 'Sold', full: 'You have enough', gold: `${w.price} gold: too much` }[why] || `${w.price} gold`, can: !why };
  }) };
}
export const armWords = s => `${weaponOf(s).name}${sharpOf(s) ? ` +${sharpOf(s)}` : ''}`;
const ofAll = (data, l) => (l > data.cave.levels ? `Level ${l}` : `Level ${l} of ${data.cave.levels}`); // CAVE-37: the Deep Below has no last one
export const levelWords = (data, s) => (s.special === 'infested' && s.foes.length ? `${ofAll(data, s.level)} · ${s.foes.length} to beat` : ofAll(data, s.level));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const worth = (data, gold) => plural(doubloonsFor(data, gold), 'doubloon', 'doubloons');
export const askWords = (data, s) => `You have ${s.gold} gold, worth ${worth(data, s.gold)}.${s.treasure ? ' The treasure is yours!' : s.level < data.cave.levels ? ` The treasure is still down there, on level ${data.cave.levels}.` : s.level === data.cave.levels ? ' The treasure is still down here.' : ''}`;

// The start screen (CAVE-22, CAVE-23).
export const tripWords = (data, t) => `Go on: level ${t.level} · ${armWords({ data, gear: {}, ...t })} · ${t.gold} gold`;
export const bestWords = (data, c) => [c.treasures ? `Treasures: ${c.treasures}` : '', c.best && (!c.treasures || c.best > data.cave.levels) ? `Deepest: ${c.best}` : ''].filter(Boolean).join(' · ');
// CAVE-38: today, as the phone's own clock has it.
export const dayOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const dayName = day => `${MONTHS[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8))}`;
export const dayWords = (c, day) => `Today everyone in the family gets this same cave, from level 1.${c.day && c.day.day === day ? ` Your best so far: level ${c.day.deepest}, ${c.day.gold} gold.` : ' Who gets the deepest?'}`;
export const startHere = 'You can start here from now on.';

// `banked` is false for a test trip, `saved` if the phone couldn't keep it.
export function caveResultWords(data, r, { banked = true, saved = true } = {}) {
  const min = Math.floor(r.sec / 60), time = `${min}:${String(Math.floor(r.sec % 60)).padStart(2, '0')}`;
  const tail = !banked ? ' Test trip: nothing is saved.' : !saved ? " Couldn't save: this phone's storage is full or blocked." : '';
  return {
    title: r.ending === 'out' ? (r.treasure ? 'You got the treasure out!' : 'Safe in the daylight') : r.ending === 'dead' ? 'Lost in the cave' : 'You gave up',
    text: (r.ending === 'out' ? `You brought up ${r.gold} gold: ${worth(data, r.gold)}.` : `You kept ${r.gold} of the ${r.found} gold you found: ${worth(data, r.gold)}.`) + tail,
    count: `${r.day ? `Cave of the day, ${dayName(r.day)} · ` : ''}Deepest level ${r.deepest}${r.deepest > data.cave.levels ? '' : ` of ${data.cave.levels}`} · ${time} · ${plural(r.beaten, 'foe', 'foes')} beaten · ${plural(r.smashed, 'thing', 'things')} smashed${r.relics.map(k => ` · ${data.cave.relics[k].name} found`).join('')}${r.boss ? ` · ${data.cave.foes[data.cave.boss].name} beaten` : r.bosses ? ` · ${plural(r.bosses, 'boss', 'bosses')} beaten` : ''} · ${r.sword}${r.sharp ? ` +${r.sharp}` : ''}${Object.values(r.gear).some(Boolean) ? ` · ${gearWords(data, r.gear)}` : ''}`,
    seed: `Cave seed ${r.seed}`,
  };
}
