// The Ghost Admiral, the second whirlpool boss (ADM rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, isDiving, fingerprint, createRun, MOVE } from '../../web/engine/sim.js';
import { under } from '../../web/engine/attacks.js';
import { arenaWords, whirlNotice } from '../../web/js/hud.js';
import { isTestRun } from '../../web/js/results.js';
import { run, ticks, near, data, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz, K = DATA.whirlBosses.ghostAdmiral, W = DATA.whirl;
const T = sec => Math.round(sec * HZ);
const SLOWEST = Object.entries(DATA.hulls).sort((a, b) => a[1].speedPxPerSec - b[1].speedPxPerSec || a[1].turnDegPerSec - b[1].turnDegPerSec)[0][0];
// In the arena with it, no guns; it never sails on its own unless `sails`.
function meet({ leg = 2, sails = false, patch, ...opts } = {}) {
  const s = run(d => {
    d.whirl.enabled = true; d.flotsam.everySec = 1e9;
    for (const k of ['leg1', 'leg2', 'leg3']) { d.waves[k].elitesAtSec = []; d.waves[k].ratePerMin = d.waves[k].ratePerMin.map(() => 0); if (d.waves[k].swarm) d.waves[k].swarm.atSec = []; }
    for (const f of Object.values(d.foes)) if (f.everySec) f.everySec = 1e9;
    if (!sails) d.whirlBosses.ghostAdmiral.cruisePxPerSec = 0;
    if (patch) patch(d, d.whirlBosses.ghostAdmiral);
  }, { waves: true, whirlSec: 0, whirlBoss: 'ghostAdmiral', leg, ...opts });
  for (const g of s.guns) g.timer = 1e12;
  while (!s.whirl.open) step(s, IDLE);
  s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; step(s, IDLE);
  assert.equal(s.arena.boss, 'ghostAdmiral');
  return s;
}
const boss = s => { for (let i = 0; i < s.foes.n; i++) if (s.foes.uid[i] === s.arena.uid) return i; return -1; };
const until = (s, ok, input = IDLE, most = 6000) => { let n = 0; while (!ok() && n++ < most) step(s, typeof input === 'function' ? input(s) : input); assert.ok(n < most, 'it happens'); return n; };
const mind = s => s.arena.mind;
const put = (s, dx, dy) => { s.ship.x = s.arena.x + dx; s.ship.y = s.arena.y + dy; s.ship.vx = s.ship.vy = 0; };
// Its next strike is this one (0 a broadside, 1 shells), now, with the ghost at (bx, by) and the ship at (dx, dy) from the middle.
function strike(which, { bx = 0, by = 0, dx = -80, dy = 0, ...opts } = {}) {
  const s = meet(opts), i = boss(s);
  s.foes.x[i] = s.arena.x + bx; s.foes.y[i] = s.arena.y + by; put(s, dx, dy);
  mind(s).strikes = which; mind(s).next = mind(s).ticks + 1;
  step(s, IDLE);
  assert.equal(s.warns.length, which ? 1 : K.laneCount);
  return s;
}
// It has just shown where it comes back, for the n-th time.
function returning({ n = 1, dx = -80, dy = 0, ...opts } = {}) {
  const s = meet(opts); put(s, dx, dy);
  mind(s).sets = n - 1; mind(s).ticks = T(K.solidSec); s.warns = [];
  until(s, () => mind(s).phase === 'show');
  return s;
}

// Only the first two bosses in the draw.
const two = d => { for (const id of Object.keys(d.whirlBosses)) if (id !== 'kraken' && id !== 'ghostAdmiral') delete d.whirlBosses[id]; };
test('ADM-1 WHIRL-10 it is drawn from leg 2 on, never on leg 1, and next once the Kraken has been met', () => {
  const drawn = (leg, seed, met = []) => { const s = createRun(data(two), { seed, leg }); s.whirlsMet.push(...met); return s.whirl.boss; };
  const seen = new Set();
  for (let seed = 1; seed <= 30; seed++) { assert.equal(drawn(1, seed), 'kraken'); seen.add(drawn(2, seed)); }
  assert.deepEqual([...seen].sort(), ['ghostAdmiral', 'kraken']);
  for (let seed = 1; seed <= 20; seed++) { // a whole first leg's fight, then leg 2
    const s = createRun(data(d => { two(d); d.whirl.fromSec = 1; d.whirl.toSec = [2, 2, 2]; }), { seed });
    while (!s.whirl.open) step(s, IDLE);
    s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; step(s, IDLE); s.arena.sunk = true; step(s, IDLE);
    s.mode = 'port'; s.shop = { offers: [], locked: [] }; step(s, { cmd: 'castOff' });
    assert.equal(s.leg, 2); assert.equal(s.whirl.boss, 'ghostAdmiral');
  }
});

test('ADM-2 solid for solidSec, then faded for fadeSec: out of reach and harmless; a circle shows for showSec where it comes back, clearPx from the ship', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = meet({ seed, god: seed > 1 }), i = boss(s);
    assert.equal(until(s, () => isDiving(s, i)), T(K.solidSec) - 1);
    put(s, 0, 0); s.foes.x[i] = s.arena.x; s.foes.y[i] = s.arena.y; s.warns = [];
    const h = s.ship.hull, gone = until(s, () => mind(s).phase === 'show');
    assert.equal(s.ship.hull, h, 'on top of the ship, and no harm');
    assert.equal(gone, T(K.fadeSec - K.showSec));
    const w = s.warns.find(q => q.shape === 'circle');
    assert.deepEqual([w.x, w.y, w.ticks], [s.foes.x[i], s.foes.y[i], T(K.showSec)]);
    assert.ok(near(w.dmg, K.touchDamage * K.damageMult[1]));
    assert.ok(Math.hypot(w.x - s.ship.x, w.y - s.ship.y) >= K.clearPx);
    if (seed === 1) { s.ship.x = w.x + 20; s.ship.y = w.y; } // sailed into the circle
    ticks(s, T(K.showSec) - 1); assert.ok(isDiving(s, i));
    step(s, IDLE); assert.ok(!isDiving(s, i)); assert.equal(mind(s).phase, 'solid');
    if (seed === 1) { ticks(s, 5); assert.ok(near(h - s.ship.hull, w.dmg), 'one hit, not two'); }
  }
  assert.ok(K.clearPx > K.radiusPx + 4 + Math.max(...Object.values(DATA.hulls).map(h => h.radiusPx)), 'the circle never opens on the ship');
});

test('ADM-3 it cruises round the arena, lies still to aim, waits for the banner, takes turns, and never starts a strike it cannot finish', () => {
  assert.ok(K.introSec >= DATA.hud.noticeSec);
  const s = meet({ sails: true, god: true, patch: (d, k) => { k.boats = [0, 0, 0]; } }), i = boss(s), kinds = [];
  let first = 0, far = 0;
  for (let n = 1; n < T(60) && s.arena; n++) {
    const x = s.foes.x[i], y = s.foes.y[i], aiming = s.warns.some(w => w.uid === s.arena.uid), had = new Set(s.warns);
    step(s, IDLE);
    if (!s.arena) break;
    const fresh = s.warns.filter(w => !had.has(w)), phase = mind(s).phase;
    if (fresh.length && !first) first = n;
    if (phase === 'solid' && fresh.length === K.laneCount) kinds.push('B');
    if (phase === 'solid' && fresh.length === 1 && mind(s).left === K.shellCount - 1) kinds.push('S');
    if (phase === 'solid' && aiming && s.warns.length) assert.deepEqual([s.foes.x[i], s.foes.y[i]], [x, y]);
    if (phase === 'fade') assert.equal(s.warns.length, 0, 'nothing lands while it is away');
    far = Math.max(far, Math.hypot(s.foes.x[i] - s.arena.x, s.foes.y[i] - s.arena.y));
  }
  assert.ok(first >= T(K.introSec) - 1, `${first}`);
  assert.ok(near(far, K.cruisePx, 3), `${far}`);
  assert.ok(kinds.length >= 8);
  kinds.forEach((k, n) => assert.equal(k, n % 2 ? 'S' : 'B'));
});

test('ADM-4 the broadside: lanes side by side through the ship, room for the widest ship between; one hit', () => {
  for (const hull of Object.keys(DATA.hulls)) {
    const s = strike(0, { hull, bx: 40, by: 30 }), h = s.ship.hull, R = DATA.hulls[hull].radiusPx, w = s.warns;
    assert.ok(w.every(q => q.shape === 'lane' && q.ticks === T(K.laneWarnSec) && near(q.dmg, K.laneDamage * K.damageMult[1])));
    assert.equal(w.filter(q => under(q, s.ship.x, s.ship.y, R)).length, 1);
    const mid = { x: s.ship.x - Math.sin(w[1].a) * K.laneEveryPx / 2, y: s.ship.y + Math.cos(w[1].a) * K.laneEveryPx / 2 };
    assert.ok(!w.some(q => under(q, mid.x, mid.y, R)), 'safe between two lanes');
    until(s, () => !s.warns.length);
    assert.ok(near(h - s.ship.hull, w[0].dmg));
  }
});

test('ADM-5 the shells: shellCount circles, one every shellEverySec, each where the ship is when it shows', () => {
  const s = strike(1, { god: true }), at = [], seen = new Set();
  for (let n = 0; n < T(3); n++) {
    for (const w of s.warns) if (!seen.has(w)) { seen.add(w); at.push(n); assert.equal(w.shape, 'circle'); assert.ok(Math.hypot(w.x - s.ship.x, w.y - s.ship.y) < 2); assert.equal(w.ticks, T(K.shellWarnSec)); assert.ok(near(w.dmg, K.shellDamage * K.damageMult[1])); }
    step(s, { mx: 0, my: 1 });
  }
  assert.deepEqual(at, Array.from({ length: K.shellCount }, (_, k) => k * T(K.shellEverySec)));
});

test('ADM-6 boats come back with it, shown by bubbles, on the far side; they sail at the ship, drop nothing, and are never more than boatMax', () => {
  for (const leg of [2, 3]) {
    const s = returning({ leg, god: true }), spots = s.warns.filter(w => w.shape === 'bubbles');
    assert.equal(spots.length, K.boats[leg - 1]);
    for (const w of spots) assert.ok(Math.hypot(w.x - s.ship.x, w.y - s.ship.y) > s.arena.r);
    until(s, () => s.foes.n > 1);
    assert.equal(s.foes.n, 1 + K.boats[leg - 1]);
    const j = 1, d0 = Math.hypot(s.foes.x[j] - s.ship.x, s.foes.y[j] - s.ship.y);
    assert.ok(near(s.foes.hp[j], s.arena.maxHp * K.boatShare, 1e-3)); assert.ok(near(s.foes.dmg[j], K.parts.ghostBoat.touchDamage * K.damageMult[leg - 1], 1e-5));
    ticks(s, HZ);
    assert.ok(near(d0 - Math.hypot(s.foes.x[j] - s.ship.x, s.foes.y[j] - s.ship.y), K.boatPxPerSec, 1.5));
    s.foes.hp[j] = 0; step(s, IDLE);
    assert.equal(s.gems.n + s.coins.n + s.packs.n, 0); assert.ok(s.arena, 'sinking a boat wins nothing');
  }
  const s = meet({ leg: 3, god: true }); let most = 0;
  while (s.arena) { step(s, IDLE); if (s.arena) most = Math.max(most, s.foes.n - 1); }
  assert.equal(most, K.boatMax);
});

test('ADM-7 the ram, only from leg ramLeg and every ramEvery-th return: a lane through the ship, one touch, then dazed and harmless', () => {
  const shape = (leg, n) => returning({ leg, n, god: true }).warns[0].shape;
  assert.deepEqual([shape(2, 1), shape(2, 2), shape(3, 1), shape(3, 2), shape(3, 3), shape(3, 4)], ['circle', 'circle', 'circle', 'lane', 'circle', 'lane']);
  for (let seed = 1; seed <= 10; seed++) for (const [dx, dy] of [[0, 0], [-115, 0], [60, 60]]) {
    const s = returning({ leg: 3, n: 2, seed, dx, dy, patch: (d, k) => { k.boats = [0, 0, 0]; d.foe.touchCooldownSec = 0; } }), i = boss(s), w = s.warns[0], h = s.ship.hull;
    assert.ok(under(w, s.ship.x, s.ship.y, 0)); assert.equal(w.wide, 2 * K.radiusPx); assert.equal(w.ticks, T(K.ramWarnSec));
    assert.ok(Math.hypot(w.x - s.ship.x, w.y - s.ship.y) >= K.clearPx);
    ticks(s, T(K.ramWarnSec) - 1); assert.ok(isDiving(s, i)); assert.equal(s.ship.hull, h);
    until(s, () => mind(s).phase === 'daze');
    assert.ok(near(h - s.ship.hull, K.touchDamage * K.damageMult[2], 1e-4), `one touch: ${h - s.ship.hull}`);
    assert.ok(near(Math.hypot(s.foes.x[i] - s.arena.x, s.foes.y[i] - s.arena.y), s.arena.r - K.radiusPx, 0.05), 'it ran to the ring');
    s.ship.x = s.foes.x[i]; s.ship.y = s.foes.y[i];
    const h2 = s.ship.hull; ticks(s, T(K.dazeSec) - 2);
    assert.equal(mind(s).phase, 'daze'); assert.equal(s.ship.hull, h2); assert.ok(!isDiving(s, i), 'it can be hit');
    ticks(s, 3); assert.equal(mind(s).phase, 'solid');
  }
});

test('ADM-8 data check: the slowest ship gets out of every strike from where it shows, also beside the ring; one that stays still is hit', () => {
  // Some steady course, held from 0.25 s after the warning shows, takes no hit from it.
  const starts = [[-80, 0], [0, 118], [118, 0], [-83, 83], [40, -110]], at = [[0, 0], [78, 0], [-55, 55]];
  const lost = (make, k, done) => { const s = make(), h = s.ship.hull, a = k * Math.PI / 8; ticks(s, 15); until(s, () => done(s), k < 0 ? IDLE : { mx: Math.cos(a), my: Math.sin(a) }); return h - s.ship.hull; };
  const check = (name, make, done) => {
    assert.ok(lost(make, -1, done) > 0, `${name}: still`);
    let ok = false; for (let k = 0; k < 16 && !ok; k++) ok = lost(make, k, done) === 0;
    assert.ok(ok, `${name}: a way out`);
  };
  for (const [dx, dy] of starts) {
    for (const [bx, by] of at) if (Math.hypot(bx - dx, by - dy) > 45) check(`broadside, ghost ${bx},${by} ship ${dx},${dy}`, () => strike(0, { bx, by, dx, dy, hull: SLOWEST }), s => !s.warns.length);
    for (let seed = 1; seed <= 6; seed++) check(`ram, ship ${dx},${dy} seed ${seed}`, () => returning({ leg: 3, n: 2, seed, dx, dy, hull: SLOWEST, patch: (d, k) => { k.boats = [0, 0, 0]; } }), s => mind(s).phase === 'daze');
  }
  check('shells', () => strike(1, { bx: 0, by: 0, dx: -100, dy: -60, hull: SLOWEST }), s => !s.warns.length && !mind(s).left);
});

test('ADM-8 the ring holds the ghost and its boats, even with the ship pushing out from inside', () => {
  const s = meet({ leg: 3, god: true, sails: true }), A = s.arena;
  while (s.arena) {
    step(s, { mx: Math.cos(s.tick / 50), my: Math.sin(s.tick / 50) });
    if (s.arena) for (let i = 0; i < s.foes.n; i++) if (s.foes.mv[i] === MOVE.sail) assert.ok(Math.hypot(s.foes.x[i] - A.x, s.foes.y[i] - A.y) <= A.r - s.foes.r[i] + 1e-6);
  }
});

test('ADM-9 WHIRL-11 bossHp times hpMult; sinking it wins, boats and all', () => {
  for (const leg of [2, 3]) {
    const s = returning({ leg, god: true }), i = boss(s);
    assert.equal(s.arena.maxHp, W.bossHp[leg - 1] * K.hpMult); assert.equal(s.foes.hp[i], s.arena.maxHp);
    until(s, () => s.foes.n > 1);
    s.foes.hp[boss(s)] = 0; step(s, IDLE);
    assert.ok(s.arena.over); assert.equal(s.whirls[0].result, 'win'); assert.equal(s.foes.n, 0);
  }
});

test('ADM-2 DET-2 the same seed plays the same fight, tick for tick', () => {
  const go = () => { const s = meet({ leg: 3, sails: true, seed: 5 }), out = []; while (s.arena) { step(s, { mx: Math.cos(s.tick / 40), my: 0.5 }); out.push(fingerprint(s)); } return out; };
  assert.deepEqual(go(), go());
});

test('ADM-2 ADM-7 the words on screen follow the fight', () => {
  const s = meet(), say = phase => { mind(s).phase = phase; return arenaWords(DATA, s.arena, 60).text; };
  assert.equal(whirlNotice(DATA, s).title, 'The Ghost Admiral!');
  assert.deepEqual(['solid', 'fade', 'show', 'ram', 'daze'].map(say), ['Hit the ghost! 60s', 'It fades! 60s', 'It fades! 60s', 'It rams! 60s', 'Hit it now! 60s']);
  mind(s).ramming = true; assert.equal(say('show'), 'It rams! 60s', 'as soon as its lane shows');
  assert.ok(isTestRun({ whirlBoss: 'ghostAdmiral' }));
});

test('WHIRL-10 an unknown boss name in the test address is ignored, whatever word it is', () => {
  for (const whirlBoss of ['constructor', 'toString', '__proto__', 'seaKing', '', 3, null, {}]) {
    const s = run(d => { d.whirl.enabled = true; }, { waves: true, whirlSec: 0, whirlBoss });
    assert.equal(s.whirlBoss, null, String(whirlBoss));
    while (!s.whirl.open) step(s, IDLE);
    s.ship.x = s.whirl.x; s.ship.y = s.whirl.y; step(s, IDLE);
    assert.equal(s.arena.boss, 'kraken');
  }
});

test('WHIRL-14 WHIRL-15 no warning is left on the water once the arena is gone, won or lost', () => {
  for (const won of [true, false]) {
    const s = strike(0); assert.ok(s.warns.length > 0);
    if (won) s.arena.sunk = true; else s.ship.hull = 0.001, s.warns.forEach(w => { w.dmg = 1e6; }), put(s, 0, 0);
    until(s, () => !s.arena, q => (q.mode === 'chest' ? { cmd: 'closeChest' } : q.mode === 'levelUp' ? { cmd: 'pick', arg: 0 } : IDLE));
    assert.equal(s.warns.length, 0, won ? 'won' : 'lost');
  }
});

test('BOSS-9 WHIRL-13 the ring holds the ship when a whirlpool boss pushes it, and the ghost too, all fight long', () => {
  const s = meet({ leg: 3, sails: true, god: true }), A = s.arena, R = DATA.hulls.sloop.radiusPx;
  for (let k = 0; k < 60 * HZ && s.arena; k++) {
    const i = boss(s), a = Math.atan2(s.ship.y - A.y, s.ship.x - A.x);
    if (i >= 0 && k % 30 === 0 && mind(s).phase === 'solid') { s.foes.x[i] = s.ship.x - Math.cos(a) * 20; s.foes.y[i] = s.ship.y - Math.sin(a) * 20; } // between the ship and the middle
    step(s, { mx: Math.cos(a), my: Math.sin(a) });
    if (!s.arena) break;
    assert.ok(Math.hypot(s.ship.x - A.x, s.ship.y - A.y) <= A.r - R + 1e-6, `ship, tick ${k}`);
    const j = boss(s); if (j >= 0) assert.ok(Math.hypot(s.foes.x[j] - A.x, s.foes.y[j] - A.y) <= A.r - s.foes.r[j] + 1e-6, `ghost, tick ${k}`);
  }
});
