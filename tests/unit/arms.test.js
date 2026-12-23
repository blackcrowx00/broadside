// GUN-11 to GUN-14: what the new weapons share, the Swivel Gun, Grapeshot and Chain Shot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, legSec, command, spawnFoe, dropCrate, weaponStats, applyUpgrade, results, EV } from '../../web/engine/sim.js';
import { run, ticks, foeIndex, countEvents, near, sailToPort, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz, DT = 1 / HZ, W = DATA.weapons, F = DATA.foes, DEG = Math.PI / 180;
const BIG = 1e6;
// Foes that sit still and soak up damage, so a test controls the targets.
const still = d => { for (const k in d.foes) { d.foes[k].speedPxPerSec = 0; d.foes[k].hp = BIG; } d.foes.squid.jetSpeedPxPerSec = d.foes.squid.driftSpeedPxPerSec = 0; d.xp.first = 1e9; };
const only = (id, level = 1, patch = still, opts = {}) => run(patch, { weapons: [{ id, level }], ...opts });
const hold = s => { for (const g of s.guns) g.timer = 1e12; }; // no more shots
const lost = (s, uid, hp = BIG) => hp - s.foes.hp[foeIndex(s, uid)];
const dive = (s, uid) => { s.foes.timer[foeIndex(s, uid)] = F.mermaid.diveEverySec; }; // goes under on the next tick
const angles = s => Array.from({ length: s.shots.n }, (_, i) => Math.atan2(s.shots.vy[i], s.shots.vx[i]) / DEG).sort((a, b) => a - b);
const THREE = ['swivelGun', 'grapeshot', 'chainShot'];

test('GUN-2 GUN-12 GUN-13 GUN-14 the level tables: stats at levels 1 and 8, one step at a time', () => {
  const at = (id, L, ...keys) => { const g = weaponStats(DATA, id, L); return keys.map(k => Math.round(g[k] * 1e6) / 1e6); };
  const table = (id, keys, rows) => rows.forEach((want, k) => assert.deepEqual(at(id, k + 1, ...keys), want, `${id} level ${k + 1}`));
  table('swivelGun', ['damage', 'cooldownSec', 'shots', 'pierce'],
    [[8, 0.3, 1, 1], [10, 0.3, 1, 1], [10, 0.255, 1, 1], [10, 0.255, 2, 1], [12, 0.255, 2, 1], [12, 0.255, 2, 2], [12, 0.21, 2, 2], [12, 0.21, 3, 2]]);
  table('grapeshot', ['damage', 'cooldownSec', 'rangePx', 'shots', 'pierce'],
    [[5, 1.4, 75, 5, 1], [5, 1.4, 75, 6, 1], [7, 1.4, 75, 6, 1], [7, 1.4, 90, 6, 1], [7, 1.19, 90, 6, 1], [7, 1.19, 90, 8, 1], [9, 1.19, 90, 8, 1], [9, 1.19, 90, 8, 2]]);
  table('chainShot', ['damage', 'cooldownSec', 'shots', 'pierce'],
    [[14, 2.6, 1, 5], [18, 2.6, 1, 5], [18, 2.6, 1, 7], [18, 2.21, 1, 7], [18, 2.21, 2, 7], [18, 2.21, 2, 9], [24, 2.21, 2, 9], [24, 2.21, 3, 9]]);
});

test('GUN-11 none of the three can target or hurt a diving mermaid, and each stays ready until she is up', () => {
  for (const id of THREE) {
    const s = only(id);
    const m = spawnFoe(s, 'mermaid', 50, 0);
    dive(s, m);
    ticks(s, 30);
    assert.equal(s.shots.n, 0, `${id}: no shot at a diving mermaid`);
    assert.ok(s.guns[0].timer <= 0, `${id}: stays ready`);
    // Another foe draws the fire; the shots pass over her.
    const back = spawnFoe(s, 'raider', 70, 0);
    step(s, IDLE);
    assert.ok(s.shots.n > 0, `${id}: fires at the raider`);
    ticks(s, 30);
    assert.equal(lost(s, m), 0, `${id}: she takes nothing under water`);
    assert.ok(lost(s, back) > 0, `${id}: the raider behind her is hit`);
    ticks(s, Math.ceil(F.mermaid.diveSec * HZ));
    s.foes.x[foeIndex(s, back)] = 5000; // gone from range: she is the only target now
    s.shots.n = 0; hold(s); s.guns[0].timer = 0;
    ticks(s, 40);
    assert.ok(lost(s, m) > 0, `${id}: up again, she can be hit`);
  }
});

test('GUN-11 tuna and the boss are targets like any foe; crates never are and shots pass over them', () => {
  for (const id of THREE) {
    const s = only(id);
    dropCrate(s, 40, 0);
    ticks(s, 30);
    assert.equal(s.shots.n, 0, `${id}: a crate draws no fire`);
    const t = spawnFoe(s, 'tuna', 60, 0);
    step(s, IDLE);
    assert.ok(s.shots.n > 0, `${id}: fires at a tuna`);
    ticks(s, 30);
    assert.ok(lost(s, t) > 0);
    assert.equal(s.crates.n, 1, 'the crate floats on');
    const b = only(id);
    const boss = spawnFoe(b, DATA.boss.id, 70, 0);
    ticks(b, 30);
    assert.ok(lost(b, boss, DATA.boss.hp) > 0, `${id}: hits the boss`);
  }
});

test('GUN-11 range measures to the foe\'s centre, the boss included', () => {
  for (const id of THREE) for (const type of ['raider', DATA.boss.id]) {
    const range = Math.min(W[id].rangePx, 160);
    const s = only(id, 1, d => { still(d); d.boss.speedPxPerSec = 0; });
    spawnFoe(s, type, range + 1, 0);
    step(s, IDLE);
    assert.equal(s.shots.n, 0, `${id}: ${type} centre just out of range`);
    const t = only(id, 1, d => { still(d); d.boss.speedPxPerSec = 0; });
    spawnFoe(t, type, range - 1, 0);
    step(t, IDLE);
    assert.ok(t.shots.n > 0, `${id}: ${type} centre just in range`);
  }
});

test('GUN-11 damage × the multiplier at the moment of firing, credited to the weapon that dealt it, and only what the foe had left', () => {
  for (const id of THREE) {
    const s = only(id);
    s.stats.damageMult = 1.5;
    const u = spawnFoe(s, 'raider', 60, 0);
    step(s, IDLE);
    hold(s);
    s.stats.damageMult = 99; // a change after firing doesn't touch shots in the air
    ticks(s, 40);
    const hits = lost(s, u) / (W[id].damage * 1.5);
    assert.ok(near(hits, Math.round(hits)) && hits >= 1, `${id}: ${hits} hits`);
    const r = results(s).damage;
    assert.deepEqual(r.map(x => x.id), [id]);
    assert.equal(r[0].name, W[id].name);
    assert.ok(near(r[0].total, lost(s, u)));
  }
  // Two weapons reach the same foe on the same tick: it sinks once, and the credit adds up to its hit points.
  const s = run(d => { still(d); d.foes.raider.hp = 6; }, { weapons: [{ id: 'swivelGun', level: 1 }, { id: 'grapeshot', level: 1 }] });
  spawnFoe(s, 'raider', 14, 0);
  ticks(s, 5);
  assert.equal(s.ship.sunk, 1);
  assert.equal(s.gems.n + s.ship.xp, 1, 'one gem');
  assert.ok(near(results(s).damage.reduce((a, x) => a + x.total, 0), 6));
});

test('GUN-11 the new weapons draw no random numbers', () => {
  const s = run(still, { weapons: THREE.map(id => ({ id, level: 8 })) });
  for (let k = 0; k < 12; k++) spawnFoe(s, 'raider', 20 + 9 * k, (k % 5) * 12 - 24);
  const before = JSON.stringify(s.rng);
  ticks(s, 5 * HZ);
  assert.ok(s.dmgTotal.filter(v => v > 0).length === 3, 'all three have hit');
  assert.equal(JSON.stringify(s.rng), before);
});

test('GUN-11 weapons fire in slot order', () => {
  for (const order of [THREE, [...THREE].reverse()]) {
    const s = run(still, { weapons: order.map(id => ({ id, level: 1 })) });
    spawnFoe(s, 'raider', 60, 0);
    step(s, IDLE);
    const seen = [];
    for (let i = 0; i < s.shots.n; i++) { const id = s.dmgIds[s.shots.src[i]]; if (seen.at(-1) !== id) seen.push(id); }
    assert.deepEqual(seen, order);
  }
});

test('GUN-11 Cast Off clears what is still in play', () => {
  const s = run(d => { still(d); d.storm.buoyDistPx = 30; }, { weapons: THREE.map(id => ({ id, level: 8 })), god: true });
  spawnFoe(s, 'whale', 60, 0);
  ticks(s, 2);
  assert.ok(s.shots.n > 0);
  sailToPort(s);
  assert.equal(s.mode, 'port');
  command(s, 'castOff');
  assert.equal(s.shots.n, 0);
  assert.equal(s.foes.n, 0);
});

test('GUN-12 the Swivel Gun fires only when a foe is within rangePx and ± arcDeg of the heading, along the heading', () => {
  const G = W.swivelGun;
  const at = (deg, dist = 80, heading = 0) => {
    const s = only('swivelGun');
    s.ship.heading = heading * DEG;
    spawnFoe(s, 'raider', Math.cos((heading + deg) * DEG) * dist, Math.sin((heading + deg) * DEG) * dist);
    step(s, IDLE);
    return s;
  };
  assert.equal(at(G.arcDeg + 1).shots.n, 0, 'just outside the arc');
  assert.equal(at(-G.arcDeg - 1).shots.n, 0);
  assert.equal(at(180).shots.n, 0, 'behind');
  for (const deg of [0, G.arcDeg - 0.5, 0.5 - G.arcDeg]) {
    const s = at(deg);
    assert.equal(s.shots.n, 1, `${deg}° off the bow`);
    assert.ok(near(angles(s)[0], 0, 1e-6), 'flies along the heading, not at the foe');
    assert.ok(near(Math.hypot(s.shots.vx[0], s.shots.vy[0]), G.shotSpeedPxPerSec));
  }
  const west = at(-15, 80, 178); // the arc across the ±180° line
  assert.equal(west.shots.n, 1);
  assert.ok(near(angles(west)[0], 178, 1e-6));
  // One volley per cooldownSec while a foe stays ahead.
  const s = at(0);
  s.ev.n = 0;
  let n = 0;
  for (let i = 0; i < 6 * HZ; i++) { s.ev.n = 0; step(s, IDLE); n += countEvents(s, EV.FIRE); }
  assert.equal(n, Math.round(6 / G.cooldownSec));
});

test('GUN-12 its balls fly side by side gapPx apart, centred on the ship, and one ball hits a foe once', () => {
  const G = W.swivelGun;
  for (const [level, shots] of [[1, 1], [4, 2], [8, 3]]) {
    const s = only('swivelGun', level);
    s.ship.heading = Math.PI / 2; // south: side by side is east to west
    spawnFoe(s, 'raider', 0, 100);
    step(s, IDLE);
    const xs = Array.from({ length: s.shots.n }, (_, i) => s.shots.x[i]).sort((a, b) => a - b);
    assert.equal(xs.length, shots);
    xs.forEach((x, k) => assert.ok(near(x, (k - (shots - 1) / 2) * G.gapPx, 1e-6), `level ${level}: ${xs}`));
  }
  // Level 6 pierces 2: through the first foe, once, and into the next.
  const s = only('swivelGun', 6, d => { still(d); d.weapons.swivelGun.gapPx = 0; });
  const a = spawnFoe(s, 'whale', 50, 0), b = spawnFoe(s, 'raider', 90, 0), c = spawnFoe(s, 'raider', 110, 0);
  step(s, IDLE);
  hold(s);
  ticks(s, HZ);
  assert.deepEqual([a, b, c].map(u => lost(s, u)), [24, 24, 0], '2 balls of 12 each');
});

test('GUN-13 Grapeshot fires shots pellets evenly over coneDeg, edge to edge, the middle on the nearest foe in range', () => {
  const G = W.grapeshot;
  const s = only('grapeshot');
  s.ship.heading = 0;
  spawnFoe(s, 'raider', 0, -60);       // the nearest: north
  spawnFoe(s, 'raider', 70, 0);
  step(s, IDLE);
  const got = angles(s);
  assert.equal(got.length, G.shots);
  got.forEach((a, k) => assert.ok(near(a, -90 - G.coneDeg / 2 + k * G.coneDeg / (G.shots - 1), 1e-6), `${got}`));
  assert.equal(countEvents(s, EV.FIRE), 1, 'one puff of smoke for the blast');
  // Several pellets can hit one big foe up close, each once.
  const t = only('grapeshot');
  const w = spawnFoe(t, 'whale', 27, 0);
  step(t, IDLE);
  hold(t);
  ticks(t, 40);
  assert.equal(lost(t, w), G.shots * G.damage);
  // Short range: pellets are gone after rangePx.
  const u = only('grapeshot');
  spawnFoe(u, 'raider', 74, 0);
  const far = spawnFoe(u, 'raider', 0, G.rangePx + F.raider.radiusPx + G.shotRadiusPx + 6);
  step(u, IDLE);
  hold(u);
  ticks(u, Math.ceil(G.rangePx / G.shotSpeedPxPerSec * HZ) + 1);
  assert.equal(u.shots.n, 0);
  assert.equal(lost(u, far), 0);
});

test('GUN-14 Chain Shot goes at the farthest foes in the reference view and range, one chain each, spare chains not fired', () => {
  const s = only('chainShot', 8);
  assert.equal(s.guns[0].shots, 3);
  spawnFoe(s, 'raider', 150, 0);
  spawnFoe(s, 'raider', 0, 60);
  spawnFoe(s, 'raider', 0, DATA.view.refH / 2 + 5); // off the reference view
  step(s, IDLE);
  assert.equal(s.shots.n, 2, 'two foes, two chains');
  assert.ok(near(Math.atan2(s.shots.vy[0], s.shots.vx[0]), 0) && near(Math.atan2(s.shots.vy[1], s.shots.vx[1]), Math.PI / 2), 'farthest first');
  spawnFoe(s, 'raider', -80, 0); spawnFoe(s, 'raider', -100, 0);
  s.shots.n = 0; s.guns[0].timer = 0;
  step(s, IDLE);
  assert.equal(s.shots.n, 3, 'never more than its chains');
});

test('GUN-14 a chain is a shot with a big radius that goes on through up to pierce foes, each hit once', () => {
  const G = W.chainShot;
  const s = only('chainShot');
  const line = [];
  for (let k = 0; k < 7; k++) line.push(spawnFoe(s, 'raider', 40 + 18 * k, (k % 2 ? 1 : -1) * 12)); // off the line, inside radius 8 + 6
  for (const u of line) s.foes.y[foeIndex(s, u)] = Math.sign(s.foes.y[foeIndex(s, u)]) * 13;
  spawnFoe(s, 'whale', 159, 0); // what it aims at
  step(s, IDLE);
  hold(s);
  ticks(s, 2 * HZ);
  assert.deepEqual(line.map(u => lost(s, u)), line.map((_, k) => (k < G.pierce ? G.damage : 0)));
  assert.equal(s.shots.n, 0, 'gone after its last foe');
  // At level 8 it pierces 9 and still remembers them all.
  assert.ok(weaponStats(DATA, 'chainShot', 8).pierce <= DATA.limits.shotHitMemory);
});

test('GUN-14 a slowed foe\'s own movement (steering, sway, dash, charge) is × (1 − slowPct ÷ 100) for slowSec, from the next tick; its timers and gun are not slowed', () => {
  const G = W.chainShot, K = 1 - G.slowPct / 100, N = Math.round(G.slowSec * HZ);
  // Two copies of the same foe, one slowed: compare how far each goes.
  const pair = (type, timer = 0) => [true, false].map(slow => {
    const s = run(d => { d.xp.first = 1e9; });
    hold(s);
    const u = spawnFoe(s, type, 120, 0), i = foeIndex(s, u);
    s.foes.timer[i] = timer;
    if (slow) { s.foes.slowPct[i] = G.slowPct; s.foes.slowLeft[i] = G.slowSec; }
    return s;
  });
  for (const [type, timer] of [['raider', 0], ['squid', 0], ['whale', F.whale.chargeEverySec], ['tuna', 0], ['mermaid', 0]]) {
    const [a, b] = pair(type, timer);
    step(a, IDLE); step(b, IDLE);
    assert.ok(near(120 - a.foes.x[0], (120 - b.foes.x[0]) * K, 1e-9) && b.foes.x[0] < 120, `${type}: its step is × ${K}`);
    assert.equal(a.foes.timer[0], b.foes.timer[0], `${type}: its timers run on`);
    assert.equal(a.foes.act[0], b.foes.act[0]);
  }
  const [h, h2] = pair('seaHorse');
  step(h, IDLE); step(h2, IDLE);
  assert.ok(near(h.foes.y[0], h2.foes.y[0] * K) && h2.foes.y[0] !== 0, 'its sway too');
  const [p, p2] = pair('sloop');
  ticks(p, N); ticks(p2, N);
  assert.equal(p.foes.timer[0], p2.foes.timer[0], 'a slowed sloop loads its gun as fast');
  // How long: exactly slowSec, then full speed.
  const [r] = pair('raider');
  let at = [r.foes.x[0]];
  for (let k = 0; k < N + 2; k++) { step(r, IDLE); at.push(r.foes.x[0]); }
  const steps = at.slice(1).map((x, k) => at[k] - x), full = F.raider.speedPxPerSec * DT;
  assert.ok(steps.slice(0, N).every(v => near(v, full * K, 1e-9)) && steps.slice(N).every(v => near(v, full, 1e-9)));
  // The hit itself: it moves at full speed on the tick it is hit, slower from the next.
  const s = only('chainShot', 1, d => { d.foes.raider.hp = BIG; d.xp.first = 1e9; });
  const u = spawnFoe(s, 'raider', 60, 0);
  let x = s.foes.x[0], moved;
  for (let k = 0; k < HZ && !lost(s, u); k++) { x = s.foes.x[0]; step(s, IDLE); moved = x - s.foes.x[0]; }
  assert.ok(near(moved, full, 1e-9) && s.foes.slowLeft[0] > 0);
  x = s.foes.x[0]; step(s, IDLE);
  assert.ok(near(x - s.foes.x[0], full * K, 1e-9));
});

test('GUN-14 crowd pushes are not slowed', () => {
  const push = slow => {
    const s = run(still);
    hold(s);
    const a = spawnFoe(s, 'crab', 60, 0); spawnFoe(s, 'crab', 63, 0);
    if (slow) { s.foes.slowPct[0] = 100; s.foes.slowLeft[0] = 1; }
    step(s, IDLE);
    return s.foes.x[foeIndex(s, a)] - 60;
  };
  assert.ok(push(false) < 0);
  assert.equal(push(true), push(false));
});

test('GUN-14 slows don\'t add up: a new hit replaces the old one only if it is at least as strong; the boss is hurt but never slowed', () => {
  const hit = (pct0, left0, pct) => {
    const s = only('chainShot', 1, d => { still(d); d.weapons.chainShot.slowPct = pct; });
    const u = spawnFoe(s, 'raider', 20, 0), i = foeIndex(s, u);
    s.foes.slowPct[i] = pct0; s.foes.slowLeft[i] = left0;
    for (let k = 0; k < 30 && !lost(s, u); k++) step(s, IDLE);
    assert.ok(lost(s, u) > 0);
    return [s.foes.slowPct[i], s.foes.slowLeft[i]];
  };
  const { slowPct, slowSec } = W.chainShot;
  assert.deepEqual(hit(slowPct, 0.7, slowPct), [slowPct, slowSec], 'the same again: starts over');
  assert.deepEqual(hit(20, 5, slowPct), [slowPct, slowSec], 'a stronger one takes over, even if shorter');
  const [pct, left] = hit(100, 5, slowPct);
  assert.ok(pct === 100 && left > 4, 'a weaker one changes nothing');
  assert.deepEqual(hit(100, 0, slowPct), [slowPct, slowSec], 'an old slow that has run out doesn\'t count');
  const b = only('chainShot');
  const boss = spawnFoe(b, DATA.boss.id, 60, 0);
  ticks(b, 40);
  const i = foeIndex(b, boss);
  assert.ok(lost(b, boss, DATA.boss.hp) >= W.chainShot.damage);
  assert.equal(b.foes.slowLeft[i], 0);
});

test('GUN-14 a slow never carries over to a new foe in the same pool slot, moves with its foe, and lasts through a recycle (FOE-6, FOE-17)', () => {
  const s = run(still);
  hold(s);
  const a = spawnFoe(s, 'raider', 100, 0), b = spawnFoe(s, 'raider', 0, 60);
  const slow = u => s.foes.slowLeft[foeIndex(s, u)];
  s.foes.slowPct[foeIndex(s, b)] = 40; s.foes.slowLeft[foeIndex(s, b)] = 1;
  s.foes.hp[foeIndex(s, a)] = 0;
  step(s, IDLE); // a sinks; b takes its slot
  assert.equal(foeIndex(s, b), 0);
  assert.ok(near(slow(b), 1 - DT), 'the slow moved with b');
  s.foes.hp[0] = 0;
  step(s, IDLE);
  const c = spawnFoe(s, 'raider', 100, 0);
  assert.equal(foeIndex(s, c), 0, 'the same slot');
  assert.equal(slow(c), 0, 'a fresh foe is not slowed');
  // Recycled: a timer, so it carries on.
  s.foes.slowPct[0] = 40; s.foes.slowLeft[0] = 1;
  s.foes.x[0] = DATA.foe.recycleDistPx + 50;
  step(s, IDLE);
  assert.ok(Math.abs(s.foes.x[0]) < 300, 'recycled');
  assert.ok(near(slow(c), 1 - DT));
});

test('GUN-14 a foe the chain sinks drops its loot; a slowed foe behind the storm wall sinks with none (STORM-5)', () => {
  const s = only('chainShot', 1, d => { still(d); d.foes.raider.hp = W.chainShot.damage; d.foes.raider.coinChance = 1; });
  spawnFoe(s, 'raider', 100, 0);
  ticks(s, HZ);
  assert.deepEqual([s.ship.sunk, s.gems.n, s.coins.n], [1, 1, 1]);
  const t = run(still, { god: true });
  hold(t);
  t.legTick = Math.round(legSec(DATA, t.leg) * HZ) - 1;
  step(t, IDLE);
  assert.equal(t.phase, 'storm');
  const u = spawnFoe(t, 'raider', t.ship.x - t.storm.ux * 210, t.ship.y - t.storm.uy * 210);
  t.foes.slowPct[0] = 40; t.foes.slowLeft[0] = 1;
  step(t, IDLE);
  assert.equal(foeIndex(t, u), -1);
  assert.equal(t.gems.n, 0);
});

test('GUN-2 GUN-12 GUN-13 GUN-14 taken from a card, each goes in the next slot, ready to fire', () => {
  const s = run(still);
  for (const id of THREE) assert.deepEqual(applyUpgrade(s, { kind: 'newWeapon', id }), { ok: true });
  assert.deepEqual(s.guns.map(g => [g.id, g.timer]).slice(1), THREE.map(id => [id, 0]));
});
