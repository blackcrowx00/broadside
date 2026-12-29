// WAVE and CAP rules: where and how fast foes spawn, each leg's own table, surges and lulls, elites, swarms, screen limits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, legSec, spawnFoe, ringPoint, coverageNow, rateNow, mixNow, inLull, bossIndex } from '../../web/engine/sim.js';
import { makeRng, rand } from '../../web/engine/rng.js';
import { run, ticks, near } from './helpers.js';

const HZ = DATA.sim.tickHz, W1 = DATA.waves.leg1;
const tableOf = leg => DATA.waves[`leg${leg}`];
const sec = s => s.legTick / HZ;
const noGuns = s => { s.guns[0].timer = 1e12; };
// A wave run: the ship can't sink, level up or shoot, so foes pile up as spawned.
// Every elite that has come so far, whichever it was (WAVE-14).
const elitesCome = s => Object.keys(DATA.foes).filter(id => DATA.foes[id].elite).reduce((n, id) => n + (s.count.byType[id] || 0), 0);
// No elites, swarms or tuna on any leg unless `patch` puts them back.
function waveRun(patch, opts = {}) {
  const s = run(d => { for (const k of ['leg1', 'leg2', 'leg3']) { d.waves[k].elitesAtSec = []; if (d.waves[k].swarm) d.waves[k].swarm.atSec = []; } d.xp.first = 1e9; d.foes.tuna.everySec = 1e9; d.foes.gull.everySec = 1e9; if (patch) patch(d); }, { waves: true, god: true, ...opts });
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
  s.legTick = 3 * 60 * HZ + 10;
  assert.deepEqual(mixNow(s), W1.mixPerMin[3]);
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
  assert.equal(elitesCome(s), 0, 'the elite waits');
  toSec(s, surge + lull);
  assert.equal(elitesCome(s), 1, 'and comes as the surge begins');
});

test('WAVE-6 elites spawn at the leg times in waves.leg1.elitesAtSec, one at each, on the spawn ring', () => {
  const s = waveRun(d => { d.waves.leg1.elitesAtSec = [130, 190]; d.caps.maxAlive = [0, 0, 0]; });
  toSec(s, 130 - 0.5);
  assert.equal(elitesCome(s), 0);
  toSec(s, 130);
  assert.equal(elitesCome(s), 1);
  toSec(s, 190);
  assert.equal(elitesCome(s), 2);
  assert.equal(s.count.spawned, 2);
});

test('WAVE-7 wave.lullsEnabled turns surges and lulls off', () => {
  const s = waveRun(d => { d.wave.lullsEnabled = false; });
  toSec(s, DATA.wave.surgeSec + 5);
  assert.equal(inLull(s), false);
  assert.equal(rateNow(s), W1.ratePerMin[0]);
});

// WAVE-10 replaced WAVE-8 (legs 2 and 3 on leg 1's table plus newcomers) on 2026-12-22; the ID WAVE-8 is never reused.
test('WAVE-10 (replaces WAVE-8) and RUN-4: every leg spawns from its own complete table, minute by minute, and waves.newcomers is gone', () => {
  assert.equal('newcomers' in DATA.waves, false);
  for (const leg of [1, 2, 3]) {
    const W = tableOf(leg);
    // Two seeds counted together: one alone can land over 4 sd out (seed 1 did on leg 3; 1 of 1,116 such checks over 12 seeds, 2026-12-22).
    const all = {};
    for (const seed of [1, 2]) {
    const s = waveRun(d => { d.wave.lullsEnabled = false; d.caps.enabled = false; }, { leg, seed });
    let before = {};
    const last = W.ratePerMin.length - 1;
    for (let m = 0; m <= last; m++) {
      // The table's own weights, with nothing added.
      assert.deepEqual(mixNow(s), W.mixPerMin[m], `leg ${leg} minute ${m} mix`);
      assert.ok(near(rateNow(s), W.ratePerMin[m] * DATA.leg.rateMult[leg - 1]), `leg ${leg} minute ${m} rate`);
      // What really spawns in the minute: only that row's foes, in about its shares.
      toSec(s, m < last ? (m + 1) * 60 - 1 / HZ : legSec(DATA, leg) - 1);
      const got = all[m] = all[m] || {};
      for (const [k, c] of Object.entries(s.count.byType)) got[k] = (got[k] || 0) + c - (before[k] || 0);
      const n = Object.values(got).reduce((a, b) => a + b, 0);
      for (const [k, c] of Object.entries(got)) if (c) assert.ok(W.mixPerMin[m][k] > 0, `leg ${leg} minute ${m}: a ${k} is not in the row`);
      if (seed === 2) for (const [k, w] of Object.entries(W.mixPerMin[m])) {
        const p = w / 100, sd = Math.sqrt(n * p * (1 - p));
        assert.ok(Math.abs((got[k] || 0) - n * p) <= 4 * sd + 1, `leg ${leg} minute ${m}: ${got[k] || 0} ${k} of ${n}, expected about ${(n * p).toFixed(1)}`);
      }
      if (m < last) toSec(s, (m + 1) * 60);
      before = { ...s.count.byType };
      s.foes.n = 0; // a clear sea for the next minute (this check is about what spawns)
    }
    // Over the leg, every foe in the table came.
    for (const m of W.mixPerMin) for (const k of Object.keys(m)) assert.ok(s.count.byType[k] > 0, `leg ${leg} spawns ${k}`);
    }
  }
});

test('WAVE-11 the multipliers apply once each: rate × leg.rateMult, hit points × leg.hpMult (swarms and elites included); swarm counts and elite counts are never multiplied', () => {
  // The numbers themselves are checked against RULES.md in project.test.js; here they must differ from 1, so a missing or doubled one shows.
  for (const m of [DATA.leg.rateMult, DATA.leg.hpMult]) assert.ok(m.length === DATA.run.legs && m[0] === 1 && m[1] > 1.2 && m[2] > 1.2, `${m}`);
  for (const leg of [2, 3]) {
    const W = tableOf(leg), hp = DATA.leg.hpMult[leg - 1];
    // The spawns really come at table rate × leg.rateMult.
    const s = waveRun(d => { d.wave.lullsEnabled = false; d.caps.enabled = false; }, { leg });
    toSec(s, 59);
    assert.ok(Math.abs(s.count.spawned - W.ratePerMin[0] * DATA.leg.rateMult[leg - 1] * 59) <= 1, `leg ${leg}: ${s.count.spawned} in 59 s`);
    for (let i = 0; i < s.foes.n; i++) assert.ok(near(s.foes.hp[i], DATA.foes[s.types[s.foes.type[i]]].hp * hp), 'a normal foe\'s hit points');
    // One elite and one swarm, nothing else.
    const e = waveRun(d => { const w = d.waves[`leg${leg}`]; w.ratePerMin = [0, 0, 0, 0, 0]; w.elitesAtSec = [1]; w.swarm.atSec = [2]; }, { leg });
    toSec(e, 2);
    assert.equal(elitesCome(e), 1, 'one elite');
    assert.equal(e.count.byType[W.swarm.foe], W.swarm.count, 'the swarm\'s own count');
    for (let i = 0; i < e.foes.n; i++) assert.ok(near(e.foes.hp[i], DATA.foes[e.types[e.foes.type[i]]].hp * hp), `leg ${leg} ${e.types[e.foes.type[i]]} hit points × ${hp}, once`);
  }
});

test('WAVE-12 legs 2 and 3 have their own elite times, one elite at each; one due in a lull waits for the surge (WAVE-5)', () => {
  assert.deepEqual(DATA.waves.leg2.elitesAtSec, [120, 200]);
  assert.deepEqual(DATA.waves.leg3.elitesAtSec, [70, 200]);
  for (const leg of [2, 3]) {
    const at = tableOf(leg).elitesAtSec;
    assert.deepEqual(tableOf(leg).elites, ['seaSerpent', 'greatWhite', 'oldSnapper', 'queenJelly']); // WAVE-14
    const s = waveRun(d => { d.waves[`leg${leg}`].elitesAtSec = [...at]; d.caps.maxAlive = [0, 0, 0]; }, { leg });
    for (let k = 0; k < at.length; k++) {
      toSec(s, at[k] - 1 / HZ);
      assert.equal(elitesCome(s), k, `leg ${leg}: none before ${at[k]} s`);
      toSec(s, at[k]);
      assert.equal(elitesCome(s), k + 1, `leg ${leg}: one at ${at[k]} s, over the caps (CAP-5)`);
    }
    toSec(s, legSec(DATA, leg) - 1);
    assert.equal(elitesCome(s), at.length);
    const w = waveRun(d => { d.waves[`leg${leg}`].elitesAtSec = [DATA.wave.surgeSec + 2]; }, { leg });
    toSec(w, DATA.wave.surgeSec + DATA.wave.lullSec - 1 / HZ);
    assert.equal(elitesCome(w), 0, 'it waits out the lull');
    toSec(w, DATA.wave.surgeSec + DATA.wave.lullSec);
    assert.equal(elitesCome(w), 1);
  }
});

// A run with only the leg's swarm in it, stopped the tick before its first time.
function swarmRun(leg, patch, atSec = [2]) {
  const s = waveRun(d => { const w = d.waves[`leg${leg}`]; w.ratePerMin = [0, 0, 0, 0, 0]; w.swarm.atSec = atSec; if (patch) patch(d, w); }, { leg });
  toSec(s, atSec[0] - 1 / HZ);
  return s;
}

test('WAVE-13 each leg\'s swarm comes at each of its times: count foes of its type together, and leg 1 has none', () => {
  assert.equal(DATA.waves.leg1.swarm, undefined);
  for (const leg of [2, 3]) {
    const W = tableOf(leg).swarm;
    const s = swarmRun(leg, null, [...W.atSec]);
    let n = 0;
    for (const t of W.atSec) {
      toSec(s, t - 1 / HZ);
      assert.equal(s.count.spawned, n, `leg ${leg}: nothing between swarms`);
      step(s, { mx: 0, my: 0 });
      n += W.count;
      assert.equal(s.count.byType[W.foe], n, `leg ${leg}: ${W.count} ${W.foe} on the tick of ${t} s`);
      assert.equal(s.count.spawned, n);
    }
    toSec(s, legSec(DATA, leg) - 1);
    assert.equal(s.count.spawned, n);
  }
});

test('WAVE-13 the swarm\'s shape: one ring point from the sea stream, moved swarm.outPx straight away from the ship; member k at gapPx × √k and k × 137.5°', () => {
  for (const leg of [2, 3]) {
    const s = swarmRun(leg, d => { d.foes[tableOf(leg).swarm.foe].speedPxPerSec = 0; d.crowd.strength = 0; });
    s.ship.x = 500; s.ship.y = -300; // the ring is around the ship, wherever it is
    const W = s.data.waves[`leg${leg}`].swarm;
    const r = makeRng(s.rng.sea.s), loot = s.rng.loot.s;
    const [rx, ry] = ringPoint({ ...s, rng: { sea: r } });
    step(s, { mx: 0, my: 0 });
    assert.equal(s.rng.sea.s, r.s, 'one ring point, and nothing else drawn');
    assert.equal(s.rng.loot.s, loot);
    const d = Math.hypot(rx - s.ship.x, ry - s.ship.y);
    const cx = rx + (rx - s.ship.x) / d * DATA.swarm.outPx, cy = ry + (ry - s.ship.y) / d * DATA.swarm.outPx;
    assert.equal(s.foes.n, W.count);
    for (let k = 0; k < W.count; k++) {
      const a = k * 137.5 * Math.PI / 180, q = W.gapPx * Math.sqrt(k);
      assert.ok(near(s.foes.x[k], cx + Math.cos(a) * q, 1e-6) && near(s.foes.y[k], cy + Math.sin(a) * q, 1e-6), `leg ${leg} member ${k}`);
    }
  }
});

test('WAVE-13 each member is checked against the caps like a normal spawn: CAP-1 with the foes alive at that moment, CAP-3 with the tick\'s coverage; a capped one is skipped, not saved', () => {
  const s = swarmRun(2, d => { d.caps.maxAlive = [5, 5, 5]; });
  step(s, { mx: 0, my: 0 });
  assert.equal(s.count.byType.shark, 5, 'the first five fit');
  assert.equal(s.count.skipped, DATA.waves.leg2.swarm.count - 5);
  s.foes.n = 0;
  toSec(s, 10);
  assert.equal(s.count.byType.shark, 5, 'the others never come');
  const c = swarmRun(3, d => { d.caps.maxCoverage = 0; });
  const r = makeRng(c.rng.sea.s);
  step(c, { mx: 0, my: 0 });
  assert.equal(c.count.spawned, 0, 'coverage at the cap: none');
  assert.equal(c.count.skipped, DATA.waves.leg3.swarm.count);
  rand(r);
  assert.equal(c.rng.sea.s, r.s, 'the ring point is drawn all the same');
  // This tick's coverage for all: members that cover the view don't stop the later ones.
  const w = swarmRun(2, d => { d.swarm.outPx = -200; d.foes.shark.coverRadiusPx = 200; });
  step(w, { mx: 0, my: 0 });
  assert.equal(w.count.byType.shark, DATA.waves.leg2.swarm.count);
  assert.ok(coverageNow(w) >= DATA.caps.maxCoverage);
  const off = swarmRun(2, d => { d.caps.enabled = false; d.caps.maxAlive = [0, 0, 0]; });
  step(off, { mx: 0, my: 0 });
  assert.equal(off.count.byType.shark, DATA.waves.leg2.swarm.count, 'CAP-6: no caps, no skips');
});

test('WAVE-13 a swarm comes on top of the normal spawns, not from the budget, in the order elites, swarm, tuna, normal spawns', () => {
  const s = waveRun(d => {
    const w = d.waves.leg2;
    w.ratePerMin = [HZ / DATA.leg.rateMult[1], 0, 0, 0, 0]; // one normal spawn a tick
    w.mixPerMin[0] = { crab: 100 };
    w.elitesAtSec = [2]; w.swarm.atSec = [2]; d.foes.tuna.everySec = 2; d.caps.enabled = false;
  }, { leg: 2 });
  toSec(s, 2 - 1 / HZ);
  s.foes.n = 0;
  s.budget = 0.5;
  step(s, { mx: 0, my: 0 });
  const order = [...s.foes.type.subarray(0, s.foes.n)].map(t => s.types[t]);
  assert.ok(tableOf(2).elites.includes(order[0]), order[0]);
  assert.deepEqual(order.slice(1), [...Array(DATA.waves.leg2.swarm.count).fill('shark'), 'tuna', 'crab']);
  assert.ok(near(s.budget, 0.5), 'the budget paid only for the crab');
});

test('WAVE-13 a swarm due in a lull still comes on time; none comes in a storm or the boss phase', () => {
  const t = DATA.wave.surgeSec + 5;
  const s = swarmRun(2, null, [t]);
  assert.equal(inLull(s), true);
  step(s, { mx: 0, my: 0 });
  assert.equal(s.count.byType.shark, DATA.waves.leg2.swarm.count);
  const storm = swarmRun(2, d => { d.leg.durationSec = 1; }, [3]);
  assert.equal(storm.phase, 'storm');
  ticks(storm, 60);
  assert.equal(storm.count.spawned, 0);
  const boss = swarmRun(3, d => { d.leg.durationSec = 1; }, [3]);
  assert.equal(boss.phase, 'boss');
  ticks(boss, 60);
  assert.equal(boss.count.byType.fireShip || 0, 0);
});

test('WAVE-13 members are ordinary foes: they chase, sink and drop loot like any other', () => {
  const s = swarmRun(3);
  step(s, { mx: 0, my: 0 });
  const f = s.foes, W = DATA.waves.leg3.swarm;
  const from = Math.hypot(f.x[0] - s.ship.x, f.y[0] - s.ship.y);
  ticks(s, 60);
  assert.ok(Math.hypot(f.x[0] - s.ship.x, f.y[0] - s.ship.y) < from - 15, 'it sails at the ship');
  for (let i = 0; i < f.n; i++) f.hp[i] = 0;
  step(s, { mx: 0, my: 0 });
  assert.equal(s.ship.sunk, W.count);
  assert.equal(s.gems.n, W.count);
});

test('WAVE-9 a foe type never spawns before its firstLeg, from a mix or a swarm', () => {
  const s = waveRun(d => { d.wave.lullsEnabled = false; d.caps.enabled = false; for (const m of d.waves.leg1.mixPerMin) Object.assign(m, { squid: 50, whale: 50 }); });
  toSec(s, 30);
  assert.equal(s.count.byType.squid || 0, 0);
  assert.equal(s.count.byType.whale || 0, 0);
  assert.ok(s.count.byType.raider > 0);
  const t = waveRun(d => { d.wave.lullsEnabled = false; d.caps.enabled = false; for (const m of d.waves.leg2.mixPerMin) m.whale = 100; Object.assign(d.waves.leg2.swarm, { foe: 'whale', atSec: [5] }); }, { leg: 2 });
  toSec(t, 30);
  assert.equal(t.count.byType.whale || 0, 0, 'no whale on leg 2');
  assert.ok(t.count.byType.squid > 0);
});

test('CAP-1 at most caps.maxAlive foes for the current leg are alive at once', () => {
  const s = waveRun(d => { d.caps.maxAlive = [5, 7, 9]; d.waves.leg1.ratePerMin = [50, 50, 50, 50, 50]; });
  for (let k = 0; k < 20 * HZ; k++) { step(s, { mx: 0, my: 0 }); assert.ok(s.foes.n <= 5); }
  assert.equal(s.foes.n, 5);
  const t = waveRun(d => { d.caps.maxAlive = [5, 7, 9]; d.waves.leg3.ratePerMin = [50, 50, 50, 50, 50]; }, { leg: 3 });
  toSec(t, 10);
  assert.equal(t.foes.n, 9);
});

test('CAP-2 coverage = covered cells (centre within a cover radius, edge included) ÷ all cells of the reference view', () => {
  const s = run();
  const cell = DATA.coverage.cellPx, cols = DATA.view.refW / cell, rows = DATA.view.refH / cell;
  assert.equal(cols * rows, 84 * 39);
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
  assert.equal(elitesCome(s), 1);
  assert.equal(s.count.byType.tuna, 1);
  assert.equal(s.count.byType.raider || 0, 0, 'the elite filled the cap, so no normal spawn got in');
});

test('CAP-6 caps.enabled turns the caps off together', () => {
  const s = waveRun(d => { d.caps.enabled = false; d.caps.maxAlive = [5, 5, 5]; d.caps.maxCoverage = 0; d.waves.leg1.ratePerMin = [50, 50, 50, 50, 50]; });
  toSec(s, 5);
  assert.ok(s.foes.n > 5);
});

test('WAVE-14 each elite of a leg comes before one comes again, over the whole run, from its own stream', () => {
  const firsts = new Set(), fifths = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const s = waveRun(d => { d.waves.leg2.elitesAtSec = [1, 2, 3, 4, 5]; d.caps.maxAlive = [0, 0, 0]; }, { leg: 2, seed }), before = JSON.stringify([s.rng.loot, s.rng.start]), came = [];
    for (let k = 1; k <= 5; k++) { const had = { ...s.count.byType }; toSec(s, k); came.push(...tableOf(2).elites.filter(id => (s.count.byType[id] || 0) > (had[id] || 0))); }
    assert.equal(came.length, 5); assert.equal(new Set(came.slice(0, 4)).size, 4, came.join()); firsts.add(came[0]); fifths.add(came[4]);
    assert.equal(JSON.stringify([s.rng.loot, s.rng.start]), before);
  }
  assert.equal(firsts.size, 4, 'any of them can be first'); assert.equal(fifths.size, 4, 'once all have come, any of them again');
  // Its own stream: one draw for each elite, and with them or without the rest of the sea's draws are the same.
  const at = times => { const s = waveRun(d => { d.waves.leg2.elitesAtSec = times; d.caps.maxAlive = [0, 0, 0]; }, { leg: 2, seed: 3 }), start = s.rng.elite.s; toSec(s, 6); return { s, start }; };
  const one = at([1]), two = at([1, 2]), r = { s: one.start }; rand(r); assert.equal(one.s.rng.elite.s, r.s); rand(r); assert.equal(two.s.rng.elite.s, r.s);
  // And over the whole run: what leg 2 brought doesn't come again on leg 3 until all four have.
  const s = waveRun(d => { d.waves.leg2.elitesAtSec = [1, 2]; d.waves.leg3.elitesAtSec = [1, 2]; d.caps.maxAlive = [0, 0, 0]; }, { leg: 2, seed: 5 }); toSec(s, 3); assert.equal(s.elitesMet.length, 2);
  s.leg = 3; s.legTick = 0; s.nextElite = 0; toSec(s, 3); assert.equal(new Set(s.elitesMet).size, 4); for (const id of tableOf(3).elites) assert.equal(s.count.byType[id], 1, id);
  assert.deepEqual(tableOf(1).elites, ['seaSerpent', 'greatWhite']);
});
