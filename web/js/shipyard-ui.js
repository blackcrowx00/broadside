// The Shipyard screen (META-3 to META-6), opened from the title and the
// results. It shows the bank, buys ranks and refunds them all (after a confirm
// step). Every change is saved before it shows (save.js); if the save fails,
// nothing changes and the screen says so. The words are in shipyard.js.
import { yardView, refundValue } from '../engine/shipyard.js';
import { changeShipyard, loadSave } from './save.js';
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
  let asking = false; // the Refund All confirm step is up
  let message = '', failed = false;

  const cards = yardView(data, getSave()).map(({ id, name, max }) => {
    const card = el('div', 'upgrade');
    const icon = el('canvas', 'icon'); icon.dataset.scale = '2'; icon.setAttribute('aria-hidden', 'true');
    const title = el('b'); title.textContent = name;
    const pips = el('span', 'pips'); pips.setAttribute('role', 'img');
    for (let k = 0; k < max; k++) pips.append(el('span', 'pip'));
    const now = el('span', 'what'), next = el('span', 'what next'), cost = el('span', 'cost'), buy = el('button', 'buy');
    buy.addEventListener('click', () => change('buy', id));
    card.append(icon, title, pips, now, next, cost, buy);
    setIcon(icon, iconFor({ id }));
    $('yardcards').append(card);
    return { id, pips, now, next, cost, buy };
  });

  function render() {
    const save = getSave(), back = refundValue(data, save);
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
    $('yardmsg').textContent = asking ? `Refund every rank, ship level and fitting? You get ${coins(back)} back.` : message || 'Ranks last for good and help every new run.';
    $('yardmsg').classList.toggle('failed', failed && !asking);
    $('yardrefund').hidden = asking;
    $('yardrefund').disabled = !back;
    $('yardrefund').textContent = back ? `Refund All (${back})` : 'Refund All: nothing to refund';
    $('yardyes').hidden = $('yardno').hidden = !asking;
    $('yardyes').textContent = `Yes, refund ${back}`;
  }

  function change(cmd, id) {
    if (!ready()) return;
    const r = changeShipyard(storage, data, cmd, id);
    setSave(r.save);
    asking = false;
    message = yardMessage(data, cmd, id, r);
    failed = r.error === 'notSaved';
    lockOpen(lock, nowSec());
    render();
    // The button just used may be off or gone now: keep the keyboard on the screen, on the harmless Back.
    const at = document.activeElement;
    if (!at || at === document.body || at.disabled || !at.offsetParent) $('yardback').focus({ preventScroll: true });
  }
  function ask(on) {
    if (!ready()) return;
    asking = on;
    lockOpen(lock, nowSec());
    render();
    $(on ? 'yardno' : 'yardrefund').focus({ preventScroll: true });
  }
  $('yardrefund').addEventListener('click', () => ask(true));
  $('yardno').addEventListener('click', () => ask(false));
  $('yardyes').addEventListener('click', () => change('refund'));
  $('yardback').addEventListener('click', () => flowEvent(flow, 'shipyardBack')); // always works

  return {
    render,
    open() {
      if (flowEvent(flow, 'shipyard') !== 'shipyard') return;
      setSave(loadSave(storage, data)); // what the phone holds now
      asking = failed = false;
      message = '';
      lockOpen(lock, nowSec());
      render();
    },
  };
}
