// What a weapon grows into, in words, for the cards and the pause screen (EVO-16, EVO-17). Pure, so Node tests it.
import { allRecipes } from '../engine/sim.js';

const recipeFor = (data, id) => data.evo.recipes.find(r => r.weapon === id);
// The final form of weapon `id` once it is at `level`, and what is still missing; '' if it can't come any more.
export function formLine(data, run, id, level) {
  const r = recipeFor(data, id), E = data.evo;
  if (!r || run.banished.includes(id) || run.banished.includes(r.crew)) return '';
  const aboard = run.crew.some(c => c.id === r.crew), needs = [];
  if (!aboard && run.crew.length >= data.slots.crew) return ''; // no place left for them

  if (level < E.weaponLevel) needs.push(`level ${E.weaponLevel}`);
  if (!aboard) needs.push(data.crew[r.crew].name);
  const what = needs.length ? `needs ${needs.join(' and ')}` : run.openSea ? 'beat a whirlpool boss' : run.leg < E.minLeg ? `in a chest from leg ${E.minLeg}` : 'open a chest';
  return `${E[r.becomes].name}: ${what}`;
}
// The line on a card: a weapon's own final form, or the one a new crew member is for.
export function cardForm(data, run, item) {
  if (item.kind === 'newWeapon' || item.kind === 'weaponLevel') return formLine(data, run, item.id, item.level || 1);
  if (item.kind !== 'newCrew') return '';
  const r = data.evo.recipes.find(x => x.crew === item.id);
  if (!r || run.banished.includes(r.weapon) || run.weapons.some(w => w.from === r.weapon || w.also === r.weapon)) return '';
  return `For ${data.evo[r.becomes].name}, with ${data.weapons[r.weapon].name}`;
}
// EVO-17: the ship's weapons, as [name, level, line].
export const weaponList = (data, run) => run.weapons.map(w => {
  if (!w.from) return { id: w.id, name: data.weapons[w.id].name, level: `${w.level}/${data.weapons.maxLevel}`, line: formLine(data, run, w.id, w.level) };
  const r = allRecipes(data).find(x => x.becomes === w.id);
  return { id: w.id, name: data.evo[w.id].name, level: 'Final form', line: r && r.with ? `${data.weapons[r.weapon].name} + ${data.weapons[r.with].name}` : `was ${data.weapons[w.from].name}` };
});
