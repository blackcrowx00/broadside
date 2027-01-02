// How strong the Open Sea is to be (OSEA-20): the question after "Open Sea", one button for each strength in the game
// data. What the buttons say is pure, so Node tests it.
import { asksStrength } from '../engine/opensea.js';
import { createLock, lockOpen, lockAllows } from './picker.js';
import { flowEvent } from './flow.js';

// { id, name, words, last } for each, softest first; `last`: the one last sailed. None if there is nothing to ask (OSEA-21).
export const strengthCards = (data, save) => (asksStrength(data) ? Object.entries(data.openSea.strengths).map(([id, { name, words }]) => ({ id, name, words, last: save.seaStrength === id })) : []);

export function createStrengthUI({ data, flow, getSave, sail }) {
  const $ = id => document.getElementById(id), lock = createLock(data.levelUp.inputLockSec), now = () => performance.now() / 1000;
  const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  function render() {
    lockOpen(lock, now()); // a double tap on "Open Sea" must not choose one
    $('strengths').replaceChildren(...strengthCards(data, getSave()).map(c => {
      const b = document.createElement('button'); b.className = `voyage${c.last ? ' on' : ''}`; b.dataset.strength = c.id;
      b.append(el('b', c.name), el('span', c.words), ...(c.last ? [el('i', 'Sailed last')] : []));
      b.addEventListener('click', () => { if (flow.mode === 'strength' && lockAllows(lock, now())) sail(c.id); });
      return b;
    }));
  }
  $('strengthback').addEventListener('click', () => flowEvent(flow, 'strengthBack'));
  return { render };
}
