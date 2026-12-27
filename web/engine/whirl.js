// The whirlpool (WHIRL rules): it opens once a leg, swallows what is near, and holds a boss.
// Falling in puts the whole sea aside (s.arena.sea) and gives the ship a round arena with that
// boss alone; winning or losing brings the same sea back exactly as it was.
import { rand } from './rng.js';
import { buildGrid } from './grid.js';
import { hullBase } from './hulls.js';
import { refreshTerrain, clearAway, pushOut, solidAt } from './terrain.js';
import { emit, EV, MOVE, SPIRAL, tickHz, seaPools, SEA_POOLS, removeAt, spawnFoe, stopShip, dropGem, dropCoin, dropPack, dropChest, dropCrate } from './sim.js'; // used only when called
import { updateWarnings } from './attacks.js';
import { startKraken, updateKraken } from './kraken.js';
import { startAdmiral, updateAdmiral } from './admiral.js';
import { startDavy, updateDavy } from './davy.js';
import { startSquid, updateSquid } from './squid.js';
import { startLeviathan, updateLeviathan } from './leviathan.js';
import { startSkeleton, updateSkeleton } from './skeleton.js';
import { startMermaid, updateMermaid } from './mermaid.js';
import { startPoseidon, updatePoseidon } from './poseidon.js';

const MINDS = {
  kraken: { start: startKraken, update: updateKraken }, ghostAdmiral: { start: startAdmiral, update: updateAdmiral }, davyJones: { start: startDavy, update: updateDavy },
  giantSquid: { start: startSquid, update: updateSquid }, leviathan: { start: startLeviathan, update: updateLeviathan }, skeletonShip: { start: startSkeleton, update: updateSkeleton }, giantMermaid: { start: startMermaid, update: updateMermaid }, poseidon: { start: startPoseidon, update: updatePoseidon },
};
const ticksOf = (s, sec) => Math.round(sec * tickHz(s));

// WHIRL-1, WHIRL-19: this leg's whirlpool, drawn at the start of the leg from its own stream.
export function planWhirl(s) {
  const w = s.data.whirl;
  s.whirl = null;
  if (!w.enabled || !s.waves) return;
  let span = [w.fromSec, w.toSec[s.leg - 1]];
  if (s.openSea) { span = w.windows[s.whirlNth]; if (!span) return; s.whirlNth++; } // OSEA-5
  const r = s.rng.whirl, drawn = ticksOf(s, span[0] + rand(r) * (span[1] - span[0])), at = s.whirlSec == null ? drawn : ticksOf(s, s.whirlSec), a = rand(r) * 2 * Math.PI;
  // WHIRL-10: a boss this leg and the captain's level allow, not one already met while another is left.
  const may = Object.keys(s.data.whirlBosses).filter(id => s.data.whirlBosses[id].firstLeg <= s.leg && !s.lockedBosses.includes(id));
  const fresh = may.filter(id => !s.whirlsMet.includes(id)), from = fresh.length ? fresh : may;
  const drew = from[Math.floor(rand(r) * from.length)], boss = s.whirlBoss || drew;
  if (boss) s.whirl = { open: false, at, a, boss, x: 0, y: 0, until: 0, hoard: { gems: [], coins: [], packs: 0, crates: 0, chests: 0 } };
}

export const whirlOpen = s => !!s.whirl && s.whirl.open;
// WHIRL-4: is this point in an open whirlpool's reach? A chest there doesn't drift to the ship.
export const whirlHolds = (s, x, y) => whirlOpen(s) && Math.hypot(x - s.whirl.x, y - s.whirl.y) < s.data.whirl.pullPx;
// WHIRL-6: is the ship inside its pull (where foes can't push it)?
export const inWhirl = s => whirlOpen(s) && Math.hypot(s.ship.x - s.whirl.x, s.ship.y - s.whirl.y) < s.data.whirl.pullPx;

// One tick at sea, after the foes have moved. Only in the leg's waves (WHIRL-3).
export function updateWhirl(s) {
  const w = s.whirl, d = s.data.whirl, p = s.ship;
  if (!w) { if (s.openSea) planWhirl(s); return; } // OSEA-5: the tide's next one
  if (!w.open) {
    if (s.legTick < w.at) return;
    if (s.legTick >= w.at + ticksOf(s, d.openSec)) { s.whirl = null; return; } // its time has passed (only when a test moves the clock)
    const [x, y] = clearAway(s, p.x + Math.cos(w.a) * d.distPx, p.y + Math.sin(w.a) * d.distPx, d.mouthPx); // WHIRL-2
    w.x = x; w.y = y; w.open = true; w.until = s.legTick + ticksOf(s, d.openSec);
    emit(s, EV.WHIRL, x, y);
    return;
  }
  if (s.legTick >= w.until) { closeWhirl(s); return; }
  const step = d.itemPullPxPerSec / tickHz(s), h = w.hoard;
  // WHIRL-4. Things already flying to the ship are the ship's.
  drag(s, s.gems, step, i => h.gems.push(s.gems.val[i]));
  drag(s, s.coins, step, i => h.coins.push(s.coins.val[i]));
  drag(s, s.packs, step, () => h.packs++);
  drag(s, s.chests, step, () => h.chests++);
  drag(s, s.crates, step, () => h.crates++);
  // WHIRL-5
  const f = s.foes;
  for (let i = 0; i < f.n; i++) {
    if (f.gone[i] || f.hp[i] <= 0 || f.mv[i] === MOVE.nest || f.mv[i] === MOVE.spikes) continue;
    const dx = w.x - f.x[i], dy = w.y - f.y[i], dist = Math.hypot(dx, dy);
    if (dist >= d.pullPx) continue;
    const go = Math.min(dist, d.foePullPxPerSec * (1 - dist / d.pullPx) / tickHz(s));
    if (dist > 0) {
      const x = f.x[i] + dx / dist * go, y = f.y[i] + dy / dist * go;
      if (!solidAt(s, x, y, f.r[i])) { f.x[i] = x; f.y[i] = y; }
    }
    if (dist - go <= d.mouthPx && !s.defs[f.type[i]].elite && !s.defs[f.type[i]].bounty) swallow(s, i);
  }
  // WHIRL-6
  const dx = w.x - p.x, dy = w.y - p.y, dist = Math.hypot(dx, dy);
  if (dist < d.pullPx && dist > 0) {
    const go = Math.min(dist, d.shipPullPxPerSec * (1 - dist / d.pullPx) / tickHz(s));
    p.x += dx / dist * go; p.y += dy / dist * go;
    stopShip(s);
  }
}

function drag(s, pool, step, take) {
  const w = s.whirl, reach = s.data.whirl.pullPx;
  for (let i = pool.n - 1; i >= 0; i--) {
    if (pool.pull && pool.pull[i]) continue;
    const dx = w.x - pool.x[i], dy = w.y - pool.y[i], d = Math.hypot(dx, dy);
    if (d >= reach) continue;
    if (d <= Math.max(step, 4)) { take(i); removeAt(pool, i); continue; }
    pool.x[i] += dx / d * step; pool.y[i] += dy / d * step;
  }
}

// WHIRL-5: a foe goes under, and what it would have dropped joins the hoard. It isn't a sunk foe.
function swallow(s, i) {
  const f = s.foes, def = s.defs[f.type[i]], h = s.whirl.hoard;
  if (def.gem) h.gems.push(s.data.gems.value[def.gem]);
  if (f.mv[i] === MOVE.thief && f.aux[i] > 0) h.gems.push(f.aux[i]);
  if (def.coinChance >= 1 || (def.coinChance > 0 && rand(s.rng.whirl) < def.coinChance)) h.coins.push(def.coinValue);
  if (def.dropsHealthPack) h.packs++;
  f.gone[i] = 2; // no drops, no split, not counted (as behind the storm wall)
}

// TERR-4: nothing is left inside a rock or island: not what comes back up, nor what was on its way in.
function clearOf(s, x, y) { const q = pushOut(s, x, y, s.data.flotsam.radiusPx); return q ? [q.x, q.y] : [x, y]; }
function letGo(s, w) {
  for (const pool of [s.gems, s.coins, s.packs, s.chests, s.crates]) for (let i = 0; i < pool.n; i++) {
    if (Math.hypot(pool.x[i] - w.x, pool.y[i] - w.y) < s.data.whirl.pullPx) [pool.x[i], pool.y[i]] = clearOf(s, pool.x[i], pool.y[i]);
  }
}

// WHIRL-8: it closes with nobody inside, and the hoard bobs back up in an even spiral.
export function closeWhirl(s) {
  const w = s.whirl;
  s.whirl = null;
  if (!w || !w.open) return;
  letGo(s, w);
  let k = 0;
  const spot = () => { const a = k * SPIRAL, r = 7 * Math.sqrt(k++); return clearOf(s, w.x + Math.cos(a) * r, w.y + Math.sin(a) * r); };
  for (const v of w.hoard.gems) dropGem(s, ...spot(), v);
  for (const v of w.hoard.coins) dropCoin(s, ...spot(), v);
  for (let i = 0; i < w.hoard.packs; i++) dropPack(s, ...spot());
  for (let i = 0; i < w.hoard.chests; i++) dropChest(s, ...spot());
  for (let i = 0; i < w.hoard.crates; i++) (s.crates.n < s.crates.cap ? dropCrate : dropPack)(s, ...spot()); // HEAL-4
  emit(s, EV.WHIRL_OUT, w.x, w.y);
}

// WHIRL-7
export function fallsIn(s) {
  return s.phase === 'waves' && whirlOpen(s) && Math.hypot(s.ship.x - s.whirl.x, s.ship.y - s.whirl.y) <= s.data.whirl.mouthPx;
}

// WHIRL-9: the sea is put aside, and the ship meets the boss alone.
export function enterArena(s) {
  const p = s.ship, w = s.whirl, d = s.data, sea = { x: p.x, y: p.y, heading: p.heading, tick: s.tick };
  if (s.openSea) sea.terrain = s.terrain;
  letGo(s, w); // while the sea's rocks and islands are still there
  for (const name of SEA_POOLS) sea[name] = s[name];
  Object.assign(s, seaPools(d));
  s.phase = 'arena';
  s.whirl = null;
  s.whirlsMet.push(w.boss);
  s.terrain = { leg: -1, cx: 0, cy: 0, x0: 0, y0: 0, w: 0, cellPx: d.terrain.cellPx, grid: [], all: [] };
  s.warns = []; s.inks = [];
  p.x = w.x - d.arena.startPx; p.y = w.y; p.vx = 0; p.vy = 0; p.heading = 0; p.against = 0;
  s.arena = { boss: w.boss, x: w.x, y: w.y, r: d.arena.radiusPx, uid: 0, maxHp: d.whirl.bossHp[s.openSea ? (s.leg - 1) * d.whirl.windows.length + s.whirlNth - 1 : s.leg - 1] * d.whirlBosses[w.boss].hpMult, ticks: 0, hull: p.hull, hoard: w.hoard, sea, mind: null, over: null };
  s.arena.uid = spawnFoe(s, w.boss, w.x, w.y);
  s.foes.hp[0] = s.arena.maxHp; // WHIRL-11
  s.foes.dmg[0] *= s.defs[s.typeIndex[w.boss]].damageMult[s.leg - 1];
  buildGrid(s.grid, s.foes.x, s.foes.y, s.foes.r, s.foes.n);
  MINDS[w.boss].start(s);
  emit(s, EV.ARENA, w.x, w.y);
}

// The storm round the arena holds the ship in.
export function holdIn(s, A) {
  const p = s.ship, dx = p.x - A.x, dy = p.y - A.y, d = Math.hypot(dx, dy), most = A.r - hullBase(s.data, s.hull).radiusPx;
  if (d <= most) return;
  p.x = A.x + dx / d * most; p.y = A.y + dy / d * most;
  const out = (p.vx * dx + p.vy * dy) / d;
  if (out > 0) { p.vx -= out * dx / d; p.vy -= out * dy / d; }
}

// BOSS-9, ADM-8: the ring stops a boss that moves too. Where a circle of radius r at (x, y) ends up.
export function keepIn(s, x, y, r) {
  const A = s.arena || (s.boss && s.boss.arena);
  if (!A) return [x, y];
  const dx = x - A.x, dy = y - A.y, d = Math.hypot(dx, dy), most = A.r - r;
  return d > most ? [A.x + dx / d * most, A.y + dy / d * most] : [x, y];
}

export function updateArena(s) {
  if (s.arena.over) return; // WHIRL-20
  s.arena.ticks++;
  MINDS[s.arena.boss].update(s);
  updateWarnings(s);
}

// WHIRL-12: play seconds left in the fight.
export const arenaLeft = s => Math.max(0, s.data.whirl.fightSec - s.arena.ticks / tickHz(s));

// WHIRL-13 to WHIRL-16: how the fight stands: 'win', 'loss' or null (it goes on). Sinking the boss counts first.
export function arenaResult(s) {
  if (s.arena.over) return null;
  if (s.arena.sunk) return 'win';
  return (s.ship.hull <= 0 && !s.god) || s.arena.ticks >= ticksOf(s, s.data.whirl.fightSec) ? 'loss' : null;
}

// WHIRL-20: the fight is over, but the ship stays in the arena a moment longer: nothing there can hurt
// it, a win's loot comes to it, and the sea still waits.
export function endFight(s, result) {
  const A = s.arena, p = s.ship, w = s.data.whirl;
  s.whirls.push({ leg: s.leg, boss: A.boss, result, ticks: A.ticks });
  p.hull = Math.min(p.maxHull, A.hull); // WHIRL-16
  for (const name of ['foes', 'foeShots', 'bombs', 'harpoons', 'boarders']) s[name].n = 0;
  s.warns = []; s.inks = [];
  A.mind.phase = 'over';
  A.over = { result, left: ticksOf(s, result === 'win' ? w.winSec : w.loseSec), wait: ticksOf(s, w.lootWaitSec) };
  if (result === 'win') reward(s, A.hoard, A.sunk.x ?? A.x, A.sunk.y ?? A.y);
}

// One tick of that moment; true when it is time to go. Never before all the loot is aboard and opened.
export function calmOver(s) {
  const o = s.arena.over, loot = [s.gems, s.coins, s.packs, s.chests];
  if (o.wait > 0 && --o.wait === 0) for (const pool of loot) pool.pull.fill(1, 0, pool.n);
  if (o.left > 0) o.left--;
  return o.left === 0 && loot.every(q => q.n === 0) && !s.reveals.length && !(s.pendingLevels > 0);
}

export function leaveArena(s) {
  const A = s.arena, p = s.ship, d = s.data, f = A.sea.foes, away = s.tick - A.sea.tick;
  for (const name of SEA_POOLS) s[name] = A.sea[name];
  s.phase = 'waves';
  s.arena = null; s.warns = []; s.inks = [];
  p.x = A.sea.x; p.y = A.sea.y; p.heading = A.sea.heading; p.vx = 0; p.vy = 0; p.against = 0;
  s.terrain = s.openSea ? A.sea.terrain : null; // OSEA-3: what is left of the last tide's sea is still there
  refreshTerrain(s);
  // The sea's clocks that run on s.tick waited too.
  shift(s.harpoons, ['since', 'end'], away);
  shift(s.boarders, ['left', 'landed', 'hitAt'], away);
  shift(s.flares, ['fired', 'land', 'out'], away);
  const P = d.limits.parrots;
  for (let i = 0; i < f.n * P; i++) f.pnext[i] += away;
  // WHIRL-17
  s.safeUntil = s.tick + ticksOf(s, d.whirl.safeSec);
  foesClear(s);
  emit(s, EV.WHIRL_OUT, p.x, p.y);
}

// WHIRL-17, OSEA-9: foes near the ship are pushed out of its way.
export function foesClear(s) {
  const p = s.ship, d = s.data, f = s.foes;
  for (let i = 0; i < f.n; i++) {
    if (f.mv[i] === MOVE.nest || f.mv[i] === MOVE.spikes) continue;
    const dx = f.x[i] - p.x, dy = f.y[i] - p.y, dist = Math.hypot(dx, dy);
    if (dist >= d.whirl.clearPx) continue;
    const a = dist > 1e-6 ? Math.atan2(dy, dx) : i * SPIRAL;
    [f.x[i], f.y[i]] = clearAway(s, p.x + Math.cos(a) * d.whirl.clearPx, p.y + Math.sin(a) * d.whirl.clearPx, f.r[i]);
  }
  buildGrid(s.grid, f.x, f.y, f.r, f.n);
}

function shift(pool, names, by) { for (const k of names) for (let i = 0; i < pool.n; i++) pool[k][i] += by; }

// WHIRL-14: the hoard and the boss's own loot burst out where it sank, then fly to the ship. The
// arena's own pools were empty, so everything fits.
function reward(s, h, bx, by) {
  const d = s.data, W = d.whirl;
  let k = 0;
  const spot = () => { const a = k * SPIRAL, r = 8 + 5 * Math.sqrt(k++); return keepIn(s, bx + Math.cos(a) * r, by + Math.sin(a) * r, 8); };
  // At most this many of each; the values are shared out over them, so nothing is lost.
  const heap = (list, most) => { const out = []; list.forEach((v, i) => { out[i % most] = (out[i % most] || 0) + v; }); return out; };
  for (let i = 0; i < h.chests + W.bossChests; i++) dropChest(s, ...spot());
  for (let i = 0; i < W.bossGems; i++) dropGem(s, ...spot(), d.gems.value.large);
  for (const v of heap(Array(W.bossGold).fill(1), 6)) dropCoin(s, ...spot(), v);
  for (let i = 0; i < h.packs + h.crates; i++) dropPack(s, ...spot());
  for (const v of heap(h.gems, 60)) dropGem(s, ...spot(), v);
  for (const v of heap(h.coins, 40)) dropCoin(s, ...spot(), v);
}

// For the run's fingerprint (DET-2).
export function mixWhirl(s, mix) {
  mix(s.rng.whirl.s); mix(s.whirls.length); mix(s.safeUntil);
  const w = s.whirl, A = s.arena;
  if (w) for (const v of [w.open ? 1 : 0, w.at, w.x, w.y, w.hoard.gems.length, w.hoard.coins.length]) mix(v);
  if (A) { for (const v of [A.uid, A.ticks, A.mind.ticks, A.mind.sets, A.mind.strikes || 0, A.mind.a || 0, A.over ? A.over.left : -1, A.pull || 0]) mix(v); for (const q of s.warns) { mix(q.x); mix(q.y); mix(q.age); } for (const q of s.inks) { mix(q.x); mix(q.left); } }
}
