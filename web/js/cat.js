// The Ship's Cat's picture, and its screen on the start island (CAT-2 to CAT-4): tap a hat or a bow to try it on, then buy it,
// put it on or take it off. The rules are in web/engine/cat.js.
import { cleanCat, catSits } from '../engine/cat.js';
import * as FOOT from '../art/sprites/foot.js';
import { createSpriteBank } from './sprites.js';
import { flowEvent } from './flow.js';
import { setIcon } from './icons.js';
import { coins } from './shipyard.js';
import { toPrice, meter } from './progress.js';
import { changeCat } from './save.js';
import { createLock, lockOpen, lockAllows } from './picker.js';

// `put(sprite, frame, x, y, flip)` draws a sprite by its anchor. The cat as it stands, with what it wears.
export function drawCat(put, data, c, wear, tick) {
  const sec = tick / data.sim.tickHz, cos = Math.cos(c.face), sin = Math.sin(c.face), side = Math.abs(cos) >= Math.abs(sin) * 0.9;
  const spr = catSits(data, c) ? FOOT.catSit : side ? FOOT.catEast : sin < 0 ? FOOT.catNorth : FOOT.catSouth, flip = spr === FOOT.catEast && cos < 0;
  put(spr, spr === FOOT.catSit ? (sec % 3 < 0.4 ? 1 : 0) : c.moving ? Math.floor(sec * spr.fps) % spr.frames.length : 0, c.x, c.y, flip);
  for (const kind of ['bow', 'hat']) if (wear[kind]) { const [x, y] = spr.wear[kind], dx = x - spr.anchor[0]; put(FOOT[wear[kind]], 0, c.x + (flip ? -dx : dx), c.y + y - spr.anchor[1]); }
}

// CAT-3: what the button does with the thing being tried on, and the line above it.
export function thingState(data, save, id) {
  if (!id) return { button: '', words: 'Tap a hat or a bow to try it on.', off: true };
  const { name, price, kind } = data.cat.things[id], c = cleanCat(data, save.cat);
  if (c.own.includes(id)) return { button: c[kind] === id ? 'Take off' : 'Put on', words: `${name}. It's yours.`, off: false };
  return { button: `Buy for ${price}`, words: `${name}. Looks only.`, off: save.doubloons < price, bar: toPrice(save.doubloons, price) };
}

export function createCatUI({ data, storage, flow, getSave, setSave }) {
  const $ = id => document.getElementById(id), lock = createLock(data.levelUp.inputLockSec), now = () => performance.now() / 1000;
  let tried = '', failed = false, bank = null;
  const cells = Object.entries(data.cat.things).map(([id, t]) => {
    const b = document.createElement('button');
    b.dataset.thing = id;
    b.innerHTML = '<canvas class="icon" data-scale="3" aria-hidden="true"></canvas><span></span><small></small>';
    setIcon(b.querySelector('canvas'), id, FOOT[id]); b.querySelector('span').textContent = t.name;
    b.addEventListener('click', () => { tried = tried === id ? '' : id; failed = false; show(); });
    $('catthings').append(b);
    return { id, b, t };
  });
  function show() {
    const save = getSave(), c = cleanCat(data, save.cat), st = thingState(data, save, tried), wear = { ...c, ...(tried ? { [data.cat.things[tried].kind]: tried } : {}) };
    $('catbank').textContent = coins(save.doubloons);
    for (const { id, b, t } of cells) { const on = c[t.kind] === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(tried === id)); b.querySelector('small').textContent = on ? 'On' : c.own.includes(id) ? 'Yours' : String(t.price); }
    $('cattext').textContent = failed ? "That couldn't be saved on this phone, so nothing was changed." : st.words;
    $('catdo').hidden = !tried; $('catdo').disabled = st.off; $('catdo').setAttribute('aria-label', st.button);
    $('catdo').textContent = st.button; $('catbar').hidden = !st.bar; meter($('catbar'), st.bar || null);
    bank ||= createSpriteBank();
    const g = $('catlook').getContext('2d'); g.clearRect(0, 0, 24, 26);
    drawCat((spr, k, x, y, flip) => bank.draw(g, spr, spr.frames[k], x, y, flip), data, { x: 12, y: 24, face: 0, moving: false, still: Infinity }, wear, data.sim.tickHz);
  }
  $('catback').addEventListener('click', () => flowEvent(flow, 'catBack')); // always works
  $('catdo').addEventListener('click', () => {
    if (flow.mode !== 'cat' || !tried || !lockAllows(lock, now())) return;
    const owned = cleanCat(data, getSave().cat).own.includes(tried), r = changeCat(storage, data, owned ? 'wear' : 'buy', tried);
    setSave(r.save); failed = r.error === 'notSaved'; lockOpen(lock, now()); show();
    if (!failed && owned && !r.error && !r.on) { tried = ''; show(); $('catback').focus({ preventScroll: true }); } // off, so not tried on either
  });
  return { show, open() { tried = ''; failed = false; lockOpen(lock, now()); show(); } };
}
