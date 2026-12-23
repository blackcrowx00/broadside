// The Bounty Captain (BNTY rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, legSec, command, results, doubloonsFor, fingerprint, recomputeStats, spawnFoe } from '../../web/engine/sim.js';
import { bountyHere, bountyIndex, bountyLeft, bountyWon } from '../../web/engine/bounty.js';
import { bountyNotice, bountyWords } from '../../web/js/hud.js';
import { resultText, isTestRun } from '../../web/js/results.js';
import { run, ticks, near, sailToPort } from './helpers.js';

const B = DATA.bounty, HZ = DATA.sim.tickHz, C = B.captain;
// Waves on (they need them), but nothing else spawns, no guns and an unsinkable ship.
const quiet = (patch, opts = {}) => run(d => {
  d.bounty.enabled = true; d.caps.maxAlive = [0, 0, 0]; d.weapons.deckCannons.rangePx = 0; d.flotsam.maxOnSea = 0;
  for (const f of Object.values(d.foes)) delete f.everySec;
  for (const w of [d.waves.leg1, d.waves.leg2, d.waves.leg3]) { w.elitesAtSec = []; delete w.swarm; }
  if (patch) patch(d);
}, { waves: true, god: true, ...opts });
const here = (patch, opts) => { const s = quiet(patch, { bountySec: 0, ...opts }); ticks(s, 1); assert.ok(bountyHere(s)); return s; };
const sink = s => { s.foes.hp[bountyIndex(s)] = 0; ticks(s, 1); };

test('BNTY-1 one comes a run, on leg 1 or 2, at a drawn time in the window, with a name; the switch turns it off', () => {
  const legs = [0, 0, 0, 0], names = new Set(), at = [], where = [];
  for (let seed = 1; seed <= 200; seed++) { const b = quiet(null, { seed }).bounty; legs[b.leg]++; names.add(b.name); at.push(b.at / HZ); where.push(b.leg); }
  assert.deepEqual([legs[0], legs[3]], [0, 0]);
  assert.ok(legs[1] > 75 && legs[2] > 75, `${legs}`);
  assert.deepEqual([...names].sort(), [...B.names].sort(), 'every name comes up');
  assert.ok(Math.min(...at) >= B.fromSec && at.every((t, k) => t <= B.toSec[where[k] - 1]));
  for (const leg of B.legs) {
    const on = at.filter((_, k) => where[k] === leg);
    assert.ok(Math.max(...on) - Math.min(...on) > (B.toSec[leg - 1] - B.fromSec) * 0.85, 'spread over the window');
    assert.ok(B.toSec[leg - 1] + B.staySec + C.escapePx / (C.fleeSpeedPxPerSec - 100) < legSec(DATA, leg) + 1, 'gone by the time the leg ends');
  }
  assert.equal(quiet(d => { d.bounty.enabled = false; }).bounty, null);
  assert.equal(run(d => { d.bounty.enabled = true; }).bounty, null, 'none without waves');
  // Never a second one.
  const s = here(); sink(s); ticks(s, 60 * HZ);
  assert.equal(s.count.byType.bountyCaptain, 1);
});

test('BNTY-1 they come on their own leg only, and at their own time', () => {
  let seed = 1; while (quiet(null, { seed }).bounty.leg !== 1) seed++;
  const s = quiet(null, { seed }), at = s.bounty.at;
  s.legTick = at - 2; ticks(s, 1); assert.equal(s.bounty.state, 'waiting');
  ticks(s, 1); assert.equal(s.bounty.state, 'here');
  const z = quiet(null, { seed, leg: 2 }); z.legTick = at - 2; ticks(z, 5); assert.equal(z.bounty.state, 'waiting');
});

test('BNTY-2 they appear distPx away, past the caps, with the leg\'s hit points, and a whirlpool never swallows them', () => {
  for (const leg of [1, 2]) {
    const s = here(null, { leg }), i = bountyIndex(s);
    assert.ok(Math.abs(Math.hypot(s.foes.x[i] - s.ship.x, s.foes.y[i] - s.ship.y) - B.distPx) < 5);
    assert.ok(near(s.foes.hp[i], C.hp * DATA.leg.hpMult[leg - 1]));
  }
  const w = here(d => { d.whirl.enabled = true; d.bounty.captain.speedPxPerSec = 0; }, { whirlSec: 0 }), i = bountyIndex(w);
  ticks(w, 1); w.ship.x -= 400; w.foes.x[i] = w.whirl.x + 5; w.foes.y[i] = w.whirl.y; ticks(w, 60);
  assert.ok(bountyHere(w) && bountyIndex(w) >= 0);
});

test('BNTY-3 they hold their distance and fire a fan of shots at the ship', () => {
  const s = here(null, { bountySec: 0 }), i = bountyIndex(s);
  let most = 0; for (let k = 0; k < 20 * HZ; k++) { ticks(s, 1); most = Math.max(most, s.foeShots.n); }
  assert.ok(near(Math.hypot(s.foes.x[i] - s.ship.x, s.foes.y[i] - s.ship.y), C.holdRangePx, 2));
  s.foeShots.n = 0; s.foes.timer[i] = C.shotSec; ticks(s, 1);
  assert.equal(s.foeShots.n, C.shotCount);
  const toShip = Math.atan2(s.ship.y - s.foes.y[i], s.ship.x - s.foes.x[i]), a = [0, 1, 2].map(k => Math.atan2(s.foeShots.vy[k], s.foeShots.vx[k]));
  assert.ok(near(Math.cos(a[1] - toShip), 1, 1e-6), 'the middle one is aimed');
  assert.ok(near(Math.cos(a[2] - a[0]), Math.cos(2 * C.shotSpreadDeg * Math.PI / 180), 1e-6));
  s.ship.x = s.foes.x[i] + 40; ticks(s, 30);
  assert.ok(Math.hypot(s.foes.x[i] - s.ship.x, s.foes.y[i] - s.ship.y) > 50, 'they back off');
});

test('BNTY-4 when their time is up they flee and are gone, with nothing won; a pause for a boss fight stops their clock', () => {
  const s = here(), t = s.legTick;
  ticks(s, B.staySec * HZ - 2); assert.ok(bountyHere(s)); assert.ok(bountyLeft(s) < 0.1);
  ticks(s, 5 * HZ);
  assert.deepEqual([s.bounty.state, bountyIndex(s), s.coins.n, s.ship.sunk, bountyWon(s)], ['away', -1, 0, 0, 0]);
  assert.ok(s.legTick - t < (B.staySec + 6) * HZ);
  // Even from a ship right behind them, at the best speed any ship has.
  const chased = here(null, { hull: 'schooner', hullLevel: 5, ranks: { sailCloth: 3 }, fittings: ['extraSails'] });
  chased.crew = [{ id: 'sailmaker', level: 5 }]; recomputeStats(chased);
  assert.ok(chased.stats.speedPxPerSec > B.captain.fleeSpeedPxPerSec, 'faster than their usual flight');
  chased.bounty.until = chased.legTick;
  let n = 0; while (bountyHere(chased) && n++ < 60 * HZ) { const i = bountyIndex(chased); step(chased, { mx: chased.foes.x[i] - chased.ship.x, my: chased.foes.y[i] - chased.ship.y }); }
  assert.ok(n < 25 * HZ, `${n / HZ} s`);
  // A full sea makes them wait for room.
  const full = quiet(d => { d.limits.foes = 3; for (const f of Object.values(d.foes)) f.speedPxPerSec = 0; }, { bountySec: 0 }); full.guns = [];
  while (spawnFoe(full, 'raider', 200, 0) >= 0); ticks(full, 3); assert.equal(full.bounty.state, 'waiting'); full.foes.n = 2; ticks(full, 1); assert.equal(full.bounty.state, 'here');
  // Left far behind: gone, not brought back on the ring (FOE-6).
  const far = here(); far.ship.x += 2000; ticks(far, 2); assert.equal(far.bounty.state, 'away');
  // The leg ends with them still about.
  const end = here(); sailToPort(end); assert.equal(end.bounty.state, 'away');
  // In a whirlpool's arena the sea waits, and they with it.
  const w = here(d => { d.whirl.enabled = true; }, { whirlSec: 0 }); ticks(w, 1);
  w.ship.x = w.whirl.x; w.ship.y = w.whirl.y; ticks(w, 1); assert.ok(w.arena);
  const left = bountyLeft(w); ticks(w, 5 * HZ); assert.ok(w.arena); assert.equal(bountyLeft(w), left); assert.equal(bountyIndex(w), -1);
});

test('BNTY-5 sinking them wins the reward, kept for a win, a loss or a quit and never multiplied', () => {
  const s = here(); sink(s);
  assert.equal(s.bounty.state, 'sunk'); assert.equal(bountyIndex(s), -1); assert.equal(s.ship.sunk, 1);
  assert.equal(s.coins.n + s.gems.n, 2, 'a gem and gold as well');
  s.goldEarned = 205;
  s.result = 'win'; assert.deepEqual([results(s).doubloons, results(s).bounty], [doubloonsFor(DATA, 205, true) + B.reward, B.reward]);
  s.result = null; command(s, 'quit');
  const r = results(s); assert.equal(r.doubloons, 20 + B.reward);
  assert.match(resultText(DATA, r, null, false).doubloons, /^\+45 doubloons, 25 for the bounty · /);
  const none = here(); command(none, 'quit'); assert.equal(results(none).doubloons, 0); assert.doesNotMatch(resultText(DATA, results(none), null).doubloons, /bounty/);
  assert.equal(isTestRun({ bounty: 0 }), true);
});

test('BNTY-6 (screen) the banner says who, what for and how it ended; the top line has the name and seconds left', () => {
  const s = quiet(null, { bountySec: 1 });
  assert.equal(bountyNotice(DATA, s), null);
  ticks(s, HZ + 1);
  assert.match(bountyNotice(DATA, s).title, new RegExp(`Wanted: ${s.bounty.name}`));
  assert.match(bountyNotice(DATA, s).text, /45 seconds for 25 doubloons/);
  assert.deepEqual(bountyWords(s, 31.2), { text: `${s.bounty.name} 32s`, kind: '' });
  assert.equal(bountyWords(s, 9).kind, 'angry');
  const z = structuredClone(s.bounty); sink(s);
  assert.match(bountyNotice(DATA, s).text, /25 doubloons are yours.*win or lose/);
  s.bounty = { ...z, state: 'away' }; assert.match(bountyNotice(DATA, s).title, /got away/);
  s.leg = z.leg + 1; assert.equal(bountyNotice(DATA, s), null, 'not on the next leg');
});

test('BNTY-1 DET-2 DET-4 the same seed gives the same bounty, and it takes nothing from the other streams', () => {
  const a = quiet(null, { seed: 5 }), b = quiet(null, { seed: 5 });
  ticks(a, 210 * HZ); ticks(b, 210 * HZ);
  assert.equal(fingerprint(a), fingerprint(b));
  const off = quiet(d => { d.bounty.enabled = false; }, { seed: 5 }); ticks(off, 10);
  const on = quiet(null, { seed: 5 }); ticks(on, 10);
  for (const k of ['sea', 'loot', 'tavern', 'whirl', 'boss', 'start']) assert.equal(on.rng[k].s, off.rng[k].s);
});
