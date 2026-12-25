// The Cursed Treasure (TREA rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, fingerprint, spawnFoe } from '../../web/engine/sim.js';
import { treasureAfloat } from '../../web/engine/treasure.js';
import { treasureNotice } from '../../web/js/hud.js';

const T = DATA.treasure, HZ = DATA.sim.tickHz, STILL = { mx: 0, my: 0 };
const run = (o = {}, patch) => { const d = structuredClone(DATA); d.xp.first = 1e9; for (const k of ['leg1', 'leg2', 'leg3']) { d.waves[k].ratePerMin = d.waves[k].ratePerMin.map(() => 0); d.waves[k].elitesAtSec = []; if (d.waves[k].swarm) d.waves[k].swarm.atSec = []; } for (const k of ['tuna', 'gull', 'crabNest']) d.foes[k].everySec = 1e9; if (patch) patch(d); const s = createRun(d, { seed: 5, leg: 2, noBounty: true, noWild: true, god: true, ...o }); s.guns[0].timer = 1e12; return s; };
const until = (s, state, sec = 200) => { for (let k = 0; k < sec * HZ && s.treasure.state !== state && s.phase === 'waves'; k++) { step(s, STILL); s.ev.n = 0; } return s.treasure.state === state; };
const open = (s, curse) => { assert.ok(until(s, 'afloat')); s.treasure.curse = curse; s.ship.x = s.treasure.x; s.ship.y = s.treasure.y; step(s, STILL); assert.equal(s.mode, 'treasure'); return s; };

test('TREA-1 one comes up each leg from leg 2 on, between fromSec and fromSec + jitterSec, distPx from the ship; none on leg 1', () => {
  assert.equal(run({ leg: 1 }).treasure, null); const times = new Set();
  for (let seed = 1; seed <= 12; seed++) { const s = run({ seed, leg: 2 + seed % 2 }), sec = s.treasure.at / HZ; assert.ok(sec >= T.fromSec && sec <= T.fromSec + T.jitterSec); times.add(sec); assert.ok(until(s, 'afloat')); assert.ok(Math.abs(s.legTick - s.treasure.at) <= 1); assert.ok(Math.abs(Math.hypot(s.treasure.x - s.ship.x, s.treasure.y - s.ship.y) - T.distPx) < 60, 'moved only to be clear of rocks'); }
  assert.ok(times.size > 8);
});

test('TREA-2 not touched, it sinks after staySec, or when the storm comes; nothing else happens', () => {
  const s = run(); assert.ok(until(s, 'afloat')); const at = s.legTick; assert.ok(until(s, 'gone')); assert.ok(Math.abs(s.legTick - at - T.staySec * HZ) <= 2); assert.equal(s.weapons.length, 1);
});

test('TREA-3 touching it stops play and shows a Gold upgrade and its price; leaving it changes nothing', () => {
  const s = open(run(), 'hull'), t = s.tick, before = JSON.stringify([s.weapons, s.crew, s.ship.hull, s.ship.gold]);
  step(s, STILL); assert.equal(s.tick, t, 'no ticks'); assert.equal(s.treasure.item.tier, DATA.rarity.names.length - 1); assert.ok(command(s, 'pick', 0).error);
  assert.ok(command(s, 'treasureLeave').ok); assert.equal(s.mode, 'sea'); assert.equal(JSON.stringify([s.weapons, s.crew, s.ship.hull, s.ship.gold]), before); assert.ok(command(s, 'treasureTake').error, 'only once'); step(s, STILL); assert.equal(s.mode, 'sea');
});

test('TREA-4 taking it gives the upgrade and its price: hull, never under keepShare', () => {
  for (const [from, to] of [[1, 1 - T.hullShare], [0.2, T.keepShare], [0.05, 0.05]]) {
    const s = open(run(), 'hull'); s.ship.hull = s.ship.maxHull * from; const max = s.ship.maxHull, owned = JSON.stringify([s.weapons, s.crew]); s.treasure.item = { kind: 'newWeapon', id: 'mortar', level: 1, tier: 3 };
    assert.ok(command(s, 'treasureTake').ok); assert.notEqual(JSON.stringify([s.weapons, s.crew]), owned); assert.ok(Math.abs(s.ship.hull - max * to) < 1e-9, `${from}`);
  }
});

test('TREA-4 or a hunter: one of the leg\'s elites, for huntSec, with no chest', () => {
  const s = open(run(), 'hunter'); command(s, 'treasureTake'); const id = s.hunter.uid, at = () => [...s.foes.uid.subarray(0, s.foes.n)].indexOf(id);
  assert.ok(s.data.waves.leg2.elites.includes(s.types[s.foes.type[at()]])); assert.equal(treasureNotice(s).title, 'You are hunted!');
  const k0 = s.legTick; while (at() >= 0 && s.legTick < k0 + 100 * HZ) { step(s, STILL); s.ev.n = 0; } assert.ok(Math.abs(s.legTick - k0 - T.huntSec * HZ) <= 2, 'it gives up'); assert.equal(s.hunter, null);
  const f = open(run(), 'hunter'); command(f, 'treasureTake'); f.foes.hp[[...f.foes.uid.subarray(0, f.foes.n)].indexOf(f.hunter.uid)] = 0; step(f, STILL); assert.equal(f.chests.n, 0); assert.ok(f.gems.n > 0);
});

test('TREA-5 a banner tells when it comes; TREA-1 its draws leave the other streams alone', () => {
  const s = run(); assert.equal(treasureNotice(s), null); until(s, 'afloat'); assert.match(treasureNotice(s).title, /glows/);
  const a = run(), b = run(); for (const x of [a, b]) until(x, 'afloat'); assert.equal(fingerprint(a), fingerprint(b)); const loot = JSON.stringify(a.rng.loot), sea = JSON.stringify(a.rng.sea); a.treasure.curse = 'hunter'; a.ship.x = a.treasure.x; a.ship.y = a.treasure.y; step(a, STILL); command(a, 'treasureTake'); assert.equal(JSON.stringify(a.rng.loot), loot); assert.equal(JSON.stringify(a.rng.sea), sea);
});

test('TREA-1 it comes up in the drawn direction, distPx away wherever the ship is, and only an open one can be answered', () => {
  let clear = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const s = run({ seed }); s.ship.x += 900; s.ship.y -= 700; assert.equal(treasureAfloat(s), false); assert.ok(until(s, 'afloat')); assert.equal(treasureAfloat(s), true); assert.equal(s.legTick, s.treasure.at);
    const a = s.treasure.turn * 2 * Math.PI, off = Math.hypot(s.treasure.x - (s.ship.x + Math.cos(a) * T.distPx), s.treasure.y - (s.ship.y + Math.sin(a) * T.distPx)); if (off < 1e-6) clear++;
    assert.ok(command(s, 'treasureTake').error); step(s, STILL); assert.equal(s.mode, 'sea', 'too far to touch');
    s.ship.x = s.treasure.x + T.touchPx + 3; s.ship.y = s.treasure.y; step(s, STILL); assert.equal(s.mode, 'sea'); s.ship.x = s.treasure.x + T.touchPx - 1; step(s, STILL); assert.equal(s.mode, 'treasure');
  }
  assert.ok(clear >= 5, `${clear} of 10 needed no moving`); assert.equal(treasureAfloat(run({ leg: 1 })), false); assert.ok(command(run({ leg: 1 }), 'treasureTake').error);
});

test('TREA-2 its time is exactly staySec', () => {
  const s = run(); until(s, 'afloat'); while (s.legTick < s.treasure.at + T.staySec * HZ - 1) { step(s, STILL); s.ev.n = 0; } assert.equal(s.treasure.state, 'afloat'); step(s, STILL); assert.equal(s.treasure.state, 'gone');
});

test('TREA-4 any of the leg\'s elites can hunt, no other foe changes: another elite still drops its chest, and one sunk early takes nothing along', () => {
  const ids = DATA.waves.leg2.elites; ids.forEach((id, k) => { const s = open(run(), 'hunter'); s.treasure.roll = (k + 0.5) / ids.length; command(s, 'treasureTake'); assert.equal(s.types[s.foes.type[[...s.foes.uid.subarray(0, s.foes.n)].indexOf(s.hunter.uid)]], id); });
  const s = open(run(), 'hunter'); command(s, 'treasureTake'); const i = () => [...s.foes.uid.subarray(0, s.foes.n)].indexOf(s.hunter.uid);
  spawnFoe(s, 'seaSerpent', s.ship.x + 300, s.ship.y); s.foes.hp[s.foes.n - 1] = 0; step(s, STILL); assert.equal(s.chests.n, 1, 'not the hunter'); s.foes.hp[i()] = 0; step(s, STILL); assert.equal(s.chests.n, 1);
  spawnFoe(s, 'crab', s.ship.x + 400, s.ship.y); const n = s.foes.n; s.legTick = s.hunter.until - 1; step(s, STILL); step(s, STILL); assert.equal(s.hunter, null); assert.equal(s.foes.n, n); assert.ok(!s.foes.gone.subarray(0, n).some(Boolean), 'nobody else leaves');
});
