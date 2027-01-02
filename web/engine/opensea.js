// The Open Sea (OSEA rules): 30 minutes with no legs to finish and no port to reach. Pure. A run of it has a
// strength (Gentle, Medium, Hard), its own copy of the game data (openSeaData) and three tides, which are its legs
// 1 to 3: the tide turns under a sailing ship (turnTide), and once a tide the Floating Market drops anchor nearby.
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
// OSEA-22, OSEA-23: then the strength's own numbers over those, and its shooters into the spawn tables. The Storm level's steps come last (createRun).
export function openSeaData(data, strength) {
  const O = data.openSea, own = O.strengths[cleanStrength(data, strength)], d = over(over(data, O.change), own.change);
  return { ...d, waves: withShooters(d, own.shooters, O.shooters) };
}

// OSEA-20: a strength that is in the list: this one, or the first of them (a run made without one).
const strengthIds = data => Object.keys(data.openSea.strengths);
export const isStrength = (data, id) => strengthIds(data).includes(id);
export const cleanStrength = (data, id) => (isStrength(data, id) ? id : strengthIds(data)[0]);
export const strengthRank = (data, id) => strengthIds(data).indexOf(id); // OSEA-12: how hard; -1 for a run with none, or one that is gone
export const asksStrength = data => strengthIds(data).length > 1; // OSEA-21: with one left, nothing asks for it or names it
export const strengthName = (data, id) => (asksStrength(data) && isStrength(data, id) ? data.openSea.strengths[id].name : '');
export const voyageName = (data, id) => [data.openSea.name, strengthName(data, id)].filter(Boolean).join(', '); // OSEA-25: "Open Sea, Hard"

// OSEA-23: one minute's row of foes with so many Pirate Sloops and Bomb Barges in 100. The others shrink, but never to nothing.
export function shooterRow(row, sloop, barge, makesUp) {
  if ((row.sloop || 0) === sloop && (row.barge || 0) === barge) return row;
  const others = Object.keys(row).filter(f => f !== 'sloop' && f !== 'barge'), was = others.reduce((sum, f) => sum + row[f], 0), out = {};
  for (const f of others) out[f] = Math.max(1, Math.round(row[f] * (100 - sloop - barge) / was));
  if (sloop) out.sloop = sloop;
  if (barge) out.barge = barge;
  out[makesUp] += 100 - Object.values(out).reduce((sum, n) => sum + n, 0);
  return out;
}
function withShooters(data, { sloop, barge }, { fromMin, makesUp }) {
  const waves = { ...data.waves };
  for (let tide = 1, min = -fromMin; tide <= data.run.legs; tide++) { // min: minutes since the first shooters
    const w = waves[`leg${tide}`];
    waves[`leg${tide}`] = { ...w, mixPerMin: w.mixPerMin.map(row => { const k = min++; return k < 0 ? row : shooterRow(row, sloop[k], barge[k], makesUp); }) };
  }
  return waves;
}

// OSEA-24: how much harder a foe's touch, shot or bomb hits now. By the clock, so it is asked at each hit. Nothing in an arena, in the last fight or on Three Legs.
export function foeHits(s) {
  const L = s.data.leg;
  return !L.hitMult || s.arena || s.boss ? 1 : L.hitMult[s.leg - 1] * (1 + L.hitGrowPerMin[s.leg - 1] * s.legTick / (60 * tickHz(s)));
}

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
