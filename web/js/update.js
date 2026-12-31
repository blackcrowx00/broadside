// Newer versions of the game (SAFE-7 to SAFE-9): asks the game's own site whether there is one, says on the title how that
// stands, and starts it on a tap. The service worker (web/sw.js) fetches it; hold.js tells what is here. Nothing waits for
// any of this, and nothing in here loads the page anew but a tap.
import { flowEvent } from './flow.js';
import { keptWords, NO_ROOM } from './midrun.js';

const WORDS = { idle: 'Check for update', checking: 'Checking...', newest: 'You have the newest', offline: 'No internet, try later', silent: 'No answer, try later', broken: 'It broke off, try again' };
export const updateWords = ({ is, v, share = 0 }) => (is === 'ready' ? `Update to ${v}` : is === 'starting' ? `Starting ${v}...` : is === 'getting' ? `Getting ${v}...${share > 0 ? ` ${Math.min(99, Math.floor(share * 100))}%` : ''}` : WORDS[is] || '');
// SAFE-9: the screen that asks about a waiting run. `stuck`: its pay couldn't be banked.
export const askWords = (data, v, k, stuck = false) => ({
  title: `Update to ${v}`, run: keptWords(data, k.end),
  why: 'A run is waiting, and it can only be sailed in the version it began in.',
  pays: stuck ? `Its ${k.end.doubloons} doubloons couldn't be banked: ${NO_ROOM} The run is still waiting, and the game was not updated.` : `Keep it, and the update comes when it is over. Ending it banks ${k.end.doubloons} doubloons, as if you had quit.`,
});

// Nothing is going on: the title or the results, also with the phone held upright. Only then may the page be loaded anew.
export const atRest = f => ['title', 'over'].includes(f.mode === 'rotate' ? f.before || 'title' : f.mode);

export function createUpdates({ cfg, hold, register, reload, change, off, still = () => true, now = () => Date.now(), online = () => navigator.onLine !== false, wait = (f, sec) => setTimeout(f, sec * 1000) }) {
  let reg = null, said = 'idle', ready = '', coming = null, starting = '', asked = null, answered = false, busy = false, turn = 0, looking = false, sayings = 0;
  const pause = sec => new Promise(done => wait(done, sec));
  const within = (p, sec, late) => Promise.race([p, pause(sec).then(() => late)]);
  const view = () => (off() || !reg ? { is: 'none' } : starting ? { is: 'starting', v: starting } : ready ? { is: 'ready', v: ready } : said !== 'checking' && coming ? { is: 'getting', ...coming } : { is: said });
  const say = is => { said = is; const n = ++sayings; change(); if (['newest', 'offline', 'silent'].includes(is)) wait(() => { if (n === sayings) say('idle'); }, cfg.saySec); };

  // How it stands on the phone. The worker is looked at before the files: one that has just finished is then seen as whole.
  async function look() {
    const n = ++turn, worker = reg && reg.active ? reg.installing : null, got = await hold.waiting(), part = worker ? await hold.coming() : null;
    if (n !== turn) return;
    const was = coming; ready = got; coming = part;
    if (was && !worker && !got) { answered = false; say('broken'); } else if (part && said === 'broken') say('idle'); else change();
    if (worker) again();
  }
  // Once a second while one is fetched, and only where it is shown: at sea and in port the frames belong to the game (and to its sounds, SND-9).
  function again() { if (looking) return; looking = true; wait(() => { looking = false; if (still()) look(); else again(); }, cfg.lookEverySec); }
  // Is there a newer version? 'newest' if not; one that there is shows by itself.
  async function find() {
    if (!reg) await join();
    if (reg.active && !reg.installing) await reg.update();
    const worker = reg.installing;
    for (let sec = 0; sec < cfg.lookMostSec; sec += cfg.stepSec) { await look(); if (ready || coming || !reg.active || !reg.installing) break; await pause(cfg.stepSec); } // it has only just begun
    if (reg.active && worker && worker.state === 'redundant' && !ready) return 'silent'; // the site doesn't have all of it yet
    answered = true;
    return 'newest';
  }
  async function join() { if (reg) return; const r = await register(); if (reg) return; reg = r; reg.addEventListener('updatefound', look); change(); }
  async function ask(byHand) {
    if (off()) return;
    const ago = asked == null ? Infinity : (now() - asked) / 1000;
    if (byHand) say('checking'); else if (ago >= 0 && ago < (answered ? cfg.askEverySec : cfg.askAgainSec)) return; // SAFE-8
    if (busy) return; // it is asking already: a tap shows what that finds
    busy = true; asked = now(); answered = false;
    const found = online() ? await within(find().catch(() => 'silent'), cfg.checkMostSec, 'silent') : 'offline';
    busy = false;
    if (said === 'checking') say(found);
  }
  return {
    hold, view, look,
    get ready() { return ready; },
    // The page has opened. The service worker comes in any case (it also keeps the game for offline play), and is asked only now.
    async open() { try { await join(); } catch { return; } await within(look(), cfg.lookMostSec); await ask(false); },
    async front() { if (reg) await within(look(), cfg.lookMostSec); await ask(false); },
    check() { if (said !== 'checking') ask(true); },
    // SAFE-9: the next page is the newest version: nothing is held, and the new service worker is at work.
    async start() {
      if (off() || !ready || starting) return;
      starting = ready; change();
      await within(hold.set(false), cfg.startMostSec);
      const settled = async () => { while (reg.waiting || reg.installing || !reg.active || reg.active.state !== 'activated') await pause(cfg.stepSec); };
      await within(settled(), cfg.startMostSec);
      if (still()) { reload(); await pause(cfg.reloadMostSec); } // should the page still be here after that, or a run have begun, the button is itself again
      starting = ''; look();
    },
  };
}

// The button on the title and the screen that asks about a waiting run. `getRun` and `endRun`: MID-3 and MID-4 (main.js).
export function createUpdateUI({ data, flow, hold, off, getRun, endRun, onChange }) {
  const $ = id => document.getElementById(id), btn = $('updatebtn'), sw = navigator.serviceWorker;
  let shown = '';
  const show = () => {
    const s = up.view(), words = updateWords(s);
    btn.hidden = s.is === 'none'; if (btn.textContent !== words && words) btn.textContent = words;
    btn.classList.toggle('on', s.is === 'ready' || s.is === 'starting');
    if (up.ready !== shown) { shown = up.ready; onChange(); }
  };
  const up = createUpdates({ cfg: data.update, hold, off, still: () => atRest(flow), change: () => show(), reload: () => location.reload(), register: () => (sw && location.protocol !== 'file:' ? sw.register('./sw.js') : Promise.reject(new Error('none'))) });
  const words = stuck => { const k = getRun(); if (!k) return false; const w = askWords(data, up.ready, k, stuck); $('updatetitle').textContent = w.title; $('updatewhy').textContent = w.why; $('updaterun').textContent = w.run; $('updatepays').textContent = w.pays; $('updateend').hidden = stuck; return true; };
  btn.addEventListener('click', () => {
    if (flow.mode !== 'title') return;
    if (up.view().is !== 'ready') { if (up.view().is !== 'getting') up.check(); } else if (words(false)) flowEvent(flow, 'update'); else up.start();
  });
  $('updatekeep').addEventListener('click', () => flowEvent(flow, 'updateBack'));
  $('updateend').addEventListener('click', () => {
    if (flow.mode !== 'update') return;
    const r = endRun();
    if ((r && !r.saved) || getRun()) { words(true); $('updatekeep').focus({ preventScroll: true }); return; } // MID-4: it couldn't be paid, so it goes on waiting
    flowEvent(flow, 'updateBack'); up.start();
  });
  if (sw) sw.addEventListener('controllerchange', () => up.look());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) up.front(); });
  for (const ev of ['pageshow', 'focus', 'online']) addEventListener(ev, () => { up.front(); });
  return { show, look: () => up.look(), open: () => up.open(), front: () => up.front(), start: () => up.start(), get ready() { return up.ready; } };
}
