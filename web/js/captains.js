// The Captains screen's words (CAPN rules), kept pure so Node tests them. The screen is captains-ui.js.
import { effectWords } from './fittings.js';

export function captainGives(data, id) {
  const c = data.captains.list[id], more = effectWords(c.gives);
  return [c.weapon ? `Brings the ${data.weapons[c.weapon].name}` : '', more].filter(Boolean).join(', ') || 'Plain sailing: nothing more, nothing less';
}
export const captainCosts = (data, id) => effectWords(data.captains.list[id].costs);
export function deedWords({ deed }) {
  const n = deed.count.toLocaleString('en');
  return { sunk: `Sink ${n} foes in all`, legs: `Finish ${n} legs in all`, whirls: `Beat ${n} whirlpool bosses`, gold: `Earn ${n} gold at sea in all`, level: `Reach level ${n} in one run`, wins: 'Sink Fort Barnacle' }[deed.key];
}
// CAPN-3: who will sail with you after this run, in one short line for the results.
export function captainWords(data, ids) {
  const names = ids.map(id => data.captains.list[id].name);
  return !names.length ? '' : names.length === 1 ? `${names[0]} will sail with you now! See Ships.` : `${names.length} new captains will sail with you now! See Ships.`;
}
