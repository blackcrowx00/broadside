// GUN-11 and GUN-15 to GUN-17: the Harpoon Line, Boarding Crew and Signal Flares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, legSec, command, spawnFoe, dropCrate, weaponStats, applyUpgrade, results, fingerprint, isDiving, EV } from '../../web/engine/sim.js';
import { run, ticks, foeIndex, countEvents, near, sailToPort, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz, W = DATA.weapons, F = DATA.foes, DEG = Math.PI / 180;
const H = W.harpoonLine, B = W.boardingCrew, S = W.signalFlares, BOSS = DATA.boss.id;
const BIG = 1e6, T = sec => Math.round(sec * HZ);
const THREE = ['harpoonLine', 'boardingCrew', 'signalFlares'];
// Foes that sit still, soak up damage and (with `calm`) don't push each other apart.
const still = d => { for (const k in d.foes) { d.foes[k].speedPxPerSec = 0; d.foes[k].hp = BIG; } d.foes.squid.jetSpeedPxPerSec = d.foes.squid.driftSpeedPxPerSec = 0; d.boss.speedPxPerSec = 0; d.boss.volleySec = 1e9; d.xp.first = 1e9; };
const calm = d => { still(d); d.crowd.strength = 0; };
const only = (id, level = 1, patch = calm, opts = {}) => run(patch, { weapons: [{ id, level }], ...opts });
const hold = s => { for (const g of s.guns) g.timer = 1e12; }; // fires no more
const at = (s, uid) => foeIndex(s, uid);
const lost = (s, uid, hp = BIG) => hp - s.foes.hp[at(s, uid)];
const pos = (s, uid) => [s.foes.x[at(s, uid)], s.foes.y[at(s, uid)]];
const dive = (s, uid) => { s.foes.timer[at(s, uid)] = F.mermaid.diveEverySec; }; // under water from the next tick
const hooked = (s, uid) => s.foes.pull[at(s, uid)] > 0;
const aboard = s => Array.from({ length: s.boarders.n }, (_, i) => s.boarders.uid[i]).sort((a, b) => a - b);
// The leg's storm, with the wall far behind.
const storm = s => { s.legTick = T(legSec(DATA, s.leg)) - 1; step(s, IDLE); assert.equal(s.phase, 'storm'); };

test('GUN-2 GUN-15 GUN-16 GUN-17 the level tables: stats at every level', () => {
  const table = (id, keys, rows) => rows.forEach((want, k) => {
    const g = weaponStats(DATA, id, k + 1);
    assert.deepEqual(keys.map(x => Math.round(g[x] * 1e6) / 1e6), want, `${id} level ${k + 1}`);
  });
  table('harpoonLine', ['damage', 'cooldownSec', 'hooks', 'pullPx', 'dragDamage'],
    [[30, 3, 1, 70, 10], [40, 3, 1, 70, 10], [40, 3, 1, 90, 10], [40, 3, 2, 90, 10], [40, 2.55, 2, 90, 10], [40, 2.55, 2, 90, 18], [60, 2.55, 2, 90, 18], [60, 2.55, 3, 90, 18]]);
  table('boardingCrew', ['damage', 'cooldownSec', 'boarders', 'leapPx', 'aboardSec'],
    [[5, 6, 2, 80, 4], [6, 6, 2, 80, 4], [6, 6, 3, 80, 4], [6, 6, 3, 100, 4], [6, 6, 3, 100, 6], [6, 6, 4, 100, 6], [8, 6, 4, 100, 6], [8, 4.8, 4, 100, 6]]);
  table('signalFlares', ['damage', 'cooldownSec', 'flares', 'patchPx', 'burnSec'],
    [[5, 2, 1, 18, 3], [7, 2, 1, 18, 3], [7, 2, 2, 18, 3], [7, 2, 2, 22, 3], [7, 1.8, 2, 22, 3], [7, 1.8, 2, 22, 4], [10, 1.8, 2, 22, 4], [10, 1.8, 3, 22, 4]]);
});

test('GUN-11 no diving mermaid is targeted or hurt, crates never are, tuna and the boss are', () => {
  for (const id of THREE) {
    const flares = id === 'signalFlares', d0 = flares ? S.distPx[0] : 60;
    const s = only(id, 1, d => { calm(d); d.foes.mermaid.diveSec = 4.9; });
    const m = spawnFoe(s, 'mermaid', d0, 0);
    dive(s, m);
    dropCrate(s, d0, 5);
    ticks(s, T(2));
    assert.ok(isDiving(s, at(s, m)));
    assert.equal(lost(s, m), 0, `${id}: nothing hurts her under water`);
    assert.equal(s.crates.n, 1, `${id}: the crate is untouched`);
    if (!flares) assert.ok(s.guns[0].timer <= 0, `${id}: stays ready`);
    for (const type of ['tuna', BOSS]) {
      const t = only(id);
      const u = spawnFoe(t, type, d0, 0);
      ticks(t, T(1.2));
      assert.ok(lost(t, u, type === BOSS ? DATA.boss.hp : BIG) > 0, `${id} hurts ${type}`);
    }
  }
});

test('GUN-11 no random draws, in play and in what stays in play', () => {
  const s = run(calm, { weapons: THREE.map(id => ({ id, level: 8 })) });
  for (let k = 0; k < 30; k++) spawnFoe(s, 'raider', Math.cos(k) * (40 + 3 * k), Math.sin(k) * (40 + 3 * k));
  const before = JSON.stringify(s.rng);
  ticks(s, T(12));
  assert.equal(s.dmgTotal.filter(v => v > 0).length, 3);
  assert.equal(JSON.stringify(s.rng), before);
});

test('GUN-11 damage × the multiplier, fixed when it is thrown, leapt or fired, and credited to that weapon', () => {
  for (const [id, want] of [['harpoonLine', H.damage], ['boardingCrew', B.damage * 8], ['signalFlares', S.damage * 6]]) {
    const s = only(id);
    s.stats.damageMult = 2;
    const u = spawnFoe(s, 'raider', S.distPx[0], 0);
    step(s, IDLE);
    hold(s);
    s.stats.damageMult = 50;
    ticks(s, T(5));
    assert.equal(lost(s, u), want * 2, id);
    const [r, ...rest] = results(s).damage;
    assert.deepEqual([r.id, r.name, r.total, rest.length], [id, W[id].name, want * 2, 0]);
  }
  // The drag damage is fixed at the throw too.
  const s = only('harpoonLine');
  s.stats.damageMult = 2;
  spawnFoe(s, 'whale', 120, 0);
  const by = spawnFoe(s, 'raider', 100, 0);
  s.foes.hp[at(s, by)] = 1000; // the whale is the toughest
  step(s, IDLE);
  s.stats.damageMult = 50;
  ticks(s, 10);
  assert.equal(lost(s, by, 1000), H.dragDamage * 2);
});

test('GUN-11 order in a tick: shots, then harpoon lines, boarders and flares; a foe sunk earlier in the tick can\'t be hit again, so it sinks once and drops once', () => {
  // A foe with 3 hit points left, all three due to hit it on this very tick.
  const s = run(d => { calm(d); d.foes.raider.coinChance = 1; }, { weapons: THREE.map(id => ({ id, level: 1 })) });
  const u = spawnFoe(s, 'raider', S.distPx[0], 0);
  s.guns[0].timer = 1e12;
  step(s, IDLE); // the boarder lands, the flare flies: both hit at tick 1 + 30
  hold(s);
  ticks(s, 29);
  s.foes.hp[at(s, u)] = 3;
  s.guns[0].timer = 0; // and the harpoon is thrown on that tick, first
  step(s, IDLE);
  assert.equal(at(s, u), -1);
  assert.deepEqual([s.ship.sunk, s.gems.n, s.coins.n], [1, 1, 1]);
  assert.deepEqual(results(s).damage.map(x => x.total), [3, 0, 0], 'the first to hit gets the credit, and only 3');
  // Without the harpoon the boarder comes before the flare.
  const t = run(calm, { weapons: ['signalFlares', 'boardingCrew'].map(id => ({ id, level: 1 })) });
  const v = spawnFoe(t, 'raider', S.distPx[0], 0);
  step(t, IDLE);
  hold(t);
  ticks(t, 29);
  t.foes.hp[at(t, v)] = 3;
  step(t, IDLE);
  assert.deepEqual(Object.fromEntries(results(t).damage.map(x => [x.id, x.total])), { signalFlares: 0, boardingCrew: 3 });
});

test('GUN-11 Cast Off clears hooks, boarders and flares; the port and a level-up picker stop them all (MOVE-10)', () => {
  const s = run(d => { calm(d); d.storm.buoyDistPx = 30; d.foes.whale.touchDamage = 0; }, { weapons: THREE.map(id => ({ id, level: 8 })), god: true });
  for (let k = 0; k < 6; k++) spawnFoe(s, 'whale', 60 + 15 * k, 20);
  ticks(s, 3);
  assert.ok(s.harpoons.n && s.boarders.n && s.flares.n);
  const n = s.flareCount;
  sailToPort(s);
  assert.equal(s.mode, 'port');
  const f = fingerprint(s);
  ticks(s, 60);
  assert.equal(fingerprint(s), f, 'nothing moves in port');
  command(s, 'castOff');
  assert.deepEqual([s.harpoons.n, s.boarders.n, s.flares.n, s.shots.n], [0, 0, 0, 0]);
  assert.ok(s.flareCount >= n, 'the flares are counted for the whole run');
  // On the new leg a foe in an old slot is nobody's.
  hold(s);
  const u = spawnFoe(s, 'raider', 60, 0), hp = s.foes.hp[0];
  ticks(s, 60);
  assert.equal(s.foes.hp[at(s, u)], hp);
  assert.deepEqual(pos(s, u), [60, 0]);
});

// --- Harpoon Line ---------------------------------------------------------------

test('GUN-15 a throw goes at the toughest targetable foes within rangePx (most hit points left, then nearer, then the lower id), one hook each; spare hooks aren\'t thrown', () => {
  const s = only('harpoonLine', 8); // 3 hooks
  const put = (x, y, hp) => { const u = spawnFoe(s, 'raider', x, y); s.foes.hp[at(s, u)] = hp; return u; };
  put(H.rangePx + 1, 0, 9000);         // out of range
  const c = put(0, 100, 500), a = put(-140, 0, 800), b2 = put(0, -100, 500), b1 = put(90, 0, 500), low = put(40, 0, 100);
  step(s, IDLE);
  assert.ok(hooked(s, a), 'the toughest, far as it is');
  assert.ok(hooked(s, b1), 'then the nearer of three equals');
  assert.ok(hooked(s, c) && !hooked(s, b2), 'then, just as near, the lower id');
  assert.ok(!hooked(s, low), 'the nearest foe of all is not tough enough');
  assert.equal(countEvents(s, EV.HARPOON), 3);
  // One foe: one hook, the spares stay aboard and the cooldown runs.
  const t = only('harpoonLine', 8);
  const u = spawnFoe(t, 'raider', 60, 0);
  step(t, IDLE);
  assert.equal(countEvents(t, EV.HARPOON), 1);
  assert.equal(lost(t, u), 60, 'hit once');
  assert.ok(near(t.guns[0].timer, 2.55));
  // No target: it stays ready.
  const e = only('harpoonLine');
  spawnFoe(e, 'raider', H.rangePx + 1, 0);
  ticks(e, 30);
  assert.equal(e.guns[0].timer, 0);
});

test('GUN-15 a foe already on a hook is skipped; with every foe hooked the line stays ready', () => {
  const s = only('harpoonLine');
  const a = spawnFoe(s, 'raider', 140, 0), b = spawnFoe(s, 'raider', 0, 140);
  s.foes.hp[at(s, a)] = 5000; s.foes.hp[at(s, b)] = 1000;
  step(s, IDLE);
  assert.ok(hooked(s, a));
  s.guns[0].timer = 0;
  step(s, IDLE);
  assert.ok(hooked(s, b), 'a is still tougher, but on a hook');
  assert.equal(lost(s, a, 5000), H.damage);
  s.guns[0].timer = 0;
  step(s, IDLE);
  assert.equal(s.guns[0].timer, 0, 'nobody free: stays ready');
});

test('GUN-15 the hook hits at once; from the next tick the foe is pulled straight to the ship at pullPx ÷ pullSec for pullSec, whatever its own movement or a slow', () => {
  const N = T(H.pullSec), per = H.pullPx / N;
  for (const [type, slow] of [['raider', 0], ['seaHorse', 0], ['sloop', 0], ['squid', 0], ['raider', 40]]) {
    const s = run(d => { d.xp.first = 1e9; d.crowd.strength = 0; for (const k in d.foes) d.foes[k].hp = BIG; }, { weapons: [{ id: 'harpoonLine', level: 1 }] });
    const u = spawnFoe(s, type, 120, 0);
    step(s, IDLE);
    assert.equal(lost(s, u), H.damage, 'at once');
    hold(s);
    if (slow) { s.foes.slowPct[0] = slow; s.foes.slowLeft[0] = 1; }
    let [x, y] = pos(s, u);
    for (let k = 1; k <= N; k++) {
      step(s, IDLE);
      const [nx, ny] = pos(s, u);
      assert.ok(near(Math.hypot(nx - x, ny - y), per, 1e-9), `${type}: tick ${k} moves ${Math.hypot(nx - x, ny - y)}`);
      assert.ok(near(Math.hypot(x, y) - Math.hypot(nx, ny), per, 1e-9), 'straight at the ship');
      [x, y] = [nx, ny];
    }
    assert.ok(!hooked(s, u) && s.harpoons.n === 0, `${type}: let go after pullSec`);
    step(s, IDLE);
    assert.ok(Math.hypot(pos(s, u)[0] - x, pos(s, u)[1] - y) < per * 0.9, `${type}: its own movement again`);
  }
});

test('GUN-15 while dragged, a foe\'s timers, gun, touch damage and crowd pushes carry on', () => {
  const s = run(d => { d.xp.first = 1e9; d.foes.sloop.hp = BIG; }, { weapons: [{ id: 'harpoonLine', level: 1 }] });
  spawnFoe(s, 'sloop', 140, 0);
  s.foes.timer[0] = F.sloop.shotSec - 10 / HZ;
  ticks(s, 12);
  assert.ok(hooked(s, s.foes.uid[0]));
  assert.equal(s.foeShots.n, 1, 'it fired while on the hook');
  // Touch damage and pushes: a hooked foe on the ship (stopPx 0, so the hook holds), beside another foe.
  const t = run(d => { calm(d); d.crowd.strength = 120; d.weapons.harpoonLine.stopPx = 0; }, { weapons: [{ id: 'harpoonLine', level: 1 }] });
  const u = spawnFoe(t, 'crab', 16, 0);
  t.foes.hp[0] = 2 * BIG;
  spawnFoe(t, 'crab', 16, 3);
  ticks(t, 5);
  assert.ok(hooked(t, u));
  assert.ok(t.ship.hull < t.ship.maxHull, 'it still hurts the ship');
  assert.ok(pos(t, u)[1] < 0, 'and is still pushed aside');
});

test('GUN-15 the drag ends early within stopPx of the ship, when the foe sinks, or when it dives', () => {
  const near1 = only('harpoonLine');
  const a = spawnFoe(near1, 'raider', H.stopPx + 20, 0);
  step(near1, IDLE);
  hold(near1);
  ticks(near1, T(1));
  const d = pos(near1, a)[0];
  assert.ok(d <= H.stopPx && d > H.stopPx - H.pullPx / T(H.pullSec), `let go at ${d}`);
  assert.equal(near1.harpoons.n, 0);
  const on = only('harpoonLine');
  const c = spawnFoe(on, 'raider', H.stopPx - 2, 0);
  ticks(on, 3);
  assert.deepEqual([lost(on, c), ...pos(on, c), on.harpoons.n], [H.damage, H.stopPx - 2, 0, 0], 'already close: hit, not dragged');
  assert.deepEqual([on.ev.k[on.ev.type.indexOf(EV.HARPOON)], near1.ev.k[near1.ev.type.indexOf(EV.HARPOON)]], [0, 1], 'the drawing is told which throw drags');
  // Sinks in the drag.
  const s = only('harpoonLine');
  const b = spawnFoe(s, 'raider', 140, 0);
  ticks(s, 5);
  s.foes.hp[at(s, b)] = 0;
  step(s, IDLE); step(s, IDLE);
  assert.equal(s.harpoons.n, 0);
  assert.equal(s.gems.n, 1);
  // Dives: free from that tick on, and hurt by nothing.
  const m = only('harpoonLine');
  const u = spawnFoe(m, 'mermaid', 140, 0);
  ticks(m, 5);
  hold(m);
  const [x] = pos(m, u);
  dive(m, u);
  step(m, IDLE);
  assert.ok(isDiving(m, at(m, u)));
  assert.deepEqual([pos(m, u)[0], hooked(m, u), m.harpoons.n], [x, false, 0], 'not pulled on the tick she dives');
  ticks(m, T(F.mermaid.diveSec) + 5);
  assert.deepEqual([pos(m, u)[0], lost(m, u)], [x, H.damage], 'and not pulled again when she comes up');
});

test('GUN-15 every other targetable foe the dragged one overlaps takes dragDamage once a drag, up to limits.harpoonHitMemory foes; the dragged one takes none', () => {
  const s = only('harpoonLine');
  const big = spawnFoe(s, 'whale', 140, 0);
  s.foes.hp[at(s, big)] = 2 * BIG;
  const under = spawnFoe(s, 'mermaid', 100, 12);
  const line = [spawnFoe(s, 'raider', 125, 5), spawnFoe(s, 'tuna', 100, -10), spawnFoe(s, 'crab', 90, 0)];
  const beside = spawnFoe(s, 'raider', 100, 18 + 6 + 1);
  dive(s, under);
  step(s, IDLE);
  hold(s);
  assert.deepEqual(line.map(u => lost(s, u)), [0, 0, 0], 'the drag starts on the next tick');
  ticks(s, T(1));
  assert.deepEqual(line.map(u => lost(s, u)), [10, 10, 10], 'once each, though it overlaps them for many ticks');
  assert.equal(lost(s, beside), 0, 'not overlapped');
  assert.equal(lost(s, under), 0, 'a diving mermaid is passed over');
  assert.equal(lost(s, big, 2 * BIG), H.damage);
  // A second drag hurts them again.
  s.foes.x[at(s, big)] = 140;
  s.guns[0].timer = 0;
  step(s, IDLE); hold(s); ticks(s, T(1));
  assert.deepEqual(line.map(u => lost(s, u)), [20, 20, 20]);
  // The memory: 12 foes and no more.
  const t = only('harpoonLine');
  const w = spawnFoe(t, 'whale', 140, 0);
  t.foes.hp[0] = 2 * BIG;
  const crowd = [];
  for (let k = 0; k < 20; k++) crowd.push(spawnFoe(t, 'raider', 120, k - 10));
  step(t, IDLE); hold(t); ticks(t, T(1));
  assert.equal(DATA.limits.harpoonHitMemory, 12);
  assert.equal(crowd.filter(u => lost(t, u) === H.dragDamage).length, 12);
  assert.equal(crowd.filter(u => lost(t, u) === 0).length, 8);
  assert.ok(at(t, w) >= 0);
  // The boss can be the one overlapped.
  const b = only('harpoonLine', 1, d => { calm(d); d.boss.hp = 100; });
  spawnFoe(b, 'raider', 100, 0);
  const boss = spawnFoe(b, BOSS, 70, 20);
  ticks(b, 20);
  assert.equal(lost(b, boss, 100), H.dragDamage);
});

test('GUN-15 the boss takes the hit but is never dragged; elites are; tuna are, then swim on along their old heading', () => {
  const s = only('harpoonLine');
  const boss = spawnFoe(s, BOSS, 120, 0);
  ticks(s, 20);
  assert.deepEqual([lost(s, boss, DATA.boss.hp), ...pos(s, boss), s.harpoons.n], [H.damage, 120, 0, 0]);
  assert.equal(countEvents(s, EV.HARPOON), 1);
  const e = only('harpoonLine');
  const elite = spawnFoe(e, 'seaSerpent', 140, 0);
  ticks(e, 1 + T(H.pullSec));
  assert.ok(near(pos(e, elite)[0], 140 - H.pullPx, 1e-6));
  const t = run(d => { d.foes.tuna.hp = BIG; }, { weapons: [{ id: 'harpoonLine', level: 1 }] });
  const tuna = spawnFoe(t, 'tuna', 0, 130);
  t.foes.hx[0] = 1; t.foes.hy[0] = 0; // swimming east past the ship
  step(t, IDLE); hold(t);
  const [x] = pos(t, tuna);
  ticks(t, T(H.pullSec));
  assert.ok(pos(t, tuna)[1] < 70 && near(Math.hypot(...pos(t, tuna)), Math.hypot(x, 130) - H.pullPx, 1e-6));
  const y = pos(t, tuna)[1], x1 = pos(t, tuna)[0];
  ticks(t, HZ);
  assert.ok(near(pos(t, tuna)[0] - x1, F.tuna.speedPxPerSec, 1e-6) && near(pos(t, tuna)[1], y, 1e-9));
});

test('GUN-15 a hook never carries over to a new foe in the same pool slot, a recycled foe is let go (FOE-6), and a hooked foe the storm wall takes drops nothing', () => {
  const s = only('harpoonLine');
  spawnFoe(s, 'raider', 140, 0);
  ticks(s, 5);
  hold(s);
  s.foes.hp[0] = 0;
  step(s, IDLE);
  assert.equal(s.foes.n, 0);
  const c = spawnFoe(s, 'raider', 140, 0);
  assert.equal(at(s, c), 0);
  ticks(s, 10);
  assert.deepEqual(pos(s, c), [140, 0], 'the new foe is not pulled');
  // Two on hooks; the first sinks and the second takes its slot: it is still pulled, by its own hook.
  const t = only('harpoonLine', 4);
  const a = spawnFoe(t, 'raider', 140, 0), b = spawnFoe(t, 'raider', 0, 140);
  ticks(t, 5);
  hold(t);
  t.foes.hp[at(t, a)] = 0;
  step(t, IDLE);
  assert.equal(at(t, b), 0);
  const y = pos(t, b)[1];
  step(t, IDLE);
  assert.ok(near(y - pos(t, b)[1], 90 / 30, 1e-9));
  assert.equal(t.harpoons.n, 1);
  // Recycled in mid-drag.
  t.foes.x[0] = DATA.foe.recycleDistPx + 100;
  step(t, IDLE);
  const p = pos(t, b);
  assert.ok(Math.hypot(...p) < 300 && !hooked(t, b) && t.harpoons.n === 0);
  ticks(t, 10);
  assert.deepEqual(pos(t, b), p);
  // The storm wall.
  const w = only('harpoonLine', 1, calm, { god: true });
  storm(w);
  const { ux, uy } = w.storm;
  const u = spawnFoe(w, 'raider', -ux * 100, -uy * 100);
  w.guns[0].timer = 0;
  ticks(w, 2);
  assert.ok(hooked(w, u));
  w.storm.wall = -50;
  step(w, IDLE);
  assert.equal(at(w, u), -1);
  step(w, IDLE);
  assert.deepEqual([w.harpoons.n, w.gems.n, w.ship.sunk], [0, 0, 0]);
});

// --- Boarding Crew ----------------------------------------------------------------

test('GUN-16 when ready, every boarder at home leaps to the nearest foes within leapPx, one each; with nobody home or no foe free it stays ready', () => {
  const s = only('boardingCrew', 3); // 3 boarders
  const far = spawnFoe(s, 'raider', 70, 0), mid = spawnFoe(s, 'raider', 0, 50), close = spawnFoe(s, 'raider', -40, 0), next = spawnFoe(s, 'raider', 0, -60);
  spawnFoe(s, 'raider', B.leapPx + 1, 0);
  step(s, IDLE);
  assert.deepEqual(aboard(s), [mid, close, next].sort((a, b) => a - b));
  assert.ok(near(s.guns[0].timer, B.cooldownSec));
  s.guns[0].timer = 0;
  ticks(s, 5);
  assert.equal(s.guns[0].timer, 0, 'nobody at home: stays ready');
  assert.ok(!aboard(s).includes(far));
  // Fewer foes than boarders: one each, the rest stay home.
  const t = only('boardingCrew', 3);
  const u = spawnFoe(t, 'raider', 60, 0);
  step(t, IDLE);
  assert.deepEqual(aboard(t), [u]);
  // The two at home go on the next cooldown, but not to a foe that has a boarder.
  t.guns[0].timer = 0;
  step(t, IDLE);
  assert.deepEqual([t.boarders.n, t.guns[0].timer], [1, 0], 'no foe free: stays ready');
  const v = spawnFoe(t, 'raider', 0, 60);
  step(t, IDLE);
  assert.deepEqual(aboard(t), [u, v]);
  // None in reach.
  const e = only('boardingCrew');
  spawnFoe(e, 'raider', B.leapPx + 1, 0);
  ticks(e, 10);
  assert.deepEqual([e.boarders.n, e.guns[0].timer], [0, 0]);
});

test('GUN-16 a boarder hits every hitIntervalSec from one interval after landing and goes home at aboardSec, a hit due on that tick first: 8 hits in 4 s', () => {
  const s = only('boardingCrew');
  const u = spawnFoe(s, 'raider', 60, 0);
  step(s, IDLE);
  hold(s);
  assert.equal(lost(s, u), 0, 'none at landing');
  const hits = [];
  for (let k = 1; k <= T(B.aboardSec) + 60; k++) { const h = lost(s, u); step(s, IDLE); if (lost(s, u) !== h) hits.push(k); if (k === T(B.aboardSec) - 1) assert.equal(s.boarders.n, 1); if (k === T(B.aboardSec)) assert.equal(s.boarders.n, 0, 'home at aboardSec'); }
  assert.deepEqual(hits, [30, 60, 90, 120, 150, 180, 210, 240]);
  assert.equal(lost(s, u), 8 * B.damage);
  assert.equal(s.foes.boarded[0], 0, 'the foe is free again');
  // Boarders ride along and don't slow the foe.
  const r = run(d => { d.xp.first = 1e9; d.foes.crab.hp = BIG; }, { weapons: [{ id: 'boardingCrew', level: 1 }] });
  spawnFoe(r, 'crab', 75, 0);
  ticks(r, 61);
  assert.ok(near(r.foes.x[0], 75 - F.crab.speedPxPerSec * 61 / HZ, 1e-6));
  assert.ok(near(r.boarders.x[0], r.foes.x[0]));
});

test('GUN-16 when his foe sinks, dives, swims off or gets past recallPx, he leaps to the nearest free foe within leapPx of himself and recallPx of the ship, that tick or the next; if none, home', () => {
  // Sunk earlier in the tick (a shot): he moves on in the same tick.
  const s = only('boardingCrew');
  const a = spawnFoe(s, 'raider', 70, 0), b = spawnFoe(s, 'raider', 140, 0), c = spawnFoe(s, 'raider', 120, 30);
  step(s, IDLE);
  hold(s);
  assert.deepEqual(aboard(s), [a]);
  s.foes.hp[at(s, a)] = 0;
  step(s, IDLE);
  assert.deepEqual(aboard(s), [c], 'the nearest to him, not to the ship');
  assert.equal(at(s, a), -1);
  const h0 = s.tick;
  ticks(s, 29);
  assert.equal(lost(s, c), 0);
  step(s, IDLE);
  assert.equal(lost(s, c), B.damage, 'first hit one interval after this landing');
  assert.equal(s.tick - h0, 30);
  // His own hit sinks it: he moves on that tick, and his time aboard still counts from leaving the ship.
  s.foes.hp[at(s, c)] = B.damage;
  ticks(s, 30);
  assert.deepEqual(aboard(s), [b]);
  assert.equal(s.ship.sunk, 2);
  ticks(s, T(B.aboardSec) - (s.tick - 1) - 1);
  assert.equal(s.boarders.n, 1);
  step(s, IDLE);
  assert.equal(s.boarders.n, 0);
  // Dives.
  const m = only('boardingCrew');
  const mer = spawnFoe(m, 'mermaid', 60, 0), by = spawnFoe(m, 'raider', 100, 0);
  step(m, IDLE);
  hold(m);
  dive(m, mer);
  step(m, IDLE);
  assert.deepEqual(aboard(m), [by]);
  // Too far from the ship: not back to that foe, nor to another too far off; home.
  const f = only('boardingCrew');
  const x = spawnFoe(f, 'raider', 60, 0);
  step(f, IDLE);
  hold(f);
  f.foes.x[0] = B.recallPx;
  spawnFoe(f, 'raider', B.recallPx + 5, 0);
  step(f, IDLE);
  assert.deepEqual(aboard(f), [x], 'at recallPx he stays');
  f.foes.x[0] = B.recallPx + 1;
  step(f, IDLE);
  assert.equal(f.boarders.n, 0);
  assert.equal(countEvents(f, EV.BOARDER_HOME), 1);
  // Sunk later in the tick, by the storm wall: the next tick.
  const w = only('boardingCrew', 1, calm, { god: true });
  storm(w);
  const { ux, uy } = w.storm;
  const p = spawnFoe(w, 'raider', -ux * 70, -uy * 70);
  w.guns[0].timer = 0;
  step(w, IDLE);
  hold(w);
  assert.deepEqual(aboard(w), [p]);
  const q = spawnFoe(w, 'raider', -ux * 20, -uy * 20);
  w.storm.wall = -50;
  step(w, IDLE);
  assert.equal(at(w, p), -1, 'the wall took it');
  assert.equal(w.gems.n, 0);
  step(w, IDLE);
  assert.deepEqual(aboard(w), [q]);
});

test('GUN-16 two boarders never share a foe, even when both lose theirs at once', () => {
  const s = only('boardingCrew');
  const a = spawnFoe(s, 'raider', 50, 0), b = spawnFoe(s, 'raider', 50, 10), c = spawnFoe(s, 'raider', 75, 5);
  step(s, IDLE);
  hold(s);
  assert.deepEqual(aboard(s), [a, b]);
  s.foes.hp[at(s, a)] = 0; s.foes.hp[at(s, b)] = 0;
  step(s, IDLE);
  assert.deepEqual(aboard(s), [c], 'one moves on, the other goes home');
  assert.equal(s.ship.sunk, 2);
});

test('GUN-16 the boss can be boarded, by one boarder; a tuna that swims off is left (FOE-14)', () => {
  const s = only('boardingCrew', 8);
  const boss = spawnFoe(s, BOSS, 70, 0);
  step(s, IDLE);
  hold(s);
  assert.deepEqual(aboard(s), [boss]);
  ticks(s, T(6));
  assert.equal(lost(s, boss, DATA.boss.hp), 12 * 8);
  const t = only('boardingCrew');
  spawnFoe(t, 'tuna', 60, 0);
  step(t, IDLE);
  hold(t);
  t.foes.x[0] = DATA.foe.recycleDistPx + 10;
  step(t, IDLE);
  assert.deepEqual([t.foes.n, t.boarders.n], [0, 0]);
});

test('GUN-16 a boarder never carries over to a new foe in the same pool slot, follows his own foe to a new slot, and leaves a recycled one (FOE-6)', () => {
  const s = only('boardingCrew', 1, d => { calm(d); d.slots.weapons = 1; });
  spawnFoe(s, 'raider', 60, 0);
  step(s, IDLE);
  hold(s);
  s.foes.hp[0] = 0;
  step(s, IDLE);
  assert.equal(s.boarders.n, 0);
  const c = spawnFoe(s, 'raider', 60, 0);
  ticks(s, 60);
  assert.deepEqual([at(s, c), lost(s, c), s.foes.boarded[0]], [0, 0, 0]);
  // The storm takes his foe after the boarder step, and a new foe spawns in that slot before the next one.
  const g = only('boardingCrew');
  spawnFoe(g, 'raider', 60, 0);
  step(g, IDLE); hold(g);
  g.foes.gone[0] = 2;
  g.foes.n = 0; // gone
  const n = spawnFoe(g, 'raider', 60, 0);
  step(g, IDLE);
  assert.deepEqual([aboard(g), g.boarders.landed[0]], [[n], g.tick], 'he may leap to it, as to any free foe, and lands afresh');
  // Slots shift: he stays with his own.
  const t = only('boardingCrew', 1, d => { calm(d); d.weapons.boardingCrew.boarders = 1; });
  const first = spawnFoe(t, 'raider', 75, 0), his = spawnFoe(t, 'raider', 40, 0);
  step(t, IDLE); hold(t);
  assert.deepEqual(aboard(t), [his]);
  t.foes.hp[at(t, first)] = 0;
  ticks(t, 30);
  assert.deepEqual([at(t, his), lost(t, his), t.foes.boarded[0]], [0, B.damage, 1]);
  // Recycled to a spot that happens to be within recallPx: he has left it all the same.
  t.foes.x[0] = DATA.foe.recycleDistPx + 50;
  step(t, IDLE);
  assert.deepEqual([t.boarders.n, t.foes.boarded[0]], [0, 0]);
});

// --- Signal Flares ------------------------------------------------------------------

test('GUN-17 each cooldown fires `flares` flares, foes or not; flare n of the run lands n × 137.5° from east, distPx[n mod 4] from where the ship was', () => {
  const s = only('signalFlares', 3); // 2 flares
  const land = [];
  let ship = [0, 0], seen = 0;
  for (let k = 0; k < T(S.cooldownSec) * 4 && land.length < 6; k++) {
    step(s, { mx: 1, my: 0.3 });
    if (s.flareCount > seen) {
      ship = [s.ship.x, s.ship.y];
      assert.equal(s.flareCount - seen, 2);
      for (let i = s.flares.n - 2; i < s.flares.n; i++) land.push([s.flares.num[i], s.flares.x[i] - ship[0], s.flares.y[i] - ship[1], s.tick]);
      seen = s.flareCount;
    }
  }
  assert.deepEqual(land.map(l => l[0]), [0, 1, 2, 3, 4, 5]);
  for (const [n, x, y] of land) {
    const a = n * 137.5 * DEG, d = S.distPx[n % 4];
    assert.ok(near(x, Math.cos(a) * d, 1e-9) && near(y, Math.sin(a) * d, 1e-9), `flare ${n}`);
  }
  assert.deepEqual(S.distPx, [35, 50, 65, 80]);
  assert.equal(land[2][3] - land[0][3], T(S.cooldownSec), 'the next pair after cooldownSec');
});

test('GUN-17 it lands after flightSec, burns at landing and every burnTickSec, and goes out at burnSec with no burn on that tick: 6 burns in 3 s', () => {
  const s = only('signalFlares');
  const on = spawnFoe(s, 'raider', S.distPx[0], 0);
  const edge = spawnFoe(s, 'raider', S.distPx[0], S.patchPx + F.raider.radiusPx - 0.1), off = spawnFoe(s, 'raider', S.distPx[0], S.patchPx + F.raider.radiusPx + 0.1);
  step(s, IDLE);
  hold(s);
  const burns = [];
  for (let k = 1; k <= 300; k++) { const h = lost(s, on); step(s, { mx: -1, my: 0 }); if (lost(s, on) !== h) { burns.push(k); assert.equal(lost(s, on) - h, S.damage); } }
  assert.deepEqual(burns, [30, 60, 90, 120, 150, 180], 'the ship sails off; the patch stays');
  assert.equal(lost(s, edge), 6 * S.damage, 'patchPx reaches a foe\'s body');
  assert.equal(lost(s, off), 0);
  assert.deepEqual([s.flares.n, countEvents(s, EV.FLARE_OUT)], [0, 1]);
  // Level 6: 4 s, 8 burns.
  const t = only('signalFlares', 6);
  const u = spawnFoe(t, 'raider', S.distPx[0], 0);
  step(t, IDLE); hold(t); ticks(t, 400);
  assert.equal(lost(t, u), 8 * 7);
});

test('GUN-17 patches overlap freely; a foe that comes in later burns from the next burn; a mermaid only while she is up', () => {
  const s = only('signalFlares', 1, d => { calm(d); d.weapons.signalFlares.distPx = [40]; d.weapons.signalFlares.cooldownSec = 1; });
  // Flares 0 and 1 land in different places; move the second onto the first.
  const u = spawnFoe(s, 'raider', 40, 0);
  ticks(s, 61);
  s.flares.x[1] = 40; s.flares.y[1] = 0;
  hold(s);
  ticks(s, 400);
  assert.equal(lost(s, u), 12 * S.damage, 'both burn it');
  const t = only('signalFlares');
  step(t, IDLE); hold(t);
  ticks(t, 65);
  const late = spawnFoe(t, 'mermaid', S.distPx[0], 0);
  t.foes.timer[0] = F.mermaid.diveEverySec - 40 / HZ; // up for the burn at 90, under for 120 to 180
  ticks(t, 200);
  assert.equal(lost(t, late), S.damage);
});

test('GUN-15 GUN-16 GUN-17 the pools hold every hook, boarder and flare a ship can have out at the shortest cooldown', () => {
  const L8 = id => weaponStats(DATA, id, 8), min = DATA.stats.minCooldownMult;
  const h = L8('harpoonLine'), b = L8('boardingCrew'), f = L8('signalFlares'), out = (n, life, cd) => n * Math.ceil(life / (cd * min));
  assert.ok(out(h.hooks, h.pullSec, h.cooldownSec) <= DATA.limits.harpoons);
  assert.ok(b.boarders <= DATA.limits.boarders);
  assert.ok(out(f.flares, f.flightSec + f.burnSec, f.cooldownSec) <= DATA.limits.flares);
  assert.deepEqual([DATA.limits.harpoons, DATA.limits.boarders, DATA.limits.flares], [8, 8, 64]);
});

test('GUN-1 CREW-3 cooldown cuts reach all three, and a card adds them ready to fire', () => {
  const s = run(calm);
  for (const id of THREE) assert.deepEqual(applyUpgrade(s, { kind: 'newWeapon', id }), { ok: true });
  assert.deepEqual(applyUpgrade(s, { kind: 'newCrew', id: 'powderMonkey' }), { ok: true });
  spawnFoe(s, 'whale', 60, 0);
  step(s, IDLE);
  for (const id of THREE) assert.ok(near(s.guns.find(g => g.id === id).timer, W[id].cooldownSec * 0.92), id);
  assert.deepEqual([s.harpoons.n, s.boarders.n, s.flares.n], [1, 1, 1]);
});
