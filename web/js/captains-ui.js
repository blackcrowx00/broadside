// The Captains screen (CAPN and KEEP rules), opened from the Ships screen, and the Message in a Bottle, opened in
// port. Every change is saved before it shows (save.js); if the save fails, nothing changes and the screen says so.
import { captainsView, keepsakesView, keepsakeKind, stowable } from '../engine/captains.js';
import { command } from '../engine/sim.js';
import { changeCaptains, loadSave } from './save.js';
import { flowEvent } from './flow.js';
import { createLock, lockOpen, lockAllows } from './picker.js';
import { meter } from './progress.js';
import { setIcon } from './icons.js';
import { coins } from './shipyard.js';
import { captainGives, captainCosts, deedWords } from './captains.js';

const NOT_SAVED = "Couldn't save: phone storage is full or blocked. Nothing was changed.";

export function createCaptainsUI({ data, storage, flow, getSave, setSave, getSim }) {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const icon = id => { const c = el('canvas', 'icon'); c.dataset.scale = '2'; c.setAttribute('aria-hidden', 'true'); setIcon(c, id); return c; };
  const lock = createLock(data.levelUp.inputLockSec), nowSec = () => performance.now() / 1000;
  let message = '', failed = false;

  const cards = captainsView(data, getSave()).map(({ id, name }) => {
    const card = el('div', 'part'), btn = el('button', 'buy'), deed = el('span', 'cost');
    card.append(icon(id), el('b', '', name), el('span', 'what gives', captainGives(data, id)), el('span', 'what costs', captainCosts(data, id)), deed, btn);
    btn.addEventListener('click', () => change('pick', id));
    $('captaincards').append(card);
    return { card, btn, deed };
  });

  function render() {
    const save = getSave(), keeps = keepsakesView(data, save);
    $('captainsbank').textContent = `${coins(save.doubloons)} to spend`;
    captainsView(data, save).forEach((v, k) => {
      const c = cards[k];
      c.card.classList.toggle('on', v.on); c.card.classList.toggle('shut', !v.open);
      c.deed.textContent = v.open ? '' : deedWords(v);
      meter(c.btn, v.open ? null : { share: v.done / v.deed.count, words: `${v.done.toLocaleString('en')} of ${v.deed.count.toLocaleString('en')}` }, v.on ? 'Sailing' : 'Choose'); // PROG-4
      c.btn.disabled = v.on || !v.open;
      c.btn.setAttribute('aria-label', `${v.name}: ${c.btn.textContent}`);
    });
    $('keepq').textContent = keeps.length ? 'Keepsakes: take one along on every run' : 'Keepsakes: in port, stow something in a bottle to find it here';
    $('keepcards').replaceChildren(...keeps.map(v => {
      const b = el('button', 'keep'), words = v.owned ? (v.on ? 'Taken along' : 'Take along') : v.short ? `Need ${v.short} more` : `Buy for ${v.price}`;
      const text = el('span'); text.append(el('b', '', v.name), el('i', '', words));
      b.append(icon(v.id), text); b.classList.toggle('on', v.on); b.disabled = !v.owned && v.short > 0;
      if (v.owned) b.setAttribute('aria-pressed', String(v.on));
      b.addEventListener('click', () => change(v.owned ? 'take' : 'buy', v.id));
      return b;
    }));
    $('keepq').hidden = !!message; $('captainsmsg').textContent = message; $('captainsmsg').classList.toggle('failed', failed);
  }

  function change(cmd, id) {
    if (flow.mode !== 'captains' || !lockAllows(lock, nowSec())) return;
    const r = changeCaptains(storage, data, cmd, id), name = data.captains.list[id] ? data.captains.list[id].name : (data.weapons[id] || data.crew[id]).name;
    setSave(r.save); failed = r.error === 'notSaved';
    message = failed ? NOT_SAVED : r.error ? '' : cmd === 'pick' ? `${name} takes the wheel. Saved.` : cmd === 'buy' || r.on ? `${name} comes along from the next run on. Saved.` : `${name} stays at home. Saved.`;
    lockOpen(lock, nowSec());
    render();
    const at = document.activeElement;
    if (!at || at === document.body || at.disabled) $('captainsback').focus({ preventScroll: true });
  }
  $('captainsback').addEventListener('click', () => flowEvent(flow, 'captainsBack')); // always works
  $('shipscaptains').addEventListener('click', () => {
    if (flowEvent(flow, 'captains') !== 'captains') return;
    setSave(loadSave(storage, data)); // what the phone holds now
    message = ''; failed = false; lockOpen(lock, nowSec()); render();
  });

  // KEEP-1, KEEP-2: the bottle. The save is written first; only then is this run's bottle gone.
  function renderBottle() {
    const sim = getSim();
    $('bottleitems').replaceChildren(...stowable(data, sim, getSave()).map(id => {
      const b = el('button', 'keep'), text = el('span');
      text.append(el('b', '', (data.weapons[id] || data.crew[id]).name), el('i', '', keepsakeKind(data, id) === 'crew' ? 'Crew' : 'Weapon'));
      b.append(icon(id), text);
      b.addEventListener('click', () => {
        if (flow.mode !== 'bottle' || !lockAllows(lock, nowSec()) || sim.stowed) return;
        const r = changeCaptains(storage, data, 'stow', id);
        setSave(r.save);
        if (r.error) { $('bottlemsg').textContent = r.error === 'notSaved' ? NOT_SAVED : ''; return; }
        command(sim, 'stow', id);
        flowEvent(flow, 'bottleBack');
      });
      return b;
    }));
  }
  $('bottlebtn').addEventListener('click', () => { if (flowEvent(flow, 'bottle') === 'bottle') { $('bottlemsg').textContent = ''; lockOpen(lock, nowSec()); } });
  $('bottleback').addEventListener('click', () => flowEvent(flow, 'bottleBack'));
  return { render, renderBottle };
}
