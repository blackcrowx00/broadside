// Healing at sea: Flotsam crates (HEAL-2 to HEAL-7) and the Salvager (CREW-5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, command, spawnFoe, applyUpgrade, dropGem, dropCrate, coverageNow, recomputeStats, running, upgradePool } from '../../web/engine/sim.js';
import { makeRng, rand } from '../../web/engine/rng.js';
import { botInput } from '../../web/engine/bot.js';
import { run, ticks, foeIndex, IDLE, near } from './helpers.js';

const HZ = DATA.sim.tickHz;
const FL = DATA.flotsam;
const every = Math.round(FL.everySec * HZ);
const noGuns = s => { for (const g of s.guns) g.timer = 1e12; };
const take = (s, id, level = 1) => {
  assert.deepEqual(applyUpgrade(s, { kind: 'newCrew', id }), { ok: true });
  for (let L = 2; L <= level; L++) assert.deepEqual(applyUpgrade(s, { kind: 'crewLevel', id }), { ok: true });
};
const crates = s => Array.from({ length: s.crates.n }, (_, i) => [s.crates.x[i], s.crates.y[i]]);
// Skip pickers and close reveals on the way, so only the sea phase matters.
const play = (s, n, input = IDLE) => ticks(s, n, t => (t.mode === 'levelUp' ? { ...input, cmd: 'skip' } : t.mode === 'chest' ? { ...input, cmd: 'closeChest' } : input));

test('HEAL data check: the flotsam keys, and flotsam.maxDistPx stays below half of view.refH (HEAL-3)', () => {
  assert.deepEqual([FL.everySec, FL.minDistPx, FL.maxDistPx, FL.maxOnSea, FL.radiusPx], [25, 48, 80, 2, 6]);
  assert.ok(FL.maxDistPx < DATA.view.refH / 2, `${FL.maxDistPx} < ${DATA.view.refH / 2}`);
  assert.ok(FL.minDistPx > DATA.ship.radiusPx + FL.radiusPx, 'never on the ship');
  assert.equal(DATA.crew.salvager.hullPerSink, 0.1);
});

test('HEAL-2 a crate appears at each whole multiple of flotsam.everySec (not at 0), in surges and lulls alike', () => {
  const s = run(d => { d.flotsam.maxOnSea = 50; }, { waves: true, god: true });
  step(s, IDLE);
  assert.equal(s.crateCount, 0, 'none at the start');
  const seen = [];
  play(s, 4 * every);
  for (let k = 1; k <= 4; k++) seen.push(k * FL.everySec);
  assert.equal(s.crateCount, 4, `crates at ${seen.join(', ')} s`);
  // Exactly on the tick: one tick short of 25 s there is none; on it, one.
  const t = run();
  ticks(t, every - 1);
  assert.equal(t.crateCount, 0);
  step(t, IDLE);
  assert.equal(t.crateCount, 1);
  // 50 s is inside the first lull (surge 45 s, lull 15 s): a crate still comes.
  const u = run(null, { waves: true, god: true });
  play(u, 50 * HZ - 1);
  const before = u.crateCount;
  assert.ok(DATA.wave.lullsEnabled && 50 % (DATA.wave.surgeSec + DATA.wave.lullSec) >= DATA.wave.surgeSec, '50 s is in a lull');
  play(u, 1);
  assert.equal(u.crateCount, before + 1);
});

test('HEAL-2 no crates once the Storm Front begins, and none when one falls due on the storm\'s first tick', () => {
  // leg.durationSec 50: the crate due at 50 s falls on the storm's tick, so the storm comes first.
  const s = run(d => { d.leg.durationSec = 2 * d.flotsam.everySec; }, { god: true });
  ticks(s, every);
  assert.equal(s.crateCount, 1);
  ticks(s, every);
  assert.equal(s.phase, 'storm');
  assert.equal(s.crateCount, 1, 'no crate on the storm tick');
  ticks(s, 2 * every);
  assert.equal(s.crateCount, 1, 'none in the storm');
  // No ticks in port (PORT-1); after Cast Off the next leg's timer starts again at 0.
  s.ship.x = s.storm.bx; s.ship.y = s.storm.by;
  step(s, IDLE);
  assert.equal(s.mode, 'port');
  assert.equal(s.crates.n, 0);
  assert.ok(command(s, 'castOff').ok);
  ticks(s, every - 1);
  assert.equal(s.crateCount, 1);
  step(s, IDLE);
  assert.equal(s.crateCount, 2, 'the next leg\'s first crate at 25 s');
});

test('HEAL-2 on the last leg a crate due on the boss\'s tick doesn\'t appear, and none come in its fight (BOSS-10)', () => {
  const s = run(d => { d.leg.durationSec = 2 * d.flotsam.everySec; d.flotsam.maxOnSea = 50; }, { god: true, leg: DATA.run.legs });
  ticks(s, 2 * every);
  assert.equal(s.phase, 'boss');
  assert.equal(s.crateCount, 1, 'the boss comes first');
  noGuns(s);
  ticks(s, 2 * every);
  assert.equal(s.phase, 'boss');
  assert.equal(s.crateCount, 1);
});

test('HEAL-2 when a tuna and a crate fall due on the same tick, the tuna draws from the sea stream first', () => {
  // Waves on, but no normal spawns, so only the tuna and the crate draw from the sea at 50 s.
  const s = run(d => {
    d.waves.leg1.ratePerMin = d.waves.leg1.ratePerMin.map(() => 0);
    d.waves.leg1.elitesAtSec = [];
    d.flotsam.maxOnSea = 50;
  }, { waves: true, god: true });
  noGuns(s);
  assert.equal(2 * every, Math.round(DATA.foes.tuna.everySec * HZ), 'both due at 50 s');
  ticks(s, 2 * every - 1);
  const r = makeRng(s.rng.sea.s);
  step(s, IDLE);
  rand(r); // the tuna's ring point
  const a = rand(r) * 2 * Math.PI, dist = FL.minDistPx + rand(r) * (FL.maxDistPx - FL.minDistPx);
  const [x, y] = crates(s).at(-1);
  assert.ok(near(x, s.ship.x + Math.cos(a) * dist, 1e-9) && near(y, s.ship.y + Math.sin(a) * dist, 1e-9));
});

test('HEAL-3 a crate appears at a direction then a distance from the sea stream, flotsam.minDistPx to maxDistPx from the ship, and stays put', () => {
  // The draws: direction first, then distance.
  const s = run();
  ticks(s, every - 1);
  const r = makeRng(s.rng.sea.s);
  step(s, IDLE);
  const a = rand(r) * 2 * Math.PI, dist = FL.minDistPx + rand(r) * (FL.maxDistPx - FL.minDistPx);
  assert.ok(near(s.crates.x[0], s.ship.x + Math.cos(a) * dist, 1e-9) && near(s.crates.y[0], s.ship.y + Math.sin(a) * dist, 1e-9));
  assert.equal(s.rng.sea.s, r.s, 'two draws, from the sea stream');
  // Many crates (every half second, the ship sailing): all in the ring, all around it.
  const t = run(d => { d.flotsam.everySec = 0.5; d.flotsam.maxOnSea = 1; });
  const quads = new Set();
  for (let k = 0; k < 200; k++) {
    ticks(t, Math.round(0.5 * HZ), { mx: 1, my: 0.3 });
    const dx = t.crates.x[0] - t.ship.x, dy = t.crates.y[0] - t.ship.y, d = Math.hypot(dx, dy);
    assert.ok(d >= FL.minDistPx - 1e-9 && d <= FL.maxDistPx + 1e-9, `distance ${d}`);
    quads.add((dx > 0 ? 1 : 0) + (dy > 0 ? 2 : 0));
  }
  assert.equal(quads.size, 4, 'any direction');
  // It doesn't drift, and nothing pushes it: a foe sits on it, the ship sails past.
  const u = run(d => { d.foes.crab.speedPxPerSec = 0; });
  noGuns(u);
  dropCrate(u, 40, 0);
  spawnFoe(u, 'crab', 40, 0);
  ticks(u, 3 * HZ, { mx: 0, my: 1 });
  assert.deepEqual(crates(u), [[40, 0]]);
});

test('HEAL-4 at most flotsam.maxOnSea crates; a new one replaces the oldest, which leaves nothing', () => {
  const s = run();
  const at = [];
  for (let k = 0; k < 4; k++) { ticks(s, every); at.push(crates(s).at(-1)); }
  assert.equal(s.crates.n, FL.maxOnSea);
  assert.deepEqual(crates(s).sort(), at.slice(-FL.maxOnSea).sort(), 'the newest stay');
  assert.equal(s.packs.n, 0, 'a replaced crate leaves nothing');
  // A crate far behind the ship stays until replaced.
  const t = run();
  dropCrate(t, -1000, 0);
  ticks(t, every - 1, { mx: 1, my: 0 });
  assert.deepEqual(crates(t), [[-1000, 0]]);
});

test('HEAL-5 sailing over a crate (ship.radiusPx + flotsam.radiusPx) opens it into one health pack that repairs like HEAL-1', () => {
  const touch = DATA.ship.radiusPx + FL.radiusPx;
  const s = run();
  noGuns(s);
  s.ship.hull = 50;
  dropCrate(s, touch - 0.5, 0);
  step(s, IDLE);
  assert.equal(s.crates.n, 0, 'opened');
  ticks(s, 30);
  assert.equal(s.packs.n, 0, 'its pack flew in');
  assert.equal(s.ship.hull, 50 + DATA.healthPack.hull);
  // The pickup radius (with a Lookout at level 5) doesn't reach it: only the body opens it.
  const t = run();
  noGuns(t);
  take(t, 'lookout', DATA.crew.maxLevel);
  t.ship.hull = 50;
  dropCrate(t, touch + 1, 0);
  ticks(t, 2 * HZ);
  assert.deepEqual(crates(t), [[touch + 1, 0]], 'inside the pickup radius but not touching: stays');
  // At full hull it does nothing and stays for later.
  const u = run();
  noGuns(u);
  dropCrate(u, 0, 0);
  ticks(u, HZ);
  assert.equal(u.crates.n, 1);
  assert.equal(u.packs.n, 0);
  u.ship.hull = 10;
  step(u, IDLE);
  assert.equal(u.crates.n, 0, 'opens once the ship is hurt');
});

test('HEAL-5 crates can\'t be shot open: no weapon targets them, shots and blasts pass over, foes never open them', () => {
  const s = run(d => { d.foes.raider.speedPxPerSec = 0; d.foes.raider.hp = 1e9; });
  s.ship.hull = 10;
  for (const id of ['powderKegs', 'parrot', 'mortar']) assert.deepEqual(applyUpgrade(s, { kind: 'newWeapon', id }), { ok: true });
  dropCrate(s, 30, 0);
  ticks(s, 2 * HZ);
  assert.equal(s.shots.n, 0, 'nothing fires at a crate');
  spawnFoe(s, 'raider', 30, 0); // a foe on the crate, in reach of every weapon
  spawnFoe(s, 'raider', 60, 0);
  ticks(s, 5 * HZ);
  assert.deepEqual(crates(s), [[30, 0]], 'still there after cannonballs, Parrots, kegs and shells');
  // A foe sailing over a crate doesn't open it.
  const t = run(d => { d.foes.raider.hp = 1e9; });
  noGuns(t);
  t.ship.hull = 10;
  t.god = true;
  dropCrate(t, 60, 0);
  spawnFoe(t, 'raider', 120, 0);
  ticks(t, 3 * HZ);
  assert.deepEqual(crates(t), [[60, 0]]);
  assert.equal(t.packs.n, 0);
});

test('HEAL-6 at storm start every crate opens into its pack at any hull, and the storm pulls the packs in; a crate left when the run ends is gone', () => {
  const s = run(d => { d.leg.durationSec = 1; });
  noGuns(s);
  dropCrate(s, 200, 0);
  dropCrate(s, -150, 90);
  ticks(s, HZ);
  assert.equal(s.phase, 'storm');
  assert.equal(s.crates.n, 0);
  assert.equal(s.packs.n, 2, 'two packs, at full hull too');
  assert.ok(s.packs.pull[0] && s.packs.pull[1], 'flying in (STORM-2)');
  ticks(s, 2 * HZ);
  assert.equal(s.packs.n, 0, 'collected');
  // The run ends: crates are gone.
  const t = run();
  dropCrate(t, 200, 0);
  assert.ok(command(t, 'quit').ok);
  assert.equal(t.crates.n, 0);
});

test('HEAL-7 crates and packs aren\'t foes: no caps, no coverage, and the caps never stop a crate', () => {
  const s = run(d => { d.caps.maxAlive = d.caps.maxAlive.map(() => 0); d.caps.maxCoverage = 0; }, { waves: true, god: true });
  noGuns(s);
  dropCrate(s, 10, 10);
  dropCrate(s, -10, 10);
  assert.equal(coverageNow(s), 0, 'crates cover nothing');
  const n0 = s.crateCount;
  ticks(s, every);
  assert.equal(s.crateCount, n0 + 1, 'capped sea, the crate still came');
  assert.equal(s.foes.n, 0);
  // Packs have no XP-3 cap: with the gem pool full, an opened crate still leaves its own pack.
  const t = run();
  noGuns(t);
  for (let i = 0; i < DATA.gems.max; i++) dropGem(t, 300 + i, 300, 1);
  t.ship.hull = 10;
  dropCrate(t, 0, 0);
  step(t, IDLE);
  assert.equal(t.crates.n, 0);
  assert.equal(t.gems.n, DATA.gems.max);
  ticks(t, 10);
  assert.equal(t.ship.hull, 10 + DATA.healthPack.hull);
});

test('CREW-5 Salvager: each foe sunk repairs crew.salvager.hullPerSink × its level, on that tick, never above max hull', () => {
  const C = DATA.crew.salvager;
  assert.equal(C.name, 'Salvager');
  for (let L = 1; L <= DATA.crew.maxLevel; L++) {
    const s = run(d => { d.foes.raider.speedPxPerSec = 0; });
    noGuns(s);
    take(s, 'salvager', L);
    s.ship.hull = 50;
    const a = spawnFoe(s, 'raider', 150, 0), b = spawnFoe(s, 'tuna', -150, 0);
    s.foes.hp[foeIndex(s, a)] = 0;
    s.foes.hp[foeIndex(s, b)] = 0; // a tuna sunk by the ship counts too (it drops its loot)
    step(s, IDLE);
    assert.ok(near(s.ship.hull, 50 + 2 * C.hullPerSink * L, 1e-9), `level ${L}: ${s.ship.hull}`);
    assert.ok(near(s.stats.hullPerSink, C.hullPerSink * L, 1e-12));
  }
  // Never above max hull.
  const t = run();
  noGuns(t);
  take(t, 'salvager', 5);
  t.ship.hull = t.ship.maxHull - 0.05;
  const u = spawnFoe(t, 'raider', 150, 0);
  t.foes.hp[foeIndex(t, u)] = 0;
  step(t, IDLE);
  assert.equal(t.ship.hull, t.ship.maxHull);
  // A flat stat with base 0: no percentage (crew or Shipyard) scales it.
  const v = run();
  take(v, 'salvager', 2);
  take(v, 'masterGunner', 5);
  v.shipyard.damagePct = 50; v.shipyard.speedPct = 50; v.shipyard.pickupPct = 50;
  recomputeStats(v);
  assert.ok(near(v.stats.hullPerSink, 2 * C.hullPerSink, 1e-12));
  assert.equal(run().stats.hullPerSink, 0, 'no Salvager, no repair');
  // The Salvager is in the crew pool.
  assert.ok(upgradePool(run()).some(x => x.item.kind === 'newCrew' && x.item.id === 'salvager'));
});

test('CREW-5 a Fire Ship blowing up on the ship counts; the storm wall, the leg-end clear, a tuna swimming away and the boss don\'t', () => {
  const R = DATA.crew.salvager.hullPerSink * 5;
  const salv = (patch, opts) => { const s = run(patch, opts); noGuns(s); take(s, 'salvager', 5); s.ship.hull = 50; return s; };
  // Fire Ship explodes: its touch damage, then the repair.
  const f = salv();
  spawnFoe(f, 'fireShip', DATA.ship.radiusPx + DATA.foes.fireShip.radiusPx, 0);
  step(f, IDLE);
  assert.equal(f.foes.n, 0);
  assert.ok(near(f.ship.hull, 50 - DATA.foes.fireShip.touchDamage + R, 1e-9), `${f.ship.hull}`);
  // The storm wall (FOE-7): no drops, no repair.
  const w = salv(d => { d.leg.durationSec = 1; });
  ticks(w, HZ);
  assert.equal(w.phase, 'storm');
  const behind = spawnFoe(w, 'raider', w.ship.x - w.storm.ux * 300, w.ship.y - w.storm.uy * 300);
  const h0 = w.ship.hull;
  step(w, IDLE);
  assert.equal(foeIndex(w, behind), -1, 'sunk by the wall');
  assert.equal(w.ship.hull, h0);
  // The leg-end clear at the buoy (STORM-6).
  spawnFoe(w, 'raider', w.storm.bx + 100, w.storm.by);
  w.ship.x = w.storm.bx; w.ship.y = w.storm.by;
  const h1 = w.ship.hull;
  step(w, IDLE);
  assert.equal(w.mode, 'port');
  assert.ok(near(w.ship.hull, h1 + w.portRepaired, 1e-9), 'only the port\'s free repair (PORT-2)');
  // A tuna swimming away (FOE-14).
  const t = salv();
  spawnFoe(t, 'tuna', DATA.foe.recycleDistPx + 50, 0);
  step(t, IDLE);
  assert.equal(t.foes.n, 0, 'swam away');
  assert.equal(t.ship.hull, 50);
  // The boss: its sinking ends the run, with no repair.
  const b = salv(null, { leg: DATA.run.legs });
  const uid = spawnFoe(b, DATA.boss.id, 200, 0);
  b.foes.hp[foeIndex(b, uid)] = 0;
  step(b, IDLE);
  assert.equal(b.ending, 'victory');
  assert.equal(b.ship.hull, 50);
});

test('CREW-5 a repair can\'t save a ship whose hull reached 0 on that tick (RUN-6)', () => {
  const s = run(d => { d.foes.raider.speedPxPerSec = 0; });
  noGuns(s);
  take(s, 'salvager', 5);
  s.ship.hull = DATA.foes.raider.touchDamage - 0.2; // the touch takes it to -0.2; the repair would bring +0.5
  spawnFoe(s, 'raider', DATA.ship.radiusPx + DATA.foes.raider.radiusPx, 0);
  const u = spawnFoe(s, 'raider', 150, 0);
  s.foes.hp[foeIndex(s, u)] = 0;
  step(s, IDLE);
  assert.equal(s.mode, 'over');
  assert.equal(s.ending, 'sunk');
  assert.ok(!running(s));
});

test('HEAL bot: when hurt it steers for the nearest crate; at full hull it ignores crates', () => {
  const s = run();
  noGuns(s);
  s.ship.hull = 40;
  dropCrate(s, 0, 70);
  const a = botInput(s);
  assert.ok(a.my > 0.8, `heads for the crate (${a.mx.toFixed(2)}, ${a.my.toFixed(2)})`);
  for (let k = 0; k < 10 * HZ && s.crates.n; k++) step(s, botInput(s));
  assert.equal(s.crates.n, 0, 'and sails over it');
  const t = run();
  dropCrate(t, 0, 70);
  assert.deepEqual(botInput(t), botInput(t), 'deterministic');
  assert.ok(botInput(t).my < 0.8, 'at full hull the crate does not pull');
});
