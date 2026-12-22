// The whole run: RUN-1, RUN-2 (Shipyard part), RUN-3 (port part), RUN-5, RUN-8
// to RUN-10, FOE-7, GOLD-2, GOLD-3, STORM-1 to STORM-8, PORT-1 to PORT-4, SHOP-1
// to SHOP-6, LVL-10 (shop part), BOSS-1 to BOSS-3, BOSS-5 (BOSS-4, BOSS-6 and BOSS-7: boss.test.js), META-1, META-2, META-6, DET-7.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA } from '../../web/data/index.js';
import {
  createRun, step, command, running, spawnFoe, dropGem, dropCoin, dropChest, applyUpgrade, upgradePool,
  behindWall, bossIndex, shopPrice, shopRerollsLeft, shopBuysLeft, offerInfo, results, doubloonsFor, fingerprint, EV,
} from '../../web/engine/sim.js';
import { botInput, botPort } from '../../web/engine/bot.js';
import { emptySave, loadSave, migrateSave, bankDoubloons } from '../../web/js/save.js';
import { finishRun } from '../../web/js/results.js';
import { buoyArrow } from '../../web/js/hud.js';
import * as PORT from '../../web/art/sprites/port.js';
import { gameInfo } from '../../web/engine/tavern.js';
import { run, ticks, foeIndex, countEvents, IDLE, near, sailToPort } from './helpers.js';

const HZ = DATA.sim.tickHz;
const WEB = fileURLToPath(new URL('../../web/', import.meta.url));
const short = d => { d.leg.durationSec = 1; };
const noGuns = s => { for (const g of s.guns) g.timer = 1e12; };
// Run ticks until the sea phase ends (the storm or the boss begins).
// Pickers are skipped and reveals closed on the way.
function toLegEnd(s, input = IDLE) {
  for (let k = 0; k < 100000 && running(s) && s.phase === 'waves'; k++) {
    step(s, s.mode === 'levelUp' ? { ...input, cmd: 'skip' } : s.mode === 'chest' ? { ...input, cmd: 'closeChest' } : input);
  }
}
// Put the ship on the buoy and run one tick: the leg ends (STORM-6).
function reachBuoy(s) {
  s.ship.x = s.storm.bx; s.ship.y = s.storm.by;
  step(s, IDLE);
}
// A short run taken to its first port.
function inPort(patch, opts) {
  const s = run(d => { short(d); if (patch) patch(d); }, opts);
  toLegEnd(s);
  reachBuoy(s);
  assert.equal(s.mode, 'port');
  return s;
}
// A fake localStorage.
function store(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), map: m };
}

// --- The run frame -----------------------------------------------------------

test('RUN-1 a run is run.legs sea legs in order, with a port after every leg but the last', () => {
  const s = run(short);
  const seen = [];
  for (let leg = 1; leg <= DATA.run.legs; leg++) {
    assert.equal(s.leg, leg);
    toLegEnd(s);
    seen.push(s.phase);
    if (leg < DATA.run.legs) {
      reachBuoy(s);
      assert.equal(s.mode, 'port', `port after leg ${leg}`);
      assert.equal(s.ports, leg);
      assert.deepEqual(command(s, 'castOff'), { ok: true });
    }
  }
  assert.deepEqual(seen, [...Array(DATA.run.legs - 1).fill('storm'), 'boss'], 'storms end legs 1 and 2; the boss ends the last');
  assert.equal(s.ports, DATA.run.legs - 1);
  assert.ok(running(s), 'the boss fight goes on');
  // Data, not code: two legs means one storm and one port.
  const t = run(d => { short(d); d.run.legs = 2; });
  toLegEnd(t); reachBuoy(t); command(t, 'castOff'); toLegEnd(t);
  assert.equal(t.phase, 'boss');
});

test('RUN-2 (Shipyard part) a new run starts with every Shipyard rank applied, and a full hull', () => {
  const y = DATA.meta.shipyard;
  const ranks = { hullPlanks: 2, gunCrew: 1, sailCloth: 3, longGlass: 1, spareCharts: 2 };
  const s = run(null, { ranks });
  assert.equal(s.ship.maxHull, DATA.ship.hull + 2 * y.hullPlanks.maxHull);
  assert.equal(s.ship.hull, s.ship.maxHull, 'full hull');
  assert.ok(near(s.stats.damageMult, 1 + y.gunCrew.damagePct / 100));
  assert.ok(near(s.stats.speedPxPerSec, DATA.ship.speedPxPerSec * (1 + 3 * y.sailCloth.speedPct / 100)));
  assert.ok(near(s.stats.pickupRadiusPx, DATA.ship.pickupRadiusPx * (1 + y.longGlass.pickupPct / 100)));
  assert.equal(s.rerolls, DATA.levelUp.rerolls + 2 * y.spareCharts.rerolls);
  // Ranks past an upgrade's maxRanks count as its max; no ranks at all is the slice's default.
  assert.equal(run(null, { ranks: { hullPlanks: 99 } }).ship.maxHull, DATA.ship.hull + y.hullPlanks.maxRanks * y.hullPlanks.maxHull);
  assert.equal(run().ship.maxHull, DATA.ship.hull);
});

test('RUN-3 (port part) MOVE-10 the leg timer and play ticks stop in port', () => {
  const s = inPort();
  const tick = s.tick, lt = s.legTick, fp = fingerprint(s);
  ticks(s, 120, { mx: 1, my: 0 });
  assert.equal(s.tick, tick);
  assert.equal(s.legTick, lt);
  assert.equal(fingerprint(s), fp, 'nothing moves in port');
  command(s, 'castOff');
  assert.equal(s.legTick, 0, 'the next leg starts its timer at 0');
  step(s, IDLE);
  assert.equal(s.legTick, 1);
});

test('RUN-5 sinking the boss wins the run: play stops and the results say Victory', () => {
  const s = run(d => { short(d); d.run.legs = 1; });
  noGuns(s);
  toLegEnd(s);
  const b = bossIndex(s);
  assert.ok(b >= 0);
  s.foes.hp[b] = 0;
  step(s, IDLE);
  assert.equal(s.mode, 'over');
  assert.equal(s.result, 'win');
  assert.equal(s.ending, 'victory');
  assert.equal(results(s).win, true);
  const t = s.tick;
  step(s, { mx: 1, my: 0 });
  assert.equal(s.tick, t, 'play has stopped');
  assert.ok(!running(s));
});

test('RUN-6 (whole run) a hull at 0 in the storm or the boss fight is a loss at once', () => {
  const s = run(short);
  toLegEnd(s);
  s.ship.hull = 0.01;
  s.ship.x = s.storm.bx - s.storm.ux * 1000; s.ship.y = s.storm.by - s.storm.uy * 1000; // far behind the wall
  step(s, IDLE);
  assert.equal(s.mode, 'over');
  assert.equal(s.ending, 'sunk');
  const t = run(d => { short(d); d.run.legs = 1; });
  toLegEnd(t);
  t.ship.hull = 0;
  t.foes.hp[bossIndex(t)] = 0; // the boss sinks on the same tick: the loss still stands
  step(t, IDLE);
  assert.equal(t.result, 'loss');
});

// What the save holds, and nothing else (META-6, META-7; `paid` is what the ranks and hulls cost).
const KEPT = ['doubloons', 'hull', 'hulls', 'paid', 'paint', 'ranks', 'version'];
test('RUN-8 however the run ends, its doubloons are banked and saved before the results show', () => {
  for (const how of ['victory', 'sunk', 'quit']) {
    const st = store();
    const s = run(d => { short(d); d.run.legs = 1; });
    noGuns(s);
    dropCoin(s, 0, 0, 57);
    step(s, IDLE);
    if (how === 'quit') command(s, 'quit');
    else if (how === 'sunk') { s.ship.hull = 0; step(s, IDLE); }
    else { toLegEnd(s); s.foes.hp[bossIndex(s)] = 0; step(s, IDLE); }
    assert.equal(s.ending, how);
    const { results: r, save } = finishRun(s, st, DATA);
    const want = doubloonsFor(DATA, 57, how === 'victory');
    assert.equal(r.doubloons, want);
    assert.equal(save.doubloons, want);
    assert.equal(JSON.parse(st.getItem(DATA.save.key)).doubloons, want, `${how}: written to storage`);
    // Gold, weapons, crew and level are not kept.
    assert.deepEqual(Object.keys(save).sort(), KEPT);
    assert.throws(() => finishRun(createRun(DATA, { seed: 1 }), st, DATA), /not over/, 'a run still at sea banks nothing');
  }
});

test('RUN-9 DET-7 the results show the ending, time at sea, level, foes sunk, gold earned at sea, tavern net, doubloons, the seed and damage per weapon', () => {
  const s = run(null, { seed: 4242 });
  applyUpgrade(s, { kind: 'newWeapon', id: 'mortar' });
  const uid = spawnFoe(s, 'crab', 30, 0);
  s.foes.hp[foeIndex(s, uid)] = 7;
  dropCoin(s, 0, 0, 12);
  ticks(s, 3 * HZ);
  command(s, 'quit');
  const r = results(s);
  assert.equal(r.ending, 'quit');
  assert.equal(r.timeAtSeaSec, 3);
  assert.equal(r.level, s.ship.level);
  assert.equal(r.foesSunk, 1);
  assert.equal(r.goldAtSea, s.goldEarned);
  assert.ok(r.goldAtSea >= 12);
  assert.equal(r.tavernNet, 0, 'its own line');
  assert.equal(r.doubloons, doubloonsFor(DATA, r.goldAtSea, false));
  assert.equal(r.seed, 4242, 'DET-7: the seed is in the results');
  const cannons = r.damage.find(x => x.id === 'deckCannons');
  assert.ok(r.damage.some(x => x.id === 'mortar'), 'every weapon aboard is listed');
  const dealt = r.damage.reduce((a, x) => a + x.total, 0);
  assert.ok(near(dealt, 7), `only the hit points the foe had count (${dealt})`);
  assert.ok(near(cannons.perSec, cannons.total / 3), 'per second over the time it was aboard');
  assert.equal(cannons.name, DATA.weapons.deckCannons.name);
});

test('DET-7 a run replays from its seed and input log to the same results', () => {
  const d = structuredClone(DATA);
  d.leg.durationSec = 20; d.boss.hp = 400;
  const a = createRun(d, { seed: 77 }), log = [];
  for (let k = 0; k < 200000 && running(a); k++) { const inp = botInput(a); log.push(inp); step(a, inp); a.ev.n = 0; }
  assert.ok(!running(a), 'the bot run ends');
  const b = createRun(d, { seed: results(a).seed });
  for (const inp of log) { step(b, inp); b.ev.n = 0; }
  assert.equal(fingerprint(b), fingerprint(a));
  assert.deepEqual(results(b), results(a));
});

test('RUN-10 there is no mid-run save: the save holds only doubloons, ranks and its version, and only save.js touches storage', () => {
  assert.deepEqual(Object.keys(emptySave(DATA)).sort(), KEPT);
  const walk = dir => readdirSync(dir).flatMap(f => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
  for (const f of walk(WEB).filter(f => f.endsWith('.js') && !f.includes('/art/'))) {
    const src = readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '');
    if (f.endsWith('/js/save.js')) continue;
    assert.ok(!/localStorage|sessionStorage|indexedDB|setItem\s*\(/.test(src), `${f} must not touch storage`);
  }
  const main = readFileSync(join(WEB, 'js', 'main.js'), 'utf8');
  assert.ok(!/beforeunload|pagehide|unload/.test(main), 'nothing saves the run when the app closes');
});

// --- The Storm Front ----------------------------------------------------------

test('STORM-1 at leg.durationSec on any leg but the last the Storm Front begins and normal spawning stops', () => {
  const s = run(d => { d.leg.durationSec = 30; }, { waves: true, god: true });
  toLegEnd(s);
  assert.equal(s.legTick, 30 * HZ);
  assert.equal(s.phase, 'storm');
  assert.ok(running(s), 'the leg goes on: sail for the buoy');
  const spawned = s.count.spawned;
  ticks(s, 2 * HZ, i => ({ mx: 0, my: 0 }));
  assert.equal(s.count.spawned, spawned, 'no spawns');
  // FOE-15: no tuna once the storm has begun, even at a multiple of everySec.
  const t = run(d => { d.leg.durationSec = 1; d.foes.tuna.everySec = 1.5; }, { waves: true });
  toLegEnd(t);
  const tuna = t.count.byType.tuna || 0;
  ticks(t, HZ);
  assert.equal(t.count.byType.tuna || 0, tuna);
});

test('STORM-2 at storm start every gem, coin and health pack on the sea flies to the ship and is collected', () => {
  const s = run(d => { short(d); d.foes.tuna.everySec = 0; d.foes.gull.everySec = 0; });
  noGuns(s);
  dropGem(s, 900, 300, 3); dropGem(s, -700, -40, 2);
  dropCoin(s, 600, -500, 4);
  s.ship.hull = 50;
  s.packs.x[0] = -800; s.packs.y[0] = 200; s.packs.pull[0] = 0; s.packs.n = 1;
  ticks(s, HZ - 1);
  assert.equal(s.gems.n, 2, 'out of reach before the storm');
  step(s, IDLE);
  assert.equal(s.phase, 'storm');
  s.storm.wall = -1e6; // keep the wall away while the ship waits
  assert.ok([...s.gems.pull.subarray(0, s.gems.n)].every(v => v === 1), 'every gem flies');
  const xp = s.ship.xp + s.ship.level * 1000;
  ticks(s, 10 * HZ, () => ({ mx: 0, my: 0, cmd: s.mode === 'levelUp' ? 'skip' : undefined }));
  assert.equal(s.gems.n + s.coins.n + s.packs.n, 0, 'all collected');
  assert.ok(s.ship.xp + s.ship.level * 1000 > xp);
  assert.ok(s.ship.gold >= 4);
  assert.ok(s.ship.hull > 50 - 1, 'the pack repaired');
});

test('STORM-3 the Port Buoy appears storm.buoyDistPx from the ship, in a direction from the loot stream', () => {
  const dirs = new Set();
  for (const seed of [1, 2, 3, 4]) {
    const s = run(short, { seed });
    s.ship.x = 50; s.ship.y = -20;
    toLegEnd(s);
    const p = s.ship;
    // The ship moved during the last tick; the buoy is placed from where it was at storm start.
    assert.ok(Math.abs(Math.hypot(s.storm.bx - p.x, s.storm.by - p.y) - DATA.storm.buoyDistPx) < 1e-6);
    dirs.add(Math.atan2(s.storm.uy, s.storm.ux).toFixed(3));
    // The loot stream decides it: same seed, same direction; the sea stream doesn't change it.
    const t = run(short, { seed });
    t.ship.x = 50; t.ship.y = -20;
    for (let k = 0; k < 9; k++) t.rng.sea.s = (t.rng.sea.s * 31 + 7) >>> 0;
    toLegEnd(t);
    assert.equal(t.storm.ux, s.storm.ux);
  }
  assert.ok(dirs.size >= 3, 'different seeds, different directions');
});

test('STORM-4 the wall is a line at right angles to the buoy direction, storm.wallBehindPx behind the ship, moving toward the buoy at storm.wallSpeedPxPerSec', () => {
  const s = run(short);
  toLegEnd(s);
  const { ux, uy } = s.storm, p = s.ship;
  const behind = (x, y) => behindWall(s, x, y);
  const back = DATA.storm.wallBehindPx;
  assert.ok(!behind(p.x - ux * (back - 1), p.y - uy * (back - 1)), 'just ahead of the wall');
  assert.ok(behind(p.x - ux * (back + 1), p.y - uy * (back + 1)), 'just behind it');
  // At right angles: sliding along the wall doesn't change which side a point is on.
  const wx = p.x - ux * (back + 1), wy = p.y - uy * (back + 1);
  assert.ok(behind(wx - uy * 500, wy + ux * 500) && behind(wx + uy * 500, wy - ux * 500));
  const w0 = s.storm.wall;
  ticks(s, HZ);
  assert.ok(near(s.storm.wall - w0, DATA.storm.wallSpeedPxPerSec, 1e-6), 'it moves toward the buoy');
  assert.ok(DATA.storm.wallSpeedPxPerSec < DATA.ship.speedPxPerSec, 'slower than the ship');
});

test('STORM-5 FOE-7 behind the wall the ship takes storm.damagePerSec, and foes sink with no drops', () => {
  const s = run(short);
  noGuns(s);
  toLegEnd(s);
  const { ux, uy } = s.storm;
  // A foe behind the wall, one ahead of it.
  const p = s.ship;
  const gone = spawnFoe(s, 'crab', p.x - ux * 400, p.y - uy * 400);
  const stays = spawnFoe(s, 'crab', p.x + ux * 100 + uy * 60, p.y + uy * 100 - ux * 60);
  const gems = s.gems.n, coins = s.coins.n, sunk = s.ship.sunk;
  s.ev.n = 0;
  step(s, IDLE);
  assert.equal(foeIndex(s, gone), -1, 'sunk by the storm');
  assert.ok(foeIndex(s, stays) >= 0);
  assert.equal(s.gems.n, gems, 'no gem');
  assert.equal(s.coins.n, coins, 'no coin');
  assert.equal(s.ship.sunk, sunk, 'not counted as sunk by the ship');
  assert.equal(countEvents(s, EV.STORM_SINK), 1);
  // The ship behind the wall: storm.damagePerSec, per second.
  s.ship.x -= ux * 400; s.ship.y -= uy * 400;
  const hull = s.ship.hull;
  ticks(s, HZ);
  assert.ok(near(hull - s.ship.hull, DATA.storm.damagePerSec, 1e-6), `${hull - s.ship.hull}`);
});

test('STORM-6 within storm.buoyRadiusPx of the buoy the leg ends: foes are cleared and the run goes to port', () => {
  const s = run(short);
  noGuns(s);
  toLegEnd(s);
  for (let k = 0; k < 5; k++) spawnFoe(s, 'raider', s.storm.bx + 60 + k * 15, s.storm.by + 40);
  s.ship.x = s.storm.bx - s.storm.ux * (DATA.storm.buoyRadiusPx + 2); s.ship.y = s.storm.by - s.storm.uy * (DATA.storm.buoyRadiusPx + 2);
  step(s, IDLE);
  assert.equal(s.mode, 'sea', 'not yet within reach');
  s.ship.x = s.storm.bx - s.storm.ux * (DATA.storm.buoyRadiusPx - 1); s.ship.y = s.storm.by - s.storm.uy * (DATA.storm.buoyRadiusPx - 1);
  const gems = s.gems.n;
  step(s, IDLE);
  assert.equal(s.mode, 'port');
  assert.equal(s.foes.n, 0, 'cleared');
  assert.equal(s.gems.n, gems, 'FOE-7: they drop nothing');
});

test('STORM-7 from storm start foes no longer push the ship, but still deal touch damage', () => {
  const s = run(d => { short(d); for (const k in d.foes) d.foes[k].speedPxPerSec = 0; });
  noGuns(s);
  toLegEnd(s);
  s.ship.x = 0; s.ship.y = 0; s.ship.vx = 0; s.ship.vy = 0;
  s.storm.wall = -1e6; // keep the wall far behind for this test
  const r = DATA.foes.crab.radiusPx + DATA.ship.radiusPx;
  spawnFoe(s, 'crab', r - 3, 0); // overlapping: at sea this would push the ship
  const hull = s.ship.hull;
  step(s, IDLE);
  assert.ok(Math.abs(s.ship.x) < 1e-9 && Math.abs(s.ship.y) < 1e-9, 'not pushed');
  assert.ok(s.ship.hull < hull, 'still hurt by the touch');
});

test('STORM-8 the buoy arrow sits hud.buoyArrowInsetPx inside the screen edge and the safe areas, on the line to the buoy, and hides once the buoy is on screen', () => {
  const inset = DATA.hud.buoyArrowInsetPx;
  // box = the arrow sprite's reach from its anchor [left, right, top, bottom]: the whole
  // sprite sits `inset` inside the safe edges, not only its centre (2026-12-21, Tern).
  const box = [7, 8, 7, 8];
  const view = { w: 852, h: 393, safe: [59, 59, 0, 21], inset, box };
  const cx = view.w / 2, cy = view.h / 2;
  const insideAll = a => a.x - box[0] >= 59 + inset - 1e-9 && a.x + box[1] <= view.w - 59 - inset + 1e-9
    && a.y - box[2] >= inset - 1e-9 && a.y + box[3] <= view.h - 21 - inset + 1e-9;
  // Buoy far off to the right: the arrow's right edge is `inset` inside the notch side.
  let a = buoyArrow({ ...view, bx: cx + 2000, by: cy });
  assert.equal(a.show, true);
  assert.ok(near(a.x + box[1], view.w - 59 - inset));
  assert.ok(near(a.y, cy));
  assert.ok(near(a.angle, 0));
  assert.ok(insideAll(a));
  // Far off to the left: the left edge is `inset` inside the other notch side.
  a = buoyArrow({ ...view, bx: cx - 2000, by: cy });
  assert.ok(near(a.x - box[0], 59 + inset));
  // Up and to the left: on the line from the centre, pointing at the buoy.
  a = buoyArrow({ ...view, bx: cx - 600, by: cy - 600 });
  assert.ok(near(a.angle, Math.atan2(-600, -600)));
  assert.ok(near((a.y - cy) / (a.x - cx), 1, 1e-9), 'on the line to the buoy');
  assert.ok(insideAll(a), 'the whole arrow inside the safe areas');
  assert.ok(near(a.y - box[2], inset) || near(a.x - box[0], 59 + inset), 'on the inset edge');
  // Down: the arrow's lower edge above the home bar.
  a = buoyArrow({ ...view, bx: cx, by: cy + 5000 });
  assert.ok(near(a.y + box[3], view.h - 21 - inset));
  assert.ok(insideAll(a));
  // With no box given, the box is the drawn arrow sprite (game px, as web/js/render.js draws it).
  const ar = PORT.portArrow, g = { w: 300, h: 150, safe: [10, 10, 0, 5], inset: 6, bx: 2000, by: 75 };
  a = buoyArrow(g);
  assert.ok(near(a.x - ar.anchor[0] + ar.w, g.w - 10 - 6), 'the sprite\'s right edge is inset inside');
  a = buoyArrow({ ...g, bx: -2000 });
  assert.ok(near(a.x - ar.anchor[0], 10 + 6), 'the sprite\'s left edge is inset inside');
  // On screen: hidden.
  assert.equal(buoyArrow({ ...view, bx: cx + 100, by: cy + 50 }).show, false);
  assert.equal(buoyArrow({ ...view, bx: view.w - 2, by: 2 }).show, false);
});

// --- The port -----------------------------------------------------------------

test('PORT-1 after a Storm Front leg ends the run goes to port, and no ticks run there', () => {
  const s = inPort();
  assert.equal(s.mode, 'port');
  assert.ok(running(s));
  const t = s.tick;
  step(s, { mx: 1, my: 1 });
  assert.equal(s.tick, t);
});

test('PORT-2 on arrival the ship repairs port.freeRepairShare of its max hull for free, up to the max', () => {
  const s = run(short);
  toLegEnd(s);
  s.ship.hull = 40;
  reachBuoy(s);
  assert.ok(near(s.ship.hull, Math.min(s.ship.maxHull, 40 + DATA.port.freeRepairShare * s.ship.maxHull), 1e-6));
  const t = run(short);
  toLegEnd(t);
  t.ship.hull = t.ship.maxHull - 3;
  reachBuoy(t);
  assert.equal(t.ship.hull, t.ship.maxHull, 'never above max');
});

test('PORT-3 the port offers Shipwright, Tavern and Cast Off; Cast Off starts the next leg at 0 on a clear sea with the same hull, gold, weapons and crew', () => {
  const s = inPort();
  assert.ok(s.shop && s.shop.offers.length === DATA.shop.offers, 'the Shipwright');
  assert.ok(s.tavern && DATA.tavern.games.every(g => gameInfo(s, g).reason !== 'closed'), 'the Tavern, with its games');
  applyUpgrade(s, { kind: 'newCrew', id: 'carpenter' });
  s.ship.gold = 33; s.ship.hull = 61;
  dropGem(s, 40, 40, 1); dropChest(s, -40, 40);
  const keep = JSON.stringify([s.ship.hull, s.ship.gold, s.weapons, s.crew, s.ship.level, s.ship.xp]);
  assert.deepEqual(command(s, 'castOff'), { ok: true });
  assert.equal(s.mode, 'sea');
  assert.equal(s.leg, 2);
  assert.equal(s.legTick, 0);
  assert.equal(s.phase, 'waves');
  assert.equal(s.storm, null);
  assert.deepEqual([s.ship.x, s.ship.y, s.ship.vx, s.ship.vy], [0, 0, 0, 0], 'centred');
  for (const name of ['foes', 'shots', 'foeShots', 'gems', 'coins', 'packs', 'chests', 'kegs', 'shells']) assert.equal(s[name].n, 0, `a clear sea: ${name}`);
  assert.equal(JSON.stringify([s.ship.hull, s.ship.gold, s.weapons, s.crew, s.ship.level, s.ship.xp]), keep);
  assert.ok(command(s, 'castOff').error, 'only from port');
});

test('PORT-4 the port has no timer: nothing there is lost by waiting or by leaving', () => {
  const s = inPort();
  const before = JSON.stringify([s.ship, s.weapons, s.crew, s.shop]);
  ticks(s, 10 * HZ);
  assert.equal(JSON.stringify([s.ship, s.weapons, s.crew, s.shop]), before);
});

// --- The Shipwright -------------------------------------------------------------

test('SHOP-1 LVL-10 (shop part) the Shipwright shows shop.offers offers from the level-up pool, no repeats, no fill-ins, following the slot rules', () => {
  const s = inPort();
  const pool = upgradePool(s).map(x => `${x.item.kind}:${x.item.id}`);
  const keys = s.shop.offers.map(o => `${o.kind}:${o.id}`);
  assert.equal(keys.length, DATA.shop.offers);
  assert.equal(new Set(keys).size, keys.length, 'no repeats');
  for (const k of keys) assert.ok(pool.includes(k), `${k} is in the pool`);
  assert.ok(!keys.some(k => /patchHull|goldPouch/.test(k)), 'no fill-in cards');
  // A small pool: fewer offers, never fill-ins.
  const t = inPort(d => { d.slots.weapons = 1; d.slots.crew = 0; d.weapons.maxLevel = 2; });
  assert.deepEqual(t.shop.offers.filter(Boolean).map(o => o.kind), ['weaponLevel']);
  // Slot rules hold when buying: with the last weapon slot taken, a new-weapon offer can't be bought.
  const u = inPort(d => { d.slots.weapons = 2; d.shop.offers = 6; });
  u.ship.gold = 1000;
  const news = u.shop.offers.map((o, k) => (o && o.kind === 'newWeapon' ? k : -1)).filter(k => k >= 0);
  assert.ok(news.length >= 2, 'two new weapons offered');
  assert.deepEqual(command(u, 'buy', news[0]), { ok: true });
  assert.equal(offerInfo(u, news[1]).canBuy, false);
  assert.ok(command(u, 'buy', news[1]).error);
  assert.equal(u.weapons.length, 2);
});

test('SHOP-2 prices by kind, × shop.portPriceMult for the port, rounded down', () => {
  const s = inPort();
  for (const kind of Object.keys(DATA.shop.price)) assert.equal(shopPrice(s, { kind }), Math.floor(DATA.shop.price[kind] * DATA.shop.portPriceMult[0]));
  command(s, 'castOff');
  toLegEnd(s);
  reachBuoy(s);
  assert.equal(s.ports, 2);
  for (const kind of Object.keys(DATA.shop.price)) assert.equal(shopPrice(s, { kind }), Math.floor(DATA.shop.price[kind] * DATA.shop.portPriceMult[1]));
  assert.equal(shopPrice(s, { kind: 'weaponLevel' }), 31, '25 × 1.25 rounded down');
});

test('SHOP-3 buying applies the upgrade at once, like picking that card, and leaves its spot empty until the next reroll or port', () => {
  const s = inPort();
  s.ship.gold = 500;
  const k = s.shop.offers.findIndex(Boolean), item = s.shop.offers[k];
  const twin = run(short); twin.weapons = structuredClone(s.weapons); twin.crew = structuredClone(s.crew);
  applyUpgrade(twin, item);
  assert.deepEqual(command(s, 'buy', k), { ok: true });
  assert.deepEqual([s.weapons, s.crew], [twin.weapons, twin.crew], 'the same as picking that card');
  assert.equal(s.ship.gold, 500 - shopPrice(s, item));
  assert.equal(s.shop.offers[k], null, 'its spot is empty');
  assert.ok(command(s, 'buy', k).error, 'and stays empty');
  command(s, 'shopReroll');
  assert.ok(s.shop.offers[k], 'a reroll fills it');
});

test('SHOP-4 Lock is a free toggle per offer: locked offers survive rerolls and carry to the next port while still in the pool, at that port\'s price', () => {
  const s = inPort();
  s.ship.gold = 500;
  const gold = s.ship.gold;
  assert.deepEqual(command(s, 'lock', 1), { ok: true });
  assert.equal(s.ship.gold, gold, 'free');
  const kept = s.shop.offers[1];
  assert.deepEqual(command(s, 'shopReroll'), { ok: true }); assert.deepEqual(s.shop.offers[1], kept, 'survives the reroll');
  command(s, 'lock', 1); command(s, 'lock', 1); // off and on again
  assert.equal(s.shop.locked[1], true);
  command(s, 'castOff');
  toLegEnd(s);
  reachBuoy(s);
  assert.equal(s.shop.offers[1].kind, kept.kind);
  assert.equal(s.shop.offers[1].id, kept.id, 'carried to the next port');
  assert.equal(offerInfo(s, 1).price, shopPrice(s, kept), 'at that port\'s price');
  assert.equal(offerInfo(s, 1).price, Math.floor(DATA.shop.price[kept.kind] * DATA.shop.portPriceMult[1]));
  // Not in the pool any more (banished): dropped at the next port.
  const t = inPort();
  command(t, 'lock', 0);
  t.banished.push(t.shop.offers[0].id);
  command(t, 'castOff'); toLegEnd(t); reachBuoy(t);
  assert.ok(!t.shop.offers.some(o => o && o.id === t.banished[0]));
});

test('SHOP-5 Reroll redraws every unlocked offer for shop.rerollBase gold, shop.rerollsPerPort times a port and then no more; the count resets each port', () => {
  assert.equal(DATA.shop.rerollsPerPort, 1, 'the owner: once, and then that\'s it');
  const s = inPort();
  s.ship.gold = 1000;
  command(s, 'lock', 0);
  const locked = s.shop.offers[0], others = JSON.stringify(s.shop.offers.slice(1));
  assert.equal(shopRerollsLeft(s), 1);
  assert.deepEqual(command(s, 'shopReroll'), { ok: true });
  assert.equal(s.ship.gold, 1000 - DATA.shop.rerollBase);
  assert.deepEqual(s.shop.offers[0], locked);
  assert.notEqual(JSON.stringify(s.shop.offers.slice(1)), others, 'the rest are drawn again');
  assert.equal(shopRerollsLeft(s), 0);
  // Not again, however much gold there is: nothing is spent, drawn or refilled.
  assert.deepEqual(command(s, 'buy', 1), { ok: true });
  const before = JSON.stringify([s.ship.gold, s.shop, s.rng]);
  for (let r = 0; r < 3; r++) assert.match(command(s, 'shopReroll').error, /reroll/);
  assert.equal(JSON.stringify([s.ship.gold, s.shop, s.rng]), before);
  assert.equal(s.shop.offers[1], null, 'a bought spot stays empty');
  command(s, 'castOff'); toLegEnd(s); reachBuoy(s);
  assert.equal(shopRerollsLeft(s), 1, 'the count resets');
  assert.deepEqual(command(s, 'shopReroll'), { ok: true });
});

test('SHOP-7 at most shop.buysPerPort upgrades can be bought at a port, rerolled offers included; repairs still work, and the count resets at the next port', () => {
  assert.equal(DATA.shop.buysPerPort, 4);
  const s = inPort(); s.ship.gold = 5000;
  const buyAny = () => { for (let k = 0; k < DATA.shop.offers; k++) { const o = offerInfo(s, k); if (o && command(s, 'buy', k).ok) return true; } return false; };
  assert.ok(buyAny() && buyAny());
  assert.deepEqual(command(s, 'shopReroll'), { ok: true });
  assert.ok(buyAny() && buyAny());
  assert.equal(shopBuysLeft(s), 0);
  const gold = s.ship.gold, k = s.shop.offers.findIndex(Boolean);
  assert.ok(k >= 0, 'offers are left');
  assert.equal(offerInfo(s, k).canBuy, false);
  assert.deepEqual(command(s, 'buy', k), { error: 'no buys left at this port' });
  s.shop.rerolls = 0;
  assert.deepEqual(command(s, 'shopReroll'), { error: 'no buys left at this port' });
  assert.equal(s.ship.gold, gold);
  s.ship.hull = 10;
  assert.deepEqual(command(s, 'repair'), { ok: true });
  command(s, 'castOff'); sailToPort(s);
  assert.equal(s.mode, 'port'); assert.equal(shopBuysLeft(s), DATA.shop.buysPerPort);
});

test('SHOP-6 Repair gives shop.repairHull hull for shop.repairPrice gold, as often as liked, never above max hull', () => {
  const s = inPort();
  s.ship.hull = s.ship.maxHull - 25; s.ship.gold = 100;
  for (let k = 0; k < 2; k++) assert.deepEqual(command(s, 'repair'), { ok: true });
  assert.equal(s.ship.hull, s.ship.maxHull - 25 + 2 * DATA.shop.repairHull);
  assert.equal(s.ship.gold, 100 - 2 * DATA.shop.repairPrice);
  command(s, 'repair');
  assert.equal(s.ship.hull, s.ship.maxHull, 'never above max');
  assert.ok(command(s, 'repair').error, 'nothing to repair');
  assert.equal(s.ship.gold, 100 - 3 * DATA.shop.repairPrice);
});

// --- Gold ------------------------------------------------------------------------

test('GOLD-2 gold earned at sea counts coins, skip gold, Gold Pouch cards and chest gold, and spending never lowers it', () => {
  const s = run(short);
  noGuns(s);
  dropCoin(s, 0, 0, 6);
  step(s, IDLE);
  applyUpgrade(s, { kind: 'goldPouch' });
  s.ship.xp = s.ship.xpNext; step(s, IDLE);
  assert.equal(s.mode, 'levelUp');
  command(s, 'skip');
  // An empty pool: the chest gives gold.
  s.weapons = Object.keys(DATA.weapons).filter(k => typeof DATA.weapons[k] === 'object').map(id => ({ id, level: DATA.weapons.maxLevel }));
  s.crew = Object.keys(DATA.crew).filter(k => typeof DATA.crew[k] === 'object').slice(0, DATA.slots.crew).map(id => ({ id, level: DATA.crew.maxLevel }));
  dropChest(s, s.ship.x, s.ship.y); step(s, IDLE); command(s, 'closeChest');
  const want = 6 + DATA.levelUp.goldPouch + DATA.levelUp.skipGold + DATA.chest.fallbackGold;
  assert.equal(s.goldEarned, want);
  assert.equal(s.ship.gold, want);
  toLegEnd(s); reachBuoy(s);
  s.weapons = [{ id: 'deckCannons', level: 1 }]; s.crew = [];
  command(s, 'shopReroll');
  s.ship.hull = 10; command(s, 'repair');
  assert.ok(s.ship.gold < want, 'gold was spent');
  assert.equal(s.goldEarned, want, 'gold earned at sea is not lowered');
  assert.equal(s.tavernNet, 0);
});

test('GOLD-3 gold never goes below 0, and nothing can be bought for more gold than the ship has', () => {
  const s = inPort();
  s.ship.gold = 4;
  s.ship.hull = 10;
  const before = JSON.stringify([s.weapons, s.crew, s.shop.offers]);
  assert.match(command(s, 'buy', 0).error, /gold/);
  assert.match(command(s, 'shopReroll').error, /gold/);
  assert.match(command(s, 'repair').error, /gold/);
  assert.equal(s.ship.gold, 4);
  assert.equal(JSON.stringify([s.weapons, s.crew, s.shop.offers]), before);
  assert.equal(offerInfo(s, 0).canBuy, false);
  s.ship.gold = shopPrice(s, s.shop.offers[0]);
  assert.deepEqual(command(s, 'buy', 0), { ok: true }, 'exactly enough is enough');
  assert.equal(s.ship.gold, 0);
});

// --- The boss -----------------------------------------------------------------------

test('BOSS-1 on the last leg at leg.durationSec Fort Barnacle spawns on the ring instead of a storm; waves stop and escorts come at boss.escortRatePerSec from the last minute\'s mix, under the caps', () => {
  const s = run(d => { d.leg.durationSec = 1; d.run.legs = 1; d.wave.lullsEnabled = false; d.foes.tuna.everySec = 0; d.foes.gull.everySec = 0; d.waves.leg1.elitesAtSec = []; }, { waves: true, god: true });
  noGuns(s);
  toLegEnd(s);
  assert.equal(s.phase, 'boss');
  assert.equal(s.storm, null, 'no Storm Front');
  const b = bossIndex(s);
  assert.equal(s.types[s.foes.type[b]], DATA.boss.id);
  const dx = Math.abs(s.foes.x[b] - s.ship.x), dy = Math.abs(s.foes.y[b] - s.ship.y);
  const hw = DATA.view.refW / 2 + DATA.spawn.ringMarginPx, hh = DATA.view.refH / 2 + DATA.spawn.ringMarginPx;
  assert.ok(near(dx, hw, 1) || near(dy, hh, 1), 'on the spawn ring');
  const n0 = s.count.spawned;
  ticks(s, 10 * HZ);
  const escorts = s.count.spawned - n0;
  assert.ok(Math.abs(escorts - 10 * DATA.boss.escortRatePerSec) <= 1, `${escorts} escorts in 10 s`);
  const last = DATA.waves.leg1.mixPerMin.at(-1);
  for (const t of Object.keys(s.count.byType)) if (t !== DATA.boss.id) assert.ok(last[t] > 0, `${t} is in the last minute's mix`);
  // Under the caps.
  const c = run(d => { d.leg.durationSec = 1; d.run.legs = 1; d.caps.maxAlive = [5, 5, 5]; d.foes.tuna.everySec = 0; d.foes.gull.everySec = 0; d.waves.leg1.elitesAtSec = []; }, { waves: true, god: true });
  noGuns(c);
  toLegEnd(c);
  ticks(c, 20 * HZ);
  assert.ok(c.foes.n <= 5 + 1, `${c.foes.n} alive`);
});

test('BOSS-2 the boss has boss.hp hit points (no leg.hpMult), boss.speedPxPerSec, boss.touchDamage on touch and boss.radiusPx', () => {
  const s = run(d => { short(d); d.run.legs = 3; }, { leg: 3 });
  noGuns(s);
  toLegEnd(s);
  const b = bossIndex(s), f = s.foes;
  assert.equal(f.hp[b], DATA.boss.hp, 'RUN-4: its own hit points');
  assert.equal(f.r[b], DATA.boss.radiusPx);
  assert.equal(f.cr[b], DATA.boss.coverRadiusPx);
  const x0 = f.x[b], y0 = f.y[b];
  step(s, IDLE);
  const i = bossIndex(s);
  assert.ok(near(Math.hypot(f.x[i] - x0, f.y[i] - y0), DATA.boss.speedPxPerSec / HZ, 0.05), 'its speed');
  // Touch damage.
  s.foeShots.n = 0;
  f.x[i] = s.ship.x + DATA.boss.radiusPx + DATA.ship.radiusPx; f.y[i] = s.ship.y;
  f.aux[i] = 0;
  const hull = s.ship.hull;
  step(s, IDLE);
  assert.ok(near(hull - s.ship.hull, DATA.boss.touchDamage), `${hull - s.ship.hull}`);
});

test('BOSS-3 every boss.volleySec the boss fires boss.volleyShots shots evenly spaced around itself', () => {
  const s = run(d => { short(d); d.run.legs = 1; });
  noGuns(s);
  toLegEnd(s);
  s.ship.x = 0; s.ship.y = 0;
  const b = bossIndex(s);
  s.foes.x[b] = 0; s.foes.y[b] = -250; // far enough that its shots are seen leaving
  ticks(s, Math.round(DATA.boss.volleySec * HZ) - 1);
  assert.equal(s.foeShots.n, 0, 'not yet');
  ticks(s, 1);
  const fs = s.foeShots;
  assert.equal(fs.n, DATA.boss.volleyShots);
  const angles = [];
  for (let i = 0; i < fs.n; i++) {
    angles.push(Math.atan2(fs.vy[i], fs.vx[i]));
    assert.ok(near(Math.hypot(fs.vx[i], fs.vy[i]), DATA.boss.shotSpeedPxPerSec, 1e-6));
    assert.ok(near(fs.r[i], DATA.boss.shotRadiusPx, 1e-6));
    assert.ok(near(fs.dmg[i], DATA.boss.shotDamage, 1e-4));
  }
  angles.sort((a, c) => a - c);
  for (let k = 1; k < angles.length; k++) assert.ok(near(angles[k] - angles[k - 1], 2 * Math.PI / DATA.boss.volleyShots, 1e-6), 'evenly spaced');
  // Each flies straight for up to boss.shotRangePx, then disappears.
  s.foes.aux[bossIndex(s)] = -1e9; // no next volley
  ticks(s, Math.ceil(DATA.boss.shotRangePx / DATA.boss.shotSpeedPxPerSec * HZ) - 2);
  assert.ok(s.foeShots.n >= DATA.boss.volleyShots - 1, 'the ones that missed still fly');
  ticks(s, 4);
  assert.equal(s.foeShots.n, 0, 'gone after their range');
  // A shot that overlaps the ship deals boss.shotDamage.
  const t = run(d => { short(d); d.run.legs = 1; });
  noGuns(t); toLegEnd(t);
  const tb = bossIndex(t);
  t.foes.x[tb] = 0; t.foes.y[tb] = -100; t.ship.x = 0; t.ship.y = 0;
  t.foes.aux[tb] = DATA.boss.volleySec;
  const hull = t.ship.hull;
  ticks(t, Math.ceil(100 / DATA.boss.shotSpeedPxPerSec * HZ));
  assert.ok(near(hull - t.ship.hull, DATA.boss.shotDamage, 1e-4), `${hull - t.ship.hull}`);
});

test('BOSS-5 the boss is never blocked by a cap and never recycled', () => {
  const s = run(d => { short(d); d.run.legs = 1; d.caps.maxAlive = [0, 0, 0]; d.caps.maxCoverage = 0; });
  noGuns(s);
  toLegEnd(s);
  const b = bossIndex(s);
  assert.ok(b >= 0, 'spawned past a full cap');
  const uid = s.foes.uid[b];
  s.foes.x[b] = s.ship.x + DATA.foe.recycleDistPx + 200; s.foes.y[b] = s.ship.y;
  const x = s.foes.x[b];
  step(s, IDLE);
  const i = bossIndex(s);
  assert.equal(s.foes.uid[i], uid);
  assert.ok(near(s.foes.x[i], x - DATA.boss.speedPxPerSec / HZ, 0.01), 'it sails on from where it was');
});

// --- Doubloons and the save ---------------------------------------------------------

test('META-1 doubloons = floor(gold earned at sea ÷ meta.goldPerDoubloon), × meta.winMult for a win, rounded down; banked for a win, loss or quit', () => {
  assert.equal(doubloonsFor(DATA, 0, false), 0);
  assert.equal(doubloonsFor(DATA, 9, false), 0);
  assert.equal(doubloonsFor(DATA, 137, false), 13);
  assert.equal(doubloonsFor(DATA, 137, true), Math.floor(13 * DATA.meta.winMult));
  assert.equal(doubloonsFor(DATA, 110, true), 16, '11 × 1.5 = 16.5, rounded down');
  const s = run();
  s.goldEarned = 250; s.ship.gold = 3; // spent gold doesn't matter (GOLD-2)
  command(s, 'quit');
  assert.equal(results(s).doubloons, 25);
});

test('META-2 doubloons are the only thing kept between runs, and only playing earns them', () => {
  const st = store();
  const s = run(); s.goldEarned = 120; command(s, 'quit');
  const { save } = finishRun(s, st, DATA);
  assert.deepEqual(Object.keys(save).sort(), KEPT);
  assert.equal(save.doubloons, 12);
  // Only a finished run's doubloons go in; nothing else can add them.
  assert.throws(() => bankDoubloons(st, DATA, -5));
  assert.throws(() => bankDoubloons(st, DATA, 2.5));
  // The next run starts fresh: nothing from the last one but the Shipyard ranks.
  const t = createRun(DATA, { seed: 2, ranks: loadSave(st, DATA).ranks });
  assert.equal(t.ship.gold, 0);
  assert.equal(t.ship.level, 1);
  assert.equal(loadSave(st, DATA).doubloons, 12);
});

test('META-6 the save holds doubloons and ranks with a version, is written at each run\'s end, and an older save is migrated, never wiped', () => {
  const st = store();
  assert.deepEqual(loadSave(st, DATA), emptySave(DATA), 'no save yet');
  bankDoubloons(st, DATA, 7);
  bankDoubloons(st, DATA, 5);
  const saved = JSON.parse(st.getItem(DATA.save.key));
  assert.deepEqual(saved, { ...emptySave(DATA), version: DATA.save.version, doubloons: 12, ranks: {} });
  // An older save (version 0: a bare doubloon count, or an object without a version) is migrated.
  assert.equal(migrateSave(9, DATA).doubloons, 9);
  assert.deepEqual(migrateSave({ doubloons: 30 }, DATA), { ...emptySave(DATA), version: DATA.save.version, doubloons: 30, ranks: {} });
  const old = store({ [DATA.save.key]: JSON.stringify({ doubloons: 40, ranks: { hullPlanks: 1 } }) });
  assert.equal(loadSave(old, DATA).doubloons, 40);
  bankDoubloons(old, DATA, 2);
  assert.deepEqual(JSON.parse(old.getItem(DATA.save.key)), { ...emptySave(DATA), version: DATA.save.version, doubloons: 42, ranks: { hullPlanks: 1 }, paid: { ranks: { hullPlanks: [40] }, hulls: {} } });
  // A save that can't be read is kept aside, never wiped.
  const bad = store({ [DATA.save.key]: '{oops' });
  assert.equal(loadSave(bad, DATA).doubloons, 0);
  bankDoubloons(bad, DATA, 3);
  assert.equal(bad.getItem(`${DATA.save.key}.unreadable`), '{oops');
  // Storage that throws (private mode) doesn't stop the game.
  const broken = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  assert.equal(loadSave(broken, DATA).doubloons, 0);
  assert.equal(bankDoubloons(broken, DATA, 4).doubloons, 4);
});

// --- Jack's review of #12 -------------------------------------------------------------

test('GUN-6 (Jack\'s #12 note) with several kegs, a plain keg whose only foe was sunk by another keg\'s blast this tick stays afloat', () => {
  const s = run(d => { for (const k in d.foes) d.foes[k].speedPxPerSec = 0; });
  noGuns(s);
  s.weapons.push({ id: 'powderKegs', level: 1 }); // just for its stats
  const g = s.data.weapons.powderKegs;
  const kg = s.kegs;
  for (const x of [100, 104]) {
    const i = kg.n++;
    kg.x[i] = x; kg.y[i] = 0; kg.age[i] = 1; kg.arm[i] = g.armSec; kg.fuse[i] = 99; kg.r[i] = g.radiusPx;
    kg.dmg[i] = 50; kg.blast[i] = g.blastPx; kg.chain[i] = 0; kg.boom[i] = 0; kg.src[i] = 0;
  }
  const uid = spawnFoe(s, 'raider', 102, 0); // touches both kegs; one blast sinks it
  s.guns = s.guns.filter(x => x.kind !== 'kegs');
  step(s, IDLE);
  assert.equal(foeIndex(s, uid), -1, 'sunk');
  assert.equal(s.kegs.n, 1, 'the other keg stays afloat');
});

test('CHEST-4 (Jack\'s #12 note) a chest picked up on a leg\'s last tick still shows its reveal, before the storm, the boss or the port', () => {
  // The storm leg: the reveal shows, and the storm has begun under it.
  const s = run(short);
  noGuns(s);
  ticks(s, HZ - 1);
  dropChest(s, s.ship.x, s.ship.y);
  step(s, IDLE);
  assert.equal(s.phase, 'storm');
  assert.equal(s.mode, 'chest');
  assert.equal(s.reveals.length, 1);
  command(s, 'closeChest');
  assert.equal(s.mode, 'sea');
  // The tick the ship reaches the buoy: reveal, then any level-up, then port.
  dropChest(s, s.storm.bx, s.storm.by);
  s.ship.xp = s.ship.xpNext;
  reachBuoy(s);
  assert.equal(s.mode, 'chest');
  command(s, 'closeChest');
  assert.equal(s.mode, 'levelUp');
  command(s, 'skip');
  assert.equal(s.mode, 'port');
  // The boss leg.
  const t = run(d => { short(d); d.run.legs = 1; });
  noGuns(t);
  ticks(t, HZ - 1);
  dropChest(t, t.ship.x, t.ship.y);
  step(t, IDLE);
  assert.equal(t.phase, 'boss');
  assert.equal(t.mode, 'chest');
});

// --- The bot plays whole runs ------------------------------------------------------------

test('the bot sails to the buoy, uses the port (seeded buys, then Cast Off) and fights the boss to an ending, the same way every time', () => {
  const d = structuredClone(DATA);
  d.leg.durationSec = 25; d.boss.hp = 500;
  const play = seed => {
    const s = createRun(d, { seed });
    const cmds = [];
    for (let k = 0; k < 300000 && running(s); k++) { const inp = botInput(s); if (s.mode === 'port') cmds.push(inp.cmd); step(s, inp); s.ev.n = 0; }
    return { s, cmds };
  };
  const a = play(5), b = play(5);
  assert.ok(!running(a.s));
  assert.ok(['victory', 'sunk'].includes(a.s.ending), a.s.ending);
  assert.deepEqual(a.cmds, b.cmds, 'the same port choices');
  assert.equal(fingerprint(a.s), fingerprint(b.s));
  if (a.s.ports) assert.equal(a.cmds.filter(c => c === 'castOff').length, a.s.ports, 'casts off from every port');
  // In port: a repair when the hull is low, a buy it can afford, then Cast Off.
  const s = inPort();
  s.ship.hull = 10; s.ship.gold = 5;
  assert.equal(botPort(s).cmd, 'repair');
  s.ship.hull = s.ship.maxHull; s.ship.gold = 1000;
  assert.equal(botPort(s).cmd, 'buy');
  s.ship.gold = 0;
  assert.equal(botPort(s).cmd, 'castOff');
});

test('CHEST-3 (Jack\'s #12 note) the evolution words come from the data: "twice as often" is built from blackpowderWake.cooldownMult', async () => {
  const { chestText } = await import('../../web/js/chest.js');
  const r = { kind: 'evolution', from: 'powderKegs', crew: 'powderMonkey', becomes: 'blackpowderWake' };
  assert.match(chestText(DATA, r).body, /twice as often/);
  const d = structuredClone(DATA);
  d.evo.blackpowderWake.cooldownMult = 0.25;
  assert.match(chestText(d, r).body, /four times as often/);
  d.evo.blackpowderWake.cooldownMult = 0.4;
  assert.match(chestText(d, r).body, /2\.5× as often/);
  const tb = x => chestText(x, { kind: 'evolution', from: 'deckCannons', crew: 'masterGunner', becomes: 'thunderBattery' }).body;
  for (const [n, words] of [[1, '\\+1 shot,'], [2, '\\+2 shots,']]) { d.evo.thunderBattery.extraShots = n; assert.match(tb(d), new RegExp(words)); }
  assert.match(tb(DATA), new RegExp(`\\+${DATA.evo.thunderBattery.extraShots} shots?,`));
  assert.match(tb(DATA), new RegExp(`ring of ${DATA.evo.thunderBattery.ringShots} balls`));
});

test('CHEST-4 MOVE-1 (Jack\'s #12 note) turning the phone upright during a reveal doesn\'t use up its clock, so turning back never closes it', async () => {
  const { createRevealClock, revealTick } = await import('../../web/js/chest.js');
  const { createFlow, flowEvent } = await import('../../web/js/flow.js');
  const f = createFlow(), c = createRevealClock(), sec = DATA.chest.revealSec, frame = 1 / 60;
  flowEvent(f, 'start'); flowEvent(f, 'chest');
  for (let k = 0; k < 60; k++) revealTick(c, 1, frame, f.mode === 'chest'); // 1 s on screen
  flowEvent(f, 'portrait');
  for (let k = 0; k < 600; k++) revealTick(c, 1, frame, f.mode === 'chest'); // 10 s upright
  flowEvent(f, 'landscape');
  assert.equal(f.mode, 'chest', 'back to the reveal');
  assert.ok(revealTick(c, 1, frame, f.mode === 'chest') < sec, 'still open: only the time on screen counts');
  for (let k = 0; k < 2 * 60; k++) revealTick(c, 1, frame, true);
  assert.ok(c.shownSec >= sec - 1e-9, 'it still ends by itself after chest.revealSec on screen');
  assert.equal(revealTick(c, 2, frame, true), frame, 'the next chest starts its own clock');
});

test('PORT-1 MOVE-10 (screens) the port and the Shipwright run no ticks; Cast Off goes back to sea; turning the phone back returns to the port', async () => {
  const { createFlow, flowEvent, canTick } = await import('../../web/js/flow.js');
  const f = createFlow();
  flowEvent(f, 'start');
  assert.equal(flowEvent(f, 'port'), 'port');
  assert.equal(canTick(f), false);
  assert.equal(flowEvent(f, 'pauseKey'), 'port', 'no pause menu in port');
  assert.equal(flowEvent(f, 'shop'), 'shop');
  assert.equal(canTick(f), false);
  flowEvent(f, 'portrait');
  assert.equal(flowEvent(f, 'landscape'), 'shop');
  assert.equal(flowEvent(f, 'shopBack'), 'port');
  assert.equal(flowEvent(f, 'castOff'), 'play');
  assert.equal(canTick(f), true);
});
