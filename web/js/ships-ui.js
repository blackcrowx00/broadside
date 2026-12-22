// The Ships screen (HULL-1, HULL-2, LOOK-3), opened from the title and the
// Shipyard: the three hulls in the current paint with their stats, Buy (after a
// confirm step) or Pick, and the paint. Every change is saved before it shows
// (save.js); if the save fails, nothing changes and the screen says so. The
// words are in ships.js.
import { shipsView } from '../engine/hulls.js';
import { LEGEND, PALETTES } from '../art/palettes.js';
import { SAIL_DYES, TRIM_DYES } from '../art/sprites/player.js';
import { changeShips, loadSave } from './save.js';
import { flowEvent } from './flow.js';
import { createLock, lockOpen, lockAllows } from './picker.js';
import { createSpriteBank } from './sprites.js';
import { dressShip, drawShip } from './ship-sprites.js';
import { paintView } from './looks.js';
import { coins } from './shipyard.js';
import { statWords, buttonWords, priceWords, askWords, shipsMessage } from './ships.js';

const PREVIEW = { dir: 1, scale: 2 }; // seen from the side, bow a little toward the viewer; CSS px per art px
const ink = code => PALETTES.sunny.colors[LEGEND[code]];

// getSave/setSave: main.js's copy of the save, used by the title and by new runs.
export function createShipsUI({ data, storage, flow, getSave, setSave }) {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  // A tap that opened the screen or changed something never also does what comes next.
  const lock = createLock(data.levelUp.inputLockSec);
  const nowSec = () => performance.now() / 1000;
  const ready = () => flow.mode === 'ships' && lockAllows(lock, nowSec());
  let asking = ''; // the hull the confirm step is up for
  let message = '', failed = false;

  const cards = shipsView(data, getSave()).map(({ id, name }) => {
    const card = el('div', 'hullcard'), pic = el('canvas', 'icon'), words = el('div', 'words');
    pic.setAttribute('role', 'img');
    pic.dataset.hull = id;
    words.append(el('b', '', name));
    const lines = statWords(data, id), price = el('span', 'cost'), btn = el('button', 'buy');
    for (const line of lines.slice(0, -1)) words.append(el('span', 'what', line));
    words.append(price);
    btn.addEventListener('click', () => use(id));
    card.append(pic, words, el('span', 'what guns', lines.at(-1)), btn);
    $('hullcards').append(card);
    return { id, name, card, pic, price, btn };
  });
  const swatches = ['sail', 'trim'].flatMap(part => paintView(data, getSave(), part).map(({ id, name }) => {
    const btn = el('button', 'swatch'), chip = el('span', 'dye'), dye = (part === 'sail' ? SAIL_DYES : TRIM_DYES)[id];
    chip.setAttribute('aria-hidden', 'true');
    const [dark, mid, light] = (part === 'sail' ? ['c', 's', 'S'] : ['p', 'P', 'l']).map(c => ink(dye[c] || c));
    chip.style.background = `linear-gradient(${light} 0 34%, ${mid} 34% 72%, ${dark} 72%)`;
    btn.dataset.paint = `${part}:${id}`;
    btn.setAttribute('aria-label', part === 'sail' ? `${name} sails` : `${name} flag and trim`);
    btn.append(chip, el('span', '', name));
    btn.addEventListener('click', () => change(part, id));
    $(part === 'sail' ? 'sailpaint' : 'trimpaint').append(btn);
    return { part, id, btn };
  }));

  // LOOK-3: the hulls in the paint as it is now, painted again only when it changes.
  let shown = '';
  function preview(paint) {
    const key = `${paint.sail}:${paint.trim}`;
    if (key === shown) return;
    shown = key;
    const bank = createSpriteBank('sunny'), k = Math.max(1, Math.round(PREVIEW.scale * (devicePixelRatio || 1)));
    for (const c of cards) {
      const ship = dressShip(c.id, paint), art = document.createElement('canvas');
      art.width = ship.w; art.height = ship.h;
      drawShip(art.getContext('2d'), bank, ship, ship.anchor[0], ship.anchor[1], PREVIEW.dir, 0, []);
      c.pic.width = ship.w * k; c.pic.height = ship.h * k;
      c.pic.style.width = `${ship.w * PREVIEW.scale}px`; c.pic.style.height = `${ship.h * PREVIEW.scale}px`;
      const g = c.pic.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(art, 0, 0, ship.w * k, ship.h * k);
      c.pic.setAttribute('aria-label', `The ${c.name}, ${data.look.sails[paint.sail]} sails, ${data.look.trims[paint.trim]} flag and trim`);
    }
  }

  function render() {
    const save = getSave();
    $('shipsbank').textContent = `${coins(save.doubloons)} to spend`;
    preview(save.paint);
    shipsView(data, save).forEach((v, i) => {
      const c = cards[i];
      c.card.classList.toggle('on', v.picked);
      c.price.textContent = priceWords(v);
      c.btn.textContent = buttonWords(v);
      c.btn.disabled = v.picked || !(v.owned || v.canBuy) || !!asking;
      c.btn.setAttribute('aria-label', v.picked ? `${v.name}: picked` : v.owned ? `Pick the ${v.name}` : v.canBuy ? `Buy the ${v.name} for ${coins(v.price)}` : `${v.name}: ${buttonWords(v)}`);
    });
    for (const s of swatches) {
      const on = save.paint[s.part] === s.id;
      s.btn.setAttribute('aria-pressed', String(on));
      s.btn.classList.toggle('on', on);
    }
    $('shipsmsg').textContent = message || 'The picked ship sails every new run. Paint is free and covers all your ships.';
    $('shipsmsg').classList.toggle('failed', failed);
    $('paints').hidden = $('shipsmsg').hidden = !!asking;
    $('shipsask').hidden = !asking;
    if (asking) { $('shipsq').textContent = askWords(data, asking); $('shipsyes').textContent = `Yes, buy the ${data.hulls[asking].name}`; }
  }

  function change(cmd, id) {
    if (!ready()) return;
    const r = changeShips(storage, data, cmd, id);
    setSave(r.save);
    if (r.error === 'same') return; // that colour is on already
    asking = '';
    message = shipsMessage(data, cmd, id, r);
    failed = r.error === 'notSaved';
    lockOpen(lock, nowSec());
    render();
    // The button just used may be off or gone now: keep the keyboard on the screen, on the harmless Back.
    const at = document.activeElement;
    if (!at || at === document.body || at.disabled || !at.offsetParent) $('shipsback').focus({ preventScroll: true });
  }
  // Buying asks first: a ship can't be sold back.
  function ask(id) {
    if (!ready()) return;
    const from = asking;
    asking = id;
    lockOpen(lock, nowSec());
    render();
    (id ? $('shipsno') : cards.find(c => c.id === from).btn).focus({ preventScroll: true });
  }
  function use(id) {
    const v = shipsView(data, getSave()).find(x => x.id === id);
    if (v.owned) change('pick', id); else if (v.canBuy) ask(id);
  }
  $('shipsno').addEventListener('click', () => ask(''));
  $('shipsyes').addEventListener('click', () => { if (asking) change('buy', asking); });
  $('shipsback').addEventListener('click', () => flowEvent(flow, 'shipsBack')); // always works

  return {
    render,
    open() {
      if (flowEvent(flow, 'ships') !== 'ships') return;
      setSave(loadSave(storage, data)); // what the phone holds now
      asking = message = '';
      failed = false;
      lockOpen(lock, nowSec());
      render();
    },
  };
}
