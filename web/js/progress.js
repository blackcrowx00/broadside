// Progress bars (PROG rules): how far a flag, a sail pattern, a ship or an upgrade is, as { share (0 to 1), words },
// or null when there is nothing left to fill. Kept pure so Node tests them; `meter` puts one behind its words.
import { cleanXp, costOf, levelAt } from '../engine/captain.js';
import { minutesOf, flagMinutes, sailMinutes } from './badges.js';

const num = n => n.toLocaleString('en');
const part = (have, need, unit) => ({ share: Math.max(0, Math.min(1, have / need)), words: `${num(Math.min(have, need))}/${num(need)}${unit}` });
// All the XP that reaches captain level `level`.
export const xpFor = (data, level) => { let sum = 0; for (let k = 2; k <= level; k++) sum += costOf(data, k); return sum; };
const toLevel = (data, save, level) => part(cleanXp(save.captainXp), xpFor(data, level), ' XP');
// What costs doubloons fills with the ones you have; once you can pay, its price shows as before.
export const toPrice = (bank, price) => (price == null || !price || bank >= price ? null : part(bank, price, ''));

// PROG-1: a look not earned yet (`l` from looksOf).
export function lookProgress(data, save, l) {
  if (!l.left) return null;
  if (l.level) return { ...toLevel(data, save, l.level), words: `Lv ${levelAt(data, save.captainXp)}/${l.level}` };
  return l.hull ? part(minutesOf(data, save, l.hull), l.kind === 'flag' ? flagMinutes(data, l.hull) : sailMinutes(data, l.hull), '') : null; // minutes, as the line under them says
}
// PROG-2: a ship's badge: first its flag, then its sail pattern, then full.
export function badgeProgress(data, save, hull) {
  const min = minutesOf(data, save, hull), flag = flagMinutes(data, hull), full = sailMinutes(data, hull);
  if (min >= full) return { share: 1, words: 'Flag and sails' };
  const p = part(min, min < flag ? flag : full, ' min');
  return { ...p, words: `${min < flag ? 'Flag' : 'Sails'} ${p.words}` };
}
// PROG-3: a ship, a Shipyard rank or a Fitting (`v` from its view): the way to its level, then to its price.
export const buyProgress = (data, save, v, price) => (v.locked || v.why === 'locked' ? toLevel(data, save, v.opens) : toPrice(save.doubloons, price));

export function meter(el, p, words = '') {
  el.classList.toggle('progbar', !!p);
  el.textContent = p ? p.words : words;
  if (p) el.style.setProperty('--p', `${Math.round(100 * p.share)}%`);
}
