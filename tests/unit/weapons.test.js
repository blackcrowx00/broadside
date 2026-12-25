// GUN-2, GUN-6 to GUN-8 and GUN-10: weapon slots and levels, Powder Kegs,
// Parrot Familiar, Mortar and the gun.mode switch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, spawnFoe, weaponStats, applyUpgrade, upgradePool, EV } from '../../web/engine/sim.js';
import { run, ticks, foeIndex, countEvents, near, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz;
const W = DATA.weapons;
// Foes that sit still and soak up damage, so a test controls the targets.
const still = d => { for (const k in d.foes) { d.foes[k].speedPxPerSec = 0; d.foes[k].hp = 1e9; } };
const cannonsOff = s => { s.guns.find(g => g.id === 'deckCannons').timer = 1e12; };
const gun = (s, id) => s.guns.find(g => g.id === id);
const lost = (s, uid) => 1e9 - s.foes.hp[foeIndex(s, uid)];
// A run with only this weapon firing (the Deck Cannons held back).
function withWeapon(id, patch, level = 1) {
  const s = run(d => { still(d); if (patch) patch(d); });
  cannonsOff(s);
  assert.deepEqual(applyUpgrade(s, { kind: 'newWeapon', id }), { ok: true });
  for (let L = 2; L <= level; L++) applyUpgrade(s, { kind: 'weaponLevel', id });
  return s;
}

test('GUN-2 at most slots.weapons weapons; each goes from level 1 to weapons.maxLevel with stats from its level table', () => {
  assert.equal(DATA.slots.weapons, 6);
  assert.equal(W.maxLevel, 6); // the owner, 2026-12-25
  // Level tables (docs/RULES.md, section 3).
  const top = id => weaponStats(DATA, id, W.maxLevel);
  assert.deepEqual([top('deckCannons').shots, top('deckCannons').damage, top('deckCannons').pierce], [4, 16, 2]);
  assert.ok(near(top('deckCannons').cooldownSec, 0.9));
  assert.deepEqual([top('powderKegs').damage, top('powderKegs').count, top('powderKegs').blastPx], [40, 3, 34]);
  assert.ok(near(top('powderKegs').cooldownSec, 2.25));
  assert.deepEqual([top('parrot').damage, top('parrot').count, top('parrot').orbitPx, top('parrot').orbitDegPerSec], [15, 3, 44, 240]);
  assert.deepEqual([top('mortar').damage, top('mortar').shells, top('mortar').blastPx], [50, 4, 34]);
  assert.ok(near(top('mortar').cooldownSec, 2.55));
  assert.deepEqual(weaponStats(DATA, 'parrot', 4).orbitDegPerSec, 240);
  assert.deepEqual(weaponStats(DATA, 'mortar', 2).damage, 40);
  // Taking a level changes that weapon's stats at once.
  const s = run();
  applyUpgrade(s, { kind: 'weaponLevel', id: 'deckCannons' });
  assert.equal(s.weapons[0].level, 2);
  assert.equal(gun(s, 'deckCannons').shots, 2);
  // Not past max level.
  for (let L = 3; L <= W.maxLevel; L++) assert.deepEqual(applyUpgrade(s, { kind: 'weaponLevel', id: 'deckCannons' }), { ok: true });
  assert.ok(applyUpgrade(s, { kind: 'weaponLevel', id: 'deckCannons' }).error);
  assert.equal(s.weapons[0].level, W.maxLevel);
  // Not past the slots: with 2 slots, a third weapon is refused and not offered.
  const t = run(d => { d.slots.weapons = 2; });
  assert.deepEqual(applyUpgrade(t, { kind: 'newWeapon', id: 'mortar' }), { ok: true });
  assert.ok(applyUpgrade(t, { kind: 'newWeapon', id: 'parrot' }).error);
  assert.equal(t.weapons.length, 2);
  assert.ok(!upgradePool(t).some(x => x.item.kind === 'newWeapon'));
  assert.ok(applyUpgrade(t, { kind: 'newWeapon', id: 'mortar' }).error, 'no second copy');
});

test('GUN-6 Powder Kegs drop count kegs at the stern each cooldown; armed after armSec; blow on an armed touch or after fuseSec, hitting every foe within blastPx', () => {
  const K = W.powderKegs;
  assert.deepEqual([K.armSec, K.fuseSec], [0.3, 2]);
  // Dropped at the stern, then one per cooldown.
  const s = withWeapon('powderKegs', d => { d.weapons.powderKegs.fuseSec = 10; });
  s.ship.heading = 0;
  step(s, IDLE);
  assert.equal(s.kegs.n, K.count);
  assert.ok(s.kegs.x[0] < s.ship.x, 'behind the ship (it points east)');
  ticks(s, Math.round(K.cooldownSec * HZ) - 1);
  assert.equal(s.kegs.n, 1, 'not before cooldownSec');
  step(s, IDLE);
  assert.equal(s.kegs.n, 2, 'the next keg comes after cooldownSec');
  // Fuse: with no foe near, it blows after fuseSec.
  const t = withWeapon('powderKegs');
  step(t, IDLE);
  gun(t, 'powderKegs').timer = 1e12;
  t.ev.n = 0;
  ticks(t, Math.round(K.fuseSec * HZ) - 2);
  assert.equal(t.kegs.n, 1, 'still floating');
  ticks(t, 2);
  assert.equal(t.kegs.n, 0, 'blown after fuseSec');
  assert.ok(countEvents(t, EV.BLAST) >= 1);
  // Arming: a foe on the keg doesn't set it off before armSec; after, it blows at once.
  const u = withWeapon('powderKegs');
  step(u, IDLE);
  gun(u, 'powderKegs').timer = 1e12;
  const kx = u.kegs.x[0], ky = u.kegs.y[0];
  u.ship.x = 300; // sail away so the ship's other guns and touches don't matter
  const on = spawnFoe(u, 'crab', kx, ky);
  // "Within blastPx": the foe's body reaches into the blast (like a cannonball's overlap, GUN-5).
  const cr = DATA.foes.crab.radiusPx;
  const inBlast = spawnFoe(u, 'crab', kx + K.blastPx + cr - 1, ky);
  const outBlast = spawnFoe(u, 'crab', kx, ky + K.blastPx + cr + 1);
  ticks(u, Math.round(K.armSec * HZ) - 2);
  assert.equal(u.kegs.n, 1, 'not armed yet');
  assert.equal(lost(u, on), 0);
  ticks(u, 3);
  assert.equal(u.kegs.n, 0, 'armed and touched: blown');
  assert.equal(lost(u, on), K.damage);
  assert.equal(lost(u, inBlast), K.damage, 'inside blastPx');
  assert.equal(lost(u, outBlast), 0, 'outside blastPx');
  // Levels: level 3 drops 2 kegs.
  const v = withWeapon('powderKegs', null, 3);
  step(v, IDLE);
  assert.equal(v.kegs.n, 2);
  // FOE-11: a diving mermaid doesn't set off an armed keg, and its blast skips her.
  const m = withWeapon('powderKegs', d => { d.foes.mermaid.diveSec = 4.9; }); // she stays under for the whole fuse
  step(m, IDLE);
  gun(m, 'powderKegs').timer = 1e12;
  m.ship.x = 300;
  const mx = m.kegs.x[0], my = m.kegs.y[0];
  const mer = spawnFoe(m, 'mermaid', mx, my);
  const i = foeIndex(m, mer);
  m.foes.timer[i] = DATA.foes.mermaid.diveEverySec; // just dived
  ticks(m, Math.round(K.armSec * HZ) + 5);
  assert.equal(m.kegs.n, 1, 'a diving mermaid does not set it off');
  ticks(m, Math.round(K.fuseSec * HZ));
  assert.equal(m.kegs.n, 0);
  assert.equal(lost(m, mer), 0, 'the blast skips a diving mermaid');
});

test('GUN-7 Parrot Familiar: count parrots circle at orbitPx and orbitDegPerSec, evenly spaced, hitting a touched foe at most once per hitIntervalSec', () => {
  const P = W.parrot;
  assert.equal(P.hitIntervalSec, 0.5);
  const s = withWeapon('parrot');
  step(s, IDLE);
  assert.equal(s.parrots.n, 1);
  const a0 = Math.atan2(s.parrots.y[0] - s.ship.y, s.parrots.x[0] - s.ship.x);
  assert.ok(near(Math.hypot(s.parrots.x[0] - s.ship.x, s.parrots.y[0] - s.ship.y), P.orbitPx));
  step(s, IDLE);
  const a1 = Math.atan2(s.parrots.y[0] - s.ship.y, s.parrots.x[0] - s.ship.x);
  assert.ok(near(a1 - a0, P.orbitDegPerSec * Math.PI / 180 / HZ, 1e-9), 'turns at orbitDegPerSec');
  // Level 4: two parrots, half a turn apart.
  const t = withWeapon('parrot', null, 4);
  step(t, IDLE);
  assert.equal(t.parrots.n, 2);
  const b0 = Math.atan2(t.parrots.y[0], t.parrots.x[0]), b1 = Math.atan2(t.parrots.y[1], t.parrots.x[1]);
  assert.ok(near(Math.abs(Math.abs(b0 - b1) - Math.PI), 0, 1e-9), 'evenly spaced');
  // A parrot held still on a foe hits it once per hitIntervalSec.
  const u = withWeapon('parrot', d => { d.weapons.parrot.orbitDegPerSec = 0; });
  u.stats.damageMult = 1; // no crew
  step(u, IDLE);
  const px = u.parrots.x[0], py = u.parrots.y[0];
  const f = spawnFoe(u, 'crab', px, py);
  const far = spawnFoe(u, 'crab', px + 200, py);
  ticks(u, Math.round(P.hitIntervalSec * HZ) * 2);
  assert.equal(lost(u, f), 2 * P.damage, 'two hits in two intervals');
  step(u, IDLE);
  assert.equal(lost(u, f), 3 * P.damage, 'the third at the next interval');
  assert.equal(lost(u, far), 0, 'not touched, not hit');
  // Parrots fly over a diving mermaid.
  const m = withWeapon('parrot', d => { d.weapons.parrot.orbitDegPerSec = 0; });
  step(m, IDLE);
  const mer = spawnFoe(m, 'mermaid', m.parrots.x[0], m.parrots.y[0]);
  m.foes.timer[foeIndex(m, mer)] = DATA.foes.mermaid.diveEverySec;
  ticks(m, 30);
  assert.equal(lost(m, mer), 0);
});

test('GUN-8 Mortar: each cooldown, if a foe is in the reference view and within rangePx, shells go at the farthest such foes, landing after flightSec and hitting every foe within blastPx', () => {
  const M = W.mortar;
  assert.equal(M.flightSec, 0.8);
  // No target: stays ready.
  const s = withWeapon('mortar');
  ticks(s, 30);
  assert.equal(s.shells.n, 0);
  assert.ok(gun(s, 'mortar').timer <= 0, 'stays ready');
  // Out of the reference view (above it) but within range: not a target.
  const halfH = DATA.view.refH / 2;
  spawnFoe(s, 'crab', 0, -(halfH + 10));
  step(s, IDLE);
  assert.equal(s.shells.n, 0, 'off the reference view');
  // In view and range: the farthest is the target.
  const near1 = spawnFoe(s, 'crab', 40, 0);
  const farthest = spawnFoe(s, 'crab', M.rangePx - 5, 0);
  const beside = spawnFoe(s, 'crab', M.rangePx - 5 - (M.blastPx - 2), 0); // nearer, but inside the blast
  spawnFoe(s, 'crab', M.rangePx + 10, 0); // out of range
  const between = spawnFoe(s, 'crab', 90, 0);
  step(s, IDLE);
  assert.equal(s.shells.n, M.shells);
  const tx = s.shells.tx[0], ty = s.shells.ty[0];
  assert.ok(near(tx, M.rangePx - 5) && near(ty, 0), 'aimed at the farthest foe in range');
  ticks(s, Math.round(M.flightSec * HZ) - 2);
  assert.equal(s.shells.n, 1, 'still in flight');
  assert.equal(lost(s, between), 0, 'passes over foes in flight');
  ticks(s, 2);
  assert.equal(s.shells.n, 0, 'landed after flightSec');
  assert.equal(lost(s, farthest), M.damage);
  assert.equal(lost(s, beside), M.damage, 'everything within blastPx');
  assert.equal(lost(s, near1), 0);
  assert.equal(lost(s, between), 0);
  // Level 3: two shells, at the two farthest, one per foe.
  const t = withWeapon('mortar', null, 3);
  spawnFoe(t, 'crab', 50, 0);
  spawnFoe(t, 'crab', -120, 0);
  spawnFoe(t, 'crab', 0, 70);
  step(t, IDLE);
  assert.equal(t.shells.n, 2);
  const aims = [0, 1].map(i => [Math.round(t.shells.tx[i]), Math.round(t.shells.ty[i])]);
  assert.deepEqual(aims, [[-120, 0], [0, 70]]);
  // One foe and two shells: one shell (one per foe).
  const u = withWeapon('mortar', null, 3);
  spawnFoe(u, 'crab', 60, 0);
  step(u, IDLE);
  assert.equal(u.shells.n, 1);
  // A diving mermaid can't be targeted (FOE-11).
  const m = withWeapon('mortar');
  const mer = spawnFoe(m, 'mermaid', 100, 0);
  m.foes.timer[foeIndex(m, mer)] = DATA.foes.mermaid.diveEverySec;
  step(m, IDLE);
  assert.equal(m.shells.n, 0);
});

test('GUN-10 gun.mode "allAround" (the owner\'s decision) selects GUN-3', () => {
  assert.equal(DATA.gun.mode, 'allAround');
  const s = run(still);
  s.ship.heading = 0;
  spawnFoe(s, 'raider', 60, 0); // dead ahead
  step(s, IDLE);
  assert.equal(s.shots.n, 1, 'fires straight ahead at the nearest foe');
});

test('GUN-10 GUN-S1 GUN-S2 (sides) gun.mode "sides" swaps in side cannons: each side fires shots across gun.sideSpreadDeg, only at a foe inside its ± gun.sideArcDeg arc', () => {
  const sides = d => { still(d); d.gun.mode = 'sides'; d.weapons.deckCannons.shots = 3; };
  const s = run(sides);
  s.ship.heading = 0; // east: starboard is south (+y), port is north (−y)
  spawnFoe(s, 'raider', 60, 0); // dead ahead: in neither arc
  ticks(s, 5);
  assert.equal(s.shots.n, 0, 'nothing ahead is in a side arc');
  spawnFoe(s, 'raider', 0, 70); // starboard
  step(s, IDLE);
  assert.equal(s.shots.n, 3, 'one side fires its shots');
  const angles = [0, 1, 2].map(i => Math.atan2(s.shots.vy[i], s.shots.vx[i]) * 180 / Math.PI).sort((a, b) => a - b);
  const spread = DATA.gun.sideSpreadDeg;
  assert.ok(near(angles[0], 90 - spread / 2, 1e-6) && near(angles[1], 90, 1e-6) && near(angles[2], 90 + spread / 2, 1e-6), `spread ${angles}`);
  // The other side stays ready and fires when a foe enters its arc.
  spawnFoe(s, 'raider', 30, -60); // port, about 63° from ahead, inside 90 ± 45
  step(s, IDLE);
  assert.equal(s.shots.n, 6, 'port fires too');
  // Outside the arc: 90 ± sideArcDeg.
  const t = run(sides);
  t.ship.heading = 0;
  const off = DATA.gun.sideArcDeg + 5;
  const a = (90 - off) * Math.PI / 180;
  spawnFoe(t, 'raider', Math.cos(a) * 80, Math.sin(a) * 80);
  ticks(t, 5);
  assert.equal(t.shots.n, 0, 'outside the arc');
});
