// The Open Sea (OSEA rules): 30 minutes with no legs to finish and no port to reach. Pure. A run of it gets
// its own copy of the game data (openSeaData) and three tides, which are its legs 1 to 3: the tide turns
// under a sailing ship (turnTide), and once a tide the Floating Market drops anchor nearby.
import { rand } from './rng.js';
import { clearAway, refreshTerrain, solidAbout } from './terrain.js';
import { closeWhirl, planWhirl, foesClear } from './whirl.js';
import { planWild } from './hazards.js';
import { planTreasure } from './treasure.js';
import { tickHz, ringPoint, spawnFoe, capped, dropChest } from './sim.js'; // used only when called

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
  s.swarm = null;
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
    [m.x, m.y] = clearAway(s, p.x + Math.cos(m.a) * d.distPx, p.y + Math.sin(m.a) * d.distPx, d.touchPx, solidAbout);
    m.state = 'here'; m.until = s.legTick + ticksOf(s, d.staySec);
  }
  if (m.state !== 'here') return false;
  if (s.legTick >= m.until) { m.state = 'gone'; return false; } // OSEA-7
  if (Math.hypot(p.x - m.x, p.y - m.y) > d.touchPx) return false;
  m.state = 'visited';
  return true;
}

// OSEA-14: the voyage's swarm due at this tick of the tide, or null.
function swarmDue(s) {
  const w = s.data.openSea.swarms, every = ticksOf(s, w.everySec), now = s.legTick + ticksOf(s, s.data.leg.durationSec.slice(0, s.leg - 1).reduce((a, b) => a + b, 0));
  return now > 0 && now % every === 0 && now / every <= w.list.length ? now / every : 0;
}
// One tick of the swarm, before the other spawns. They come evenly over comeSec, each at a point of its own on
// the spawn ring. One the screen has no room for (CAP rules) waits for its turn, up to beatSec.
export function updateSwarm(s) {
  const d = s.data.openSea.swarms, nth = swarmDue(s);
  if (nth) s.swarm = { nth, at: s.legTick, state: 'on', uids: [], sunk: 0 };
  const w = s.swarm;
  if (!w || w.state !== 'on') return;
  const age = s.legTick - w.at - ticksOf(s, d.warnSec), { foe, count } = d.list[w.nth - 1];
  if (s.legTick >= w.at + ticksOf(s, d.beatSec)) { w.state = 'gone'; w.uids = []; return; } // OSEA-16: those left are ordinary foes now
  const due = age < 0 ? 0 : Math.min(count, 1 + Math.floor(age * count / ticksOf(s, d.comeSec)));
  while (w.uids.length < due && !capped(s)) {
    const [x, y] = ringPoint(s), uid = spawnFoe(s, foe, x, y);
    if (uid < 0) break;
    w.uids.push(uid);
  }
}
export const swarmNeeds = s => Math.ceil(s.data.openSea.swarms.beatShare * s.data.openSea.swarms.list[s.swarm.nth - 1].count);
// OSEA-16: one of them sank at (x, y): enough of them, and a chest floats up there.
export function swarmSunk(s, uid, x, y) {
  const w = s.swarm;
  if (!w || w.state !== 'on' || !w.uids.includes(uid) || ++w.sunk < swarmNeeds(s)) return;
  w.state = 'beaten'; w.beaten = s.legTick; w.uids = [];
  dropChest(s, x, y);
}

// OSEA-16: one that a whirlpool swallowed is off the list, so another comes in its place.
export function swarmLost(s, uid) { const w = s.swarm; if (w) w.uids = w.uids.filter(u => u !== uid); }

// OSEA-9: back to the same sea, with a moment's peace.
export function leaveMarket(s) {
  s.mode = 'sea';
  s.safeUntil = Math.max(s.safeUntil, s.tick + ticksOf(s, s.data.whirl.safeSec));
  foesClear(s);
}

export const mixMarket = (s, mix) => { const m = s.market; if (!s.openSea) return; mix(s.whirlNth); if (s.swarm) { mix(s.swarm.nth); mix(s.swarm.sunk); mix(s.swarm.uids.length); mix(['on', 'gone', 'beaten'].indexOf(s.swarm.state)); } if (m) { mix(m.x); mix(m.y); mix(m.until); mix(['waits', 'here', 'visited', 'gone'].indexOf(m.state)); } };
