// The Fittings screen (FIT rules), opened from the Ships screen: a card for each part, with what it
// gives and what it costs, to buy, fit or take off. Every change is saved before it shows (save.js);
// if the save fails, nothing changes and the screen says so. The words are in fittings.js.
import { fittingsView } from '../engine/fittings.js';
import { changeFittings, loadSave } from './save.js';
import { flowEvent } from './flow.js';
import { createLock, lockOpen, lockAllows } from './picker.js';
import { meter, buyProgress } from './progress.js';
import { setIcon } from './icons.js';
import { coins } from './shipyard.js';
import { givesWords, costsWords, fitButton, fitState, slotWords, fittingsMessage } from './fittings.js';

export function createFittingsUI({ data, storage, flow, getSave, setSave }) {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const lock = createLock(data.levelUp.inputLockSec);
  const nowSec = () => performance.now() / 1000;
  let message = '', failed = false;

  const cards = fittingsView(data, getSave()).map(({ id, name }) => {
    const card = el('div', 'part'), icon = el('canvas', 'icon'), state = el('span', 'cost'), btn = el('button', 'buy');
    icon.dataset.scale = '2'; icon.setAttribute('aria-hidden', 'true');
    card.append(icon, el('b', '', name), el('span', 'what gives', givesWords(data, id)), el('span', 'what costs', costsWords(data, id)), state, btn);
    btn.addEventListener('click', () => change(id));
    setIcon(icon, id);
    $('partcards').append(card);
    return { card, state, btn };
  });

  function render() {
    const save = getSave(), view = fittingsView(data, save);
    $('partsbank').textContent = `${coins(save.doubloons)} to spend`;
    view.forEach((v, k) => {
      const c = cards[k];
      c.card.classList.toggle('on', v.on);
      meter(c.state, v.owned ? null : buyProgress(data, save, v, v.price), fitState(v)); // PROG-3
      c.btn.textContent = fitButton(v);
      c.btn.disabled = v.locked || (v.owned ? !v.on && v.full : !v.canBuy);
      c.btn.setAttribute('aria-label', `${v.name}: ${fitButton(v)}`);
    });
    $('partsmsg').textContent = message || `${slotWords(data, view)}. The same parts go on whichever ship you sail.`;
    $('partsmsg').classList.toggle('failed', failed);
  }

  function change(id) {
    if (flow.mode !== 'fittings' || !lockAllows(lock, nowSec())) return;
    const cmd = fittingsView(data, getSave()).find(v => v.id === id).owned ? 'fit' : 'buy';
    const r = changeFittings(storage, data, cmd, id);
    setSave(r.save);
    message = fittingsMessage(data, cmd, id, r);
    failed = r.error === 'notSaved';
    lockOpen(lock, nowSec());
    render();
    const at = document.activeElement;
    if (!at || at === document.body || at.disabled) $('partsback').focus({ preventScroll: true });
  }
  $('partsback').addEventListener('click', () => flowEvent(flow, 'fittingsBack')); // always works
  $('shipsparts').addEventListener('click', () => {
    if (flowEvent(flow, 'fittings') !== 'fittings') return;
    setSave(loadSave(storage, data)); // what the phone holds now
    message = ''; failed = false;
    lockOpen(lock, nowSec());
    render();
  });
  return { render };
}
