// The Captain's Log screen (LOG rules), opened from the Voyage log. Reads the save only.
import * as ENEMIES from '../art/sprites/enemies.js';
import * as BOSS from '../art/sprites/boss.js';
import { foeTypes } from '../engine/sim.js';
import { flowEvent } from './flow.js';
import { setIcon, iconFor } from './icons.js';
import { shipPicture } from './ship-sprites.js';
import { PAGES, logPage, pageCount } from './logbook.js';

export function createLogUI({ data, flow, getSave }) {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const { types, defs } = foeTypes(data), sprites = Object.fromEntries(types.map((t, i) => [t, ENEMIES[defs[i].sprite] || BOSS[defs[i].sprite]]));
  let page = 'ships';
  const tabs = Object.entries(PAGES).map(([id, name]) => {
    const b = el('button', '', name); b.dataset.page = id;
    b.addEventListener('click', () => { page = id; render(); $('logpage').scrollTop = 0; });
    $('logtabs').append(b);
    return b;
  });
  function picture(e) {
    const c = el('canvas', 'icon'); c.dataset.scale = '2'; c.setAttribute('aria-hidden', 'true');
    if (page === 'ships') shipPicture(c, data, e.id, getSave().paint, 1);
    else if (page === 'foes') { c.dataset.scale = '1'; setIcon(c, e.id, sprites[e.id]); }
    else setIcon(c, iconFor({ id: e.id }));
    return c;
  }
  function render() {
    const save = getSave(), list = logPage(data, save, page);
    for (const b of tabs) b.setAttribute('aria-pressed', String(b.dataset.page === page));
    $('logcount').textContent = pageCount(data, save, page);
    $('logpage').dataset.page = page;
    $('logpage').replaceChildren(...(list.length ? list.map(e => {
      const card = el('div', 'entry'), words = el('div');
      words.append(el('b', '', e.title || e.name), el('span', '', e.line));
      if (e.title) { card.append(words); return card; }
      if (e.of) { const st = el('span', 'stars', '★'.repeat(e.stars) + '☆'.repeat(e.of - e.stars)); st.setAttribute('aria-label', `${e.stars} of ${e.of} stars`); st.setAttribute('role', 'img'); words.insertBefore(st, words.lastChild); }
      const pic = el('div', 'pic'); pic.append(picture(e)); card.append(pic, words); card.classList.toggle('missing', !e.got);
      return card;
    }) : [el('p', '', 'No runs yet. Your ten best will stand here.')]));
  }
  $('logbtn').addEventListener('click', () => { if (flowEvent(flow, 'log') === 'log') render(); });
  $('logback').addEventListener('click', () => flowEvent(flow, 'logBack'));
  return { render };
}
