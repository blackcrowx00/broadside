// For the tests of the whirlpool bosses that take their strikes in turn (web/engine/strikes.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, fingerprint, MOVE } from '../../web/engine/sim.js';
import { run, ticks, IDLE } from './helpers.js';

export const HZ = DATA.sim.tickHz, T = sec => Math.round(sec * HZ);
export const SLOWEST = Object.entries(DATA.hulls).sort((a, b) => a[1].speedPxPerSec - b[1].speedPxPerSec || a[1].turnDegPerSec - b[1].turnDegPerSec)[0][0];
export const mind = s => s.arena.mind;
export const bossOf = s => { for (let i = 0; i < s.foes.n; i++) if (s.foes.uid[i] === s.arena.uid) return i; return -1; };
export const until = (s, ok, input = IDLE, most = 6000) => { let n = 0; while (!ok() && n++ < most) step(s, input); assert.ok(n < most, 'it happens'); return n; };
export const place = (s, dx, dy) => { s.ship.x = s.arena.x + dx; s.ship.y = s.arena.y + dy; s.ship.vx = s.ship.vy = 0; };
export const putBoss = (s, dx, dy) => { const i = bossOf(s); s.foes.x[i] = s.arena.x + dx; s.foes.y[i] = s.arena.y + dy; };

// In the arena with the boss, no guns firing.
export function meet(id, { leg = 2, patch, ...opts } = {}) {
  const s = run(d => {
    d.whirl.enabled = true; d.flotsam.everySec = 1e9;
    for (const k of ['leg1', 'leg2', 'leg3']) { d.waves[k].elitesAtSec = []; d.waves[k].ratePerMin = d.waves[k].ratePerMin.map(() => 0); if (d.waves[k].swarm) d.waves[k].swarm.atSec = []; }
    for (const f of Object.values(d.foes)) if (f.everySec) f.everySec = 1e9;
    if (patch) patch(d.whirlBosses[id], d);
  }, { waves: true, whirlSec: 0, whirlBoss: id, leg, ...opts });
  for (const g of s.guns) g.timer = 1e12;
  while (!s.whirl.open) step(s, IDLE);
  s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; step(s, IDLE);
  assert.equal(s.arena.boss, id);
  return s;
}

// The first tick of this strike, with the ship and the boss placed.
export function begin(id, name, { ship = [-80, 0], boss = [0, 0], ...opts } = {}) {
  const s = meet(id, opts), m = mind(s), n = DATA.whirlBosses[id].order[s.leg - 1].indexOf(name);
  assert.ok(n >= 0, `${name} is one of its strikes on leg ${s.leg}`);
  place(s, ...ship); putBoss(s, ...boss);
  m.strikes = n; m.ticks = 0; m.next = 1;
  step(s, IDLE);
  assert.equal(m.phase, name);
  return s;
}

const hurts = s => s.warns.some(w => w.dmg > 0);
// Hull lost if the ship holds course k of 16 (-1: it stays still) from 0.25 s after the first red shows until it is over,
// or for `hold` ticks and then stops. A fight lost on the way counts as everything: the hull comes back with it (WHIRL-16).
export function lost(make, k, done, hold = Infinity) {
  const s = make(), a = k * Math.PI / 8;
  until(s, () => hurts(s)); const h = s.ship.hull;
  ticks(s, 15); for (let n = 0; n < 6000 && s.arena && !done(s); n++) step(s, k < 0 || n >= hold ? IDLE : { mx: Math.cos(a), my: Math.sin(a) });
  return s.whirls.some(w => w.result === 'loss') ? Infinity : h - s.ship.hull;
}
export function wayOut(what, make, done, { still = true } = {}) {
  if (still) assert.ok(lost(make, -1, done) > 0, `${what}: a ship that stays still is hit`);
  let least = Infinity;
  for (const hold of [Infinity, 40, 25]) for (let k = 0; k < 16; k++) { const l = lost(make, k, done, hold); if (l === 0) return; least = Math.min(least, l); }
  assert.fail(`${what}: no way out (at best ${least.toFixed(1)} hull lost, touches and strikes together)`);
}

// What every such boss must do. `ids`: the rules, by what is checked.
export function common(id, ids) {
  const K = DATA.whirlBosses[id];
  test(`${ids.turns} its strikes come in turn, the first after introSec (once the banner has gone), each to its end`, () => {
    assert.ok(K.introSec >= DATA.hud.noticeSec);
    for (const leg of [K.firstLeg, 3]) {
      const s = meet(id, { leg, god: true }), seen = [], list = K.order[leg - 1];
      let was = 'solid', first = 0, n = 0;
      while (s.arena && !s.arena.over) { step(s, IDLE); n++; const now = mind(s).phase; if (now === 'over') break; if (now !== was) { if (list.includes(now)) { seen.push(now); first ||= n; } was = now; } }
      assert.ok(Math.abs(first - T(K.introSec)) <= 2, `${first}`);
      assert.ok(seen.length >= list.length, `${seen}`);
      seen.forEach((name, j) => assert.equal(name, list[j % list.length], `strike ${j} on leg ${leg}`));
    }
  });
  test(`${ids.hp} WHIRL-11 bossHp times hpMult; sinking it wins, crew and all, and nothing it had is left`, () => {
    for (const leg of [K.firstLeg, 3]) {
      const s = meet(id, { leg, god: true });
      assert.equal(s.arena.maxHp, DATA.whirl.bossHp[leg - 1] * K.hpMult); assert.equal(s.foes.hp[bossOf(s)], s.arena.maxHp);
      ticks(s, T(20)); s.foes.hp[bossOf(s)] = 0; step(s, IDLE);
      assert.ok(s.arena.over); assert.equal(s.whirls[0].result, 'win'); assert.equal(s.foes.n, 0); assert.equal(s.warns.length, 0);
    }
  });
  test(`${ids.ring} BOSS-9 the ring holds the ship, the boss and its crew all fight long, however the ship sails`, () => {
    for (const seed of [1, 2, 3]) {
      const s = meet(id, { leg: 3, god: true, seed }), A = s.arena;
      while (s.arena && !A.over) {
        step(s, { mx: Math.cos(s.tick / (40 * seed)), my: Math.sin(s.tick / (40 * seed)) });
        if (!s.arena || A.over) break;
        assert.ok(Math.hypot(s.ship.x - A.x, s.ship.y - A.y) <= A.r - DATA.hulls[s.hull].radiusPx + 1e-6);
        for (let i = 0; i < s.foes.n; i++) if (s.foes.mv[i] === MOVE.sail) assert.ok(Math.hypot(s.foes.x[i] - A.x, s.foes.y[i] - A.y) <= A.r - s.foes.r[i] + 1e-6);
        for (const w of s.warns) assert.ok([w.x, w.y, w.a, w.ticks].every(Number.isFinite));
      }
    }
  });
  test(`${ids.turns} DET-2 the same seed plays the same fight, tick for tick`, () => {
    const go = () => { const s = meet(id, { leg: 3, seed: 5 }), out = []; while (s.arena) { step(s, { mx: Math.cos(s.tick / 40), my: 0.5 }); out.push(fingerprint(s)); } return out; };
    assert.deepEqual(go(), go());
  });
}

// A way out of `n` warnings in a row, `every` ticks apart: a course for each, held a while, as a player steers anew each time.
// It may go back on an earlier course knowing what comes next, which a player can't: it proves a way out exists, not that it is easy.
export function rowOut(what, make, every, n, done) {
  const go = list => {
    const s = make(), h = s.ship.hull;
    let going = IDLE; // it takes a quarter second to see the next one; until then the ship goes on as it was
    for (const [c, hold] of list) for (let t = 0; t < every && s.arena; t++) {
      if (t >= 15) going = t > hold ? IDLE : { mx: Math.cos(c * Math.PI / 8), my: Math.sin(c * Math.PI / 8) };
      step(s, going);
    }
    if (list.length === n) for (let t = 0; t < 600 && s.arena && !done(s); t++) step(s, IDLE);
    return s.whirls.some(w => w.result === 'loss') ? Infinity : h - s.ship.hull;
  };
  const tries = [Infinity, 55, 75].flatMap(hold => Array.from({ length: 16 }, (_, c) => [c, hold]));
  const find = list => list.length === n || tries.some(t => go([...list, t]) === 0 && find([...list, t]));
  assert.ok(find([]), `${what}: no way out of all ${n} in a row`);
}
