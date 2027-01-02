// Seeded bot runs through the real engine, to find stuck runs and to report
// how whole runs end and the screen coverage of each leg (CAP-2, CAP-7).
//   npm run simulate                 (default: 6 seeds, whole runs)
//   node tools/simulate.js --seeds 20 [--start 2] [--strength hard]   (the Open Sea on this strength only; otherwise on each, OSEA-20)
// Each seed plays a whole run (every leg, the Storm Fronts, the ports and the
// boss) twice:
//   - "play": the autopilot sails until Victory or it sinks;
//   - "cover": the same seed with an unsinkable ship, so every leg's waves and
//     coverage are seen (it ends when the bot sinks the boss).
// A run is stuck (exit code 1) when it never ends, ends any other way than
// Victory or sinking, a number goes NaN, a pool overflows its size, the foe
// count passes the CAP-1 cap, or a level-up picker opens without its cards, or
// a chest reveal without its reward, or the port without its offers. The bot
// picks cards with its seeded rule, closes chest reveals at once, sails for the
// Port Buoy, buys in port and fights the boss (bot.js). Lulls that end above
// caps.lullTargetCoverage are balance flags (CAP-7), not failures.
// Runs go to worker threads, one per core.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { DATA } from '../web/data/index.js';
import { createRun, step, running, results } from '../web/engine/sim.js';
import { voyageName } from '../web/engine/opensea.js';
import { botInput } from '../web/engine/bot.js';
import { createCave, caveStep, caveResults } from '../web/engine/cave.js';
import { caveBot } from '../web/engine/cavebot.js';

const HZ = DATA.sim.tickHz;
const cycle = Math.round((DATA.wave.surgeSec + DATA.wave.lullSec) * HZ);
// The longest a whole run may take before it counts as stuck: every leg, a
// generous storm, and a long boss fight (BOSS-6 makes it end).
const LEGS_LIMIT = (DATA.run.legs * (Math.max(...DATA.leg.durationSec) + 120) + 900) * HZ;
// The Open Sea: its three tides, six whirlpool fights and the last one (OSEA rules).
const SEA_LIMIT = (DATA.openSea.change.leg.durationSec.reduce((a, b) => a + b) + 6 * DATA.whirl.fightSec + 1200) * HZ;
const exempt = new Set([DATA.boss.id, 'spikyRock', ...Object.keys(DATA.foes).filter(t => DATA.foes[t].elite || DATA.foes[t].everySec || Object.values(DATA.foes).some(f => f.splitsInto === t))]);

function check(s) {
  const p = s.ship;
  if (s.mode === 'levelUp' && (!s.picker || s.picker.cards.length !== DATA.levelUp.cards)) return 'a level-up picker without its cards';
  if (s.mode === 'chest' && !s.reveals.length) return 'a chest reveal without its reward';
  if (s.mode === 'port' && (!s.shop || s.shop.offers.length !== DATA.shop.offers)) return 'a port without its offers';
  for (const v of [p.x, p.y, p.vx, p.vy, p.hull, p.heading, p.xp, p.gold]) if (!Number.isFinite(v)) return 'NaN in the ship';
  if (p.gold < 0) return 'gold below 0 (GOLD-3)';
  const f = s.foes;
  for (let i = 0; i < f.n; i++) if (!Number.isFinite(f.x[i]) || !Number.isFinite(f.y[i]) || Number.isNaN(f.hp[i])) return `NaN in foe ${i}`;
  for (const name of ['foes', 'shots', 'foeShots', 'gems', 'coins', 'packs', 'chests', 'kegs', 'shells', 'parrots', 'harpoons', 'boarders', 'flares']) if (s[name].n > s[name].cap) return `${name} pool overflow`;
  // GUN-15, GUN-16: no foe is on a hook or boarded without a hook or boarder of its own.
  let pulled = 0, boarded = 0;
  for (let i = 0; i < f.n; i++) { if (f.pull[i] > 0) pulled++; if (f.boarded[i]) boarded++; }
  if (pulled > s.harpoons.n || boarded > s.boarders.n) return `${pulled} foes hooked by ${s.harpoons.n} hooks, ${boarded} boarded by ${s.boarders.n} boarders`;
  // Elites, tuna and the boss may go past the cap (CAP-5, BOSS-5); leave them out.
  let normal = 0;
  for (let i = 0; i < f.n; i++) if (!exempt.has(s.types[f.type[i]])) normal++;
  const cap = DATA.caps.maxAlive[s.leg - 1];
  if (DATA.caps.enabled && normal > cap) return `${normal} foes alive, over the cap of ${cap}`;
  return null;
}

function runOne({ seed, god, start, openSea, strength }) {
  const s = createRun(DATA, { seed, god, leg: start, openSea, strength }), LIMIT = openSea ? SEA_LIMIT : LEGS_LIMIT;
  const legs = {};
  let err = null, calls = 0, bossAt = -1, portCalls = 0;
  const leg = () => (legs[s.leg] ||= { maxCover: 0, sumCover: 0, ticks: 0, maxFoes: 0, lullMisses: [], levelAtEnd: 0 });
  while (running(s) && s.tick < LIMIT && calls++ < LIMIT * 4) {
    const t0 = s.tick;
    if (s.mode === 'port' && ++portCalls > 1000) { err = 'stuck in port'; break; }
    step(s, botInput(s));
    s.ev.n = 0;
    err = check(s);
    if (err) break;
    if (s.tick === t0) continue; // a pick, a closed reveal or a port command: no tick
    const L = leg();
    L.maxCover = Math.max(L.maxCover, s.coverage);
    L.sumCover += s.coverage;
    L.ticks++;
    L.maxFoes = Math.max(L.maxFoes, s.foes.n);
    L.levelAtEnd = s.ship.level;
    if (s.phase === 'boss' && bossAt < 0) bossAt = s.tick;
    // CAP-7: coverage at the last tick of every lull (waves only).
    if (s.phase === 'waves' && DATA.wave.lullsEnabled && s.legTick % cycle === 0 && s.coverage >= DATA.caps.lullTargetCoverage) {
      L.lullMisses.push(`leg ${s.leg} ${(s.legTick / HZ).toFixed(0)} s ${(100 * s.coverage).toFixed(0)}%`);
    }
  }
  if (!err && running(s)) err = `never ended (still going after ${s.tick} ticks, leg ${s.leg}, ${s.mode}, ${s.phase})`;
  if (!err && s.ending !== 'victory' && s.ending !== 'sunk') err = `ended as "${s.ending}"`;
  const r = results(s);
  return { seed, god, openSea, strength: r.strength, lasted: r.lastedSec, err, ending: s.ending, leg: s.leg, sec: s.tick / HZ, level: s.ship.level, sunk: s.ship.sunk,
    gold: r.goldAtSea, doubloons: r.doubloons, ports: s.ports, bossSec: bossAt >= 0 ? (s.tick - bossAt) / HZ : null, legs };
}

if (!isMainThread) {
  parentPort.on('message', job => parentPort.postMessage(job ? runOne(job) : null));
} else {
  const args = process.argv.slice(2);
  const arg = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
  const nSeeds = Number(arg('seeds', 6));
  const start = Number(arg('start', 1));
  const strengths = Object.keys(DATA.openSea.strengths).filter(id => id === arg('strength', id));
  if (!strengths.length) throw new Error(`--strength: one of ${Object.keys(DATA.openSea.strengths).join(', ')}`);
  const jobs = [];
  for (let k = 0; k < nSeeds; k++) for (const god of [false, true]) jobs.push({ seed: 1000 + k * 7919, god, start });
  for (const strength of strengths) for (let k = 0; k < nSeeds; k++) for (const god of [false, true]) if (start === 1) jobs.push({ seed: 1000 + k * 7919, god, start, openSea: true, strength });
  const t0 = Date.now();
  const out = [];
  await new Promise(done => {
    let next = 0, live = 0;
    for (let w = 0; w < Math.min(availableParallelism(), jobs.length); w++) {
      const worker = new Worker(new URL(import.meta.url));
      live++;
      const feed = () => worker.postMessage(next < jobs.length ? jobs[next++] : null);
      worker.on('message', r => { if (r) { out.push(r); feed(); } else { worker.terminate(); if (--live === 0) done(); } });
      worker.on('error', e => { out.push({ err: String(e), seed: '?', god: false, legs: {} }); if (--live === 0) done(); });
      feed();
    }
  });
  const key = r => `${r.seed}:${r.god}`;
  const seas = out.filter(r => r.openSea).sort((a, b) => a.seed - b.seed);
  for (const r of seas) out.splice(out.indexOf(r), 1);
  const byKey = new Map(out.map(r => [key(r), r]));
  const pct = v => `${(100 * v).toFixed(1)}%`;
  const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  let stuck = 0, flags = 0;
  console.log(`Broadside bot simulation: ${nSeeds} seeds, whole runs from leg ${start} (${DATA.run.legs} legs, the Storm Fronts, the ports, ${DATA.boss.name})`);
  console.log('\n  seed  play: ending           time   lvl  sunk  gold  dbl  boss fight | cover (unsinkable): ending    boss fight  worst cover by leg     lull flags');
  for (let k = 0; k < nSeeds; k++) {
    const seed = 1000 + k * 7919, play = byKey.get(`${seed}:false`), cover = byKey.get(`${seed}:true`);
    for (const r of [play, cover]) if (!r || r.err) { stuck++; console.log(`  STUCK seed ${seed}${r && r.god ? ' (unsinkable)' : ''}: ${r ? r.err : 'no result'}`); }
    if (!play || !cover) continue;
    const ending = r => (r.ending === 'victory' ? 'Victory' : `sunk, leg ${r.leg}`);
    const legCover = Object.keys(cover.legs).map(l => `${l}: ${pct(cover.legs[l].maxCover)}`).join(', ');
    const misses = Object.values(cover.legs).flatMap(L => L.lullMisses);
    flags += misses.length;
    console.log(`  ${String(seed).padStart(5)}  ${ending(play).padEnd(14)} ${fmt(play.sec).padStart(7)} ${String(play.level).padStart(5)} ${String(play.sunk).padStart(5)} ${String(play.gold).padStart(5)} ${String(play.doubloons).padStart(4)} ${(play.bossSec == null ? '-' : `${play.bossSec.toFixed(0)} s`).padStart(10)} |`
      + `                     ${ending(cover).padEnd(9)} ${(cover.bossSec == null ? '-' : `${cover.bossSec.toFixed(0)} s`).padStart(10)}  ${legCover.padEnd(22)} ${misses.length ? misses.join('; ') : '-'}`);
  }
  const plays = out.filter(r => !r.god && !r.err), wins = plays.filter(r => r.ending === 'victory').length;
  const covers = out.filter(r => r.god && !r.err), coverWins = covers.filter(r => r.ending === 'victory').length;
  console.log(`\nHow runs end: play ${wins} Victory, ${plays.length - wins} sunk (${plays.map(r => r.ending === 'victory' ? 'V' : r.leg).join(' ')}); unsinkable ${coverWins} of ${covers.length} sank the boss.`);
  console.log(`${stuck} stuck runs. ${flags} lull balance flags (CAP-7: coverage still at or above ${pct(DATA.caps.lullTargetCoverage)} as a lull ended; not a failure). ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
  for (const id of seas.length ? strengths : []) {
    const here = seas.filter(r => r.strength === id), missing = nSeeds * 2 - here.length; let bad = missing; stuck += missing;
    for (const r of here) if (r.err) { bad++; stuck++; console.log(`  STUCK ${voyageName(DATA, id)} seed ${r.seed}${r.god ? ' (unsinkable)' : ''}: ${r.err}`); }
    const of = god => here.filter(r => !r.err && r.god === god), won = l => l.filter(r => r.ending === 'victory').length;
    console.log(`${voyageName(DATA, id)}: play ${won(of(false))} of ${of(false).length} won (${of(false).map(r => `${r.ending === 'victory' ? 'V ' : ''}${fmt(r.lasted)} lvl ${r.level} ${r.doubloons} dbl`).join(' · ')}); unsinkable ${won(of(true))} of ${of(true).length} sank the boss; ${bad} stuck.`);
  }
  // The cave (CAVE rules): every trip must end within 25 minutes of play.
  let lost = 0, trips = 0;
  const outs = [];
  for (const gun of Object.keys(DATA.cave.guns)) for (let k = 0; k < nSeeds * 2; k++) {
    const seed = 1000 + k * 7919, s = createCave(DATA, { seed, gun });
    while (s.mode === 'walk' && s.tick < 1500 * HZ) { caveStep(s, caveBot(s)); s.ev.length = 0; }
    trips++;
    if (s.mode === 'walk' || !Number.isFinite(s.me.x + s.me.y + s.me.hp)) { lost++; console.log(`  STUCK cave seed ${seed} (${gun}): level ${s.level} after ${(s.tick / HZ).toFixed(0)} s`); } else outs.push(caveResults(s));
  }
  console.log(`The cave: ${outs.filter(r => r.ending === 'out').length} of ${trips} trips came out with the treasure; ${lost} stuck.`);
  process.exit(stuck + lost ? 1 : 0);
}
