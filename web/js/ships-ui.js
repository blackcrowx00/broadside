// The Ships screen (HULL-1, HULL-2, SHIP-1, LOOK-3), opened from the title and the
// Shipyard: a row of hulls to swipe along, in the current paint, with their stats, Buy
// (after a confirm step) or Pick, the next level, and the paint. Every change is saved before it shows
// (save.js); if the save fails, nothing changes and the screen says so. The
// words are in ships.js.
import { shipsView, topLevel } from '../engine/hulls.js';
import { LEGEND, PALETTES } from '../art/palettes.js';
import * as HULL_ART from '../art/sprites/player.js';
import { changeShips, loadSave } from './save.js';
import { flowEvent } from './flow.js';
import { createLock, lockOpen, lockAllows } from './picker.js';
import { shipPicture } from './ship-sprites.js';
import { paintView, pennantOf } from './looks.js';
import { meter, lookProgress, badgeProgress, buyProgress } from './progress.js';
import { looksOf, lockedWords, lookTitle, lookOpensAt } from './badges.js';
import { FLAG_ART } from './menu-art.js';
import { createSpriteBank } from './sprites.js';
import { PATTERNS, goldCloth } from './patterns.js';
import { coins } from './shipyard.js';
import { relight } from './relight.js';
import { statWords, specialWords, nextWords, levelButton, buttonWords, priceWords, askWords, shipsMessage } from './ships.js';

const PREVIEW_SCALE = 2, BIG_SCALE = 5 / 3, BIG_PX = 52; // CSS px per art px; smaller for a drawing wider than BIG_PX, so it keeps off the words
const { SAIL_DYES, TRIM_DYES } = HULL_ART;
const ink = code => PALETTES.sunny.colors[LEGEND[code]];
const SUNNY = PALETTES.sunny.colors.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));

// A look's little picture: the flag or figurehead itself, or its pattern on a piece of sail in the paint now on.
export function lookPicture(c, kind, id, paint) {
  const flag = FLAG_ART[id], sail = SAIL_DYES[paint.sail], trim = TRIM_DYES[kind === 'flag' ? pennantOf(paint) : paint.trim], col = code => ink(code);
  const head = kind === 'bow' && HULL_ART.sloop.bows[id] && HULL_ART.sloop.bows[id][1].rows;
  [c.width, c.height] = kind === 'bow' ? (head ? [head[0].length, head.length] : [12, 12]) : kind === 'flag' ? (flag ? [flag.w, flag.h] : [10, 9]) : [15, 8];
  const g = c.getContext('2d'), dot = (x, y, code) => { g.fillStyle = col(code); g.fillRect(x, y, 1, 1); };
  const lit = (rows, down = 0) => relight(rows, SUNNY, (x, y, ...rgb) => { g.fillStyle = `rgb(${rgb})`; g.fillRect(x, y + down, 1, 1); }); // LOOK-9
  if (kind === 'bow') { lit(head || Array.from({ length: 12 }, (_, y) => (y === 6 ? '...oooooo...' : '.'.repeat(12)))); return; }
  if (kind === 'flag') { if (flag && flag.frames[0].data) g.drawImage(createSpriteBank('sunny').get(flag.frames[0]), 0, 0); else if (flag) lit(flag.frames[0]); else lit(['OOOOOO....', 'OPPPPPOOO.', 'OPPPPPPPPO', 'OPPPPPOOO.', 'OOOOOO....'].map(r => [...r].map(ch => trim[ch] || ch).join('')), 2); return; }
  for (let y = 0; y < 8; y++) for (let x = 0; x < 15; x++) dot(x, y, id === 'gold' ? goldCloth('S', x, y) : PATTERNS[id] && PATTERNS[id](x, y) ? trim.P || 'P' : sail.S || 'S');
}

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
  let showPicked = false; // just opened: bring the picked ship into view

  const cards = shipsView(data, getSave()).map(({ id, name }) => {
    const card = el('div', 'hullcard'), pic = el('canvas', 'icon'), words = el('div', 'words');
    pic.setAttribute('role', 'img');
    pic.dataset.hull = id;
    words.append(el('b', '', name));
    const stats = statWords(data, id).map(() => el('span', 'what')), guns = stats.at(-1), special = el('span', 'what special'), next = el('span', 'gives'), says = el('span'), acts = el('div', 'acts');
    const bar = el('span', 'badge');
    const under = el('span', 'under'), price = el('span', 'cost'), pips = el('span', 'pips'), btn = el('button', 'buy'), up = el('button', 'level');
    pips.setAttribute('role', 'img');
    for (let k = 0; k < topLevel(data); k++) pips.append(el('span', 'pip'));
    under.append(price, pips, bar);
    words.append(...stats.slice(0, -1));
    guns.classList.add('guns');
    up.append(says, next); acts.append(btn, up);
    up.addEventListener('click', () => change('level', id));
    btn.addEventListener('click', () => use(id));
    card.append(pic, words, under, guns, special, acts);
    $('hullcards').append(card);
    return { id, name, card, pic, price, btn, stats, special, next, says, pips, up, bar };
  });
  const swatches = ['sail', 'trim', 'pennant'].flatMap(part => paintView(data, getSave(), part).map(({ id, name }) => {
    const btn = el('button', 'swatch'), chip = el('span', 'dye'), dye = (part === 'sail' ? SAIL_DYES : TRIM_DYES)[id];
    chip.setAttribute('aria-hidden', 'true');
    const [dark, mid, light] = (part === 'sail' ? ['c', 's', 'S'] : ['p', 'P', 'l']).map(c => ink(dye[c] || c));
    chip.style.background = `linear-gradient(${light} 0 34%, ${mid} 34% 72%, ${dark} 72%)`;
    btn.dataset.paint = `${part}:${id}`;
    btn.setAttribute('aria-label', part === 'sail' ? `${name} sails` : `${name} ${part === 'trim' ? 'trim' : 'flag'}`);
    btn.append(chip, el('span', '', name));
    btn.addEventListener('click', () => change(part, id));
    $(`${part}paint`).append(btn);
    return { part, id, btn };
  }));

  // BDG-3: the flags and patterns, those not earned yet with the minutes still to sail; CPT-9: the captain's
  // prizes in a row of their own, those not open yet with their level.
  const prize = (kind, id) => kind === 'bow' || lookOpensAt(data, kind, id) > 0;
  const looks = ['bow', 'pattern', 'flag'].flatMap(kind => looksOf(data, getSave(), kind).filter(l => !l.salvage).map(({ id, name }) => {
    const btn = el('button', 'swatch look'), pic = el('canvas'), words = el('span', '', name);
    pic.setAttribute('aria-hidden', 'true');
    btn.dataset.paint = `${kind}:${id}`;
    btn.append(pic, words);
    btn.addEventListener('click', () => change(kind, id));
    $(prize(kind, id) ? 'prizepaint' : kind === 'flag' ? 'flagpaint' : 'patternpaint').append(btn);
    return { kind, id, btn, pic, words };
  }));
  function render() {
    const save = getSave();
    $('shipsbank').textContent = `${coins(save.doubloons)} to spend`;
    shipsView(data, save).forEach((v, i) => {
      const c = cards[i];
      shipPicture(c.pic, data, v.id, save.paint, HULL_ART[v.id].w > BIG_PX ? BIG_SCALE : PREVIEW_SCALE); // LOOK-3: the paint shows at once
      c.card.classList.toggle('on', v.picked);
      meter(c.price, v.owned ? null : buyProgress(data, save, v, v.price), priceWords(v)); // PROG-3
      c.price.hidden = v.owned; c.pips.hidden = c.up.hidden = !v.owned; // SHIP-1: only an owned ship has levels to buy
      statWords(data, v.id, v.level).forEach((line, k) => { c.stats[k].textContent = line; });
      c.bar.hidden = !v.owned; meter(c.bar, badgeProgress(data, save, v.id)); // BDG-6, PROG-2
      c.special.textContent = specialWords(data, v.id, v.level);
      c.next.textContent = nextWords(data, v);
      c.pips.setAttribute('aria-label', `Level ${v.level} of ${topLevel(data)}`);
      [...c.pips.children].forEach((p, k) => p.classList.toggle('on', k < v.level));
      c.says.textContent = levelButton(v);
      c.up.disabled = v.levelCost == null || v.levelShort > 0 || !!asking;
      c.up.setAttribute('aria-label', c.up.disabled ? `${v.name} level: ${levelButton(v)}` : `Buy level ${v.level + 1} for the ${v.name}, ${coins(v.levelCost)}: ${nextWords(data, v)}`);
      c.btn.textContent = buttonWords(v);
      c.btn.disabled = v.picked || !(v.owned || v.canBuy) || !!asking;
      c.btn.setAttribute('aria-label', v.picked ? `${v.name}: picked` : v.owned ? `Pick the ${v.name}` : v.canBuy ? `Buy the ${v.name} for ${coins(v.price)}` : `${v.name}: ${buttonWords(v)}`);
    });
    if (showPicked && $('hullcards').clientWidth) {
      showPicked = false;
      const row = $('hullcards'), card = cards.find(c => c.card.classList.contains('on')).card;
      row.scrollLeft = card.offsetLeft - row.offsetLeft - (row.clientWidth - card.offsetWidth) / 2;
    }
    for (const s of swatches) {
      const on = (s.part === 'pennant' ? pennantOf(save.paint) : save.paint[s.part]) === s.id;
      s.btn.setAttribute('aria-pressed', String(on));
      s.btn.classList.toggle('on', on);
    }
    for (const kind of ['bow', 'pattern', 'flag']) for (const l of looksOf(data, save, kind).filter(x => !x.salvage)) {
      const s = looks.find(x => x.kind === kind && x.id === l.id), on = (save.paint[kind] || 'plain') === l.id;
      lookPicture(s.pic, kind, l.id, save.paint);
      s.btn.classList.toggle('on', on); s.btn.classList.toggle('locked', l.left > 0);
      s.btn.setAttribute('aria-pressed', String(on));
      meter(s.words, lookProgress(data, save, l), l.name); // PROG-1
      s.btn.setAttribute('aria-label', l.left ? lockedWords(data, l) : lookTitle(l));
    }
    $('shipsmsg').textContent = message || 'Paint is free and covers all your ships. Swipe up for flags, sail patterns and captain\'s prizes.';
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
    if (id) $('shipsask').scrollIntoView({ block: 'nearest' }); // it may be below the edge of a short screen
    (id ? $('shipsno') : cards.find(c => c.id === from).btn).focus({ preventScroll: true });
  }
  function use(id) {
    const v = shipsView(data, getSave()).find(x => x.id === id);
    if (v.owned) change('pick', id); else if (v.canBuy) ask(id);
  }
  // Tabbing to a button brings its whole card into view (a tap already sees it).
  $('hullcards').addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) e.target.closest('.hullcard').scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  $('shipsno').addEventListener('click', () => ask(''));
  $('shipsyes').addEventListener('click', () => { if (asking) change('buy', asking); });
  $('shipsback').addEventListener('click', () => flowEvent(flow, 'shipsBack')); // always works

  return {
    render,
    open() {
      if (flowEvent(flow, 'ships') !== 'ships') return;
      showPicked = true;
      setSave(loadSave(storage, data)); // what the phone holds now
      asking = message = '';
      failed = false;
      lockOpen(lock, nowSec());
      render();
      $('ships').scrollTop = 0;
    },
  };
}
