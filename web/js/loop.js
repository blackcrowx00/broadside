// The fixed-timestep clock: real frame time in, whole simulation ticks out.
// Pure (the caller passes the frame time), so Node tests MOVE-10.
import { step } from '../engine/sim.js';
import { canTick } from './flow.js';

export function createClock(tickHz) {
  return { hz: tickHz, acc: 0 };
}

// Runs as many ticks as the frame time allows (at most maxSteps; beyond that
// the time is dropped rather than falling further behind). Returns the count.
export function advance(clock, s, flow, readInput, dtSec, maxSteps = Infinity) {
  if (!canTick(flow) || s.mode !== 'sea') { clock.acc = 0; return 0; }
  clock.acc += dtSec * clock.hz;
  let n = 0;
  while (clock.acc >= 1 - 1e-9 && n < maxSteps && s.mode === 'sea') {
    step(s, readInput(s));
    clock.acc -= 1;
    n++;
  }
  if (n >= maxSteps) clock.acc = 0;
  return n;
}
