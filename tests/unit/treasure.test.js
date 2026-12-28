// The Cursed Treasure (TREA rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, fingerprint, spawnFoe, results, legSec } from '../../web/engine/sim.js';
import { treasureAfloat } from '../../web/engine/treasure.js';
import { treasureNotice } from '../../web/js/hud.js';

import { sailToPort } from './helpers.js';

const T = DATA.treasure, HZ = DATA.sim.tickHz, STILL = { mx: 0, my: 0 };
const run = (o = {}, patch) => { const d = structuredClone(DATA); d.xp.first = 1e9; d.hazards.enabled = false; for (const k of ['leg1', 'leg2', 'leg3']) { d.waves[k].ratePerMin = d.waves[k].ratePerMin.map(() => 0); d.waves[k].elitesAtSec = []; if (d.waves[k].swarm) d.waves[k].swarm.atSec = []; } for (const k of ['tuna', 'gull', 'crabNest']) d.foes[k].everySec = 1e9; if (patch) patch(d); const s = createRun(d, { seed: 5, leg: 2, noBounty: true, noWild: true, god: true, ...o }); s.guns[0].timer = 1e12; return s; };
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

test('TREA-1 a run that casts off from port gets a new one on leg 2 and on leg 3, and no hunter comes along', () => {
  const s = run({ leg: 1 }); assert.equal(s.treasure, null);
  for (const leg of [2, 3]) { sailToPort(s); assert.equal(s.mode, 'port'); const old = s.treasure; s.hunter = { uid: 5, until: 1e9 }; assert.ok(command(s, 'castOff').ok); assert.equal(s.leg, leg); assert.equal(s.treasure.state, 'waits'); assert.notEqual(s.treasure, old); assert.equal(s.hunter, null); }
});

test('TREA-2 it never lasts into a storm or the last fight', () => {
  for (const leg of [2, 3]) {
    const s = run({ leg }); s.treasure.at = Math.round(legSec(s.data, leg) * HZ) - 5; s.legTick = s.treasure.at - 1; step(s, STILL); assert.equal(s.treasure.state, 'afloat');
    for (let k = 0; k < 8; k++) step(s, STILL); assert.notEqual(s.phase, 'waves'); assert.equal(s.treasure.state, 'gone', `leg ${leg}`);
    const w = run({ leg }); w.treasure.at = Math.round(legSec(w.data, leg) * HZ) + 5; w.legTick = w.treasure.at - 8; for (let k = 0; k < 20; k++) step(w, STILL); assert.equal(w.treasure.state, 'waits', 'nor does it come up in one');
  }
});

test('TREA-3 with nothing left to give it sinks and play goes on; a Lucky Doubloon stays Rope (RAR-7)', () => {
  const only = id => d => { d.slots.weapons = 1; for (const k in d.crew) if (d.crew[k] && typeof d.crew[k] === 'object') d.crew[k].weight = k === id ? 1 : 0; };
  const s = run({}, only('none')); s.weapons[0].level = 8; assert.ok(until(s, 'afloat')); s.ship.x = s.treasure.x; s.ship.y = s.treasure.y; step(s, STILL); assert.equal(s.mode, 'sea'); assert.equal(s.treasure.state, 'gone');
  const l = run({}, only('luckyDoubloon')); l.weapons[0].level = 8; open(l, 'hull'); assert.equal(l.treasure.item.id, 'luckyDoubloon'); assert.ok(!l.treasure.item.tier, `tier ${l.treasure.item.tier}`);
});

test('TREA-4 over many seeds each curse comes about as often', () => {
  let hunts = 0; const n = 300; for (let seed = 1; seed <= n; seed++) if (run({ seed }).treasure.curse === 'hunter') hunts++; assert.ok(hunts > n * 0.4 && hunts < n * 0.6, `${hunts} of ${n}`);
});

test('TREA-4 WAGE-2 WAVE-14 the hunter is not the elite of a Bounty Wager, nor one the leg has brought', () => {
  const s = open(run(), 'hunter'); s.wager = { stake: 20, leg: s.leg, state: 'set', uid: -1 }; const met = [...s.elitesMet], gold = s.ship.gold; command(s, 'treasureTake'); step(s, STILL); assert.equal(s.wager.state, 'set'); assert.deepEqual([...s.elitesMet], met);
  s.foes.hp[[...s.foes.uid.subarray(0, s.foes.n)].indexOf(s.hunter.uid)] = 0; step(s, STILL); assert.equal(s.wager.state, 'set'); assert.equal(s.ship.gold, gold);
});

test('TREA-3 RUN-7 quitting with the choice open ends the run as quitting does', () => {
  const s = open(run(), 'hull'), had = JSON.stringify([s.weapons, s.crew]); assert.ok(command(s, 'quit').ok); assert.equal(s.mode, 'over'); assert.equal(s.ending, 'quit'); assert.equal(results(s).win, false); assert.equal(JSON.stringify([s.weapons, s.crew]), had);
});

test('TREA-5 WHIRL-9 in a whirlpool\'s arena it is neither drawn nor pointed at, and waits', () => {
  const s = run(); until(s, 'afloat'); const sea = s.arena; s.arena = { x: 0, y: 0 }; assert.equal(treasureAfloat(s), false); assert.equal(s.treasure.state, 'afloat'); s.arena = sea; assert.equal(treasureAfloat(s), true);
});

test('DET-2 the treasure and its hunter are part of the fingerprint', () => {
  const s = run(), h = fingerprint(s), t = s.treasure; for (const [k, v] of [['at', t.at + 1], ['x', 5], ['y', 5], ['state', 'gone']]) { const was = t[k]; t[k] = v; assert.notEqual(fingerprint(s), h, k); t[k] = was; } assert.equal(fingerprint(s), h);
  s.hunter = { uid: 3, until: 9 }; assert.notEqual(fingerprint(s), h); s.hunter = null; s.rng.treasure.s ^= 1; assert.notEqual(fingerprint(s), h);
});
