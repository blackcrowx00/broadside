// The cave's screens and buttons (CAVE rules): choose a gun, walk, climb out, how it went.
// The rules are in web/engine/cave.js and the words in cave.js.
import { createCave, caveStep, caveNear, caveCommand, caveResults, bossOf } from '../engine/cave.js';
import { caveBot } from '../engine/cavebot.js';
import { flowEvent } from './flow.js';
import { onTap } from './tap.js';
import { createClock, advanceFoot } from './loop.js';
import { createFootView } from './foot-view.js';
import { createCaveRenderer } from './cave-render.js';
import { nearWords, caveSays, askWords, gearWords, levelWords, caveResultWords } from './cave.js';
import { setIcon } from './icons.js';

const SAY_SEC = 2.6;

export function createCaveUI({ data, flow, canvas, input, getOpts, focusFirst }) {
  const $ = id => document.getElementById(id), clock = createClock(data.sim.tickHz);
  let s = null, gun = Object.keys(data.cave.guns)[0], view = null, draw = null, held = false, taps = 0, sayLeft = 0;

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

  function go() {
    const o = getOpts();
    if (flow.mode === 'title') flowEvent(flow, 'cave');
    if (flowEvent(flow, 'caveGo') !== 'cave') return;
    if (Object.hasOwn(data.cave.guns, o.gun || '')) gun = o.gun;
    s = createCave(data, { seed: o.seed ?? ((Math.random() * 2 ** 32) >>> 0), gun, level: o.cave || 1, god: o.god });
    if (!view) { view = createFootView(canvas, data); draw = createCaveRenderer(view, data); }
    view.resize();
    clock.acc = 0; taps = 0; held = false;
    input.reset();
    hud();
  }
  function act() { // the button by a ladder or a hole
    if (flow.mode !== 'cave') return;
    const near = caveNear(s);
    if (near === 'up') { $('caveasktext').textContent = askWords(data, s); flowEvent(flow, 'caveAsk'); input.reset(); } // CAVE-12: a slip of the thumb never ends the trip
    else if (near) { caveCommand(s, 'down'); input.reset(); }
  }
  function end() {
    const w = caveResultWords(data, caveResults(s));
    $('caveend').textContent = w.title; $('cavetext').textContent = w.text; $('cavecount').textContent = w.count; $('caveseed').textContent = w.seed;
    held = false;
    flowEvent(flow, 'caveEnd');
  }
  const stay = () => { flowEvent(flow, 'caveStay'); input.reset(); };
  $('caveback').addEventListener('click', () => flowEvent(flow, 'caveBack'));
  onTap($('cavedo'), act);
  $('cavestay').addEventListener('click', stay);
  $('caveon').addEventListener('click', stay);
  $('caveleave').addEventListener('click', () => { if (flow.mode === 'caveAsk' && caveCommand(s, 'leave')) end(); });
  $('cavequit').addEventListener('click', () => { if (flow.mode === 'cavePaused' && caveCommand(s, 'quit')) end(); });
  $('caveagain').addEventListener('click', go);
  $('cavehome').addEventListener('click', () => flowEvent(flow, 'home')); // ISLE-5
  // Fire goes off as the thumb lands, and again while it is held.
  $('cavefire').addEventListener('pointerdown', e => { held = true; taps = 1; e.preventDefault(); $('cavefire').setPointerCapture(e.pointerId); }); // held: a mouse that slides off still lets go
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.target === $('cavefire') || $('cavefire').contains(e.target)) held = false; });
  addEventListener('blur', () => { held = false; });

  function hud() {
    const m = s.me, near = flow.mode === 'cave' ? caveNear(s) : null, text = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
    $('cavehp').style.width = `${Math.max(0, 100 * m.hp / m.maxHp)}%`;
    text('cavehpno', `${Math.ceil(m.hp)}/${m.maxHp}`);
    text('cavelevel', levelWords(data, s));
    text('cavegold', `${s.gold}`);
    text('cavesword', data.cave.swords[s.sword - 1].name);
    text('caveshots', `${s.shots} left`);
    const boss = bossOf(s), up = !!boss && boss.awake; // CAVE-19
    $('caveboss').hidden = !up;
    if (up) { text('cavebossname', data.cave.foes[boss.kind].name); $('cavebosshp').style.width = `${Math.max(0, 100 * boss.hp / boss.most)}%`; }
    $('cavefire').classList.toggle('empty', s.shots <= 0);
    $('cavedo').hidden = !near;
    if (near) text('cavedo', nearWords[near]);
    $('cavesay').hidden = !(sayLeft > 0);
  }
  function tick() {
    const auto = getOpts().auto, move = auto ? caveBot(s) : input.read();
    caveStep(s, { ...move, fire: auto ? move.fire : held || taps > 0 });
    taps = 0;
    return s.mode === 'walk';
  }

  return {
    go,
    get cave() { return s; },
    resize() { if (view) view.resize(); },
    // Keys: Space fires, Enter or E uses a ladder. True if the key was the cave's.
    key(e) {
      if (e.code === 'Space') { taps = 1; return true; }
      if (e.code === 'Enter' || e.code === 'KeyE') { if (!e.repeat) act(); return true; }
      return false;
    },
    // A new screen is showing.
    show(mode) {
      const walking = mode === 'cave';
      $('cavehud').hidden = !(walking || mode === 'caveAsk' || mode === 'cavePaused');
      $('cavefire').hidden = !walking;
      if (mode === 'cavePaused') $('cavegear').textContent = [data.cave.swords[s.sword - 1].name, gearWords(data, s.gear)].filter(Boolean).join(' · ');
      if (!walking) { $('cavedo').hidden = true; held = false; }
      if (walking && document.activeElement) document.activeElement.blur(); // so Space fires, not the last button
      if (mode === 'caveStart' || mode === 'caveAsk' || mode === 'cavePaused' || mode === 'caveOver') focusFirst({ caveStart: 'cavestart', caveAsk: 'caveask', cavePaused: 'cavepause', caveOver: 'caveover' }[mode]);
    },
    // Every frame. True if the cave was drawn (so the sea isn't).
    frame(dt, mode) {
      if (mode !== 'cave' && mode !== 'caveAsk' && mode !== 'cavePaused' && mode !== 'caveOver') return false;
      if (!s) return false;
      if (mode === 'cave') {
        advanceFoot(clock, tick, dt);
        for (const e of s.ev) { const t = caveSays(data, s, e); if (t) { $('cavesay').textContent = t; sayLeft = SAY_SEC; } }
        sayLeft -= dt;
        hud();
        if (s.mode === 'over') end();
      }
      draw(s, mode === 'cave' ? dt : 0);
      return true;
    },
  };
}
