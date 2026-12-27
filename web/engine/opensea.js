// The Open Sea (OSEA rules): 30 minutes with no legs to finish and no port to reach. Pure. A run of it gets
// its own copy of the game data (openSeaData) and three tides, which are its legs 1 to 3: the tide turns
// under a sailing ship (turnTide), and once a tide the Floating Market drops anchor nearby.
import { rand } from './rng.js';
import { clearAway, refreshTerrain } from './terrain.js';
import { closeWhirl, planWhirl, foesClear } from './whirl.js';
import { planWild } from './hazards.js';
import { planTreasure } from './treasure.js';
import { tickHz } from './sim.js'; // used only when called

const ticksOf = (s, sec) => Math.round(sec * tickHz(s));

// OSEA-2: the game data with `openSea.change` laid over it. Lists are replaced whole.
const over = (was, now) => {
  if (!now || typeof now !== 'object' || Array.isArray(now) || !was || typeof was !== 'object') return now;
  const out = { ...was };
  for (const k of Object.keys(now)) out[k] = over(was[k], now[k]);
  return out;
};
export const openSeaData = data => over(data, data.openSea.change);

// OSEA-3: a tide's 10 minutes are up. The sea stays as it is, foes, loot and all; what comes from now on is the next tide's.
export function turnTide(s) {
  closeWhirl(s);
  s.leg++;
  s.legTick = 0;
  s.nextElite = 0;
  s.whirlNth = 0;
  refreshTerrain(s);
  planWhirl(s);
  planWild(s);
  planTreasure(s);
  planMarket(s);
}

// OSEA-6: where this tide's market will drop anchor, seen from the ship.
export function planMarket(s) {
  s.market = s.waves ? { state: 'waits', a: rand(s.rng.whirl) * 2 * Math.PI, x: 0, y: 0, until: 0 } : null;
}
// The next tide is near: its colours are painted ahead (seas.js).
export const tideSoon = s => s.openSea && s.leg < s.data.run.legs && s.legTick >= ticksOf(s, s.data.leg.durationSec[s.leg - 1] - s.data.openSea.paintAheadSec);
// Whether it can be seen and reached: in an arena it waits with the rest of the sea (WHIRL-9).
export const marketHere = s => !!s.market && s.market.state === 'here' && !s.arena;

// One tick at sea. True when the ship comes alongside.
export function updateMarket(s) {
  const m = s.market, d = s.data.openSea.market, p = s.ship;
  if (!m || s.phase !== 'waves') return false;
  if (m.state === 'waits' && s.legTick >= ticksOf(s, d.atSec)) {
    [m.x, m.y] = clearAway(s, p.x + Math.cos(m.a) * d.distPx, p.y + Math.sin(m.a) * d.distPx, d.touchPx);
    m.state = 'here'; m.until = s.legTick + ticksOf(s, d.staySec);
  }
  if (m.state !== 'here') return false;
  if (s.legTick >= m.until) { m.state = 'gone'; return false; } // OSEA-7
  if (Math.hypot(p.x - m.x, p.y - m.y) > d.touchPx) return false;
  m.state = 'visited';
  return true;
}

// OSEA-9: back to the same sea, with a moment's peace.
export function leaveMarket(s) {
  s.mode = 'sea';
  s.safeUntil = Math.max(s.safeUntil, s.tick + ticksOf(s, s.data.whirl.safeSec));
  foesClear(s);
}

export const mixMarket = (s, mix) => { const m = s.market; if (!s.openSea) return; mix(s.whirlNth); if (m) { mix(m.x); mix(m.y); mix(m.until); mix(['waits', 'here', 'visited', 'gone'].indexOf(m.state)); } };
