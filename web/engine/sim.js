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
// trick (FOE rules), each leg's waves, surges, lulls, elites, swarms and tuna (WAVE rules), the
// screen limits (CAP rules), gems, coins, health packs and flotsam crates
// (HEAL rules), levels and the
// level-up picker (XP and LVL rules), elite chests and their reveal (CHEST
// rules), evolutions (EVO rules), and the whole run: the Storm Front and the
// Port Buoy (STORM rules), the port and the Shipwright (PORT, SHOP rules),
// Fort Barnacle (BOSS rules), and the run's end and results (RUN rules,
// META-1). The Swivel Gun, Grapeshot and Chain Shot live in arms.js; the
// Harpoon Line, Boarding Crew, Signal Flares and Storm Parrot's lightning in
// gear.js. The tavern games live in tavern.js. The Shipyard's
// ranks and costs live in shipyard.js, the hull classes in hulls.js, and the
// seaweed, rocks and islands (TERR rules) in terrain.js.
import { makeStreams, rand, randInt, pickWeighted } from './rng.js';
import { withTier, tierOf, maybeCurse, curseIds, runSec } from './rarity.js';
import { wagerElite, wagerHull, wagerSunk, wagerEnd, mixWager } from './games.js';
import { newTavern, tavernCommand, settleTavern, TAVERN_COMMANDS } from './tavern.js'; // tavern.js uses the pool and upgrades below, only when called
import { cleanRanks, shipyardBonus, cleanGuns } from './shipyard.js';
import { knownHull, hullBase, startingWeapons, hullBonus, cleanLevel, armShip } from './hulls.js';
import { planTreasure, updateTreasure, treasureCommand, isHunter, mixTreasure } from './treasure.js';
import { openSeaData, cleanStrength, foeHits, turnTide, planMarket, updateMarket, leaveMarket, mixMarket, updateSwarm, swarmSunk, swarmLost } from './opensea.js';
import { planWild, updateWild, mixWild } from './hazards.js';
import { planBounty, updateBounty, bountyMind, bountyOver, bountyWon } from './bounty.js';
import { cleanFitted, fittingBonus } from './fittings.js';
import { cleanStorm, stormData, stormHitPct, stormPay } from './tempest.js';
import { knownCaptain, captainBonus, boardExtras, keepsakeKind } from './captains.js';
import { refreshTerrain, weedMult, inWeed, solidAt, pushOut, goRound, clearAway } from './terrain.js';
import { createGrid, buildGrid, queryCircle } from './grid.js';
import { fireSwivel, fireGrapeshot, fireChains, slowFoe, ramFoe } from './arms.js'; // like tavern.js, these two use the functions below only when called
import { throwHooks, updateHarpoons, sendBoarders, updateBoarders, recallBoarders, shedFoe, unhookFoe, fireFlares, updateFlares, stormBolt, trailFire } from './gear.js';
import { whirlHolds, planWhirl, updateWhirl, inWhirl, fallsIn, enterArena, holdIn, keepIn, updateArena, arenaResult, endFight, calmOver, leaveArena, closeWhirl, mixWhirl } from './whirl.js';
import { inkMult, updateWarnings } from './attacks.js';
import { admiralHarmless, admiralRushing } from './admiral.js';
import { bossAt } from './strikes.js';
import { startBoss, holdOff, rising, bossMind, bossHit, bossHarmless, bossRushing, outsideArena, mixBoss } from './fort.js';

// Events the sim writes for the renderer (and later audio): type, x, y, v, k.
export const EV = { FIRE: 1, HIT: 2, SINK: 3, PICKUP: 4, HURT: 5, LEVEL: 6, SPLASH: 7, HEAL: 8, FOE_FIRE: 9, SPAWN: 10, COIN: 11, SWIM_AWAY: 12, BLAST: 13, KEG: 14, LOB: 15, CHEST: 16, STORM: 17, BOSS: 18, VOLLEY: 19, STORM_SINK: 20, CRATE: 21, CRATE_OPEN: 22, HARPOON: 23, BOARDER_HOME: 24, FLARE_OUT: 25, BOLT: 26, WHIP: 27, STAR: 28, BOMB: 29, WHIRL: 30, WHIRL_OUT: 31, ARENA: 32, SLAM: 33, STAGE: 34, WAVE: 35 };

// How a foe moves (data `move`), as small numbers for the pool.
export const MOVE = { chase: 0, wobble: 1, jet: 2, dive: 3, keepDistance: 4, charge: 5, swimPast: 6, boss: 7, fade: 8, thief: 9, shell: 10, nest: 11, fixed: 12, sail: 13, bounty: 14, spikes: 15 };

// Every foe type in pool order: the data's foes, then the boss (BOSS-1), then the whirlpool's
// bosses and their parts (WHIRL-10; `whirl`: sinking one doesn't win the run), then the Bounty Captain and
// the spiky rocks (WILD-4), with the definition each uses. The renderer draws from the same list.
export function foeTypes(data) {
  const types = Object.keys(data.foes), defs = types.map(t => data.foes[t]);
  const b = data.boss;
  types.push(b.id);
  defs.push({ ...b, gem: null, coinChance: 0, coinValue: 0, move: 'boss', boss: true, firstLeg: data.run.legs });
  for (const [id, w] of Object.entries(data.whirlBosses)) for (const [t, x] of [[id, w], ...Object.entries(w.parts || {})]) {
    types.push(t);
    defs.push({ hp: 1, speedPxPerSec: 0, firstLeg: w.firstLeg, ...x, gem: null, coinChance: 0, coinValue: 0, move: w.moves || 'fixed', boss: true, whirl: true, whirlHead: t === id });
  }
  types.push('bountyCaptain'); defs.push({ ...data.bounty.captain, bounty: true }); // BNTY-2
  types.push('spikyRock'); defs.push(data.hazards.spikyRock); // WILD-4
  return { types, defs };
}

const EPS = 1e-9;
const F64 = Float64Array, F32 = Float32Array, I32 = Int32Array, U8 = Uint8Array;

function makePool(cap, fields) {
  const p = { n: 0, cap, arrays: [] };
  for (const [name, T, per = 1] of fields) { p[name] = new T(cap * per); p.arrays.push([p[name], per]); }
  return p;
}

export function removeAt(p, i) {
  const last = --p.n;
  if (i === last) return;
  for (const [a, per] of p.arrays) {
    if (per === 1) a[i] = a[last];
    else a.copyWithin(i * per, last * per, last * per + per);
  }
}

export function emit(s, type, x, y, v = 0, k = 0) {
  const ev = s.ev;
  if (ev.n >= ev.cap) return; // the renderer is behind: drop cosmetic events
  const i = ev.n++;
  ev.type[i] = type; ev.x[i] = x; ev.y[i] = y; ev.v[i] = v; ev.k[i] = k;
}

// A weapon's stats at a level: the base, plus what each level adds (data `levels`).
export function weaponStats(data, id, level) {
  const def = data.weapons[id];
  const out = {};
  for (const k in def) if (typeof def[k] === 'number' || (Array.isArray(def[k]) && k !== 'levels')) out[k] = def[k];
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

const SPIKES = 'ironSpikes'; // HULL-10: the Turtle Ship's spikes deal damage of their own
const BOW = 'ramBow'; // FIT-5: and the Ram Bow
// Who dealt damage (RUN-9), by index: the weapons, the evolutions, then the spikes. Blast
// events carry this index in `k` (`s.dmgIds`).
export const dmgIdsOf = data => [...idsOf(data.weapons), ...allRecipes(data).map(r => r.becomes), SPIKES, BOW];
// Every way to a new weapon: a weapon and a crew member (EVO-1), or two weapons (`with`, UNI-1).
export const allRecipes = data => [...data.evo.recipes, ...data.evo.unions];
// A weapon's or evolution's kind (an evolution keeps its base weapon's kind, EVO-5).
export function weaponKind(data, id) {
  const r = allRecipes(data).find(x => x.becomes === id);
  const w = data.weapons[r ? r.weapon : id];
  return w ? w.kind : null;
}

// The run is still being played: at sea, in the level-up picker, in a chest reveal or in port.
export const running = s => s.mode === 'sea' || s.mode === 'levelUp' || s.mode === 'chest' || s.mode === 'treasure' || s.mode === 'port';

// Everything afloat, in pools sized once. A whirlpool's arena gets a second set (WHIRL-9).
export const SEA_POOLS = ['foes', 'shots', 'foeShots', 'gems', 'coins', 'packs', 'chests', 'crates', 'kegs', 'bombs', 'shells', 'parrots', 'harpoons', 'boarders', 'flares'];
export function seaPools(data) {
  const L = data.limits;
  return {
    foes: makePool(L.foes, [['x', F64], ['y', F64], ['hp', F64], ['full', F64], ['r', F32], ['cr', F32], ['spd', F32], ['dmg', F32],
      ['type', U8], ['mv', U8], ['uid', I32], ['flash', F32], ['touchCd', F64], ['timer', F64], ['act', U8],
      ['hx', F64], ['hy', F64], ['mvx', F32], ['mvy', F32], ['wob', F64], ['aux', F64], ['gone', U8],
      ['slowPct', F64], ['slowLeft', F64], // GUN-14
      ['pull', F64], ['boarded', U8], // GUN-15: px a second toward the ship while on a hook; GUN-16: a boarder is aboard
      ['pnext', I32, L.parrots]]),
    shots: makePool(L.shots, [['x', F64], ['y', F64], ['vx', F64], ['vy', F64], ['left', F64], ['dmg', F64], ['pierce', I32], ['r', F32], ['nHit', U8], ['src', U8], ['slowPct', F64], ['slowSec', F64], ['hits', I32, L.shotHitMemory]]),
    foeShots: makePool(L.foeShots, [['x', F64], ['y', F64], ['vx', F64], ['vy', F64], ['left', F64], ['dmg', F32], ['r', F32], ['kind', U8]]),
    gems: makePool(data.gems.max, [['x', F64], ['y', F64], ['val', F64], ['pull', U8]]),
    coins: makePool(data.coins.max, [['x', F64], ['y', F64], ['val', F64], ['pull', U8]]),
    packs: makePool(L.healthPacks, [['x', F64], ['y', F64], ['pull', U8]]),
    chests: makePool(L.chests, [['x', F64], ['y', F64], ['pull', U8]]),
    // Flotsam crates afloat (HEAL-2 to HEAL-7); `born` orders them, oldest first (HEAL-4).
    crates: makePool(Math.max(1, data.flotsam.maxOnSea), [['x', F64], ['y', F64], ['born', I32]]),
    kegs: makePool(L.kegs, [['x', F64], ['y', F64], ['age', F64], ['arm', F64], ['fuse', F64], ['dmg', F64], ['blast', F64], ['r', F32], ['chain', F64], ['boom', U8], ['src', U8]]),
    bombs: makePool(L.bombs, [['sx', F64], ['sy', F64], ['x', F64], ['y', F64], ['age', F64], ['flight', F64], ['r', F64], ['dmg', F64]]), // FOE-22
    shells: makePool(L.shells, [['sx', F64], ['sy', F64], ['tx', F64], ['ty', F64], ['age', F64], ['flight', F64], ['dmg', F64], ['blast', F64], ['hop', F64], ['src', U8]]),
    parrots: makePool(L.parrots, [['x', F64], ['y', F64]]),
    // GUN-15 to GUN-17 (gear.js). `uid` and `at`: the foe a hook or boarder is on. Times are ticks (s.tick).
    harpoons: makePool(L.harpoons, [['uid', I32], ['at', I32], ['since', I32], ['end', I32], ['x', F64], ['y', F64], ['stop', F64], ['dmg', F64], ['whip', F64], ['whipR', F64], ['src', U8], ['nHit', U8], ['hits', I32, L.harpoonHitMemory]]),
    boarders: makePool(L.boarders, [['uid', I32], ['at', I32], ['left', I32], ['landed', I32], ['hitAt', I32], ['x', F64], ['y', F64], ['fx', F64], ['fy', F64], ['dmg', F64], ['src', U8]]),
    flares: makePool(L.flares, [['num', I32], ['x', F64], ['y', F64], ['sx', F64], ['sy', F64], ['fired', I32], ['land', I32], ['out', I32], ['every', I32], ['r', F64], ['dmg', F64], ['star', F64], ['src', U8]]),
  };
}

// opts: seed, leg (1-based, default 1; a later leg is for testing), waves (default
// true; false = tests place their own foes), god (the ship can't be hurt; for bots
// and stress tests), stressTarget (keep this many foes alive, ignoring waves and
// caps; for fps checks), ranks (Shipyard ranks from the save, META-5), weapons ([{ id, level }], or
// { id, from } for an evolved one: start with these instead of the hull's own; for testing),
// crew ([{ id, level }], also for testing), bossAge (seconds: start on the last leg with the boss
// already alive that long; for testing), hull (the hull class, HULL-3; the Sloop if left out or unknown),
// whirlSec (each leg's whirlpool opens at this second) and whirlBoss (the boss in it), for testing; lockedBosses (none of these is drawn, CPT-4);
// fittings (the parts fitted, FIT-3) and bountySec (the Bounty Captain comes on this leg at this second; for testing), and noBounty (none comes, CPT-4);
// openSea (the Open Sea instead of three legs, OSEA-1; `leg` is then the tide) and its strength (OSEA-20; the first in the list if left out);
// wildSec (each leg's first rogue wave, spiky rocks and tornado come at this second; for testing).
export function createRun(plain, opts = {}) {
  const stormLevel = cleanStorm(plain, opts.storm), openSea = !!opts.openSea, strength = openSea ? cleanStrength(plain, opts.strength) : null, data = stormData(openSea ? openSeaData(plain, strength) : plain, stormLevel); // DIAL-1, OSEA-2
  const L = data.limits;
  const seed = (opts.seed ?? 1) >>> 0;
  const leg = Math.min(Math.max(1, opts.leg | 0 || 1), data.run.legs);
  const { types, defs } = foeTypes(data);
  const typeIndex = Object.fromEntries(types.map((t, i) => [t, i]));
  const weaponIds = idsOf(data.weapons);
  const dmgIds = dmgIdsOf(data), rng = makeStreams(seed);
  let startWeapons = opts.weapons && opts.weapons.length ? opts.weapons.map(w => (w.from ? { id: w.id, from: w.from, ...(w.also ? { also: w.also } : {}) } : { id: w.id, level: w.level })) : startingWeapons(data, opts.hull, opts.hullLevel);
  const surprise = data.hulls[knownHull(data, opts.hull)].randomWeapon;
  if (surprise && !startWeapons.length) startWeapons.push({ id: weaponIds[randInt(rng.start, weaponIds.length)], level: surprise }); // HULL-9
  const guns = cleanGuns(data, opts.ranks, opts.guns);
  if (!(opts.weapons && opts.weapons.length)) startWeapons = armShip(startWeapons, guns, data.slots.weapons + (hullBonus(data, opts.hull, opts.hullLevel).weaponSlots || 0)); // META-11
  // CAPN-4, KEEP-4: who sails and what is in the bottle. A test's own `weapons` are used as they are.
  const skipper = knownCaptain(data, opts.captain), keepsake = keepsakeKind(data, opts.keepsake) ? opts.keepsake : null;
  let startCrew = (opts.crew || []).map(c => ({ id: c.id, level: c.level }));
  if (!(opts.weapons && opts.weapons.length)) ({ weapons: startWeapons, crew: startCrew } = boardExtras(data, startWeapons, startCrew, data.slots.weapons + (hullBonus(data, opts.hull, opts.hullLevel).weaponSlots || 0), skipper, keepsake));
  const cols = Math.round(data.view.refW / data.coverage.cellPx), rows = Math.round(data.view.refH / data.coverage.cellPx);
  const hull = knownHull(data, opts.hull), base = hullBase(data, hull);
  const s = {
    data, seed, leg, openSea, strength, whirlNth: 0, market: null, swarm: null, // OSEA rules: the whirlpools planned this tide, its Floating Market, and the swarm (opensea.js)
    stormLevel, stormHit: stormHitPct(plain, stormLevel), // DIAL-1
    hull, // HULL-3: the run's hull class, for the whole run (HULL-2)
    hullLevel: cleanLevel(data, opts.hullLevel), hullBonus: hullBonus(data, hull, opts.hullLevel), // SHIP-1: its level, and what the ship and level add
    fittings: cleanFitted(data, opts.fittings), fitBonus: fittingBonus(data, opts.fittings), // FIT-3, FIT-4
    skipper, keepsake, captainBonus: captainBonus(data, skipper), // CAPN-4, KEEP-4
    bounty: null, // the Bounty Captain (bounty.js)
    wild: null, // this leg's rogue waves, spiky rocks and tornadoes (hazards.js)
    mode: 'sea', // 'sea' | 'levelUp' (the picker: no ticks) | 'chest' (a chest reveal: no ticks) | 'port' (no ticks) | 'over'
    // The leg's sea phase: 'waves', then 'storm' (STORM rules) or, on the last leg, 'boss' (BOSS rules).
    phase: 'waves', storm: null, boss: null, bossSunk: false,
    stowed: false, // KEEP-1: the bottle has gone overboard this run
    toPort: false, // the leg has ended at the buoy; port opens once the reveals and pickers waiting are done
    ports: 0, shop: null, portRepaired: 0, // ports visited, the Shipwright's offers (SHOP rules)
    tavern: null, // this port's tavern: plays used, a High Tide play or a Free Upgrade waiting (tavern.js)
    result: null, ending: null, // 'win' | 'loss'; 'victory' | 'sunk' | 'quit' (RUN-5 to RUN-7)
    coinBonus: 0, // CREW-8: the part of a gold piece the Quartermaster is still owed
    wager: null, goldEarned: 0, tavernNet: 0, // GOLD-2, RUN-9: gold earned at sea; tavern gold is counted apart (tavern.js)
    tick: 0, legTick: 0,
    portGold: Math.max(0, Number(opts.portGold) || 0), // TEST-3: every port opens with at least this much gold
    god: !!opts.god, waves: opts.waves !== false, stressTarget: opts.stressTarget | 0,
    rng,
    // The whirlpool (whirl.js): this leg's, the arena while the ship is in one, how each fight ended, the bosses met,
    // the tick until which nothing can hurt the ship (WHIRL-17), and the boss attacks showing on the water (attacks.js).
    whirl: null, arena: null, whirls: [], whirlsMet: [], safeUntil: 0, warns: [], inks: [], whirlSec: opts.whirlSec ?? null, lockedBosses: Object.keys(data.whirlBosses).filter(id => (opts.lockedBosses || []).includes(id)), whirlBoss: typeof opts.whirlBoss === 'string' && Object.hasOwn(data.whirlBosses, opts.whirlBoss) ? opts.whirlBoss : null,
    types, defs, typeIndex, sunkBy: new Uint32Array(types.length),
    ship: {
      x: 0, y: 0, vx: 0, vy: 0, heading: 0, against: 0,
      hull: base.hull, maxHull: base.hull,
      level: 1, xp: 0, xpNext: xpToNext(data, 1), gold: 0, sunk: 0,
    },
    // The ship's stats from crew and Shipyard (CREW-2 to CREW-4); recomputeStats fills them.
    stats: {},
    // The Shipyard ranks this run began with (a copy: a later buy can't change it) and their bonuses (META-5).
    startGuns: guns, // META-11: the guns chosen, for the results
    ranks: cleanRanks(data, opts.ranks), shipyard: shipyardBonus(data, opts.ranks),
    weaponIds, crewIds: idsOf(data.crew),
    // Damage per weapon for the results (RUN-9): total dealt and ticks owned, by dmgIds index.
    dmgIds, dmgTotal: new F64(dmgIds.length), dmgTicks: new F64(dmgIds.length),
    weapons: startWeapons,
    crew: startCrew,
    guns: [],
    touched: -1, // EVO-11: the first foe that did touch damage this tick (a pool index), or -1
    // Level-ups waiting, counting the one the picker shows (XP-5), and the picker (LVL rules).
    pendingLevels: 0, picker: null, pickers: 0,
    curses: (opts.curses || []).filter(id => data.curses.items[id]), plankUsed: false, // CURSE rules
    rerolls: 0, banishes: data.levelUp.banishes, banished: [],
    // Chests opened and waiting to be shown, the one on screen first (CHEST-3, CHEST-4),
    // and the recipes the ship has held both halves of (EVO-7).
    reveals: [], chestsOpened: 0, known: [],
    budget: 0, nextElite: 0, pendingElites: 0, elitesMet: [],
    flareCount: 0, // Signal Flares fired this run (GUN-17: the spiral goes on)
    crateCount: 0, // flotsam crates that have appeared this run (HEAL-2)
    coverage: 0, cols, rows,
    count: { spawned: 0, skipped: 0, byType: {} },
    nextUid: 1,
    ...seaPools(data),
    ev: makePool(L.events, [['type', U8], ['x', F32], ['y', F32], ['v', F32], ['k', U8]]),
    grid: createGrid(data.grid.cellPx, data.grid.bits, L.foes),
    scratch: new I32(1024),
    pushX: new F64(L.foes), pushY: new F64(L.foes),
    cells: new U8(cols * rows),
    best: new I32(64), bestD: new F64(64),
    terrain: null, // the seaweed, rocks and islands near the ship (terrain.js)
  };
  refreshTerrain(s);
  planWhirl(s);
  s.noBounty = !!opts.noBounty; if (!s.noBounty) planBounty(s, opts.bountySec ?? null); // CPT-4
  s.wildSec = opts.wildSec ?? null; planWild(s); planTreasure(s); if (openSea) planMarket(s);
  s.rerolls = data.levelUp.rerolls + s.shipyard.rerolls + (s.hullBonus.rerolls || 0) + (s.captainBonus.rerolls || 0) + s.crew.reduce((n, c) => n + (data.crew[c.id].rerollsPerLevel || 0) * (keepsake === c.id ? c.level : 0), 0); // RUN-2, LVL-7, SHIP-4
  s.banishes += s.shipyard.banishes; s.ship.gold = s.shipyard.startGold; // META-8
  recomputeStats(s);
  s.ship.hull = s.ship.maxHull; // RUN-2: full hull, Shipyard planks included
  if (opts.bossAge != null) {
    const age = toTicks(data, Math.max(0, Number(opts.bossAge) || 0));
    s.leg = data.run.legs;
    refreshTerrain(s);
    s.legTick = toTicks(data, legSec(data, s.leg)) + age;
    meetBoss(s);
    s.boss.born = s.tick - age;
  }
  return s;
}

// RUN-3: how long a leg's sea phase lasts. A single number (tests) means every leg.
// RUN-4, OSEA-4: how many times its own hit points a foe has that comes now.
export const foeMult = s => s.data.leg.hpMult[s.leg - 1] * (1 + ((s.data.leg.hpGrowPerMin || [])[s.leg - 1] || 0) * s.legTick / (60 * tickHz(s)));

export const legSec = (data, leg) => { const v = data.leg.durationSec; return Array.isArray(v) ? v[Math.min(leg, v.length) - 1] : v; };

// --- Stats (CREW-2 to CREW-4) -----------------------------------------------

// Each stat = (base + flat bonuses) × (1 + the sum of percentage bonuses), from
// the crew (each effect once per level) and the Shipyard. Called only when a
// weapon, crew member, level or Shipyard rank changes (CREW-4).
const REACH = ['rangePx', 'shotSpeedPxPerSec', 'leapPx']; // what the Spyglass stretches (CREW-6)
export function recomputeStats(s) {
  const d = s.data, base = hullBase(d, s.hull); // HULL-3
  const sum = { damagePct: 0, cooldownCutPct: 0, speedPct: 0, pickupPct: 0, maxHull: 0, hullPerSec: 0, hullPerSink: 0, reachPct: 0, hitCutPct: 0, goldPct: 0, xpPct: 0, blastPct: 0, packPct: 0, spikeDamage: 0, bowDamage: 0, weedProof: 0, weaponSlots: 0, ghostHull: 0, critPct: 0, critDamagePct: 0 };
  for (const c of s.crew) {
    const def = d.crew[c.id];
    for (const k in sum) if (typeof def[k] === 'number') sum[k] += def[k] * (c.level + (c.fine || 0)); // RAR-5
  }
  const cursed = s.curses.map(id => d.curses.items[id]), bends = k => cursed.reduce((v, c) => c[k] || v, 0);
  for (const c of cursed) for (const k in sum) if (typeof c[k] === 'number') sum[k] += c[k]; // CURSE-2
  for (const k in sum) sum[k] += (s.shipyard[k] || 0) + (s.hullBonus[k] || 0) + (s.fitBonus[k] || 0) + (s.captainBonus[k] || 0);
  const st = s.stats;
  st.damageMult = 1 + sum.damagePct / 100;
  st.cooldownMult = Math.max(d.stats.minCooldownMult, 1 - sum.cooldownCutPct / 100); // CREW-3
  st.speedPxPerSec = base.speedPxPerSec * (1 + sum.speedPct / 100);
  st.pickupRadiusPx = d.ship.pickupRadiusPx * (1 + sum.pickupPct / 100);
  st.maxHull = cursed.length ? Math.max(d.curses.minHull, base.hull + sum.maxHull) : base.hull + sum.maxHull; // CURSE-5
  st.noMend = !!bends('noMend'); st.lure = !!bends('lure'); st.lastPlank = bends('lastPlank'); // CURSE-6 to CURSE-8
  st.hullRegenPerSec = st.noMend ? 0 : d.ship.hullRegenPerSec + sum.hullPerSec;
  st.hullPerSink = st.noMend ? 0 : sum.hullPerSink; // CREW-5: a flat stat with base 0; no percentage scales it
  st.reachMult = 1 + sum.reachPct / 100; // CREW-6
  st.hitMult = Math.max(0, 1 - sum.hitCutPct / 100) * (1 + s.stormHit / 100); // CREW-7, DIAL-1
  st.goldPct = sum.goldPct; // CREW-8
  st.xpPct = sum.xpPct; // CREW-9
  st.blastMult = 1 + sum.blastPct / 100; // HULL-7
  st.packMult = 1 + sum.packPct / 100; // META-8
  st.spikeDamage = sum.spikeDamage; // HULL-10
  st.bowDamage = sum.bowDamage; st.ghost = sum.ghostHull > 0; st.weedProof = sum.weedProof > 0 || st.ghost; // FIT-5, FIT-6, HULL-12
  st.critChance = sum.critPct / 100; st.critMult = 1 + (d.gun.critDamagePct + sum.critDamagePct) / 100; // GUN-18
  st.weaponSlots = d.slots.weapons + sum.weaponSlots; // HULL-11
  s.ship.maxHull = st.maxHull;
  if (s.ship.hull > st.maxHull) s.ship.hull = st.maxHull;
  // Each owned weapon's stats at its level (GUN-2), keeping its timers.
  const old = new Map(s.guns.map(g => [g.id, g]));
  s.guns = s.weapons.map(w => {
    const g = old.get(w.id) || { id: w.id, timer: 0, timerB: 0, angle: 0, volleys: 0, ramWait: 0, gatherIn: -1 };
    if (w.from) Object.assign(g, evolvedStats(d, w.from, w.id));
    else Object.assign(g, weaponStats(d, w.id, w.level));
    if (g.kegShare) g.keg = kegOf(d, w.also, g.kegShare); // UNI-4
    if (g.trailSec) g.patch = weaponStats(d, w.also, d.weapons.maxLevel); // UNI-5
    if (w.fine) for (const k in g) if (/damage$/i.test(k) && typeof g[k] === 'number') g[k] *= 1 + w.fine / 100; // RAR-4
    if (g.gatherSec && g.gatherIn < 0) g.gatherIn = Math.round(g.gatherSec * d.sim.tickHz); // EVO-8: counted from when it evolves
    for (const k of REACH) if (g[k]) g[k] *= st.reachMult; // CREW-6
    if (g.blastPx) g.blastPx *= st.blastMult; // HULL-7: kegs and shells
    g.level = w.level; g.fine = w.fine || 0;
    g.kind = d.weapons[w.from || w.id].kind;
    g.code = s.dmgIds.indexOf(w.id); // RUN-9: whose damage it is
    return g;
  });
  markKnown(s);
}

// --- Evolutions (EVO rules) ---------------------------------------------------

// EVO-5, EVO-6, EVO-8 to EVO-14: an evolved weapon has its base weapon's max-level stats, whatever level it evolved at, changed by its evo data.
export function evolvedStats(data, from, becomes) {
  const out = weaponStats(data, from, data.weapons.maxLevel), e = data.evo[becomes] || {};
  if (e.extraShots) out.shots += e.extraShots;
  if (e.ringEvery) { out.ringEvery = e.ringEvery; out.ringShots = e.ringShots; }
  if (e.cooldownMult) out.cooldownSec *= e.cooldownMult;
  if (e.extraHooks) out.hooks += e.extraHooks; // EVO-9
  if (e.radiusMult) { out.shotRadiusPx *= e.radiusMult; out.slowPct = e.slowPct; out.slowSec = e.holdSec; } // EVO-10
  if (e.extraBoarders) { out.boarders += e.extraBoarders; out.aboardSec = 0; out.stay = 1; } // EVO-12: no time limit
  if (e.extraFlares) { out.flares += e.extraFlares; out.aimed = 1; } // EVO-14
  for (const k of ['hopPx', 'hopShare', 'kegShare', 'trailSec', 'trailBurnSec', 'chainPx', 'boltSec', 'boltDamage', 'gatherSec', 'whipDamage', 'whipPx', 'ramDamage', 'ramShots', 'ramSpreadDeg', 'ramEverySec', 'cones', 'starDamage', 'burnSec']) if (e[k]) out[k] = e[k];
  return out;
}

// EVO-7: a recipe is known once the ship has held both halves, at any levels (it stays known).
function markKnown(s) {
  for (const r of allRecipes(s.data)) {
    if (s.known.includes(r.becomes)) continue;
    if (s.weapons.some(w => w.id === r.weapon) && (r.with ? s.weapons.some(w => w.id === r.with) : s.crew.some(c => c.id === r.crew))) s.known.push(r.becomes);
  }
}

// EVO-1, EVO-4, UNI-1: the first recipe in data order that is ready (weapon at evo.weaponLevel or higher, crew at any level), then the first union.
export function readyRecipe(s) {
  const { weaponLevel: need, unionLevel, unions, recipes } = s.data.evo, at = (id, level) => s.weapons.some(w => w.id === id && !w.from && w.level >= level);
  return recipes.find(r => at(r.weapon, need) && s.crew.some(c => c.id === r.crew)) || unions.find(r => at(r.weapon, unionLevel) && at(r.with, unionLevel)) || null; // UNI-2: unions last
}

// EVO-3: the evolved weapon takes its base weapon's slot and has no levels.
function evolve(s, r) {
  const i = s.weapons.findIndex(w => w.id === r.weapon);
  const fine = s.weapons[i].fine;
  const other = r.with ? s.weapons.find(w => w.id === r.with) : null, most = Math.max(fine || 0, (other && other.fine) || 0);
  s.weapons[i] = { id: r.becomes, from: r.weapon, ...(other ? { also: r.with } : {}), ...(most ? { fine: most } : {}) }; // RAR-4: it keeps its extra damage
  if (other) s.weapons.splice(s.weapons.indexOf(other), 1); // UNI-2: its slot is free again
  if (s.data.weapons[r.weapon].kind === 'boarders') recallBoarders(s); // EVO-12: those out come home at once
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
      if (owned.some(o => o.from === id || o.also === id)) continue; // EVO-3: evolved, never offered again
      const have = owned.find(o => o.id === id);
      if (have) { if (have.level < maxLevel) out.push({ item: { kind: levelKind, id, level: have.level + 1 }, weight: defs[id].weight * mult }); }
      else if (owned.length < slots) out.push({ item: { kind: newKind, id, level: 1 }, weight: defs[id].weight });
    }
  };
  add(s.weaponIds, d.weapons, s.weapons, s.stats.weaponSlots, d.weapons.maxLevel, 'newWeapon', 'weaponLevel');
  add(s.crewIds, d.crew, s.crew, d.slots.crew, d.crew.maxLevel, 'newCrew', 'crewLevel');
  return out;
}

// Draw up to n items from the pool with no repeats (loot stream, or the tavern's for
// the Wheel, WHL-3), leaving out `skip` keys.
export function drawItems(s, n, skip = [], rng = s.rng.loot, chest = false) {
  const weights = {}, items = {};
  for (const { item, weight } of upgradePool(s)) {
    const k = cardKey(item);
    if (skip.includes(k) || weight <= 0) continue;
    weights[k] = weight; items[k] = item;
  }
  const out = [];
  const tiers = rng === s.rng.loot ? s.rng.rarity : rng;
  while (out.length < n && Object.keys(weights).length) {
    const k = pickWeighted(rng, weights);
    out.push(withTier(s, items[k], tiers, chest)); // RAR-2, RAR-3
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
  maybeCurse(s, cards);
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
  else backToSea(s);
}

// After the last reveal or picker: back to sea, or into port if the leg has ended (STORM-6, PORT-1).
export function backToSea(s) {
  if (s.toPort) enterPort(s);
  else s.mode = 'sea';
}

// GOLD-1, GOLD-2: gold gained at sea (coins, skip gold, Gold Pouch, chest gold),
// counted for the doubloons (META-1). Tavern gold never comes through here (TAV-9, tavern.js).
export function earn(s, n) {
  s.ship.gold += n;
  s.goldEarned += n;
}

// CURSE-8: The Last Plank, once a run: the ship comes back with a share of its hull.
function lastPlank(s) {
  if (!s.stats.lastPlank || s.plankUsed) return false;
  s.plankUsed = true;
  s.ship.hull = s.ship.maxHull * s.stats.lastPlank;
  s.safeUntil = Math.max(s.safeUntil, s.tick + toTicks(s.data, s.data.whirl.safeSec));
  emit(s, EV.HEAL, s.ship.x, s.ship.y, s.ship.hull);
  return true;
}

// Applies one upgrade: a card, a chest's reward, or a Shipwright offer (LVL-10).
// Returns { ok: true } or { error }.
export function applyUpgrade(s, item) {
  const d = s.data, p = s.ship, id = item && item.id, tier = tierOf(item);
  const better = (o, list) => { if (tier) o.fine = (o.fine || 0) + list[tier]; }; // RAR-4, RAR-5
  switch (item && item.kind) {
    case 'newWeapon':
      if (!s.weaponIds.includes(id)) return { error: 'no such weapon' };
      if (s.weapons.some(w => w.id === id || w.from === id || w.also === id)) return { error: 'already owned' };
      if (s.weapons.length >= s.stats.weaponSlots) return { error: 'no free weapon slot' }; // GUN-2, HULL-11
      s.weapons.push({ id, level: 1 });
      better(s.weapons[s.weapons.length - 1], d.rarity.damagePct);
      break;
    case 'weaponLevel': {
      const w = s.weapons.find(x => x.id === id);
      if (!w) return { error: 'not owned' };
      if (w.from) return { error: 'evolved weapons have no levels' }; // EVO-3
      if (w.level >= d.weapons.maxLevel) return { error: 'already at max level' };
      w.level++;
      better(w, d.rarity.damagePct);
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
      better(c, d.rarity.crewShare);
      recomputeStats(s);
      // Given once, when the level is taken: Ship's Cook repairs, Lucky Doubloon adds rerolls (LVL-7).
      const def = d.crew[id];
      if (def.maxHull) p.hull = Math.min(p.maxHull, p.hull + def.maxHull * (1 + d.rarity.crewShare[tier]));
      if (def.rerollsPerLevel) s.rerolls += def.rerollsPerLevel;
      return { ok: true };
    }
    case 'cursed': // CURSE-2 to CURSE-4
      if (!curseIds(s).includes(id)) return { error: 'no such cursed item to take' };
      s.curses.push(id);
      recomputeStats(s);
      return { ok: true };
    case 'patchHull': p.hull = Math.min(p.maxHull, p.hull + d.levelUp.patchHull); return { ok: true };
    case 'goldPouch': earn(s, d.levelUp.goldPouch); return { ok: true };
    default: return { error: 'unknown upgrade' };
  }
  recomputeStats(s);
  return { ok: true };
}

// --- Spawning -------------------------------------------------------------

// WAVE-1: a random point (sea stream) on the edge of the reference view
// grown by spawn.ringMarginPx, around the ship (DET-6).
export function ringPoint(s, rng = s.rng.sea) {
  const d = s.data;
  const hw = d.view.refW / 2 + d.spawn.ringMarginPx, hh = d.view.refH / 2 + d.spawn.ringMarginPx;
  let t = rand(rng) * 4 * (hw + hh);
  let x, y;
  if (t < 2 * hw) { x = -hw + t; y = -hh; }
  else if ((t -= 2 * hw) < 2 * hh) { x = hw; y = -hh + t; }
  else if ((t -= 2 * hh) < 2 * hw) { x = hw - t; y = hh; }
  else { t -= 2 * hw; x = -hw; y = hh - t; }
  return [s.ship.x + x, s.ship.y + y];
}

const legTable = s => s.data.waves[`leg${s.leg}`]; // WAVE-10: every leg has its own
export const tickHz = s => s.data.sim.tickHz;
function minuteOf(s) {
  const table = legTable(s), last = table.ratePerMin.length - 1;
  return Math.min(Math.floor(s.legTick / (60 * tickHz(s))), last);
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

// WAVE-9: may this foe type come on this leg?
const comesYet = (s, type) => !!s.data.foes[type] && s.data.foes[type].firstLeg <= s.leg;

// WAVE-2, WAVE-9, WAVE-10: this minute's mix from the leg's own table, without
// any type whose firstLeg is later than this leg.
export function mixNow(s) {
  const out = {}, mix = legTable(s).mixPerMin[minuteOf(s)];
  for (const k in mix) if (comesYet(s, k)) out[k] = mix[k];
  return out;
}

// CAP-1, CAP-3, CAP-6.
export function capped(s) {
  const c = s.data.caps;
  if (!c.enabled) return false;
  return s.foes.n >= c.maxAlive[legIndex(s)] || s.coverage >= c.maxCoverage;
}

// Puts a foe of a data type at (x, y). Returns its uid, or -1 (no such type, pool full).
export function spawnFoe(s, type, x, y) {
  const ti = s.typeIndex[type];
  const f = s.foes;
  if (ti === undefined || f.n >= f.cap) return -1;
  const def = s.defs[ti];
  if (def.move !== 'nest') [x, y] = clearAway(s, x, y, def.radiusPx); // TERR-6; FOE-24: a nest sits on its island
  const i = f.n++;
  f.x[i] = x; f.y[i] = y;
  f.hp[i] = f.full[i] = def.boss ? def.hp : def.hp * foeMult(s); // RUN-4; BOSS-2: the boss's own hit points
  f.r[i] = def.radiusPx; f.cr[i] = def.coverRadiusPx;
  f.spd[i] = def.speedPxPerSec; f.dmg[i] = def.touchDamage;
  f.type[i] = ti; f.mv[i] = MOVE[def.move] ?? MOVE.chase;
  f.uid[i] = s.nextUid++;
  f.flash[i] = 0; f.touchCd[i] = 0; f.timer[i] = 0; f.act[i] = 0; f.wob[i] = 0; f.aux[i] = 0; f.gone[i] = 0;
  f.slowPct[i] = 0; f.slowLeft[i] = 0; f.pull[i] = 0; f.boarded[i] = 0; // nothing carries over from the last foe in this slot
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

// FOE-24: the island nearest the ship, from nearPx (off screen) to farPx away, with no nest on it yet; or null.
function nestIsland(s, def, ti) {
  const p = s.ship, f = s.foes;
  let best = null, bd = Infinity;
  for (const b of s.terrain.all) {
    if (b.kind !== 'island') continue;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < def.nearPx || d > def.farPx || d >= bd) continue;
    let taken = false;
    for (let i = 0; i < f.n && !taken; i++) taken = f.type[i] === ti && f.x[i] === b.x && f.y[i] === b.y;
    if (!taken) { best = b; bd = d; }
  }
  return best;
}

// WAVE-14: which elite comes: one of the leg's not met yet this run, each as likely; once all are met, any.
function nextEliteOf(s, table) {
  const fresh = table.elites.filter(id => !s.elitesMet.includes(id)), from = fresh.length ? fresh : table.elites;
  const id = from[Math.floor(rand(s.rng.elite) * from.length)];
  if (fresh.length) s.elitesMet.push(id);
  return id;
}
function spawnOnRing(s, type) {
  const [x, y] = ringPoint(s);
  return spawnFoe(s, type, x, y);
}

// WAVE-13: one swarm. A ring point (the only draw), moved swarm.outPx straight
// away from the ship, is its centre; member k sits gapPx × √k from it at k × 137.5°
// (an even spiral). Each is checked against the caps with the foes alive at that
// moment and this tick's coverage; a capped one is skipped, not saved (CAP-4).
export const SPIRAL = 137.5 * Math.PI / 180;
function spawnSwarm(s, w) {
  const p = s.ship, [rx, ry] = ringPoint(s);
  const d = Math.hypot(rx - p.x, ry - p.y) || 1, out = s.data.swarm.outPx / d;
  const cx = rx + (rx - p.x) * out, cy = ry + (ry - p.y) * out;
  for (let k = 0; k < w.count; k++) {
    if (capped(s)) { s.count.skipped++; continue; }
    const a = k * SPIRAL, r = w.gapPx * Math.sqrt(k);
    spawnFoe(s, w.foe, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
}

// WAVE-1 to WAVE-13. Order in a tick: elites, swarm, tuna, normal spawns.
function spawner(s) {
  const d = s.data, hz = tickHz(s);
  if (s.stressTarget) { // fps checks: hold the foe count at the target
    const mix = mixNow(s);
    for (let k = 0; k < 40 && s.foes.n < s.stressTarget; k++) spawnOnRing(s, pickWeighted(s.rng.sea, mix));
    return;
  }
  if (!s.waves) return;
  if (s.phase === 'storm' || s.phase === 'boss') return; // STORM-1, FOE-15, BOSS-10: no spawning (not even tuna) once the storm or the boss comes
  const table = legTable(s);
  // WAVE-6, WAVE-5: elites at fixed leg times; one due in a lull waits for the surge. CAP-5: no caps.
  const at = table.elitesAtSec || [];
  while (s.phase === 'waves' && s.nextElite < at.length && s.legTick >= Math.round(at[s.nextElite] * hz)) { s.pendingElites++; s.nextElite++; }
  if (s.phase === 'waves' && s.pendingElites > 0 && !inLull(s)) {
    for (; s.pendingElites > 0; s.pendingElites--) wagerElite(s, spawnOnRing(s, nextEliteOf(s, table))); // WAGE-2
  }
  if (s.openSea) updateSwarm(s); // OSEA-14
  // WAVE-13: the leg's swarm, at each of its times, lull or not; never in the boss phase.
  const w = table.swarm;
  if (w && s.phase === 'waves' && comesYet(s, w.foe) && w.atSec.some(t => Math.round(t * hz) === s.legTick)) spawnSwarm(s, w);
  // FOE-15: types with `everySec` (the tuna) come at each whole multiple of it, ignoring caps (CAP-5).
  for (let ti = 0; ti < s.types.length; ti++) {
    const def = s.defs[ti], type = s.types[ti], every = def.everySec;
    if (!every || def.firstLeg > s.leg) continue;
    const ticks = Math.round(every * hz);
    if (ticks <= 0 || s.legTick % ticks !== 0) continue;
    if (def.move !== 'nest') { spawnOnRing(s, type); continue; }
    const at = nestIsland(s, def, ti);
    if (at) spawnFoe(s, type, at.x, at.y);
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

// --- Flotsam crates (HEAL-2 to HEAL-7) ---------------------------------------

// HEAL-4: a crate on the sea at (x, y); when the sea is full the oldest goes first, leaving nothing.
export function dropCrate(s, x, y) {
  const c = s.crates;
  if (c.n >= c.cap) {
    let old = 0;
    for (let i = 1; i < c.n; i++) if (c.born[i] < c.born[old]) old = i;
    removeAt(c, old);
  }
  const i = c.n++;
  c.x[i] = x; c.y[i] = y; c.born[i] = ++s.crateCount;
  emit(s, EV.CRATE, x, y);
}

// HEAL-2, HEAL-3: one crate at each whole multiple of flotsam.everySec on the leg
// timer (not at 0), surges and lulls alike, never in a storm, and not on the tick
// the storm or the boss comes (that comes first), nor in the boss fight (BOSS-10).
// HEAL-7: no cap stops one. It runs after the spawner, so
// a tuna due on the same tick draws from the sea stream first.
function flotsamTick(s) {
  const d = s.data, hz = tickHz(s), ticks = Math.round(d.flotsam.everySec * hz);
  if (s.phase === 'storm' || s.phase === 'boss' || ticks <= 0 || s.legTick % ticks !== 0) return;
  if (s.legTick >= Math.round(legSec(d, s.leg) * hz)) return; // STORM-1, BOSS-8 first
  const a = rand(s.rng.sea) * 2 * Math.PI; // HEAL-3: a direction, then a distance
  const r = d.flotsam.minDistPx + rand(s.rng.sea) * (d.flotsam.maxDistPx - d.flotsam.minDistPx);
  const x = s.ship.x + Math.cos(a) * r, y = s.ship.y + Math.sin(a) * r, o = pushOut(s, x, y, d.flotsam.radiusPx); // TERR-6
  dropCrate(s, o ? o.x : x, o ? o.y : y);
}

// HEAL-5: the ship's body over a crate opens it into a health pack, unless the
// hull is full (then it stays). HEAL-6: `all` opens every crate at any hull.
function openCrates(s, all) {
  const c = s.crates, p = s.ship, reach = hullBase(s.data, s.hull).radiusPx + s.data.flotsam.radiusPx;
  for (let i = c.n - 1; i >= 0; i--) {
    if (!all && (p.hull >= p.maxHull || Math.hypot(c.x[i] - p.x, c.y[i] - p.y) >= reach)) continue;
    dropPack(s, c.x[i], c.y[i]);
    emit(s, EV.CRATE_OPEN, c.x[i], c.y[i]);
    removeAt(c, i);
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

export function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a <= -Math.PI) a += 2 * Math.PI;
  return a;
}

// TERR-4: a rock or island stops the ship: no damage, and it can still slide along the edge.
export function stopShip(s) {
  if (s.stats.ghost) return; // HULL-12
  const p = s.ship, o = pushOut(s, p.x, p.y, hullBase(s.data, s.hull).radiusPx);
  if (!o) return;
  p.against = 1; // MOVE-11: no carrying speed round while pressed against a rock
  p.x = o.x; p.y = o.y;
  const into = p.vx * o.nx + p.vy * o.ny;
  if (into < 0) { p.vx -= into * o.nx; p.vy -= into * o.ny; }
}

// HULL-12: the rock or island a ghost ship is over now, or null. It is no shelter: foes and their shots
// come through it too, and a foe left inside when the ship has gone sails on out.
const hauntedBy = s => (s.stats.ghost ? solidAt(s, s.ship.x, s.ship.y, hullBase(s.data, s.hull).radiusPx) : null);
const passes = (s, haunted, x, y, r) => (!!haunted && solidAt(s, x, y, r + 2) === haunted) || !!solidAt(s, x, y, r - 2);

function moveShip(s, input) {
  const d = s.data, p = s.ship, dt = 1 / tickHz(s);
  let mx = Number(input && input.mx) || 0, my = Number(input && input.my) || 0;
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  const top = s.stats.speedPxPerSec * (s.stats.weedProof ? 1 : weedMult(s, p.x, p.y)) * inkMult(s); // TERR-3, FIT-6, KRAK-5
  let tvx = mx * top, tvy = my * top;
  // MOVE-11: under way, a turn swings the ship's course round and keeps its speed, so it never stops to turn.
  if (!p.against && Math.hypot(p.vx, p.vy) > EPS && Math.hypot(tvx, tvy) > EPS) {
    const diff = wrapAngle(Math.atan2(tvy, tvx) - Math.atan2(p.vy, p.vx)), most = d.ship.steerDegPerSec * Math.PI / 180 * dt;
    if (Math.abs(diff) > EPS) {
      const a = Math.abs(diff) <= most ? diff : Math.sign(diff) * most, c = Math.cos(a), n = Math.sin(a), vx = p.vx, vy = p.vy;
      p.vx = vx * c - vy * n; p.vy = vx * n + vy * c;
      if (Math.abs(diff) > most) { // still swinging: only the speed changes, toward the target's
        const v = Math.hypot(p.vx, p.vy), want = Math.hypot(tvx, tvy), dv = Math.max(-d.ship.accelPxPerSec2 * dt, Math.min(d.ship.accelPxPerSec2 * dt, want - v));
        p.vx *= (v + dv) / v; p.vy *= (v + dv) / v;
        tvx = p.vx; tvy = p.vy;
      }
    }
  }
  p.against = 0;
  const dvx = tvx - p.vx, dvy = tvy - p.vy, dl = Math.hypot(dvx, dvy), maxDv = d.ship.accelPxPerSec2 * dt;
  if (dl <= maxDv) { p.vx = tvx; p.vy = tvy; }
  else { p.vx += dvx / dl * maxDv; p.vy += dvy / dl * maxDv; }
  if (Math.hypot(p.vx, p.vy) > EPS) {
    const diff = wrapAngle(Math.atan2(p.vy, p.vx) - p.heading), maxTurn = hullBase(d, s.hull).turnDegPerSec * Math.PI / 180 * dt;
    p.heading = Math.abs(diff) <= maxTurn ? Math.atan2(p.vy, p.vx) : wrapAngle(p.heading + Math.sign(diff) * maxTurn);
  }
  p.x += p.vx * dt; p.y += p.vy * dt;
  stopShip(s);
  if (s.arena) { holdIn(s, s.arena); return; } // WHIRL-13: no repairs in there
  if (s.boss) { holdIn(s, s.boss.arena); holdOff(s); } // BOSS-9, BOSS-8
  if (s.stats.hullRegenPerSec > 0 && p.hull > 0) p.hull = Math.min(p.maxHull, p.hull + s.stats.hullRegenPerSec * dt);
}

function hurt(s, dmg, x, y) {
  if (s.god || dmg <= 0 || s.tick < s.safeUntil) return; // WHIRL-17
  s.ship.hull -= dmg;
  emit(s, EV.HURT, x, y, dmg);
}

// CREW-7: a hit (touch damage or a shot) after the Iron Figurehead's cut. The storm's damage isn't a hit.
export const hitShip = (s, dmg, x, y) => hurt(s, dmg * s.stats.hitMult, x, y);
// BOSS-13: the same for Fort Barnacle's own hits, which have a limit.
export const hitByBoss = (s, dmg, x, y) => hurt(s, bossHit(s, dmg * s.stats.hitMult), x, y);

// --- Foes (FOE-2 to FOE-17) -------------------------------------------------

// Out of reach: a diving mermaid (FOE-11), a faded Ghost Ship (FOE-18) or a whirlpool boss under water (KRAK-1) or faded (ADM-2), or a spiky rock still rising (WILD-4), or Fort Barnacle on its way up (BOSS-8).
export function isDiving(s, i) {
  const mv = s.foes.mv[i];
  if (mv === MOVE.boss) return rising(s) && s.foes.uid[i] === s.boss.uid;
  return (mv === MOVE.dive || mv === MOVE.fade || mv === MOVE.fixed || mv === MOVE.sail || mv === MOVE.spikes) && s.foes.act[i] === 1;
}
// GUN-11: afloat, with hit points left, and not diving or faded.
export const targetable = (s, i) => s.foes.hp[i] > 0 && !s.foes.gone[i] && !isDiving(s, i);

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

// `kind` is the foe type (index into s.types) that fired it, for drawing.
export function fireFoeShot(s, x, y, ux, uy, def, kind) {
  const p = s.foeShots;
  if (p.n >= p.cap) return;
  const i = p.n++;
  p.x[i] = x; p.y[i] = y;
  p.vx[i] = ux * def.shotSpeedPxPerSec; p.vy[i] = uy * def.shotSpeedPxPerSec;
  p.left[i] = def.shotRangePx; p.dmg[i] = def.shotDamage; p.r[i] = def.shotRadiusPx; p.kind[i] = kind;
  emit(s, EV.FOE_FIRE, x, y, Math.atan2(uy, ux));
}

// FOE-22: a bomb lobbed at where the ship is now, over rocks and islands. Its landing place shows the whole way.
function lobBomb(s, x, y, def) {
  const b = s.bombs, p = s.ship;
  if (b.n >= b.cap) return;
  const i = b.n++;
  b.sx[i] = x; b.sy[i] = y; b.x[i] = p.x; b.y[i] = p.y;
  b.age[i] = 0; b.flight[i] = def.bombFlightSec; b.r[i] = def.bombBlastPx; b.dmg[i] = def.bombDamage;
  emit(s, EV.FOE_FIRE, x, y, 0);
}
// It hurts the ship if its hull reaches into the ring when the bomb lands; foes are safe.
function updateBombs(s) {
  const b = s.bombs, p = s.ship, dt = 1 / tickHz(s), R = hullBase(s.data, s.hull).radiusPx;
  for (let i = b.n - 1; i >= 0; i--) {
    b.age[i] += dt;
    if (b.age[i] < b.flight[i] - EPS) continue;
    emit(s, EV.BOMB, b.x[i], b.y[i], b.r[i]);
    if (Math.hypot(b.x[i] - p.x, b.y[i] - p.y) <= b.r[i] + R) hitShip(s, b.dmg[i] * foeHits(s), b.x[i], b.y[i]); // OSEA-24
    removeAt(b, i);
  }
}

// How long the boss has been alive, in play ticks (0 with no boss). Whole ticks, so every edge is exact.
export const bossAge = s => (s.boss ? s.tick - s.boss.born : 0);
const toTicks = (data, sec) => Math.round(sec * data.sim.tickHz);
// BOSS-6: the hull a second the squall takes at this boss age (ticks): 0, then one squallDamagePerSec more every squallStepSec.
export function squallRate(data, age) {
  const b = data.boss, over = age - toTicks(data, b.squallAfterSec);
  return over < 0 ? 0 : b.squallDamagePerSec * (1 + Math.floor(over / toTicks(data, b.squallStepSec)));
}

// FOE-19: which way a gull flies. act: 0 looking for gems, 1 making off. aux: the XP it
// carries; wob: how many gems that is.
function thiefWay(s, i, def, dist) {
  const f = s.foes, g = s.gems, p = s.ship, x = f.x[i], y = f.y[i];
  if (!f.act[i]) {
    let best = -1, bd = def.seekPx * def.seekPx;
    for (let k = 0; k < g.n; k++) {
      if (g.pull[k]) continue; // already on its way to the ship
      const dx = g.x[k] - x, dy = g.y[k] - y, d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = k; }
    }
    if (best >= 0 && bd <= f.r[i] * f.r[i]) {
      f.aux[i] += g.val[best]; f.wob[i]++;
      removeAt(g, best);
      best = -1;
    }
    if (f.wob[i] >= def.carryMax || f.timer[i] >= def.huntSec - EPS) f.act[i] = 1;
    else if (best >= 0) { const d = Math.sqrt(bd) || 1; return [(g.x[best] - x) / d, (g.y[best] - y) / d]; }
    else return dist > def.shyPx ? [(p.x - x) / dist, (p.y - y) / dist] : [0, 0];
  }
  if (dist > def.escapePx) f.gone[i] = 1; // it got away with them
  return [(x - p.x) / dist, (y - p.y) / dist];
}

function updateFoes(s) {
  const d = s.data, f = s.foes, p = s.ship, dt = 1 / tickHz(s);
  const R = hullBase(d, s.hull).radiusPx, slack = d.crowd.touchSlackPx, recycle = d.foe.recycleDistPx;
  buildGrid(s.grid, f.x, f.y, f.r, f.n);
  spreadCrowd(s);
  const ram = s.guns.find(g => g.ramDamage); // EVO-11
  s.touched = -1;
  let pushX = 0, pushY = 0;
  // FOE-21: where the drums are, before anything moves. FOE-24: crabs that come out this tick, once every foe has moved.
  const drums = [], brood = [], haunted = hauntedBy(s); // HULL-12
  for (let i = 0; i < f.n; i++) if (s.defs[f.type[i]].auraPx && f.hp[i] > 0) drums.push(f.x[i], f.y[i], s.defs[f.type[i]]);
  for (let i = 0; i < f.n; i++) {
    const def = s.defs[f.type[i]], mv = f.mv[i];
    f.timer[i] += dt;
    if (f.touchCd[i] > 0) f.touchCd[i] = Math.max(0, f.touchCd[i] - dt);
    if (f.flash[i] > 0) f.flash[i] = Math.max(0, f.flash[i] - dt);
    // GUN-14: slowed foes make less of their own way; timers and crowd pushes don't slow.
    let own = 1;
    if (f.slowLeft[i] > EPS) { own = Math.max(0, 1 - f.slowPct[i] / 100); f.slowLeft[i] -= dt; }
    const x = f.x[i], y = f.y[i];
    // A gull flies and a faded ghost isn't there: seaweed, rocks and islands are nothing to them (FOE-18, FOE-19).
    let free = mv === MOVE.thief || (mv === MOVE.fade && f.act[i] === 1);
    if (!free) own *= weedMult(s, x, y); // TERR-3
    let dx = p.x - x, dy = p.y - y;
    const dist = Math.hypot(dx, dy) || EPS;
    // FOE-6 / FOE-14: too far away. Tuna swim off; others come back on the ring, keeping hp and timers (FOE-17).
    // BOSS-5: never the boss.
    if (dist > recycle && mv !== MOVE.boss) {
      if (mv === MOVE.swimPast || mv === MOVE.thief || mv === MOVE.nest || mv === MOVE.bounty || mv === MOVE.spikes) { f.gone[i] = 1; continue; }
      shedFoe(s, i); // no hook or boarder comes along
      const [rx, ry] = clearAway(s, ...ringPoint(s), f.r[i]);
      f.x[i] = rx; f.y[i] = ry;
      continue;
    }
    const ux = dx / dist, uy = dy / dist;
    const t = f.timer[i];
    if (mv === MOVE.spikes) { f.mvx[i] = 1; f.mvy[i] = 0; continue; } // WILD-5: hazards.js
    if (mv === MOVE.nest) { // FOE-24: it never moves or touches the ship; it only sends out crabs
      if (t >= def.broodSec - EPS && dist <= def.broodRangePx) { f.timer[i] = 0; brood.push(def, x, y, ux, uy); }
      f.mvx[i] = dx; f.mvy[i] = 0;
      continue;
    }
    // FOE-21: hurried by a drum in reach (one is as good as many). Not the drummers, the boss, or the harmless ones.
    if (drums.length && !def.auraPx && mv !== MOVE.boss && mv !== MOVE.swimPast && mv !== MOVE.thief) for (let k = 0; k < drums.length; k += 3) {
      const D = drums[k + 2];
      if ((drums[k] - x) ** 2 + (drums[k + 1] - y) ** 2 <= D.auraPx * D.auraPx) { own *= D.hasteMult; break; }
    }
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
        if (def.bombSec && t >= def.bombSec - EPS && dist <= def.bombRangePx) { lobBomb(s, x, y, def); f.timer[i] = 0; } // FOE-22
        if (def.shotSec && t >= def.shotSec - EPS && dist <= def.shotRangePx) {
          fireFoeShot(s, x, y, ux, uy, def, f.type[i]);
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
      case MOVE.shell: { // FOE-23: it swims with its shell open, then sits with it shut
        const shut = (t + EPS) % (def.openSec + def.shutSec) >= def.openSec;
        f.act[i] = shut ? 1 : 0;
        if (!shut) { vx = ux * f.spd[i]; vy = uy * f.spd[i]; }
        break;
      }
      case MOVE.swimPast: // FOE-14
        vx = f.hx[i] * f.spd[i]; vy = f.hy[i] * f.spd[i];
        harmless = true; clamp = false;
        break;
      case MOVE.fade: { // FOE-18: solid, then faded, turn about; it never turns solid inside a rock or island
        if (!f.act[i] && t >= def.solidSec - EPS) { f.act[i] = 1; f.timer[i] = 0; free = true; }
        else if (f.act[i] && t >= def.fadeSec - EPS && !solidAt(s, x, y, f.r[i])) { f.act[i] = 0; f.timer[i] = 0; free = false; }
        if (f.act[i]) { harmless = true; clamp = false; }
        vx = ux * f.spd[i]; vy = uy * f.spd[i];
        break;
      }
      case MOVE.thief: { // FOE-19
        harmless = true; clamp = false;
        const [hx, hy] = thiefWay(s, i, def, dist);
        vx = hx * f.spd[i]; vy = hy * f.spd[i];
        break;
      }
      case MOVE.bounty: // BNTY-3, BNTY-4
        [vx, vy] = bountyMind(s, i, def, dist, ux, uy);
        break;
      case MOVE.boss: { // BOSS-12: fort.js says what it does (one a test placed alone just chases)
        if (!s.boss) { vx = ux * f.spd[i]; vy = uy * f.spd[i]; break; }
        [vx, vy] = bossMind(s, i, ux, uy);
        harmless = bossHarmless(s); clamp = !bossRushing(s); s.pushX[i] = 0; s.pushY[i] = 0;
        break;
      }
      case MOVE.fixed: // KRAK-1: it stays where it rose; under water it can't touch the ship
        harmless = f.act[i] === 1; s.pushX[i] = 0; s.pushY[i] = 0;
        break;
      case MOVE.sail: // ADM-3: admiral.js sets the way it and its boats sail
        vx = f.hx[i]; vy = f.hy[i]; s.pushX[i] = 0; s.pushY[i] = 0;
        harmless = f.act[i] === 1 || ((def.whirlHead || def.body) && admiralHarmless(s)); // LEV-2: a body is as harmless as its head
        clamp = !harmless && !def.body && !(def.whirlHead && admiralRushing(s));
        break;
      default: // FOE-2, FOE-9: chase
        vx = ux * f.spd[i]; vy = uy * f.spd[i];
    }
    // GUN-15: on a hook, the pull takes the place of its own move (its timers and gun above
    // carry on, and a slow doesn't weaken it). Diving slips the hook.
    if (f.pull[i] > 0) {
      if (isDiving(s, i)) f.pull[i] = 0;
      else { vx = ux * f.pull[i]; vy = uy * f.pull[i]; extraX = 0; extraY = 0; own = 1; }
    }
    if (!free && s.stats.ghost && mv !== MOVE.nest) free = passes(s, haunted, x, y, f.r[i]); // HULL-12
    const round = free ? null : goRound(s, x, y, f.r[i], vx, vy, f.uid[i] % 2 ? 1 : -1); // TERR-5
    if (round) [vx, vy] = round;
    // Its own move, stopping at the ship's edge (it never steers onto the ship).
    let ox = x + (vx * dt + extraX) * own, oy = y + (vy * dt + extraY) * own;
    if (clamp) {
      const lim = Math.min(dist, f.r[i] + R);
      const odx = ox - p.x, ody = oy - p.y, od = Math.hypot(odx, ody);
      if (od < lim) {
        if (od > EPS) { ox = p.x + odx / od * lim; oy = p.y + ody / od * lim; }
        else { ox = x; oy = y; }
      }
    }
    // Then this tick's crowd push.
    let nx = ox + s.pushX[i], ny = oy + s.pushY[i];
    const out = free ? null : pushOut(s, nx, ny, f.r[i]); // TERR-4
    if (out) { nx = out.x; ny = out.y; }
    if (def.boss && mv !== MOVE.fixed) [nx, ny] = keepIn(s, nx, ny, f.r[i]); // BOSS-9, ADM-8
    f.mvx[i] = nx - x; f.mvy[i] = ny - y;
    f.x[i] = nx; f.y[i] = ny;
    if (harmless) continue;
    dx = p.x - nx; dy = p.y - ny;
    const nd = Math.hypot(dx, dy);
    const reach = f.r[i] + R;
    // FOE-3, FOE-4: touch damage, at most once per touchCooldownSec for each foe.
    if (nd <= reach + slack && f.dmg[i] > 0 && f.touchCd[i] <= EPS) {
      if (s.boss && f.uid[i] === s.boss.uid) { hitByBoss(s, f.dmg[i], p.x, p.y); s.boss.touched = true; } else { hitShip(s, f.dmg[i] * foeHits(s), p.x, p.y); if (mv === MOVE.sail && def.whirlHead) s.arena.mind.touched = true; } // ADM-7
      f.touchCd[i] = d.foe.touchCooldownSec;
      if (def.body || (def.whirlHead && s.arena.mind.path)) for (let j = 0; j < f.n; j++) if (s.defs[f.type[j]].body || s.defs[f.type[j]].whirlHead) f.touchCd[j] = d.foe.touchCooldownSec; // LEV-2: one body, one touch
      if (ram) ramFoe(s, ram, i);
      if (s.stats.spikeDamage) hitFoe(s, i, s.stats.spikeDamage * s.stats.damageMult, s.dmgIds.indexOf(SPIKES)); // HULL-10
      if (s.stats.bowDamage && Math.abs(wrapAngle(Math.atan2(-dy, -dx) - p.heading)) <= d.fittings.bowArcDeg * Math.PI / 360) hitFoe(s, i, s.stats.bowDamage * s.stats.damageMult, s.dmgIds.indexOf(BOW)); // FIT-5
      if (def.explodes) f.hp[i] = 0;
    }
    // FOE-2: overlapping foes push the ship; STORM-7: not once the storm has begun.
    if (nd < reach && nd > EPS && s.phase !== 'storm') { pushX += dx / nd * (reach - nd); pushY += dy / nd * (reach - nd); }
  }
  for (let k = 0; k < brood.length; k += 5) { // under the caps, one check each (CAP-1, CAP-4); on the shore nearest the ship
    const [def, x, y, ux, uy] = brood.slice(k, k + 5), b = solidAt(s, x, y, 0), out = (b ? b.r : def.radiusPx) + d.foes[def.broods].radiusPx + 1;
    if (!capped(s)) spawnFoe(s, def.broods, x + ux * out, y + uy * out);
  }
  const pl = Math.hypot(pushX, pushY), cap = d.crowd.maxPushPx, most = Math.min(1, cap / (pl || 1)) * (1 - (hullBase(d, s.hull).pushCutPct || 0) / 100); // HULL-13
  pushX *= most; pushY *= most;
  if (pl > 0 && !inWeed(s, p.x, p.y) && !inWhirl(s)) { p.x += pushX; p.y += pushY; stopShip(s); if (s.boss || s.arena) holdIn(s, s.arena || s.boss.arena); } // TERR-3, WHIRL-6: no pushing in seaweed or a whirlpool's pull
}

// --- Cannons (GUN-1, GUN-3) -------------------------------------------------

// The k nearest targetable foes within range, nearest first, into s.best.
export function nearestTargets(s, k, range) {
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
export function farthestTargets(s, k, range) {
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

export const cooldownOf = (s, g) => g.cooldownSec * Math.max(s.data.stats.minCooldownMult, s.stats.cooldownMult); // CREW-3

// One shot from the ship at angle a, starting (ox, oy) from its centre. `quiet`: no
// muzzle flash (weapons that send several shots at once show one).
export function fireBall(s, g, a, ox = 0, oy = 0, quiet = false) {
  const sh = s.shots, p = s.ship;
  if (sh.n >= sh.cap) return;
  const i = sh.n++;
  sh.x[i] = p.x + ox; sh.y[i] = p.y + oy;
  sh.vx[i] = Math.cos(a) * g.shotSpeedPxPerSec; sh.vy[i] = Math.sin(a) * g.shotSpeedPxPerSec;
  sh.left[i] = g.rangePx; sh.dmg[i] = g.damage * s.stats.damageMult; sh.pierce[i] = g.pierce;
  sh.r[i] = g.shotRadiusPx; sh.nHit[i] = 0; sh.src[i] = g.code;
  sh.slowPct[i] = g.slowPct || 0; sh.slowSec[i] = g.slowSec || 0; // GUN-14
  if (!quiet) emit(s, EV.FIRE, p.x, p.y, a);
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
    kg.chain[i] = g.chainPx || 0; kg.boom[i] = 0; kg.src[i] = g.code; // EVO-6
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
    sh.age[i] = 0; sh.flight[i] = g.flightSec; sh.dmg[i] = g.damage * s.stats.damageMult; sh.blast[i] = g.blastPx; sh.src[i] = g.code; sh.hop[i] = g.hopPx || 0;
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
    else if (g.kind === 'swivel') fireSwivel(s, g, dt);
    else if (g.kind === 'grapeshot') fireGrapeshot(s, g, dt);
    else if (g.kind === 'chain') fireChains(s, g, dt);
    else if (g.kind === 'harpoon') throwHooks(s, g, dt);
    else if (g.kind === 'boarders') sendBoarders(s, g, dt);
    else if (g.kind === 'flares') fireFlares(s, g, dt);
    // The Parrot has no cooldown (GUN-1); updateParrots moves it.
  }
}

// One weapon hit on foe e: its hit points, the flash, and the weapon's damage
// total for the results (RUN-9; only what the foe had left counts).
export function hitFoe(s, e, dmg, src) {
  const f = s.foes, hitX = f.x[e], hitY = f.y[e], bodyMult = s.defs[f.type[e]].bodyMult;
  if (bodyMult && s.arena) { f.flash[e] = s.data.fx.hitFlashSec; e = Math.max(0, bossAt(s)); dmg *= bodyMult; } // LEV-2: a coil passes it on
  if (f.mv[e] === MOVE.shell && f.act[e]) dmg *= s.defs[f.type[e]].shutDamageMult; // FOE-23
  const crit = s.stats.critChance > 0 && rand(s.rng.crit) < s.stats.critChance; // GUN-18
  if (crit) dmg *= s.stats.critMult;
  s.dmgTotal[src] += Math.min(dmg, Math.max(0, f.hp[e]));
  f.hp[e] -= dmg;
  f.flash[e] = s.data.fx.hitFlashSec;
  emit(s, EV.HIT, hitX, hitY, dmg, crit ? 1 : 0);
}

// A blast hurts every foe whose body reaches within `radius` of (x, y), except
// a diving mermaid (FOE-11). Kegs (GUN-6), Mortar shells (GUN-8), Tide-Taker's whip
// (EVO-9) and Starfall's landing (EVO-14); `ev` says which picture it gets.
export function blast(s, x, y, radius, dmg, src, ev = EV.BLAST) {
  const f = s.foes, out = s.scratch;
  const m = queryCircle(s.grid, f.x, f.y, f.r, x, y, radius, out, out.length);
  for (let k = 0; k < m; k++) {
    const e = out[k];
    if (f.hp[e] <= 0 || isDiving(s, e)) continue;
    hitFoe(s, e, dmg, src);
  }
  emit(s, ev, x, y, radius, src); // k: whose blast (s.dmgIds index)
}

// GUN-6: kegs arm after armSec, blow when an armed keg touches a foe or after fuseSec.
// Kegs go one at a time (last in the pool first), and each blast lands before the
// next keg looks, so a keg whose only foe was just sunk by another keg's blast
// stays afloat. EVO-6: a Blackpowder Wake keg that blows sets off every other keg
// within its chainPx, armed or not, at once (a chain reaction, all this tick).
function updateKegs(s) {
  const kg = s.kegs, f = s.foes, out = s.scratch, dt = 1 / tickHz(s);
  for (let i = 0; i < kg.n; i++) { kg.age[i] += dt; kg.boom[i] = 0; }
  let any = false;
  for (let i = kg.n - 1; i >= 0; i--) {
    if (kg.boom[i]) continue; // already set off by a chain
    let go = kg.age[i] >= kg.fuse[i] - EPS;
    if (!go && kg.age[i] >= kg.arm[i] - EPS) {
      const m = queryCircle(s.grid, f.x, f.y, f.r, kg.x[i], kg.y[i], kg.r[i], out, out.length);
      for (let k = 0; k < m && !go; k++) if (f.hp[out[k]] > 0 && !isDiving(s, out[k])) go = true;
    }
    if (!go) continue;
    any = true;
    kg.boom[i] = 1;
    for (let changed = true; changed;) { // the chain: keep going until no new keg is set off
      changed = false;
      for (let a = 0; a < kg.n; a++) {
        if (kg.boom[a] !== 1) continue;
        kg.boom[a] = 2;
        blast(s, kg.x[a], kg.y[a], kg.blast[a], kg.dmg[a], kg.src[a]);
        const c2 = kg.chain[a] * kg.chain[a];
        if (c2 <= 0) continue;
        for (let j = 0; j < kg.n; j++) {
          if (kg.boom[j]) continue;
          const dx = kg.x[j] - kg.x[a], dy = kg.y[j] - kg.y[a];
          if (dx * dx + dy * dy <= c2 + EPS) { kg.boom[j] = 1; changed = true; }
        }
      }
    }
  }
  if (!any) return;
  for (let i = kg.n - 1; i >= 0; i--) if (kg.boom[i]) removeAt(kg, i);
}

// UNI-4: the Powder Kegs' top-level keg, for the Volcano Mortar to leave where a shell lands.
function kegOf(d, id, share) { const k = weaponStats(d, id, d.weapons.maxLevel); return { ...k, damage: k.damage * share }; }
function leaveKeg(s, g, x, y) {
  const kg = s.kegs, k = g.keg;
  if (kg.n >= kg.cap) return;
  const i = kg.n++;
  kg.x[i] = x; kg.y[i] = y; kg.age[i] = 0; kg.arm[i] = k.armSec; kg.fuse[i] = k.fuseSec; kg.r[i] = k.radiusPx;
  kg.dmg[i] = k.damage * s.stats.damageMult * (1 + (g.fine || 0) / 100); kg.blast[i] = k.blastPx * s.stats.blastMult; kg.chain[i] = 0; kg.boom[i] = 0; kg.src[i] = g.code;
  emit(s, EV.KEG, x, y);
}
// GUN-8: a shell flies over everything and lands where it was aimed after its flight time.
function updateShells(s) {
  const sh = s.shells, dt = 1 / tickHz(s);
  for (let i = sh.n - 1; i >= 0; i--) {
    sh.age[i] += dt;
    if (sh.age[i] < sh.flight[i] - EPS) continue;
    const x = sh.tx[i], y = sh.ty[i], src = sh.src[i];
    blast(s, x, y, sh.blast[i], sh.dmg[i], src);
    const g = s.guns.find(q => q.code === src);
    if (g && g.keg) leaveKeg(s, g, x, y); // UNI-4
    if (g && sh.hop[i] > 0) { // EVO-15: one more, shorter leap along the way it came
      const dx = x - sh.sx[i], dy = y - sh.sy[i], k = sh.hop[i] / (Math.hypot(dx, dy) || 1);
      sh.sx[i] = x; sh.sy[i] = y; sh.tx[i] = x + dx * k; sh.ty[i] = y + dy * k;
      sh.age[i] = 0; sh.flight[i] /= 2; sh.dmg[i] *= g.hopShare; sh.hop[i] = 0;
    } else removeAt(sh, i);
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
        f.pnext[e * P + slot] = s.tick + wait;
        hitFoe(s, e, g.damage * s.stats.damageMult, g.code);
      }
    }
    if (g.boltSec) stormBolt(s, g); // EVO-8: after the parrots' own hits
    if (g.trailSec) trailFire(s, g, pp, count); // UNI-5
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
      hitFoe(s, e, sh.dmg[i], sh.src[i]);
      if (sh.slowPct[i] > 0 && f.hp[e] > 0) slowFoe(s, e, sh.slowPct[i], sh.slowSec[i]); // GUN-14
      if (sh.nHit[i] < MAX_HITS) sh.hits[i * MAX_HITS + sh.nHit[i]++] = f.uid[e];
      if (--sh.pierce[i] <= 0) alive = false;
    }
    if (alive && sh.left[i] <= EPS) { alive = false; emit(s, EV.SPLASH, sh.x[i], sh.y[i]); }
    if (!alive) removeAt(sh, i);
  }
}

// FOE-12: Pirate Sloop balls hit only the ship.
function updateFoeShots(s) {
  const haunted = hauntedBy(s); // HULL-12
  const fs = s.foeShots, p = s.ship, dt = 1 / tickHz(s), R = hullBase(s.data, s.hull).radiusPx;
  for (let i = fs.n - 1; i >= 0; i--) {
    const sx = fs.vx[i] * dt, sy = fs.vy[i] * dt;
    fs.x[i] += sx; fs.y[i] += sy;
    fs.left[i] -= Math.hypot(sx, sy);
    const reach = fs.r[i] + R;
    const dx = fs.x[i] - p.x, dy = fs.y[i] - p.y;
    if (dx * dx + dy * dy <= reach * reach) { (s.boss && s.defs[fs.kind[i]].move === 'boss' ? hitByBoss : hitShip)(s, fs.dmg[i] * foeHits(s), fs.x[i], fs.y[i]); removeAt(fs, i); continue; }
    const land = fs.left[i] > EPS && solidAt(s, fs.x[i], fs.y[i], 0);
    if (fs.left[i] <= EPS || (land && land !== haunted) || outsideArena(s, fs.x[i], fs.y[i])) { emit(s, EV.SPLASH, fs.x[i], fs.y[i]); removeAt(fs, i); }
  }
}

// --- Drops and pickups (FOE-5, FOE-16, XP rules, HEAL-1) ------------------

// OSEA-13: with no port to clear the sea, a full one makes room for a new drop: the drop furthest from
// the ship goes into the one nearest to it, value and all. Nothing moves if the new one would lie further off still.
function makeRoom(s, pool, x, y) {
  const p = s.ship, far = (a, b) => (a - p.x) ** 2 + (b - p.y) ** 2;
  let out = -1, fd = far(x, y);
  for (let i = 0; i < pool.n; i++) { const d2 = far(pool.x[i], pool.y[i]); if (d2 > fd) { fd = d2; out = i; } }
  if (out < 0) return;
  const gx = pool.x[out], gy = pool.y[out], val = pool.val[out];
  removeAt(pool, out);
  addToNearest(pool, gx, gy, val);
}

function dropInto(s, pool, x, y, val) {
  if (s.openSea && pool.n >= pool.cap) makeRoom(s, pool, x, y);
  if (pool.n < pool.cap) {
    const i = pool.n++;
    pool.x[i] = x; pool.y[i] = y; pool.val[i] = val; pool.pull[i] = 0;
    return;
  }
  addToNearest(pool, x, y, val); // XP-3: full, so nothing is lost
}

function addToNearest(pool, x, y, val) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < pool.n; i++) {
    const dx = pool.x[i] - x, dy = pool.y[i] - y, d2 = dx * dx + dy * dy;
    if (d2 < bd) { bd = d2; best = i; }
  }
  pool.val[best] += val;
}

export function dropGem(s, x, y, val) { dropInto(s, s.gems, x, y, val); }
export function dropCoin(s, x, y, val) { dropInto(s, s.coins, x, y, val); }
export function dropPack(s, x, y) {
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
  // OSEA-5: on the Open Sea only a whirlpool boss's loot does it, once a boss.
  const may = s.openSea ? !!(s.arena && s.arena.over && !s.arena.formed) : s.leg >= d.evo.minLeg, r = may ? readyRecipe(s) : null;
  if (r) {
    if (s.openSea) s.arena.formed = true;
    evolve(s, r);
    s.reveals.push({ id, kind: 'evolution', from: r.weapon, ...(r.with ? { with: r.with } : { crew: r.crew }), becomes: r.becomes });
    return;
  }
  const [item] = drawItems(s, 1, [], s.rng.loot, true);
  if (item) {
    applyUpgrade(s, item);
    const items = [item], n = Number(pickWeighted(s.rng.rarity, d.chest.prizeWeights)); // CHEST-6
    while (items.length < n) { // each from the pool as the last one left it, all from their own stream
      const [next] = drawItems(s, 1, [], s.rng.rarity, true);
      if (!next) break;
      applyUpgrade(s, next); items.push(next);
    }
    s.reveals.push({ id, kind: 'upgrade', item, ...(items.length > 1 ? { items } : {}) });
  } else {
    earn(s, d.chest.fallbackGold);
    s.reveals.push({ id, kind: 'gold', gold: d.chest.fallbackGold });
  }
}

// FOE-20: the little ones, evenly round where the big one sank, the first toward +x.
function split(s, def, x, y) {
  for (let k = 0; k < def.splitCount; k++) {
    const a = k * 2 * Math.PI / def.splitCount;
    spawnFoe(s, def.splitsInto, x + Math.cos(a) * def.splitPx, y + Math.sin(a) * def.splitPx);
  }
}

function removeSunk(s) {
  const f = s.foes, d = s.data;
  wagerHull(s); // WAGE-2
  for (let i = f.n - 1; i >= 0; i--) {
    if (f.gone[i] || f.hp[i] <= 0) wagerSunk(s, f.uid[i], !f.gone[i]); // WAGE-3
    if (f.gone[i] && s.swarm) swarmLost(s, f.uid[i]); // OSEA-16
    if (f.gone[i] && f.mv[i] === MOVE.bounty) bountyOver(s, 'away');
    if (f.gone[i] === 2) { unhookFoe(s, i); emit(s, EV.STORM_SINK, f.x[i], f.y[i], 0, f.type[i]); removeAt(f, i); continue; } // FOE-7: no drops
    if (f.gone[i]) { emit(s, EV.SWIM_AWAY, f.x[i], f.y[i], 0, f.type[i]); removeAt(f, i); continue; }
    if (f.hp[i] > 0) continue;
    const def = s.defs[f.type[i]];
    let x = f.x[i], y = f.y[i];
    emit(s, EV.SINK, x, y, 0, f.type[i]);
    if (def.hazard) { removeAt(f, i); continue; } // WILD-6: no drops, and it isn't a sunk foe
    const b = solidAt(s, x, y, 0); // TERR-8: sunk over land (a nest, a gull), it leaves its drops on the shore nearest the ship
    if (b) { const dx = s.ship.x - b.x, dy = s.ship.y - b.y, k = (b.r + s.data.terrain.dropOutPx) / (Math.hypot(dx, dy) || 1); x = b.x + dx * k; y = b.y + dy * k; }
    if (def.bounty) bountyOver(s, 'sunk'); // BNTY-5
    if (def.whirl) { if (def.whirlHead) s.arena.sunk = { x, y }; } // WHIRL-14: this doesn't win the run
    else if (def.boss) s.bossSunk = true; // RUN-5
    if (def.gem) dropGem(s, x, y, d.gems.value[def.gem]);
    if (f.mv[i] === MOVE.thief && f.aux[i] > 0) dropGem(s, x, y, f.aux[i]); // FOE-19: what it stole, back in one gem
    if (def.coinChance >= 1 || (def.coinChance > 0 && rand(s.rng.loot) < def.coinChance)) dropCoin(s, x, y, def.coinValue);
    if (def.dropsHealthPack) dropPack(s, x, y);
    if (def.elite && !isHunter(s, f.uid[i])) dropChest(s, x, y); // FOE-5, TREA-4
    if (s.swarm) swarmSunk(s, f.uid[i], x, y); // OSEA-16
    // CREW-5: a sink that drops its loot repairs; a hull already at 0 this tick stays sunk (RUN-6).
    if (!def.boss && s.stats.hullPerSink > 0 && s.ship.hull > 0) s.ship.hull = Math.min(s.ship.maxHull, s.ship.hull + s.stats.hullPerSink);
    s.ship.sunk++; s.sunkBy[f.type[i]]++; // LOG-2
    removeAt(f, i);
    if (def.splitsInto) split(s, def, x, y); // FOE-20: they join at the end of the pool, so this pass doesn't meet them
  }
}

// XP-2: within the pickup radius things fly to the ship and are collected on touch.
function pull(s, pool, collect) {
  const p = s.ship, d = s.data, dt = 1 / tickHz(s);
  const reach = s.stats.lure && (pool === s.gems || pool === s.coins) ? Infinity : s.stats.pickupRadiusPx, R = hullBase(d, s.hull).radiusPx, step = d.pickup.flySpeedPxPerSec * dt;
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

// Clears the dust adding fractions leaves (1.08 taken 25 times is 27, not 26.999...).
const tidy = v => Math.round(v * 1e6) / 1e6;

// CREW-8: a coin's gold with the Quartermaster's share. The fraction waits for the
// pickup that completes it.
function coinGold(s, val) {
  s.coinBonus = tidy(s.coinBonus + val * s.stats.goldPct / 100);
  const whole = Math.floor(s.coinBonus);
  s.coinBonus = tidy(s.coinBonus - whole);
  return val + whole;
}

function pickups(s) {
  const p = s.ship, d = s.data;
  openCrates(s, false); // HEAL-5: before the packs fly, so its pack joins them
  pull(s, s.gems, i => { // CREW-9: with the Ship's Cat, XP can hold a fraction
    const v = s.gems.val[i] * (1 + s.stats.xpPct / 100);
    p.xp = tidy(p.xp + v); emit(s, EV.PICKUP, s.gems.x[i], s.gems.y[i], v);
  });
  pull(s, s.coins, i => { const v = coinGold(s, s.coins.val[i]); earn(s, v); emit(s, EV.COIN, s.coins.x[i], s.coins.y[i], v); });
  pull(s, s.packs, i => { // HEAL-1
    const gain = s.stats.lure ? 0 : Math.min(d.healthPack.hull * s.stats.packMult, Math.max(0, p.maxHull - p.hull));
    p.hull += gain;
    emit(s, EV.HEAL, s.packs.x[i], s.packs.y[i], gain);
  });
  pull(s, s.chests, i => { emit(s, EV.CHEST, s.chests.x[i], s.chests.y[i]); openChest(s); }); // CHEST-1
  driftChests(s);
}

// CHEST-5: a chest out of the pickup radius drifts straight toward the ship.
function driftChests(s) {
  const p = s.ship, c = s.chests, step = s.data.chest.driftPxPerSec / tickHz(s);
  if (!(step > 0)) return;
  for (let i = 0; i < c.n; i++) {
    if (c.pull[i] || whirlHolds(s, c.x[i], c.y[i])) continue; // WHIRL-4
    const dx = p.x - c.x[i], dy = p.y - c.y[i], k = Math.min(1, step / (Math.hypot(dx, dy) || 1));
    c.x[i] += dx * k; c.y[i] += dy * k;
  }
}

// XP-5, XP-6: level up with spare XP carried over, no level cap; several
// queue, and the picker opens for each in turn (LVL-1).
function levelUps(s) {
  const p = s.ship;
  let up = false;
  while (p.xp >= p.xpNext) {
    p.xp = tidy(p.xp - p.xpNext);
    p.level++;
    p.xpNext = xpToNext(s.data, p.level);
    s.pendingLevels++;
    up = true;
    emit(s, EV.LEVEL, p.x, p.y, p.level);
  }
  if (up) recomputeStats(s); // CREW-4
}

// --- The Storm Front (STORM rules) -------------------------------------------

// STORM-1 to STORM-3: normal spawning stops, everything on the sea flies to the
// ship, and the Port Buoy appears in a direction from the loot stream.
function startStorm(s) {
  const d = s.data, p = s.ship;
  closeWhirl(s); // WHIRL-3
  s.phase = 'storm';
  s.pendingElites = 0;
  openCrates(s, true); // HEAL-6: every crate opens first, so STORM-2 pulls its pack in
  for (const pool of [s.gems, s.coins, s.packs]) pool.pull.fill(1, 0, pool.n); // STORM-2
  if (d.storm.pullsChests) s.chests.pull.fill(1, 0, s.chests.n);
  const a = rand(s.rng.loot) * 2 * Math.PI, ux = Math.cos(a), uy = Math.sin(a);
  // STORM-4: the wall is the line { q : q · u = wall }; behind it is q · u < wall.
  const [bx, by] = clearAway(s, p.x + ux * d.storm.buoyDistPx, p.y + uy * d.storm.buoyDistPx, d.storm.buoyRadiusPx); // TERR-6
  s.storm = { bx, by, ux, uy, wall: p.x * ux + p.y * uy - d.storm.wallBehindPx };
  emit(s, EV.STORM, s.storm.bx, s.storm.by, a);
}

// STORM-5: is (x, y) behind the storm wall?
export const behindWall = (s, x, y) => !!s.storm && x * s.storm.ux + y * s.storm.uy < s.storm.wall;

// STORM-4, STORM-5: the wall moves toward the buoy; behind it the ship takes
// damage and foes sink with no drops (FOE-7), the boss aside (there is none in a storm).
function updateStorm(s) {
  const d = s.data, dt = 1 / tickHz(s), st = s.storm, f = s.foes, p = s.ship;
  st.wall += d.storm.wallSpeedPxPerSec * dt;
  if (behindWall(s, p.x, p.y)) hurt(s, d.storm.damagePerSec * dt, p.x, p.y);
  for (let i = 0; i < f.n; i++) if (!f.gone[i] && behindWall(s, f.x[i], f.y[i])) f.gone[i] = 2;
}

// STORM-6: the ship reached the buoy. Remaining foes are cleared with no drops (FOE-7).
function endLeg(s) {
  bountyOver(s, 'away');
  s.foes.n = 0;
  s.foeShots.n = 0; s.bombs.n = 0;
  s.toPort = true;
}

// --- The boss (BOSS rules) ----------------------------------------------------

// BOSS-1: on the last leg the boss comes instead of a storm. The fight itself is in fort.js.
function meetBoss(s) {
  closeWhirl(s); // WHIRL-3
  startBoss(s);
}

// BOSS-8: foes go with no drops, and everything afloat is the ship's at once, with its level-ups and chests.
export function collectSea(s) {
  const p = s.ship;
  s.foes.n = 0;
  openCrates(s, true);
  for (const pool of [s.gems, s.coins, s.packs, s.chests]) for (let i = 0; i < pool.n; i++) { pool.x[i] = p.x; pool.y[i] = p.y; pool.pull[i] = 1; }
  pickups(s);
  levelUps(s);
}

// BOSS-6: like the storm's, this damage is not a hit (CREW-7). It has no HURT event: that would
// shake the screen and blank the ship white on every tick to the end.
function updateSquall(s) {
  const rate = squallRate(s.data, bossAge(s));
  if (rate > 0 && !s.god && s.tick >= s.safeUntil) s.ship.hull -= rate / tickHz(s); // CURSE-8
}

// The boss's index in the foe pool, or -1.
export function bossIndex(s) {
  if (!s.boss) return -1;
  for (let i = 0; i < s.foes.n; i++) if (s.foes.uid[i] === s.boss.uid) return i;
  return -1;
}

// --- The port and the Shipwright (PORT and SHOP rules) -----------------------

// PORT-1, PORT-2: in port no ticks run; the ship gets a free repair. SHOP-1, SHOP-4:
// the Shipwright's offers, locked ones kept from the last port if still in the pool.
function enterPort(s) {
  const d = s.data, p = s.ship;
  s.toPort = false;
  s.mode = 'port';
  s.ports++;
  const before = p.hull;
  p.hull = Math.min(p.maxHull, p.hull + d.port.freeRepairShare * p.maxHull);
  s.portRepaired = p.hull - before; // for the port screen
  p.gold = Math.max(p.gold, s.portGold); // TEST-3 (0 outside playtest mode)
  const n = d.shop.offers, old = s.shop, pool = poolByKey(s);
  const offers = new Array(n).fill(null), locked = new Array(n).fill(false);
  if (old) for (let k = 0; k < n; k++) {
    const o = old.offers[k];
    if (o && old.locked[k] && pool[cardKey(o)]) { offers[k] = sameTier(pool[cardKey(o)], o); locked[k] = true; }
  }
  s.shop = { offers, locked, rerolls: 0, buys: 0 };
  wagerEnd(s); // WAGE-3: the elite got away
  s.tavern = newTavern(); // TAV-3: plays are counted per port
  fillOffers(s);
}

// RAR-6: a locked offer keeps its tier.
const sameTier = (item, was) => (was.tier ? { ...item, tier: was.tier } : item);

// Every upgrade in the pool now, by key.
function poolByKey(s) {
  const out = {};
  for (const { item } of upgradePool(s)) out[cardKey(item)] = item;
  return out;
}

// SHOP-1, SHOP-5: draw every unlocked spot again (loot stream), no repeats, no fill-in cards.
function fillOffers(s) {
  const sh = s.shop, keep = [];
  for (let k = 0; k < sh.offers.length; k++) if (sh.locked[k] && sh.offers[k]) keep.push(cardKey(sh.offers[k]));
  const open = [];
  for (let k = 0; k < sh.offers.length; k++) if (!sh.locked[k]) open.push(k);
  const drawn = drawItems(s, open.length, keep);
  open.forEach((k, j) => { sh.offers[k] = drawn[j] || null; });
}

// SHOP-2: an offer's price at this port.
export function shopPrice(s, item) {
  const d = s.data.shop, mult = d.portPriceMult[Math.min(Math.max(0, s.ports - 1), d.portPriceMult.length - 1)];
  return Math.floor(d.price[item.kind] * mult * s.data.rarity.priceMult[tierOf(item)]); // RAR-6
}

// SHOP-7: how many more upgrades can be bought at this port.
export const shopBuysLeft = s => Math.max(0, s.data.shop.buysPerPort - (s.shop ? s.shop.buys : 0));
// SHOP-5: how many rerolls are left at this port.
export const shopRerollsLeft = s => Math.max(0, s.data.shop.rerollsPerPort - (s.shop ? s.shop.rerolls : 0));

// SHOP-5: with every offer locked a reroll would draw nothing, so it is refused.
export const shopAllLocked = s => !!s.shop && s.shop.offers.every((o, k) => o && s.shop.locked[k]);

// An offer as the Shipwright screen shows it: can it be bought now (LVL-10: the
// pool and slot rules still hold; GOLD-3: never for more gold than the ship has)?
export function offerInfo(s, k) {
  const offer = s.shop && s.shop.offers[k];
  if (!offer) return null;
  // A Free Upgrade from the Wheel can raise an item that is on offer here: show the level it would give now.
  const now = poolByKey(s)[cardKey(offer)], item = now ? sameTier(now, offer) : offer, price = shopPrice(s, item);
  const waiting = !!(s.tavern && s.tavern.picker); // the Free Upgrade is picked first, so its cards stay true
  return { item, price, locked: s.shop.locked[k], inPool: !!now, waiting, canBuy: !!now && !waiting && shopBuysLeft(s) > 0 && price <= s.ship.gold };
}

// PORT-3: Cast Off starts the next leg: timer at 0, the ship centred on a clear
// sea, the same hull, gold, weapons and crew.
function castOff(s) {
  settleTavern(s); // PORT-4: an unfinished High Tide pot or Free Upgrade is never lost
  s.tavern = null;
  if (s.openSea) { leaveMarket(s); return; } // OSEA-9
  s.leg++;
  s.legTick = 0;
  s.phase = 'waves'; s.storm = null;
  s.budget = 0; s.nextElite = 0; s.pendingElites = 0;
  for (const name of ['foes', 'shots', 'foeShots', 'bombs', 'gems', 'coins', 'packs', 'chests', 'crates', 'kegs', 'shells', 'harpoons', 'boarders', 'flares']) s[name].n = 0;
  const p = s.ship;
  p.x = 0; p.y = 0; p.vx = 0; p.vy = 0;
  refreshTerrain(s);
  s.coverage = 0;
  s.mode = 'sea';
  planWhirl(s);
  planWild(s);
  planTreasure(s);
}

function portCommand(s, cmd, arg) {
  if (s.mode !== 'port') return { error: 'not in port' };
  const d = s.data, p = s.ship, sh = s.shop;
  const k = Number.isInteger(arg) && arg >= 0 && arg < sh.offers.length ? arg : -1;
  switch (cmd) {
    // KEEP-1: once a run, in port, one thing aboard goes in the bottle (the save keeps it; the ship keeps it too).
    case 'stow': {
      if (s.stowed) return { error: 'stowed' };
      if (!s.weapons.some(w => (w.from || w.id) === arg || w.also === arg) && !s.crew.some(c => c.id === arg)) return { error: 'not aboard' };
      s.stowed = true;
      return { ok: true };
    }
    case 'castOff': castOff(s); return { ok: true }; // PORT-3, PORT-4
    case 'buy': { // SHOP-3, LVL-10, GOLD-3
      const o = k >= 0 ? offerInfo(s, k) : null;
      if (!o) return { error: 'no such offer' };
      if (shopBuysLeft(s) <= 0) return { error: 'no buys left at this port' };
      if (o.waiting) return { error: 'pick the Free Upgrade first' };
      if (!o.inPool) return { error: 'not in the pool any more' };
      if (o.price > p.gold) return { error: 'not enough gold' };
      const r = applyUpgrade(s, o.item);
      if (r.error) return r;
      p.gold -= o.price;
      sh.buys++;
      sh.offers[k] = null; sh.locked[k] = false;
      return { ok: true };
    }
    case 'lock': // SHOP-4
      if (k < 0 || !sh.offers[k]) return { error: 'no such offer' };
      sh.locked[k] = !sh.locked[k];
      return { ok: true };
    case 'shopReroll': { // SHOP-5
      const price = d.shop.rerollBase;
      if (shopBuysLeft(s) <= 0) return { error: 'no buys left at this port' };
      if (shopRerollsLeft(s) <= 0) return { error: 'no reroll left at this port' };
      if (shopAllLocked(s)) return { error: 'every offer is locked' };
      if (price > p.gold) return { error: 'not enough gold' };
      p.gold -= price;
      sh.rerolls++;
      fillOffers(s);
      return { ok: true };
    }
    case 'repair': // SHOP-6
      if (p.hull >= p.maxHull) return { error: 'the hull is already full' };
      if (d.shop.repairPrice > p.gold) return { error: 'not enough gold' };
      p.gold -= d.shop.repairPrice;
      p.hull = Math.min(p.maxHull, p.hull + d.shop.repairHull);
      return { ok: true };
  }
  return { error: 'unknown command' };
}

// --- The run's end (RUN-5 to RUN-9, META-1) ----------------------------------

function endRun(s, result, ending) {
  wagerEnd(s);
  settleTavern(s); // a quit in port still cashes out High Tide
  s.mode = 'over';
  s.result = result;
  s.ending = ending;
  s.picker = null;
  s.reveals.length = 0;
  s.toPort = false;
  s.crates.n = 0; // HEAL-6: a crate still on the sea when the run ends is gone
}

// META-1: floor(gold earned at sea ÷ goldPerDoubloon), × winMult for a win, rounded down.
export function doubloonsFor(data, goldAtSea, win) {
  const base = Math.floor(Math.max(0, goldAtSea) / data.meta.goldPerDoubloon);
  return win ? Math.floor(base * data.meta.winMult) : base;
}

// RUN-9, DET-7: what the results screen shows, from the run state. Pure.
export function results(s) {
  const d = s.data, hz = tickHz(s), win = s.result === 'win';
  const damage = [];
  s.dmgIds.forEach((id, k) => {
    if (s.dmgTicks[k] <= 0) return;
    const def = d.weapons[id] || d.evo[id] || (id === SPIKES ? { name: 'Iron Spikes' } : d.fittings.parts[id] || {});
    const total = s.dmgTotal[k];
    damage.push({ id, name: def.name || id, total, perSec: total / (s.dmgTicks[k] / hz) });
  });
  return {
    ending: s.ending, win, leg: s.leg, openSea: s.openSea, strength: s.strength, lastedSec: runSec(s), // OSEA-11, OSEA-25
    timeAtSeaSec: s.tick / hz, level: s.ship.level, foesSunk: s.ship.sunk, sunkBy: Object.fromEntries(s.types.map((t, i) => [t, s.sunkBy[i]]).filter(([, n]) => n)), // LOG-2
    aboard: [...new Set([...s.weapons.flatMap(w => [w.id, w.from, w.also]), ...s.crew.map(c => c.id), ...s.curses].filter(Boolean))], // LOG-3
    goldAtSea: s.goldEarned, tavernNet: s.tavernNet,
    legsDone: win ? d.run.legs : s.openSea ? s.leg - 1 : s.ports, whirlsWon: s.whirls.filter(w => w.result === 'win').length, // CPT-1
    doubloons: stormPay(d, s.stormLevel, doubloonsFor(d, s.goldEarned, win)) + bountyWon(s), storm: s.stormLevel, bounty: bountyWon(s), // BNTY-5
    seed: s.seed, ranks: { ...s.ranks }, hull: s.hull, hullLevel: s.hullLevel, fittings: [...s.fittings], guns: [...s.startGuns], captain: s.skipper, keepsake: s.keepsake, noBounty: s.noBounty, lockedBosses: [...s.lockedBosses], damage, // DET-7, HULL-6, SHIP-7, FIT-3, CPT-4, OSEA-25: a replay needs the seed, the inputs, the ranks, the hull, its level, the fittings, the Open Sea's strength and whether a captain may come
  };
}

// --- Commands and the tick ---------------------------------------------------

// Commands from the player (MOVE-8): quit (RUN-7); in the picker pick, reroll,
// skip and banish (LVL-6 to LVL-9), with `arg` the card's number (0 up); closeChest;
// in port castOff, buy, lock, shopReroll and repair (PORT, SHOP rules), and the
// tavern's commands (tavern.js).
export function command(s, cmd, arg) {
  if (cmd === 'quit') {
    if (!running(s)) return { error: 'the run is not on' };
    endRun(s, 'loss', 'quit');
    return { ok: true };
  }
  if (cmd === 'closeChest') { // CHEST-3, CHEST-4: one tap ends the reveal
    if (s.mode !== 'chest' || !s.reveals.length) return { error: 'no chest open' };
    s.reveals.shift();
    if (s.reveals.length) return { ok: true }; // the next chest's reveal
    if (s.pendingLevels > 0) openPicker(s); // a level-up waiting behind it
    else backToSea(s);
    return { ok: true };
  }
  if (TAVERN_COMMANDS.includes(cmd)) return s.mode === 'port' ? tavernCommand(s, cmd, arg) : { error: 'not in port' };
  if (['stow', 'castOff', 'buy', 'lock', 'shopReroll', 'repair'].includes(cmd)) return portCommand(s, cmd, arg);
  if (cmd === 'treasureTake' || cmd === 'treasureLeave') return treasureCommand(s, cmd);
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
      earn(s, lu.skipGold);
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
  if (s.mode !== 'sea') return; // MOVE-10, RUN-3: no ticks in the picker, a chest reveal or port
  if (fallsIn(s)) enterArena(s); // WHIRL-7, WHIRL-9
  const sea = !s.arena;
  s.tick++;
  if (sea) s.legTick++;
  for (const g of s.guns) s.dmgTicks[g.code]++; // RUN-9: time each weapon was aboard
  if (s.stats.spikeDamage) s.dmgTicks[s.dmgIds.indexOf(SPIKES)]++;
  if (s.stats.bowDamage) s.dmgTicks[s.dmgIds.indexOf(BOW)]++;
  if (sea && !s.boss) refreshTerrain(s); // BOSS-9: open water in the arena
  moveShip(s, input);
  s.coverage = coverageNow(s); // CAP-2: every tick, before spawning
  if (sea) { spawner(s); flotsamTick(s); if (s.phase === 'waves') updateBounty(s); }
  updateFoes(s);
  if (sea && !s.boss) updateWild(s);
  if (s.phase === 'waves') updateWhirl(s);
  if (!sea) updateArena(s);
  if (s.boss) updateWarnings(s);
  fireGuns(s);
  updateShots(s);
  updateKegs(s);
  updateShells(s);
  updateParrots(s);
  updateHarpoons(s); // GUN-11's order
  updateBoarders(s);
  updateFlares(s);
  updateFoeShots(s);
  updateBombs(s);
  if (s.phase === 'storm') updateStorm(s);
  if (s.phase === 'boss') updateSquall(s);
  removeSunk(s);
  pickups(s);
  levelUps(s);
  const d = s.data;
  if (!sea) { // WHIRL-14, WHIRL-15: never the end of the run
    const r = arenaResult(s);
    if (r) endFight(s, r);
    if (!s.arena.over) return;
    if (!r && calmOver(s)) { leaveArena(s); return; } // WHIRL-20; else its loot's chests and level-ups show below
  } else if (s.ship.hull <= 0 && !s.god && !lastPlank(s)) { endRun(s, 'loss', 'sunk'); return; } // RUN-6 (even on the boss's last tick)
  if (s.bossSunk) { endRun(s, 'win', 'victory'); return; } // RUN-5
  // RUN-3, STORM-1, BOSS-1: the leg's sea phase ends at leg.durationSec.
  if (s.phase === 'waves' && s.legTick >= Math.round(legSec(d, s.leg) * tickHz(s))) {
    if (s.leg >= d.run.legs) meetBoss(s); else if (s.openSea) turnTide(s); else startStorm(s); // OSEA-3
  } else if (s.phase === 'storm' && Math.hypot(s.ship.x - s.storm.bx, s.ship.y - s.storm.by) <= d.storm.buoyRadiusPx) endLeg(s); // STORM-6
  if (s.openSea && sea && updateMarket(s)) s.toPort = true; // OSEA-8
  // CHEST-4: play pauses for a reveal (a level-up waits behind it); LVL-1: then the picker. A leg
  // that just ended at the buoy shows them first, then goes to port (PORT-1).
  if (s.reveals.length) s.mode = 'chest';
  else if (s.pendingLevels > 0) openPicker(s);
  else if (s.toPort) enterPort(s);
  else if (sea) updateTreasure(s); // TREA-1 to TREA-4
}

// A short fingerprint of the whole run state, for "same seed, same run" tests.
export function fingerprint(s) {
  let h = (s.tick ^ s.rng.sea.s ^ Math.imul(s.rng.loot.s, 3) ^ Math.imul(s.rng.tavern.s, 7)) >>> 0;
  const mix = v => { h = Math.imul(h ^ (Math.round(v * 1e6) | 0), 2654435761) >>> 0; h ^= h >>> 15; };
  const p = s.ship;
  for (const v of [p.x, p.y, p.vx, p.vy, p.heading, p.hull, p.level, p.xp, p.gold, p.sunk, s.budget, s.coverage, s.foes.n, s.shots.n, s.gems.n]) mix(v);
  const f = s.foes;
  for (let i = 0; i < f.n; i++) { mix(f.x[i]); mix(f.y[i]); mix(f.hp[i]); mix(f.timer[i]); mix(f.type[i]); mix(f.slowPct[i]); mix(f.slowLeft[i]); mix(f.pull[i]); mix(f.boarded[i]); }
  for (let i = 0; i < s.shots.n; i++) { mix(s.shots.x[i]); mix(s.shots.y[i]); }
  for (let i = 0; i < s.foeShots.n; i++) { mix(s.foeShots.x[i]); mix(s.foeShots.y[i]); }
  for (let i = 0; i < s.bombs.n; i++) { mix(s.bombs.x[i]); mix(s.bombs.y[i]); mix(s.bombs.age[i]); }
  for (let i = 0; i < s.gems.n; i++) { mix(s.gems.x[i]); mix(s.gems.val[i]); }
  for (let i = 0; i < s.coins.n; i++) mix(s.coins.x[i]);
  for (let i = 0; i < s.kegs.n; i++) { mix(s.kegs.x[i]); mix(s.kegs.age[i]); mix(s.kegs.chain[i]); }
  for (let i = 0; i < s.chests.n; i++) { mix(s.chests.x[i]); mix(s.chests.y[i]); }
  for (let i = 0; i < s.crates.n; i++) { mix(s.crates.x[i]); mix(s.crates.y[i]); }
  for (let i = 0; i < s.packs.n; i++) { mix(s.packs.x[i]); mix(s.packs.y[i]); }
  mix(s.crateCount); mix(s.coinBonus); mix(s.flareCount);
  for (let i = 0; i < s.harpoons.n; i++) { mix(s.harpoons.uid[i]); mix(s.harpoons.end[i]); mix(s.harpoons.nHit[i]); mix(s.harpoons.whip[i]); }
  for (let i = 0; i < s.boarders.n; i++) { mix(s.boarders.uid[i]); mix(s.boarders.left[i]); mix(s.boarders.hitAt[i]); }
  for (let i = 0; i < s.flares.n; i++) { mix(s.flares.x[i]); mix(s.flares.y[i]); mix(s.flares.out[i]); mix(s.flares.star[i]); }
  for (let i = 0; i < s.shells.n; i++) { mix(s.shells.tx[i]); mix(s.shells.age[i]); mix(s.shells.hop[i]); }
  for (let i = 0; i < s.parrots.n; i++) { mix(s.parrots.x[i]); mix(s.parrots.y[i]); }
  for (const w of s.weapons) { mix(w.from ? -1 : w.level); mix(w.fine || 0); }
  for (const g of s.guns) if (g.gatherSec || g.ramDamage || g.trailSec) { mix(g.timer); mix(g.gatherIn); mix(g.ramWait); }
  for (const c of s.crew) { mix(c.level); mix(c.fine || 0); }
  mix(s.rng.elite.s); mix(s.rng.rarity.s); mix(s.curses.length); mix(s.plankUsed ? 1 : 0); for (const id of s.curses) mix(id.length);
  mix(s.stowed ? 1 : 0);
  for (const v of [s.rerolls, s.banishes, s.pendingLevels, s.picker ? s.picker.id : 0, s.chestsOpened, s.reveals.length, s.known.length]) mix(v);
  for (const v of [s.leg, s.legTick, s.ports, s.goldEarned, s.storm ? s.storm.wall : 0, s.storm ? s.storm.bx : 0, s.mode.length]) mix(v);
  mixWhirl(s, mix); mixWager(s, mix);
  if (s.bounty) { mix(s.bounty.state.length); mix(s.bounty.at); mix(s.bounty.until); }
  mixBoss(s, mix);
  mixWild(s, mix); mixTreasure(s, mix); mixMarket(s, mix);
  if (s.shop) for (const o of s.shop.offers) mix(o ? o.id.length + o.kind.length * 31 : -1);
  if (s.tavern) {
    const t = s.tavern;
    for (const v of [t.plays, t.spins, s.tavernNet, t.high ? t.high.stake : -1, t.high ? t.high.num : -1, t.high ? t.high.at : -1, t.picker ? t.picker.cards.length : -1, t.kegs ? t.kegs.end : -1]) mix(v);
    if (t.bones) for (const v of [t.bones.stake, t.bones.bid ? t.bones.bid.count * 10 + t.bones.bid.face : 0, ...t.bones.dice.flat()]) mix(v);
  }
  return h.toString(16).padStart(8, '0');
}
