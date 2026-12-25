// Fort Barnacle: the arena, its attacks, its stages, fair play, the squall and the words (BOSS rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, legSec, command, spawnFoe, dropGem, dropCoin, dropPack, dropCrate, dropChest, bossIndex, recomputeStats, bossAge, squallRate, results, fingerprint, EV } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { stageOf, attackLimit, omenLeft } from '../../web/engine/fort.js';
import { under } from '../../web/engine/attacks.js';
import { omenDark, riseShare } from '../../web/js/motion.js';
import { bossWords, omenNotice } from '../../web/js/hud.js';
import { isTestRun } from '../../web/js/results.js';
import { runStall } from '../../tools/stall.js';
import { run, ticks, near, data, sailToPort, countEvents, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz, B = DATA.boss;
const T = sec => Math.round(sec * HZ);
const DEG = Math.PI / 180, SLOWEST = Object.entries(DATA.hulls).sort((a, b) => a[1].speedPxPerSec - b[1].speedPxPerSec || a[1].turnDegPerSec - b[1].turnDegPerSec)[0][0];
// A run at the boss, which has been alive `age` ticks, in the arena; no guns. It attacks only if `fights`.
function atBoss(age = 0, patch, { fights = false, ...opts } = {}) {
  const s = run(patch, { bossAge: age / HZ, ...opts });
  for (const g of s.guns) g.timer = 1e12;
  assert.equal(bossAge(s), age);
  if (!fights) { s.boss.phase = 'rest'; s.boss.rest = 1e12; s.data.boss.speedPxPerSec = 0; }
  return s;
}
const place = (s, dx, dy = 0) => { const A = s.boss.arena; s.ship.x = A.x + dx; s.ship.y = A.y + dy; s.ship.vx = s.ship.vy = 0; };
// The next attack is `name`, at `stage` (0 to 2), its warning just begun; the boss in the middle, the ship at (dx, dy) from it.
function attack(name, { stage = 0, dx = -80, dy = 0, patch, ...opts } = {}) {
  const s = atBoss(0, d => { if (patch) patch(d); d.boss.stageAttacks = [0, 1, 2].map(() => [name]); }, { fights: true, ...opts });
  const B = s.boss, i = bossIndex(s);
  place(s, dx, dy);
  B.stage = stage; B.phase = 'rest'; B.rest = 0; B.ticks = 0; s.foes.hp[i] = B.maxHp * (1 - stage / 3) - 1;
  step(s, IDLE);
  assert.deepEqual([B.phase, B.attack], ['warn', name]);
  return s;
}
const until = (s, ok, input = IDLE, most = 1e4) => { let n = 0; while (!ok() && s.mode === 'sea' && n++ < most) step(s, typeof input === 'function' ? input(s) : input); assert.ok(n < most, 'it happens'); return n; };

// BOSS-8: never nearer the rising fort than its swell, at any tick.
const clearOf = s => { const A = s.boss.arena, d = Math.hypot(s.ship.x - A.x, s.ship.y - A.y); assert.ok(d >= B.riseRadiusPx - 1e-3, `${d} px from the middle`); };

test('BOSS-8 at the leg\'s end: foes go with no drops, everything afloat is the ship\'s with its level-up and chest, and the two meet in the arena, the fort on its way up for boss.introSec while the ship sails', () => {
  const s = run(d => { d.leg.durationSec = 1; }, { leg: DATA.run.legs, crew: [] });
  for (const g of s.guns) g.timer = 1e12;
  ticks(s, HZ - 1);
  spawnFoe(s, 'raider', 100, 0); spawnFoe(s, 'seaSerpent', 160, 0);
  const lvl = s.ship.level, hull0 = s.ship.maxHull; // (the chest may bring a bigger hull)
  dropGem(s, 300, 0, s.ship.xpNext); dropCoin(s, -300, 0, 7); dropPack(s, 0, 250); dropCrate(s, 0, -250); dropChest(s, 500, 0);
  s.ship.hull = 20;
  const sunk = s.ship.sunk;
  step(s, IDLE);
  assert.equal(s.phase, 'boss');
  assert.equal(s.ship.level, lvl + 1);
  assert.ok(s.ship.gold >= 7);
  assert.ok(near(s.ship.hull - (s.ship.maxHull - hull0), 20 + 2 * DATA.healthPack.hull), `the pack and the crate's pack: ${s.ship.hull}`);
  assert.equal(s.mode, 'chest'); assert.equal(s.reveals.length, 1); assert.equal(s.pendingLevels, 1, 'its cards wait behind the chest');
  assert.equal(s.ship.sunk, sunk);
  for (const pool of ['gems', 'coins', 'packs', 'crates', 'chests', 'foeShots']) assert.equal(s[pool].n, 0, pool);
  assert.equal(s.foes.n, 1, 'the boss alone');
  const A = s.boss.arena, i = bossIndex(s);
  assert.deepEqual([s.foes.x[i], s.foes.y[i]], [A.x, A.y], 'the boss in the middle');
  assert.ok(near(A.x - s.ship.x, DATA.arena.startPx) && near(s.ship.y, A.y));
  s.mode = 'sea'; s.reveals = []; s.pendingLevels = 0;
  const x = s.ship.x;
  for (let n = 0; n < T(B.introSec) - 1; n++) { step(s, { mx: 1, my: 0 }); clearOf(s); } // 'but not into the swell'
  assert.ok(s.ship.x > x + 10, 'the ship sails at once');
  assert.equal(s.foes.x[i], A.x);
  assert.equal(s.warns.length, 0);
  ticks(s, 2, { mx: 1, my: 0 });
  assert.ok(s.warns.length > 0, 'then the first warning');
});

test('BOSS-8 on its way up the fort can\'t be hit or do harm, with every weapon, final form and union, from every side; and it never comes up under the ship', () => {
  const arms = [...Object.keys(DATA.weapons).filter(id => DATA.weapons[id].kind).map(id => ({ id, level: DATA.weapons.maxLevel })),
    ...DATA.evo.recipes.map(r => ({ id: r.becomes, from: r.weapon })), ...DATA.evo.unions.map(r => ({ id: r.becomes, from: r.weapon, also: r.with }))];
  // Straight across the middle, and turning back to it all the time, so the ship is there at the last tick too.
  const steer = { across: (s, a) => ({ mx: -Math.cos(a), my: -Math.sin(a) }), back: s => ({ mx: s.boss.arena.x - s.ship.x, my: s.boss.arena.y - s.ship.y }) };
  for (const w of arms) for (const a of [0, 2, 4]) for (const how in steer) {
    const s = run(null, { bossAge: 0, crew: [] }), A = s.boss.arena; s.weapons = [w]; recomputeStats(s); assert.equal(s.guns[0].id, w.id);
    const hull = s.ship.hull; s.ship.x = A.x + Math.cos(a) * 50; s.ship.y = A.y + Math.sin(a) * 50;
    for (let n = 0; n < T(B.introSec) - 1; n++) { step(s, steer[how](s, a)); clearOf(s); assert.equal(s.foes.hp[bossIndex(s)], B.hp, w.id); }
    assert.equal(s.boss.phase, 'intro'); assert.equal(s.ship.hull, hull);
    step(s, steer[how](s, a)); step(s, IDLE); assert.equal(s.boss.phase, 'warn', 'the first warning comes as soon as it is up'); assert.ok(Math.hypot(s.ship.x - A.x, s.ship.y - A.y) > B.radiusPx + DATA.hulls[s.hull].radiusPx, 'clear of it');
    ticks(s, 1); assert.equal(s.ship.hull, hull);
  }
});

test('BOSS-26 the sea stirs for the last boss.omenSec before the fort, on the last leg only, and the run is the same', () => {
  const at = (leg, left) => { const s = run(d => { d.leg.durationSec = 60; }, { leg }); s.legTick = T(60 - left); return s; }, last = DATA.run.legs;
  assert.equal(omenLeft(at(last, B.omenSec + 1)), -1); assert.ok(near(omenLeft(at(last, 5)), 5)); assert.equal(omenLeft(at(last - 1, 5)), -1);
  const s = at(last, 5); s.arena = {}; assert.equal(omenLeft(s), -1, 'not inside a whirlpool'); s.arena = null;
  for (const mode of ['levelUp', 'chest']) { s.mode = mode; assert.ok(omenLeft(s) > 0, `dark behind a card too: ${mode}`); } s.mode = 'over'; assert.equal(omenLeft(s), -1);
  assert.equal(omenLeft(run(null, { bossAge: 0 })), -1, 'over once it has come');
  assert.match(omenNotice(DATA, at(last, 5)).text, new RegExp(B.name)); assert.equal(omenNotice(DATA, at(last, 50)), null);
  assert.equal(omenDark(-1, 12), 0); assert.ok(omenDark(1, 12) > omenDark(10, 12) && omenDark(0, 12) <= 0.3);
  const b = run(null, { bossAge: 0 }); b.data.boss.introSec = 2; assert.equal(riseShare(b), 0); b.boss.ticks = HZ; assert.equal(riseShare(b), 0.5); b.boss.phase = 'rest'; assert.equal(riseShare(b), 1);
});

test('BOSS-9 the ring stops the ship and the boss and never hurts; no rocks, islands or seaweed; the boss\'s shots end at the ring', () => {
  const s = createRun(data(d => { d.boss.speedPxPerSec = 0; }), { seed: 3, bossAge: 0, waves: true }), A = s.boss.arena, R = DATA.hulls[s.hull].radiusPx;
  s.boss.phase = 'rest'; s.boss.rest = 1e12;
  assert.equal(A.r, DATA.arena.radiusPx);
  assert.equal(s.terrain.all.length, 0);
  const h = s.ship.hull;
  ticks(s, 300, { mx: -1, my: 0 });
  assert.ok(near(Math.hypot(s.ship.x - A.x, s.ship.y - A.y), A.r - R, 0.01));
  assert.equal(s.ship.hull, h);
  assert.equal(s.terrain.all.length, 0, 'none come later');
  // The boss, chasing a ship at the ring, stops with its edge there.
  const q = atBoss(0, d => { d.boss.touchDamage = 0; }), i = bossIndex(q);
  q.data.boss.speedPxPerSec = 200; place(q, 121);
  ticks(q, 200, { mx: 1, my: 0 });
  assert.ok(q.foes.x[i] - q.boss.arena.x <= A.r - B.radiusPx + 1e-6);
  const z = attack('ring', { god: true });
  until(z, () => z.foeShots.n > 0);
  let far = 0;
  until(z, () => { for (let k = 0; k < z.foeShots.n; k++) far = Math.max(far, Math.hypot(z.foeShots.x[k] - z.boss.arena.x, z.foeShots.y[k] - z.boss.arena.y)); return !z.foeShots.n; });
  assert.ok(far <= A.r && far > A.r - 3, `${far}`);
});

test('BOSS-10 HEAL-2 no waves, tuna, gulls, nests, elites, swarms or crates in the boss fight, and the crew\'s repairs go on', () => {
  const s = run(d => { d.caps.enabled = false; d.terrain.enabled = true; }, { bossAge: 0, waves: true, god: true, crew: [{ id: 'carpenter', level: 3 }] });
  for (const g of s.guns) g.timer = 1e12;
  s.boss.phase = 'rest'; s.boss.rest = 1e12; s.ship.hull = 10;
  const n = s.count.spawned, c = s.crateCount;
  ticks(s, 130 * HZ);
  assert.deepEqual([s.count.spawned - n, s.crateCount - c, s.foes.n], [0, 0, 1]);
  assert.ok(s.ship.hull > 11);
});

test('BOSS-11 RUN-5 RUN-6 no time limit: far past the whirlpool\'s it goes on; sinking the boss is Victory, sinking is the end', () => {
  const s = atBoss();
  ticks(s, T(2 * DATA.whirl.fightSec));
  assert.equal(s.mode, 'sea');
  s.foes.hp[bossIndex(s)] = 0; step(s, IDLE);
  assert.equal(s.ending, 'victory');
  const t = atBoss();
  t.ship.hull = 0; step(t, IDLE);
  assert.equal(t.ending, 'sunk');
});

test('BOSS-12 one attack at a time: warning, landing, rest; still until the attack is over, then a drift at boss.speedPxPerSec; a warning never moves and none shows while old shots fly', () => {
  const s = atBoss(0, null, { fights: true, god: true, seed: 4 }), f = s.foes, i = 0, seen = new Set();
  s.foes.hp[i] = 1; // the last stage has every attack
  let was = 'intro', x = f.x[i], y = f.y[i], shape = '';
  for (let k = 0; k < 150 * HZ; k++) {
    step(s, botInput(s)); s.ev.n = 0; f.hp[i] = 1;
    if (s.mode !== 'sea') { s.mode = 'sea'; s.pendingLevels = 0; s.picker = null; }
    const P = s.boss.phase, moved = Math.hypot(f.x[i] - x, f.y[i] - y);
    if (P !== was) assert.ok(({ intro: ['warn'], warn: ['attack'], attack: ['rest', 'daze'], daze: ['rest'], rest: ['warn'] })[was].includes(P), `${was} to ${P}`);
    if (P === 'warn') {
      assert.equal(s.foeShots.n, 0, 'no old shots');
      const now = JSON.stringify(s.warns.map(w => [w.x, w.y, w.a, w.r]));
      if (was === 'warn' && s.warns.length) assert.equal(now, shape); else seen.add(s.boss.attack);
      shape = now;
    } else assert.equal(s.warns.length, 0);
    if (P === 'warn' || P === 'daze' || (P === 'attack' && s.boss.attack !== 'charge')) assert.ok(moved < 1e-9 || P !== was, `still in ${P}`);
    if (P === 'rest') assert.ok(moved <= B.speedPxPerSec / HZ + 1e-9);
    was = P; x = f.x[i]; y = f.y[i];
  }
  assert.equal(seen.size, 5, [...seen].join());
});

test('BOSS-13 an attack and the boss\'s touch take at most boss.attackMaxDamage between two warnings, after CREW-7; crabs are not counted', () => {
  // Sat on by the boss while a slam lands: 25 and 18, but 30 in all.
  const s = attack('slams', { dx: 34 }), h = s.ship.maxHull;
  until(s, () => s.boss.phase === 'rest');
  s.data.boss.speedPxPerSec = 0;
  ticks(s, 60);
  assert.ok(near(h - s.ship.hull, B.attackMaxDamage), `${h - s.ship.hull}`);
  // A crab on top of it all still bites.
  spawnFoe(s, 'crab', s.ship.x + 15, s.ship.y);
  ticks(s, 2);
  assert.ok(near(h - s.ship.hull, B.attackMaxDamage + DATA.foes.crab.touchDamage), `${h - s.ship.hull}`);
  // The next warning starts a new count.
  s.foes.hp[s.foes.n - 1] = 0; s.ship.hull = 100;
  s.boss.rest = 0; until(s, () => s.boss.phase === 'warn'); ticks(s, 40);
  assert.ok(near(s.ship.hull, 100 - B.touchDamage), `${s.ship.hull}`);
  // With the Iron Figurehead each hit is smaller, and the limit is on what is left.
  const c = attack('slams', { dx: 34, crew: [{ id: 'ironFigurehead', level: 5 }] }), hc = c.ship.maxHull, m = c.stats.hitMult;
  assert.ok(m < 1 && near(hc - c.ship.hull, B.touchDamage * m, 1e-6));
  // Every attack in a long fight, against a ship that never moves.
  const z = atBoss(0, d => { d.boss.crabCount = 0; }, { fights: true });
  let from = 1e9, was = '';
  z.foes.hp[0] = 1; z.ship.maxHull = z.ship.hull = 1e6;
  for (let k = 0; k < 90 * HZ; k++) { step(z, IDLE); z.foes.hp[0] = 1; if (z.boss.phase === 'warn' && was !== 'warn') from = z.ship.hull; assert.ok(from - z.ship.hull <= B.attackMaxDamage + 1e-6 || from === 1e9); was = z.boss.phase; }
});

test('BOSS-14 the charge: a lane as wide as the boss from it through the ship to the ring; it rushes there, touches once, and lies dazed and harmless', () => {
  const s = attack('charge', { dx: -80, dy: 30 }), w = s.warns[0], i = bossIndex(s), f = s.foes, A = s.boss.arena;
  assert.equal(s.warns.length, 1);
  assert.deepEqual([w.shape, w.wide, w.ticks], ['lane', 2 * B.radiusPx, T(B.chargeWarnSec)]);
  assert.ok(near(w.a, Math.atan2(30, -80), 1e-9));
  assert.ok(near(w.len, A.r, 1e-6), 'from the middle it reaches the ring');
  const h = s.ship.hull;
  until(s, () => s.boss.phase === 'attack');
  assert.equal(s.ship.hull, h, 'the lane itself does nothing');
  const x = f.x[i], y = f.y[i]; step(s, IDLE);
  assert.ok(near(Math.hypot(f.x[i] - x, f.y[i] - y), B.chargeSpeedPxPerSec / HZ, 1e-6));
  until(s, () => s.boss.phase === 'daze');
  assert.ok(near(Math.hypot(f.x[i] - A.x, f.y[i] - A.y), A.r - B.radiusPx, 0.05), 'it met the ring');
  assert.ok(near(h - s.ship.hull, B.touchDamage), 'one touch');
  const often = attack('charge', { dx: -110, patch: d => { d.foe.touchCooldownSec = 0; } }); // not just because of FOE-3's wait
  until(often, () => often.boss.phase === 'daze');
  assert.ok(near(often.ship.maxHull - often.ship.hull, B.touchDamage), `${often.ship.maxHull - often.ship.hull}`);
  s.ship.x = f.x[i] + 20; s.ship.y = f.y[i];
  const at = [f.x[i], f.y[i]], h2 = s.ship.hull;
  ticks(s, T(B.chargeDazeSec) - 2);
  assert.equal(s.boss.phase, 'daze');
  assert.deepEqual([f.x[i], f.y[i], s.ship.hull], [...at, h2], 'still and harmless');
  ticks(s, 3);
  assert.equal(s.boss.phase, 'rest');
});

test('BOSS-15 the slams: the first circle on the ship, the others from the six places round it inside the arena, by the stage; each does boss.slamDamage', () => {
  for (const stage of [0, 1, 2]) for (let seed = 1; seed <= 12; seed++) {
    const s = attack('slams', { stage, seed, dx: -80, dy: seed * 4 }), A = s.boss.arena, [first, ...more] = s.warns;
    assert.ok(s.warns.every(w => w.shape === 'circle' && w.r === B.slamRadiusPx && w.ticks === T(B.slamsWarnSec) && w.dmg === B.slamDamage));
    assert.deepEqual([first.x, first.y], [s.ship.x, s.ship.y]);
    let fit = 0;
    for (let k = 0; k < 6; k++) if (Math.hypot(first.x + Math.cos(k * 60 * DEG) * B.slamGapPx - A.x, first.y + Math.sin(k * 60 * DEG) * B.slamGapPx - A.y) < A.r) fit++;
    assert.equal(more.length, Math.min(fit, B.slamCircles[stage] - 1));
    for (const w of more) { assert.ok(near(Math.hypot(w.x - first.x, w.y - first.y), B.slamGapPx, 1e-6)); assert.ok(Math.hypot(w.x - A.x, w.y - A.y) < A.r); }
    if (seed > 1) continue;
    const h = s.ship.hull;
    until(s, () => s.boss.phase === 'rest');
    assert.ok(near(h - s.ship.hull, B.slamDamage));
  }
});

test('BOSS-16 the crabs: bubbles at boss.crabCount places evenly round the ring, then a Crab at each, never more than boss.crabMax alive', () => {
  const s = attack('crabs', { stage: 1, god: true }), A = s.boss.arena, spots = s.warns.map(w => [w.x, w.y]);
  const crabs = () => { let n = 0; for (let i = 0; i < s.foes.n; i++) if (s.types[s.foes.type[i]] === 'crab') n++; return n; };
  assert.equal(spots.length, B.crabCount);
  assert.ok(s.warns.every(w => w.shape === 'bubbles' && w.ticks === T(B.crabsWarnSec) && w.dmg === 0));
  const an = spots.map(([x, y]) => Math.atan2(y - A.y, x - A.x)).sort((a, b) => a - b);
  for (let k = 1; k < an.length; k++) assert.ok(near(an[k] - an[k - 1], 2 * Math.PI / B.crabCount, 1e-6));
  for (const [x, y] of spots) { const r = Math.hypot(x - A.x, y - A.y); assert.ok(r < A.r && r > A.r - 20); }
  until(s, () => crabs() > 0);
  assert.equal(crabs(), B.crabCount);
  assert.ok(near(s.foes.hp[s.foes.n - 1], DATA.foes.crab.hp * DATA.leg.hpMult[2]), 'ordinary Crabs');
  for (let k = 0; k < 3; k++) { s.boss.attack = ''; s.boss.phase = 'rest'; s.boss.rest = 0; until(s, () => s.boss.phase === 'warn'); until(s, () => s.boss.phase === 'rest'); }
  assert.equal(crabs(), B.crabMax);
});

test('BOSS-17 the ring: boss.volleyShots even places less one, the gap 60 degrees to one side of the ship, drawn, and one shot straight at it', () => {
  const sides = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const s = attack('ring', { seed, dx: -70, dy: 20 }), w = s.warns[0], i = bossIndex(s), at = Math.atan2(20, -70), turn = a => Math.atan2(Math.sin(a), Math.cos(a));
    assert.deepEqual([w.shape, w.ticks], ['gap', T(B.ringWarnSec)]);
    assert.ok(near(Math.abs(turn(w.a - at)), 60 * DEG, 1e-9));
    assert.ok(near(w.spread, 60 * DEG, 1e-9));
    sides.add(Math.sign(turn(w.a - at)));
    until(s, () => s.foeShots.n > 0);
    const fs = s.foeShots, an = [];
    assert.equal(fs.n, B.volleyShots - 1);
    for (let k = 0; k < fs.n; k++) {
      an.push(turn(Math.atan2(fs.vy[k], fs.vx[k]) - w.a));
      assert.ok(near(Math.hypot(fs.vx[k], fs.vy[k]), B.shotSpeedPxPerSec, 1e-6));
      assert.deepEqual([fs.r[k], fs.dmg[k], fs.kind[k]], [B.shotRadiusPx, B.shotDamage, s.foes.type[i]]);
      assert.ok(Math.abs(an[k]) > 30 * DEG - 1e-9, 'none in the gap');
    }
    an.sort((a, b) => a - b);
    for (let k = 1; k < an.length; k++) assert.ok(near(an[k] - an[k - 1], k === an.length ? 0 : an[k - 1] < 0 && an[k] > 0 ? 60 * DEG : 30 * DEG, 1e-6));
    assert.ok(an.some(a => near(Math.abs(turn(a + w.a - at)), 0, 1e-9)), 'one straight at the ship');
  }
  assert.equal(sides.size, 2, 'either side');
});

test('BOSS-18 the spiral: two opposite arms from 90 degrees to each side of the ship, a shot each every boss.spiralEverySec for boss.spiralSec, turning at boss.spiralDegPerSec the drawn way', () => {
  const ways = new Set();
  for (let seed = 1; seed <= 10; seed++) {
    const s = attack('spiral', { seed, stage: 2, god: true }), w = s.warns[0], fs = s.foeShots, fired = [];
    assert.deepEqual([w.shape, w.ticks, w.dir], ['spin', T(B.spiralWarnSec), s.boss.dir]);
    ways.add(w.dir);
    // Count each shot as it leaves: it is still by the boss.
    until(s, () => s.boss.phase === 'attack');
    let t = 0;
    const look = () => { for (let k = 0; k < fs.n; k++) if (fs.left[k] > B.shotRangePx - 1.6) { fired.push([t, Math.atan2(fs.vy[k], fs.vx[k])]); assert.equal(fs.dmg[k], B.spiralDamage); } };
    look();
    while (s.boss.phase === 'attack') { step(s, IDLE); t++; look(); }
    const times = [...new Set(fired.map(x => x[0]))];
    assert.equal(times.length, Math.ceil(B.spiralSec / B.spiralEverySec));
    assert.equal(fired.length, 2 * times.length);
    times.forEach((x, k) => assert.equal(x, k * T(B.spiralEverySec)));
    for (const [x, a] of fired) {
      const d = a - Math.PI - w.dir * B.spiralDegPerSec * DEG * x / HZ; // the ship is at 180 degrees
      assert.ok(near(Math.abs(Math.sin(d)), 1, 1e-9), `${x} ${a}`);
    }
  }
  assert.equal(ways.size, 2, 'either way round');
});

test('BOSS-19 the stage goes by the share of its health left, in thirds, and never back; an attack under way finishes first', () => {
  assert.deepEqual([1, 0.7, 2 / 3 + 1e-6, 2 / 3, 0.5, 1 / 3 + 1e-6, 1 / 3, 0.01, 0].map(x => stageOf(DATA, x)), [0, 0, 0, 1, 1, 1, 2, 2, 2]);
  assert.deepEqual(B.stageAttacks, [['charge', 'slams', 'ring'], ['charge', 'slams', 'ring', 'crabs'], ['charge', 'slams', 'ring', 'crabs', 'spiral']]);
  const s = attack('ring', { god: true }), i = bossIndex(s);
  s.foes.hp[i] = s.boss.maxHp / 2;
  until(s, () => { assert.equal(s.boss.stage, 0); return s.boss.phase === 'rest'; });
  step(s, IDLE);
  assert.equal(s.boss.stage, 1);
  s.foes.hp[i] = s.boss.maxHp;
  ticks(s, 30);
  assert.equal(s.boss.stage, 1, 'never back');
  // The rest is as long as the stage says.
  for (const stage of [0, 1, 2]) { const q = attack('slams', { stage, god: true }); until(q, () => q.boss.phase === 'rest'); assert.equal(until(q, () => q.boss.phase === 'warn'), T(B.restSec[stage])); }
});

test('BOSS-20 DET-3 the next attack is drawn from the stage\'s list, never the last one again, all from the boss stream', () => {
  for (const stage of [0, 1, 2]) {
    const s = atBoss(0, null, { fights: true, god: true, seed: 9 }), n = {}, before = JSON.stringify([s.rng.sea, s.rng.loot, s.rng.tavern, s.rng.whirl]);
    s.boss.stage = stage;
    let last = '';
    for (let k = 0; k < 300; k++) {
      s.boss.phase = 'rest'; s.boss.rest = 0; s.boss.ticks = 0; s.warns = []; s.foes.hp[bossIndex(s)] = s.boss.maxHp;
      step(s, IDLE);
      assert.notEqual(s.boss.attack, last); last = s.boss.attack; n[last] = (n[last] || 0) + 1;
    }
    assert.deepEqual(Object.keys(n).sort(), [...B.stageAttacks[stage]].sort());
    for (const k in n) assert.ok(n[k] > 300 / B.stageAttacks[stage].length * 0.6, `${k} ${n[k]}`);
    assert.equal(JSON.stringify([s.rng.sea, s.rng.loot, s.rng.tavern, s.rng.whirl]), before);
  }
});

test('BOSS-21 BOSS-7 each new stage says so for boss.stageSaySec, and the next attack is at least boss.stageRestSec away', () => {
  const s = atBoss(0, null, { fights: true, god: true });
  s.boss.phase = 'rest'; s.boss.ticks = 0; s.boss.rest = 5; s.foes.hp[0] = s.boss.maxHp * 0.2; // an attack is nearly due
  step(s, IDLE);
  assert.equal(s.boss.stage, 2);
  assert.equal(countEvents(s, EV.STAGE), 1);
  assert.equal(until(s, () => s.boss.phase === 'warn'), T(B.stageRestSec));
  const say = n => bossWords(DATA, 100, n);
  assert.deepEqual([say(0), say(T(B.stageSaySec) - 1), say(T(B.stageSaySec)), say(Infinity)].map(w => w.text), ['Fort Barnacle is cracking!', 'Fort Barnacle is cracking!', B.name, B.name]);
});

// --- Fair play -------------------------------------------------------------------------

// How long the slowest ship, from a standstill, takes to leave these shapes by the best way, in the engine.
function escape(name, stage, from) {
  let best = Infinity;
  for (let k = 0; k < 24; k++) {
    const s = attack(name, { stage, ...from, hull: SLOWEST, god: true }), W = s.warns.slice(), R = DATA.hulls[SLOWEST].radiusPx, a = k * 15 * DEG;
    let n = 1;
    while (n < 200 && W.some(w => under(w, s.ship.x, s.ship.y, R))) { step(s, { mx: Math.cos(a), my: Math.sin(a) }); n++; }
    best = Math.min(best, n);
  }
  return best / HZ;
}

test('BOSS-22 data check: from a standstill the slowest hull leaves a charge lane or every slam circle with 0.2 s to spare, and no two circles can both reach a ship', () => {
  assert.ok(DATA.hulls[SLOWEST].radiusPx === Math.max(...Object.values(DATA.hulls).map(h => h.radiusPx)), 'and it is the widest');
  for (const from of [{ dx: -80 }, { dx: -50, dy: 40 }]) {
    assert.ok(escape('charge', 0, from) <= B.chargeWarnSec - 0.2, `lane ${escape('charge', 0, from)}`);
    for (const stage of [0, 1, 2]) for (let seed = 1; seed <= 6; seed++) assert.ok(escape('slams', stage, { ...from, seed }) <= B.slamsWarnSec - 0.2, `slams, stage ${stage + 1}`);
  }
  assert.ok(B.slamGapPx >= 2 * B.slamRadiusPx + 2 * Math.max(...Object.values(DATA.hulls).map(h => h.radiusPx)));
});

test('BOSS-13 a light ship loses at most boss.attackMaxShare of its own hull to one attack, whatever its level', () => {
  assert.deepEqual(Object.keys(DATA.hulls).map(id => attackLimit(DATA, id)), Object.values(DATA.hulls).map(h => Math.min(30, h.hull * 0.3)));
  const s = attack('slams', { dx: 34, hull: 'schooner', hullLevel: 1 }), h = s.ship.maxHull;
  until(s, () => s.boss.phase === 'rest');
  s.data.boss.speedPxPerSec = 0; ticks(s, 60);
  assert.ok(near(h - s.ship.hull, attackLimit(DATA, 'schooner')), `${h - s.ship.hull}`);
});

test('BOSS-23 data check: three attacks at the damage limit never sink a ship with full hull', () => {
  for (const id of Object.keys(DATA.hulls)) assert.ok(3 * attackLimit(DATA, id) < DATA.hulls[id].hull, id);
  assert.ok(B.attackMaxDamage >= Math.max(B.touchDamage, B.slamDamage, B.shotDamage));
});

test('BOSS-24 data check: the slowest hull keeps up with the spiral up to 100 px from the boss', () => {
  assert.ok(DATA.hulls[SLOWEST].speedPxPerSec >= 100 * B.spiralDegPerSec * DEG);
});

test('BOSS-25 data check: a ship that stays still is hit by the ring at any distance, and the slowest hull reaches the gap untouched', () => {
  for (const dx of [-45, -80, -120]) for (let seed = 1; seed <= 4; seed++) {
    const s = attack('ring', { dx, seed, hull: SLOWEST }), h = s.ship.hull;
    until(s, () => s.boss.phase === 'rest');
    assert.ok(h - s.ship.hull >= B.shotDamage, `still at ${-dx}`);
    // Round the boss to the gap's middle, at the same distance.
    const g = attack('ring', { dx: Math.min(dx, -55), seed, hull: SLOWEST }), h2 = g.ship.hull, A = g.boss.arena, a = g.warns[0].a;
    until(g, () => g.boss.phase === 'rest', q => {
      const at = Math.atan2(q.ship.y - A.y, q.ship.x - A.x), d = Math.atan2(Math.sin(a - at), Math.cos(a - at)), out = (Math.max(-dx, 55) - Math.hypot(q.ship.x - A.x, q.ship.y - A.y)) / 6;
      if (Math.abs(d) < 0.03) return IDLE;
      return { mx: -Math.sin(at) * Math.sign(d) + Math.cos(at) * out, my: Math.cos(at) * Math.sign(d) + Math.sin(at) * out };
    });
    assert.equal(g.ship.hull, h2, `safe in the gap from ${-dx}, seed ${seed}`);
  }
});

test('BOSS-9 the ring holds the boss in, even where the ship sails into it from the inside', () => {
  for (let k = 0; k < 12; k++) {
    const s = atBoss(0, null, { god: true }), A = s.boss.arena, i = bossIndex(s), a = k * 30 * DEG, c = Math.cos(a), n = Math.sin(a);
    s.data.boss.speedPxPerSec = B.speedPxPerSec;
    s.foes.x[i] = A.x + c * (A.r - B.radiusPx - 1); s.foes.y[i] = A.y + n * (A.r - B.radiusPx - 1);
    place(s, c * 70, n * 70);
    for (let j = 0; j < 240; j++) { step(s, { mx: c, my: n }); assert.ok(Math.hypot(s.foes.x[i] - A.x, s.foes.y[i] - A.y) <= A.r - B.radiusPx + 1e-6, `${k}`); }
  }
});

test('BOSS-24 BOSS-25 beside the ring: the ring still has its gap, and the slowest hull has a way out of the ring and the spiral', () => {
  // The boss 85 px from the middle, the ship on its open side: some course with at most one change, straight or round the boss, takes no hit.
  for (const name of ['ring', 'spiral']) for (let seed = 1; seed <= 4; seed++) for (const off of [-50, 0, 50]) {
    let least = Infinity;
    for (let plan = 0; plan < 18 * 18 && least > 0; plan++) {
      const one = plan % 18, two = (one + (plan / 18 | 0)) % 18;
      const s = atBoss(0, d => { d.boss.stageAttacks = [0, 1, 2].map(() => [name]); }, { fights: true, seed, hull: SLOWEST }), A = s.boss.arena, i = bossIndex(s);
      s.foes.x[i] = A.x + 85; s.foes.y[i] = A.y; place(s, 85 + Math.cos(Math.PI + off * DEG) * 60, Math.sin(Math.PI + off * DEG) * 60);
      s.boss.phase = 'rest'; s.boss.rest = 0; step(s, IDLE);
      const h = s.ship.hull; ticks(s, 18); // it sees the warning
      const from = s.tick;
      until(s, () => s.boss.phase === 'rest' || s.ship.hull < h, q => {
        const way = q.tick - from < T(1.2) ? one : two;
        if (way < 16) return { mx: Math.cos(way * Math.PI / 8), my: Math.sin(way * Math.PI / 8) };
        const dx = q.ship.x - q.foes.x[i], dy = q.ship.y - q.foes.y[i], d = Math.hypot(dx, dy), g = way === 16 ? 1 : -1, out = (60 - d) / 10;
        return { mx: -dy / d * g + dx / d * out, my: dx / d * g + dy / d * out };
      });
      least = Math.min(least, h - s.ship.hull);
    }
    assert.equal(least, 0, `${name}, seed ${seed}, from ${off} degrees`);
  }
});

test('DET-2 the boss stream is part of the run\'s fingerprint', () => {
  const s = atBoss(), a = fingerprint(s); s.rng.boss.s++; assert.notEqual(fingerprint(s), a);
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
    t.ship.hull = hull; t.foes.hp[bossIndex(t)] = 0;
    step(t, IDLE);
    assert.equal(t.ending, ending);
  }
});

test('BOSS-6 MOVE-10 the boss\'s age counts play ticks only: a picker, a chest reveal and port stop it, and the squall with it', () => {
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
  // A long stay in port, and long legs before it, bring no squall sooner: the clock starts when the boss comes.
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

test('BOSS-6 BOSS-20 DET-2 a whole fight through its attacks and into the squall repeats tick for tick, and the boss\'s age is in the fingerprint', () => {
  const quick = data(d => { d.boss.squallAfterSec = 40; d.boss.squallStepSec = 2; d.boss.hp = 1e6; });
  const play = () => { const s = createRun(quick, { seed: 5, bossAge: 0 }), out = []; while (s.mode !== 'over' && out.length < 1e5) { step(s, botInput(s)); s.ev.n = 0; out.push(fingerprint(s)); } return { out, s }; };
  const a = play(), b = play();
  assert.equal(a.s.ending, 'sunk');
  assert.ok(bossAge(a.s) > T(40), 'it got into the squall');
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

test('BOSS-7 the squall\'s words in the place of the boss\'s name, to the tick; they beat the cracking once hull is going', () => {
  const S = B.squallAfterSec, at = (n, since) => bossWords(DATA, n, since);
  assert.deepEqual([at(0), at(T(S - B.squallWarnSec) - 1)], [{ text: B.name, kind: '' }, { text: B.name, kind: '' }]);
  const soon = { text: 'Storm coming! Sink the fort!', kind: 'storm' }, now = { text: 'Storm! Losing hull!', kind: 'storm' };
  assert.deepEqual([at(T(S - B.squallWarnSec)), at(T(S) - 1), at(T(S)), at(T(S + 1000)), at(T(S), 5)], [soon, soon, now, now, now]);
});

test('BOSS-7 a run started at a boss age (?boss=) is on the last leg at that age, and is never banked', () => {
  const s = createRun(DATA, { seed: 3, bossAge: 415 });
  assert.deepEqual([s.leg, s.phase, bossAge(s), s.legTick], [DATA.run.legs, 'boss', T(415), T(legSec(DATA, s.leg) + 415)]);
  assert.ok(bossIndex(s) >= 0);
  assert.equal(isTestRun({ bossAge: 0 }), true);
  assert.equal(isTestRun({ bossAge: null }), false);
});
