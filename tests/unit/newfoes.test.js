// The foes the owner picked on 2026-12-22: FOE-18 to FOE-20.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, legSec, spawnFoe, dropGem, targetable, blast, isDiving, fingerprint, command, EV } from '../../web/engine/sim.js';
import { solidAt } from '../../web/engine/terrain.js';
import { run, ticks, foeIndex, near, sailToPort, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz, G = DATA.foes.ghostShip, U = DATA.foes.gull, J = DATA.foes.moonJelly;
const calm = (patch, opts) => { const s = run(patch, { leg: 2, god: true, ...opts }); s.guns = []; return s; };
const island = (s, x, y, r) => { // one island, in a square as big as the sea
  const f = { kind: 'island', x, y, r }, t = { leg: 0, x0: -1, y0: -1, w: 2, cellPx: 1e6, grid: [f, f, f, f], all: [f] };
  Object.defineProperty(s, 'terrain', { get: () => t, set: () => {} });
};
const count = (s, type) => { let n = 0; for (let i = 0; i < s.foes.n; i++) if (s.types[s.foes.type[i]] === type) n++; return n; };
const gems = s => { let v = 0; for (let i = 0; i < s.gems.n; i++) v += s.gems.val[i]; return v; };

test('FOE-18 a Ghost Ship is solid for solidSec, then faded for fadeSec, turn about; faded, nothing hurts it and it hurts nobody', () => {
  const s = calm(), u = spawnFoe(s, 'ghostShip', 500, 0), seen = [];
  for (let k = 0; k < 14 * HZ; k++) { step(s, IDLE); const i = foeIndex(s, u), now = isDiving(s, i); if (!seen.length || seen.at(-1)[0] !== now) seen.push([now, k + 1]); }
  assert.deepEqual(seen.map(x => x[0]), [false, true, false, true, false]);
  assert.deepEqual(seen.map(x => x[1]).slice(1), [G.solidSec, G.solidSec + G.fadeSec, 2 * G.solidSec + G.fadeSec, 2 * (G.solidSec + G.fadeSec)].map(v => v * HZ));
  const t = calm(null, { god: false }), i = foeIndex(t, spawnFoe(t, 'ghostShip', 20, 0));
  t.foes.act[i] = 1; t.foes.timer[i] = 0;
  assert.equal(targetable(t, i), false);
  blast(t, 20, 0, 60, 1000, 0);
  ticks(t, 2 * HZ);
  assert.equal(t.foes.n, 1);
  assert.equal(t.ship.hull, t.ship.maxHull, 'no touch damage');
  ticks(t, HZ);
  assert.ok(t.ship.hull < t.ship.maxHull, 'solid again, it hits');
});

test('FOE-18 a faded Ghost Ship sails straight through an island and never turns solid inside one (solid, it goes round: TERR-5)', () => {
  const s = calm(); island(s, 150, 0, 40);
  const u = spawnFoe(s, 'ghostShip', 215, 0);
  s.foes.act[0] = 1;
  let inside = 0;
  for (let k = 0; k < 6 * HZ; k++) {
    step(s, IDLE);
    const i = foeIndex(s, u), b = solidAt(s, s.foes.x[i], s.foes.y[i], s.foes.r[i] - 1e-6);
    if (b) { inside++; assert.equal(s.foes.act[i], 1, `solid inside at tick ${k}`); }
    if (inside) assert.ok(near(s.foes.y[i], 0, 1e-6), 'in a straight line');
  }
  assert.ok(inside > G.fadeSec * HZ * 0.5 && s.foes.x[0] < 110, `${inside} ticks inside, now at ${s.foes.x[0]}`);
});

test('FOE-19 a gull takes gems and flies off with them; it hurts and pushes nobody', () => {
  const s = calm(null, { god: false });
  for (let k = 0; k < U.carryMax + 2; k++) dropGem(s, 120 + k * 6, 60, 1);
  const u = spawnFoe(s, 'gull', 200, 60);
  let left = false;
  for (let k = 0; k < 20 * HZ; k++) { step(s, IDLE); const i = foeIndex(s, u); if (i < 0) { left = true; break; } if (s.foes.act[i]) assert.ok(s.foes.wob[i] === U.carryMax); }
  assert.ok(left, 'it got away');
  assert.equal(s.gems.n, 2, 'it took carryMax gems and no more');
  assert.equal(s.ship.hull, s.ship.maxHull);
  assert.deepEqual([s.ship.x, s.ship.y, s.ship.sunk], [0, 0, 0]);
});

test('FOE-19 a sunk gull gives back everything it stole in one gem, with its own gem and coin', () => {
  const s = calm();
  for (const [x, v] of [[150, 5], [156, 25], [162, 1]]) dropGem(s, x, 0, v);
  const u = spawnFoe(s, 'gull', 180, 0);
  while (s.gems.n) step(s, IDLE);
  const i = foeIndex(s, u);
  assert.equal(s.foes.aux[i], 31);
  s.foes.hp[i] = 0; step(s, IDLE);
  assert.equal(foeIndex(s, u), -1);
  assert.equal(gems(s), 31 + DATA.gems.value[U.gem]);
  assert.equal(s.gems.n, 2);
  assert.equal(s.coins.n, 1);
});

test('FOE-19 with nothing to steal a gull keeps shyPx away and leaves after huntSec; it leaves gems already flying to the ship, and flies over islands', () => {
  const s = calm(); island(s, 120, 0, 40);
  const u = spawnFoe(s, 'gull', 200, 0);
  let nearest = Infinity, over = 0, gone = 0;
  dropGem(s, 34, 0, 1); s.gems.pull[0] = 1;
  for (let k = 0; k < 30 * HZ; k++) {
    step(s, IDLE);
    const i = foeIndex(s, u);
    if (i < 0) { gone = k; break; }
    nearest = Math.min(nearest, Math.hypot(s.foes.x[i], s.foes.y[i]));
    if (solidAt(s, s.foes.x[i], s.foes.y[i], 0)) over++;
  }
  assert.ok(over > 0);
  assert.ok(nearest > U.shyPx - 2 && nearest <= U.shyPx + 1e-6, `${nearest}`);
  assert.ok(gone >= U.huntSec * HZ && gone < (U.huntSec + 5) * HZ, `${gone}`);
  assert.equal(s.ship.xp, 1, 'the ship got its gem');
});

test('FOE-19 one gull comes at each whole multiple of everySec, over the caps, and none in a storm', () => {
  const s = run(d => { for (const l of [1, 2, 3]) d.waves[`leg${l}`].ratePerMin = [0, 0, 0, 0, 0]; d.caps.maxAlive = [0, 0, 0]; }, { waves: true, god: true });
  s.guns = [];
  ticks(s, U.everySec * HZ - 1); assert.equal(s.count.byType.gull || 0, 0);
  ticks(s, 1); assert.equal(s.count.byType.gull, 1);
  ticks(s, U.everySec * HZ); assert.equal(s.count.byType.gull, 2);
  const t = run(d => { d.leg.durationSec = 1; d.foes.gull.everySec = 1.5; }, { waves: true, god: true });
  t.guns = [];
  ticks(t, 4 * HZ); assert.equal(t.phase, 'storm'); assert.equal(t.count.byType.gull || 0, 0);
});

test('FOE-20 a sunk Moon Jelly leaves its own drops and three Little Jellies round it, which split no more', () => {
  const s = calm(d => { d.caps.maxAlive = [0, 0, 0]; }), u = spawnFoe(s, 'moonJelly', 150, 40), i = foeIndex(s, u), x = s.foes.x[i], y = s.foes.y[i];
  s.foes.hp[i] = 0; step(s, IDLE);
  assert.equal(count(s, 'moonJelly'), 0);
  assert.equal(count(s, 'littleJelly'), J.splitCount);
  assert.equal(gems(s), DATA.gems.value.small);
  for (let k = 0; k < s.foes.n; k++) {
    assert.ok(Math.abs(Math.hypot(s.foes.x[k] - x, s.foes.y[k] - y) - J.splitPx) < 1, 'splitPx from where it sank');
    assert.equal(s.foes.hp[k], DATA.foes.littleJelly.hp * DATA.leg.hpMult[1]);
    s.foes.hp[k] = 0;
  }
  step(s, IDLE);
  assert.equal(s.foes.n, 0);
  assert.equal(s.ship.sunk, 1 + J.splitCount);
  for (const l of [1, 2, 3]) for (const m of DATA.waves[`leg${l}`].mixPerMin) assert.ok(!m.littleJelly, 'data check: they come no other way');
});

test('FOE-20 a full sea just leaves the little ones out, and one lost to the storm wall doesn\'t split', () => {
  const s = calm(), u = spawnFoe(s, 'moonJelly', 150, 0);
  while (spawnFoe(s, 'crab', 400, 0) >= 0);
  s.foes.hp[foeIndex(s, u)] = 0; step(s, IDLE);
  assert.equal(count(s, 'littleJelly'), 1, 'one place was free');
  const t = calm(); spawnFoe(t, 'moonJelly', 150, 0);
  t.foes.gone[0] = 2; step(t, IDLE);
  assert.equal(t.foes.n, 0);
  const p = calm(); spawnFoe(p, 'moonJelly', 200, 0);
  sailToPort(p);
  assert.equal(p.mode, 'port'); assert.equal(p.foes.n, 0);
});

// --- 0.4.1: War Drummer, Bomb Barge, Snapper Turtle, Crab Nest ---------------
const M = DATA.foes.drummer, B = DATA.foes.barge, T = DATA.foes.turtle, N = DATA.foes.crabNest;
const far = (s, u, x0) => Math.abs(s.foes.x[foeIndex(s, u)] - x0);

test('FOE-21 foes near a War Drummer make their own way hasteMult times as fast; two drummers are no faster, and it ends when the drummer sinks', () => {
  const go = (type, drums, opts = {}) => {
    const s = calm(d => { d.crowd.strength = 0; }, { leg: 3 }), u = spawnFoe(s, type, 300, 0);
    for (let k = 0; k < drums; k++) spawnFoe(s, 'drummer', 300, 60 * (k ? -1 : 1));
    if (opts.away) s.foes.x[1] = 300 + M.auraPx + 5;
    if (opts.sunk) { s.foes.hp[1] = 0; step(s, IDLE); }
    const x0 = s.foes.x[foeIndex(s, u)];
    ticks(s, 30);
    return far(s, u, x0);
  };
  for (const type of ['raider', 'squid', 'ghostShip', 'sloop', 'whale', 'seaSerpent']) {
    const plain = go(type, 0);
    assert.ok(plain > 1 && near(go(type, 1), plain * M.hasteMult, 1e-6), type);
    assert.ok(near(go(type, 2), plain * M.hasteMult, 1e-6), `${type}, two drummers`);
  }
  assert.ok(near(go('raider', 1, { sunk: true }), go('raider', 0), 1e-6), 'sunk');
  for (const type of ['tuna', DATA.boss.id]) assert.ok(near(go(type, 1), go(type, 0), 1e-6), `${type} is not hurried`);
  const a = calm(d => { d.crowd.strength = 0; }), u = spawnFoe(a, 'raider', 300, 0);
  spawnFoe(a, 'drummer', 300, M.auraPx + 20); ticks(a, 10);
  assert.ok(near(far(a, u, 300), DATA.foes.raider.speedPxPerSec / 6, 1e-6), 'out of reach');
});

test('FOE-21 a War Drummer holds its distance and never shoots', () => {
  const s = calm(null, { god: false }), u = spawnFoe(s, 'drummer', 200, 0);
  ticks(s, 12 * HZ);
  assert.ok(Math.abs(Math.hypot(s.foes.x[0], s.foes.y[0]) - M.holdRangePx) < 1.5 && foeIndex(s, u) === 0);
  assert.equal(s.foeShots.n + s.bombs.n, 0);
  assert.equal(s.ship.hull, s.ship.maxHull);
});

test('FOE-22 a Bomb Barge lobs a bomb at where the ship is every bombSec; the ring stays put, it lands after bombFlightSec, and only a ship inside is hurt', () => {
  const lob = move => {
    const s = calm(null, { leg: 3, god: false });
    spawnFoe(s, 'barge', B.holdRangePx, 0); s.foes.spd[0] = 0;
    ticks(s, B.bombSec * HZ - 1); assert.equal(s.bombs.n, 0);
    step(s, IDLE); assert.equal(s.bombs.n, 1);
    assert.deepEqual([s.bombs.x[0], s.bombs.y[0], s.bombs.r[0]], [0, 0, B.bombBlastPx]);
    s.foes.hp[0] = 0; // its barge sinks: the bomb still lands
    ticks(s, B.bombFlightSec * HZ - 2, move);
    assert.equal(s.bombs.n, 1); assert.equal(s.ship.hull, s.ship.maxHull); assert.deepEqual([s.bombs.x[0], s.bombs.y[0]], [0, 0]);
    ticks(s, 2, move); assert.equal(s.bombs.n, 0);
    return s.ship.maxHull - s.ship.hull;
  };
  assert.equal(lob(IDLE), B.bombDamage);
  assert.equal(lob({ mx: 0, my: 1 }), 0, 'sailing on is enough to get out');
  const s = calm(null, { leg: 3, god: false }); // over an island, out of range, and no foe is hurt
  island(s, 70, 0, 24);
  spawnFoe(s, 'barge', B.holdRangePx, 0); s.foes.spd[0] = 0; const c = spawnFoe(s, 'crab', 0, 28); s.foes.spd[1] = 0; s.foes.dmg[1] = 0;
  ticks(s, (B.bombSec + B.bombFlightSec) * HZ);
  assert.equal(s.ship.maxHull - s.ship.hull, B.bombDamage, 'islands don\'t stop it');
  assert.equal(s.foes.hp[foeIndex(s, c)], DATA.foes.crab.hp * DATA.leg.hpMult[2]);
  const t = calm(null, { leg: 3 }); spawnFoe(t, 'barge', B.bombRangePx + 60, 0); t.foes.spd[0] = 0;
  ticks(t, 6 * HZ); assert.equal(t.bombs.n, 0, 'too far');
});

test('FOE-22 data check: every hull can get out of a bomb\'s ring in time, even from a standstill in seaweed', () => {
  for (const h of Object.values(DATA.hulls)) {
    const v = h.speedPxPerSec * (1 - DATA.terrain.seaweed.slowPct / 100), t = B.bombFlightSec, up = v / DATA.ship.accelPxPerSec2;
    assert.ok(v * (t - up / 2) > B.bombBlastPx + h.radiusPx + 10, h.name);
  }
});

test('FOE-23 a Snapper Turtle swims for openSec, then sits shut for shutSec taking half damage', () => {
  const s = calm(), u = spawnFoe(s, 'turtle', 400, 0), i = 0;
  ticks(s, T.openSec * HZ - 1);
  assert.equal(s.foes.act[i], 0);
  assert.ok(near(far(s, u, 400), T.speedPxPerSec * (T.openSec - 1 / HZ), 1e-6));
  let hp = s.foes.hp[i]; blast(s, s.foes.x[i], 0, 20, 10, 0); assert.ok(near(hp - s.foes.hp[i], 10));
  step(s, IDLE); assert.equal(s.foes.act[i], 1);
  const x = s.foes.x[i];
  hp = s.foes.hp[i]; const total = s.dmgTotal[0]; blast(s, x, 0, 20, 10, 0);
  assert.ok(near(hp - s.foes.hp[i], 10 * T.shutDamageMult) && near(s.dmgTotal[0] - total, 10 * T.shutDamageMult), 'and the results count what it really took');
  ticks(s, T.shutSec * HZ - 1); assert.equal(s.foes.act[i], 1); assert.equal(s.foes.x[i], x);
  step(s, IDLE); assert.equal(s.foes.act[i], 0);
});

const quiet = d => { for (const l of [1, 2, 3]) { const w = d.waves[`leg${l}`]; w.ratePerMin = [0, 0, 0, 0, 0]; w.elitesAtSec = []; if (w.swarm) w.swarm.atSec = []; } d.foes.tuna.everySec = 0; d.foes.gull.everySec = 0; d.flotsam.everySec = 0; };
test('FOE-24 a Crab Nest comes to the nearest island nearPx to farPx away, over the caps and off the sea stream, one to an island; with no island, none', () => {
  const nestRun = (leg, isle) => { const s = run(d => { quiet(d); d.caps.maxAlive = [0, 0, 0]; }, { waves: true, god: true, leg }); s.guns = []; if (isle) island(s, ...isle); return s; };
  const s = nestRun(2, [300, 0, 40]), sea0 = s.rng.sea.s;
  ticks(s, N.everySec * HZ - 1); assert.equal(count(s, 'crabNest'), 0);
  step(s, IDLE);
  assert.equal(count(s, 'crabNest'), 1); assert.deepEqual([s.foes.x[0], s.foes.y[0]], [300, 0]);
  assert.equal(s.rng.sea.s, sea0);
  const near1 = { kind: 'island', x: -300, y: 0, r: 24 };
  for (const order of [l => l.unshift(near1), l => l.push(near1)]) { const w = nestRun(2, [400, 0, 40]); order(w.terrain.all); ticks(w, N.everySec * HZ); assert.equal(w.foes.x[0], -300, 'the nearest island'); }
  ticks(s, N.everySec * HZ); assert.equal(count(s, 'crabNest'), 1, 'one to an island');
  assert.deepEqual([s.foes.x[0], s.foes.y[0]], [300, 0], 'it stays put');
  for (const [leg, isle] of [[1, [300, 0, 40]], [2, null], [2, [N.nearPx - 5, 0, 40]], [2, [N.farPx + 5, 0, 40]]]) { const t = nestRun(leg, isle); ticks(t, N.everySec * HZ); assert.equal(count(t, 'crabNest'), 0, `leg ${leg}, ${isle}`); }
});

test('FOE-24 a Crab Nest sends out a crab every broodSec on the near shore while the ship is near, under the caps, until it is sunk', () => {
  const s = calm(); island(s, 200, 0, 40);
  const u = spawnFoe(s, 'crabNest', 200, 0);
  assert.deepEqual([s.foes.x[0], s.foes.y[0]], [200, 0]);
  ticks(s, N.broodSec * HZ - 1); assert.equal(count(s, 'crab'), 0);
  step(s, IDLE); assert.equal(count(s, 'crab'), 1);
  assert.ok(near(s.foes.x[1], 200 - 40 - DATA.foes.crab.radiusPx - 1, 1e-6) && near(s.foes.y[1], 0, 1e-6));
  ticks(s, N.broodSec * HZ); assert.equal(count(s, 'crab'), 2);
  s.data.caps.maxAlive = [0, 0, 0]; ticks(s, N.broodSec * HZ); assert.equal(count(s, 'crab'), 2, 'capped');
  s.foes.hp[foeIndex(s, u)] = 0; step(s, IDLE);
  assert.equal(count(s, 'crabNest'), 0); assert.equal(s.coins.n, 1); assert.equal(gems(s), DATA.gems.value.large);
  const t = calm(); island(t, N.broodRangePx + 20, 0, 24); spawnFoe(t, 'crabNest', N.broodRangePx + 20, 0);
  ticks(t, 10 * HZ); assert.equal(count(t, 'crab'), 0, 'too far to bother');
  t.ship.x = -DATA.foe.recycleDistPx; ticks(t, 2); assert.equal(t.foes.n, 0, 'left behind, it is gone'); assert.equal(t.gems.n, 0);
});

test('FOE-24 GUN-15 a hook strikes a Crab Nest but never takes hold of it', () => {
  const most = type => {
    const s = run(d => { d.foes[type].hp = 1e6; d.foes[type].speedPxPerSec = 0; }, { weapons: [{ id: 'harpoonLine', level: 1 }], leg: 2, god: true });
    island(s, 100, 0, 24); spawnFoe(s, type, 100, 0);
    const hp = s.foes.hp[0]; let n = 0;
    for (let k = 0; k < 3 * HZ; k++) { step(s, IDLE); n = Math.max(n, s.harpoons.n); }
    assert.ok(s.foes.hp[0] < hp, type);
    if (type === 'crabNest') assert.deepEqual([s.foes.x[0], s.foes.y[0]], [100, 0]);
    return n;
  };
  assert.equal(most('crabNest'), 0);
  assert.equal(most('crab'), 1, 'and others are held');
});

test('TERR-8 FOE-24 what a foe sunk on land drops lies on the shore nearest the ship, where any hull collects it with no pickup upgrades', () => {
  for (const hull of Object.keys(DATA.hulls)) for (const r of DATA.terrain.island.radiiPx) for (const type of ['crabNest', 'gull']) {
    const s = calm(null, { hull }); island(s, 200, 0, r);
    spawnFoe(s, type, 200, 0); s.foes.x[0] = 200; s.foes.y[0] = 0; s.foes.hp[0] = 0;
    if (type === 'gull') s.foes.aux[0] = 7;
    step(s, IDLE);
    assert.ok(s.gems.n > 0 && s.coins.n === 1, type);
    for (const pool of [s.gems, s.coins]) for (let i = 0; i < pool.n; i++) assert.ok(near(pool.x[i], 200 - r - DATA.terrain.dropOutPx) && near(pool.y[i], 0) && !solidAt(s, pool.x[i], pool.y[i], 0));
    ticks(s, 6 * HZ, { mx: 1, my: 0 });
    assert.equal(s.gems.n + s.coins.n, 0, `${hull}, island ${r}, ${type}: all collected`);
  }
  const s = calm(); spawnFoe(s, 'crab', 200, 0); const x = s.foes.x[0]; s.foes.hp[0] = 0; step(s, IDLE);
  assert.ok(Math.abs(s.gems.x[0] - x) < 1, 'at sea, where it sank');
});

test('FOE-21 a drum hurries no gull, no other drummer and no harpoon\'s drag', () => {
  const path = (type, drum, weapons) => {
    const s = run(d => { d.crowd.strength = 0; if (weapons) d.foes[type].hp = 1e6; }, { leg: 3, god: true, ...(weapons ? { weapons } : {}) });
    if (!weapons) s.guns = [];
    const u = spawnFoe(s, type, 140, 0); if (drum) { spawnFoe(s, 'drummer', 140, 70); s.foes.hp[1] = 1e5; }
    const out = [];
    for (let k = 0; k < 30; k++) { step(s, IDLE); const i = foeIndex(s, u); if (!weapons || s.foes.pull[i]) out.push([s.foes.x[i], s.foes.y[i]]); }
    return out.map(([x, y]) => `${(x - out[0][0]).toFixed(6)},${(y - out[0][1]).toFixed(6)}`); // from where the hook took hold
  };
  for (const type of ['gull', 'drummer']) assert.deepEqual(path(type, true), path(type, false), type);
  const own = calm(), w = spawnFoe(own, 'drummer', 300, 0); ticks(own, HZ);
  assert.ok(near(far(own, w, 300), M.speedPxPerSec, 1e-6), 'nor itself');
  const hook = [{ id: 'harpoonLine', level: 1 }], held = path('whale', false, hook);
  assert.ok(held.length > 10, 'the hook holds it');
  assert.deepEqual(path('whale', true, hook), held);
});

const bombAt = (s, x, y, age = 0) => { const b = s.bombs, i = b.n++; b.sx[i] = 100; b.sy[i] = 0; b.x[i] = x; b.y[i] = y; b.age[i] = age; b.flight[i] = B.bombFlightSec; b.r[i] = B.bombBlastPx; b.dmg[i] = B.bombDamage; };
test('FOE-22 CREW-7 a bomb hits when the hull, not just its middle, is in the ring; it is a hit, so the Iron Figurehead cuts it', () => {
  const hurt = (off, mult = 1) => { const s = calm(null, { god: false }), R = DATA.hulls[s.hull].radiusPx; s.stats.hitMult = mult; bombAt(s, B.bombBlastPx + R + off, 0, B.bombFlightSec); step(s, IDLE); assert.equal(s.bombs.n, 0); return s.ship.maxHull - s.ship.hull; };
  assert.equal(hurt(-1), B.bombDamage);
  assert.equal(hurt(1), 0);
  assert.ok(near(hurt(-1, 0.5), B.bombDamage / 2));
});

test('FOE-22 DET-1 at most limits.bombs are in the air; none outlives its leg; the fingerprint sees them', () => {
  const s = calm(d => { d.limits.bombs = 2; }, { leg: 3, god: false });
  for (let k = 0; k < 4; k++) { spawnFoe(s, 'barge', B.holdRangePx, 30 * k - 45); s.foes.spd[k] = 0; }
  ticks(s, B.bombSec * HZ); assert.equal(s.bombs.n, 2);
  let lobs = 0; for (let k = 0; k < s.ev.n; k++) { if (s.ev.type[k] === EV.FOE_FIRE) lobs++; assert.notEqual(s.ev.type[k], EV.BOMB); }
  assert.equal(lobs, 2, 'one too many is never lobbed');
  const f0 = fingerprint(s); s.bombs.x[0] += 1; assert.notEqual(fingerprint(s), f0);
  const p = calm(); sailToPort(p); assert.equal(p.bombs.n, 0);
  const q = calm(); q.legTick = legSec(DATA, q.leg) * HZ - 1; step(q, IDLE); q.ship.x = q.storm.bx; q.ship.y = q.storm.by; bombAt(q, 900, 900);
  step(q, IDLE); assert.equal(q.bombs.n, 0, 'gone in port');
  bombAt(q, 900, 900); command(q, 'castOff'); assert.equal(q.bombs.n, 0, 'and on the next leg');
});
