// Wild seas: the rogue wave, the spiky rocks and the tornado (WILD rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, legSec, results, fingerprint, spawnFoe, MOVE, isDiving } from '../../web/engine/sim.js';
import { solidAt } from '../../web/engine/terrain.js';
import { featureOpen, costOf } from '../../web/engine/captain.js';
import { wildNotice } from '../../web/js/hud.js';
import { isTestRun } from '../../web/js/results.js';
import { STREAMS } from '../../web/engine/rng.js';
import { run, ticks, near, foeIndex, sailToPort } from './helpers.js';

const H = DATA.hazards, W = H.wave, R = H.rocks, HZ = DATA.sim.tickHz, T = sec => Math.round(sec * HZ);
// Wild seas on, but nothing else spawns, and no guns.
const quiet = (patch, opts = {}) => run(d => {
  d.hazards.enabled = true; d.caps.maxAlive = [0, 0, 0]; d.weapons.deckCannons.rangePx = 0; d.flotsam.maxOnSea = 0;
  for (const f of Object.values(d.foes)) delete f.everySec;
  for (const w of [d.waves.leg1, d.waves.leg2, d.waves.leg3]) { w.elitesAtSec = []; delete w.swarm; }
  if (patch) patch(d);
}, { waves: true, ...opts });
const waveOnly = (patch, opts) => quiet(d => { d.hazards.rocks.fromSec = 1e6; d.hazards.tornado.fromSec = 1e6; if (patch) patch(d); }, { wildSec: 0, ...opts });
const rocksOnly = (patch, opts) => quiet(d => { d.hazards.wave.fromSec = 1e6; d.hazards.tornado.fromSec = 1e6; if (patch) patch(d); }, { wildSec: 0, ...opts });
const totalTo = L => { let t = 0; for (let k = 2; k <= L; k++) t += costOf(DATA, k); return t; };
const spikes = s => { const out = []; for (let i = 0; i < s.foes.n; i++) if (s.foes.mv[i] === MOVE.spikes) out.push(i); return out; };
// One rock, up and hard, with its middle at (x, y).
const rockAt = (x, y, patch, opts) => {
  const s = quiet(d => { d.hazards.wave.fromSec = 1e6; d.hazards.rocks.fromSec = 1e6; d.hazards.tornado.fromSec = 1e6; if (patch) patch(d); }, opts), uid = spawnFoe(s, 'spikyRock', x, y);
  ticks(s, T(R.riseSec) - 1);
  return { s, uid };
};

test('WILD-1 CPT-4 rogue waves and spiky rocks come at every captain level, on every leg; tornadoes from level 10, a run without them is otherwise the same, and a replay knows', () => {
  assert.deepEqual([9, 10].map(L => featureOpen(DATA, totalTo(L), 'wild')), [false, true]);
  const w = quiet(), n = quiet(null, { noWild: true });
  for (let leg = 1; leg <= 3; leg++) {
    const [all, few] = [false, true].map(noWild => quiet(null, { noWild, leg }).wild);
    assert.ok(all.twists.length > 0); assert.deepEqual(few.twists, []);
    assert.ok(few.waves.length >= 2 && few.rocks.length >= 4); assert.deepEqual([few.waves, few.rocks], [all.waves, all.rocks]);
  }
  assert.deepEqual([results(w).noWild, results(n).noWild], [false, true]);
  for (const k of STREAMS) if (k !== 'wild') assert.equal(w.rng[k].s, n.rng[k].s, k);
  assert.equal(quiet(d => { d.hazards.enabled = false; }).wild, null);
  assert.equal(run(d => { d.hazards.enabled = true; }).wild, null, 'none without waves');
  assert.equal(isTestRun({ wild: 0 }), true);
});

test('WILD-1 DET-2 the same seed gives the same wild seas, and every leg has its own', () => {
  const go = () => { const s = quiet(null, { seed: 5, god: true }); ticks(s, T(80)); return fingerprint(s); };
  assert.equal(go(), go());
  const s = quiet(null, { god: true, seed: 5 }), first = JSON.stringify(s.wild);
  sailToPort(s); step(s, { cmd: 'castOff' });
  assert.equal(s.leg, 2); assert.notEqual(JSON.stringify(s.wild), first); assert.equal(s.wild.wave, null);
});

test('WILD-2 WILD-4 the times: each in its own window, and a wave is over before the leg is', () => {
  for (let leg = 1; leg <= 3; leg++) for (let seed = 1; seed <= 60; seed++) {
    const { waves, rocks } = quiet(null, { seed, leg }).wild;
    assert.ok(waves.length >= 2 && rocks.length >= 4, `${waves.length} ${rocks.length}`);
    waves.forEach((q, k) => { const t = q.at / HZ - W.fromSec - k * W.everySec; assert.ok(t > -0.01 && t < W.jitterSec + 0.01); });
    rocks.forEach((q, k) => { const t = q.at / HZ - R.fromSec - k * R.everySec; assert.ok(t > -0.01 && t < R.jitterSec + 0.01); assert.equal(q.spots.length, R.count[leg - 1]); });
    assert.ok(waves.at(-1).at / HZ + W.warnSec + (W.lengthPx + W.thickPx) / W.speedPxPerSec <= legSec(DATA, leg) + 0.01);
  }
});

test('WILD-2 its path shows first, through the ship; nothing is hit until it rolls, and the slowest ship can get out', () => {
  const s = waveOnly(), hull = s.ship.hull;
  ticks(s, 1); const q = s.wild.wave;
  assert.ok(near(q.x + Math.cos(q.a) * W.lengthPx / 2, 0, 1e-6) && near(q.y + Math.sin(q.a) * W.lengthPx / 2, 0, 1e-6), 'the ship is in the middle');
  ticks(s, T(W.warnSec) - 1); assert.equal(s.ship.hull, hull); assert.ok(q.at < 0);
  const slow = Math.min(...Object.values(DATA.hulls).map(h => h.speedPxPerSec)), wide = Math.max(...Object.values(DATA.hulls).map(h => h.radiusPx));
  assert.ok((W.widePx / 2 + wide) / slow < W.warnSec - 1, 'with a second to spare');
  const t = waveOnly(null, { hull: 'galleon' }); ticks(t, 1); const a = t.wild.wave.a;
  ticks(t, T(12), { mx: -Math.sin(a), my: Math.cos(a) });
  assert.equal(t.ship.hull, t.ship.maxHull); assert.equal(t.wild.wave, null, 'and it is gone');
});

test('WILD-3 it takes shipShare of the hull, once, and never the last of it, however weak the ship', () => {
  const s = waveOnly(); ticks(s, T(12)); assert.ok(near(s.ship.hull, s.ship.maxHull * (1 - W.shipShare), 1e-6));
  const t = waveOnly(); t.ship.hull = t.ship.maxHull * 0.3; ticks(t, T(12)); assert.ok(near(t.ship.hull, W.keepShare * t.ship.maxHull)); assert.equal(t.mode, 'sea');
  const u = waveOnly(); u.ship.hull = 1; ticks(u, T(12)); assert.equal(u.ship.hull, 1, 'a ship below the floor loses nothing');
});

test('WILD-3 it hits every foe in its path once, by the leg, with their drops; not those outside, flying, or on land', () => {
  for (const leg of [1, 3]) {
    const s = waveOnly(d => { for (const f of Object.values(d.foes)) f.speedPxPerSec = 0; }, { leg, god: true }); ticks(s, 1);
    const a = s.wild.wave.a, at = (type, along, across) => spawnFoe(s, type, s.ship.x + Math.cos(a) * along - Math.sin(a) * across, s.ship.y + Math.sin(a) * along + Math.cos(a) * across);
    const raider = at('raider', 60, 20), whale = at('whale', -80, 0), out = at('whale', 40, W.widePx / 2 + 60), nest = at('crabNest', 120, -10);
    const hp = uid => s.foes.hp[foeIndex(s, uid)], [w0, o0, n0] = [hp(whale), hp(out), hp(nest)], gems = s.gems.n;
    ticks(s, T(10));
    assert.equal(foeIndex(s, raider), -1); assert.ok(s.gems.n + s.ship.xp > gems, 'its gem is left');
    assert.ok(near(w0 - hp(whale), W.foeDamage * DATA.leg.hpMult[leg - 1], 1e-6));
    assert.equal(hp(out), o0); assert.equal(hp(nest), n0);
    assert.equal(s.dmgTotal.reduce((x, y) => x + y, 0), 0, 'no weapon is credited');
  }
});

test('WILD-3 WHIRL-9 in a whirlpool the wave waits with the sea; the storm ends its leg only after it', () => {
  const s = waveOnly(d => { d.whirl.enabled = true; }, { god: true, whirlSec: 0 });
  ticks(s, 10); const age = s.wild.wave.age;
  s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; ticks(s, 60);
  assert.ok(s.arena); assert.ok(s.wild.wave.age <= age + 1);
});

test('WILD-4 the water boils riseSec long where rocks will come up, near the ship but not on it, and off the land', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const s = rocksOnly(d => { d.terrain.enabled = true; }, { leg: 3, seed }); ticks(s, 1);
    const up = spikes(s); assert.equal(up.length, R.count[2]);
    for (const i of up) {
      assert.ok(isDiving(s, i), 'out of reach while it rises');
      const d = Math.hypot(s.foes.x[i], s.foes.y[i]); assert.ok(d >= R.minDistPx - 1, `${d}`);
      assert.ok(!solidAt(s, s.foes.x[i], s.foes.y[i], s.foes.r[i] - 0.01));
    }
    ticks(s, T(R.riseSec)); for (const i of spikes(s)) assert.ok(!isDiving(s, i));
  }
  assert.ok(R.minDistPx > DATA.hazards.spikyRock.radiusPx + 9 + 30); assert.ok(R.maxDistPx < DATA.view.refW / 2);
});

test('WILD-5 they stop the ship and hurt it every hitSec it leans on them; even the Flying Dutchman', () => {
  for (const hull of ['sloop', 'flyingDutchman']) {
    const { s } = rockAt(60, 0, null, { hull }), r = H.spikyRock.radiusPx + DATA.hulls[hull].radiusPx, max = s.ship.maxHull;
    let least = Infinity, first = 0;
    for (let k = 0; k < T(4); k++) { step(s, { mx: 1, my: 0 }); least = Math.min(least, Math.hypot(s.ship.x - s.foes.x[0], s.ship.y - s.foes.y[0])); if (!first && s.ship.hull < max) first = k; }
    assert.ok(least >= r - 1e-6, `${hull} ${least}`);
    const hits = Math.round((max - s.ship.hull) / R.shipDamage), want = (T(4) - first) / T(R.hitSec);
    assert.ok(Math.abs(hits - want) <= 1.1, `${hits} hits, ${want}`);
    ticks(s, T(3), { mx: 1, my: 0.6 }); assert.ok(s.ship.x > 60 || s.ship.y > r * 0.9, 'it slides round');
  }
});

test('WILD-5 they hurt foes that touch them, by the leg, and stop them; not gulls', () => {
  const { s, uid } = rockAt(0, 60, d => { d.foes.whale.speedPxPerSec = 0; d.foes.gull.speedPxPerSec = 0; }, { leg: 2, god: true });
  const w = spawnFoe(s, 'whale', 8, 62), g = spawnFoe(s, 'gull', 0, 60), i = foeIndex(s, w), hp = s.foes.hp[i], gh = s.foes.hp[foeIndex(s, g)];
  ticks(s, T(R.hitSec) + 1);
  const lost = (hp - s.foes.hp[foeIndex(s, w)]) / (R.foeDamage * DATA.leg.hpMult[1]);
  assert.ok(near(lost, Math.round(lost)) && lost > 0.99 && lost < 2.01, `${lost}`);
  assert.equal(s.foes.hp[foeIndex(s, g)], gh);
  const k = foeIndex(s, uid), j = foeIndex(s, w); assert.ok(Math.hypot(s.foes.x[k] - s.foes.x[j], s.foes.y[k] - s.foes.y[j]) >= s.foes.r[k] + s.foes.r[j] - 1);
});

test('WILD-6 guns shoot them apart, with no drops and no credit; left alone they go after staySec; hooks don\'t move them', () => {
  const { s, uid } = rockAt(50, 0, d => { d.weapons.deckCannons.rangePx = 130; }), sunk = s.ship.sunk;
  ticks(s, T(12)); assert.equal(foeIndex(s, uid), -1); assert.ok(s.legTick < T(R.riseSec + R.staySec)); assert.deepEqual([s.ship.sunk - sunk, s.gems.n, s.coins.n, s.ship.xp], [0, 0, 0, 0]);
  const b = rockAt(100, 0); ticks(b.s, T(R.staySec) - 2); assert.ok(foeIndex(b.s, b.uid) >= 0); ticks(b.s, 5); assert.equal(foeIndex(b.s, b.uid), -1);
  const h = rockAt(60, 0, d => { d.hazards.spikyRock.hp = 1e6; }, { weapons: [{ id: 'harpoonLine', level: 6 }] }); ticks(h.s, T(6));
  const i = foeIndex(h.s, h.uid); assert.deepEqual([h.s.foes.x[i], h.s.foes.y[i]], [60, 0]); assert.ok(h.s.foes.hp[i] < 1e6);
});

test('WILD-6 WHIRL-5 a whirlpool leaves them be', () => {
  const s = quiet(d => { d.whirl.enabled = true; d.hazards.rocks.fromSec = 1e6; }, { whirlSec: 0, god: true }); ticks(s, 1);
  s.ship.x -= 300; const uid = spawnFoe(s, 'spikyRock', s.whirl.x + 20, s.whirl.y), x = s.foes.x[foeIndex(s, uid)];
  ticks(s, T(5)); assert.equal(s.foes.x[foeIndex(s, uid)], x);
});

test('WILD-7 the banners: a rogue wave, then spiky rocks, and nothing on calm seas', () => {
  const s = waveOnly(); assert.equal(wildNotice(s), null); ticks(s, 1); assert.match(wildNotice(s).title, /Rogue wave/);
  const r = rocksOnly(); ticks(r, 1); assert.match(wildNotice(r).title, /Spiky rocks/);
  const calm = quiet(d => { d.hazards.enabled = false; }); ticks(calm, T(60)); assert.equal(wildNotice(calm), null);
});

// --- The tornado -------------------------------------------------------------
const N = H.tornado;
const twisterOnly = (patch, opts) => quiet(d => { d.hazards.wave.fromSec = 1e6; d.hazards.rocks.fromSec = 1e6; if (patch) patch(d); }, { wildSec: 0, ...opts });
// One that has formed, standing still at (x, y).
const twisterAt = (x, y, patch, opts) => {
  const s = twisterOnly(d => { d.hazards.tornado.speedPxPerSec = 0; if (patch) patch(d); }, opts);
  ticks(s, 1); Object.assign(s.wild.twister, { x, y, age: T(N.formSec) }); return s;
};

test('WILD-8 the tornado: one on leg 1 and two on the later ones, in their windows, gone before the leg ends; it forms off the ship and does nothing at first', () => {
  for (let leg = 1; leg <= 3; leg++) for (let seed = 1; seed <= 40; seed++) {
    const { twists } = quiet(null, { seed, leg }).wild;
    assert.equal(twists.length, leg === 1 ? 1 : 2);
    twists.forEach((q, k) => { const t = q.at / HZ - N.fromSec - k * N.everySec; assert.ok(t > -0.01 && t < N.jitterSec + 0.01); });
    assert.ok(twists.at(-1).at / HZ + N.formSec + N.staySec <= legSec(DATA, leg));
  }
  const s = twisterOnly(); ticks(s, 1); const q = s.wild.twister, x = q.x;
  assert.ok(near(Math.hypot(q.x, q.y), N.distPx)); assert.ok(N.distPx > N.reachPx + 9);
  s.ship.x = q.x; s.ship.y = q.y; ticks(s, T(N.formSec) - 1);
  assert.equal(s.ship.hull, s.ship.maxHull); assert.equal(q.x, x); ticks(s, 2); assert.ok(s.ship.hull < s.ship.maxHull);
});

test('WILD-8 it sets off for the ship\'s side of the sea, wanders, and is gone after staySec', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = twisterOnly(null, { seed, god: true }); ticks(s, 1); const q = s.wild.twister, x0 = q.x, y0 = q.y;
    assert.ok(Math.abs(Math.atan2(Math.sin(q.a - Math.atan2(-y0, -x0)), Math.cos(q.a - Math.atan2(-y0, -x0)))) <= N.aimDeg * Math.PI / 180 + 1e-9);
    ticks(s, T(N.formSec + 3)); assert.ok(near(Math.hypot(q.x - x0, q.y - y0), 3 * N.speedPxPerSec, 6));
    ticks(s, T(N.staySec - 3) + 1); assert.equal(s.wild.twister, null);
  }
});

test('WILD-9 it spins foes round it and in, more the nearer they are; not rocks, gulls or nests, nor what is out of reach', () => {
  const s = twisterAt(200, 0, d => { for (const f of Object.values(d.foes)) f.speedPxPerSec = 0; d.hazards.tornado.foeDamage = 0; }, { god: true });
  const near1 = spawnFoe(s, 'whale', 235, 0), far = spawnFoe(s, 'whale', 200, -N.reachPx - 5), gull = spawnFoe(s, 'gull', 190, 30), rock = spawnFoe(s, 'spikyRock', 200, -30);
  const at = uid => { const i = foeIndex(s, uid); return [s.foes.x[i], s.foes.y[i]]; }, turn = [];
  for (let k = 0; k < T(3); k++) { step(s, { mx: 0, my: 0 }); const [x, y] = at(near1); turn.push(Math.atan2(y, x - 200)); }
  let round = 0; for (let k = 1; k < turn.length; k++) round += Math.atan2(Math.sin(turn[k] - turn[k - 1]), Math.cos(turn[k] - turn[k - 1]));
  assert.ok(Math.abs(round) > 2 * Math.PI, `${round}`); const [x, y] = at(near1); assert.ok(Math.hypot(x - 200, y) < 35);
  assert.deepEqual(at(far), [200, -N.reachPx - 5]); assert.deepEqual(at(rock), [200, -30]); assert.ok(foeIndex(s, gull) >= 0);
});

test('WILD-9 every ship gets out of a moving one, from its very middle, holding any one direction at all, straight or bending', () => {
  let slowest = 0;
  for (const hull of Object.keys(DATA.hulls)) for (const bend of [-1, 0, 1]) for (let k = 0; k < 24; k++) {
    const s = twisterOnly(null, { hull }), a = k / 24 * 2 * Math.PI, go = { mx: Math.cos(a), my: Math.sin(a) }; ticks(s, 1);
    Object.assign(s.wild.twister, { x: 0, y: 0, a: 0, turn: bend * N.turnDegPerSec * Math.PI / 180, age: T(N.formSec) }); s.ship.x = s.ship.y = 0; // it heads right
    const q = s.wild.twister; let last = 0;
    for (let t = 1; s.wild.twister; t++) { step(s, go); if (Math.hypot(s.ship.x - q.x, s.ship.y - q.y) <= N.corePx + DATA.hulls[hull].radiusPx) last = t; }
    const lost = s.ship.maxHull - s.ship.hull, what = `${hull} held ${k * 15} degrees, bend ${bend}`;
    assert.ok(last <= T(2.5), `${what}: in its core until ${last / HZ} s`); assert.ok(lost <= 4 * N.shipDamage, `${what}: lost ${lost}`);
    slowest = Math.max(slowest, last);
  }
  assert.ok(slowest > T(0.5));
});

test('WILD-9 it carries no foe into a rock or island', () => {
  const s = twisterAt(0, 0, d => { for (const f of Object.values(d.foes)) f.speedPxPerSec = 0; d.hazards.tornado.foeDamage = 0; }, { god: true });
  const rock = { kind: 'rock', x: 300, y: 0, r: 20 }, big = { leg: 0, x0: -1, y0: -1, w: 2, cellPx: 1e6, grid: Array(4).fill(rock), all: [rock] };
  Object.defineProperty(s, 'terrain', { get: () => big, set: () => {} });
  const q = s.wild.twister, gap = rock.r + 12; q.x = rock.x - gap; q.y = rock.y; s.ship.x = q.x - 120; s.ship.y = q.y; // beside a rock
  for (let k = 0; k < 6; k++) spawnFoe(s, 'raider', q.x - 40, q.y - 25 + 10 * k);
  let touched = 0;
  for (let k = 0; k < T(5); k++) {
    q.age = T(N.formSec); step(s, { mx: 0, my: 0 });
    for (let i = 0; i < s.foes.n; i++) { const d = Math.hypot(s.foes.x[i] - rock.x, s.foes.y[i] - rock.y) - rock.r - s.foes.r[i]; assert.ok(d > -1, `${d}`); if (d < 3) touched++; }
  }
  assert.ok(touched > 0, 'some were carried up against it');
});

test('WILD-10 its middle hurts the ship and foes every hitSec; foes by the leg, with their drops and no credit to a weapon', () => {
  const s = twisterAt(0, 0, d => { d.foes.whale.speedPxPerSec = 0; }, { leg: 2 }); s.ship.x = 0; s.ship.y = 0;
  const w = spawnFoe(s, 'whale', 10, 0), hp = s.foes.hp[foeIndex(s, w)], touch = () => (s.ship.maxHull - s.ship.hull);
  s.foes.dmg[foeIndex(s, w)] = 0;
  for (let k = 0; k < T(2); k++) { s.ship.x = 0; s.ship.y = 0; step(s, { mx: 0, my: 0 }); } // the whale would push it out
  assert.ok(near((hp - s.foes.hp[foeIndex(s, w)]) / (N.foeDamage * DATA.leg.hpMult[1]), 4, 1.01)); assert.ok(near(touch() / N.shipDamage, 4, 0.01), `${touch()}`);
  assert.equal(s.dmgTotal.reduce((x, y) => x + y, 0), 0);
  spawnFoe(s, 'raider', 5, 5); ticks(s, T(6)); assert.equal(s.count.byType.raider, 1); assert.ok(s.ship.sunk >= 1);
});

test('WILD-7 the tornado has its banner', () => { const s = twisterOnly(); ticks(s, 1); assert.match(wildNotice(s).title, /Tornado/); });
