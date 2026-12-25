// FOE and HEAL rules: foe types, how each one moves, touching, drops, recycling.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, spawnFoe, isDiving, coverageNow, EV } from '../../web/engine/sim.js';
import { run, ticks, foeIndex, countEvents, near } from './helpers.js';

const HZ = DATA.sim.tickHz, DT = 1 / HZ, F = DATA.foes, SHIP_R = DATA.ship.radiusPx;
const noGuns = s => { s.guns[0].timer = 1e12; };
const onRing = (s, x, y, slack = 2) => {
  const hw = DATA.view.refW / 2 + DATA.spawn.ringMarginPx, hh = DATA.view.refH / 2 + DATA.spawn.ringMarginPx;
  const dx = Math.abs(x - s.ship.x), dy = Math.abs(y - s.ship.y);
  return dx <= hw + slack && dy <= hh + slack && (Math.abs(dx - hw) <= slack || Math.abs(dy - hh) <= slack);
};

test('FOE-1 foe types come from data, each with its own hit points, speed, touch damage, radius and move', () => {
  const s = run();
  for (const id of Object.keys(F)) {
    const uid = spawnFoe(s, id, 300, 0);
    const i = foeIndex(s, uid);
    assert.equal(s.foes.hp[i], F[id].hp, id);
    assert.equal(s.foes.r[i], F[id].radiusPx, id);
    assert.equal(s.types[s.foes.type[i]], id);
  }
  // A new type is just data.
  const t = run(d => { d.foes.eel = { ...d.foes.raider, hp: 3, speedPxPerSec: 60, sprite: 'shark' }; });
  const e = spawnFoe(t, 'eel', 200, 0);
  step(t, { mx: 0, my: 0 });
  assert.ok(near(t.foes.x[foeIndex(t, e)], 200 - 60 * DT));
  assert.deepEqual(spawnFoe(t, 'dragon', 0, 0), -1);
});

test('FOE-2 foes steer at the ship, push apart, and a push never moves the ship more than crowd.maxPushPx a tick', () => {
  const s = run();
  noGuns(s);
  const uid = spawnFoe(s, 'raider', 100, 0);
  step(s, { mx: 0, my: 0 });
  assert.ok(near(s.foes.x[foeIndex(s, uid)], 100 - F.raider.speedPxPerSec * DT));
  // Twenty foes piled on one spot spread out.
  const t = run(d => { d.foes.crab.speedPxPerSec = 0; });
  noGuns(t);
  for (let k = 0; k < 20; k++) spawnFoe(t, 'crab', 150, 0);
  ticks(t, 300);
  let minD = Infinity;
  for (let i = 0; i < t.foes.n; i++) for (let j = i + 1; j < t.foes.n; j++) minD = Math.min(minD, Math.hypot(t.foes.x[i] - t.foes.x[j], t.foes.y[i] - t.foes.y[j]));
  assert.ok(minD >= F.crab.radiusPx, `closest pair ${minD.toFixed(2)} px apart`);
  // A crowd pressing on the ship moves it at most maxPushPx a tick.
  const u = run(null, { god: true });
  noGuns(u);
  for (let k = 0; k < 80; k++) { const a = k * 2.4; spawnFoe(u, 'raider', Math.cos(a) * (10 + k % 9), Math.sin(a) * (10 + k % 9)); }
  for (let k = 0; k < 120; k++) {
    const x = u.ship.x, y = u.ship.y;
    step(u, { mx: 0, my: 0 });
    assert.ok(Math.hypot(u.ship.x - x, u.ship.y - y) <= DATA.crowd.maxPushPx + 1e-9);
  }
  // Foes stop at the ship's edge rather than sail over it.
  const w = run();
  noGuns(w);
  const r = spawnFoe(w, 'raider', 40, 0);
  ticks(w, 120);
  const i = foeIndex(w, r);
  assert.ok(Math.hypot(w.foes.x[i] - w.ship.x, w.foes.y[i] - w.ship.y) >= F.raider.radiusPx + SHIP_R - 1e-6);
});

test('FOE-3 a touching foe deals its touch damage at most once per foe.touchCooldownSec', () => {
  const s = run(d => { d.foes.raider.speedPxPerSec = 0; d.crowd.maxPushPx = 0; });
  noGuns(s);
  spawnFoe(s, 'raider', F.raider.radiusPx + SHIP_R, 0);
  step(s, { mx: 0, my: 0 });
  assert.equal(s.ship.hull, DATA.ship.hull - F.raider.touchDamage);
  ticks(s, Math.round(DATA.foe.touchCooldownSec * HZ) - 2);
  assert.equal(s.ship.hull, DATA.ship.hull - F.raider.touchDamage, 'not again inside the cooldown');
  ticks(s, 3);
  assert.equal(s.ship.hull, DATA.ship.hull - 2 * F.raider.touchDamage, 'again after it');
});

test('FOE-4 a Fire Ship that touches the ship explodes: its touch damage once, then it sinks and drops its loot', () => {
  const s = run(d => { d.xp.first = 100; }); // no level-up from its gem, so the XP stays readable
  noGuns(s);
  const uid = spawnFoe(s, 'fireShip', F.fireShip.radiusPx + SHIP_R, 0);
  step(s, { mx: 0, my: 0 });
  assert.equal(s.ship.hull, DATA.ship.hull - F.fireShip.touchDamage);
  assert.equal(foeIndex(s, uid), -1);
  ticks(s, 30);
  assert.equal(s.ship.hull, DATA.ship.hull - F.fireShip.touchDamage, 'only once');
  assert.equal(s.ship.xp, DATA.gems.value.medium, 'its gem was dropped (and picked up)');
});

test('FOE-5 (gem and coin part) a sunk foe drops a gem of its tier where it sank and, with its coin chance, a coin', () => {
  for (const chance of [0, 1]) {
    const s = run(d => { d.foes.crab.speedPxPerSec = 0; d.foes.crab.coinChance = chance; d.foes.crab.coinValue = 3; });
    noGuns(s);
    const uid = spawnFoe(s, 'crab', 120, 40);
    s.foes.hp[foeIndex(s, uid)] = 0;
    s.ev.n = 0;
    step(s, { mx: 0, my: 0 });
    assert.equal(countEvents(s, EV.SINK), 1);
    assert.equal(s.gems.n, 1);
    assert.equal(s.gems.val[0], DATA.gems.value[F.crab.gem]);
    assert.ok(near(s.gems.x[0], 120) && near(s.gems.y[0], 40));
    assert.equal(s.coins.n, chance);
    if (chance) assert.equal(s.coins.val[0], 3);
  }
  // Coin rolls come from the loot stream, not the sea stream.
  const a = run(d => { d.foes.crab.coinChance = 0.5; }), b = run(d => { d.foes.crab.coinChance = 0.5; });
  const sea = b.rng.sea.s;
  for (const s of [a, b]) { noGuns(s); for (let k = 0; k < 30; k++) { const u = spawnFoe(s, 'crab', 100 + k * 15, 100); s.foes.hp[foeIndex(s, u)] = 0; } step(s, { mx: 0, my: 0 }); }
  assert.equal(b.rng.sea.s, sea, 'no sea numbers drawn for coins');
  assert.equal(a.coins.n, b.coins.n);
});

test('FOE-6 a foe farther than foe.recycleDistPx is moved to a point on the spawn ring, keeping its hit points', () => {
  const s = run();
  noGuns(s);
  const uid = spawnFoe(s, 'seaSerpent', DATA.foe.recycleDistPx + 1, 0);
  const i0 = foeIndex(s, uid);
  s.foes.hp[i0] = 123;
  step(s, { mx: 0, my: 0 });
  const i = foeIndex(s, uid);
  assert.ok(i >= 0);
  assert.equal(s.foes.hp[i], 123);
  assert.ok(onRing(s, s.foes.x[i], s.foes.y[i]), 'on the spawn ring');
});

test('FOE-8 a Sea Horse heads for the ship and sways across its path by up to foes.seaHorse.wobblePx', () => {
  const s = run();
  noGuns(s);
  const uid = spawnFoe(s, 'seaHorse', 250, 0);
  let maxY = 0;
  for (let k = 0; k < 2 * HZ; k++) { step(s, { mx: 0, my: 0 }); maxY = Math.max(maxY, Math.abs(s.foes.y[foeIndex(s, uid)])); }
  assert.ok(maxY > F.seaHorse.wobblePx * 0.9 && maxY <= F.seaHorse.wobblePx + 0.5, `sway ${maxY.toFixed(2)}`);
  assert.ok(s.foes.x[foeIndex(s, uid)] < 250 - F.seaHorse.speedPxPerSec * 1.8, 'still closing in');
});

test('FOE-9 a Crab heads straight for the ship at its speed and has no other trick', () => {
  const s = run();
  noGuns(s);
  const uid = spawnFoe(s, 'crab', 0, -150);
  ticks(s, 60);
  const i = foeIndex(s, uid);
  assert.ok(near(s.foes.y[i], -150 + F.crab.speedPxPerSec, 1e-6));
  assert.ok(near(s.foes.x[i], 0));
});

test('FOE-10 a Squid repeats a dash (jetSec at jetSpeedPxPerSec) then a drift (driftSec at driftSpeedPxPerSec)', () => {
  const s = run();
  noGuns(s);
  const uid = spawnFoe(s, 'squid', 300, 0);
  const moved = [];
  let last = 300;
  for (let k = 1; k <= 200; k++) { step(s, { mx: 0, my: 0 }); const x = s.foes.x[foeIndex(s, uid)]; moved[k] = last - x; last = x; }
  const jet = F.squid.jetSpeedPxPerSec * DT, drift = F.squid.driftSpeedPxPerSec * DT;
  const cycle = (F.squid.jetSec + F.squid.driftSec) * HZ;
  for (const k of [2, 15, 28, cycle + 5]) assert.ok(near(moved[k], jet), `tick ${k} dashes`);
  for (const k of [35, 60, 85, cycle + 40]) assert.ok(near(moved[k], drift), `tick ${k} drifts`);
});

test('FOE-11 a Mermaid dives for diveSec every diveEverySec: no targeting, no hits, no touch damage, but she still counts for coverage', () => {
  const s = run(d => { d.foes.mermaid.speedPxPerSec = 0; d.foes.mermaid.hp = 1e9; d.foes.raider.speedPxPerSec = 0; d.foes.raider.hp = 1e9; d.crowd.maxPushPx = 0; });
  const m = spawnFoe(s, 'mermaid', 60, 0);
  const every = F.mermaid.diveEverySec * HZ, dive = F.mermaid.diveSec * HZ;
  ticks(s, every - 2);
  assert.equal(isDiving(s, foeIndex(s, m)), false, 'first dive starts diveEverySec after spawning');
  ticks(s, 4);
  assert.equal(isDiving(s, foeIndex(s, m)), true);
  // Diving: the cannon has no target...
  s.shots.n = 0; s.guns[0].timer = 0; s.ev.n = 0;
  step(s, { mx: 0, my: 0 });
  assert.equal(countEvents(s, EV.FIRE), 0, 'no target while she is under');
  // ...a ball aimed past her passes over her...
  const r = spawnFoe(s, 'raider', 120, 0);
  const hp = s.foes.hp[foeIndex(s, m)];
  ticks(s, 40);
  assert.equal(s.foes.hp[foeIndex(s, m)], hp, 'balls pass over her');
  assert.ok(s.foes.hp[foeIndex(s, r)] < 1e9, 'and hit the raider behind');
  // ...and she deals no touch damage, yet still covers the screen.
  const i = foeIndex(s, m);
  s.foes.x[i] = F.mermaid.radiusPx + SHIP_R; s.foes.y[i] = 0;
  s.foes.x[foeIndex(s, r)] = 300;
  const hull = s.ship.hull;
  ticks(s, 5);
  assert.ok(isDiving(s, foeIndex(s, m)));
  assert.equal(s.ship.hull, hull);
  assert.ok(coverageNow(s) > 0);
  ticks(s, dive);
  assert.equal(isDiving(s, foeIndex(s, m)), false, 'surfaces after diveSec');
  assert.ok(s.ship.hull < hull, 'surfaced and touching: she hurts again');
});

test('FOE-12 a Pirate Sloop keeps its distance and fires a ball at the ship every shotSec when in range', () => {
  const S = F.sloop;
  // Far: closes in. Near: backs off.
  for (const [x, dir] of [[300, -1], [60, 1]]) {
    const s = run();
    noGuns(s);
    const uid = spawnFoe(s, 'sloop', x, 0);
    step(s, { mx: 0, my: 0 });
    assert.ok(near(s.foes.x[foeIndex(s, uid)], x + dir * S.speedPxPerSec * DT));
  }
  // The gun timer starts at spawn.
  const s = run(d => { d.foes.sloop.speedPxPerSec = 0; });
  noGuns(s);
  spawnFoe(s, 'sloop', 150, 0);
  ticks(s, S.shotSec * HZ - 2);
  assert.equal(s.foeShots.n, 0);
  ticks(s, 3);
  assert.equal(s.foeShots.n, 1);
  assert.ok(near(s.foeShots.vx[0], -S.shotSpeedPxPerSec), 'straight at the ship');
  // It hits the ship for shotDamage, then disappears.
  ticks(s, Math.ceil((150 - SHIP_R) / S.shotSpeedPxPerSec * HZ) + 2);
  assert.equal(s.ship.hull, DATA.ship.hull - S.shotDamage);
  assert.equal(s.foeShots.n, 0);
  // Out of range the gun stays ready and fires on the first tick in range.
  const t = run(d => { d.foes.sloop.speedPxPerSec = 0; });
  noGuns(t);
  const u = spawnFoe(t, 'sloop', S.shotRangePx + 50, 0);
  ticks(t, S.shotSec * HZ * 2);
  assert.equal(t.foeShots.n, 0);
  t.foes.x[foeIndex(t, u)] = S.shotRangePx - 10;
  step(t, { mx: 0, my: 0 });
  assert.equal(t.foeShots.n, 1);
  // Its balls never hit foes, and vanish after shotRangePx.
  const v = run(d => { d.foes.sloop.speedPxPerSec = 0; d.foes.raider.speedPxPerSec = 0; });
  noGuns(v);
  const blocker = spawnFoe(v, 'raider', 100, 0);
  spawnFoe(v, 'sloop', 150, 0);
  ticks(v, S.shotSec * HZ + 1);
  assert.equal(v.foeShots.n, 1);
  v.ship.y = 60; // step aside
  ticks(v, Math.floor(S.shotRangePx / S.shotSpeedPxPerSec * HZ) - 3);
  assert.equal(v.foeShots.n, 1, 'still flying');
  assert.equal(v.foes.hp[foeIndex(v, blocker)], F.raider.hp, 'passed the raider by');
  ticks(v, 6);
  assert.equal(v.foeShots.n, 0, 'gone after shotRangePx');
});

test('FOE-13 a Whale charges in a straight line at speed × chargeSpeedMult for chargeSec when ready and the ship is in range', () => {
  const W = F.whale;
  const s = run();
  noGuns(s);
  const uid = spawnFoe(s, 'whale', 250, 0);
  let k = 0;
  while (!s.foes.act[foeIndex(s, uid)] && k < 1000) { step(s, { mx: 0, my: 0 }); k++; }
  assert.ok(Math.abs(k - W.chargeEverySec * HZ) <= 1, `charged at tick ${k}`);
  s.ship.y = 100; // the ship moves: the whale doesn't turn
  const i = foeIndex(s, uid);
  const x0 = s.foes.x[i];
  ticks(s, 10);
  assert.ok(near(s.foes.y[foeIndex(s, uid)], 0), 'no turning');
  assert.ok(near(x0 - s.foes.x[foeIndex(s, uid)], 10 * W.speedPxPerSec * W.chargeSpeedMult * DT, 1e-6));
  ticks(s, W.chargeSec * HZ);
  assert.equal(s.foes.act[foeIndex(s, uid)], 0, 'charge over');
  // Out of range: the charge stays ready.
  const t = run(d => { d.foes.whale.speedPxPerSec = 0; });
  noGuns(t);
  const v = spawnFoe(t, 'whale', W.chargeRangePx + 50, 0);
  ticks(t, W.chargeEverySec * HZ * 2);
  assert.equal(t.foes.act[foeIndex(t, v)], 0);
  t.foes.x[foeIndex(t, v)] = W.chargeRangePx - 10;
  step(t, { mx: 0, my: 0 });
  assert.equal(t.foes.act[foeIndex(t, v)], 1, 'charges on the first tick in range');
});

test('FOE-14 a Tuna is harmless, swims straight at where the ship was when it spawned, and swims away past foe.recycleDistPx', () => {
  const s = run(null, {});
  noGuns(s);
  const uid = spawnFoe(s, 'tuna', 150, 0);
  s.ship.y = 40; // the ship moves after the tuna spawned
  ticks(s, 30);
  let i = foeIndex(s, uid);
  assert.ok(near(s.foes.y[i], 0), 'keeps its line');
  assert.ok(near(s.foes.x[i], 150 - F.tuna.speedPxPerSec * 0.5, 1e-6));
  // Swims right through the ship: no damage, no push.
  s.ship.y = 0; s.ship.x = s.foes.x[i] - 5;
  const x = s.ship.x;
  ticks(s, 20);
  assert.equal(s.ship.hull, DATA.ship.hull);
  assert.equal(s.ship.x, x);
  // Far away: removed, no drops.
  i = foeIndex(s, uid);
  s.foes.x[i] = s.ship.x + DATA.foe.recycleDistPx + 5;
  step(s, { mx: 0, my: 0 });
  assert.equal(foeIndex(s, uid), -1);
  assert.equal(s.gems.n, 0);
});

test('FOE-15 one Tuna spawns on the ring at each whole multiple of foes.tuna.everySec, ignoring the caps', () => {
  const s = run(d => { d.caps.maxAlive = [0, 0, 0]; d.waves.leg1.elitesAtSec = []; d.foes.gull.everySec = 0; }, { waves: true, god: true });
  noGuns(s);
  const every = F.tuna.everySec * HZ;
  ticks(s, every - 1);
  assert.equal(s.count.byType.tuna || 0, 0);
  step(s, { mx: 0, my: 0 });
  assert.equal(s.count.byType.tuna, 1, `one at ${F.tuna.everySec} s`);
  ticks(s, every);
  assert.equal(s.count.byType.tuna, 2);
  assert.equal(s.count.spawned, 2, 'nothing else got past the cap');
});

test('FOE-16 a sunk Tuna drops its gem and a health pack where it sank', () => {
  const s = run();
  noGuns(s);
  const uid = spawnFoe(s, 'tuna', 150, 60);
  s.foes.hp[foeIndex(s, uid)] = 0;
  step(s, { mx: 0, my: 0 });
  assert.equal(s.gems.n, 1);
  assert.equal(s.packs.n, 1);
  assert.ok(near(s.packs.x[0], s.gems.x[0]) && near(s.packs.y[0], s.gems.y[0]));
});

test('FOE-17 trick timers carry over when a foe is recycled', () => {
  const s = run();
  noGuns(s);
  const uid = spawnFoe(s, 'sloop', 100, 0);
  ticks(s, 70);
  const before = s.foes.timer[foeIndex(s, uid)];
  s.foes.x[foeIndex(s, uid)] = DATA.foe.recycleDistPx + 10;
  step(s, { mx: 0, my: 0 });
  const i = foeIndex(s, uid);
  assert.ok(onRing(s, s.foes.x[i], s.foes.y[i]));
  assert.ok(near(s.foes.timer[i], before + DT));
});

test('HEAL-1 a health pack is picked up like a gem and repairs healthPack.hull, never above max; at full hull it is used up for nothing; it never despawns', () => {
  const drop = (s, x) => { const u = spawnFoe(s, 'tuna', x, 0); s.foes.hp[foeIndex(s, u)] = 0; step(s, { mx: 0, my: 0 }); };
  for (const [start, end] of [[50, 50 + DATA.healthPack.hull], [95, DATA.ship.hull], [DATA.ship.hull, DATA.ship.hull]]) {
    const s = run();
    noGuns(s);
    s.ship.hull = start;
    drop(s, 20);
    ticks(s, 30);
    assert.equal(s.packs.n, 0, 'picked up');
    assert.equal(s.ship.hull, end);
  }
  const t = run();
  noGuns(t);
  drop(t, 200);
  ticks(t, 60 * HZ);
  assert.equal(t.packs.n, 1, 'still there a minute later');
});

test('FOE-25 the giant elites keep their small cousins\' tricks: a charge, a shut shell, eight Little Jellies; each drops a chest', () => {
  for (const [big, small] of [['greatWhite', 'whale'], ['oldSnapper', 'turtle'], ['queenJelly', 'moonJelly']]) {
    assert.equal(F[big].move, F[small].move); assert.ok(F[big].elite && F[big].hp > 200);
    const s = run(); noGuns(s); spawnFoe(s, big, 200, 0); s.foes.hp[0] = 0; step(s, { mx: 0, my: 0 });
    assert.equal(s.chests.n, 1, big); assert.equal(s.foes.n, big === 'queenJelly' ? F.queenJelly.splitCount : 0, big);
  }
  const s = run(d => { d.xp.first = 1e9; }, { god: true }); noGuns(s); spawnFoe(s, 'greatWhite', 300, 0); let top = 0, x = s.foes.x[0]; // near enough to charge after chargeEverySec
  for (let k = 0; k < 8 * HZ; k++) { step(s, { mx: 0, my: 0 }); top = Math.max(top, Math.abs(s.foes.x[0] - x)); x = s.foes.x[0]; }
  assert.ok(near(top, F.greatWhite.speedPxPerSec * F.greatWhite.chargeSpeedMult * DT, 0.05), `fastest step ${top}`);
});

test('FOE-25 FOE-23 Old Snapper swims 4 s and shuts for 2, taking half the damage while shut', () => {
  const s = run(d => { d.foes.oldSnapper.hp = 1e6; }, { god: true }); noGuns(s); spawnFoe(s, 'oldSnapper', 900, 0); const f = s.foes, shut = [];
  for (let k = 0; k < 12 * HZ; k++) { const x = f.x[0]; step(s, { mx: 0, my: 0 }); shut.push(f.act[0] ? 1 : 0); if (k > 5 && shut[k] && shut[k - 1]) assert.ok(Math.abs(f.x[0] - x) < 1e-6, 'it sits still'); }
  const runs = shut.join('').match(/0+|1+/g).map(r => Math.round(r.length / HZ * 10) / 10); assert.deepEqual(runs.slice(0, 3).map(Math.round), [4, 2, 4]);
  const hit = act => { const q = run(null, { god: true }); noGuns(q); spawnFoe(q, 'oldSnapper', 100, 0); q.foes.act[0] = act; q.foes.timer[0] = act ? F.oldSnapper.openSec + 0.5 : 0; const hp = q.foes.hp[0]; Object.assign(q.shells, { n: 1 }); for (const [k, v] of Object.entries({ tx: 100, ty: 0, age: 0, flight: 0.001, dmg: 40, blast: 30, src: q.guns[0].code })) q.shells[k][0] = v; step(q, { mx: 0, my: 0 }); return hp - q.foes.hp[0]; };
  assert.deepEqual([hit(0), hit(1)], [40, 20]);
});

test('FOE-25 FOE-20 the Queen Jelly leaves its eight evenly round the place it sank', () => {
  const s = run(); noGuns(s); spawnFoe(s, 'queenJelly', 200, 0); s.foes.hp[0] = 0; step(s, { mx: 0, my: 0 }); const f = s.foes;
  const at = Array.from({ length: f.n }, (_, i) => { assert.equal(s.types[f.type[i]], 'littleJelly'); return Math.round(Math.atan2(f.y[i], f.x[i] - 200) * 180 / Math.PI + 360) % 360; }).sort((a, b) => a - b);
  assert.deepEqual(at.map(a => Math.round(a / 45) % 8).sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
});
