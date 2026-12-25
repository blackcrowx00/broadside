// The Storm level screen (DIAL rules), opened from the title once a run is won: less, more, and what each step
// does. Every change is saved before it shows (save.js).
import { stormOpen, pickedStorm, topStorm } from '../engine/tempest.js';
import { changeCaptains, loadSave } from './save.js';
import { flowEvent } from './flow.js';

export function createStormUI({ data, storage, flow, getSave, setSave }) {
  const $ = id => document.getElementById(id);
  let failed = false;
  const steps = data.tempest.steps.map(s => { const li = document.createElement('li'); li.textContent = s.words; $('stormsteps').append(li); return li; });

  function render() {
    const save = getSave(), n = pickedStorm(data, save), open = stormOpen(data, save), top = topStorm(data);
    $('stormnum').textContent = String(n);
    $('stormless').disabled = n <= 0; $('stormmore').disabled = n >= open;
    $('stormpay').textContent = n ? `Runs pay ${n * data.tempest.doubloonPct}% more doubloons.` : 'Calm seas: the usual run.';
    steps.forEach((li, k) => { li.classList.toggle('on', k < n); li.classList.toggle('shut', k >= open); });
    $('stormmsg').textContent = failed ? "Couldn't save: phone storage is full or blocked. Nothing was changed." : n === open && open < top ? `Sink Fort Barnacle at level ${open} to open level ${open + 1}.` : '';
  }
  function turn(by) {
    if (flow.mode !== 'storm') return;
    const r = changeCaptains(storage, data, 'storm', pickedStorm(data, getSave()) + by);
    setSave(r.save); failed = r.error === 'notSaved';
    render();
  }
  $('stormless').addEventListener('click', () => turn(-1));
  $('stormmore').addEventListener('click', () => turn(1));
  $('stormback').addEventListener('click', () => flowEvent(flow, 'stormBack')); // always works
  $('stormbtn').addEventListener('click', () => { if (flowEvent(flow, 'storm') === 'storm') { setSave(loadSave(storage, data)); failed = false; render(); } });
  return { render };
}
