// The gamepad at work (GPAD rules): reads the browser's gamepads once a frame, steers, moves between a screen's
// buttons and presses them the way a tap does, so every lock and confirm step still counts. The thinking is in gamepad.js.
import { BTN, createPadState, padFrame, nextBox, nearestBox } from './gamepad.js';
import { flowEvent } from './flow.js';

// GPAD-4: what "back" presses on each screen: the first of these that shows. A screen that isn't here has no way back.
export const BACK = {
  news: '#newslater', full: '#fullback', move: '#moveback', account: '#accountback', backups: '#backupsback', update: '#updatekeep', voyage: '#voyageback', log: '#logback', playtest: '#testback', paused: '#continue', chest: '#chestgo',
  shop: '#shopback', shipyard: '#yardback', ships: '#shipsno, #shipsback', kept: '#keptback', sail: '#sailback', strength: '#strengthback', storm: '#stormback', captains: '#captainsback', bottle: '#bottleback',
  hauls: '#haulno, #haulback', fittings: '#partsback', museum: '#museumback', combos: '#combosback', cat: '#catback', caveStart: '#caveback', caveAsk: '#cavestay', caveDeal: '#cavewalkon', cavePaused: '#caveon',
  tavern: '[data-tavleave]', tide: '[data-tavback]', wheel: '[data-tavback]', bones: '[data-tavback]', kegs: '[data-tavback]', wager: '[data-tavback]', island: '#isleback',
};
const FIRST = { title: '[data-leg]' }; // where a screen's choice starts, if not at its first button

export function createGamepad({ data, flow, input, screens, island, port, cave }) {
  const cfg = data.gamepad, st = createPadState(), $ = id => document.getElementById(id);
  let on = false, at = null, atMode = '', lamp = null, pushed = null; // pushed: the button the player moved to last
  const shows = el => !el.disabled && el.getClientRects().length > 0; // not offsetParent: the island's buttons are fixed
  const show = v => { if (v !== on) { on = v; document.body.classList.toggle('padon', v); } };
  addEventListener('pointerdown', () => show(false), true); // GPAD-6: the marks go when a finger or a key takes over
  addEventListener('keydown', () => show(false), true);
  // GPAD-5: the one in use is gone. The browser may say so before or after a frame finds it missing: whichever is first counts.
  function gone() { if (on) { flowEvent(flow, 'blur'); input.reset(); } show(false); }
  addEventListener('gamepaddisconnected', e => { if (e.gamepad && e.gamepad.index === st.index) { st.index = -1; gone(); } });

  const buttons = root => [...root.querySelectorAll('button, input[type=range]')].filter(shows);
  const box = el => el.getBoundingClientRect();
  function go(el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  // The button now marked, or a new one if it went away: the one nearest to where it was, or the screen's first.
  function marked(root, mode) {
    let all = buttons(root);
    const now = document.activeElement;
    // GPAD-3: a tavern's Leave can cost the stake, so it is never marked by itself, not even when it is all there is
    // (the kegs swap) and the game puts its own focus there.
    let el = all.includes(now) && (now === pushed || !now.matches('[data-tavleave]')) ? now : null;
    if (!el) {
      const safe = all.filter(b => !b.matches('[data-tavleave]')), main = safe.filter(b => !b.closest('header'));
      all = main.length ? main : safe;
      if (!all.length) { if (now && now !== document.body) now.blur(); return null; }
      el = at && atMode === mode ? all[nearestBox(at, all.map(box))] : (FIRST[mode] && all.find(b => b.matches(FIRST[mode]))) || all[0];
      go(el);
    }
    if (el !== pushed) pushed = null;
    at = box(el); atMode = mode;
    return el;
  }
  function move(root, el, dir) {
    if (!el) { const b = buttons(root)[0]; if (b) go(pushed = b); else if (dir === 'up' || dir === 'down') roll(root, dir === 'up' ? -1 : 1, 40); return; }
    if (el.type === 'range' && (dir === 'left' || dir === 'right')) { // the stake
      el.value = Number(el.value) + (dir === 'right' ? 1 : -1); el.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    const all = buttons(root).filter(b => b !== el), i = nextBox(box(el), all.map(box), dir);
    if (i >= 0) go(pushed = all[i]); else if (dir === 'up' || dir === 'down') roll(root, dir === 'up' ? -1 : 1, 40); // words below the last button
  }
  function roll(root, way, px) {
    const el = [root, ...root.querySelectorAll('*')].find(x => x.scrollHeight > x.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(x).overflowY));
    if (el) el.scrollTop += way * px;
  }
  // GPAD-7: nobody touches the screen now, so ask the phone to keep it on while sailing or walking.
  async function awake(want) {
    if (!navigator.wakeLock || want === !!lamp) return;
    if (!want) { const l = lamp; lamp = null; if (l.release) l.release().catch(() => {}); return; }
    const mine = lamp = {};
    try { const l = await navigator.wakeLock.request('screen'); if (lamp === mine) { lamp = l; l.addEventListener('release', () => { if (lamp === l) lamp = null; }); } else l.release().catch(() => {}); } catch { /* not allowed: lamp stays set, so it isn't asked for every frame */ }
  }

  return {
    get on() { return on; },
    frame(dt) {
      let pads = null;
      try { pads = navigator.getGamepads ? navigator.getGamepads() : null; } catch { /* not allowed here */ }
      const mode = flow.mode, quay = port.walking, had = st.index >= 0, was = on, p = padFrame(st, pads, quay ? 'quay' : mode, dt, cfg); // walking in port, or its list (PORT-8)
      if (had && !p) gone();
      input.stick(p ? p.vec : null);
      if (p && p.used) show(true);
      const walking = mode === 'cave', outside = mode === 'play' || walking || quay || mode === 'island';
      awake(!!p && on && (mode === 'play' || walking));
      cave.pad(walking && p ? { fire: p.held.has(BTN.fire) || p.held.has(BTN.trigger), bomb: p.pressed.has(BTN.back), eat: p.pressed.has(BTN.eat), use: p.pressed.has(BTN.use) } : null); // GPAD-8
      if (!p || !on || mode === 'rotate') return;
      if (p.pressed.has(BTN.start) && ['play', 'paused', 'cave', 'cavePaused'].includes(mode)) { flowEvent(flow, 'pauseKey'); input.reset(); return; } // GPAD-2
      const back = () => { for (const q of (BACK[mode] || '').split(', ').filter(Boolean)) { const b = [...document.querySelectorAll(q)].find(shows); if (b) { b.click(); return; } } };
      if (mode === 'island') { if (p.pressed.has(BTN.use)) island.key({ code: 'Enter' }); else if (p.pressed.has(BTN.back)) back(); }
      if (quay && p.pressed.has(BTN.use)) port.key({ code: 'KeyE', target: {} });
      if (outside) return;
      const root = screens[mode] && $(screens[mode]);
      if (!root || root.hidden) return;
      const el = marked(root, mode);
      if (!was) return; // GPAD-6: the marks were off, so this press only brings them back
      if (p.scroll) roll(root, p.scroll, 600 * dt);
      if (p.pressed.has(BTN.back)) { if (mode === 'port') port.back(); else back(); } // the open list closes; the port itself has no way back
      else if (el && p.pressed.has(BTN.use)) { if (el.type !== 'range') el.click(); }
      else if (p.dir) move(root, el, p.dir);
    },
  };
}
