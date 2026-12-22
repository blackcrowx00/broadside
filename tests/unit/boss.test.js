// Fort Barnacle's anger, the squall and the warnings: BOSS-4, BOSS-6, BOSS-7
// (BOSS-1 to BOSS-3 and BOSS-5 are in run.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, bossIndex, bossAge, bossAngry, squallRate, results, fingerprint, EV } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { bossWords } from '../../web/js/hud.js';
import { isTestRun } from '../../web/js/results.js';
import { runStall } from '../../tools/stall.js';
import { run, ticks, near, data, sailToPort, countEvents, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz, B = DATA.boss;
const T = sec => Math.round(sec * HZ);
// A run at the boss, which has been alive `age` ticks; no waves, no guns, no crates, and the boss far off and out of the way.
function atBoss(age, patch, opts = {}) {
  const s = run(d => { d.flotsam.everySec = 0; d.foes.tuna.everySec = 0; d.foes.gull.everySec = 0; if (patch) patch(d); }, { bossAge: age / HZ, ...opts });
  for (const g of s.guns) g.timer = 1e12;
  const i = bossIndex(s);
  s.foes.x[i] = s.ship.x + 1e6; s.foes.y[i] = s.ship.y;
  assert.equal(bossAge(s), age);
  return s;
}
const boss = s => { const i = bossIndex(s), f = s.foes; return { i, spd: f.spd[i], dmg: f.dmg[i] }; };

test('BOSS-4 from the exact tick boss.enrageAfterSec: touch and shots × boss.enrageDamageMult, speed × boss.enrageSpeedMult, once, and nothing grows after that', () => {
  const at = T(B.enrageAfterSec);
  assert.equal(bossAngry(DATA, at - 1), false);
  assert.equal(bossAngry(DATA, at), true);
  const s = atBoss(at - 2, null, { god: true });
  const calm = () => { assert.equal(boss(s).spd, B.speedPxPerSec); assert.equal(boss(s).dmg, B.touchDamage); };
  const angry = () => { assert.ok(near(boss(s).spd, B.speedPxPerSec * B.enrageSpeedMult, 1e-4)); assert.ok(near(boss(s).dmg, B.touchDamage * B.enrageDamageMult, 1e-4)); };
  ticks(s, 1); calm(); // the last calm tick
  const x = s.foes.x[boss(s).i];
  ticks(s, 1); angry();
  assert.ok(near(x - s.foes.x[boss(s).i], B.speedPxPerSec * B.enrageSpeedMult / HZ, 1e-6), 'it really sails faster');
  // The same 30 s, 5 minutes and 10 minutes later.
  for (const sec of [30, 270, 300]) { ticks(s, T(sec)); angry(); }
  // A touch takes the angry damage off the hull, and a shot too.
  const t = atBoss(at);
  t.foes.x[boss(t).i] = t.ship.x + B.radiusPx + 1;
  let hull = t.ship.hull;
  ticks(t, 1);
  assert.ok(near(hull - t.ship.hull, B.touchDamage * B.enrageDamageMult, 1e-3), `${hull - t.ship.hull}`);
  const u = atBoss(at);
  u.foes.x[boss(u).i] = u.ship.x + 100;
  u.foes.aux[boss(u).i] = B.enrageVolleySec;
  hull = u.ship.hull;
  ticks(u, T(100 / B.shotSpeedPxPerSec));
  assert.ok(near(hull - u.ship.hull, B.shotDamage * B.enrageDamageMult, 1e-3), `${hull - u.ship.hull}`);
});

test('BOSS-4 the volley clock: a timer running when anger starts keeps its time and answers to boss.enrageVolleySec; shots already flying keep their damage', () => {
  const at = 600, patch = d => { d.boss.enrageAfterSec = at / HZ; d.boss.volleySec = 5; d.boss.enrageVolleySec = 2; };
  const volleyTicks = (s, n) => { const out = []; for (let k = 0; k < n; k++) { const b = countEvents(s, EV.VOLLEY); step(s, IDLE); if (countEvents(s, EV.VOLLEY) > b) out.push(bossAge(s)); } return out; };
  // 1 s into its 5 s wait when it gets angry: the wait is now 2 s, so it fires 1 s later, then every 2 s.
  const s = atBoss(at - 1, patch, { god: true });
  s.foes.aux[boss(s).i] = (HZ - 1) / HZ;
  assert.deepEqual(volleyTicks(s, 400), [at + HZ, at + 3 * HZ, at + 5 * HZ]);
  // Already 4 s into it: the angry wait is over, so it fires on the tick it gets angry.
  const t = atBoss(at - 1, patch, { god: true });
  t.foes.aux[boss(t).i] = 4 - 1 / HZ;
  assert.deepEqual(volleyTicks(t, 130), [at, at + 2 * HZ]);
  // Calm, it keeps to volleySec.
  assert.deepEqual(volleyTicks(atBoss(0, patch, { god: true }), 599), [5 * HZ]);
  // With the real numbers the rhythm doesn't change when it gets angry.
  assert.deepEqual(volleyTicks(atBoss(0, null, { god: true }), T(B.enrageAfterSec) + T(2 * B.enrageVolleySec)).slice(-3),
    [0, B.enrageVolleySec, 2 * B.enrageVolleySec].map(x => T(B.enrageAfterSec) + T(x)));
  // A shot fired on the tick before still does its calm damage.
  const u = atBoss(at - 2, patch, { god: true });
  u.foes.aux[boss(u).i] = 5;
  ticks(u, 5);
  assert.ok(u.foeShots.n > 0);
  for (let k = 0; k < u.foeShots.n; k++) assert.ok(near(u.foeShots.dmg[k], B.shotDamage, 1e-4));
});

test('BOSS-6 the squall: from the exact tick boss.squallAfterSec the ship loses boss.squallDamagePerSec hull a second, and that much more every boss.squallStepSec', () => {
  const at = T(B.squallAfterSec), st = T(B.squallStepSec), r = B.squallDamagePerSec;
  assert.deepEqual([0, at - 1, at, at + st - 1, at + st, at + 2 * st, at + 10 * st].map(a => squallRate(DATA, a)), [0, 0, r, r, 2 * r, 3 * r, 11 * r]);
  const s = atBoss(at - 2);
  const loses = (n, want) => { const h = s.ship.hull; ticks(s, n); assert.ok(near(h - s.ship.hull, want, 1e-9), `${h - s.ship.hull}, not ${want}, at ${bossAge(s)}`); };
  loses(1, 0);
  loses(1, r / HZ);
  loses(st - 1, r * (st - 1) / HZ);
  loses(1, 2 * r / HZ);
  // It adds no foes, and an unsinkable test ship loses nothing.
  assert.equal(s.foes.n, 1);
  const g = atBoss(at, null, { god: true }), h = g.ship.hull;
  ticks(g, 600);
  assert.equal(g.ship.hull, h);
  // No boss, no squall: a storm on an earlier leg that lasts and lasts takes nothing but its own.
  assert.equal(bossAge(run()), 0);
});

test('BOSS-6 CREW-7 the squall is not a hit: the Iron Figurehead doesn\'t cut it, and it sets off no hurt flash', () => {
  const at = T(B.squallAfterSec), s = atBoss(at, null, { crew: [{ id: 'ironFigurehead', level: DATA.crew.maxLevel }] });
  assert.ok(s.stats.hitMult < 1);
  const h = s.ship.hull;
  s.ev.n = 0;
  ticks(s, HZ);
  assert.ok(near(h - s.ship.hull, B.squallDamagePerSec, 1e-9));
  assert.equal(countEvents(s, EV.HURT), 0);
});

test('BOSS-6 RUN-6 the squall alone sinks the ship: a loss, with the right results', () => {
  const s = atBoss(T(B.squallAfterSec));
  s.goldEarned = 240;
  // 100 hull at 1, 2, 3 ... a second for 15 s each: 90 gone after 45 s, the last 10 at 4 a second.
  s.ship.hull = 100;
  const want = T(3 * B.squallStepSec) + T(10 / 4);
  let n = 0;
  while (s.mode === 'sea' && n < 1e5) { step(s, IDLE); n++; }
  assert.ok(Math.abs(n - want) <= 2, `${n} ticks, not ${want}`);
  const r = results(s);
  assert.equal(s.mode, 'over');
  assert.deepEqual([r.ending, r.win, r.leg, r.doubloons], ['sunk', false, DATA.run.legs, 24]);
  assert.ok(near(r.timeAtSeaSec, n / HZ));
  // On the very tick the boss sinks too, it is still a loss (RUN-6); a tick with hull to spare is a win.
  for (const [hull, ending] of [[0.001, 'sunk'], [50, 'victory']]) {
    const t = atBoss(T(B.squallAfterSec));
    t.ship.hull = hull; t.foes.hp[boss(t).i] = 0;
    step(t, IDLE);
    assert.equal(t.ending, ending);
  }
});

test('BOSS-4 BOSS-6 MOVE-10 the boss\'s age counts play ticks only: a picker, a chest reveal and port stop it, and the squall with it', () => {
  const s = atBoss(T(B.squallAfterSec) + 5);
  for (const mode of ['levelUp', 'chest', 'port']) {
    const h = s.ship.hull, a = bossAge(s);
    s.mode = mode;
    ticks(s, 300);
    assert.deepEqual([s.ship.hull, bossAge(s)], [h, a], mode);
    s.mode = 'sea';
  }
  ticks(s, 1);
  assert.equal(bossAge(s), T(B.squallAfterSec) + 6);
  // A long stay in port, and long legs before it, bring no anger sooner: the clock starts when the boss comes.
  const t = run(d => { d.leg.durationSec = 1; }, { leg: DATA.run.legs - 1, god: true });
  sailToPort(t);
  assert.equal(t.mode, 'port');
  ticks(t, 1000);
  assert.equal(bossAge(t), 0);
  command(t, 'castOff');
  while (t.phase === 'waves') step(t, IDLE);
  assert.equal(bossAge(t), 0, 'the tick it spawns');
  ticks(t, 7);
  assert.equal(bossAge(t), 7);
});

test('BOSS-4 BOSS-6 DET-2 a whole fight through the anger and into the squall repeats tick for tick, and the boss\'s age is in the fingerprint', () => {
  const quick = data(d => { d.boss.enrageAfterSec = 5; d.boss.squallAfterSec = 10; d.boss.squallStepSec = 2; d.boss.enrageVolleySec = 1; });
  const play = () => { const s = createRun(quick, { seed: 5, bossAge: 0 }), out = []; while (s.mode !== 'over' && out.length < 1e5) { step(s, botInput(s)); s.ev.n = 0; out.push(fingerprint(s)); } return { out, s }; };
  const a = play(), b = play();
  assert.equal(a.s.ending, 'sunk');
  assert.ok(bossAge(a.s) > T(10), 'it got into the squall');
  assert.deepEqual(a.out, b.out);
  const s = atBoss(100), before = fingerprint(s);
  s.boss.born--;
  assert.notEqual(fingerprint(s), before);
});

test('BOSS-6 every fight ends: the ship built to stall (Frigate, all ranks, Carpenter and Salvager at 5) sinks within 10 minutes of the boss coming, fleeing or never touched at all', () => {
  const r = runStall(DATA, { seed: 1000 });
  assert.equal(r.ending, 'sunk');
  assert.ok(r.bossSec <= 600, `${r.bossSec} s`);
  const u = runStall(DATA, { seed: 1000, untouched: true }); // no foe can hurt it: only the squall ends this one
  assert.equal(u.ending, 'sunk');
  assert.ok(u.bossSec > B.squallAfterSec && u.bossSec <= 600, `${u.bossSec} s`);
});

test('BOSS-7 the words that take the place of the boss\'s name, to the tick', () => {
  const at = sec => bossWords(DATA, T(sec)), before = sec => bossWords(DATA, T(sec) - 1);
  const E = B.enrageAfterSec, S = B.squallAfterSec;
  const name = { text: B.name, kind: '', angry: false }, soon = { text: 'Getting angry!', kind: 'angry', angry: false }, angry = { text: 'ANGRY!', kind: 'angry', angry: true };
  const storm = { text: 'Storm coming! Sink the fort!', kind: 'storm', angry: true }, squall = { text: 'Storm! Losing hull!', kind: 'storm', angry: true };
  assert.deepEqual(at(0), name);
  assert.deepEqual([before(E - B.enrageWarnSec), at(E - B.enrageWarnSec)], [name, soon]);
  assert.deepEqual([before(E), at(E)], [soon, angry]);
  assert.deepEqual([before(S - B.squallWarnSec), at(S - B.squallWarnSec)], [angry, storm]);
  assert.deepEqual([before(S), at(S), at(S + 1000)], [storm, squall, squall]);
});

test('BOSS-7 a run started at a boss age (?boss=) is on the last leg at that age, and is never banked', () => {
  const s = createRun(DATA, { seed: 3, bossAge: 415 });
  assert.deepEqual([s.leg, s.phase, bossAge(s), s.legTick], [DATA.run.legs, 'boss', T(415), T(DATA.leg.durationSec + 415)]);
  assert.ok(bossIndex(s) >= 0);
  assert.equal(isTestRun({ bossAge: 0 }), true);
  assert.equal(isTestRun({ bossAge: null }), false);
});
