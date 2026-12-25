// The Salvage Haul screen (HAUL rules), opened from the Ships screen: the net, and the looks from the sea to
// put on or to buy by name. Buying asks first. Every change is saved before it shows (save.js). The words are in ships.js.
import { haul, changeShips, loadSave } from './save.js';
import { flowEvent } from './flow.js';
import { createLock, lockOpen, lockAllows } from './picker.js';
import { looksOf, salvageAll, salvaged, lookTitle } from './badges.js';
import { lookPicture } from './ships-ui.js';
import { coins } from './shipyard.js';
import { haulWords, haulMessage, askWords, shipsMessage } from './ships.js';

export function createHaulsUI({ data, storage, flow, getSave, setSave }) {
  const $ = id => document.getElementById(id), B = data.badges;
  const lock = createLock(data.levelUp.inputLockSec), nowSec = () => performance.now() / 1000;
  const ready = () => flow.mode === 'hauls' && lockAllows(lock, nowSec());
  let asking = '', message = '', failed = false, fresh = ''; // `fresh`: the look just brought up

  const btns = salvageAll(data).map(key => {
    const btn = document.createElement('button'), pic = document.createElement('canvas'), words = document.createElement('span');
    btn.className = 'swatch look'; btn.dataset.paint = key; pic.setAttribute('aria-hidden', 'true');
    btn.append(pic, words); btn.addEventListener('click', () => tap(key));
    $('haullooks').append(btn);
    return { key, btn, pic, words };
  });
  const lookOf = (save, key) => { const [kind, id] = key.split(':'); return looksOf(data, save, kind).find(l => l.id === id); };

  function render() {
    const save = getSave(), all = salvaged(data, save).length === salvageAll(data).length, short = B.haulCost - save.doubloons;
    $('haulbank').textContent = `${coins(save.doubloons)} to spend`;
    for (const { key, btn, pic, words } of btns) {
      const l = lookOf(save, key), on = save.paint[l.kind] === l.id;
      lookPicture(pic, l.kind, l.id, save.paint);
      words.textContent = l.left ? `${l.name} ${B.haulPick}` : l.name;
      btn.classList.toggle('on', on); btn.classList.toggle('locked', l.left > 0); btn.classList.toggle('fresh', key === fresh);
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', l.left ? `Buy ${lookTitle(l)} for ${coins(B.haulPick)}` : lookTitle(l));
    }
    $('haulbtn').textContent = all ? 'All found' : short > 0 ? `Need ${short} more` : `Haul (${B.haulCost})`; // HAUL-1, HAUL-4
    $('haulbtn').disabled = all || short > 0;
    $('haulmsg').textContent = message || haulWords(data, save);
    $('haulmsg').classList.toggle('failed', failed);
    $('haulnet').hidden = !!asking; $('haulask').hidden = !asking;
    if (asking) { $('haulq').textContent = askWords(data, asking); $('haulyes').textContent = asking === 'haul' ? 'Yes, haul' : 'Yes, buy it'; }
  }
  function done(r, words) {
    setSave(r.save); asking = ''; message = words; failed = r.error === 'notSaved';
    lockOpen(lock, nowSec()); render();
    const got = btns.find(b => b.key === fresh); (got ? got.btn : $('haulback')).focus({ preventScroll: true });
  }
  function ask(what) { if (!ready()) return; asking = what; lockOpen(lock, nowSec()); render(); (what ? $('haulno') : $('haulback')).focus({ preventScroll: true }); }
  // A look you have goes on (or off, if it is on); one you don't have can be bought.
  function tap(key) {
    if (!ready()) return;
    const l = lookOf(getSave(), key);
    if (l.left) { if (getSave().doubloons < B.haulPick) { fresh = ''; done({ save: getSave() }, `${lookTitle(l)} costs ${coins(B.haulPick)}.`); } else ask(key); return; }
    const id = getSave().paint[l.kind] === l.id ? 'plain' : l.id, r = changeShips(storage, data, l.kind, id);
    fresh = key; done(r, shipsMessage(data, l.kind, id, r));
  }
  // HAUL-1, HAUL-3. The roll is no part of a run, so it isn't seeded.
  function buy() {
    if (!ready() || !asking) return;
    const r = haul(storage, data, Math.random(), asking === 'haul' ? '' : asking);
    fresh = r.look || ''; done(r, haulMessage(data, r));
    if (r.look) { $('haulshow').classList.remove('up'); void $('haulshow').offsetWidth; $('haulshow').classList.add('up'); }
  }
  $('haulbtn').addEventListener('click', () => ask('haul'));
  $('haulno').addEventListener('click', () => ask(''));
  $('haulyes').addEventListener('click', buy);
  $('haulback').addEventListener('click', () => flowEvent(flow, 'haulsBack')); // always works
  $('shipshaul').addEventListener('click', () => {
    if (flowEvent(flow, 'hauls') !== 'hauls') return;
    setSave(loadSave(storage, data)); // what the phone holds now
    asking = message = fresh = ''; failed = false;
    lockOpen(lock, nowSec()); render();
  });
  return { render };
}
