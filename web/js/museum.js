// The museum on the start island (CAVE-36): every relic you brought to light, and where the others lie. Reads the save only.
import { cleanCave } from '../engine/cavetrip.js';
import { flowEvent } from './flow.js';
import { setIcon } from './icons.js';

const placeName = (data, n) => (data.cave.bands[n - 1] || data.cave.deep).name;
export const relicWords = (data, id, have) => { const R = data.cave.relics[id], where = placeName(data, R.place); return have.includes(id) ? `${R.name}. ${R.what} Found in ${where}.` : `Not found yet. It lies somewhere in ${where}.`; };
export const countWords = (data, have) => { const all = Object.keys(data.cave.relics).length; return have.length === all ? `All ${all} found!` : `${have.length} of ${all}`; };

export function createMuseumUI({ data, flow, getSave }) {
  const $ = id => document.getElementById(id), have = () => cleanCave(data, getSave().cave).relics || [];
  let picked = '';
  const cells = Object.entries(data.cave.relics).map(([id, R]) => {
    const b = document.createElement('button');
    b.dataset.relic = id;
    b.innerHTML = '<canvas class="icon" data-scale="2" aria-hidden="true"></canvas><span></span>';
    setIcon(b.querySelector('canvas'), id);
    b.addEventListener('click', () => { picked = id; show(); });
    $('relics').append(b);
    return { id, b, name: R.name };
  });
  $('museumback').addEventListener('click', () => flowEvent(flow, 'museumBack'));
  function show() {
    const mine = have();
    $('museumcount').textContent = countWords(data, mine);
    for (const { id, b, name } of cells) { const got = mine.includes(id); b.classList.toggle('missing', !got); b.querySelector('span').textContent = got ? name : '?'; b.setAttribute('aria-label', got ? name : 'Not found yet'); b.setAttribute('aria-pressed', String(id === picked)); }
    $('relictext').textContent = picked ? relicWords(data, picked, mine) : mine.length ? 'Tap one to read about it.' : 'Relics lie deep in the cave. Walk over one and it is yours for good.';
  }
  return { show };
}
