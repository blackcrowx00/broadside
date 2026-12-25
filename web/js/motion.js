// Movement that is only drawn (ANIM rules): the ship's wake, a kick when it fires, foes that flinch, wrecks
// that go down, and the last moment of a run. It reads the simulation and never changes it. The sums here
// are pure, so Node tests them; render.js and cave-render.js draw them. The numbers are looks, not rules.
export const MOTION = {
  wakeGapPx: 5, wakeSec: 1.1, wakeMost: 32, wakeSpreadPx: 9, // ANIM-1
  jumpPx: 60,                                  // further than this in one frame is a new place, not sailing
  kickPx: 2, kickSec: 0.16, kickGapSec: 0.4,   // ANIM-2: at most one kick in kickGapSec, so fast guns don't shake the ship
  flinchPx: 2,                                 // ANIM-3
  pickGapSec: 0.07, pickSec: 0.25,             // ANIM-4: a glint for a gem, at most one in pickGapSec
  riseSec: 0.6, risePx: 16,                    // a coin or a heart going up from the ship
  levelSec: 0.5, levelPx: 44,                  // the ring of a new level
  wreckSec: 1.5, wreckBlasts: 8,               // ANIM-5
  endSec: 1.6, downSec: 1.4,                   // ANIM-6: the ship goes down in downSec; the results come after endSec
  tumbleSec: 0.32, tumblePx: 16,               // ANIM-7: a beaten cave foe
  dustGapSec: 0.16, dustSec: 0.35,
  shakePx: 2,
};

// BOSS-8: how far Fort Barnacle has come up, 0 to 1; and BOSS-26: how dark the water is before it does.
export const riseShare = s => (s.boss && s.boss.phase === 'intro' ? Math.min(1, s.boss.ticks / (s.data.boss.introSec * s.data.sim.tickHz)) : 1);
export const omenDark = (left, omenSec) => (left < 0 ? 0 : 0.3 * (1 - left / omenSec));

// ANIM-8: the phone's "Reduce Motion" setting.
export const wantsCalm = (w = globalThis) => { try { return !!w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

// ANIM-1: where the ship has been, newest last. `each` gives every dab of foam: x, y, and how old it is (0 to 1).
export function createWake(M = MOTION) {
  let marks = [], at = null, n = 0;
  return {
    clear() { marks = []; at = null; },
    sail(x, y, now) {
      marks = marks.filter(m => now - m.at < M.wakeSec);
      if (!at) { at = { x, y }; return; }
      const dx = x - at.x, dy = y - at.y, d = Math.hypot(dx, dy);
      if (d > M.jumpPx) { marks = []; at = { x, y }; return; }
      if (d < M.wakeGapPx) return;
      marks.push({ x, y, sx: -dy / d, sy: dx / d, at: now, n: n++ });
      if (marks.length > M.wakeMost) marks.shift();
      at = { x, y };
    },
    each(now, draw) {
      for (const m of marks) {
        const u = (now - m.at) / M.wakeSec, out = 3 + M.wakeSpreadPx * u;
        // It breaks up: past half its life every second mark is gone, then every line but the odd fleck.
        if (u < 1 && (u < 0.5 || m.n % 2 === 0) && (u < 0.8 || m.n % 4 === 0)) for (const side of [-1, 1]) draw(m.x + m.sx * out * side, m.y + m.sy * out * side, u);
      }
    },
  };
}

// ANIM-2: how far the ship is pushed back `age` seconds after a shot towards angle `a`.
export function kick(age, a, M = MOTION) {
  const k = age >= 0 && age < M.kickSec ? M.kickPx * (1 - age / M.kickSec) : 0;
  return [Math.round(-Math.cos(a) * k) || 0, Math.round(-Math.sin(a) * k) || 0];
}

// ANIM-3: a foe that is hit is drawn a little further from the ship.
export function flinch(dx, dy, M = MOTION) {
  const d = Math.hypot(dx, dy);
  return d < 1e-6 ? [0, 0] : [Math.round(dx / d * M.flinchPx) || 0, Math.round(dy / d * M.flinchPx) || 0];
}

// ANIM-5: a wreck `age` seconds in: how much of it is under water (0 to 1), and its blasts: [across, up, age].
export function wreck(age, M = MOTION) {
  const u = Math.min(1, Math.max(0, age / M.wreckSec)), blasts = [];
  for (let k = 0; k < M.wreckBlasts; k++) {
    const since = age - k * M.wreckSec * 0.7 / M.wreckBlasts;
    if (since >= 0) blasts.push([Math.sin(k * 2.4) * 0.38, 0.15 + (k * 0.381966) % 1 * 0.5, since]);
  }
  return { down: u * u, blasts };
}

// ANIM-6: the moment a run ends with before its results: none for a quit, or for someone who wants calm.
export const endMoment = (ending, calm, M = MOTION) => (calm || (ending !== 'sunk' && ending !== 'victory') ? 0 : M.endSec);

// ANIM-7: a beaten cave foe is thrown up and away from (dx, dy): [across, along, up], `age` seconds in.
export function tumble(age, dx, dy, M = MOTION) {
  const u = Math.min(1, age / M.tumbleSec), d = Math.hypot(dx, dy) || 1;
  return [dx / d * M.tumblePx * u, dy / d * M.tumblePx * u, 4 * 12 * u * (1 - u)];
}
