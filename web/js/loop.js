// The fixed-timestep clock: real frame time in, whole simulation ticks out.
// Pure (the caller passes the frame time), so Node tests MOVE-10.
import { step } from '../engine/sim.js';
import { canTick } from './flow.js';

export function createClock(tickHz) {
  return { hz: tickHz, acc: 0 };
}

// MOVE-13: the time between two pictures, made even. A page isn't told when the screen changes, only about when: in tenths of a
// millisecond, or whole ones (Safari, as far as we know), and a little late now and then. On a screen with 60 pictures a second that is 16, 17, 17 and so on, and as long as
// the sum lay near a whole tick, the clocks below made none, one and two of it in turn: everything stood still in one picture and jumped in the next. So each time is taken as the
// nearest whole number of half ticks, which 30, 60 and 120 pictures a second all are. What is left over is kept, and given back as soon as it
// is half a tick itself: no time is lost or won, whatever the screen.
export function createPace(tickHz) {
  const half = 1 / (2 * tickHz); let late = 0;
  return dt => {
    let n = Math.round(dt / half); late += dt - n * half;
    if (Math.abs(late) >= half) { const back = Math.trunc(late / half); n += back; late -= back * half; }
    return n * half;
  };
}

// On foot: calls tick() for every whole tick in dtSec while it returns true, at most maxSteps.
export function advanceFoot(clock, tick, dtSec, maxSteps = 4) {
  clock.acc = Math.min(clock.acc + dtSec * clock.hz, maxSteps);
  let n = 0;
  while (clock.acc >= 1 - 1e-9) { clock.acc -= 1; n++; if (!tick()) { clock.acc = 0; break; } }
  return n;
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
