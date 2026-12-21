// Seeded bot runs through the real engine, to find stuck runs and to report
// screen coverage (CAP-2, CAP-7).
//   npm run simulate                 (default: 6 seeds × legs 1, 2 and 3)
//   node tools/simulate.js --seeds 20 --legs 1
// Two passes per seed and leg:
//   - "play": the autopilot sails until it sinks or the leg ends;
//   - "cover": the same seed with an unsinkable ship, so the whole leg's waves
//     and coverage are seen.
// A run is stuck (exit code 1) when it never ends, a number goes NaN, a pool
// overflows its size, the foe count passes the CAP-1 cap, or a level-up picker
// opens without its cards, or a chest reveal without its reward. The bot picks
// cards with its seeded rule and closes chest reveals at once (bot.js). Lulls that end
// above caps.lullTargetCoverage are balance flags (CAP-7), not failures.
import { DATA } from '../web/data/index.js';
import { createRun, step, running } from '../web/engine/sim.js';
import { botInput } from '../web/engine/bot.js';

const args = process.argv.slice(2);
const arg = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const nSeeds = Number(arg('seeds', 6));
const legs = String(arg('legs', '1,2,3')).split(',').map(Number);
const HZ = DATA.sim.tickHz;
const legTicks = Math.round(DATA.leg.durationSec * HZ);
const cycle = Math.round((DATA.wave.surgeSec + DATA.wave.lullSec) * HZ), surge = Math.round(DATA.wave.surgeSec * HZ);

function check(s) {
  const p = s.ship;
  if (s.mode === 'levelUp' && (!s.picker || s.picker.cards.length !== DATA.levelUp.cards)) return 'a level-up picker without its cards';
  if (s.mode === 'chest' && !s.reveals.length) return 'a chest reveal without its reward';
  for (const v of [p.x, p.y, p.vx, p.vy, p.hull, p.heading, p.xp]) if (!Number.isFinite(v)) return 'NaN in the ship';
  const f = s.foes;
  for (let i = 0; i < f.n; i++) if (!Number.isFinite(f.x[i]) || !Number.isFinite(f.y[i]) || Number.isNaN(f.hp[i])) return `NaN in foe ${i}`;
  for (const name of ['foes', 'shots', 'foeShots', 'gems', 'coins', 'packs', 'chests', 'kegs', 'shells', 'parrots']) if (s[name].n > s[name].cap) return `${name} pool overflow`;
  const normalCap = DATA.caps.maxAlive[s.leg - 1];
  // Elites and tuna may go past the cap (CAP-5); allow for those.
  const extras = (s.count.byType[DATA.waves.leg1.elite] || 0) + (s.count.byType.tuna || 0);
  if (DATA.caps.enabled && f.n > normalCap + extras) return `${f.n} foes alive, over the cap of ${normalCap}`;
  return null;
}

function runOne(seed, leg, god) {
  const s = createRun(DATA, { seed, leg, god });
  let maxCover = 0, sumCover = 0, atCap = 0, maxFoes = 0, err = null;
  const lullMisses = [];
  const limit = legTicks + 10;
  let calls = 0;
  while (running(s) && s.tick < limit && calls++ < limit * 4) {
    const t0 = s.tick;
    step(s, botInput(s));
    s.ev.n = 0;
    err = check(s);
    if (err) break;
    if (s.tick === t0) continue; // a pick or a closed reveal that opened the next one: no tick
    maxCover = Math.max(maxCover, s.coverage);
    sumCover += s.coverage;
    if (s.coverage >= DATA.caps.maxCoverage) atCap++;
    maxFoes = Math.max(maxFoes, s.foes.n);
    // CAP-7: coverage at the last tick of every lull.
    if (DATA.wave.lullsEnabled && s.legTick % cycle === 0 && s.coverage >= DATA.caps.lullTargetCoverage) {
      lullMisses.push(`${(s.legTick / HZ).toFixed(0)} s ${(100 * s.coverage).toFixed(0)}%`);
    }
  }
  if (!err && running(s)) err = `never ended (still at sea after ${s.tick} ticks)`;
  return { seed, leg, god, err, mode: s.mode, sec: s.legTick / HZ, level: s.ship.level, sunk: s.ship.sunk, gold: s.ship.gold,
    maxCover, meanCover: sumCover / Math.max(1, s.tick), atCapShare: atCap / Math.max(1, s.tick), maxFoes, lullMisses };
}

const pct = v => `${(100 * v).toFixed(1)}%`;
const t0 = Date.now();
let stuck = 0, flags = 0;
console.log(`Broadside bot simulation: ${nSeeds} seeds × legs ${legs.join(', ')}`);
for (const leg of legs) {
  console.log(`\nLeg ${leg}`);
  console.log('  seed  play: ending     time  lvl  sunk gold | cover (unsinkable): max   mean  at-cap  max foes  lull flags');
  for (let k = 0; k < nSeeds; k++) {
    const seed = 1000 + k * 7919;
    const play = runOne(seed, leg, false), cover = runOne(seed, leg, true);
    for (const r of [play, cover]) if (r.err) { stuck++; console.log(`  STUCK seed ${seed} leg ${leg}${r.god ? ' (unsinkable)' : ''}: ${r.err}`); }
    flags += cover.lullMisses.length;
    const ending = play.mode === 'over' ? 'sunk' : play.mode === 'legEnd' ? 'survived' : play.mode;
    console.log(`  ${String(seed).padStart(5)}  ${ending.padEnd(9)} ${play.sec.toFixed(0).padStart(5)} s ${String(play.level).padStart(4)} ${String(play.sunk).padStart(5)} ${String(play.gold).padStart(4)} |`
      + `                ${pct(cover.maxCover).padStart(6)} ${pct(cover.meanCover).padStart(6)} ${pct(cover.atCapShare).padStart(7)} ${String(cover.maxFoes).padStart(9)}  ${cover.lullMisses.join(', ') || '-'}`);
  }
}
console.log(`\n${stuck} stuck runs. ${flags} lull balance flags (CAP-7: coverage still at or above ${pct(DATA.caps.lullTargetCoverage)} as a lull ended; not a failure). ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
process.exit(stuck ? 1 : 0);
