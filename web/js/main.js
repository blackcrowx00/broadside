// Wires the pure simulation to the browser: the fixed-timestep loop, input,
// the renderer, the HUD and the screens (title, pause, turn your phone, sunk,
// leg survived).
//
// URL options (for testing):
//   ?seed=7       which run to play (otherwise a fresh seed each run)
//   ?leg=2        start on leg 2 or 3 (more foe types; the title screen has buttons too)
//   ?auto=1       autopilot steers
//   ?god=1        the ship can't sink
//   ?target=400   stress test: keep this many foes alive (ignores waves and caps)
//   ?debug=1      show frames per second and counts
import { DATA } from '../data/index.js';
import { createRun, command } from '../engine/sim.js';
import { botInput } from '../engine/bot.js';
import { createFlow, flowEvent } from './flow.js';
import { createClock, advance } from './loop.js';
import { createInput, drawPad } from './input.js';
import { createRenderer } from './render.js';
import { VERSION } from '../version.js';

const q = new URLSearchParams(location.search);
const opts = {
  seed: q.has('seed') ? Number(q.get('seed')) >>> 0 : null,
  leg: Number(q.get('leg') || 1),
  auto: q.get('auto') === '1',
  god: q.get('god') === '1',
  target: Number(q.get('target') || 0),
  debug: q.get('debug') === '1',
};

const $ = id => document.getElementById(id);
const HZ = DATA.sim.tickHz;
const flow = createFlow();
const clock = createClock(HZ);
const renderer = createRenderer($('game'), DATA);
let sim = newRun(opts.leg);

function newRun(leg) {
  // The browser may pick a fresh seed; the engine itself never uses randomness.
  const seed = opts.seed ?? ((Math.random() * 2 ** 32) >>> 0);
  return createRun(DATA, { seed, leg, god: opts.god, stressTarget: opts.target });
}

const input = createInput(DATA.pad, {
  canStartPad: () => flow.mode === 'play',
  onPauseButton: () => { flowEvent(flow, 'pauseButton'); input.reset(); },
  onPauseKey: () => { flowEvent(flow, 'pauseKey'); input.reset(); },
});

function start(leg) {
  if (flow.mode !== 'play') {
    sim = newRun(leg);
    clock.acc = 0;
    input.reset();
    flowEvent(flow, 'start');
  }
}
for (const btn of document.querySelectorAll('[data-leg]')) btn.addEventListener('click', () => start(Number(btn.dataset.leg)));
for (const btn of document.querySelectorAll('[data-again]')) btn.addEventListener('click', () => flowEvent(flow, 'title'));
$('continue').addEventListener('click', () => { flowEvent(flow, 'continue'); input.reset(); });
$('quit').addEventListener('click', () => flowEvent(flow, 'quit'));

// MOVE-1: sideways only. MOVE-2: pause when the game loses focus.
const portrait = matchMedia('(orientation: portrait)');
const orient = () => flowEvent(flow, portrait.matches ? 'portrait' : 'landscape');
portrait.addEventListener ? portrait.addEventListener('change', orient) : portrait.addListener(orient);
orient();
document.addEventListener('visibilitychange', () => { if (document.hidden) { flowEvent(flow, 'hidden'); input.reset(); } });
addEventListener('blur', () => { flowEvent(flow, 'blur'); input.reset(); });
addEventListener('resize', () => renderer.resize());

const screens = { title: 'title', paused: 'pause', rotate: 'rotate', over: 'over', legEnd: 'legend' };
let shownMode = null;
function showScreen() {
  if (shownMode === flow.mode) return;
  shownMode = flow.mode;
  for (const [mode, id] of Object.entries(screens)) $(id).hidden = flow.mode !== mode;
  $('hud').hidden = flow.mode === 'title' || flow.mode === 'rotate';
  $('pausebtn').hidden = flow.mode !== 'play';
  if (flow.mode === 'over' || flow.mode === 'legEnd') {
    const p = sim.ship, t = Math.floor(sim.legTick / HZ);
    const line = `${fmtTime(t)} at sea · level ${p.level} · ${p.sunk} foes sunk · ${p.gold} gold · seed ${sim.seed}`;
    $(flow.mode === 'over' ? 'overtext' : 'legendtext').textContent = line;
  }
}

const fmtTime = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
function hud() {
  const p = sim.ship;
  $('hull').style.width = `${Math.max(0, 100 * p.hull / p.maxHull)}%`;
  $('xpbar').style.width = `${Math.min(100, 100 * p.xp / p.xpNext)}%`;
  $('level').textContent = `Lv ${p.level}`;
  $('clock').textContent = fmtTime(Math.floor(sim.legTick / HZ));
  $('gold').textContent = `${p.gold} gold`;
  $('sunk').textContent = `${p.sunk} sunk`;
  $('legno').textContent = `Leg ${sim.leg}`;
  if (opts.debug) $('debug').textContent = `${stats.fps} fps · ${sim.foes.n} foes · cover ${(100 * sim.coverage).toFixed(0)}% · sim ${stats.simMs.toFixed(2)} ms · draw ${stats.drawMs.toFixed(2)} ms · ×${renderer.info.scale}`;
}

const stats = { fps: 0, simMs: 0, drawMs: 0, frames: 0, ticks: 0, drawn: 0 };
window.__game = { stats, flow, pad: input.pad, get sim() { return sim; }, version: VERSION };
let last = performance.now(), fpsFrames = 0, fpsT = 0, simAcc = 0, drawAcc = 0, hudT = 0;
const readInput = s => (opts.auto ? botInput(s) : input.read());

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  const t0 = performance.now();
  stats.ticks += advance(clock, sim, flow, readInput, dt, 4);
  if (flow.mode === 'quitting') { command(sim, 'quit'); flowEvent(flow, 'runOver'); }
  else if (sim.mode === 'over' && flow.mode === 'play') flowEvent(flow, 'runOver');
  else if (sim.mode === 'legEnd' && flow.mode === 'play') flowEvent(flow, 'legEnd');
  const t1 = performance.now();
  stats.drawn = renderer.draw(sim, flow.mode === 'play' ? dt : 0);
  drawPad($('pad'), input.pad);
  const t2 = performance.now();
  showScreen();
  simAcc += t1 - t0; drawAcc += t2 - t1; fpsFrames++; fpsT += dt; stats.frames++;
  if (fpsT >= 0.5) {
    stats.fps = Math.round(fpsFrames / fpsT);
    stats.simMs = simAcc / fpsFrames; stats.drawMs = drawAcc / fpsFrames;
    fpsFrames = 0; fpsT = 0; simAcc = 0; drawAcc = 0;
  }
  if ((hudT += dt) > 0.1) { hudT = 0; hud(); }
}
$('version').textContent = `v${VERSION}`;
$('debug').hidden = !opts.debug;
requestAnimationFrame(frame);

// Offline: keep a copy of every file (web/sw.js).
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Bots and stress tests start sailing at once.
if (opts.auto || opts.target) start(opts.leg);
