// The Shipyard screen (META-3 to META-6), opened from the title and the
// results. It shows the bank, buys ranks, for good (META-4). Every change is saved before it shows (save.js); if the save fails,
// nothing changes and the screen says so. The words are in shipyard.js.
import { yardView, gunPicks, cleanGuns } from '../engine/shipyard.js';
import { startingWeapons, armShip, levelOf } from '../engine/hulls.js';
import { buyInYard, changeGun, loadSave } from './save.js';
import { flowEvent } from './flow.js';
import { createLock, lockOpen, lockAllows } from './picker.js';
import { meter, buyProgress } from './progress.js';
import { setIcon, iconFor } from './icons.js';
import { coins, effectWords, buyWords, costWords, yardMessage, gunMessage } from './shipyard.js';

// getSave/setSave: main.js's copy of the save, used by the title and by new runs.
const GUN_WORDS = { deckCannons: 'Deck', grapeshot: 'Grape', harpoonLine: 'Hook' }; // short enough for a 44 px button on an iPhone SE
export function createShipyardUI({ data, storage, flow, getSave, setSave }) {
  const $ = id => document.getElementById(id);
  const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  // A tap that opened the screen or bought a rank never also buys what comes next.
  const lock = createLock(data.levelUp.inputLockSec);
  const nowSec = () => performance.now() / 1000;
  const ready = () => flow.mode === 'shipyard' && lockAllows(lock, nowSec());
  let message = '', failed = false, picking = false; // `picking`: the starting guns are up in place of the cards (META-11)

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

  // META-11: a row of every weapon for each gun, the first button for the ship's own (or no second gun).
  const picks = ['gunfirst', 'gunsecond'].flatMap((row, slot) => [null, ...Object.keys(data.weapons).filter(id => data.weapons[id].kind)].map(id => {
    const btn = el('button', 'swatch'), icon = el('canvas'), words = el('span'), name = id ? data.weapons[id].name : slot ? 'None' : 'Own gun';
    icon.dataset.scale = '1.5'; icon.setAttribute('aria-hidden', 'true');
    words.textContent = GUN_WORDS[id] || name.replace(/^(Powder|Signal|Boarding) | (Familiar|Shot|Gun)$/g, '');
    btn.dataset.gun = `${slot}:${id || ''}`; btn.setAttribute('aria-label', name);
    btn.append(icon, words); if (id) setIcon(icon, iconFor({ id })); else icon.hidden = true;
    btn.addEventListener('click', () => choose(slot, id));
    $(row).append(btn);
    return { slot, id, btn };
  }));
  function choose(slot, id) {
    if (!ready()) return;
    const r = changeGun(storage, data, slot, id), save = r.save;
    setSave(save);
    if (r.error === 'same') return;
    const own = data.hulls[save.hull].randomWeapon ? [{ id: null, level: data.hulls[save.hull].randomWeapon }] : startingWeapons(data, save.hull, levelOf(data, save, save.hull));
    message = gunMessage(data, slot, id, r, armShip(own, cleanGuns(data, save.ranks, save.guns)), save.hull);
    failed = r.error === 'notSaved';
    lockOpen(lock, nowSec());
    render();
  }
  $('yardguns').addEventListener('click', () => { if (!ready()) return; picking = !picking; message = ''; failed = false; lockOpen(lock, nowSec()); render(); });

  function render() {
    const save = getSave();
    const n = gunPicks(data, save.ranks), guns = cleanGuns(data, save.ranks, save.guns);
    $('yardguns').hidden = !n; $('yardguns').textContent = picking ? 'Upgrades' : 'Starting guns';
    $('yardcards').hidden = picking; $('gunpick').hidden = !picking; $('gunsecond').hidden = n < 2;
    for (const p of picks) { const on = p.slot < n && guns[p.slot] === p.id; p.btn.classList.toggle('on', on); p.btn.setAttribute('aria-pressed', String(on)); }
    $('yardbank').textContent = `${coins(save.doubloons)} to spend`;
    yardView(data, save).forEach((v, k) => {
      const c = cards[k];
      c.pips.setAttribute('aria-label', `Rank ${v.rank} of ${v.max}`);
      [...c.pips.children].forEach((p, i) => p.classList.toggle('on', i < v.rank));
      c.now.textContent = `Now: ${effectWords(data, v.id, v.rank)}`;
      c.next.textContent = v.why === 'max' ? '' : `Next: ${effectWords(data, v.id, v.rank + 1)}`;
      meter(c.cost, buyProgress(data, save, v, v.cost), costWords(v)); // PROG-3
      c.buy.textContent = buyWords(v);
      c.buy.disabled = !v.canBuy;
      c.buy.setAttribute('aria-label', v.canBuy ? `Buy ${v.name} rank ${v.rank + 1} for ${coins(v.cost)}` : `${v.name}: ${buyWords(v)}`);
    });
    $('yardmsg').textContent = message || (picking ? 'These come aboard every ship from the next run on.' : 'Ranks last for good and help every new run.');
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
      picking = false;
      lockOpen(lock, nowSec());
      render();
    },
  };
}
