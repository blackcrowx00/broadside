// The Shipyard screen (META-3 to META-6), opened from the title and the
// results. It shows the bank, buys ranks, for good (META-4). Every change is saved before it shows (save.js); if the save fails,
// nothing changes and the screen says so. The words are in shipyard.js.
import { yardView } from '../engine/shipyard.js';
import { buyInYard, loadSave } from './save.js';
import { flowEvent } from './flow.js';
import { createLock, lockOpen, lockAllows } from './picker.js';
import { setIcon, iconFor } from './icons.js';
import { coins, effectWords, buyWords, costWords, yardMessage } from './shipyard.js';

// getSave/setSave: main.js's copy of the save, used by the title and by new runs.
export function createShipyardUI({ data, storage, flow, getSave, setSave }) {
  const $ = id => document.getElementById(id);
  const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  // A tap that opened the screen or bought a rank never also buys what comes next.
  const lock = createLock(data.levelUp.inputLockSec);
  const nowSec = () => performance.now() / 1000;
  const ready = () => flow.mode === 'shipyard' && lockAllows(lock, nowSec());
  let message = '', failed = false;

  const cards = yardView(data, getSave()).map(({ id, name, max }) => {
    const card = el('div', 'upgrade');
    const icon = el('canvas', 'icon'); icon.dataset.scale = '2'; icon.setAttribute('aria-hidden', 'true');
    const title = el('b'); title.textContent = name;
    const pips = el('span', 'pips'); pips.setAttribute('role', 'img');
    for (let k = 0; k < max; k++) pips.append(el('span', 'pip'));
    const now = el('span', 'what'), next = el('span', 'what next'), cost = el('span', 'cost'), buy = el('button', 'buy');
    buy.addEventListener('click', () => change(id));
    card.append(icon, title, pips, now, next, cost, buy);
    setIcon(icon, iconFor({ id }));
    $('yardcards').append(card);
    return { id, pips, now, next, cost, buy };
  });

  function render() {
    const save = getSave();
    $('yardbank').textContent = `${coins(save.doubloons)} to spend`;
    yardView(data, save).forEach((v, k) => {
      const c = cards[k];
      c.pips.setAttribute('aria-label', `Rank ${v.rank} of ${v.max}`);
      [...c.pips.children].forEach((p, i) => p.classList.toggle('on', i < v.rank));
      c.now.textContent = `Now: ${effectWords(data, v.id, v.rank)}`;
      c.next.textContent = v.why === 'max' ? '' : `Next: ${effectWords(data, v.id, v.rank + 1)}`;
      c.cost.textContent = costWords(v);
      c.buy.textContent = buyWords(v);
      c.buy.disabled = !v.canBuy;
      c.buy.setAttribute('aria-label', v.canBuy ? `Buy ${v.name} rank ${v.rank + 1} for ${coins(v.cost)}` : `${v.name}: ${buyWords(v)}`);
    });
    $('yardmsg').textContent = message || 'Ranks last for good and help every new run.';
    $('yardmsg').classList.toggle('failed', failed);
  }

  function change(id) {
    if (!ready()) return;
    const r = buyInYard(storage, data, id);
    setSave(r.save);
    message = yardMessage(data, id, r);
    failed = r.error === 'notSaved';
    lockOpen(lock, nowSec());
    render();
    // The button just used may be off or gone now: keep the keyboard on the screen, on the harmless Back.
    const at = document.activeElement;
    if (!at || at === document.body || at.disabled || !at.offsetParent) $('yardback').focus({ preventScroll: true });
  }
  $('yardback').addEventListener('click', () => flowEvent(flow, 'shipyardBack')); // always works

  return {
    render,
    open() {
      if (flowEvent(flow, 'shipyard') !== 'shipyard') return;
      setSave(loadSave(storage, data)); // what the phone holds now
      failed = false;
      message = '';
      lockOpen(lock, nowSec());
      render();
    },
  };
}
