// The Mortar's evolution (EVO-15) and the two-weapon unions (UNI rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, applyUpgrade, upgradePool, weaponStats, evolvedStats, spawnFoe, readyRecipe, results, command } from '../../web/engine/sim.js';
import { lookOf } from '../../web/js/looks.js';
import { chestText, chestHead } from '../../web/js/chest.js';
import { startWeapons } from '../../web/js/results.js';
import { iconFor } from '../../web/js/icons.js';
import * as ICONS from '../../web/art/sprites/icons.js';

const HZ = DATA.sim.tickHz, STILL = { mx: 0, my: 0 };
const run = o => createRun(DATA, { seed: 5, leg: 2, waves: false, noBounty: true, noWild: true, god: true, ...o });
const open = s => { const c = s.chests; c.x[c.n] = s.ship.x; c.y[c.n] = s.ship.y; c.pull[c.n] = 1; c.n++; step(s, STILL); return s.reveals.at(-1); };
const both = (r, a, b, o = {}) => run({ weapons: [{ id: r.weapon, level: a }, { id: r.with, level: b }], ...o });
const foe = (s, x, y) => { spawnFoe(s, 'tuna', x, y); const i = s.foes.n - 1; s.foes.hp[i] = 1e9; return i; };

test('UNI-1 UNI-2 UNI-3 two weapons at level 6 become one in a chest from leg 2 on; a slot is free and neither comes back', () => {
  for (const r of DATA.evo.unions) {
    for (const [a, b, leg] of [[5, 8, 2], [8, 5, 2], [8, 8, 1]]) assert.equal(open(both(r, a, b, { leg })).kind, 'upgrade', `${r.becomes} ${a} ${b} leg ${leg}`);
    const s = both(r, 6, 7); assert.ok(s.known.includes(r.becomes)); s.weapons[0].fine = 4; s.weapons[1].fine = 10;
    assert.deepEqual(open(s), { id: 1, kind: 'evolution', from: r.weapon, with: r.with, becomes: r.becomes });
    assert.deepEqual(s.weapons, [{ id: r.becomes, from: r.weapon, also: r.with, fine: 10 }]); assert.equal(s.guns.length, 1);
    assert.ok(!upgradePool(s).some(p => [r.weapon, r.with, r.becomes].includes(p.item.id)));
    for (const id of [r.weapon, r.with]) assert.ok(applyUpgrade(s, { kind: 'newWeapon', id }).error);
    assert.ok(upgradePool(s).some(p => p.item.kind === 'newWeapon'), 'a new weapon can take the free slot');
    const t = chestText(DATA, s.reveals[0]); assert.ok(t.body.includes(DATA.weapons[r.weapon].name) && t.body.includes(DATA.weapons[r.with].name) && /frees a weapon slot/.test(t.body)); assert.equal(chestHead(s.reveals[0]), 'Union!');
    assert.ok(ICONS[iconFor(s.reveals[0])], 'it has its own icon');
  }
});

test('UNI-2 EVO-4 an evolution goes before a union', () => {
  const s = both(DATA.evo.unions[0], 8, 8, { crew: [{ id: 'powderMonkey', level: 1 }] }); assert.equal(open(s).becomes, 'blackpowderWake'); assert.equal(readyRecipe(s), null, 'an evolved weapon joins no union');
});

test('EVO-15 Mortar + Carpenter: each shell leaps on once and blasts again for half', () => {
  const g = evolvedStats(DATA, 'mortar', 'earthshaker'), base = weaponStats(DATA, 'mortar', 6); assert.deepEqual([g.damage, g.shells, g.hopPx, g.hopShare], [base.damage, base.shells, 34, 0.5]);
  const s = run({ weapons: [{ id: 'mortar', level: 6 }], crew: [{ id: 'carpenter', level: 1 }] }); assert.equal(open(s).becomes, 'earthshaker');
  const q = run({ weapons: [{ id: 'earthshaker', from: 'mortar' }] }), sh = q.shells; q.guns[0].timer = 1e9; const near = foe(q, 100, 0), far = foe(q, 134, 0); q.foes.x[near] = 100; q.foes.x[far] = 134;
  Object.assign(sh, { n: 1 }); for (const [k, v] of Object.entries({ sx: 0, sy: 0, tx: 100, ty: 0, age: 0, flight: 0.2, dmg: 60, blast: 20, hop: 34, src: q.guns[0].code })) sh[k][0] = v;
  const f = q.foes, hold = () => { f.x[near] = 100; f.y[near] = 0; f.x[far] = 134; f.y[far] = 0; };
  let first = 0; for (let k = 0; k < HZ && sh.n; k++) { hold(); step(q, STILL); if (!first && f.hp[near] < 1e9) first = f.hp[far]; }
  assert.equal(first, 1e9, 'the first blast reaches only the near one'); assert.equal(1e9 - f.hp[near], 60); assert.equal(1e9 - f.hp[far], 30); assert.equal(sh.n, 0, 'it leaps only once');
});

test('UNI-4 Volcano Mortar: the Mortar at level 8, and a level-8 keg where each shell lands', () => {
  const s = run({ weapons: [{ id: 'volcanoMortar', from: 'mortar', also: 'powderKegs' }] }), g = s.guns[0], K = weaponStats(DATA, 'powderKegs', 6); assert.equal(g.kind, 'mortar'); assert.equal(g.shells, weaponStats(DATA, 'mortar', 6).shells);
  foe(s, 120, 0); let kegs = 0; for (let k = 0; k < 3 * HZ && !kegs; k++) { step(s, STILL); kegs = s.kegs.n; }
  assert.ok(kegs > 0); assert.equal(s.kegs.dmg[0], K.damage); assert.ok(Math.abs(s.kegs.blast[0] - K.blastPx) < 1e-9); assert.equal(s.kegs.src[0], g.code);
  s.kegs.n = s.kegs.cap; for (let k = 0; k < 4 * HZ; k++) step(s, STILL); assert.ok(s.kegs.n <= s.kegs.cap, 'never past the limit');
});

test('UNI-5 Firebird: every parrot drops a burning patch each trailSec, burning as level-8 flares do', () => {
  const s = run({ weapons: [{ id: 'firebird', from: 'parrot', also: 'signalFlares' }] }), F = weaponStats(DATA, 'signalFlares', 6), n = weaponStats(DATA, 'parrot', 6).count;
  step(s, STILL); assert.equal(s.flares.n, n); assert.deepEqual([s.flares.dmg[0], s.flares.r[0]], [F.damage, F.patchPx]);
  assert.ok(Math.abs(Math.hypot(s.flares.x[0], s.flares.y[0]) - s.guns[0].orbitPx) < 2);
  let most = 0; for (let k = 0; k < 10 * HZ; k++) { step(s, STILL); most = Math.max(most, s.flares.n); }
  const e = DATA.evo.firebird; assert.ok(most <= n * (Math.ceil(e.trailBurnSec / e.trailSec) + 1) && most >= 2 * n, String(most)); assert.ok(most < DATA.limits.flares);
  const i = foe(s, 40, 0); for (let k = 0; k < 2 * HZ; k++) { s.foes.x[i] = s.flares.x[0]; s.foes.y[i] = s.flares.y[0]; step(s, STILL); } assert.ok(s.foes.hp[i] < 1e9);
});

test('UNI-2 a test start with a union leaves out both its weapons', () => {
  assert.deepEqual(startWeapons('firebird,parrot,signalFlares:3,mortar', DATA), [{ id: 'firebird', from: 'parrot', also: 'signalFlares' }, { id: 'mortar', level: 1 }]);
  assert.deepEqual(startWeapons('powderKegs,volcanoMortar', DATA), [{ id: 'powderKegs', level: 1 }]);
});

// A foe held in place that nothing sinks, and what the run's one weapon does to the sea.
const held = (s, x, y) => { const i = foe(s, x, y); return () => { s.foes.x[i] = x; s.foes.y[i] = y; }; };
const fined = (w, o = {}) => run({ weapons: [w], ...o });

test('EVO-15 an Earthshaker fires shells that leap: 34 px further in half the time, for half the damage', () => {
  const s = fined({ id: 'earthshaker', from: 'mortar' }), g = s.guns[0], sh = s.shells, hold = held(s, 120, 0), seen = [];
  for (let k = 0; k < 2 * HZ && seen.length < 2; k++) { hold(); step(s, STILL); const last = seen.at(-1); if (sh.n && (!last || last.tx !== sh.tx[0])) seen.push({ at: s.tick, tx: sh.tx[0], flight: sh.flight[0], dmg: sh.dmg[0], hop: sh.hop[0] }); }
  const [a, b] = seen; assert.ok(b, 'it leaps'); assert.equal(a.hop, g.hopPx); assert.equal(a.flight, g.flightSec); assert.equal(a.dmg, g.damage);
  assert.ok(Math.abs(b.tx - a.tx - 34) < 1e-6); assert.ok(Math.abs(b.flight - a.flight / 2) < 1e-9); assert.ok(Math.abs(b.dmg - a.dmg / 2) < 1e-9); assert.equal(b.hop, 0); assert.ok(Math.abs((b.at - a.at) / HZ - g.flightSec) < 2.5 / HZ);
});

test('UNI-4 RAR-4 HULL-7 a keg lies where its shell landed, and has the tier, the damage and the blast bonuses', () => {
  const keg = (fine, o) => {
    const s = fined({ id: 'volcanoMortar', from: 'mortar', also: 'powderKegs' }, o); s.weapons[0].fine = fine; applyUpgrade(s, { kind: 'newCrew', id: 'lookout' }); // works the stats out again
    const hold = held(s, 120, 40); let to = null; for (let k = 0; k < 3 * HZ && !s.kegs.n; k++) { hold(); if (s.shells.n) to = [s.shells.tx[0], s.shells.ty[0]]; step(s, STILL); }
    assert.deepEqual([s.kegs.x[0], s.kegs.y[0]], to); assert.ok(to[0] > 80); return { dmg: s.kegs.dmg[0], blast: s.kegs.blast[0] };
  };
  const K = weaponStats(DATA, 'powderKegs', 6), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-3, `${a} ${b}`), plain = keg(0); near(plain.dmg, K.damage); near(plain.blast, K.blastPx);
  near(keg(8).dmg, K.damage * 1.08); near(keg(0, { crew: [{ id: 'masterGunner', level: 2 }] }).dmg, K.damage * 1.2); near(keg(0, { hull: 'bombKetch' }).blast, K.blastPx * 1.25);
});

test('UNI-5 RAR-4 the Firebird drops its patches every 0.8 s, they burn 2.5 s, with the bonuses, under its own name', () => {
  const s = fined({ id: 'firebird', from: 'parrot', also: 'signalFlares' }), F = weaponStats(DATA, 'signalFlares', 6), fl = s.flares; s.weapons[0].fine = 8; applyUpgrade(s, { kind: 'newCrew', id: 'masterGunner' });
  const drops = [], ends = new Set(); for (let k = 0; k < 4 * HZ; k++) { step(s, STILL); for (let i = 0; i < fl.n; i++) { if (!drops.includes(fl.fired[i])) drops.push(fl.fired[i]); ends.add(fl.out[i] - fl.land[i]); } }
  assert.deepEqual(drops.slice(1).map((t, i) => t - drops[i]), drops.slice(1).map(() => Math.round(0.8 * HZ))); assert.ok(drops.length >= 4); assert.deepEqual([...ends], [Math.round(2.5 * HZ)]);
  assert.ok(Math.abs(fl.dmg[0] - F.damage * 1.08 * 1.1) < 1e-6);
  const q = fined({ id: 'firebird', from: 'parrot', also: 'signalFlares' }); step(q, STILL); q.guns[0].damage = 0; const i = foe(q, 0, 0); for (let k = 0; k < 2 * HZ; k++) { q.foes.x[i] = q.flares.x[0]; q.foes.y[i] = q.flares.y[0]; step(q, STILL); }
  command(q, 'quit'); const r = results(q).damage.filter(x => x.total > 0); assert.deepEqual(r.map(x => x.id), ['firebird']); assert.ok(r[0].total >= F.damage);
});

test('LOOK-1 a union counts as the two weapons it was, 12 levels', () => {
  const at = n => ({ ...DATA, look: { ...DATA.look, gunsAtWeaponLevels: n } }), s = fined({ id: 'firebird', from: 'parrot', also: 'signalFlares' });
  assert.deepEqual(lookOf(at(12), s), ['cannons']); assert.deepEqual(lookOf(at(13), s), []); assert.deepEqual(lookOf(at(7), fined({ id: 'earthshaker', from: 'mortar' })), []);
});
