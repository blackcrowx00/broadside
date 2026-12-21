// Petrel's playtest: many seeded bot runs through the real engine, measuring
// screen coverage (CAP-2) every tick, CAP-7 lull misses and stuck runs, and
// finding out why coverage goes past caps.maxCoverage.
//   npm run playtest                       (100 seeds × legs 1-3 × 3 setups)
//   node tools/playtest.js --seeds 20 --legs 1 --setups caps --json out.json
// Setups (copies of DATA; the data defaults are never changed):
//   caps    the data as it is
//   noCaps  caps.enabled off (CAP-6)
//   noLulls wave.lullsEnabled off (WAVE-7)
//   gate20, alive60  what-ifs for Skua: caps.maxCoverage 0.20, or caps.maxAlive × 0.6
//                    (coverage is still judged against the real 0.25)
// Each seed and leg runs a "play" pass (the bot sails until it sinks or the
// leg ends) and a "cover" pass (unsinkable, so the whole leg is seen).
// Seeds are 1000 + k × 7919, so the first 6 match `npm run simulate`.
// Stuck: an exception, NaN, a pool overflow, normal foes over the CAP-1 cap,
// a run that never ends, or the ship held still (it sails under 10 px in 1 s
// though the bot always steers at full strength).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { DATA } from '../web/data/index.js';
import { createRun, step, running } from '../web/engine/sim.js';
import { botInput } from '../web/engine/bot.js';

const HZ = DATA.sim.tickHz;
const SETUPS = {
  caps: d => d,
  noCaps: d => { d.caps.enabled = false; return d; },
  noLulls: d => { d.wave.lullsEnabled = false; return d; },
  // What-ifs for Skua (only with --setups): a lower spawn gate, or fewer foes alive.
  gate20: d => { d.caps.maxCoverage = 0.20; return d; },
  alive60: d => { d.caps.maxAlive = d.caps.maxAlive.map(n => Math.round(n * 0.6)); return d; },
};
const seedOf = k => 1000 + k * 7919;

// A copy of DATA with one switch changed. Functions don't exist in data, so a JSON copy is enough.
function dataFor(setup) { return SETUPS[setup](JSON.parse(JSON.stringify(DATA))); }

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

function runOne({ setup, seed, leg, god }) {
  const data = dataFor(setup);
  const exempt = new Set(Object.keys(data.foes).filter(t => data.foes[t].elite || data.foes[t].everySec));
  const cap = DATA.caps.maxCoverage, maxAlive = data.caps.maxAlive[leg - 1];
  const legTicks = Math.round(data.leg.durationSec * HZ);
  const cycle = Math.round((data.wave.surgeSec + data.wave.lullSec) * HZ);
  const s = createRun(data, { seed, leg, god });
  const r = { setup, seed, leg, god, err: null, maxCover: 0, maxAt: 0, sumCover: 0, ticks: 0, atCap: 0,
    longestAtCap: 0, episodes: [], lullMisses: [], maxFoes: 0, minMove1s: Infinity, minPath1s: Infinity, levelAt60: null, aliveCapTicks: 0, coverGateTicks: 0 };
  let streak = 0, ep = null, lastX = 0, lastY = 0, path = 0, px0 = 0, py0 = 0;
  try {
    let calls = 0;
    while (running(s) && s.tick < legTicks + 10 && calls++ < (legTicks + 10) * 4) {
      px0 = s.ship.x; py0 = s.ship.y;
      const t0 = s.tick;
      step(s, botInput(s));
      s.ev.n = 0;
      if (s.tick === t0) continue; // a pick that opened the next queued picker: no tick
      const p = s.ship, f = s.foes;
      path += Math.hypot(p.x - px0, p.y - py0);
      for (const v of [p.x, p.y, p.vx, p.vy, p.hull, p.heading, p.xp, s.coverage]) if (!Number.isFinite(v)) throw new Error('NaN in the ship or coverage');
      for (let i = 0; i < f.n; i++) if (!Number.isFinite(f.x[i]) || !Number.isFinite(f.y[i]) || Number.isNaN(f.hp[i])) throw new Error(`NaN in foe ${i}`);
      if (s.mode === 'levelUp' && (!s.picker || s.picker.cards.length !== data.levelUp.cards)) throw new Error('a level-up picker without its cards');
      if (s.mode === 'chest' && !s.reveals.length) throw new Error('a chest reveal without its reward');
      for (const name of ['foes', 'shots', 'foeShots', 'gems', 'coins', 'packs', 'chests', 'kegs', 'shells', 'parrots']) if (s[name].n > s[name].cap) throw new Error(`${name} pool overflow`);
      let exemptAlive = 0;
      for (let i = 0; i < f.n; i++) if (exempt.has(s.types[f.type[i]])) exemptAlive++;
      if (data.caps.enabled && f.n - exemptAlive > maxAlive) throw new Error(`${f.n - exemptAlive} normal foes alive, over the cap of ${maxAlive}`);
      if (s.tick % HZ === 0) { // FOE-2: a crowd never holds the ship still (the bot always steers at full strength)
        if (s.tick > HZ) { r.minPath1s = Math.min(r.minPath1s, path); r.minMove1s = Math.min(r.minMove1s, Math.hypot(p.x - lastX, p.y - lastY)); }
        lastX = p.x; lastY = p.y; path = 0;
      }
      if (s.legTick === 60 * HZ) r.levelAt60 = p.level;
      const c = s.coverage;
      // Which gate is shut this tick: CAP-1 (foe count) or CAP-3 (coverage).
      if (data.caps.enabled && f.n >= maxAlive) r.aliveCapTicks++; // elites and tuna count toward it (CAP-5)
      if (data.caps.enabled && c >= data.caps.maxCoverage) r.coverGateTicks++;
      r.ticks++; r.sumCover += c; r.maxFoes = Math.max(r.maxFoes, f.n);
      if (c > r.maxCover) { r.maxCover = c; r.maxAt = s.legTick / HZ; }
      // CAP-7: coverage at the last tick of every lull.
      if (data.wave.lullsEnabled && s.legTick % cycle === 0 && c >= data.caps.lullTargetCoverage) r.lullMisses.push({ t: s.legTick / HZ, c });
      // Time at or over the cap, and why: an episode starts when coverage reaches the cap.
      if (c >= cap) {
        r.atCap++; streak++; r.longestAtCap = Math.max(r.longestAtCap, streak);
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
          // Share that only elites and tuna (CAP-5, they ignore the caps) cover.
          ep.exemptShare = all ? (all - coverOf(s, i => !exempt.has(s.types[f.type[i]]))) / all : 0;
          ep.foesNearShip = 0; for (let i = 0; i < f.n; i++) if (Math.hypot(f.x[i] - p.x, f.y[i] - p.y) < 40) ep.foesNearShip++;
        }
      } else {
        streak = 0;
        if (ep) { ep.end = s.legTick / HZ; delete ep.uids; r.episodes.push(ep); ep = null; }
      }
    }
    if (ep) { ep.end = s.legTick / HZ; delete ep.uids; r.episodes.push(ep); }
    if (running(s)) throw new Error(`never ended (still at sea after ${s.tick} ticks)`);
    if (r.minPath1s < 10) throw new Error(`ship held still: it sailed ${r.minPath1s.toFixed(1)} px in 1 s`);
  } catch (e) { r.err = String(e.message || e); }
  r.mode = s.mode; r.sec = s.legTick / HZ; r.level = s.ship.level; r.sunk = s.ship.sunk;
  return r;
}

if (!isMainThread) {
  parentPort.on('message', job => parentPort.postMessage(job ? runOne(job) : null));
} else {
  const args = process.argv.slice(2);
  const arg = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
  const nSeeds = Number(arg('seeds', 100));
  const legs = String(arg('legs', '1,2,3')).split(',').map(Number);
  const setups = String(arg('setups', 'caps,noCaps,noLulls')).split(',');
  const passes = String(arg('passes', 'cover,play')).split(',');
  const jobs = [];
  for (const setup of setups) for (const leg of legs) for (let k = 0; k < nSeeds; k++) {
    // The play pass (stuck checks) for every setup; the cover pass sees every tick of the leg.
    if (passes.includes('cover')) jobs.push({ setup, seed: seedOf(k), leg, god: true });
    if (passes.includes('play')) jobs.push({ setup, seed: seedOf(k), leg, god: false });
  }
  const t0 = Date.now();
  const results = [];
  await new Promise(done => {
    let next = 0, live = 0;
    const nWorkers = Math.min(availableParallelism(), jobs.length);
    for (let w = 0; w < nWorkers; w++) {
      const worker = new Worker(new URL(import.meta.url));
      live++;
      const feed = () => worker.postMessage(next < jobs.length ? jobs[next++] : null);
      worker.on('message', res => {
        if (res) { results.push(res); if (results.length % 100 === 0) process.stderr.write(`${results.length}/${jobs.length}\n`); feed(); }
        else { worker.terminate(); if (--live === 0) done(); }
      });
      feed();
    }
  });
  if (arg('json')) writeFileSync(arg('json'), JSON.stringify(results));

  const pct = v => `${(100 * v).toFixed(1)}%`;
  const cap = DATA.caps.maxCoverage;
  console.log(`Broadside playtest: ${nSeeds} seeds × legs ${legs.join(', ')} × setups ${setups.join(', ')} (${jobs.length} runs, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  const stuck = results.filter(r => r.err);
  console.log(`\nStuck runs: ${stuck.length}`);
  for (const r of stuck) console.log(`  ${r.setup} seed ${r.seed} leg ${r.leg}${r.god ? ' (unsinkable)' : ''}: ${r.err}`);
  const slow = results.reduce((a, b) => (b.minPath1s < a.minPath1s ? b : a));
  console.log(`  Least sailing in any 1 s: ${slow.minPath1s.toFixed(1)} px (${slow.setup} seed ${slow.seed} leg ${slow.leg}${slow.god ? ', unsinkable' : ''}); full speed is ${DATA.ship.speedPxPerSec} px.`);
  for (const setup of setups) for (const god of [true, false]) {
    if (!results.some(r => r.setup === setup && r.god === god)) continue;
    console.log(`\n${setup}, ${god ? 'cover pass (unsinkable)' : 'play pass (until sunk)'}`);
    console.log('  leg  runs  worst cover (seed, time)    mean  runs>=cap  time>=cap  longest>=cap  episodes  lull misses (runs)  max foes  sunk/survived  lvl@1:00  lvl end  CAP-1 shut  CAP-3 shut  foes sunk');
    for (const leg of legs) {
      const rs = results.filter(r => r.setup === setup && r.god === god && r.leg === leg);
      if (!rs.length) continue;
      const w = rs.reduce((a, b) => (b.maxCover > a.maxCover ? b : a));
      const ticks = rs.reduce((a, r) => a + r.ticks, 0);
      const at = rs.reduce((a, r) => a + r.atCap, 0);
      const eps = rs.reduce((a, r) => a + r.episodes.length, 0);
      const misses = rs.reduce((a, r) => a + r.lullMisses.length, 0), missRuns = rs.filter(r => r.lullMisses.length).length;
      const lv = rs.filter(r => r.levelAt60 != null);
      const sunk = rs.filter(r => r.mode === 'over').length;
      console.log(`  ${String(leg).padStart(3)}  ${String(rs.length).padStart(4)}  ${pct(w.maxCover).padStart(6)} (${w.seed}, ${w.maxAt.toFixed(1)} s)`.padEnd(42)
        + `${pct(rs.reduce((a, r) => a + r.sumCover, 0) / ticks).padStart(5)}  ${String(rs.filter(r => r.atCap).length).padStart(9)}  ${pct(at / ticks).padStart(9)}  ${(Math.max(...rs.map(r => r.longestAtCap)) / HZ).toFixed(1).padStart(10)} s  ${String(eps).padStart(8)}`
        + `  ${String(misses).padStart(6)} (${missRuns})`.padEnd(20) + `  ${String(Math.max(...rs.map(r => r.maxFoes))).padStart(8)}  ${`${sunk}/${rs.length - sunk}`.padStart(13)}`
        + `  ${(lv.reduce((a, r) => a + r.levelAt60, 0) / Math.max(1, lv.length)).toFixed(1).padStart(8)}  ${(rs.reduce((a, r) => a + r.level, 0) / rs.length).toFixed(1).padStart(7)}`
        + `  ${pct(rs.reduce((a, r) => a + r.aliveCapTicks, 0) / ticks).padStart(10)}  ${pct(rs.reduce((a, r) => a + r.coverGateTicks, 0) / ticks).padStart(10)}  ${(rs.reduce((a, r) => a + r.sunk, 0) / rs.length).toFixed(0).padStart(9)}`);
    }
  }
  // Why coverage goes past the cap (caps on): the episodes' peaks.
  const eps = results.filter(r => r.setup === 'caps').flatMap(r => r.episodes.map(e => ({ ...e, seed: r.seed, leg: r.leg, god: r.god })));
  if (eps.length) {
    const mean = (k, xs = eps) => xs.reduce((a, e) => a + e[k], 0) / xs.length;
    const over = eps.filter(e => e.peak > cap + 0.02);
    console.log(`\nWhy coverage passes ${pct(cap)} (caps on, ${eps.length} episodes at or over the cap; ${over.length} peak more than 2 points over):`);
    console.log(`  episode length: mean ${(mean('end') - mean('start')).toFixed(1)} s; peak ${pct(mean('peak'))} mean, ${(mean('peakAt') - mean('start')).toFixed(1)} s after the cap is reached`);
    console.log(`  foes alive when the cap is reached: ${mean('aliveAtStart').toFixed(0)}, of them off the view: ${mean('offViewAtStart').toFixed(0)}`);
    console.log(`  at the peak: ${mean('inView').toFixed(0)} foes in view of ${mean('alive').toFixed(0)} alive; ${mean('foesNearShip').toFixed(1)} within 40 px of the ship`);
    console.log(`  share of the peak's covered cells covered only by foes that sailed in after the cap was reached: ${pct(mean('newShare'))} (episodes >2 pts over: ${over.length ? pct(mean('newShare', over)) : '-'})`);
    console.log(`  share covered only by elites and tuna (CAP-5): ${pct(mean('exemptShare'))} (episodes >2 pts over: ${over.length ? pct(mean('exemptShare', over)) : '-'})`);
    const top = [...eps].sort((a, b) => b.peak - a.peak).slice(0, 10);
    console.log('  worst 10 peaks: seed leg pass time  peak  in-view/alive  new-share exempt-share  length');
    for (const e of top) console.log(`    ${e.seed} ${e.leg} ${e.god ? 'cover' : 'play '} ${e.peakAt.toFixed(1).padStart(6)} s ${pct(e.peak).padStart(6)}  ${e.inView}/${e.alive}  ${pct(e.newShare).padStart(6)} ${pct(e.exemptShare).padStart(6)}  ${(e.end - e.start).toFixed(1)} s`);
  }
  const misses = results.filter(r => r.setup === 'caps').flatMap(r => r.lullMisses.map(m => ({ ...m, seed: r.seed, leg: r.leg, god: r.god })));
  console.log(`\nCAP-7 lull misses (caps on): ${misses.length}`);
  const byT = {}; for (const m of misses) { const k = `leg ${m.leg} ${m.god ? 'cover' : 'play'} ${m.t} s`; byT[k] = (byT[k] || 0) + 1; }
  for (const [k, n] of Object.entries(byT).sort()) console.log(`  ${k}: ${n}`);
  if (args.includes('--list-misses')) for (const m of misses) console.log(`    seed ${m.seed} leg ${m.leg} ${m.god ? 'cover' : 'play'} ${m.t} s ${pct(m.c)}`);
  process.exit(stuck.length ? 1 : 0);
}
