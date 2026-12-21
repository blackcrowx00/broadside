// The Broadside simulation. Pure: no DOM, timers, Math.random, Date, storage
// or network. step(s, input) advances exactly one fixed tick (DET-1). The same
// seed and the same inputs give the same run (DET-2). Every number comes from
// the game data passed to createRun (web/data/).
//
// Grown from the Lab prototype (our own code): foes, shots, gems and events
// live in pools of typed arrays sized once, so nothing is allocated per tick.
// A removed entry is replaced by the last live entry (swap-remove).
//
// Built so far: sailing (MOVE-9), the four v1 weapons (GUN rules: Deck
// Cannons all around or, with gun.mode "sides", from the sides; Powder Kegs,
// Parrot Familiar, Mortar), crew and stats (CREW rules), every v1 foe and its
// trick (FOE rules), waves, surges, lulls, elites and tuna (WAVE rules), the
// screen limits (CAP rules), gems, coins, health packs, levels and the
// level-up picker (XP and LVL rules), elite chests and their reveal (CHEST
// rules), and evolutions (EVO rules). Not yet: the Storm Front, the port and
// the boss.
import { makeStreams, rand, pickWeighted } from './rng.js';
import { createGrid, buildGrid, queryCircle } from './grid.js';

// Events the sim writes for the renderer (and later audio): type, x, y, v, k.
export const EV = { FIRE: 1, HIT: 2, SINK: 3, PICKUP: 4, HURT: 5, LEVEL: 6, SPLASH: 7, HEAL: 8, FOE_FIRE: 9, SPAWN: 10, COIN: 11, SWIM_AWAY: 12, BLAST: 13, KEG: 14, LOB: 15, CHEST: 16 };

// How a foe moves (data `move`), as small numbers for the pool.
export const MOVE = { chase: 0, wobble: 1, jet: 2, dive: 3, keepDistance: 4, charge: 5, swimPast: 6 };

const EPS = 1e-9;
const F64 = Float64Array, F32 = Float32Array, I32 = Int32Array, U8 = Uint8Array;

function makePool(cap, fields) {
  const p = { n: 0, cap, arrays: [] };
  for (const [name, T, per = 1] of fields) { p[name] = new T(cap * per); p.arrays.push([p[name], per]); }
  return p;
}

function removeAt(p, i) {
  const last = --p.n;
  if (i === last) return;
  for (const [a, per] of p.arrays) {
    if (per === 1) a[i] = a[last];
    else a.copyWithin(i * per, last * per, last * per + per);
  }
}

function emit(s, type, x, y, v = 0, k = 0) {
  const ev = s.ev;
  if (ev.n >= ev.cap) return; // the renderer is behind: drop cosmetic events
  const i = ev.n++;
  ev.type[i] = type; ev.x[i] = x; ev.y[i] = y; ev.v[i] = v; ev.k[i] = k;
}

// A weapon's stats at a level: the base, plus what each level adds (data `levels`).
export function weaponStats(data, id, level) {
  const def = data.weapons[id];
  const out = {};
  for (const k in def) if (typeof def[k] === 'number') out[k] = def[k];
  for (let L = 2; L <= level; L++) {
    const add = def.levels[L - 2] || {};
    for (const k in add) {
      if (k.endsWith('Pct')) { const stat = k.slice(0, -3); out[stat] += def[stat] * add[k] / 100; }
      else out[k] += add[k];
    }
  }
  return out;
}

// XP-4: XP to go from level L to L+1.
export function xpToNext(data, L) {
  const X = data.xp;
  return X.first + X.growth * (L - 1) + Math.floor(X.curve * (L - 1) * (L - 1));
}

const legIndex = s => s.leg - 1;
// Weapon and crew ids in data order (the data objects also hold maxLevel).
const idsOf = obj => Object.keys(obj).filter(k => obj[k] && typeof obj[k] === 'object');

// The run is still being played: at sea, in the level-up picker or in a chest reveal.
export const running = s => s.mode === 'sea' || s.mode === 'levelUp' || s.mode === 'chest';

// opts: seed, leg (1-based, default 1), waves (default true; false = tests place
// their own foes), god (the ship can't be hurt; for bots and stress tests),
// stressTarget (keep this many foes alive, ignoring waves and caps; for fps checks).
export function createRun(data, opts = {}) {
  const L = data.limits;
  const seed = (opts.seed ?? 1) >>> 0;
  const leg = Math.min(Math.max(1, opts.leg | 0 || 1), data.run.legs);
  const types = Object.keys(data.foes);
  const typeIndex = Object.fromEntries(types.map((t, i) => [t, i]));
  const startWeapon = data.run.startWeapon;
  const cols = Math.round(data.view.refW / data.coverage.cellPx), rows = Math.round(data.view.refH / data.coverage.cellPx);
  const s = {
    data, seed, leg,
    mode: 'sea', // 'sea' | 'levelUp' (the picker: no ticks) | 'chest' (a chest reveal: no ticks) | 'over' | 'legEnd' (legEnd stands in for the Storm Front, next phase)
    result: null,
    tick: 0, legTick: 0,
    god: !!opts.god, waves: opts.waves !== false, stressTarget: opts.stressTarget | 0,
    rng: makeStreams(seed),
    types, typeIndex,
    ship: {
      x: 0, y: 0, vx: 0, vy: 0, heading: 0,
      hull: data.ship.hull, maxHull: data.ship.hull,
      level: 1, xp: 0, xpNext: xpToNext(data, 1), gold: 0, sunk: 0,
    },
    // The ship's stats from crew and Shipyard (CREW-2 to CREW-4); recomputeStats fills them.
    stats: {},
    // Shipyard bonuses (META-5). The Shipyard comes in a later phase, so every rank is 0 for now.
    shipyard: { damagePct: 0, cooldownCutPct: 0, speedPct: 0, pickupPct: 0, maxHull: 0, hullPerSec: 0, rerolls: 0 },
    weaponIds: idsOf(data.weapons), crewIds: idsOf(data.crew),
    weapons: [{ id: startWeapon, level: 1 }],
    crew: [],
    guns: [],
    // Level-ups waiting, counting the one the picker shows (XP-5), and the picker (LVL rules).
    pendingLevels: 0, picker: null, pickers: 0,
    rerolls: 0, banishes: data.levelUp.banishes, banished: [],
    // Chests opened and waiting to be shown, the one on screen first (CHEST-3, CHEST-4),
    // and the recipes the ship has held both halves of (EVO-7).
    reveals: [], chestsOpened: 0, known: [],
    budget: 0, nextElite: 0, pendingElites: 0,
    coverage: 0, cols, rows,
    count: { spawned: 0, skipped: 0, byType: {} },
    nextUid: 1,
    foes: makePool(L.foes, [['x', F64], ['y', F64], ['hp', F64], ['r', F32], ['cr', F32], ['spd', F32], ['dmg', F32],
      ['type', U8], ['mv', U8], ['uid', I32], ['flash', F32], ['touchCd', F64], ['timer', F64], ['act', U8],
      ['hx', F64], ['hy', F64], ['mvx', F32], ['mvy', F32], ['wob', F64], ['gone', U8], ['pnext', I32, L.parrots]]),
    shots: makePool(L.shots, [['x', F64], ['y', F64], ['vx', F64], ['vy', F64], ['left', F64], ['dmg', F64], ['pierce', I32], ['r', F32], ['nHit', U8], ['hits', I32, L.shotHitMemory]]),
    foeShots: makePool(L.foeShots, [['x', F64], ['y', F64], ['vx', F64], ['vy', F64], ['left', F64], ['dmg', F32], ['r', F32]]),
    gems: makePool(data.gems.max, [['x', F64], ['y', F64], ['val', F64], ['pull', U8]]),
    coins: makePool(data.coins.max, [['x', F64], ['y', F64], ['val', F64], ['pull', U8]]),
    packs: makePool(L.healthPacks, [['x', F64], ['y', F64], ['pull', U8]]),
    chests: makePool(L.chests, [['x', F64], ['y', F64], ['pull', U8]]),
    kegs: makePool(L.kegs, [['x', F64], ['y', F64], ['age', F64], ['arm', F64], ['fuse', F64], ['dmg', F64], ['blast', F64], ['r', F32], ['chain', F64], ['boom', U8]]),
    shells: makePool(L.shells, [['sx', F64], ['sy', F64], ['tx', F64], ['ty', F64], ['age', F64], ['flight', F64], ['dmg', F64], ['blast', F64]]),
    parrots: makePool(L.parrots, [['x', F64], ['y', F64]]),
    ev: makePool(L.events, [['type', U8], ['x', F32], ['y', F32], ['v', F32], ['k', U8]]),
    grid: createGrid(data.grid.cellPx, data.grid.bits, L.foes),
    scratch: new I32(1024),
    pushX: new F64(L.foes), pushY: new F64(L.foes),
    cells: new U8(cols * rows),
    best: new I32(64), bestD: new F64(64),
  };
  s.rerolls = data.levelUp.rerolls + s.shipyard.rerolls; // RUN-2, LVL-7
  recomputeStats(s);
  return s;
}

// --- Stats (CREW-2 to CREW-4) -----------------------------------------------

// Each stat = (base + flat bonuses) × (1 + the sum of percentage bonuses), from
// the crew (each effect once per level) and the Shipyard. Called only when a
// weapon, crew member, level or Shipyard rank changes (CREW-4).
export function recomputeStats(s) {
  const d = s.data;
  const sum = { damagePct: 0, cooldownCutPct: 0, speedPct: 0, pickupPct: 0, maxHull: 0, hullPerSec: 0 };
  for (const c of s.crew) {
    const def = d.crew[c.id];
    for (const k in sum) if (typeof def[k] === 'number') sum[k] += def[k] * c.level;
  }
  for (const k in sum) sum[k] += s.shipyard[k] || 0;
  const st = s.stats;
  st.damageMult = 1 + sum.damagePct / 100;
  st.cooldownMult = Math.max(d.stats.minCooldownMult, 1 - sum.cooldownCutPct / 100); // CREW-3
  st.speedPxPerSec = d.ship.speedPxPerSec * (1 + sum.speedPct / 100);
  st.pickupRadiusPx = d.ship.pickupRadiusPx * (1 + sum.pickupPct / 100);
  st.maxHull = d.ship.hull + sum.maxHull;
  st.hullRegenPerSec = d.ship.hullRegenPerSec + sum.hullPerSec;
  s.ship.maxHull = st.maxHull;
  if (s.ship.hull > st.maxHull) s.ship.hull = st.maxHull;
  // Each owned weapon's stats at its level (GUN-2), keeping its timers.
  const old = new Map(s.guns.map(g => [g.id, g]));
  s.guns = s.weapons.map(w => {
    const g = old.get(w.id) || { id: w.id, timer: 0, timerB: 0, angle: 0, volleys: 0 };
    if (w.from) Object.assign(g, evolvedStats(d, w.from, w.id));
    else Object.assign(g, weaponStats(d, w.id, w.level));
    g.level = w.level;
    g.kind = d.weapons[w.from || w.id].kind;
    return g;
  });
  markKnown(s);
}

// --- Evolutions (EVO rules) ---------------------------------------------------

// EVO-5, EVO-6: an evolved weapon is its base weapon at max level, changed by its evo data.
export function evolvedStats(data, from, becomes) {
  const out = weaponStats(data, from, data.weapons.maxLevel), e = data.evo[becomes] || {};
  if (e.extraShots) out.shots += e.extraShots;
  if (e.ringEvery) { out.ringEvery = e.ringEvery; out.ringShots = e.ringShots; }
  if (e.cooldownMult) out.cooldownSec *= e.cooldownMult;
  if (e.chainPx) out.chainPx = e.chainPx;
  return out;
}

// EVO-7: a recipe is known once the ship has held both halves, at any levels (it stays known).
function markKnown(s) {
  for (const r of s.data.evo.recipes) {
    if (s.known.includes(r.becomes)) continue;
    if (s.weapons.some(w => w.id === r.weapon) && s.crew.some(c => c.id === r.crew)) s.known.push(r.becomes);
  }
}

// EVO-1, EVO-4: the first recipe in data order that is ready (weapon at max level, crew at any level).
export function readyRecipe(s) {
  const max = s.data.weapons.maxLevel;
  return s.data.evo.recipes.find(r => s.weapons.some(w => w.id === r.weapon && !w.from && w.level >= max) && s.crew.some(c => c.id === r.crew)) || null;
}

// EVO-3: the evolved weapon takes its base weapon's slot and has no levels.
function evolve(s, r) {
  const i = s.weapons.findIndex(w => w.id === r.weapon);
  s.weapons[i] = { id: r.becomes, from: r.weapon };
  recomputeStats(s);
}

// --- Upgrades and the level-up picker (LVL rules) ---------------------------

const isFillIn = c => c.kind === 'patchHull' || c.kind === 'goldPouch';
const cardKey = c => `${c.kind}:${c.id || ''}`;

// LVL-3, LVL-4: every upgrade the ship could take now, in data order, with its weight.
export function upgradePool(s) {
  const d = s.data, out = [], mult = d.levelUp.ownedWeightMult;
  const add = (ids, defs, owned, slots, maxLevel, newKind, levelKind) => {
    for (const id of ids) {
      if (s.banished.includes(id)) continue;
      if (owned.some(o => o.from === id)) continue; // EVO-3: evolved, never offered again
      const have = owned.find(o => o.id === id);
      if (have) { if (have.level < maxLevel) out.push({ item: { kind: levelKind, id, level: have.level + 1 }, weight: defs[id].weight * mult }); }
      else if (owned.length < slots) out.push({ item: { kind: newKind, id, level: 1 }, weight: defs[id].weight });
    }
  };
  add(s.weaponIds, d.weapons, s.weapons, d.slots.weapons, d.weapons.maxLevel, 'newWeapon', 'weaponLevel');
  add(s.crewIds, d.crew, s.crew, d.slots.crew, d.crew.maxLevel, 'newCrew', 'crewLevel');
  return out;
}

// Draw up to n items from the pool with no repeats (loot stream), leaving out `skip` keys.
function drawItems(s, n, skip = []) {
  const weights = {}, items = {};
  for (const { item, weight } of upgradePool(s)) {
    const k = cardKey(item);
    if (skip.includes(k) || weight <= 0) continue;
    weights[k] = weight; items[k] = item;
  }
  const out = [];
  while (out.length < n && Object.keys(weights).length) {
    const k = pickWeighted(s.rng.loot, weights);
    out.push(items[k]);
    delete weights[k];
  }
  return out;
}

// LVL-5: the k-th fill-in card (counting from 0): Patch Hull, Gold Pouch, Patch Hull ...
const fillIn = k => ({ kind: k % 2 === 0 ? 'patchHull' : 'goldPouch' });

function dealCards(s) {
  const n = s.data.levelUp.cards;
  const cards = drawItems(s, n);
  for (let k = 0; cards.length < n; k++) cards.push(fillIn(k));
  return cards;
}

function openPicker(s) {
  s.picker = { id: ++s.pickers, cards: dealCards(s) };
  s.mode = 'levelUp';
}

function closePicker(s) {
  s.pendingLevels--;
  s.picker = null;
  if (s.pendingLevels > 0) openPicker(s); // XP-5: the next queued level-up
  else s.mode = 'sea';
}

// Applies one upgrade: a card, a chest's reward, and later the shop (LVL-10).
// Returns { ok: true } or { error }.
export function applyUpgrade(s, item) {
  const d = s.data, p = s.ship, id = item && item.id;
  switch (item && item.kind) {
    case 'newWeapon':
      if (!s.weaponIds.includes(id)) return { error: 'no such weapon' };
      if (s.weapons.some(w => w.id === id || w.from === id)) return { error: 'already owned' };
      if (s.weapons.length >= d.slots.weapons) return { error: 'no free weapon slot' }; // GUN-2
      s.weapons.push({ id, level: 1 });
      break;
    case 'weaponLevel': {
      const w = s.weapons.find(x => x.id === id);
      if (!w) return { error: 'not owned' };
      if (w.from) return { error: 'evolved weapons have no levels' }; // EVO-3
      if (w.level >= d.weapons.maxLevel) return { error: 'already at max level' };
      w.level++;
      break;
    }
    case 'newCrew': case 'crewLevel': {
      if (!s.crewIds.includes(id)) return { error: 'no such crew member' };
      let c = s.crew.find(x => x.id === id);
      if (item.kind === 'newCrew') {
        if (c) return { error: 'already aboard' };
        if (s.crew.length >= d.slots.crew) return { error: 'no free crew slot' }; // CREW-1
        c = { id, level: 1 };
        s.crew.push(c);
      } else {
        if (!c) return { error: 'not aboard' };
        if (c.level >= d.crew.maxLevel) return { error: 'already at max level' };
        c.level++;
      }
      recomputeStats(s);
      // Given once, when the level is taken: Ship's Cook repairs, Lucky Doubloon adds rerolls (LVL-7).
      const def = d.crew[id];
      if (def.maxHull) p.hull = Math.min(p.maxHull, p.hull + def.maxHull);
      if (def.rerollsPerLevel) s.rerolls += def.rerollsPerLevel;
      return { ok: true };
    }
    case 'patchHull': p.hull = Math.min(p.maxHull, p.hull + d.levelUp.patchHull); return { ok: true };
    case 'goldPouch': p.gold += d.levelUp.goldPouch; return { ok: true };
    default: return { error: 'unknown upgrade' };
  }
  recomputeStats(s);
  return { ok: true };
}

// --- Spawning -------------------------------------------------------------

// WAVE-1: a random point (sea stream) on the edge of the reference view
// grown by spawn.ringMarginPx, around the ship (DET-6).
export function ringPoint(s) {
  const d = s.data;
  const hw = d.view.refW / 2 + d.spawn.ringMarginPx, hh = d.view.refH / 2 + d.spawn.ringMarginPx;
  let t = rand(s.rng.sea) * 4 * (hw + hh);
  let x, y;
  if (t < 2 * hw) { x = -hw + t; y = -hh; }
  else if ((t -= 2 * hw) < 2 * hh) { x = hw; y = -hh + t; }
  else if ((t -= 2 * hh) < 2 * hw) { x = hw - t; y = hh; }
  else { t -= 2 * hw; x = -hw; y = hh - t; }
  return [s.ship.x + x, s.ship.y + y];
}

const legTable = s => s.data.waves[`leg${s.leg}`] || s.data.waves.leg1;
const tickHz = s => s.data.sim.tickHz;
function minuteOf(s) {
  const table = legTable(s);
  return Math.min(Math.floor(s.legTick / (60 * tickHz(s))), table.ratePerMin.length - 1);
}

// WAVE-4, WAVE-7: in a lull? Counted in whole ticks so it is exact.
export function inLull(s) {
  const w = s.data.wave, hz = tickHz(s);
  if (!w.lullsEnabled) return false;
  const cycle = Math.round((w.surgeSec + w.lullSec) * hz);
  return s.legTick % cycle >= Math.round(w.surgeSec * hz);
}

// WAVE-2, WAVE-3, WAVE-5, RUN-4: foes per second right now.
export function rateNow(s) {
  const base = legTable(s).ratePerMin[minuteOf(s)] * s.data.leg.rateMult[legIndex(s)];
  return inLull(s) ? base * s.data.wave.lullRateMult : base;
}

// WAVE-2, WAVE-8, WAVE-9: this minute's mix, plus the leg's newcomers, without
// any type whose firstLeg is later than this leg.
export function mixNow(s) {
  const out = {};
  const add = (m) => { for (const k in m) if (s.data.foes[k] && s.data.foes[k].firstLeg <= s.leg) out[k] = (out[k] || 0) + m[k]; };
  add(legTable(s).mixPerMin[minuteOf(s)]);
  add(s.data.waves.newcomers[legIndex(s)] || {});
  return out;
}

// CAP-1, CAP-3, CAP-6.
function capped(s) {
  const c = s.data.caps;
  if (!c.enabled) return false;
  return s.foes.n >= c.maxAlive[legIndex(s)] || s.coverage >= c.maxCoverage;
}

// Puts a foe of a data type at (x, y). Returns its uid, or -1 (no such type, pool full).
export function spawnFoe(s, type, x, y) {
  const ti = s.typeIndex[type];
  const f = s.foes;
  if (ti === undefined || f.n >= f.cap) return -1;
  const def = s.data.foes[type];
  const i = f.n++;
  f.x[i] = x; f.y[i] = y;
  f.hp[i] = def.hp * s.data.leg.hpMult[legIndex(s)];
  f.r[i] = def.radiusPx; f.cr[i] = def.coverRadiusPx;
  f.spd[i] = def.speedPxPerSec; f.dmg[i] = def.touchDamage;
  f.type[i] = ti; f.mv[i] = MOVE[def.move] ?? MOVE.chase;
  f.uid[i] = s.nextUid++;
  f.flash[i] = 0; f.touchCd[i] = 0; f.timer[i] = 0; f.act[i] = 0; f.wob[i] = 0; f.gone[i] = 0;
  f.pnext.fill(0, i * s.data.limits.parrots, (i + 1) * s.data.limits.parrots);
  f.mvx[i] = s.ship.x < x ? -1 : 1; f.mvy[i] = 0;
  // FOE-14: a tuna's line is set once, at where the ship is now.
  const dx = s.ship.x - x, dy = s.ship.y - y, d = Math.hypot(dx, dy) || 1;
  f.hx[i] = dx / d; f.hy[i] = dy / d;
  s.count.spawned++;
  s.count.byType[type] = (s.count.byType[type] || 0) + 1;
  emit(s, EV.SPAWN, x, y, 0, ti);
  return f.uid[i];
}

function spawnOnRing(s, type) {
  const [x, y] = ringPoint(s);
  return spawnFoe(s, type, x, y);
}

function spawner(s) {
  const d = s.data, hz = tickHz(s);
  if (s.stressTarget) { // fps checks: hold the foe count at the target
    const mix = mixNow(s);
    for (let k = 0; k < 40 && s.foes.n < s.stressTarget; k++) spawnOnRing(s, pickWeighted(s.rng.sea, mix));
    return;
  }
  if (!s.waves) return;
  const table = legTable(s);
  // WAVE-6, WAVE-5: elites at fixed leg times; one due in a lull waits for the surge. CAP-5: no caps.
  const at = table.elitesAtSec || [];
  while (s.nextElite < at.length && s.legTick >= Math.round(at[s.nextElite] * hz)) { s.pendingElites++; s.nextElite++; }
  if (s.pendingElites > 0 && !inLull(s)) {
    for (; s.pendingElites > 0; s.pendingElites--) spawnOnRing(s, table.elite);
  }
  // FOE-15: types with `everySec` (the tuna) come at each whole multiple of it, ignoring caps (CAP-5).
  for (const type of s.types) {
    const every = d.foes[type].everySec;
    if (!every || d.foes[type].firstLeg > s.leg) continue;
    const ticks = Math.round(every * hz);
    if (ticks > 0 && s.legTick % ticks === 0) spawnOnRing(s, type);
  }
  // WAVE-3: the spawn budget. CAP-4: a capped spawn is skipped, not saved.
  s.budget += rateNow(s) / hz;
  while (s.budget >= 1) {
    s.budget -= 1;
    if (capped(s)) { s.count.skipped++; continue; }
    const type = pickWeighted(s.rng.sea, mixNow(s));
    if (type) spawnOnRing(s, type);
  }
}

// --- Coverage (CAP-2) -------------------------------------------------------

// Covered cells ÷ all cells of the reference view around the ship. A cell is
// covered when its centre is within (or exactly on) a foe's cover radius.
export function coverageNow(s) {
  const d = s.data, f = s.foes, cells = s.cells, cols = s.cols, rows = s.rows;
  const cell = d.coverage.cellPx;
  const left = s.ship.x - d.view.refW / 2, top = s.ship.y - d.view.refH / 2;
  cells.fill(0);
  let covered = 0;
  for (let k = 0; k < f.n; k++) {
    const fx = f.x[k], fy = f.y[k], cr = f.cr[k], rr = cr * cr;
    const i0 = Math.max(0, Math.floor((fx - cr - left) / cell) - 1), i1 = Math.min(cols - 1, Math.floor((fx + cr - left) / cell) + 1);
    const j0 = Math.max(0, Math.floor((fy - cr - top) / cell) - 1), j1 = Math.min(rows - 1, Math.floor((fy + cr - top) / cell) + 1);
    for (let j = j0; j <= j1; j++) {
      const dy = top + (j + 0.5) * cell - fy;
      for (let i = i0; i <= i1; i++) {
        const dx = left + (i + 0.5) * cell - fx;
        if (dx * dx + dy * dy <= rr) {
          const c = j * cols + i;
          if (!cells[c]) { cells[c] = 1; covered++; }
        }
      }
    }
  }
  return covered / (cols * rows);
}

// --- The ship (MOVE-8, MOVE-9) ---------------------------------------------

function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a <= -Math.PI) a += 2 * Math.PI;
  return a;
}

function moveShip(s, input) {
  const d = s.data, p = s.ship, dt = 1 / tickHz(s);
  let mx = Number(input && input.mx) || 0, my = Number(input && input.my) || 0;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  const top = s.stats.speedPxPerSec;
  const tvx = mx * top, tvy = my * top;
  const dvx = tvx - p.vx, dvy = tvy - p.vy, dl = Math.hypot(dvx, dvy), maxDv = d.ship.accelPxPerSec2 * dt;
  if (dl <= maxDv) { p.vx = tvx; p.vy = tvy; }
  else { p.vx += dvx / dl * maxDv; p.vy += dvy / dl * maxDv; }
  if (Math.hypot(p.vx, p.vy) > EPS) {
    const diff = wrapAngle(Math.atan2(p.vy, p.vx) - p.heading), maxTurn = d.ship.turnDegPerSec * Math.PI / 180 * dt;
    p.heading = Math.abs(diff) <= maxTurn ? Math.atan2(p.vy, p.vx) : wrapAngle(p.heading + Math.sign(diff) * maxTurn);
  }
  p.x += p.vx * dt; p.y += p.vy * dt;
  if (s.stats.hullRegenPerSec > 0 && p.hull > 0) p.hull = Math.min(p.maxHull, p.hull + s.stats.hullRegenPerSec * dt);
}

function hurt(s, dmg, x, y) {
  if (s.god || dmg <= 0) return;
  s.ship.hull -= dmg;
  emit(s, EV.HURT, x, y, dmg);
}

// --- Foes (FOE-2 to FOE-17) -------------------------------------------------

// FOE-11: is foe i under water right now?
export function isDiving(s, i) {
  return s.foes.mv[i] === MOVE.dive && s.foes.act[i] === 1;
}

// Crowd spacing (from the Lab prototype): every foe works out its push from
// the current positions first, then all pushes are applied together, so the
// result doesn't depend on pool order. Each push is capped per tick.
function spreadCrowd(s) {
  const f = s.foes, c = s.data.crowd, near = s.scratch, dt = 1 / tickHz(s);
  const limit = Math.min(c.neighbours + 1, near.length);
  for (let i = 0; i < f.n; i++) {
    const xi = f.x[i], yi = f.y[i], ri = f.r[i];
    const m = queryCircle(s.grid, f.x, f.y, f.r, xi, yi, ri * c.feel, near, limit);
    let ax = 0, ay = 0;
    for (let k = 0; k < m; k++) {
      const j = near[k];
      if (j === i) continue;
      const comfort = (ri + f.r[j]) * c.space;
      let ux = xi - f.x[j], uy = yi - f.y[j];
      let dist = Math.hypot(ux, uy);
      if (dist >= comfort) continue;
      if (dist < 0.01) { const ang = f.uid[i] * 2.39996; ux = Math.cos(ang); uy = Math.sin(ang); dist = 0.01; }
      else { ux /= dist; uy /= dist; }
      const size = comfort / dist - 1;
      ax += ux * size; ay += uy * size;
    }
    ax *= c.strength * dt; ay *= c.strength * dt;
    const len = Math.hypot(ax, ay);
    if (len > c.foeMaxStepPx) { ax *= c.foeMaxStepPx / len; ay *= c.foeMaxStepPx / len; }
    s.pushX[i] = ax; s.pushY[i] = ay;
  }
}

function fireFoeShot(s, x, y, ux, uy, def) {
  const p = s.foeShots;
  if (p.n >= p.cap) return;
  const i = p.n++;
  p.x[i] = x; p.y[i] = y;
  p.vx[i] = ux * def.shotSpeedPxPerSec; p.vy[i] = uy * def.shotSpeedPxPerSec;
  p.left[i] = def.shotRangePx; p.dmg[i] = def.shotDamage; p.r[i] = def.shotRadiusPx;
  emit(s, EV.FOE_FIRE, x, y, Math.atan2(uy, ux));
}

function updateFoes(s) {
  const d = s.data, f = s.foes, p = s.ship, dt = 1 / tickHz(s);
  const R = d.ship.radiusPx, slack = d.crowd.touchSlackPx, recycle = d.foe.recycleDistPx;
  buildGrid(s.grid, f.x, f.y, f.r, f.n);
  spreadCrowd(s);
  let pushX = 0, pushY = 0;
  for (let i = 0; i < f.n; i++) {
    const def = d.foes[s.types[f.type[i]]], mv = f.mv[i];
    f.timer[i] += dt;
    if (f.touchCd[i] > 0) f.touchCd[i] = Math.max(0, f.touchCd[i] - dt);
    if (f.flash[i] > 0) f.flash[i] = Math.max(0, f.flash[i] - dt);
    const x = f.x[i], y = f.y[i];
    let dx = p.x - x, dy = p.y - y;
    const dist = Math.hypot(dx, dy) || EPS;
    // FOE-6 / FOE-14: too far away. Tuna swim off; others come back on the ring, keeping hp and timers (FOE-17).
    if (dist > recycle) {
      if (mv === MOVE.swimPast) { f.gone[i] = 1; continue; }
      const [rx, ry] = ringPoint(s);
      f.x[i] = rx; f.y[i] = ry;
      continue;
    }
    const ux = dx / dist, uy = dy / dist;
    const t = f.timer[i];
    let vx = 0, vy = 0, extraX = 0, extraY = 0, clamp = true, harmless = false;
    switch (mv) {
      case MOVE.wobble: { // FOE-8
        vx = ux * f.spd[i]; vy = uy * f.spd[i];
        const off = def.wobblePx * Math.sin(2 * Math.PI * def.wobbleHz * t);
        const dOff = off - f.wob[i];
        f.wob[i] = off;
        extraX = -uy * dOff; extraY = ux * dOff;
        break;
      }
      case MOVE.jet: { // FOE-10
        const ph = t % (def.jetSec + def.driftSec);
        const sp = ph < def.jetSec ? def.jetSpeedPxPerSec : def.driftSpeedPxPerSec;
        f.act[i] = ph < def.jetSec ? 1 : 0;
        vx = ux * sp; vy = uy * sp;
        break;
      }
      case MOVE.dive: { // FOE-11
        const under = t >= def.diveEverySec - EPS && (t % def.diveEverySec) < def.diveSec;
        f.act[i] = under ? 1 : 0;
        if (under) { harmless = true; clamp = false; }
        vx = ux * f.spd[i]; vy = uy * f.spd[i];
        break;
      }
      case MOVE.keepDistance: { // FOE-12
        const dir = dist > def.holdRangePx ? 1 : dist < def.holdRangePx ? -1 : 0;
        vx = ux * f.spd[i] * dir; vy = uy * f.spd[i] * dir;
        if (t >= def.shotSec - EPS && dist <= def.shotRangePx) {
          fireFoeShot(s, x, y, ux, uy, def);
          f.timer[i] = 0;
        }
        break;
      }
      case MOVE.charge: { // FOE-13
        if (!f.act[i] && t >= def.chargeEverySec - EPS && dist <= def.chargeRangePx) {
          f.act[i] = 1; f.hx[i] = ux; f.hy[i] = uy; f.timer[i] = 0;
        } else if (f.act[i] && t >= def.chargeSec - EPS) f.act[i] = 0;
        if (f.act[i]) { const sp = f.spd[i] * def.chargeSpeedMult; vx = f.hx[i] * sp; vy = f.hy[i] * sp; }
        else { vx = ux * f.spd[i]; vy = uy * f.spd[i]; }
        break;
      }
      case MOVE.swimPast: // FOE-14
        vx = f.hx[i] * f.spd[i]; vy = f.hy[i] * f.spd[i];
        harmless = true; clamp = false;
        break;
      default: // FOE-2, FOE-9: chase
        vx = ux * f.spd[i]; vy = uy * f.spd[i];
    }
    // Its own move, stopping at the ship's edge (it never steers onto the ship).
    let ox = x + vx * dt + extraX, oy = y + vy * dt + extraY;
    if (clamp) {
      const lim = Math.min(dist, f.r[i] + R);
      const odx = ox - p.x, ody = oy - p.y, od = Math.hypot(odx, ody);
      if (od < lim) {
        if (od > EPS) { ox = p.x + odx / od * lim; oy = p.y + ody / od * lim; }
        else { ox = x; oy = y; }
      }
    }
    // Then this tick's crowd push.
    const nx = ox + s.pushX[i], ny = oy + s.pushY[i];
    f.mvx[i] = nx - x; f.mvy[i] = ny - y;
    f.x[i] = nx; f.y[i] = ny;
    if (harmless) continue;
    dx = p.x - nx; dy = p.y - ny;
    const nd = Math.hypot(dx, dy);
    const reach = f.r[i] + R;
    // FOE-3, FOE-4: touch damage, at most once per touchCooldownSec for each foe.
    if (nd <= reach + slack && f.dmg[i] > 0 && f.touchCd[i] <= EPS) {
      hurt(s, f.dmg[i], p.x, p.y);
      f.touchCd[i] = d.foe.touchCooldownSec;
      if (def.explodes) f.hp[i] = 0;
    }
    // FOE-2: overlapping foes push the ship.
    if (nd < reach && nd > EPS) { pushX += dx / nd * (reach - nd); pushY += dy / nd * (reach - nd); }
  }
  const pl = Math.hypot(pushX, pushY), cap = d.crowd.maxPushPx;
  if (pl > cap) { pushX *= cap / pl; pushY *= cap / pl; }
  if (pl > 0) { p.x += pushX; p.y += pushY; }
}

// --- Cannons (GUN-1, GUN-3) -------------------------------------------------

// The k nearest targetable foes within range, nearest first, into s.best.
function nearestTargets(s, k, range) {
  const f = s.foes, p = s.ship, best = s.best, bestD = s.bestD;
  k = Math.min(k, best.length);
  let n = 0;
  const r2 = range * range;
  for (let i = 0; i < f.n; i++) {
    if (f.hp[i] <= 0 || isDiving(s, i)) continue;
    const dx = f.x[i] - p.x, dy = f.y[i] - p.y, d2 = dx * dx + dy * dy;
    if (d2 > r2) continue;
    if (n === k && d2 >= bestD[n - 1]) continue;
    let j = n < k ? n++ : n - 1;
    while (j > 0 && bestD[j - 1] > d2) { best[j] = best[j - 1]; bestD[j] = bestD[j - 1]; j--; }
    best[j] = i; bestD[j] = d2;
  }
  return n;
}

// The k farthest targetable foes inside the reference view and within range,
// farthest first, into s.best (GUN-8).
function farthestTargets(s, k, range) {
  const f = s.foes, p = s.ship, best = s.best, bestD = s.bestD, hw = s.data.view.refW / 2, hh = s.data.view.refH / 2;
  k = Math.min(k, best.length);
  let n = 0;
  const r2 = range * range;
  for (let i = 0; i < f.n; i++) {
    if (f.hp[i] <= 0 || isDiving(s, i)) continue;
    const dx = f.x[i] - p.x, dy = f.y[i] - p.y, d2 = dx * dx + dy * dy;
    if (d2 > r2 || Math.abs(dx) > hw || Math.abs(dy) > hh) continue;
    if (n === k && d2 <= bestD[n - 1]) continue;
    let j = n < k ? n++ : n - 1;
    while (j > 0 && bestD[j - 1] < d2) { best[j] = best[j - 1]; bestD[j] = bestD[j - 1]; j--; }
    best[j] = i; bestD[j] = d2;
  }
  return n;
}

const cooldownOf = (s, g) => g.cooldownSec * Math.max(s.data.stats.minCooldownMult, s.stats.cooldownMult); // CREW-3

function fireBall(s, g, a) {
  const sh = s.shots, p = s.ship;
  if (sh.n >= sh.cap) return;
  const i = sh.n++;
  sh.x[i] = p.x; sh.y[i] = p.y;
  sh.vx[i] = Math.cos(a) * g.shotSpeedPxPerSec; sh.vy[i] = Math.sin(a) * g.shotSpeedPxPerSec;
  sh.left[i] = g.rangePx; sh.dmg[i] = g.damage * s.stats.damageMult; sh.pierce[i] = g.pierce;
  sh.r[i] = g.shotRadiusPx; sh.nHit[i] = 0;
  emit(s, EV.FIRE, p.x, p.y, a);
}

// GUN-3: all around, at the nearest foes in range, one per foe, spare shots at the nearest.
function fireCannons(s, g, dt) {
  const p = s.ship, f = s.foes;
  g.timer -= dt;
  if (g.timer > EPS) return;
  const n = nearestTargets(s, g.shots, g.rangePx);
  if (n === 0) { g.timer = 0; return; } // GUN-1: stays ready
  for (let k = 0; k < g.shots; k++) {
    const t = s.best[k < n ? k : 0];
    fireBall(s, g, Math.atan2(f.y[t] - p.y, f.x[t] - p.x));
  }
  ring(s, g);
  g.timer = cooldownOf(s, g);
}

// EVO-5, GUN-S3: Thunder Battery's every ringEvery-th volley also fires ringShots
// balls evenly spaced around the ship, starting from the heading.
function ring(s, g) {
  if (!g.ringEvery) return;
  g.volleys++;
  if (g.volleys % g.ringEvery !== 0) return;
  for (let k = 0; k < g.ringShots; k++) fireBall(s, g, wrapAngle(s.ship.heading + k * 2 * Math.PI / g.ringShots));
}

// GUN-S1, GUN-S2 (gun.mode "sides", the unused alternate): each side fires on its
// own timer, only when a foe is in range inside its arc, `shots` balls across the spread.
function fireSides(s, g, dt) {
  const p = s.ship, f = s.foes, d = s.data.gun, deg = Math.PI / 180;
  const arc = d.sideArcDeg * deg, spread = d.sideSpreadDeg * deg, r2 = g.rangePx * g.rangePx;
  for (const side of [1, -1]) { // starboard (heading + 90°), then port
    const key = side === 1 ? 'timer' : 'timerB';
    g[key] -= dt;
    if (g[key] > EPS) continue;
    const line = p.heading + side * Math.PI / 2;
    let seen = false;
    for (let i = 0; i < f.n && !seen; i++) {
      if (f.hp[i] <= 0 || isDiving(s, i)) continue;
      const dx = f.x[i] - p.x, dy = f.y[i] - p.y;
      if (dx * dx + dy * dy > r2) continue;
      if (Math.abs(wrapAngle(Math.atan2(dy, dx) - line)) <= arc + EPS) seen = true;
    }
    if (!seen) { g[key] = 0; continue; }
    for (let k = 0; k < g.shots; k++) fireBall(s, g, line + (g.shots > 1 ? (k / (g.shots - 1) - 0.5) * spread : 0));
    ring(s, g); // GUN-S3: each side's volley counts
    g[key] = cooldownOf(s, g);
  }
}

// GUN-6: kegs drop at the stern, side by side, every cooldown (no target needed).
function dropKegs(s, g, dt) {
  const p = s.ship, kg = s.kegs;
  g.timer -= dt;
  if (g.timer > EPS) return;
  const hx = Math.cos(p.heading), hy = Math.sin(p.heading);
  for (let k = 0; k < g.count && kg.n < kg.cap; k++) {
    const side = (k - (g.count - 1) / 2) * g.spreadPx;
    const i = kg.n++;
    kg.x[i] = p.x - hx * g.sternPx - hy * side; kg.y[i] = p.y - hy * g.sternPx + hx * side;
    kg.age[i] = 0; kg.arm[i] = g.armSec; kg.fuse[i] = g.fuseSec; kg.r[i] = g.radiusPx;
    kg.dmg[i] = g.damage * s.stats.damageMult; kg.blast[i] = g.blastPx;
    kg.chain[i] = g.chainPx || 0; kg.boom[i] = 0; // EVO-6
    emit(s, EV.KEG, kg.x[i], kg.y[i]);
  }
  g.timer = cooldownOf(s, g);
}

// GUN-8: shells at the farthest foes in the reference view and in range, one per foe.
function lobShells(s, g, dt) {
  const p = s.ship, f = s.foes, sh = s.shells;
  g.timer -= dt;
  if (g.timer > EPS) return;
  const n = farthestTargets(s, g.shells, g.rangePx);
  if (n === 0) { g.timer = 0; return; } // GUN-1: stays ready
  for (let k = 0; k < n && sh.n < sh.cap; k++) {
    const t = s.best[k], i = sh.n++;
    sh.sx[i] = p.x; sh.sy[i] = p.y; sh.tx[i] = f.x[t]; sh.ty[i] = f.y[t];
    sh.age[i] = 0; sh.flight[i] = g.flightSec; sh.dmg[i] = g.damage * s.stats.damageMult; sh.blast[i] = g.blastPx;
    emit(s, EV.LOB, p.x, p.y, Math.atan2(f.y[t] - p.y, f.x[t] - p.x));
  }
  g.timer = cooldownOf(s, g);
}

function fireGuns(s) {
  const dt = 1 / tickHz(s), sides = s.data.gun.mode === 'sides'; // GUN-10
  for (const g of s.guns) {
    if (g.kind === 'cannons') (sides ? fireSides : fireCannons)(s, g, dt);
    else if (g.kind === 'kegs') dropKegs(s, g, dt);
    else if (g.kind === 'mortar') lobShells(s, g, dt);
    // The Parrot has no cooldown (GUN-1); updateParrots moves it.
  }
}

// A blast hurts every foe whose body reaches within `radius` of (x, y), except
// a diving mermaid (FOE-11). Kegs (GUN-6) and Mortar shells (GUN-8).
function blast(s, x, y, radius, dmg) {
  const f = s.foes, out = s.scratch;
  const m = queryCircle(s.grid, f.x, f.y, f.r, x, y, radius, out, out.length);
  for (let k = 0; k < m; k++) {
    const e = out[k];
    if (f.hp[e] <= 0 || isDiving(s, e)) continue;
    f.hp[e] -= dmg;
    f.flash[e] = s.data.fx.hitFlashSec;
    emit(s, EV.HIT, f.x[e], f.y[e], dmg);
  }
  emit(s, EV.BLAST, x, y, radius);
}

// GUN-6: kegs arm after armSec, blow when an armed keg touches a foe or after fuseSec.
// EVO-6: a Blackpowder Wake keg that blows sets off every other keg within its chainPx.
function updateKegs(s) {
  const kg = s.kegs, f = s.foes, out = s.scratch, dt = 1 / tickHz(s);
  let any = false;
  for (let i = 0; i < kg.n; i++) {
    kg.age[i] += dt;
    let go = kg.age[i] >= kg.fuse[i] - EPS;
    if (!go && kg.age[i] >= kg.arm[i] - EPS) {
      const m = queryCircle(s.grid, f.x, f.y, f.r, kg.x[i], kg.y[i], kg.r[i], out, out.length);
      for (let k = 0; k < m && !go; k++) if (f.hp[out[k]] > 0 && !isDiving(s, out[k])) go = true;
    }
    kg.boom[i] = go ? 1 : 0;
    if (go) any = true;
  }
  if (!any) return;
  // Chain reaction: keep going until no new keg is set off (kegs are few; pool order doesn't matter).
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < kg.n; i++) {
      if (kg.boom[i] !== 1) continue;
      kg.boom[i] = 2; // its chain is done
      const c2 = kg.chain[i] * kg.chain[i];
      if (c2 <= 0) continue;
      for (let j = 0; j < kg.n; j++) {
        if (kg.boom[j]) continue;
        const dx = kg.x[j] - kg.x[i], dy = kg.y[j] - kg.y[i];
        if (dx * dx + dy * dy <= c2 + EPS) { kg.boom[j] = 1; changed = true; }
      }
    }
  }
  for (let i = kg.n - 1; i >= 0; i--) {
    if (!kg.boom[i]) continue;
    blast(s, kg.x[i], kg.y[i], kg.blast[i], kg.dmg[i]);
    removeAt(kg, i);
  }
}

// GUN-8: a shell flies over everything and lands where it was aimed after its flight time.
function updateShells(s) {
  const sh = s.shells, dt = 1 / tickHz(s);
  for (let i = sh.n - 1; i >= 0; i--) {
    sh.age[i] += dt;
    if (sh.age[i] >= sh.flight[i] - EPS) { blast(s, sh.tx[i], sh.ty[i], sh.blast[i], sh.dmg[i]); removeAt(sh, i); }
  }
}

// GUN-7: parrots circle the ship, evenly spaced; each hits a touched foe at most
// once per hitIntervalSec (each foe remembers each parrot's next allowed tick).
function updateParrots(s) {
  const pp = s.parrots, f = s.foes, p = s.ship, out = s.scratch, hz = tickHz(s), P = s.data.limits.parrots;
  pp.n = 0;
  for (const g of s.guns) {
    if (g.kind !== 'parrot') continue;
    g.angle = wrapAngle(g.angle + g.orbitDegPerSec * Math.PI / 180 / hz);
    const count = Math.min(g.count, pp.cap - pp.n), wait = Math.round(g.hitIntervalSec * hz);
    for (let k = 0; k < count; k++) {
      const a = g.angle + k * 2 * Math.PI / g.count, slot = pp.n++;
      const x = p.x + Math.cos(a) * g.orbitPx, y = p.y + Math.sin(a) * g.orbitPx;
      pp.x[slot] = x; pp.y[slot] = y;
      const m = queryCircle(s.grid, f.x, f.y, f.r, x, y, g.bodyPx, out, out.length);
      for (let j = 0; j < m; j++) {
        const e = out[j];
        if (f.hp[e] <= 0 || isDiving(s, e) || s.tick < f.pnext[e * P + slot]) continue;
        const dmg = g.damage * s.stats.damageMult;
        f.hp[e] -= dmg;
        f.flash[e] = s.data.fx.hitFlashSec;
        f.pnext[e * P + slot] = s.tick + wait;
        emit(s, EV.HIT, f.x[e], f.y[e], dmg);
      }
    }
  }
}

// GUN-4, GUN-5: balls fly straight, hit on overlap, never the same foe twice.
function updateShots(s) {
  const sh = s.shots, f = s.foes, out = s.scratch, dt = 1 / tickHz(s), MAX_HITS = s.data.limits.shotHitMemory;
  buildGrid(s.grid, f.x, f.y, f.r, f.n); // foes moved this tick
  for (let i = sh.n - 1; i >= 0; i--) {
    const sx = sh.vx[i] * dt, sy = sh.vy[i] * dt;
    sh.x[i] += sx; sh.y[i] += sy;
    sh.left[i] -= Math.hypot(sx, sy);
    let alive = true;
    const m = queryCircle(s.grid, f.x, f.y, f.r, sh.x[i], sh.y[i], sh.r[i], out, out.length);
    for (let k = 0; k < m && alive; k++) {
      const e = out[k];
      if (f.hp[e] <= 0 || isDiving(s, e)) continue;
      let seen = false;
      for (let h = 0; h < sh.nHit[i]; h++) if (sh.hits[i * MAX_HITS + h] === f.uid[e]) { seen = true; break; }
      if (seen) continue;
      f.hp[e] -= sh.dmg[i];
      f.flash[e] = s.data.fx.hitFlashSec;
      emit(s, EV.HIT, f.x[e], f.y[e], sh.dmg[i]);
      if (sh.nHit[i] < MAX_HITS) sh.hits[i * MAX_HITS + sh.nHit[i]++] = f.uid[e];
      if (--sh.pierce[i] <= 0) alive = false;
    }
    if (alive && sh.left[i] <= EPS) { alive = false; emit(s, EV.SPLASH, sh.x[i], sh.y[i]); }
    if (!alive) removeAt(sh, i);
  }
}

// FOE-12: Pirate Sloop balls hit only the ship.
function updateFoeShots(s) {
  const fs = s.foeShots, p = s.ship, dt = 1 / tickHz(s), R = s.data.ship.radiusPx;
  for (let i = fs.n - 1; i >= 0; i--) {
    const sx = fs.vx[i] * dt, sy = fs.vy[i] * dt;
    fs.x[i] += sx; fs.y[i] += sy;
    fs.left[i] -= Math.hypot(sx, sy);
    const reach = fs.r[i] + R;
    const dx = fs.x[i] - p.x, dy = fs.y[i] - p.y;
    if (dx * dx + dy * dy <= reach * reach) { hurt(s, fs.dmg[i], fs.x[i], fs.y[i]); removeAt(fs, i); continue; }
    if (fs.left[i] <= EPS) { emit(s, EV.SPLASH, fs.x[i], fs.y[i]); removeAt(fs, i); }
  }
}

// --- Drops and pickups (FOE-5, FOE-16, XP rules, HEAL-1) ------------------

function dropInto(pool, x, y, val) {
  if (pool.n < pool.cap) {
    const i = pool.n++;
    pool.x[i] = x; pool.y[i] = y; pool.val[i] = val; pool.pull[i] = 0;
    return;
  }
  // XP-3: full, so add the value to the nearest one; nothing is lost.
  let best = 0, bd = Infinity;
  for (let i = 0; i < pool.n; i++) {
    const dx = pool.x[i] - x, dy = pool.y[i] - y, d2 = dx * dx + dy * dy;
    if (d2 < bd) { bd = d2; best = i; }
  }
  pool.val[best] += val;
}

export function dropGem(s, x, y, val) { dropInto(s.gems, x, y, val); }
export function dropCoin(s, x, y, val) { dropInto(s.coins, x, y, val); }
function dropPack(s, x, y) {
  const p = s.packs;
  if (p.n >= p.cap) return;
  const i = p.n++;
  p.x[i] = x; p.y[i] = y; p.pull[i] = 0;
}

// FOE-5: an elite's chest, where it sank.
export function dropChest(s, x, y) {
  const c = s.chests;
  if (c.n >= c.cap) return;
  const i = c.n++;
  c.x[i] = x; c.y[i] = y; c.pull[i] = 0;
}

// CHEST-2, CHEST-3, EVO-2: the reward is decided and applied the moment a chest
// opens; the reveal only shows it. From leg evo.minLeg on, a ready recipe evolves
// instead; otherwise one upgrade from the level-up pool (loot stream), or gold.
function openChest(s) {
  const d = s.data, id = ++s.chestsOpened;
  const r = s.leg >= d.evo.minLeg ? readyRecipe(s) : null;
  if (r) {
    evolve(s, r);
    s.reveals.push({ id, kind: 'evolution', from: r.weapon, crew: r.crew, becomes: r.becomes });
    return;
  }
  const [item] = drawItems(s, 1);
  if (item) {
    applyUpgrade(s, item);
    s.reveals.push({ id, kind: 'upgrade', item });
  } else {
    s.ship.gold += d.chest.fallbackGold;
    s.reveals.push({ id, kind: 'gold', gold: d.chest.fallbackGold });
  }
}

function removeSunk(s) {
  const f = s.foes, d = s.data;
  for (let i = f.n - 1; i >= 0; i--) {
    if (f.gone[i]) { emit(s, EV.SWIM_AWAY, f.x[i], f.y[i], 0, f.type[i]); removeAt(f, i); continue; }
    if (f.hp[i] > 0) continue;
    const def = d.foes[s.types[f.type[i]]];
    const x = f.x[i], y = f.y[i];
    emit(s, EV.SINK, x, y, 0, f.type[i]);
    if (def.gem) dropGem(s, x, y, d.gems.value[def.gem]);
    if (def.coinChance >= 1 || (def.coinChance > 0 && rand(s.rng.loot) < def.coinChance)) dropCoin(s, x, y, def.coinValue);
    if (def.dropsHealthPack) dropPack(s, x, y);
    if (def.elite) dropChest(s, x, y); // FOE-5
    s.ship.sunk++;
    removeAt(f, i);
  }
}

// XP-2: within the pickup radius things fly to the ship and are collected on touch.
function pull(s, pool, collect) {
  const p = s.ship, d = s.data, dt = 1 / tickHz(s);
  const reach = s.stats.pickupRadiusPx, R = d.ship.radiusPx, step = d.pickup.flySpeedPxPerSec * dt;
  for (let i = pool.n - 1; i >= 0; i--) {
    let dx = p.x - pool.x[i], dy = p.y - pool.y[i], dist = Math.hypot(dx, dy);
    if (!pool.pull[i] && dist <= reach) pool.pull[i] = 1;
    if (pool.pull[i] && dist > EPS) {
      const k = Math.min(step, dist) / dist;
      pool.x[i] += dx * k; pool.y[i] += dy * k;
      dist = Math.max(0, dist - step);
    }
    if (dist <= R) { collect(i); removeAt(pool, i); }
  }
}

function pickups(s) {
  const p = s.ship, d = s.data;
  pull(s, s.gems, i => { p.xp += s.gems.val[i]; emit(s, EV.PICKUP, s.gems.x[i], s.gems.y[i], s.gems.val[i]); });
  pull(s, s.coins, i => { p.gold += s.coins.val[i]; emit(s, EV.COIN, s.coins.x[i], s.coins.y[i], s.coins.val[i]); });
  pull(s, s.packs, i => { // HEAL-1
    const gain = Math.min(d.healthPack.hull, Math.max(0, p.maxHull - p.hull));
    p.hull += gain;
    emit(s, EV.HEAL, s.packs.x[i], s.packs.y[i], gain);
  });
  pull(s, s.chests, i => { emit(s, EV.CHEST, s.chests.x[i], s.chests.y[i]); openChest(s); }); // CHEST-1
}

// XP-5, XP-6: level up with spare XP carried over, no level cap; several
// queue, and the picker opens for each in turn (LVL-1).
function levelUps(s) {
  const p = s.ship;
  let up = false;
  while (p.xp >= p.xpNext) {
    p.xp -= p.xpNext;
    p.level++;
    p.xpNext = xpToNext(s.data, p.level);
    s.pendingLevels++;
    up = true;
    emit(s, EV.LEVEL, p.x, p.y, p.level);
  }
  if (up) recomputeStats(s); // CREW-4
}

// --- Commands and the tick ---------------------------------------------------

// Commands from the player (MOVE-8): quit (RUN-7), and in the picker pick,
// reroll, skip and banish (LVL-6 to LVL-9), with `arg` the card's number (0 up).
export function command(s, cmd, arg) {
  if (cmd === 'quit') {
    if (!running(s)) return { error: 'the run is not at sea' };
    s.mode = 'over';
    s.result = 'loss';
    s.picker = null;
    s.reveals.length = 0;
    return { ok: true };
  }
  if (cmd === 'closeChest') { // CHEST-3, CHEST-4: one tap ends the reveal
    if (s.mode !== 'chest' || !s.reveals.length) return { error: 'no chest open' };
    s.reveals.shift();
    if (s.reveals.length) return { ok: true }; // the next chest's reveal
    if (s.pendingLevels > 0) openPicker(s); // a level-up waiting behind it
    else s.mode = 'sea';
    return { ok: true };
  }
  if (!['pick', 'reroll', 'skip', 'banish'].includes(cmd)) return { error: 'unknown command' };
  if (s.mode !== 'levelUp' || !s.picker) return { error: 'no picker open' };
  const cards = s.picker.cards, lu = s.data.levelUp;
  const card = Number.isInteger(arg) && arg >= 0 && arg < cards.length ? cards[arg] : null;
  switch (cmd) {
    case 'pick': { // LVL-6
      if (!card) return { error: 'no such card' };
      const r = applyUpgrade(s, card);
      if (r.error) return r;
      closePicker(s);
      return { ok: true };
    }
    case 'reroll': // LVL-7
      if (s.rerolls <= 0) return { error: 'no rerolls left' };
      s.rerolls--;
      s.picker.cards = dealCards(s);
      return { ok: true };
    case 'skip': // LVL-8
      s.ship.gold += lu.skipGold;
      closePicker(s);
      return { ok: true };
    case 'banish': { // LVL-9
      if (!card) return { error: 'no such card' };
      if (s.banishes <= 0) return { error: 'no banishes left' };
      if (isFillIn(card)) return { error: 'fill-in cards can\'t be banished' };
      s.banishes--;
      s.banished.push(card.id);
      const others = cards.filter(c => c !== card);
      const [next] = drawItems(s, 1, others.map(cardKey));
      cards[arg] = next || fillIn(others.filter(isFillIn).length);
      return { ok: true };
    }
  }
  return { error: 'unknown command' };
}

export function step(s, input) {
  if (input && input.cmd) command(s, input.cmd, input.arg);
  if (s.mode !== 'sea') return; // MOVE-10, RUN-3: no ticks in the picker or a chest reveal
  s.tick++;
  s.legTick++;
  moveShip(s, input);
  s.coverage = coverageNow(s); // CAP-2: every tick, before spawning
  spawner(s);
  updateFoes(s);
  fireGuns(s);
  updateShots(s);
  updateKegs(s);
  updateShells(s);
  updateParrots(s);
  updateFoeShots(s);
  removeSunk(s);
  pickups(s);
  levelUps(s);
  if (s.ship.hull <= 0 && !s.god) { s.mode = 'over'; s.result = 'loss'; } // RUN-6
  else if (s.legTick >= Math.round(s.data.leg.durationSec * tickHz(s))) s.mode = 'legEnd'; // RUN-3 (Storm Front next phase)
  else if (s.reveals.length) s.mode = 'chest'; // CHEST-4: play pauses for the reveal (a level-up waits behind it)
  else if (s.pendingLevels > 0) openPicker(s); // LVL-1: play pauses and the picker opens
}

// A short fingerprint of the whole run state, for "same seed, same run" tests.
export function fingerprint(s) {
  let h = (s.tick ^ s.rng.sea.s ^ Math.imul(s.rng.loot.s, 3) ^ Math.imul(s.rng.tavern.s, 7)) >>> 0;
  const mix = v => { h = Math.imul(h ^ (Math.round(v * 1e6) | 0), 2654435761) >>> 0; h ^= h >>> 15; };
  const p = s.ship;
  for (const v of [p.x, p.y, p.vx, p.vy, p.heading, p.hull, p.level, p.xp, p.gold, p.sunk, s.budget, s.coverage, s.foes.n, s.shots.n, s.gems.n]) mix(v);
  const f = s.foes;
  for (let i = 0; i < f.n; i++) { mix(f.x[i]); mix(f.y[i]); mix(f.hp[i]); mix(f.timer[i]); mix(f.type[i]); }
  for (let i = 0; i < s.shots.n; i++) { mix(s.shots.x[i]); mix(s.shots.y[i]); }
  for (let i = 0; i < s.foeShots.n; i++) { mix(s.foeShots.x[i]); mix(s.foeShots.y[i]); }
  for (let i = 0; i < s.gems.n; i++) { mix(s.gems.x[i]); mix(s.gems.val[i]); }
  for (let i = 0; i < s.coins.n; i++) mix(s.coins.x[i]);
  for (let i = 0; i < s.kegs.n; i++) { mix(s.kegs.x[i]); mix(s.kegs.age[i]); mix(s.kegs.chain[i]); }
  for (let i = 0; i < s.chests.n; i++) { mix(s.chests.x[i]); mix(s.chests.y[i]); }
  for (let i = 0; i < s.shells.n; i++) { mix(s.shells.tx[i]); mix(s.shells.age[i]); }
  for (let i = 0; i < s.parrots.n; i++) { mix(s.parrots.x[i]); mix(s.parrots.y[i]); }
  for (const w of s.weapons) mix(w.from ? -1 : w.level);
  for (const c of s.crew) mix(c.level);
  for (const v of [s.rerolls, s.banishes, s.pendingLevels, s.picker ? s.picker.id : 0, s.chestsOpened, s.reveals.length, s.known.length]) mix(v);
  return h.toString(16).padStart(8, '0');
}
