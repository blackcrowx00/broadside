// The Cursed Treasure (TREA rules): a glowing chest with a Gold upgrade in it, and a price.
// Every draw comes from its own stream, "treasure". Pure.
import { rand } from './rng.js';
import { drawItems, applyUpgrade, spawnFoe, ringPoint, legSec, backToSea } from './sim.js';
import { clearAway } from './terrain.js';

const hzOf = s => s.data.sim.tickHz;
// TREA-1: when this leg's chest comes, drawn as the leg begins.
export function planTreasure(s) {
  const d = s.data.treasure;
  s.hunter = null;
  s.treasure = s.leg >= d.fromLeg && s.waves ? { state: 'waits', at: Math.round((d.fromSec + rand(s.rng.treasure) * d.jitterSec) * hzOf(s)), turn: rand(s.rng.treasure), curse: rand(s.rng.treasure) < 0.5 ? 'hunter' : 'hull', roll: rand(s.rng.treasure), x: 0, y: 0, item: null } : null;
}
// Whether it can be seen and reached: in a whirlpool's arena it waits with the rest of the sea (WHIRL-9).
export const treasureAfloat = s => !!s.treasure && s.treasure.state === 'afloat' && !s.arena;

export function updateTreasure(s) {
  const t = s.treasure, d = s.data.treasure, hz = hzOf(s), f = s.foes;
  if (s.hunter && s.legTick >= s.hunter.until) { // TREA-4: it gives up
    const i = f.uid.subarray(0, f.n).indexOf(s.hunter.uid); if (i >= 0 && !f.gone[i]) f.gone[i] = 1;
    s.hunter = null;
  }
  if (!t) return;
  if (t.state === 'waits' && s.phase === 'waves' && s.legTick >= t.at) {
    const a = t.turn * 2 * Math.PI;
    [t.x, t.y] = clearAway(s, s.ship.x + Math.cos(a) * d.distPx, s.ship.y + Math.sin(a) * d.distPx, d.touchPx); t.state = 'afloat';
  }
  if (t.state !== 'afloat') return;
  if (s.phase !== 'waves' || s.legTick >= t.at + d.staySec * hz) { t.state = 'gone'; return; } // TREA-2
  if (Math.hypot(s.ship.x - t.x, s.ship.y - t.y) > d.touchPx) return;
  [t.item] = drawItems(s, 1, [], s.rng.treasure, true);
  if (!t.item) { t.state = 'gone'; return; } // nothing left to give
  if (!s.data.crew[t.item.id]?.rerollsPerLevel) t.item = { ...t.item, tier: s.data.rarity.names.length - 1 }; // TREA-3: Gold (RAR-7 aside)
  t.state = 'open'; s.mode = 'treasure'; // TREA-3: play waits for the choice
}

// TREA-3, TREA-4: 'treasureTake' or 'treasureLeave'.
export function treasureCommand(s, cmd) {
  const t = s.treasure, d = s.data.treasure;
  if (s.mode !== 'treasure' || !t || t.state !== 'open') return { error: 'no treasure open' };
  if (cmd === 'treasureTake') {
    const r = applyUpgrade(s, t.item); if (r.error) return r;
    if (t.curse === 'hull') { const p = s.ship; p.hull = Math.min(p.hull, Math.max(p.maxHull * d.keepShare, p.hull - p.maxHull * d.hullShare)); }
    else {
      const ids = s.data.waves[`leg${s.leg}`].elites, uid = spawnFoe(s, ids[Math.floor(t.roll * ids.length)], ...ringPoint(s, s.rng.treasure));
      if (uid >= 0) s.hunter = { uid, until: s.legTick + Math.round(d.huntSec * hzOf(s)) };
    }
    t.state = 'taken';
  } else t.state = 'left';
  backToSea(s);
  return { ok: true };
}
export const isHunter = (s, uid) => !!s.hunter && s.hunter.uid === uid; // its drops hold no chest (TREA-4)
export const mixTreasure = (s, mix) => { const t = s.treasure; mix(s.rng.treasure.s); if (t) { mix(t.at); mix(t.x); mix(t.y); mix(['waits', 'afloat', 'open', 'taken', 'left', 'gone'].indexOf(t.state)); } mix(s.hunter ? s.hunter.uid : -1); };
