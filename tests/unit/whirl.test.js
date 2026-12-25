// WHIRL and KRAK rules: the whirlpool, the arena, boss attacks that show first, and the Kraken.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, legSec, spawnFoe, dropGem, dropCoin, dropPack, dropCrate, dropChest, fingerprint, command, isDiving, createRun, running, MOVE, SEA_POOLS } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { arenaLeft, whirlOpen, closeWhirl } from '../../web/engine/whirl.js';
import { warn, under } from '../../web/engine/attacks.js';
import { headIndex } from '../../web/engine/kraken.js';
import { arenaWords, whirlNotice } from '../../web/js/hud.js';
import { isTestRun } from '../../web/js/results.js';
import { solidAt } from '../../web/engine/terrain.js';
import { data, run, ticks, near, foeIndex, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz, W = DATA.whirl, K = DATA.whirlBosses.kraken;
// Waves on, but nothing comes by itself: only the whirlpool.
function calm(patch, opts = {}) {
  const s = run(d => {
    d.whirl.enabled = true;
    for (const k of ['leg1', 'leg2', 'leg3']) { d.waves[k].elitesAtSec = []; d.waves[k].ratePerMin = d.waves[k].ratePerMin.map(() => 0); if (d.waves[k].swarm) d.waves[k].swarm.atSec = []; }
    for (const f of Object.values(d.foes)) if (f.everySec) f.everySec = 1e9;
    d.flotsam.everySec = 1e9;
    if (patch) patch(d);
  }, { waves: true, whirlSec: 1, ...opts });
  for (const g of s.guns) g.timer = 1e12;
  if (s.whirl && opts.boss !== 'drawn') s.whirl.boss = 'kraken'; // the Ghost Admiral has its own tests (admiral.test.js)
  return s;
}
function opened(patch, opts) { const s = calm(patch, opts); while (!whirlOpen(s)) step(s, IDLE); return s; }
function inside(patch, opts) { const s = opened(patch, opts); s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; step(s, IDLE); assert.ok(s.arena); return s; }
const still = s => { for (let i = 0; i < s.foes.n; i++) s.foes.wob[i] = 1e9; }; // the arms never strike
const sinkArms = s => { const h = headIndex(s); for (let i = 0; i < s.foes.n; i++) if (i !== h) s.foes.hp[i] = 0; };
// WHIRL-20: through the calm after a fight, opening what comes aboard, until the sea is back.
const backToSea = s => { let n = 0; while (s.arena && n++ < 5000) step(s, s.mode === 'chest' ? { cmd: 'closeChest' } : s.mode === 'levelUp' ? { cmd: 'pick', arg: 0 } : IDLE); assert.equal(s.arena, null, 'back at sea'); };
const winNow = s => { s.foes.hp[headIndex(s)] = 0; step(s, IDLE); };

test('WHIRL-1 one whirlpool a leg opens at a drawn leg time from fromSec to toSec; the switch turns it off', () => {
  for (const leg of [1, 2, 3]) {
    const at = [], to = W.toSec[leg - 1];
    for (let seed = 1; seed <= 60; seed++) at.push(calm(null, { seed, leg, whirlSec: null }).whirl.at / HZ);
    assert.ok(Math.min(...at) >= W.fromSec && Math.max(...at) <= to);
    assert.ok(Math.max(...at) - Math.min(...at) > (to - W.fromSec) * 0.7, 'spread over the window');
    assert.ok(to + W.openSec <= legSec(DATA, leg), 'it closes by the time the leg ends');
  }
  assert.ok(W.fromSec >= 60, 'never in the first minute (the owner, 2026-12-23)');
  // The latest one a leg can draw: open to the leg's last second, and gone as the storm comes, its hoard back up first.
  const z = calm(null, { seed: 3, whirlSec: W.toSec[0] }); z.legTick = W.toSec[0] * HZ - 1; step(z, IDLE); assert.ok(whirlOpen(z));
  z.ship.x = z.whirl.x - 400; z.whirl.hoard.gems = [25];
  ticks(z, W.openSec * HZ - 1); assert.ok(whirlOpen(z)); assert.equal(z.phase, 'waves');
  step(z, IDLE); assert.equal(z.whirl, null); assert.equal(z.phase, 'storm'); assert.ok(z.gems.n + z.ship.xp > 0);
  const s = calm(null, { seed: 3, whirlSec: null }), t = s.whirl.at;
  while (s.legTick < t - 1) step(s, IDLE);
  assert.equal(whirlOpen(s), false);
  step(s, IDLE);
  assert.equal(whirlOpen(s), true);
  assert.equal(calm(d => { d.whirl.enabled = false; }).whirl, null);
});

test('WHIRL-2 it opens distPx from the ship, clear of rocks and islands, and does not move', () => {
  const s = opened(), { x, y } = s.whirl;
  assert.ok(near(Math.hypot(x - s.ship.x, y - s.ship.y), W.distPx, 1e-6));
  ticks(s, 60);
  assert.deepEqual([s.whirl.x, s.whirl.y], [x, y]);
  for (let seed = 1; seed <= 40; seed++) {
    const q = opened(d => { d.terrain.enabled = true; }, { seed });
    for (const b of q.terrain.all) if (b.kind !== 'seaweed') assert.ok(Math.hypot(b.x - q.whirl.x, b.y - q.whirl.y) >= b.r + W.mouthPx - 1e-3, `seed ${seed}`);
  }
});

test('WHIRL-3 it closes after openSec, and at once when the storm or the last boss comes', () => {
  const s = opened(), from = s.legTick;
  while (whirlOpen(s)) step(s, IDLE);
  assert.equal(s.legTick - from, W.openSec * HZ);
  for (const leg of [1, DATA.run.legs]) {
    const q = opened(null, { leg });
    q.legTick = legSec(DATA, q.leg) * HZ - 1; q.whirl.until = 1e9;
    step(q, IDLE);
    assert.equal(q.phase, leg === 1 ? 'storm' : 'boss');
    assert.equal(q.whirl, null);
  }
});

test('WHIRL-4 gems, coins, packs, crates and chests in reach are swallowed into the hoard; what flies to the ship is not', () => {
  const s = opened(), w = s.whirl, at = [w.x + 60, w.y];
  s.ship.x = w.x - 400;
  dropGem(s, ...at, 5); dropCoin(s, ...at, 3); dropPack(s, ...at); dropChest(s, ...at); dropCrate(s, ...at);
  dropGem(s, w.x + W.pullPx + 5, w.y, 25);
  dropGem(s, w.x + 50, w.y, 1); s.gems.pull[2] = 1;
  ticks(s, Math.ceil(60 / W.itemPullPxPerSec * HZ) + 5);
  assert.deepEqual(w.hoard, { gems: [5], coins: [3], packs: 1, crates: 1, chests: 1 });
  assert.equal(s.gems.n, 2);
});

test('WHIRL-4 CHEST-5 a chest in reach is swallowed wherever the ship is, and drifts to the ship only from outside it', () => {
  for (let k = 0; k < 8; k++) for (const d of [15, 60, 110]) {
    const s = opened(), w = s.whirl, a = k * Math.PI / 4;
    dropChest(s, w.x + Math.cos(a) * d, w.y + Math.sin(a) * d);
    if (Math.hypot(s.chests.x[0] - s.ship.x, s.chests.y[0] - s.ship.y) < 40) continue; // in the ship's own pickup reach
    ticks(s, 3 * HZ);
    assert.equal(w.hoard.chests, 1, `angle ${k}, ${d} px`); assert.equal(s.chestsOpened, 0);
  }
  const s = opened(); s.ship.x = s.whirl.x - 400; dropChest(s, s.whirl.x - W.pullPx - 20, s.whirl.y);
  const x = s.chests.x[0]; step(s, IDLE); assert.ok(s.chests.x[0] < x);
});

test('WHIRL-8 TERR-4 what comes back, and what was on its way in, is never inside a rock or island', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s = opened(d => { d.terrain.enabled = true; }, { seed }), w = s.whirl;
    w.hoard.gems = Array(60).fill(1); w.hoard.crates = 1;
    for (const b of s.terrain.all) if (b.kind !== 'seaweed' && Math.hypot(b.x - w.x, b.y - w.y) < W.pullPx) dropCoin(s, b.x, b.y, 1);
    closeWhirl(s);
    for (const [p, r] of [[s.gems, 0], [s.coins, 0], [s.crates, DATA.flotsam.radiusPx - 0.01]]) for (let i = 0; i < p.n; i++) assert.ok(!solidAt(s, p.x[i], p.y[i], r), `seed ${seed}`);
  }
});

test('WHIRL-7 TERR-4 what was still on its way in when the ship falls in is not left inside a rock or island', () => {
  let tried = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const s = opened(d => { d.terrain.enabled = true; }, { seed }), w = s.whirl;
    for (const b of s.terrain.all) if (b.kind !== 'seaweed' && Math.hypot(b.x - w.x, b.y - w.y) < W.pullPx) { dropCrate(s, b.x, b.y); dropGem(s, b.x, b.y, 1); tried++; }
    s.ship.x = w.x; s.ship.y = w.y; step(s, IDLE); s.arena.ticks = 1e9; step(s, IDLE);
    for (const p of [s.crates, s.gems]) for (let i = 0; i < p.n; i++) assert.ok(!solidAt(s, p.x[i], p.y[i], 0), `seed ${seed}`);
  }
  assert.ok(tried > 5, `${tried} staged`);
});

test('WHIRL-14 XP-3 with the sea full of gems the reward still flies to the ship', () => {
  const s = opened(d => { d.xp.first = 1e9; });
  while (s.gems.n < s.gems.cap) dropGem(s, s.ship.x - 2000 - s.gems.n, s.ship.y, 1);
  s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; step(s, IDLE); winNow(s);
  const xp = s.ship.xp;
  backToSea(s); assert.ok(s.ship.xp - xp >= W.bossGems * DATA.gems.value.large); assert.equal(s.gems.n, s.gems.cap, 'and the sea keeps all of its own');
});

test('WHIRL-13 EVO-8 the Storm Parrot\'s gem gathering waits in the arena', () => {
  const s = inside(null, { god: true, weapons: [{ id: 'stormParrot', from: 'parrot' }] }); still(s);
  const g = s.guns[0].gatherIn; assert.ok(g > 0);
  ticks(s, 60); assert.equal(s.guns[0].gatherIn, g);
});

test('WHIRL-5 a foe at the middle is swallowed with everything it would drop, not sunk; elites are only pulled', () => {
  const s = opened(d => { for (const f of Object.values(d.foes)) f.speedPxPerSec = 0; d.foes.raider.coinChance = 1; }), w = s.whirl;
  s.ship.x = w.x - 300;
  const put = (t, dx, dy) => foeIndex(s, spawnFoe(s, t, w.x + dx, w.y + dy));
  put('raider', 10, 0); put('jelly' in DATA.foes ? 'jelly' : 'moonJelly', 0, 10); put('tuna', -10, 0);
  const g = put('gull', 0, -10); s.foes.aux[g] = 42;
  const elite = s.foes.uid[put('seaSerpent', 5, 5)], sunk = s.ship.sunk;
  step(s, IDLE);
  assert.equal(s.foes.n, 1); assert.equal(s.foes.uid[0], elite);
  assert.ok(w.hoard.gems.includes(42), 'what the gull stole');
  assert.equal(w.hoard.packs, 1, 'the tuna\'s pack');
  assert.ok(w.hoard.coins.includes(DATA.foes.raider.coinValue));
  assert.equal(s.ship.sunk, sunk);
  const far = put('raider', 60, 0), x0 = s.foes.x[far];
  step(s, IDLE);
  assert.ok(s.foes.x[far] < x0, 'pulled in');
});

test('WHIRL-6 the pull on the ship grows toward the middle, foes cannot push it there, and it can always sail out', () => {
  const slowest = Math.min(...Object.values(DATA.hulls).map(h => h.speedPxPerSec)) * (1 - DATA.terrain.seaweed.slowPct / 100);
  assert.ok(W.shipPullPxPerSec < slowest, 'data check');
  const moved = d => { const s = opened(); s.ship.x = s.whirl.x + d; s.ship.y = s.whirl.y; step(s, IDLE); return s.whirl.x + d - s.ship.x; };
  assert.equal(moved(W.pullPx + 1), 0);
  assert.ok(near(moved(60), W.shipPullPxPerSec * (1 - 60 / W.pullPx) / HZ, 1e-9));
  const push = on => { const s = opened(); s.ship.x = s.whirl.x + (on ? 100 : 400); s.ship.y = s.whirl.y; const x = s.ship.x; spawnFoe(s, 'whale', x + 4, s.ship.y); step(s, IDLE); return x - s.ship.x; };
  assert.ok(push(false) > 0.5); assert.ok(push(true) < 0.2);
  const s = opened(null, { hull: 'frigate' });
  s.ship.x = s.whirl.x + W.mouthPx + 2; s.ship.y = s.whirl.y;
  ticks(s, 3 * HZ, { mx: 1, my: 0 });
  assert.ok(!s.arena && s.ship.x - s.whirl.x > W.pullPx);
});

test('WHIRL-7 the ship falls in when its middle is within mouthPx of the whirlpool\'s', () => {
  const s = opened(); s.ship.y = s.whirl.y; s.ship.x = s.whirl.x + W.mouthPx + 1.5;
  step(s, { mx: 1, my: 0 }); assert.equal(s.arena, null);
  s.ship.x = s.whirl.x + W.mouthPx; s.ship.vx = 0;
  step(s, IDLE); assert.ok(s.arena); assert.equal(s.phase, 'arena');
});

test('WHIRL-8 HEAL-4 if it closes with nobody inside, the hoard comes back; crates past the most come back as packs', () => {
  const s = opened(), w = s.whirl;
  w.hoard = { gems: [5, 25], coins: [3], packs: 1, crates: 2, chests: 1 };
  s.ship.x = w.x - 400;
  for (let i = 0; i < DATA.flotsam.maxOnSea - 1; i++) dropCrate(s, w.x + 300, w.y);
  while (whirlOpen(s)) step(s, IDLE);
  assert.equal(s.gems.val[0] + s.gems.val[1], 30); assert.equal(s.coins.n, 1); assert.equal(s.chests.n, 1);
  assert.equal(s.crates.n, DATA.flotsam.maxOnSea); assert.equal(s.packs.n, 2);
});

test('WHIRL-9 in the arena the sea waits exactly as it was, the ship meets the boss alone, and the storm holds it in', () => {
  const s = opened(); s.ship.x = s.whirl.x + 200;
  spawnFoe(s, 'raider', s.ship.x + 150, s.ship.y); dropGem(s, s.ship.x + 100, s.ship.y, 5); spawnFoe(s, 'shark', s.whirl.x + 300, s.whirl.y);
  s.ship.x = s.whirl.x; s.ship.y = s.whirl.y;
  const leg = s.legTick, before = JSON.stringify([...s.foes.x.slice(0, 2), s.gems.x[0], s.foes.timer[0]]), sea = Object.fromEntries(SEA_POOLS.map(n => [n, s[n]]));
  step(s, IDLE);
  assert.equal(s.foes.n, 1 + K.arms[0]); assert.ok([...s.foes.mv.slice(0, s.foes.n)].every(m => m === MOVE.fixed));
  assert.equal(s.gems.n, 0); assert.equal(s.terrain.all.length, 0);
  still(s);
  ticks(s, 4 * HZ, { mx: -1, my: 0 });
  assert.equal(s.legTick, leg, 'the leg timer waits');
  assert.ok(Math.hypot(s.ship.x - s.arena.x, s.ship.y - s.arena.y) <= DATA.arena.radiusPx);
  winNow(s); assert.equal(s.legTick, leg); backToSea(s);
  assert.equal(s.legTick, leg, 'and through the calm after it');
  for (const n of SEA_POOLS) assert.equal(s[n], sea[n]);
  assert.equal(JSON.stringify([...s.foes.x.slice(0, 2), s.gems.x[0], s.foes.timer[0]]), before);
});

test('WHIRL-9 hooks, boarders and flares that wait outside keep the time they had left', () => {
  const s = opened(d => { d.foes.raider.hp = 1e6; d.foes.raider.speedPxPerSec = 0; }, { weapons: [{ id: 'signalFlares', level: 1 }, { id: 'boardingCrew', level: 1 }] });
  spawnFoe(s, 'raider', s.ship.x + 30, s.ship.y);
  for (const g of s.guns) g.timer = 0;
  while (!s.flares.n || !s.boarders.n) step(s, IDLE);
  s.ship.x = s.whirl.x; s.ship.y = s.whirl.y;
  const left = [s.flares.out[0] - s.tick, s.boarders.hitAt[0] - s.tick];
  step(s, IDLE); still(s); ticks(s, 600); s.arena.sunk = true;
  step(s, IDLE); backToSea(s);
  assert.deepEqual([s.flares.out[0] - s.tick, s.boarders.hitAt[0] - s.tick], left);
});

test('WHIRL-10 the boss is one the leg allows, and not one already met while another is left', () => {
  const two = d => { for (const id of Object.keys(d.whirlBosses)) if (id !== 'kraken') delete d.whirlBosses[id]; d.whirlBosses.other = { ...structuredClone(d.whirlBosses.kraken), parts: {}, firstLeg: 2 }; };
  for (let seed = 1; seed <= 20; seed++) assert.equal(calm(two, { seed, boss: 'drawn' }).whirl.boss, 'kraken');
  const seen = new Set();
  for (let seed = 1; seed <= 30; seed++) seen.add(calm(two, { seed, leg: 2, boss: 'drawn' }).whirl.boss);
  assert.equal(seen.size, 2);
  const s = inside(two); winNow(s); backToSea(s);
  assert.deepEqual(s.whirlsMet, ['kraken']);
  s.mode = 'port'; s.shop = { offers: [], locked: [] }; command(s, 'castOff');
  assert.equal(s.leg, 2); assert.equal(s.whirl.boss, 'other');
});

test('WHIRL-11 the boss has bossHp hit points for the leg, and leg.hpMult does not touch them', () => {
  for (const leg of [1, 2, 3]) { const s = inside(null, { leg }); assert.equal(s.foes.hp[headIndex(s)], W.bossHp[leg - 1]); assert.equal(s.arena.maxHp, W.bossHp[leg - 1]); }
});

test('WHIRL-12 the fight is lost when fightSec play seconds are up', () => {
  const s = inside(null, { god: true }); still(s);
  assert.ok(arenaLeft(s) <= W.fightSec);
  while (s.arena) step(s, IDLE);
  assert.equal(s.whirls[0].result, 'loss'); assert.equal(s.whirls[0].ticks, W.fightSec * HZ);
});

test('WHIRL-13 nothing repairs the hull in the arena, and arms drop nothing', () => {
  const s = inside(null, { crew: [{ id: 'carpenter', level: 5 }, { id: 'salvager', level: 5 }] }); still(s);
  s.ship.hull = 40; sinkArms(s); ticks(s, 30);
  assert.equal(s.ship.hull, 40); assert.equal(s.gems.n + s.coins.n + s.packs.n, 0);
});

test('WHIRL-14 a win gives the whole hoard and the boss\'s loot, does not win the run, and beats a hull at 0', () => {
  const s = opened(d => { d.xp.first = 1e9; }), w = s.whirl, gold = s.ship.gold;
  w.hoard = { gems: Array(100).fill(1), coins: [3, 4], packs: 1, crates: 1, chests: 1 };
  s.ship.x = w.x; s.ship.y = w.y; s.ship.hull = 30; step(s, IDLE);
  s.ship.hull = 0; winNow(s);
  assert.ok(running(s)); assert.equal(s.whirls[0].result, 'win'); assert.equal(s.ship.hull, 30);
  assert.equal(s.foes.n, 0); assert.ok(s.gems.n && s.coins.n && s.chests.n, 'it lies where the boss sank first');
  while (s.arena.over.wait > 0) step(s, s.mode === 'chest' ? { cmd: 'closeChest' } : IDLE);
  assert.ok([...s.gems.pull.slice(0, s.gems.n)].every(Boolean), 'then it all flies in');
  let n = 0; // every chest opened; a reveal pauses play
  while ((s.gems.n || s.coins.n || s.packs.n || s.chests.n || s.mode !== 'sea') && n++ < 2000) step(s, s.mode === 'chest' ? { cmd: 'closeChest' } : s.mode === 'levelUp' ? { cmd: 'pick', arg: 0 } : IDLE);
  assert.ok(!s.arena || s.arena.over.left > 0, 'all aboard before the sea is back');
  assert.equal(s.ship.xp, 100 + W.bossGems * DATA.gems.value.large);
  assert.ok(s.ship.gold - gold >= 7 + W.bossGold);
  assert.equal(s.chestsOpened, 1 + W.bossChests);
  assert.ok(s.ship.hull >= 30 + 2 * DATA.healthPack.hull, 'both packs repair, on top of the hull it fell in with');
});

test('WHIRL-15 WHIRL-16 a loss does not end the run: back where it fell in with the hull it had, and nothing gained', () => {
  const s = opened(), w = s.whirl; w.hoard.gems = [25]; w.hoard.chests = 1;
  s.ship.x = w.x + 5; s.ship.y = w.y; s.ship.hull = 55;
  const before = [s.ship.xp, s.ship.gold];
  step(s, IDLE); const at = [s.arena.sea.x, s.arena.sea.y];
  s.ship.hull = -3; step(s, IDLE); backToSea(s);
  assert.ok(running(s)); assert.equal(s.arena, null); assert.equal(s.phase, 'waves');
  assert.deepEqual([s.ship.x, s.ship.y, s.ship.hull], [...at, 55]);
  assert.deepEqual([s.ship.xp, s.ship.gold, s.gems.n, s.chests.n], [...before, 0, 0]);
});

test('WHIRL-17 back up: the whirlpool is gone, foes are clearPx off, and nothing hurts the ship for safeSec', () => {
  const s = opened(); s.ship.x = s.whirl.x; s.ship.y = s.whirl.y;
  for (let k = 0; k < 6; k++) spawnFoe(s, 'seaSerpent', s.ship.x + 20 + k, s.ship.y + 20);
  step(s, IDLE); s.arena.ticks = 1e9; step(s, IDLE); backToSea(s);
  assert.equal(s.whirl, null);
  for (let i = 0; i < s.foes.n; i++) assert.ok(Math.hypot(s.foes.x[i] - s.ship.x, s.foes.y[i] - s.ship.y) >= W.clearPx - 1e-6);
  for (let i = 0; i < s.foes.n; i++) { s.foes.x[i] = s.ship.x + 15; s.foes.y[i] = s.ship.y; }
  const hull = s.ship.hull;
  ticks(s, W.safeSec * HZ - 1); assert.equal(s.ship.hull, hull);
  ticks(s, HZ); assert.ok(s.ship.hull < hull);
});

test('WHIRL-18 quitting in the arena ends the run as usual', () => {
  const s = inside(); command(s, 'quit');
  assert.equal(s.mode, 'over'); assert.equal(s.result, 'loss');
});

test('WHIRL-19 DET-2 DET-4 its own stream: whole bot runs with fights repeat tick for tick, and the other streams start the same', () => {
  const quick = data(d => { d.leg.durationSec = 40; d.boss.hp = 800; d.whirl.fromSec = 5; d.whirl.toSec = [8, 8, 8]; });
  const go = seed => { const s = createRun(quick, { seed }), out = []; while (running(s) && s.tick < 60000) { step(s, botInput(s)); s.ev.n = 0; out.push(fingerprint(s)); } return { out, whirls: s.whirls, over: s.mode }; };
  let fights = 0;
  for (const seed of [1, 2, 3]) { const a = go(seed), b = go(seed); assert.deepEqual(a, b); assert.equal(a.over, 'over'); fights += a.whirls.length; }
  assert.ok(fights >= 3, `${fights} fights`);
  const on = calm(null, { seed: 9 }), off = calm(d => { d.whirl.enabled = false; }, { seed: 9 });
  for (const k of ['sea', 'loot', 'tavern']) assert.equal(on.rng[k].s, off.rng[k].s);
});

test('attacks: a lane, a circle and an arc each hit what is under them once, when they land, and not before', () => {
  const lane = { shape: 'lane', x: 0, y: 0, a: 0, len: 100, wide: 16 }, arc = { shape: 'arc', x: 0, y: 0, a: 0, r: 80, spread: Math.PI / 2 }, circle = { shape: 'circle', x: 0, y: 0, r: 20 };
  assert.ok(under(lane, 50, 15, 8)); assert.ok(!under(lane, 50, 17, 8)); assert.ok(!under(lane, -20, 0, 8)); assert.ok(under(lane, 107, 0, 8));
  assert.ok(under(circle, 27, 0, 8)); assert.ok(!under(circle, 29, 0, 8));
  assert.ok(under(arc, 60, 0, 8)); assert.ok(!under(arc, 0, 60, 8)); assert.ok(!under(arc, 90, 0, 8)); assert.ok(under(arc, 42, 48, 8));
  const s = inside(); still(s); s.warns = [];
  const hull = s.ship.hull;
  warn(s, { shape: 'circle', x: s.ship.x, y: s.ship.y, r: 20, dmg: 9 }, 0.5);
  ticks(s, HZ / 2 - 1); assert.equal(s.ship.hull, hull);
  step(s, IDLE); assert.equal(s.ship.hull, hull - 9);
  ticks(s, 30); assert.equal(s.ship.hull, hull - 9);
  warn(s, { shape: 'circle', x: s.ship.x, y: s.ship.y, r: 20, dmg: 9, uid: 99999 }, 0.1);
  ticks(s, 20); assert.equal(s.ship.hull, hull - 9, 'called off: its foe is gone');
});

test('attacks: every Kraken warning lasts long enough for the slowest ship to sail out from the middle of it', () => {
  for (const h of Object.values(DATA.hulls)) {
    const out = (sec, speed) => speed * sec - speed * speed / (2 * DATA.ship.accelPxPerSec2); // from a standstill
    assert.ok(out(K.slamWarnSec, h.speedPxPerSec) >= K.slamWidePx / 2 + h.radiusPx, `slam, ${h.name}`);
    assert.ok(out(K.slamWarnSec, h.speedPxPerSec * (1 - K.inkSlowPct / 100)) >= K.slamWidePx / 2 + h.radiusPx, `slam in ink, ${h.name}`);
    assert.ok(out(K.riseSec, h.speedPxPerSec) >= K.radiusPx + 6 + h.radiusPx, `the head rising, ${h.name}`);
  }
});

test('KRAK-1 sets of 3, 4 and 5 arms rise, each shown first, with 15% of bossHp between them; the head is out of reach', () => {
  for (const leg of [1, 2, 3]) {
    const s = inside(null, { leg }), h = headIndex(s), n = K.arms[leg - 1];
    assert.equal(s.foes.n - 1, n); assert.equal(s.warns.length, n);
    let hp = 0; for (let i = 0; i < s.foes.n; i++) if (i !== h) { hp += s.foes.hp[i]; assert.ok(isDiving(s, i)); }
    assert.ok(near(hp, W.bossHp[leg - 1] * K.armShare, 1e-6));
    still(s); ticks(s, K.riseSec * HZ);
    for (let i = 0; i < s.foes.n; i++) assert.equal(isDiving(s, i), i === h);
    assert.equal(s.foes.hp[h], s.arena.maxHp);
  }
});

test('KRAK-1 the first strike waits until the banner has gone', () => {
  assert.ok(K.riseSec + K.introSec >= DATA.hud.noticeSec);
  const s = inside(null, { god: true }); s.ship.x = s.arena.x; let t = 0;
  while (!s.warns.some(w => w.shape === 'lane')) { step(s, IDLE); t++; }
  assert.ok(t >= DATA.hud.noticeSec * HZ - 2, `${t / HZ} s`);
});

test('KRAK-2 a slam shows a lane at the ship, lands after slamWarnSec, then the arm lies still for downSec', () => {
  const s = inside(null, { god: true }); ticks(s, K.riseSec * HZ + 1);
  const i = 1 - headIndex(s) || 1; still(s); s.warns = [];
  s.ship.x = s.foes.x[i] + 50; s.ship.y = s.foes.y[i]; s.foes.wob[i] = 0;
  step(s, IDLE);
  const w = s.warns[0];
  assert.equal(w.shape, 'lane'); assert.ok(Math.abs(w.a) < 0.05); assert.ok(near(w.dmg, K.slamDamage));
  ticks(s, K.slamWarnSec * HZ); assert.equal(s.foes.aux[i], 2);
  ticks(s, K.downSec * HZ - 2); assert.equal(s.foes.aux[i], 2);
  ticks(s, 4); assert.equal(s.foes.aux[i], 0);
});

test('KRAK-3 from leg sweepLeg every sweepEvery-th strike is a sweep; never on leg 1', () => {
  const shapes = leg => { const s = inside(null, { leg, god: true }), out = []; let seen = new Set(); while (s.arena && s.arena.ticks < 40 * HZ) { s.ship.x = s.arena.x + 30; s.ship.y = s.arena.y; step(s, IDLE); for (const w of s.warns) if (!seen.has(w) && w.uid === s.foes.uid[1]) { seen.add(w); out.push(w.shape); } } return out.slice(1); };
  assert.ok(!shapes(1).includes('arc'));
  assert.deepEqual(shapes(2).slice(0, 6), ['lane', 'lane', 'arc', 'lane', 'lane', 'arc']);
});

test('KRAK-4 with the set sunk the head comes up for headUpSec, can be hit, then the next set rises; sinking it wins', () => {
  const s = inside(null, { god: true }); still(s); sinkArms(s); step(s, IDLE); step(s, IDLE);
  assert.equal(s.arena.mind.phase, 'rising'); assert.equal(s.warns.length, 1);
  while (s.arena.mind.phase === 'rising') step(s, IDLE);
  assert.ok(!isDiving(s, headIndex(s)));
  let up = 0; while (s.arena.mind.phase === 'head') { step(s, IDLE); up++; }
  assert.ok(near(up, K.headUpSec * HZ, 1)); assert.ok(isDiving(s, headIndex(s))); assert.equal(s.foes.n, 1 + K.arms[0]);
  winNow(s); assert.equal(s.whirls[0].result, 'win');
});

test('KRAK-5 on leg 3 the risen head spits ink that slows the ship and fades; not before', () => {
  for (const leg of [2, 3]) {
    const s = inside(null, { leg, god: true }); still(s); sinkArms(s);
    for (let t = 0; t < (K.riseSec + K.inkAtSec + K.inkWarnSec) * HZ + 5; t++) step(s, IDLE);
    assert.equal(s.inks.length, leg === 3 ? K.inkCount : 0);
    if (leg !== 3) continue;
    s.ship.x = s.inks[0].x; s.ship.y = s.inks[0].y; s.ship.vx = 0;
    const speed = () => { s.ship.vx = 0; s.ship.vy = 0; for (let t = 0; t < 15; t++) step(s, { mx: 0, my: 1 }); return Math.hypot(s.ship.vx, s.ship.vy); };
    const slow = speed(); s.inks = []; const free = speed();
    assert.ok(near(slow / free, 1 - K.inkSlowPct / 100, 0.02), `${slow} ${free}`);
  }
});

test('WHIRL-2 WHIRL-12 the words on screen: open, inside, what to do, the time left, and how it ended', () => {
  const s = opened(); assert.equal(whirlNotice(DATA, s).title, 'Whirlpool!');
  s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; step(s, IDLE);
  assert.equal(whirlNotice(DATA, s).title, 'The Kraken!');
  assert.equal(arenaWords(DATA, s.arena, 74.2).text, 'Sink the arms! 75s');
  s.arena.mind.phase = 'head'; assert.deepEqual(arenaWords(DATA, s.arena, 9), { text: 'Hit the head! 9s', kind: 'angry' });
  winNow(s); assert.equal(whirlNotice(DATA, s).title, 'The Kraken is sunk!');
  assert.match(whirlNotice(DATA, s).text, /30 gold, a chest, 5 big gems/);
  assert.equal(arenaWords(DATA, s.arena, 0).text, `Back to sea in ${W.winSec}`);
  const l = inside(); l.arena.ticks = 1e9; step(l, IDLE); assert.equal(whirlNotice(DATA, l).title, 'The boss got away!');
  assert.ok(isTestRun({ whirl: 5 })); assert.ok(!isTestRun({ whirl: null }));
});

test('WHIRL-20 the calm after a fight: nothing harms the ship, the sea waits, and it goes back only when the time is up and the loot is aboard', () => {
  for (const won of [true, false]) {
    const s = inside(d => { d.xp.first = 1e9; }); ticks(s, 3 * HZ); s.ship.hull = 40;
    const hull = s.arena.hull;
    if (won) winNow(s); else { s.arena.ticks = 1e9; step(s, IDLE); }
    assert.equal(s.whirls.at(-1).result, won ? 'win' : 'loss');
    assert.deepEqual([s.foes.n, s.foeShots.n, s.bombs.n, s.warns.length, s.inks.length, s.ship.hull], [0, 0, 0, 0, 0, hull]);
    if (!won) assert.deepEqual([s.gems.n, s.coins.n, s.chests.n], [0, 0, 0]);
    const from = s.tick; let n = 0;
    while (s.arena && n++ < 5000) { step(s, s.mode === 'chest' ? { cmd: 'closeChest' } : { mx: 1, my: 0 }); assert.ok(s.ship.hull >= hull); if (s.arena) assert.equal(s.whirls.length, 1); }
    assert.equal(s.tick - from, (won ? W.winSec : W.loseSec) * HZ, 'the time is up on time');
    assert.equal(s.phase, 'waves');
  }
  // Loot still on its way holds the sea back, however long.
  const s = inside(d => { d.whirl.winSec = 0.1; d.xp.first = 1e9; }); s.ship.x -= 20; winNow(s); ticks(s, W.lootWaitSec * HZ - 10);
  assert.ok(s.arena && s.arena.over.left === 0 && s.gems.n); backToSea(s);
  assert.equal(s.chestsOpened, W.bossChests);
  // Level-ups from the loot are picked in there too.
  const u = inside(); winNow(u); let picked = 0, n = 0;
  while (u.arena && n++ < 5000) { if (u.mode === 'levelUp') picked++; step(u, u.mode === 'chest' ? { cmd: 'closeChest' } : u.mode === 'levelUp' ? { cmd: 'pick', arg: 0 } : IDLE); }
  assert.ok(picked > 0); assert.equal(u.mode, 'sea'); assert.equal(u.pendingLevels, 0);
});

test('WHIRL-14 every boss pays: a win\'s gold counts as earned at sea', () => {
  for (const boss of ['kraken', 'ghostAdmiral']) {
    const s = inside(d => { d.xp.first = 1e9; }, { leg: 2, whirlBoss: boss, boss: 'drawn' }); assert.equal(s.arena.boss, boss);
    const g = s.goldEarned; s.foes.hp[headIndex(s)] = 0; step(s, IDLE); backToSea(s);
    assert.ok(s.goldEarned - g >= W.bossGold, boss); assert.equal(s.chestsOpened, W.bossChests);
  }
});

test('WAGE-2 WHIRL-16 a bet on an elite goes on through a whirlpool fight, however low the hull falls in there', () => {
  const s = opened(); assert.ok(spawnFoe(s, 'seaSerpent', s.ship.x + 400, s.ship.y) >= 0); const uid = s.foes.uid[s.foes.n - 1]; s.wager = { stake: 20, leg: s.leg, state: 'on', uid };
  s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; step(s, IDLE); assert.ok(s.arena); s.ship.hull = s.ship.maxHull * 0.4; step(s, IDLE); assert.equal(s.wager.state, 'on'); winNow(s); backToSea(s);
  s.ship.hull = s.ship.maxHull; step(s, IDLE); assert.equal(s.wager.state, 'on'); assert.ok([...s.foes.uid.subarray(0, s.foes.n)].includes(uid)); s.ship.hull = s.ship.maxHull * 0.4; step(s, IDLE); assert.equal(s.wager.state, 'lost');
});
