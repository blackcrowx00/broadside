// The stall test: how long can a ship that only stalls put off the end (BOSS-6)?
// A Frigate at its top level with every Shipyard rank, Carpenter and Salvager at level 5, meets the
// boss at full hull, never fires, always flees, and mends with whatever it can reach.
//   node tools/stall.js [--seeds 20]
// Every run must sink within 10 minutes of the boss coming, or the tool fails.
// It also prints an "untouched" run, in which no foe can hurt the ship at all, so
// only the squall can end it: the longest any fight with this ship can last.
import { fileURLToPath } from 'node:url';
import { DATA } from '../web/data/index.js';
import { createRun, step, bossAge, bossIndex } from '../web/engine/sim.js';

const LIMIT_SEC = 600;

// Away from the boss and every foe and shot near the ship, and toward a crate or pack when hurt.
function flee(s) {
  const p = s.ship, f = s.foes, fs = s.foeShots;
  let x = 0, y = 0;
  const from = (ox, oy, w, reach) => { const dx = p.x - ox, dy = p.y - oy, d = Math.hypot(dx, dy) || 1; if (d < reach) { x += dx / d * w * (1 - d / reach); y += dy / d * w * (1 - d / reach); } };
  const b = bossIndex(s);
  for (let i = 0; i < f.n; i++) from(f.x[i], f.y[i], i === b ? 6 : 1, i === b ? 400 : 90);
  for (let i = 0; i < fs.n; i++) from(fs.x[i], fs.y[i], 1, 50);
  if (p.hull < p.maxHull) {
    let best = null, bd = 250;
    for (const pool of [s.crates, s.packs]) for (let i = 0; i < pool.n; i++) { const d = Math.hypot(pool.x[i] - p.x, pool.y[i] - p.y); if (d < bd) { bd = d; best = [pool.x[i], pool.y[i]]; } }
    if (best) { x += (best[0] - p.x) / (bd || 1) * 1.5; y += (best[1] - p.y) / (bd || 1) * 1.5; }
  }
  const len = Math.hypot(x, y);
  return len > 1e-6 ? { mx: x / len, my: y / len } : { mx: 1, my: 0 };
}

export function runStall(data, { seed = 1000, untouched = false } = {}) {
  const lv = data.crew.maxLevel;
  const s = createRun(data, { seed, bossAge: 0, hull: 'frigate', hullLevel: data.hullLevels.costs.length,
    ranks: Object.fromEntries(Object.entries(data.meta.shipyard).map(([id, u]) => [id, u.maxRanks])),
    crew: [{ id: 'carpenter', level: lv }, { id: 'salvager', level: lv }] });
  s.weapons = []; s.guns = []; // it never fires
  if (untouched) s.stats.hitMult = 0;
  const hull = s.ship.maxHull;
  for (let calls = 0; s.mode !== 'over' && bossAge(s) < 2 * LIMIT_SEC * data.sim.tickHz && calls < 1e6; calls++) {
    const input = flee(s);
    if (s.mode === 'levelUp') input.cmd = 'skip'; // no other upgrades
    else if (s.mode === 'chest') input.cmd = 'closeChest';
    else if (s.mode === 'treasure') input.cmd = 'treasureLeave';
    step(s, input);
    if (untouched) s.stats.hitMult = 0; // a level-up works the stats out again
    s.ev.n = 0;
  }
  return { seed, ending: s.ending, maxHull: hull, bossSec: bossAge(s) / data.sim.tickHz };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--seeds'), n = i >= 0 ? Number(process.argv[i + 1]) : 20;
  let bad = 0;
  for (const untouched of [false, true]) {
    const rs = Array.from({ length: n }, (_, k) => runStall(DATA, { seed: 1000 + k * 7919, untouched })), secs = rs.map(r => r.bossSec);
    const late = rs.filter(r => r.ending !== 'sunk' || r.bossSec > LIMIT_SEC);
    bad += late.length;
    console.log(`Stall test, ${untouched ? 'untouched (no foe can hurt it)' : 'fleeing, never firing'}: ${n} seeds, ${rs[0].maxHull} hull; sank ${(secs.reduce((a, b) => a + b, 0) / n).toFixed(0)} s after the boss came on average, ${Math.min(...secs).toFixed(0)} to ${Math.max(...secs).toFixed(0)} s; past the squall's start (${DATA.boss.squallAfterSec} s): ${secs.filter(x => x > DATA.boss.squallAfterSec).length}; over ${LIMIT_SEC} s: ${late.length}`);
  }
  process.exit(bad ? 1 : 0);
}
