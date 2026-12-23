// The Giant Mermaid (MERM rules): her song sweeps the whole arena but for one quiet slice, her tail sends a
// line of splashes, and she blows bubbles that drift after the ship. Written as strikes (strikes.js). Pure.
import { rand } from './rng.js';
import { startStriker, updateStriker, strike, crewSpots, raiseCrew, cruise, ticksOf } from './strikes.js';

const RAD = Math.PI / 180;

const MOVES = {
  // MERM-5: a bubble that has touched the ship pops (touchCd runs only after a touch).
  always(s, k, i) { const f = s.foes; for (let j = 0; j < f.n; j++) if (j !== i && f.touchCd[j] > 0) f.hp[j] = 0; },

  rest: cruise, // MERM-2

  // MERM-3: notes, one after another. Each hits everywhere but a quiet slice, whose edge is always songMovePx
  // from the ship, so it is as far to sail from close by as from across the arena. Then she is out of breath.
  song(s, k, i, t) {
    const n = k.notes[s.leg - 1], every = ticksOf(s, k.noteSec), x = s.foes.x[i], y = s.foes.y[i];
    if (t % every === 0 && t / every < n) {
      const dx = s.ship.x - x, dy = s.ship.y - y, side = rand(s.rng.whirl) < 0.5 ? -1 : 1;
      const turn = Math.min(Math.PI, k.quietDeg * RAD / 2 + k.songMovePx / Math.max(k.radiusPx, Math.hypot(dx, dy)));
      strike(s, { shape: 'arc', x, y, a: Math.atan2(dy, dx) + side * turn + Math.PI, spread: 2 * Math.PI - k.quietDeg * RAD, r: s.arena.r + k.radiusPx + Math.hypot(x - s.arena.x, y - s.arena.y), dmg: k.songDamage }, k.noteSec);
    }
    return t < every * n || 'daze';
  },

  // MERM-4: rows of splashes run out from her, the middle row through where the ship was.
  tail(s, k, i, t) {
    const A = s.arena, m = A.mind, every = ticksOf(s, k.splashEverySec), rows = k.splashRows[s.leg - 1], x = s.foes.x[i], y = s.foes.y[i];
    if (t === 0) m.a = Math.atan2(s.ship.y - y, s.ship.x - x);
    const far = k.radiusPx + k.splashStepPx * (t / every), most = Math.ceil(2 * A.r / k.splashStepPx);
    if (t % every === 0 && t / every < most) for (let j = 0; j < rows; j++) {
      const a = m.a + (j - (rows - 1) / 2) * k.splashFanDeg * RAD, sx = x + Math.cos(a) * far, sy = y + Math.sin(a) * far;
      if (Math.hypot(sx - A.x, sy - A.y) < A.r) strike(s, { shape: 'circle', x: sx, y: sy, r: k.splashPx, dmg: k.splashDamage }, k.splashWarnSec);
    }
    return t < every * (most - 1) + ticksOf(s, k.splashWarnSec) && (t === 0 || s.warns.some(w => w.uid === A.uid));
  },

  // MERM-5
  bubbles(s, k, i, t) {
    if (t === 0) crewSpots(s, k.bubbles[s.leg - 1], k.bubbleMax, k.bubbleSpreadDeg, k.bubbleInPx, k.bubbleSec);
    if (t < ticksOf(s, k.bubbleSec)) return true;
    raiseCrew(s, 'songBubble', k.bubbleShare);
    return false;
  },
};

export const startMermaid = startStriker;
export const updateMermaid = s => updateStriker(s, MOVES);
