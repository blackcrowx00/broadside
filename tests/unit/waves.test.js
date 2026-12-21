// WAVE and CAP rules: where and how fast foes spawn, surges and lulls, elites, screen limits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, spawnFoe, ringPoint, coverageNow, rateNow, mixNow, inLull } from '../../web/engine/sim.js';
import { run, ticks, near } from './helpers.js';

const HZ = DATA.sim.tickHz, W1 = DATA.waves.leg1;
const sec = s => s.legTick / HZ;
const noGuns = s => { s.guns[0].timer = 1e12; };
// A wave run: the ship can't sink and doesn't shoot, so foes pile up as spawned.
function waveRun(patch, opts = {}) {
  const s = run(d => { d.waves.leg1.elitesAtSec = []; d.foes.tuna.everySec = 1e9; if (patch) patch(d); }, { waves: true, god: true, ...opts });
  noGuns(s);
  return s;
}
const toSec = (s, t) => { while (sec(s) < t - 1e-9) step(s, { mx: 0, my: 0 }); };

test('WAVE-1 foes spawn at a random point on the edge of the reference view grown by spawn.ringMarginPx', () => {
  const s = waveRun(d => { d.foes.raider.speedPxPerSec = 0; });
  toSec(s, 10);
  const hw = DATA.view.refW / 2 + DATA.spawn.ringMarginPx, hh = DATA.view.refH / 2 + DATA.spawn.ringMarginPx;
  assert.ok(s.foes.n > 5);
  const sides = new Set();
  for (let i = 0; i < s.foes.n; i++) {
    const dx = Math.abs(s.foes.x[i]), dy = Math.abs(s.foes.y[i]);
    assert.ok((near(dx, hw, 1.5) && dy <= hh + 1.5) || (near(dy, hh, 1.5) && dx <= hw + 1.5), 'on the ring');
    sides.add(near(dx, hw, 1.5) ? (s.foes.x[i] > 0 ? 'E' : 'W') : (s.foes.y[i] > 0 ? 'S' : 'N'));
  }
  assert.ok(sides.size >= 3, 'from more than one side');
  // The points come from the sea stream.
  const a = run(), b = run();
  rand3(a.rng.loot);
  assert.deepEqual(ringPoint(a), ringPoint(b));
});
function rand3(r) { r.s = (r.s + 12345) >>> 0; }

test('WAVE-2 each minute has a spawn rate and a weighted mix; each spawn picks its type by weight', () => {
  const s = waveRun(d => { d.wave.lullsEnabled = false; });
  assert.equal(rateNow(s), W1.ratePerMin[0]);
  assert.deepEqual(mixNow(s), W1.mixPerMin[0]);
  toSec(s, 60);
  assert.deepEqual(Object.keys(s.count.byType), ['raider'], 'minute 0: raiders only');
  toSec(s, 120);
  assert.equal(rateNow(s), W1.ratePerMin[2]);
  for (const k of Object.keys(s.count.byType)) assert.ok(k in W1.mixPerMin[1] || k in W1.mixPerMin[0], k);
  assert.ok(s.count.byType.shark > 0, 'sharks by weight in minute 1');
  s.legTick = 4 * 60 * HZ + 10;
  assert.deepEqual(mixNow(s), W1.mixPerMin[4]);
});

test('WAVE-3 the spawn budget grows by rate ÷ sim.tickHz each tick and one spawn is due per whole 1', () => {
  const s = waveRun(d => { d.wave.lullsEnabled = false; d.caps.enabled = false; });
  toSec(s, 60);
  assert.ok(Math.abs(s.count.spawned - W1.ratePerMin[0] * 60) <= 1, `${s.count.spawned} spawns`);
  assert.ok(s.budget >= 0 && s.budget < 1);
});

test('WAVE-4 each leg repeats a surge of wave.surgeSec then a lull of wave.lullSec, starting with a surge', () => {
  const s = waveRun(d => { d.caps.enabled = false; });
  assert.equal(inLull(s), false);
  toSec(s, DATA.wave.surgeSec - 1);
  assert.equal(inLull(s), false);
  const inSurge = s.count.spawned;
  toSec(s, DATA.wave.surgeSec + 1);
  assert.equal(inLull(s), true);
  toSec(s, DATA.wave.surgeSec + DATA.wave.lullSec + 1);
  assert.equal(inLull(s), false, 'next surge');
  assert.ok(inSurge >= 60, `${inSurge} in the surge`);
});

test('WAVE-5 in a lull the rate is × wave.lullRateMult, and an elite due in a lull waits for the next surge', () => {
  const surge = DATA.wave.surgeSec, lull = DATA.wave.lullSec;
  const s = waveRun(d => { d.caps.enabled = false; d.waves.leg1.elitesAtSec = [surge + 5]; });
  toSec(s, surge);
  const a = s.count.spawned;
  toSec(s, surge + 2);
  assert.ok(near(rateNow(s), W1.ratePerMin[0] * DATA.wave.lullRateMult));
  toSec(s, surge + lull - 0.1);
  const lullSpawns = s.count.spawned - a;
  assert.ok(Math.abs(lullSpawns - W1.ratePerMin[0] * DATA.wave.lullRateMult * lull) <= 1, `${lullSpawns} in the lull`);
  assert.equal(s.count.byType.seaSerpent || 0, 0, 'the elite waits');
  toSec(s, surge + lull);
  assert.equal(s.count.byType.seaSerpent, 1, 'and comes as the surge begins');
});

test('WAVE-6 elites spawn at the leg times in waves.leg1.elitesAtSec, one at each, on the spawn ring', () => {
  const s = waveRun(d => { d.waves.leg1.elitesAtSec = [130, 190]; d.caps.maxAlive = [0, 0, 0]; });
  toSec(s, 130 - 0.5);
  assert.equal(s.count.byType.seaSerpent || 0, 0);
  toSec(s, 130);
  assert.equal(s.count.byType.seaSerpent, 1);
  toSec(s, 190);
  assert.equal(s.count.byType.seaSerpent, 2);
  assert.equal(s.count.spawned, 2);
});

test('WAVE-7 wave.lullsEnabled turns surges and lulls off', () => {
  const s = waveRun(d => { d.wave.lullsEnabled = false; });
  toSec(s, DATA.wave.surgeSec + 5);
  assert.equal(inLull(s), false);
  assert.equal(rateNow(s), W1.ratePerMin[0]);
});

test('WAVE-8 (and RUN-4) legs 2 and 3 reuse leg 1\'s table × leg.rateMult and add that leg\'s newcomer weights', () => {
  for (const leg of [2, 3]) {
    const s = waveRun(d => { d.wave.lullsEnabled = false; d.caps.enabled = false; }, { leg });
    assert.ok(near(rateNow(s), W1.ratePerMin[0] * DATA.leg.rateMult[leg - 1]));
    const mix = mixNow(s);
    for (const [k, w] of Object.entries(DATA.waves.newcomers[leg - 1])) assert.equal(mix[k], (W1.mixPerMin[0][k] || 0) + w);
    assert.equal(mix.raider, W1.mixPerMin[0].raider);
    toSec(s, 120); // two minutes: leg 3's whale is a rare newcomer (weight 1)
    for (const k of Object.keys(DATA.waves.newcomers[leg - 1])) assert.ok(s.count.byType[k] > 0, `leg ${leg} spawns ${k}`);
  }
});

test('WAVE-9 a foe type never spawns before its firstLeg', () => {
  const s = waveRun(d => { d.wave.lullsEnabled = false; d.caps.enabled = false; for (const m of d.waves.leg1.mixPerMin) Object.assign(m, { squid: 50, whale: 50 }); });
  toSec(s, 30);
  assert.equal(s.count.byType.squid || 0, 0);
  assert.equal(s.count.byType.whale || 0, 0);
  assert.ok(s.count.byType.raider > 0);
});

test('CAP-1 at most caps.maxAlive foes for the current leg are alive at once', () => {
  const s = waveRun(d => { d.caps.maxAlive = [5, 7, 9]; d.waves.leg1.ratePerMin = [50, 50, 50, 50, 50]; });
  for (let k = 0; k < 20 * HZ; k++) { step(s, { mx: 0, my: 0 }); assert.ok(s.foes.n <= 5); }
  assert.equal(s.foes.n, 5);
  const t = waveRun(d => { d.caps.maxAlive = [5, 7, 9]; d.waves.leg1.ratePerMin = [50, 50, 50, 50, 50]; }, { leg: 3 });
  toSec(t, 10);
  assert.equal(t.foes.n, 9);
});

test('CAP-2 coverage = covered cells (centre within a cover radius, edge included) ÷ all cells of the reference view', () => {
  const s = run();
  const cell = DATA.coverage.cellPx, cols = DATA.view.refW / cell, rows = DATA.view.refH / cell;
  assert.equal(cols * rows, 2376);
  assert.equal(coverageNow(s), 0);
  const brute = foesAt => {
    let c = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const cx = -DATA.view.refW / 2 + (i + 0.5) * cell, cy = -DATA.view.refH / 2 + (j + 0.5) * cell;
      if (foesAt.some(([x, y, r]) => (cx - x) ** 2 + (cy - y) ** 2 <= r * r)) c++;
    }
    return c / (cols * rows);
  };
  const cr = DATA.foes.crab.coverRadiusPx;
  // A crab whose cover edge lands exactly on cell centres.
  spawnFoe(s, 'crab', 2.5, -80 + cr);
  assert.equal(coverageNow(s), brute([[2.5, -80 + cr, cr]]));
  // A second crab on the same spot covers nothing new.
  spawnFoe(s, 'crab', 2.5, -80 + cr);
  assert.equal(coverageNow(s), brute([[2.5, -80 + cr, cr]]));
  spawnFoe(s, 'whale', 100, 30);
  assert.equal(coverageNow(s), brute([[2.5, -80 + cr, cr], [100, 30, DATA.foes.whale.coverRadiusPx]]));
  // Off the view: no cover.
  spawnFoe(s, 'whale', 400, 0);
  assert.equal(coverageNow(s), brute([[2.5, -80 + cr, cr], [100, 30, DATA.foes.whale.coverRadiusPx]]));
});

test('CAP-3 while coverage is at or above caps.maxCoverage, no normal spawn happens', () => {
  const s = waveRun(d => { d.caps.maxCoverage = 0; });
  toSec(s, 20);
  assert.equal(s.count.spawned, 0, 'coverage 0 is at the cap 0');
  const t = waveRun(d => { d.foes.whale.coverRadiusPx = 120; d.foes.whale.speedPxPerSec = 0; });
  spawnFoe(t, 'whale', 0, 0);
  assert.ok(coverageNow(t) >= DATA.caps.maxCoverage);
  toSec(t, 20);
  assert.equal(t.count.spawned, 1, 'only the whale this test placed');
  assert.ok(t.count.skipped > 0);
});

test('CAP-4 a spawn due while a cap is hit is skipped, not saved for later', () => {
  const s = waveRun(d => { d.caps.maxAlive = [0, 0, 0]; d.wave.lullsEnabled = false; });
  toSec(s, 20);
  assert.ok(s.count.skipped >= 29);
  assert.ok(s.budget < 1);
  s.data.caps.maxAlive = [200, 200, 200];
  step(s, { mx: 0, my: 0 });
  assert.ok(s.count.spawned <= 1, 'no burst of saved-up spawns');
});

test('CAP-5 elites and tuna ignore the caps but count toward them', () => {
  const s = waveRun(d => { d.caps.maxAlive = [1, 1, 1]; d.waves.leg1.elitesAtSec = [0.1]; d.foes.tuna.everySec = 2; d.wave.lullsEnabled = false; });
  toSec(s, 2);
  assert.equal(s.count.byType.seaSerpent, 1);
  assert.equal(s.count.byType.tuna, 1);
  assert.equal(s.count.byType.raider || 0, 0, 'the elite filled the cap, so no normal spawn got in');
});

test('CAP-6 caps.enabled turns the caps off together', () => {
  const s = waveRun(d => { d.caps.enabled = false; d.caps.maxAlive = [5, 5, 5]; d.caps.maxCoverage = 0; d.waves.leg1.ratePerMin = [50, 50, 50, 50, 50]; });
  toSec(s, 5);
  assert.ok(s.foes.n > 5);
});
