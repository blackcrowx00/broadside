// Petrel's playtest: many seeded bot runs through the real engine, measuring
// screen coverage (CAP-2) every tick, CAP-7 lull misses and stuck runs, and
// finding out why coverage goes past caps.maxCoverage.
//   npm run playtest                       (100 seeds × 3 setups, whole runs)
//   node tools/playtest.js --seeds 20 --legs 1 --setups caps --json out.json
// Every run is a whole run: all legs, the Storm Fronts, the ports and the boss.
// --legs picks which legs the tables report; --start starts runs on a later leg.
// Setups (copies of DATA; the data defaults are never changed):
//   caps    the data as it is
//   noCaps  caps.enabled off (CAP-6)
//   noLulls wave.lullsEnabled off (WAVE-7)
//   gate20, alive60  what-ifs for Skua: caps.maxCoverage 0.20, or caps.maxAlive × 0.6
//                    (coverage is still judged against the real 0.25)
// Each seed runs a "play" pass (the bot sails until Victory or it sinks) and a
// "cover" pass (unsinkable, so every leg is seen; it ends when the boss sinks).
// Seeds are 1000 + k × 7919, so the first 6 match `npm run simulate`.
// --patch '{"xp":{"first":4}}' merges a what-if into every setup's copy of the
// data (objects merge key by key; arrays and numbers replace), for balance work.
// A key that isn't in the data stops the tool, so a typo can't pass for a result.
// --bot recipe sails with the recipe bot (tools/recipe-bot.js), which goes for one
// evolution; without it (or --bot plain) the plain bot of web/engine/bot.js sails.
// --ranks '{"hullPlanks":3}' or --ranks max gives every run Shipyard ranks (META-5);
// without it the bot sails with 0 ranks, so the numbers compare with earlier passes.
// --hull brigantine (or any other) sails that hull (HULL-3); without it the bot sails the Sloop.
// --level 5 sails it at that ship level (SHIP-1); without it, level 0.
// --evolved stormParrot (a list works; all = every one) gives each run that evolution from
// the start, next to the usual Deck Cannons and with its recipe's crew member at level 1,
// and prints how long the boss lasted for each.
// Stuck: an exception, NaN, a pool overflow, normal foes over the CAP-1 cap,
// a run that never ends or ends any other way than Victory or sinking, or the
// ship held still (it sails under 10 px in 1 s though the bot always steers at
// full strength; out at sea only: in an arena it may wait for an attack to land).
// The boss (play pass): fights that reach the squall (BOSS-6), and for each sinking there the hull
// 2 s before and the biggest loss in any 0.5 s. tools/stall.js is the stall test.
// Runaway builds (play pass): the longest time at sea without losing hull, and
// what the ship carried, so a build that stops taking damage shows up.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { DATA } from '../web/data/index.js';
import { createRun, step, running, results, xpToNext, legSec, EV } from '../web/engine/sim.js';
import { botInput } from '../web/engine/bot.js';
import { createRecipeBot } from './recipe-bot.js';
import { cleanRanks } from '../web/engine/shipyard.js';

const HZ = DATA.sim.tickHz;
const SETUPS = {
  caps: d => d,
  noCaps: d => { d.caps.enabled = false; return d; },
  noLulls: d => { d.wave.lullsEnabled = false; return d; },
  // What-ifs for Skua (only with --setups): a lower spawn gate, or fewer foes alive.
  gate20: d => { d.caps.maxCoverage = 0.20; return d; },
  alive60: d => { d.caps.maxAlive = d.caps.maxAlive.map(n => Math.round(n * 0.6)); return d; },
};
const BOTS = ['plain', 'recipe'];
const seedOf = k => 1000 + k * 7919;

// A copy of DATA with one switch changed. Functions don't exist in data, so a JSON copy is enough.
function merge(d, p, at = '') {
  for (const [k, v] of Object.entries(p)) {
    if (!Object.hasOwn(d, k)) throw new Error(`--patch: no key called ${at}${k} in the data`);
    if (v && typeof v === 'object' && !Array.isArray(v) && d[k] && typeof d[k] === 'object') merge(d[k], v, `${at}${k}.`); else d[k] = v;
  }
  return d;
}
function dataFor(setup, patch) { return SETUPS[setup](merge(JSON.parse(JSON.stringify(DATA)), patch || {})); }

// CAP-2 coverage of the reference view around the ship, for the foes that `keep(i)` says.
function coverOf(s, keep) {
  const d = s.data, f = s.foes, cols = s.cols, rows = s.rows, cell = d.coverage.cellPx;
  const left = s.ship.x - d.view.refW / 2, top = s.ship.y - d.view.refH / 2;
  const seen = new Uint8Array(cols * rows);
  let n = 0;
  for (let k = 0; k < f.n; k++) {
    if (!keep(k)) continue;
    const fx = f.x[k], fy = f.y[k], cr = f.cr[k], rr = cr * cr;
    const i0 = Math.max(0, Math.floor((fx - cr - left) / cell)), i1 = Math.min(cols - 1, Math.floor((fx + cr - left) / cell));
    const j0 = Math.max(0, Math.floor((fy - cr - top) / cell)), j1 = Math.min(rows - 1, Math.floor((fy + cr - top) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = left + (i + 0.5) * cell - fx, dy = top + (j + 0.5) * cell - fy;
      if (dx * dx + dy * dy <= rr && !seen[j * cols + i]) { seen[j * cols + i] = 1; n++; }
    }
  }
  return n / (cols * rows);
}
// Foe k's cover circle reaches into the reference view.
function inView(s, k) {
  const d = s.data, f = s.foes, cr = f.cr[k];
  return Math.abs(f.x[k] - s.ship.x) < d.view.refW / 2 + cr && Math.abs(f.y[k] - s.ship.y) < d.view.refH / 2 + cr;
}

// A sinking at the boss, from the last leg's hull after each tick (the boss came at `from`): the hull
// 2 s before the end, and the most hull lost in any 0.5 s of the fight, the last hit counted in full (the drop from one tick to another at most 0.5 s later).
function sinkingOf(hulls, from, maxHull) {
  const end = hulls.length - 1, half = Math.round(HZ / 2);
  let worst = 0;
  for (let i = Math.max(0, from); i < end; i++) for (let j = i + 1; j <= Math.min(end, i + half); j++) worst = Math.max(worst, hulls[i] - hulls[j]);
  return { hull2s: hulls[Math.max(0, end - 2 * HZ)], maxHull, worstHalfSec: worst };
}

function newLeg() {
  return { maxCover: 0, maxAt: 0, sumCover: 0, ticks: 0, atCap: 0, longestAtCap: 0, episodes: [], lullMisses: [], maxFoes: 0,
    minMove1s: Infinity, minPath1s: Infinity, aliveCapTicks: 0, coverGateTicks: 0, level: 0, sunk: 0, endedHere: false,
    hurt: 0, mended: 0, seaTicks: 0, calm: 0, longestCalm: 0, longestCalmAt: 0 };
}

// A ship that starts with an evolution: it and the usual start weapon (unless that is what evolved), and its crew member.
function evolvedStart(id) {
  const r = DATA.evo.recipes.find(x => x.becomes === id);
  if (!r) return {};
  const first = DATA.run.startWeapon;
  return { weapons: [{ id, from: r.weapon }, ...(r.weapon === first ? [] : [{ id: first, level: 1 }])], crew: [{ id: r.crew, level: 1 }] };
}

function runOne({ setup, seed, god, start, patch, ranks, hull, hullLevel, evolved, bot }) {
  const data = dataFor(setup, patch);
  const exempt = new Set([data.boss.id, 'spikyRock', ...Object.keys(data.foes).filter(t => data.foes[t].elite || data.foes[t].everySec || Object.values(data.foes).some(f => f.splitsInto === t))]);
  const cap = DATA.caps.maxCoverage;
  // The longest a whole run may take: every leg, a generous storm, a long boss fight (BOSS-6 makes it end).
  const limit = (data.run.legs * (Math.max(...data.leg.durationSec) + 120) + 900) * HZ;
  const cycle = Math.round((data.wave.surgeSec + data.wave.lullSec) * HZ);
  const s = createRun(data, { seed, god, leg: start, ranks, hull, hullLevel, ...evolvedStart(evolved) });
  const recipeBot = bot === 'recipe' ? createRecipeBot() : null, inputOf = recipeBot ? recipeBot.input : botInput;
  const eliteNames = Object.keys(data.foes).filter(t => data.foes[t].elite), eliteTypes = eliteNames.map(t => s.typeIndex[t]);
  const elitesCome = () => eliteNames.reduce((a, t) => a + (s.count.byType[t] || 0), 0);
  const r = { evolved, bot, target: null, loot: {}, evos: [], setup, seed, god, start, err: null, legs: {}, levelAt60: null, levelEndLeg1: null, levelEndLeg2: null, levelAtBoss: null, bossSec: null, xpAt: {},
    goldFirstPort: null, buildAtBoss: null, calmToEnd: 0, sank: null };
  const hulls = []; // the hull after each tick of the last leg
  const buildOf = () => [...s.weapons.map(w => (w.from ? w.id : `${w.id}:${w.level}`)), ...s.crew.map(c => `${c.id}:${c.level}`)];
  // Every XP the ship has collected (XP-4, XP-5): the levels it has gained plus its progress.
  const xpTotal = () => { let t = s.ship.xp; for (let L = 1; L < s.ship.level; L++) t += xpToNext(data, L); return t; };
  let streak = 0, ep = null, lastX = 0, lastY = 0, path = 0, px0 = 0, py0 = 0, secTicks = 0, bossAt = -1, portCalls = 0, curLeg = 0;
  const closeEp = L => { if (ep) { ep.end = s.legTick / HZ; delete ep.uids; L.episodes.push(ep); ep = null; } };
  try {
    let calls = 0;
    while (running(s) && s.tick < limit && calls++ < limit * 4) {
      px0 = s.ship.x; py0 = s.ship.y;
      const t0 = s.tick, hull0 = s.ship.hull, max0 = s.ship.maxHull;
      if (s.mode === 'port' && ++portCalls > 1000) throw new Error('stuck in port');
      const come0 = elitesCome(), opened0 = s.chestsOpened;
      step(s, inputOf(s));
      // Elites that came, elites the ship sank (not the storm) and chests opened, by leg.
      const loot = (r.loot[s.leg] ||= { come: 0, sunk: 0, chests: 0 });
      loot.come += elitesCome() - come0; loot.chests += s.chestsOpened - opened0;
      for (let i = 0; i < s.ev.n; i++) if (s.ev.type[i] === EV.SINK && eliteTypes.includes(s.ev.k[i])) loot.sunk++;
      s.ev.n = 0;
      for (const w of s.weapons) if (w.from && w.id !== evolved && !r.evos.some(e => e.id === w.id)) r.evos.push({ id: w.id, leg: s.leg, sec: s.legTick / HZ });
      if (s.mode === 'levelUp' && (!s.picker || s.picker.cards.length !== data.levelUp.cards)) throw new Error('a level-up picker without its cards');
      if (s.mode === 'chest' && !s.reveals.length) throw new Error('a chest reveal without its reward');
      if (s.mode === 'port' && (!s.shop || s.shop.offers.length !== data.shop.offers)) throw new Error('a port without its offers');
      if (s.tick === t0) continue; // a pick, a closed reveal or a port command: no tick
      if (s.leg !== curLeg) { // a new leg: a fresh record, and the 1 s sailing window starts again
        if (r.legs[curLeg]) closeEp(r.legs[curLeg]);
        curLeg = s.leg; r.legs[curLeg] = newLeg(); streak = 0; secTicks = 0; path = 0; lastX = s.ship.x; lastY = s.ship.y;
      }
      const L = r.legs[curLeg], maxAlive = data.caps.maxAlive[s.leg - 1];
      const p = s.ship, f = s.foes;
      if (s.phase === 'boss' && bossAt < 0) { bossAt = s.tick; r.levelAtBoss = p.level; r.xpAt.boss = xpTotal(); r.buildAtBoss = buildOf(); }
      if (s.leg === data.run.legs) hulls.push(p.hull);
      if (s.mode === 'port' && r.goldFirstPort == null) r.goldFirstPort = { earned: s.goldEarned, onHand: p.gold };
      // Hull lost and mended at sea, per tick (a new leg's first tick and a max-hull change don't count).
      if (s.mode !== 'port' && s.ship.maxHull === max0 && s.tick === t0 + 1) {
        const dh = p.hull - hull0;
        if (dh < 0) L.hurt -= dh; else L.mended += dh;
        L.seaTicks++;
        // Time at sea without losing hull (runaway builds).
        if (dh < 0) { L.calm = 0; r.calmToEnd = 0; } else { L.calm++; r.calmToEnd++; if (L.calm > L.longestCalm) { L.longestCalm = L.calm; L.longestCalmAt = s.legTick / HZ; } }
      }
      path += Math.hypot(p.x - px0, p.y - py0);
      for (const v of [p.x, p.y, p.vx, p.vy, p.hull, p.heading, p.xp, p.gold, s.coverage]) if (!Number.isFinite(v)) throw new Error('NaN in the ship or coverage');
      if (p.gold < 0) throw new Error('gold below 0 (GOLD-3)');
      for (let i = 0; i < f.n; i++) if (!Number.isFinite(f.x[i]) || !Number.isFinite(f.y[i]) || Number.isNaN(f.hp[i])) throw new Error(`NaN in foe ${i}`);
      for (const name of ['foes', 'shots', 'foeShots', 'gems', 'coins', 'packs', 'chests', 'kegs', 'shells', 'parrots', 'harpoons', 'boarders', 'flares']) if (s[name].n > s[name].cap) throw new Error(`${name} pool overflow`);
      let exemptAlive = 0;
      for (let i = 0; i < f.n; i++) if (exempt.has(s.types[f.type[i]])) exemptAlive++;
      if (data.caps.enabled && f.n - exemptAlive > maxAlive) throw new Error(`${f.n - exemptAlive} normal foes alive, over the cap of ${maxAlive}`);
      if (s.arena || s.boss) { secTicks = 0; path = 0; lastX = p.x; lastY = p.y; } // no crowd in an arena, and the bot may wait there on purpose (or must: BOSS-8)
      else if (++secTicks % HZ === 0) { // FOE-2: a crowd never holds the ship still (the bot always steers at full strength)
        if (secTicks > HZ) { L.minPath1s = Math.min(L.minPath1s, path); L.minMove1s = Math.min(L.minMove1s, Math.hypot(p.x - lastX, p.y - lastY)); }
        lastX = p.x; lastY = p.y; path = 0;
      }
      if (s.leg === 1 && s.legTick === 60 * HZ) { r.levelAt60 = p.level; r.xpAt[60] = xpTotal(); }
      if (s.leg === 1 && s.legTick === Math.round(legSec(data, s.leg) * HZ)) { r.levelEndLeg1 = p.level; r.xpAt.leg1 = xpTotal(); }
      if (s.leg === 2 && s.legTick === Math.round(legSec(data, s.leg) * HZ)) { r.levelEndLeg2 = p.level; r.xpAt.leg2 = xpTotal(); }
      L.level = p.level; L.sunk = p.sunk;
      const c = s.coverage;
      // Which gate is shut this tick: CAP-1 (foe count) or CAP-3 (coverage).
      if (data.caps.enabled && f.n >= maxAlive) L.aliveCapTicks++; // elites and tuna count toward it (CAP-5)
      if (data.caps.enabled && c >= data.caps.maxCoverage) L.coverGateTicks++;
      L.ticks++; L.sumCover += c; L.maxFoes = Math.max(L.maxFoes, f.n);
      if (c > L.maxCover) { L.maxCover = c; L.maxAt = s.legTick / HZ; }
      // CAP-7: coverage at the last tick of every lull (waves only).
      if (s.phase === 'waves' && data.wave.lullsEnabled && s.legTick % cycle === 0 && c >= data.caps.lullTargetCoverage) L.lullMisses.push({ t: s.legTick / HZ, c });
      // Time at or over the cap, and why: an episode starts when coverage reaches the cap.
      if (c >= cap) {
        L.atCap++; streak++; L.longestAtCap = Math.max(L.longestAtCap, streak);
        if (!ep) {
          const uids = new Set();
          for (let i = 0; i < f.n; i++) if (inView(s, i)) uids.add(f.uid[i]);
          let offView = 0; for (let i = 0; i < f.n; i++) if (!inView(s, i)) offView++;
          ep = { start: s.legTick / HZ, uids, offViewAtStart: offView, aliveAtStart: f.n, peak: 0 };
        }
        if (c > ep.peak) {
          const all = coverOf(s, () => true);
          ep.peak = c; ep.peakAt = s.legTick / HZ; ep.alive = f.n;
          ep.inView = 0; for (let i = 0; i < f.n; i++) if (inView(s, i)) ep.inView++;
          // Share of the covered cells that only foes new to the view since the cap was reached cover.
          ep.newShare = all ? (all - coverOf(s, i => ep.uids.has(f.uid[i]))) / all : 0;
          // Share that only elites, tuna and the boss (CAP-5, BOSS-5: they ignore the caps) cover.
          ep.exemptShare = all ? (all - coverOf(s, i => !exempt.has(s.types[f.type[i]]))) / all : 0;
          ep.foesNearShip = 0; for (let i = 0; i < f.n; i++) if (Math.hypot(f.x[i] - p.x, f.y[i] - p.y) < 40) ep.foesNearShip++;
        }
      } else {
        streak = 0;
        closeEp(L);
      }
    }
    if (r.legs[curLeg]) { closeEp(r.legs[curLeg]); r.legs[curLeg].endedHere = true; }
    if (running(s)) throw new Error(`never ended (still going after ${s.tick} ticks, leg ${s.leg}, ${s.mode}, ${s.phase})`);
    if (s.ending !== 'victory' && s.ending !== 'sunk') throw new Error(`ended as "${s.ending}"`);
    for (const [l, L] of Object.entries(r.legs)) if (L.minPath1s < 10) throw new Error(`ship held still on leg ${l}: it sailed ${L.minPath1s.toFixed(1)} px in 1 s`);
  } catch (e) { r.err = String(e.message || e); }
  if (recipeBot && recipeBot.target) r.target = recipeBot.target.becomes;
  r.mode = s.mode; r.ending = s.ending; r.leg = s.leg; r.sec = s.tick / HZ; r.level = s.ship.level; r.sunk = s.ship.sunk;
  r.phase = s.phase; r.endLegSec = s.legTick / HZ; r.build = buildOf(); r.calmToEnd /= HZ;
  r.bossSec = bossAt >= 0 ? (s.tick - bossAt) / HZ : null;
  if (s.ending === 'sunk' && s.phase === 'boss') r.sank = sinkingOf(hulls, hulls.length - 1 - (s.tick - bossAt), s.ship.maxHull);
  const res = results(s);
  r.gold = res.goldAtSea; r.doubloons = res.doubloons;
  const dmgAll = res.damage.reduce((a, x) => a + x.total, 0);
  r.damage = res.damage.map(x => ({ id: x.id, share: dmgAll ? x.total / dmgAll : 0 }));
  return r;
}

if (!isMainThread) {
  parentPort.on('message', job => parentPort.postMessage(job ? runOne(job) : null));
} else {
  const args = process.argv.slice(2);
  const arg = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
  const nSeeds = Number(arg('seeds', 100));
  const patch = arg('patch') ? JSON.parse(arg('patch')) : null;
  const PATCHED = merge(JSON.parse(JSON.stringify(DATA)), patch || {}); // stops here on an unknown key
  const bot = arg('bot', 'plain');
  if (!BOTS.includes(bot)) throw new Error(`--bot: no bot called ${bot} (${BOTS.join(', ')})`);
  const ranks = !arg('ranks') ? {} : arg('ranks') === 'max'
    ? Object.fromEntries(Object.entries(DATA.meta.shipyard).map(([id, u]) => [id, u.maxRanks])) : cleanRanks(DATA, JSON.parse(arg('ranks')));
  for (const id in ranks) if (!Object.hasOwn(DATA.meta.shipyard, id)) throw new Error(`--ranks: no upgrade called ${id}`);
  const hull = arg('hull', 'sloop');
  const hullLevel = Number(arg('level', 0));
  if (!(Number.isInteger(hullLevel) && hullLevel >= 0 && hullLevel <= DATA.hullLevels.costs.length)) throw new Error(`--level: 0 to ${DATA.hullLevels.costs.length}`);
  if (!Object.hasOwn(DATA.hulls, hull)) throw new Error(`--hull: no hull called ${hull} (${Object.keys(DATA.hulls).join(', ')})`);
  const legs = String(arg('legs', '1,2,3')).split(',').map(Number);
  const setups = String(arg('setups', 'caps,noCaps,noLulls')).split(',');
  const passes = String(arg('passes', 'cover,play')).split(',');
  const start = Number(arg('start', 1));
  const evo = arg('evolved', ''), evolvedList = evo === 'all' ? DATA.evo.recipes.map(x => x.becomes) : evo ? evo.split(',') : [''];
  for (const id of evolvedList) if (id && !DATA.evo[id]) throw new Error(`--evolved: no evolution called ${id}`);
  const jobs = [];
  for (const evolved of evolvedList) for (const setup of setups) for (let k = 0; k < nSeeds; k++) {
    // The play pass (stuck checks, how runs end) for every setup; the cover pass sees every tick of every leg.
    if (passes.includes('cover')) jobs.push({ setup, seed: seedOf(k), god: true, start, patch, ranks, hull, hullLevel, evolved, bot });
    if (passes.includes('play')) jobs.push({ setup, seed: seedOf(k), god: false, start, patch, ranks, hull, hullLevel, evolved, bot });
  }
  const t0 = Date.now();
  const runs = [];
  await new Promise(done => {
    let next = 0, live = 0;
    const nWorkers = Math.min(availableParallelism(), jobs.length);
    for (let w = 0; w < nWorkers; w++) {
      const worker = new Worker(new URL(import.meta.url));
      live++;
      const feed = () => worker.postMessage(next < jobs.length ? jobs[next++] : null);
      worker.on('message', res => {
        if (res) { runs.push(res); if (runs.length % 20 === 0) process.stderr.write(`${runs.length}/${jobs.length}\n`); feed(); }
        else { worker.terminate(); if (--live === 0) done(); }
      });
      feed();
    }
  });
  if (arg('json')) writeFileSync(arg('json'), JSON.stringify(runs));

  const pct = v => `${(100 * v).toFixed(1)}%`;
  const mean = xs => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const cap = DATA.caps.maxCoverage;
  // One record per run and leg it reached, for the per-leg tables.
  const legRecs = runs.flatMap(r => Object.entries(r.legs).map(([l, L]) => ({ ...L, leg: Number(l), setup: r.setup, seed: r.seed, god: r.god })));
  console.log(`Broadside playtest: ${nSeeds} seeds × setups ${setups.join(', ')}, whole runs from leg ${start} (${jobs.length} runs, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  console.log(`  Bot: ${bot}; hull: ${DATA.hulls[hull].name}`);
  if (Object.keys(ranks).length) console.log(`  Shipyard ranks: ${JSON.stringify(ranks)}`);
  if (patch) console.log(`  what-if patch: ${JSON.stringify(patch)}`);
  const stuck = runs.filter(r => r.err);
  // Runs that started evolved: how long the boss lasted, for each evolution.
  if (evo) {
    console.log('\nStarted already evolved (play pass: wins / sunk on leg 1, 2, 3; boss fight in wins, mean, lowest to highest | unsinkable: boss fight; the evolution\'s share of the damage)');
    const span = xs => (xs.length ? `${mean(xs).toFixed(0)} s (${Math.min(...xs).toFixed(0)} to ${Math.max(...xs).toFixed(0)}, ${xs.length})` : '-');
    for (const id of evolvedList) {
      const of = god => runs.filter(r => r.evolved === id && r.god === god && !r.err), play = of(false), won = play.filter(r => r.ending === 'victory');
      const share = of(true).map(r => (r.damage.find(d => d.id === id) || { share: 0 }).share);
      console.log(`  ${id.padEnd(16)} ${won.length} / ${[1, 2, 3].map(l => play.filter(r => r.ending === 'sunk' && r.leg === l).length).join(', ')} of ${play.length}; ${span(won.map(r => r.bossSec))} | ${span(of(true).filter(r => r.ending === 'victory').map(r => r.bossSec))}; ${pct(mean(share))}`);
    }
  }
  console.log(`\nStuck runs: ${stuck.length}`);
  for (const r of stuck) console.log(`  ${r.setup} seed ${r.seed}${r.god ? ' (unsinkable)' : ''}: ${r.err}`);
  const slow = legRecs.reduce((a, b) => (b.minPath1s < a.minPath1s ? b : a));
  console.log(`  Least sailing in any 1 s: ${slow.minPath1s.toFixed(1)} px (${slow.setup} seed ${slow.seed} leg ${slow.leg}${slow.god ? ', unsinkable' : ''}); full speed is ${DATA.hulls[hull].speedPxPerSec} px.`);

  // How whole runs end.
  console.log('\nHow runs end (setup, pass: Victory / sunk on leg 1, 2, 3; level at 1:00 and at the end of leg 1; boss fight length; gold earned at sea and doubloons)');
  for (const setup of setups) for (const god of [false, true]) {
    const rs = runs.filter(r => r.setup === setup && r.god === god && !r.err);
    if (!rs.length) continue;
    const wins = rs.filter(r => r.ending === 'victory'), byLeg = l => rs.filter(r => r.ending === 'sunk' && r.leg === l).length;
    const fights = rs.filter(r => r.bossSec != null).map(r => r.bossSec), won = wins.map(r => r.bossSec);
    const at60 = rs.filter(r => r.levelAt60 != null).map(r => r.levelAt60), end1 = rs.filter(r => r.levelEndLeg1 != null).map(r => r.levelEndLeg1);
    const end2 = rs.filter(r => r.levelEndLeg2 != null).map(r => r.levelEndLeg2), atBoss = rs.filter(r => r.levelAtBoss != null).map(r => r.levelAtBoss);
    console.log(`  ${setup}, ${god ? 'cover (unsinkable)' : 'play'}: ${wins.length} Victory / sunk ${Array.from({ length: DATA.run.legs }, (_, i) => byLeg(i + 1)).join(', ')} of ${rs.length}`
      + `; level ${mean(at60).toFixed(1)} at 1:00, ${end1.length ? mean(end1).toFixed(1) : '-'} at the end of leg 1 (${end1.length} runs)`
      + `, ${end2.length ? mean(end2).toFixed(1) : '-'} at the end of leg 2 (${end2.length}), ${atBoss.length ? mean(atBoss).toFixed(1) : '-'} at the boss (${atBoss.length})`
      + `; boss fight ${fights.length ? `${mean(fights).toFixed(0)} s mean, ${Math.min(...fights).toFixed(0)} to ${Math.max(...fights).toFixed(0)} s (${fights.length} fights${won.length ? `, wins ${mean(won).toFixed(0)} s mean` : ''})` : '-'}`
      + `; gold ${mean(rs.map(r => r.gold)).toFixed(0)}, doubloons ${mean(rs.map(r => r.doubloons)).toFixed(0)} mean`);
  }

  for (const setup of setups) for (const god of [true, false]) {
    if (!legRecs.some(r => r.setup === setup && r.god === god)) continue;
    console.log(`\n${setup}, ${god ? 'cover pass (unsinkable)' : 'play pass (until Victory or sunk)'}`);
    console.log('  leg  runs  worst cover (seed, time)    mean  runs>=cap  time>=cap  longest>=cap  episodes  lull misses (runs)  max foes  sunk/survived  lvl end  CAP-1 shut  CAP-3 shut  foes sunk  hull lost/mended a min');
    for (const leg of legs) {
      const rs = legRecs.filter(r => r.setup === setup && r.god === god && r.leg === leg);
      if (!rs.length) continue;
      const w = rs.reduce((a, b) => (b.maxCover > a.maxCover ? b : a));
      const ticks = rs.reduce((a, r) => a + r.ticks, 0);
      const at = rs.reduce((a, r) => a + r.atCap, 0);
      const eps = rs.reduce((a, r) => a + r.episodes.length, 0);
      const misses = rs.reduce((a, r) => a + r.lullMisses.length, 0), missRuns = rs.filter(r => r.lullMisses.length).length;
      const sunk = rs.filter(r => r.endedHere && runs.find(x => x.setup === r.setup && x.seed === r.seed && x.god === r.god).ending === 'sunk').length;
      console.log(`  ${String(leg).padStart(3)}  ${String(rs.length).padStart(4)}  ${pct(w.maxCover).padStart(6)} (${w.seed}, ${w.maxAt.toFixed(1)} s)`.padEnd(42)
        + `${pct(rs.reduce((a, r) => a + r.sumCover, 0) / ticks).padStart(5)}  ${String(rs.filter(r => r.atCap).length).padStart(9)}  ${pct(at / ticks).padStart(9)}  ${(Math.max(...rs.map(r => r.longestAtCap)) / HZ).toFixed(1).padStart(10)} s  ${String(eps).padStart(8)}`
        + `  ${String(misses).padStart(6)} (${missRuns})`.padEnd(20) + `  ${String(Math.max(...rs.map(r => r.maxFoes))).padStart(8)}  ${`${sunk}/${rs.length - sunk}`.padStart(13)}`
        + `  ${mean(rs.map(r => r.level)).toFixed(1).padStart(7)}`
        + `  ${pct(rs.reduce((a, r) => a + r.aliveCapTicks, 0) / ticks).padStart(10)}  ${pct(rs.reduce((a, r) => a + r.coverGateTicks, 0) / ticks).padStart(10)}  ${mean(rs.map(r => r.sunk)).toFixed(0).padStart(9)}`
        + (god ? '' : `  ${(rs.reduce((a, r) => a + r.hurt, 0) / ticks * HZ * 60).toFixed(0).padStart(5)} / ${(rs.reduce((a, r) => a + r.mended, 0) / ticks * HZ * 60).toFixed(0)}`));
    }
  }
  // Why coverage goes past the cap (caps on): the episodes' peaks.
  const eps = legRecs.filter(r => r.setup === 'caps' && legs.includes(r.leg)).flatMap(r => r.episodes.map(e => ({ ...e, seed: r.seed, leg: r.leg, god: r.god })));
  if (eps.length) {
    const m = (k, xs = eps) => xs.reduce((a, e) => a + e[k], 0) / xs.length;
    const over = eps.filter(e => e.peak > cap + 0.02);
    console.log(`\nWhy coverage passes ${pct(cap)} (caps on, ${eps.length} episodes at or over the cap; ${over.length} peak more than 2 points over):`);
    console.log(`  episode length: mean ${(m('end') - m('start')).toFixed(1)} s; peak ${pct(m('peak'))} mean, ${(m('peakAt') - m('start')).toFixed(1)} s after the cap is reached`);
    console.log(`  foes alive when the cap is reached: ${m('aliveAtStart').toFixed(0)}, of them off the view: ${m('offViewAtStart').toFixed(0)}`);
    console.log(`  at the peak: ${m('inView').toFixed(0)} foes in view of ${m('alive').toFixed(0)} alive; ${m('foesNearShip').toFixed(1)} within 40 px of the ship`);
    console.log(`  share of the peak's covered cells covered only by foes that sailed in after the cap was reached: ${pct(m('newShare'))} (episodes >2 pts over: ${over.length ? pct(m('newShare', over)) : '-'})`);
    console.log(`  share covered only by elites, tuna and the boss (CAP-5, BOSS-5): ${pct(m('exemptShare'))} (episodes >2 pts over: ${over.length ? pct(m('exemptShare', over)) : '-'})`);
    const top = [...eps].sort((a, b) => b.peak - a.peak).slice(0, 10);
    console.log('  worst 10 peaks: seed leg pass time  peak  in-view/alive  new-share exempt-share  length');
    for (const e of top) console.log(`    ${e.seed} ${e.leg} ${e.god ? 'cover' : 'play '} ${e.peakAt.toFixed(1).padStart(6)} s ${pct(e.peak).padStart(6)}  ${e.inView}/${e.alive}  ${pct(e.newShare).padStart(6)} ${pct(e.exemptShare).padStart(6)}  ${(e.end - e.start).toFixed(1)} s`);
  }
  const misses = legRecs.filter(r => r.setup === 'caps' && legs.includes(r.leg)).flatMap(r => r.lullMisses.map(x => ({ ...x, seed: r.seed, leg: r.leg, god: r.god })));
  console.log(`\nCAP-7 lull misses (caps on): ${misses.length}`);
  const byT = {}; for (const x of misses) { const k = `leg ${x.leg} ${x.god ? 'cover' : 'play'} ${x.t} s`; byT[k] = (byT[k] || 0) + 1; }
  for (const [k, n] of Object.entries(byT).sort()) console.log(`  ${k}: ${n}`);
  if (args.includes('--list-misses')) for (const x of misses) console.log(`    seed ${x.seed} leg ${x.leg} ${x.god ? 'cover' : 'play'} ${x.t} s ${pct(x.c)}`);
  // Where the play pass sank (leg and phase), first-port gold, and runaway builds.
  for (const setup of setups) {
    const rs = runs.filter(r => r.setup === setup && !r.god && !r.err);
    if (!rs.length) continue;
    const sunk = rs.filter(r => r.ending === 'sunk');
    const where = {}; for (const r of sunk) { const k = `leg ${r.leg} ${r.phase}`; where[k] = (where[k] || 0) + 1; }
    console.log(`\n${setup}, play pass: where the bot sank: ${Object.entries(where).sort().map(([k, n]) => `${k} ${n}`).join(', ') || 'never'}`);
    // The squall (BOSS-6), and how suddenly the ship sinks at the boss (BOSS-13).
    const fights = rs.filter(r => r.bossSec != null), long = fights.filter(r => r.bossSec > PATCHED.boss.squallAfterSec);
    console.log(`  boss fights past ${PATCHED.boss.squallAfterSec} s (the squall): ${long.length} of ${fights.length}${long.length ? `: ${long.map(r => `${r.ending === 'victory' ? 'won' : 'sank'} at ${r.bossSec.toFixed(0)} s (seed ${r.seed})`).join(', ')}` : ''}`);
    const ends = rs.filter(r => r.sank);
    if (ends.length) {
      const h = ends.map(r => r.sank.hull2s), top = ends.reduce((a, r) => (r.sank.hull2s > a.sank.hull2s ? r : a)), big = ends.reduce((a, r) => (r.sank.worstHalfSec > a.sank.worstHalfSec ? r : a));
      console.log(`  sinkings at the boss: ${ends.length}; hull 2 s before: ${mean(h).toFixed(0)} mean, ${top.sank.hull2s.toFixed(0)} of ${top.sank.maxHull} highest (seed ${top.seed}); biggest loss in any 0.5 s: ${mean(ends.map(r => r.sank.worstHalfSec)).toFixed(0)} mean, ${big.sank.worstHalfSec.toFixed(0)} highest (seed ${big.seed})`);
      for (const r of ends) console.log(`    seed ${r.seed}: sank at ${r.bossSec.toFixed(0)} s; hull 2 s before ${r.sank.hull2s.toFixed(0)} of ${r.sank.maxHull}; biggest loss in 0.5 s ${r.sank.worstHalfSec.toFixed(0)}`);
    } else console.log('  sinkings at the boss: none');
    const fp = rs.filter(r => r.goldFirstPort).map(r => r.goldFirstPort);
    if (fp.length) console.log(`  gold at the first port: earned ${mean(fp.map(x => x.earned)).toFixed(0)} mean (${Math.min(...fp.map(x => x.earned))} to ${Math.max(...fp.map(x => x.earned))}), on hand ${mean(fp.map(x => x.onHand)).toFixed(0)} mean (${fp.length} runs)`);
    const dbl = rs.map(r => r.doubloons).sort((a, b) => a - b);
    console.log(`  doubloons a run: mean ${mean(dbl).toFixed(0)}, median ${dbl[dbl.length >> 1]}, ${dbl[0]} to ${dbl.at(-1)}; wins ${mean(rs.filter(r => r.ending === 'victory').map(r => r.doubloons)).toFixed(0)}, losses ${mean(sunk.map(r => r.doubloons)).toFixed(0)}`);
    // Runaway builds: the longest spell at sea without losing hull, by leg, and runs untouched to the end.
    for (const leg of legs) {
      const ls = rs.filter(r => r.legs[leg]).map(r => ({ seed: r.seed, calm: r.legs[leg].longestCalm / HZ, at: r.legs[leg].longestCalmAt }));
      if (!ls.length) continue;
      const w = ls.reduce((a, b) => (b.calm > a.calm ? b : a)), sorted = ls.map(x => x.calm).sort((a, b) => a - b);
      console.log(`  leg ${leg}: longest spell without losing hull ${w.calm.toFixed(1)} s (seed ${w.seed}, ending at ${w.at.toFixed(0)} s), median ${sorted[sorted.length >> 1].toFixed(1)} s, ${ls.filter(x => x.calm >= 60).length} of ${ls.length} runs had a minute or more`);
    }
    const wins = rs.filter(r => r.ending === 'victory');
    const tail = [...wins].sort((a, b) => b.calmToEnd - a.calmToEnd).slice(0, 5);
    console.log(`  wins: no hull lost in the last ${tail.map(r => `${r.calmToEnd.toFixed(0)} s (seed ${r.seed})`).join(', ')}`);
    // Each weapon over whole runs: how often it was aboard at the end, those runs' wins, and its share of their damage
    // (an evolution counts for its base weapon too).
    const base = Object.fromEntries(DATA.evo.recipes.map(r => [r.becomes, r.weapon]));
    console.log('  over whole runs, by weapon carried at the end: runs, wins, share of the damage (mean, lowest to highest), mean level');
    for (const id of Object.keys(DATA.weapons).filter(k => DATA.weapons[k].kind)) {
      const own = r => r.build.map(x => x.split(':')).find(([w]) => w === id || base[w] === id);
      const xs = rs.filter(own);
      if (!xs.length) { console.log(`    ${id.padEnd(16)}    0`); continue; }
      const share = xs.map(r => r.damage.filter(d => d.id === id || base[d.id] === id).reduce((a, d) => a + d.share, 0)), won = xs.filter(r => r.ending === 'victory').length;
      console.log(`    ${id.padEnd(16)} ${String(xs.length).padStart(4)} ${String(won).padStart(4)} (${(100 * won / xs.length).toFixed(0)}%)  ${pct(mean(share)).padStart(6)} (${pct(Math.min(...share))} to ${pct(Math.max(...share))})  level ${mean(xs.map(r => Number(own(r)[1] || DATA.weapons.maxLevel))).toFixed(1)}`);
    }
    // Evolutions reached in play (not the ones a run started with).
    const evs = rs.flatMap(r => r.evos), by = {};
    for (const e of evs) by[e.id] = (by[e.id] || 0) + 1;
    console.log(`  evolved something: ${rs.filter(r => r.evos.length).length} of ${rs.length} runs, ${evs.length} evolutions (on leg 2: ${evs.filter(e => e.leg === 2).length}, leg 3: ${evs.filter(e => e.leg === 3).length}): ${Object.entries(by).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}`);
    // EVO-1: ready means the weapon at evo.weaponLevel or higher (as patched) and the crew member aboard.
    const need = PATCHED.evo.weaponLevel, levelIn = (r, id) => { const b = r.build.find(x => x.startsWith(`${id}:`)); return b ? Number(b.split(':')[1]) : 0; };
    const readyAtEnd = (r, x) => levelIn(r, x.weapon) >= need && levelIn(r, x.crew) > 0;
    const ready = rs.filter(r => PATCHED.evo.recipes.some(x => readyAtEnd(r, x))).length;
    console.log(`  ended with a recipe ready (weapon at level ${need} or higher) but no chest for it: ${ready}; ended with any weapon at level ${need} or higher: ${rs.filter(r => Object.keys(DATA.weapons).some(id => levelIn(r, id) >= need)).length}`);
    const wonOf = xs => { const n = xs.filter(r => r.ending === 'victory').length; return `${n} of ${xs.length} won${xs.length ? ` (${(100 * n / xs.length).toFixed(0)}%)` : ''}`; };
    console.log(`  runs that evolved something: ${wonOf(rs.filter(r => r.evos.length))}; runs that didn't: ${wonOf(rs.filter(r => !r.evos.length))}; of those, the ones that reached the boss: ${wonOf(rs.filter(r => !r.evos.length && r.bossSec != null))}`);
    console.log('  elites come / sunk by the ship, chests opened, all runs together (and a run that reached the leg):');
    for (const leg of legs) {
      const xs = rs.map(r => r.loot[leg]).filter(Boolean), sum = k => xs.reduce((a, x) => a + x[k], 0), per = k => (sum(k) / xs.length).toFixed(2);
      if (xs.length) console.log(`    leg ${leg}: ${sum('come')} / ${sum('sunk')}, ${sum('chests')} chests (${per('come')} / ${per('sunk')}, ${per('chests')}; ${xs.length} runs)`);
    }
    if (bot === 'recipe') {
      console.log('  by target: runs, evolved it, ended with it ready but not evolved, wins');
      for (const x of [...PATCHED.evo.recipes, null]) {
        const xs = rs.filter(r => r.target === (x && x.becomes));
        if (!xs.length) continue;
        const got = x ? xs.filter(r => r.evos.some(e => e.id === x.becomes)) : [];
        console.log(`    ${(x ? x.becomes : 'no target').padEnd(16)} ${String(xs.length).padStart(4)}  ${String(got.length).padStart(4)}  ${String(x ? xs.filter(r => readyAtEnd(r, x)).length : 0).padStart(4)}  ${wonOf(xs)}; evolved it: ${wonOf(got)}`);
      }
    } else {
      console.log('  by evolution (the plain bot has no target): runs that evolved it, wins');
      for (const x of PATCHED.evo.recipes) {
        const xs = rs.filter(r => r.evos.some(e => e.id === x.becomes));
        if (xs.length) console.log(`    ${x.becomes.padEnd(16)} ${wonOf(xs)}`);
      }
    }
    // Win rate and boss fight by what the ship carried at the boss (weapons and evolutions; crew).
    const has = {}; for (const r of rs.filter(r => r.buildAtBoss)) for (const it of new Set(r.buildAtBoss.map(x => x.split(':')[0]))) (has[it] ||= []).push(r);
    console.log('  at the boss, by item carried: runs, wins, boss fight mean (wins), top damage share mean');
    for (const [it, xs] of Object.entries(has).sort((a, b) => b[1].length - a[1].length)) {
      const ws = xs.filter(r => r.ending === 'victory');
      const share = xs.map(r => (r.damage.find(d => d.id === it) || { share: 0 }).share);
      console.log(`    ${it.padEnd(16)} ${String(xs.length).padStart(4)} ${String(ws.length).padStart(4)}  ${ws.length ? mean(ws.map(r => r.bossSec)).toFixed(0).padStart(4) : '   -'} s  ${pct(mean(share)).padStart(6)} of damage`);
    }
    const top = rs.flatMap(r => r.damage.map(d => ({ ...d, seed: r.seed }))).sort((a, b) => b.share - a.share)[0];
    if (top) console.log(`  biggest damage share in one run: ${top.id} ${pct(top.share)} (seed ${top.seed})`);
  }
  process.exit(stuck.length ? 1 : 0);
}
