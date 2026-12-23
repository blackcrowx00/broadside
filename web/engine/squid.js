// The Giant Squid (SQUID rules): it lashes with its two long arms, blots the water with ink, and jets
// right across the arena, leaving a trail of ink. Written as strikes (strikes.js). Pure.
import { rand } from './rng.js';
import { tickHz } from './sim.js';
import { startStriker, updateStriker, strike, cruise, rush, rushLane, ticksOf } from './strikes.js';

const RAD = Math.PI / 180;

const MOVES = {
  rest: cruise, // SQUID-2

  // SQUID-3: one long arm after the other, each at where the ship is when its slice shows.
  lash(s, k, i, t) {
    const every = ticksOf(s, k.lashEverySec), f = s.foes;
    if (t % every === 0 && t / every < k.lashes[s.leg - 1]) strike(s, { shape: 'arc', x: f.x[i], y: f.y[i], a: Math.atan2(s.ship.y - f.y[i], s.ship.x - f.x[i]), r: k.lashPx, spread: k.lashDeg * RAD, dmg: k.lashDamage }, k.lashWarnSec);
    return t < every * (k.lashes[s.leg - 1] - 1) + ticksOf(s, k.lashWarnSec);
  },

  // SQUID-4: a ring of blots round the ship.
  ink(s, k, i, t) {
    if (t === 0) for (let j = 0, a0 = rand(s.rng.whirl) * 2 * Math.PI; j < k.inkCount; j++) {
      const a = a0 + j * 2 * Math.PI / k.inkCount;
      strike(s, { shape: 'circle', x: s.ship.x + Math.cos(a) * k.inkSpreadPx, y: s.ship.y + Math.sin(a) * k.inkSpreadPx, r: k.inkPx, ink: { slowPct: k.inkSlowPct, sec: k.inkSec } }, k.inkWarnSec);
    }
    return t < ticksOf(s, k.inkWarnSec);
  },

  // SQUID-5: it aims down a lane through the ship ('ram' is the rush itself, which the engine knows), then lies winded.
  jet(s, k, i, t) {
    if (t === 0) rushLane(s, k, i, Math.atan2(s.ship.y - s.foes.y[i], s.ship.x - s.foes.x[i]), k.jetWarnSec);
    return t < ticksOf(s, k.jetWarnSec) || 'ram';
  },
  ram(s, k, i, t) {
    if (t % ticksOf(s, k.trailEverySec) === 0) s.inks.push({ x: s.foes.x[i], y: s.foes.y[i], r: k.trailPx, slowPct: k.inkSlowPct, left: Math.round(k.trailSec * tickHz(s)) });
    return rush(s, i, k.jetPxPerSec) || 'daze';
  },
};

export const startSquid = startStriker;
export const updateSquid = s => updateStriker(s, MOVES);
