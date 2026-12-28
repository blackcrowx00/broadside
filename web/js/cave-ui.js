// The cave's screens and buttons (CAVE rules): choose a gun, walk, climb out, how it went.
// The rules are in web/engine/cave.js and the words in cave.js.
import { hpWords } from './hurt.js';
import { leverNear, createCave, caveStep, caveNear, caveCommand, caveResults, bossOf, canEat } from '../engine/cave.js';
import { caveBot } from '../engine/cavebot.js';
import { flowEvent } from './flow.js';
import { onTap } from './tap.js';
import { createClock, advanceFoot } from './loop.js';
import { createFootView } from './foot-view.js';
import { createCaveRenderer } from './cave-render.js';
import { nearWords, takeWords, leverWords, armWords, dealWords, caveSays, askWords, gearWords, levelWords, tripWords, bestWords, startHere, caveResultWords, dayOf, dayWords } from './cave.js';
import { setIcon } from './icons.js';
import { keepTrip, keepRelic, endTrip, dropTrip } from './save.js';
import { pickedCaptain } from '../engine/captains.js';
import { startLevels, tripOf, resumeTrip, cleanCave, daySeed } from '../engine/cavetrip.js';

const SAY_SEC = 2.6;

export function createCaveUI({ data, flow, canvas, input, getOpts, focusFirst, storage, getSave, setSave, hear = () => {} }) {
  const $ = id => document.getElementById(id), clock = createClock(data.sim.tickHz);
  let s = null, gun = Object.keys(data.cave.guns)[0], view = null, draw = null, held = false, padFire = false, taps = 0, bomb = false, bite = false, sayLeft = 0, from = 1, test = false;
  const mine = () => cleanCave(data, getSave().cave), today = () => dayOf(new Date());

  for (const [id, g] of Object.entries(data.cave.guns)) {
    const b = document.createElement('button');
    b.className = 'cavegun'; b.dataset.gun = id;
    b.innerHTML = '<canvas class="icon" data-scale="2" aria-hidden="true"></canvas><b></b><span></span>';
    setIcon(b.querySelector('canvas'), g.icon);
    b.querySelector('b').textContent = g.name; b.querySelector('span').textContent = g.what;
    b.addEventListener('click', () => { gun = id; go(); });
    $('caveguns').append(b);
  }

  $('cavelevels').textContent = data.cave.levels;

  // CAVE-22, CAVE-23: the start screen, for what this phone has kept: a trip to go on with, and where a new one can start.
  function startScreen() {
    const c = mine(), levels = startLevels(data, c.best);
    if (from !== 'day' && !levels.includes(from)) from = 1;
    $('cavebest').textContent = bestWords(data, c);
    $('cavehow').hidden = !!c.trip || levels.length > 1; // said once is enough, and the small phones need the room
    $('cavetriprow').hidden = !c.trip;
    if (c.trip) $('cavetrip').textContent = tripWords(data, c.trip);
    const note = () => { $('cavedaynote').hidden = from !== 'day'; $('cavepays').hidden = from === 'day'; $('cavedaynote').textContent = dayWords(mine(), today()); };
    note();
    $('cavefrom').replaceChildren(...[...levels, 'day'].map(l => { // CAVE-38: 'day' is the cave of the day
      const b = document.createElement('button');
      b.dataset.from = l; b.textContent = l === 'day' ? "Today's cave" : `Level ${l}`; b.setAttribute('aria-pressed', String(l === from));
      b.addEventListener('click', () => { from = l; note(); for (const o of $('cavefrom').children) o.setAttribute('aria-pressed', String(o === b)); });
      return b;
    }));
  }
  // The trip is kept at the start of every level. True if a new place to start from opened.
  function keep() {
    if (test) return false;
    const had = startLevels(data, mine().best).length;
    setSave(keepTrip(storage, data, tripOf(s), s.relics).save);
    return startLevels(data, mine().best).length > had;
  }

  function go(trip = null) {
    const o = getOpts();
    if (flow.mode === 'title') flowEvent(flow, 'cave');
    if (flowEvent(flow, 'caveGo') !== 'cave') return;
    if (Object.hasOwn(data.cave.guns, o.gun || '')) gun = o.gun;
    test = !!(o.cave || o.god || o.auto); // never touches the save; playtest mode has a copy of its own (TEST-4)
    if (trip) { s = resumeTrip(data, trip, mine().relics); gun = trip.gun; from = trip.day ? 'day' : 1; } // Go again takes the same gun, from the top
    else {
      if (!test) { const d = dropTrip(storage, data); if (d) setSave(d.save); }
      const day = from === 'day' && !o.cave ? today() : ''; // CAVE-38
      s = createCave(data, { seed: day ? daySeed(day) : o.seed ?? ((Math.random() * 2 ** 32) >>> 0), gun, level: o.cave || (day ? 1 : from), start: !o.cave, god: o.god, relics: mine().relics, day });
    }
    keep();
    if (!view) { view = createFootView(canvas, data); draw = createCaveRenderer(view, data, () => pickedCaptain(data, getSave())); }
    view.resize();
    clock.acc = 0; taps = 0; held = false; sayLeft = 0;
    input.reset();
    hud();
  }
  function act() { // the button by a ladder or a hole
    if (flow.mode !== 'cave') return;
    const near = caveNear(s);
    if (near === 'up') { $('caveasktext').textContent = askWords(data, s); flowEvent(flow, 'caveAsk'); input.reset(); } // CAVE-12: a slip of the thumb never ends the trip
    else if (near === 'take') caveCommand(s, 'take'); // CAVE-24
    else if (near === 'lever') caveCommand(s, 'lever'); // CAVE-39
    else if (near === 'trader' || near === 'shrine') { caveCommand(s, 'met'); dealScreen(); flowEvent(flow, 'caveDeal'); input.reset(); } // CAVE-31, CAVE-32
    else if (near === 'raft' || near === 'shore' || near === 'cart') caveCommand(s, near); // CAVE-41, CAVE-42
    else if (near) { caveCommand(s, 'down'); s.opened = keep(); input.reset(); }
  }
  function dealScreen(focus = -1) {
    const w = dealWords(data, s), shrine = s.spot.kind === 'shrine';
    $('cavedealname').textContent = w.title; $('cavedealtext').textContent = w.text;
    $('cavewares').replaceChildren(...w.buttons.map((o, i) => {
      const b = document.createElement('button');
      b.className = shrine ? 'big' : 'caveware'; b.disabled = !o.can;
      for (const [tag, t] of [['b', o.name], ['span', o.what], ['b', o.price]]) if (t) { const e = document.createElement(tag); e.textContent = t; b.append(e); }
      b.addEventListener('click', () => { if (flow.mode !== 'caveDeal' || !caveCommand(s, shrine ? 'deal' : 'buy', i)) return; if (shrine) stay(); else dealScreen(i); });
      return b;
    }));
    if (focus >= 0) ([...$('cavewares').children].find(b => !b.disabled) || $('cavewalkon')).focus();
  }
  function end() {
    const r = caveResults(s), e = test ? { saved: true } : endTrip(storage, data, { gold: r.gold, treasure: r.treasure && r.ending === 'out', deepest: r.deepest, relics: r.relics, day: r.day });
    if (e.save) setSave(e.save);
    const w = caveResultWords(data, r, { banked: !test, saved: e.saved });
    $('caveend').textContent = w.title; $('cavetext').textContent = w.text; $('cavecount').textContent = w.count; $('caveseed').textContent = w.seed;
    held = false;
    flowEvent(flow, 'caveEnd');
  }
  const stay = () => { flowEvent(flow, 'caveStay'); input.reset(); };
  $('caveback').addEventListener('click', () => flowEvent(flow, 'caveBack'));
  onTap($('cavedo'), act);
  $('cavestay').addEventListener('click', stay);
  $('caveon').addEventListener('click', stay);
  $('cavewalkon').addEventListener('click', stay);
  $('caveleave').addEventListener('click', () => { if (flow.mode === 'caveAsk' && caveCommand(s, 'leave')) end(); });
  $('cavequit').addEventListener('click', () => { if (flow.mode === 'cavePaused' && caveCommand(s, 'quit')) end(); });
  $('cavetrip').addEventListener('click', () => { const { trip } = mine(); if (trip) go(trip); });
  $('cavestop').addEventListener('click', () => flowEvent(flow, 'caveStop')); // CAVE-23: it was kept as the level began
  $('caveagain').addEventListener('click', () => go());
  $('cavehome').addEventListener('click', () => flowEvent(flow, 'home')); // ISLE-5
  // Fire goes off as the thumb lands, and again while it is held.
  $('cavefire').addEventListener('pointerdown', e => { held = true; taps = 1; e.preventDefault(); $('cavefire').setPointerCapture(e.pointerId); }); // held: a mouse that slides off still lets go
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.target === $('cavefire') || $('cavefire').contains(e.target)) held = false; });
  addEventListener('blur', () => { held = false; });
  onTap($('cavebomb'), () => { bomb = true; }); // CAVE-28
  onTap($('caveeat'), () => { bite = true; }); // CAVE-29

  function hud() {
    const m = s.me, near = flow.mode === 'cave' ? caveNear(s) : null, text = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
    $('cavehp').style.width = `${Math.max(0, 100 * m.hp / m.maxHp)}%`;
    text('cavehpno', hpWords(m.hp, m.maxHp));
    text('cavelevel', levelWords(data, s));
    text('cavegold', `${s.gold}`);
    text('cavesword', armWords(s));
    text('cavebombs', `${s.bombs}`); $('cavebomb').classList.toggle('empty', s.bombs <= 0);
    text('cavefood', `${s.food}`); $('caveeat').classList.toggle('empty', !canEat(s));
    text('caveshots', s.deal === 'fury' ? 'quiet' : `${s.shots} left`);
    const boss = bossOf(s), up = !!boss && boss.awake; // CAVE-19
    $('caveboss').hidden = !up;
    if (up) { text('cavebossname', data.cave.foes[boss.kind].name); $('cavebosshp').style.width = `${Math.max(0, 100 * boss.hp / boss.most)}%`; }
    $('cavefire').classList.toggle('empty', s.shots <= 0 || s.deal === 'fury');
    $('cavedo').hidden = !near;
    if (near) text('cavedo', near === 'take' ? takeWords(s) : near === 'lever' ? leverWords(leverNear(s)) : nearWords[near]);
    $('cavesay').hidden = !(sayLeft > 0);
  }
  function tick() {
    const auto = getOpts().auto, move = auto ? caveBot(s) : input.read();
    caveStep(s, { ...move, fire: auto ? move.fire : held || padFire || taps > 0, bomb: auto ? move.bomb : bomb, eat: auto ? move.eat : bite });
    taps = 0; bomb = bite = false;
    return s.mode === 'walk';
  }

  return {
    go,
    get cave() { return s; },
    resize() { if (view) view.resize(); },
    // Keys: Space fires, B drops a bomb, F eats, Enter or E uses a ladder. True if the key was the cave's.
    key(e) {
      if (e.code === 'Space') { taps = 1; return true; }
      if (e.code === 'KeyB') { if (!e.repeat) bomb = true; return true; }
      if (e.code === 'KeyF') { if (!e.repeat) bite = true; return true; }
      if (e.code === 'Enter' || e.code === 'KeyE') { if (!e.repeat) act(); return true; }
      return false;
    },
    // GPAD-8: a gamepad's buttons, once a frame; null when it isn't for the cave.
    pad(p) { padFire = !!p && p.fire; if (!p) return; if (p.bomb) bomb = true; if (p.eat) bite = true; if (p.use) act(); },
    // A new screen is showing.
    show(mode) {
      const walking = mode === 'cave';
      $('cavehud').hidden = !(walking || mode === 'caveAsk' || mode === 'caveDeal' || mode === 'cavePaused');
      $('cavefire').hidden = $('cavebomb').hidden = $('caveeat').hidden = !walking;
      if (mode === 'caveStart') startScreen();
      if (mode === 'cavePaused') $('cavestop').hidden = $('cavestopnote').hidden = test;
      if (mode === 'cavePaused') $('cavegear').textContent = [armWords(s), gearWords(data, s.gear)].filter(Boolean).join(' · ');
      if (!walking) { $('cavedo').hidden = true; held = false; }
      if (walking && document.activeElement) document.activeElement.blur(); // so Space fires, not the last button
      if (mode === 'caveStart' || mode === 'caveAsk' || mode === 'caveDeal' || mode === 'cavePaused' || mode === 'caveOver') focusFirst({ caveStart: 'cavestart', caveAsk: 'caveask', caveDeal: 'cavedeal', cavePaused: 'cavepause', caveOver: 'caveover' }[mode]);
    },
    // Every frame. True if the cave was drawn (so the sea isn't).
    frame(dt, mode) {
      if (mode !== 'cave' && mode !== 'caveAsk' && mode !== 'caveDeal' && mode !== 'cavePaused' && mode !== 'caveOver') return false;
      if (!s) return false;
      if (mode === 'cave') {
        advanceFoot(clock, tick, dt);
        if (!test) for (const e of s.ev) if (e.k === 'relic') setSave(keepRelic(storage, data, e.id).save); // CAVE-36
        for (const e of s.ev) { const t = caveSays(data, s, e); if (t) { $('cavesay').textContent = s.opened && (e.k === 'arrive' || e.k === 'fell') ? `${t}. ${startHere}`.replace(/([.!])\./, '$1') : t; sayLeft = SAY_SEC; } }
        s.opened = false;
        sayLeft -= dt;
        hud();
        if (s.mode === 'over') end();
      }
      hear(s); // SND-1: before the drawing empties the events
      view.fit(); draw(s, mode === 'cave' ? dt : 0);
      return true;
    },
  };
}
