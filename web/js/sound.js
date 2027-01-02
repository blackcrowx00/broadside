// Plays the sounds and the music (SND rules). It only listens to the simulation's events and never changes it.
// Nothing here may stop the game: with no sound in the browser, or none allowed yet, it does nothing.
import { EV } from '../engine/sim.js';
import { WALL, CRACK } from '../engine/cavegen.js';
import { STONE } from '../engine/cavepuzzle.js';
import { tileAt } from '../engine/walk.js';
import { makeFx, startFx, startTune } from './synth.js';
import { portAhead } from './ports.js';

const NAMES = Object.fromEntries(Object.entries(EV).map(([name, n]) => [n, name]));

// SND-4: whose tunes belong to where the player is (a line of `sound.turns`); '' is silence. `place`: whose played until now.
export function tuneFor(sound, mode, before, sim, cave, place) {
  if (mode === 'rotate') mode = before || 'title';
  if (mode === 'over' || mode === 'caveOver' || mode === 'quitting') return ''; // SND-8: the last notes are the win or the loss
  if (['play', 'paused', 'levelUp', 'chest', 'treasure'].includes(mode)) {
    const who = sim && sim.arena && sim.arena.boss;
    return who in sound.turns ? who : sim && (sim.phase === 'boss' || sim.arena) ? 'boss' : 'sea';
  }
  if (['cave', 'caveAsk', 'caveDeal', 'cavePaused'].includes(mode)) return cave && cave.foes.some(f => f.awake && cave.data.cave.foes[f.kind].boss) ? 'boss' : 'cave';
  const { island, port, either } = sound.screens;
  return port.includes(mode) ? 'port' : island.includes(mode) || (place === 'island' && either.includes(mode)) ? 'island' : 'title';
}
// SND-4: which of a place's tunes, the `visit`th time there. In the caves the level says it; the bosses draw theirs (`shuffler`).
export function tuneOf(sound, place, visit, level = 1) {
  const all = sound.turns[place];
  return all[(place === 'cave' ? Math.floor((level - 1) / sound.caveTuneLevels) : visit) % all.length];
}
// SND-4: `all` in an order by chance, over and over: none comes back before the others were heard, and none twice running.
export function shuffler(all, random) {
  let left = [...all], last = '';
  const heard = name => { if (name !== last && all.includes(name)) { last = name; left = left.filter(n => n !== name); } };
  return { heard, next() {
    if (!left.length) left = [...all];
    const from = left.length > 1 ? left.filter(n => n !== last) : left, name = from[Math.floor(random() * from.length)];
    heard(name);
    return name;
  } };
}
export const isQuiet = mode => ['paused', 'cavePaused', 'levelUp', 'chest', 'treasure', 'caveAsk', 'caveDeal', 'rotate'].includes(mode); // SND-6

// SND-5: may this sound start now? `last` holds when each one last did, `playing` how many are going.
export function mayPlay(sound, last, playing, name, now) {
  const f = sound.fx[name];
  if (!f || now - (last[name] ?? -Infinity) < f.gapSec) return false;
  return !!f.top || playing < sound.mostAtOnce;
}
// SND-7: how loud something `px` away in the cave is, of 1.
export const nearness = (sound, px) => Math.max(0, Math.min(1, (sound.farPx - px) / (sound.farPx - sound.nearPx)));

const inRock = (map, x, y) => { const t = tileAt(map, x, y); return t < 0 || [WALL, CRACK, STONE].includes(map.block[t]); };

// `now`: the clock, in ms, that says when a frame has done enough (SND-9); a test brings its own.
export function createSound({ data, prefs, keep = () => {}, random = Math.random, now = () => performance.now(), Context = globalThis.AudioContext || globalThis.webkitAudioContext }) {
  const S = data.sound, made = {}, tunes = {}, last = {}, bosses = shuffler(S.turns.boss, random); // never the simulation's own chance
  let broken = false, clearAt = 0, ctx = null, fxOut, musicOut, playing = 0, job = null, fxJob = null, on = null, onName = '', mode = '', purse = null, trip = null, gold = 0, place = '', drawn = '', coming = null, ahead = [];
  const visits = {};

  // SND-10: whatever the game calls goes through here. One error from the browser's sound, and it stays off until the
  // game is opened again: the picture and the menus never wait for it.
  const safe = fn => (...a) => {
    if (broken) return false;
    try { return fn(...a); } catch { broken = true; on = null; onName = ''; try { ctx.suspend().catch(() => {}); } catch { /* it never opened */ } return false; }
  };
  const wanted = () => prefs.fx || prefs.music;
  // SND-2: a phone allows sound only after a touch, and again after a call or another app had it.
  function wake() {
    if (broken || !Context || !wanted() || (globalThis.document && document.hidden)) return;
    try {
      if (!ctx) {
        try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older Safari */ }
        ctx = new Context();
        const squash = ctx.createDynamicsCompressor();
        squash.connect(ctx.destination);
        [fxOut, musicOut] = [S.fxVol, 0].map(v => { const g = ctx.createGain(); g.gain.value = v; g.connect(squash); return g; });
      }
      if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => {});
    } catch { ctx = null; Context = null; }
  }
  const sleep = () => { try { if (ctx) Promise.resolve(ctx.suspend()).catch(() => {}); } catch { /* it was closed */ } };
  const ready = () => !!ctx && ctx.state === 'running';
  function buffer(samples) { const b = ctx.createBuffer(1, samples.length, S.rate); b.getChannelData(0).set(samples); return b; }

  function play(name, vol = 1) {
    if (!name || !prefs.fx || vol <= 0 || !ready() || !mayPlay(S, last, playing, name, ctx.currentTime)) return false;
    last[name] = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = made[name] ||= buffer(makeFx(S, name));
    if (vol < 1) { const g = ctx.createGain(); g.gain.value = vol; src.connect(g); g.connect(fxOut); } else src.connect(fxOut);
    src.start();
    playing++; src.onended = () => { playing--; }; // counted once it really plays
    return true;
  }
  // Before the renderer empties them: this frame's events, each sound once.
  function sea(sim) {
    const ev = sim.ev, q = sim.wild && sim.wild.wave;
    // SND-1: a rogue wave whose path was seen here breaks when it rolls. The sea says when, so a pause can't put it out of step.
    if (q && q.age < q.ticks) coming = q; else if (coming) { if (coming === q) play(S.breaks); coming = null; }
    if (!prefs.fx || !ready()) return;
    for (let i = 0; i < ev.n; i++) play(S.sea[NAMES[ev.type[i]]]);
  }
  function cave(s) {
    if (s !== trip) { trip = s; gold = s.gold; }
    for (const e of s.ev) if (e.k !== 'got' || e.kind !== 'gold') play(S.inRock[e.k] && inRock(s.map, e.x, e.y) ? S.inRock[e.k] : S.cave[e.k], nearness(S, Math.hypot(e.x - s.me.x, e.y - s.me.y)));
    if (s.gold > gold) play('coin');
    gold = s.gold;
  }

  function stopTune(sec) {
    if (!on) return;
    const { src, g } = on, t = ctx.currentTime;
    g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + sec);
    src.stop(t + sec);
    on = null; onName = ''; clearAt = t + sec;
  }
  // SND-9: a tune is made a little each frame, the first time it is wanted. Is it there?
  function atHand(name) {
    if (tunes[name]) return true;
    if (!job || job.name !== name) job = startTune(S, name, now);
    const out = job.work(S.sliceMs);
    if (out) { tunes[name] = buffer(out); job = null; letGo(); }
    return !!out;
  }
  // SND-9: the last few heard or made stay, and whatever is still needed.
  function letGo() {
    for (const n of Object.keys(tunes)) if (Object.keys(tunes).length > S.keepTunes && n !== onName && !ahead.includes(n)) delete tunes[n];
  }
  // SND-9: with nothing else to make, the sounds not heard yet, so none is made at the moment it is needed.
  function soundsAhead() {
    const name = fxJob ? fxJob.name : Object.keys(S.fx).find(n => !made[n]);
    if (!name) return;
    fxJob ||= startFx(S, name, now);
    const out = fxJob.work(S.sliceMs);
    if (out) { made[name] ||= buffer(out); fxJob = null; }
  }
  // SND-4: the right tune. It is made while the last one fades out, and starts when that is gone.
  function music(want) {
    if (want !== onName) stopTune(S.fadeSec);
    if (!want || onName === want || !atHand(want) || ctx.currentTime < clearAt) return;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = tunes[want]; src.loop = true;
    src.connect(g); g.connect(musicOut);
    src.start();
    on = { src, g, at: ctx.currentTime }; onName = want;
    const b = tunes[want]; delete tunes[want]; tunes[want] = b; // now it is the last one heard
  }
  // SND-4: this visit's tune, drawn the first time it is wanted; it stays until the place is left.
  function tuneHere(c) {
    if (place === 'boss') return drawn ||= bosses.next();
    const name = tuneOf(S, place, visits[place], c ? c.level : 1);
    bosses.heard(name); // the Admiral's is one of the bosses' too
    return name;
  }
  // SND-4: at sea the next tune's turn comes after about `sound.seaTuneSec`, where the one that plays comes round. Which one, or ''.
  function nextAtSea(m) {
    if (place !== 'sea' || !on || onName !== tuneOf(S, 'sea', visits.sea)) return '';
    const round = on.src.buffer.length / S.rate, sec = ctx.currentTime - on.at;
    if (m === 'play' && sec > S.seaTuneSec - round / 2 && sec % round >= round - S.fadeSec) { visits.sea++; return ''; }
    return sec > S.seaTuneSec - round * 1.5 ? tuneOf(S, 'sea', visits.sea + 1) : '';
  }
  // Once a frame. `money`: what the open screen spends from.
  function frame({ mode: m, before, sim, cave: c, money }) {
    if (m !== mode) {
      if (m === 'over' && mode !== 'rotate') play(sim.ending === 'victory' ? 'win' : 'lose'); // SND-8
      if (m === 'caveOver' && mode !== 'rotate') play(c.ending === 'out' ? 'win' : 'lose');
      mode = m; purse = null;
    }
    if (S.spendIn.includes(m)) { if (purse !== null && money !== purse) play(money < purse ? 'buy' : 'coin'); purse = money; }
    const to = tuneFor(S, m, before, sim, c, place);
    if (to !== place) { place = to; drawn = ''; visits[to] = (visits[to] ?? -1) + 1; } // the music switched off and on is still the same visit; a run's end is the end of one
    if (!ready()) return;
    const next = nextAtSea(m), port = sim && place !== 'port' && portAhead(data, sim) ? tuneOf(S, 'port', (visits.port ?? -1) + 1) : '';
    const want = prefs.music && place ? tuneHere(c) : '', there = !want || !!tunes[want];
    ahead = [next, port].filter(Boolean);
    music(want);
    // SND-9: one bite a frame: this place's tune, then at sea the next one there and the port's when they are near, then the sounds
    const todo = place === 'sea' && want && want === onName ? ahead.find(n => !tunes[n]) : '';
    if (todo) atHand(todo);
    else if (there && prefs.fx) soundsAhead();
    const v = S.musicVol * (isQuiet(m) ? S.quietTimes : 1);
    if (musicOut.want !== v) { musicOut.want = v; musicOut.gain.setTargetAtTime(v, ctx.currentTime, S.fadeSec / 4); }
  }
  function toggle(which) { // SND-3
    prefs[which] = !prefs[which];
    keep(prefs);
    safe(() => {
      if (!prefs.music) stopTune(0); // at once, or its end would be heard when sound comes back
      if (wanted()) wake(); else sleep();
      if (which === 'fx') play('tap');
    })();
  }
  return { wake, sleep, play: safe(play), sea: safe(sea), cave: safe(cave), frame: safe(frame), toggle, prefs, get now() { return { state: ctx ? ctx.state : '', tune: onName, playing, last, kept: Object.keys(tunes) }; } };
}

// The buttons (SND-3), the taps, and the phone's own rules (SND-2).
export function wireSound(sound) {
  const btns = [...document.querySelectorAll('[data-snd]')], words = { fx: 'Sound', music: 'Music' };
  const label = () => { for (const b of btns) { const v = sound.prefs[b.dataset.snd]; b.textContent = `${words[b.dataset.snd]}: ${v ? 'on' : 'off'}`; b.setAttribute('aria-pressed', String(v)); } };
  for (const b of btns) b.addEventListener('click', () => { sound.toggle(b.dataset.snd); label(); });
  label();
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, sound.wake, { capture: true, passive: true });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && !b.dataset.snd) sound.play('tap'); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sound.sleep(); else sound.wake(); });
}
