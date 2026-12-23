// Shared test helpers: a run with waves off, so a test places its own foes.
import { DATA } from '../../web/data/index.js';
import { createRun, step, legSec } from '../../web/engine/sim.js';

export const IDLE = { mx: 0, my: 0 };

// A copy of the game data, changed by `patch(data)` if given.
export function data(patch) {
  const d = structuredClone(DATA);
  if (patch) patch(d);
  return d;
}

// A run for unit tests: waves off unless opts.waves is true, and on open sea (no TERR
// rules) unless `patch` turns terrain on, and with no whirlpool, Bounty Captain or wild seas unless it
// turns them on: they have their own tests (terrain.test.js, whirl.test.js, bounty.test.js, hazards.test.js).
export function run(patch, opts = {}) {
  return createRun(data(d => { d.terrain.enabled = false; d.whirl.enabled = false; d.bounty.enabled = false; d.hazards.enabled = false; if (patch) patch(d); }), { seed: 1, waves: false, ...opts });
}

export function ticks(s, n, input = IDLE) {
  for (let i = 0; i < n; i++) step(s, typeof input === 'function' ? input(s, i) : input);
}

// Index of the live foe with this uid, or -1.
export function foeIndex(s, uid) {
  for (let i = 0; i < s.foes.n; i++) if (s.foes.uid[i] === uid) return i;
  return -1;
}

// Count the events of one type left in the event pool since the last drain.
export function countEvents(s, type) {
  let n = 0;
  for (let i = 0; i < s.ev.n; i++) if (s.ev.type[i] === type) n++;
  return n;
}

export const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

// Take a run (waves off, unsinkable) from the sea to its port: the leg's end, then the buoy.
export function sailToPort(s) {
  s.legTick = Math.round(legSec(s.data, s.leg) * s.data.sim.tickHz) - 1;
  step(s, IDLE);
  s.ship.x = s.storm.bx; s.ship.y = s.storm.by;
  step(s, IDLE);
}
