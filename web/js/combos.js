// The old gunner on the start island (ISLE-8): every final form, what it takes and what it does. Reads the save only.
import { allRecipes } from '../engine/sim.js';
import { cleanLog } from '../engine/logbook.js';
import { evoBlurb } from './chest.js';
import { flowEvent } from './flow.js';
import { setIcon, iconFor } from './icons.js';

// The recipes in data order: { id, name, needs, does, made }. `made` as the Captain's Log counts it (LOG-3).
export function comboList(data, save) {
  const have = cleanLog(data, save.log).have;
  return allRecipes(data).map(r => {
    const blurb = evoBlurb(data.evo[r.becomes]);
    return { id: r.becomes, name: data.evo[r.becomes].name, needs: `${data.weapons[r.weapon].name} + ${(data.weapons[r.with] || data.crew[r.crew]).name}`, both: !!r.with, does: blurb[0].toUpperCase() + blurb.slice(1), made: have.includes(r.becomes) };
  });
}
export const comboHow = data => `Get the weapon to level ${data.evo.weaponLevel} with its crew member aboard, or two weapons to level ${data.evo.unionLevel}. Then open a chest on leg ${data.evo.minLeg} or later, or a whirlpool boss's on the ${data.openSea.name}.`;
export const comboCount = list => { const n = list.filter(c => c.made).length; return n === list.length ? `All ${n} made!` : `${n} of ${list.length} made`; };

export function createCombosUI({ data, flow, getSave }) {
  const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  $('combosback').addEventListener('click', () => flowEvent(flow, 'combosBack'));
  return {
    show() {
      const list = comboList(data, getSave());
      $('comboscount').textContent = comboCount(list);
      $('comboshow').textContent = comboHow(data);
      $('combolist').replaceChildren(...list.map(c => {
        const li = el('li', c.made ? 'made' : ''), pic = el('canvas', 'icon'), words = el('div');
        li.dataset.combo = c.id; pic.dataset.scale = '2'; pic.setAttribute('aria-hidden', 'true'); setIcon(pic, iconFor({ id: c.id }));
        words.append(el('b', '', c.name), el('span', 'needs', c.needs), el('span', '', c.does));
        if (c.made) words.firstChild.append(el('i', '', ' ✓ Made'));
        li.append(pic, words);
        return li;
      }));
      $('combolist').scrollTop = 0;
    },
  };
}
