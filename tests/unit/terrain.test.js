// TERR rules: seaweed, rocks and islands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, legSec, spawnFoe, fingerprint, command, EV, MOVE, isDiving } from '../../web/engine/sim.js';
import { terrainAt, refreshTerrain, solidAt, clearAway } from '../../web/engine/terrain.js';
import { botInput } from '../../web/engine/bot.js';
import { hullBase } from '../../web/engine/hulls.js';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { layout, ISLANDS, PICTURES, OVERHANG } from '../../web/js/terrain-art.js';
import { FOE_PICS, SHEET } from '../../web/art/foes.js';
import { run, data, ticks, foeIndex, countEvents, near, sailToPort, IDLE } from './helpers.js';

const T = DATA.terrain, HZ = DATA.sim.tickHz, DT = 1 / HZ, R = DATA.ship.radiusPx, LEGS = [1, 2, 3];
const SOLID_HULLS = Object.keys(DATA.hulls).filter(id => !(DATA.hulls[id].special || {}).ghostHull); // HULL-12: all but the Flying Dutchman (hulls.test.js)
const KEEP = 1 - T.seaweed.slowPct / 100;
// One square as big as the whole sea, with just this thing in it (or none).
const hold = (s, thing) => {
  const f = thing ? { kind: thing[0], x: thing[1], y: thing[2], r: thing[3] } : null, big = { leg: 0, x0: -1, y0: -1, w: 2, cellPx: 1e6, grid: [f, f, f, f], all: f ? [f] : [] };
  Object.defineProperty(s, 'terrain', { get: () => big, set: () => {} }); // an open-sea run would clear it
};
function sea([thing], patch, opts) {
  const s = run(patch, opts);
  hold(s, thing);
  s.guns = [];
  return s;
}
const gapTo = (b, x, y) => Math.hypot(x - b.x, y - b.y) - b.r;
function field(seed, leg, n = 12) {
  const out = [];
  for (let cy = -n; cy < n; cy++) for (let cx = -n; cx < n; cx++) { const f = terrainAt(DATA, seed, leg, cx, cy); if (f) out.push(f); }
  return out;
}

test('TERR-1 each square of the sea holds one thing at most, by the leg\'s chances, and always the same one for a seed, leg and square', () => {
  for (const leg of LEGS) {
    const count = { seaweed: 0, rocks: 0, island: 0 };
    let squares = 0;
    for (let seed = 1; seed <= 20; seed++) { for (const f of field(seed, leg)) count[f.kind]++; squares += 24 * 24; }
    for (const k of Object.keys(count)) assert.ok(Math.abs(100 * count[k] / squares - T[`leg${leg}`][k]) < 1.5, `leg ${leg} ${k}: ${(100 * count[k] / squares).toFixed(1)}`);
  }
  assert.deepEqual(field(7, 1), field(7, 1));
  assert.notDeepEqual(field(7, 1), field(8, 1));
  assert.notDeepEqual(field(7, 1), field(7, 2));
});

test('TERR-1 any two are at least terrain.gapPx apart, so there are no pockets, and Fort Barnacle fits through every gap', () => {
  assert.ok(T.gapPx > 2 * DATA.boss.radiusPx, 'data check: the gap is wider than the boss');
  for (const r of [...Object.values(DATA.foes).map(f => f.radiusPx), DATA.boss.radiusPx, DATA.storm.buoyRadiusPx, ...Object.values(DATA.hulls).map(h => h.radiusPx)]) assert.ok(r + 1 < T.gapPx / 2, 'data check: everything touches only what is in its own square');
  for (const k of ['seaweed', 'rocks', 'island']) for (const r of T[k].radiiPx) assert.ok(T.cellPx / 2 - r - T.gapPx / 2 >= 0, `data check: ${k} ${r} fits its square`);
  for (const leg of LEGS) { const o = T[`leg${leg}`]; assert.ok(o.seaweed + o.rocks + o.island <= 100, `data check: leg ${leg}`); }
  for (const seed of [1, 2, 3]) for (const leg of LEGS) {
    const all = field(seed, leg, 8);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r >= T.gapPx - 1.5, `${JSON.stringify([a, b])}`); // places are whole px
    }
  }
});

test('TERR-2 nothing lies within terrain.clearStartPx of where a leg starts', () => {
  for (let seed = 1; seed <= 300; seed++) for (const leg of LEGS) for (const f of field(seed, leg, 2)) assert.ok(gapTo(f, 0, 0) >= T.clearStartPx);
});

test('TERR-1 the sea near the ship is kept up as it sails, and changes with the leg', () => {
  const s = createRun(DATA, { seed: 3, god: true, waves: false });
  const want = () => {
    const c = v => Math.floor(v / T.cellPx), out = [];
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const f = terrainAt(DATA, 3, s.leg, c(s.ship.x) + i, c(s.ship.y) + j); if (f) out.push(f); }
    return out;
  };
  assert.deepEqual(s.terrain.all, want());
  assert.ok(3 * T.cellPx >= DATA.foe.recycleDistPx, 'as far out as any foe can be');
  ticks(s, 10 * HZ, { mx: 1, my: 0 });
  assert.ok(s.ship.x > T.cellPx);
  assert.deepEqual(s.terrain.all, want());
  sailToPort(s); command(s, 'castOff');
  assert.equal(s.leg, 2);
  assert.deepEqual(s.terrain.all, want(), 'from Cast Off, before the first tick');
});

test('TERR-3 seaweed slows the ship by terrain.seaweed.slowPct while its middle is inside, and it is quick again outside', () => {
  const s = sea([['seaweed', 100, 0, 44]]), top = s.stats.speedPxPerSec;
  let slowest = Infinity;
  for (let i = 0; i < 6 * HZ; i++) { step(s, { mx: 1, my: 0 }); if (Math.abs(s.ship.x - 100) < 20) slowest = Math.min(slowest, s.ship.vx); }
  assert.ok(near(slowest, top * KEEP, 1e-6), `${slowest}`);
  assert.ok(s.ship.x > 144 && near(s.ship.vx, top));
  assert.equal(s.ship.hull, s.ship.maxHull, 'no damage');
});

test('TERR-3 seaweed slows every kind of foe and the boss the same way, on top of a slow from a weapon', () => {
  for (const type of [...Object.keys(DATA.foes).filter(t => t !== 'gull' && t !== 'crabNest'), DATA.boss.id]) { // a gull flies: FOE-19
    const go = list => { const s = sea(list, null, { leg: 3 }), u = spawnFoe(s, type, 200, 0); step(s, IDLE); return 200 - s.foes.x[foeIndex(s, u)]; };
    const free = go([]), slow = go([['seaweed', 200, 0, 44]]);
    assert.ok(Math.abs(free) > 0.01 && near(slow, free * KEEP, 1e-9), `${type}: ${free} -> ${slow}`);
  }
  const s = sea([['seaweed', 200, 0, 44]]), i = foeIndex(s, spawnFoe(s, 'raider', 200, 0));
  s.foes.slowPct[i] = 50; s.foes.slowLeft[i] = 1;
  step(s, IDLE);
  assert.ok(near(200 - s.foes.x[i], DATA.foes.raider.speedPxPerSec * DT * 0.5 * KEEP, 1e-9));
});

test('TERR-3 in seaweed foes can\'t push the ship, so a crowd never holds even the slowest hull there', () => {
  const s = sea([['seaweed', 0, 0, 44]], null, { hull: 'frigate', god: true });
  for (let k = 0; k < 30; k++) spawnFoe(s, 'crab', 20 + (k % 5) * 4, (k % 7) * 5 - 15);
  ticks(s, 30, { mx: 1, my: 0 }); // up to speed
  const x = s.ship.x;
  ticks(s, 20, { mx: 1, my: 0 });
  assert.ok(near(s.ship.x - x, 20 * DT * s.stats.speedPxPerSec * KEEP, 1e-6));
});

test('TERR-4 rocks and islands stop the ship dead ahead, hurt nothing, and let it slide off and sail away', () => {
  for (const [kind, r] of [['rocks', T.rocks.radiiPx[0]], ...T.island.radiiPx.map(r => ['island', r])]) for (const hull of SOLID_HULLS) {
    const s = sea([[kind, 120, 0, r]], null, { hull }), R2 = hullBase(DATA, hull).radiusPx;
    ticks(s, 4 * HZ, { mx: 1, my: 0 });
    assert.ok(near(s.ship.x, 120 - r - R2, 1e-6) && near(s.ship.vx, 0), `${kind} ${r} ${hull}: ${s.ship.x}`);
    assert.equal(s.ship.hull, s.ship.maxHull);
    assert.equal(countEvents(s, EV.HURT), 0);
    ticks(s, 6 * HZ, { mx: Math.SQRT1_2, my: Math.SQRT1_2 });
    assert.ok(s.ship.x > 120 + r, 'it slid round');
    const t = sea([[kind, 120, 0, r]], null, { hull });
    ticks(t, 4 * HZ, { mx: 1, my: 0 }); ticks(t, HZ, { mx: -1, my: 0 });
    assert.ok(t.ship.x < 120 - r - R2 - 30, 'and away again at once');
  }
});

test('TERR-4 TERR-5 no foe is ever inside a rock or island or hurt by one; each goes round it and reaches the ship, and tuna swim past', () => {
  for (const type of [...Object.keys(DATA.foes).filter(t => t !== 'gull' && t !== 'crabNest'), DATA.boss.id]) for (const y of [0, 7, -25]) {
    const s = sea([['island', 120, 0, 40]], d => { d.boss.shotDamage = 0; d.foes.ghostShip.solidSec = 1e9; }, { leg: 3, god: true }), u = spawnFoe(s, type, 220, y), b = s.terrain.all[0];
    const hp = s.foes.hp[foeIndex(s, u)], r = s.foes.r[foeIndex(s, u)];
    let nearest = Infinity;
    for (let k = 0; k < 40 * HZ; k++) {
      step(s, IDLE);
      const i = foeIndex(s, u);
      if (i < 0) break; // a Fire Ship at the ship, or a tuna far away
      assert.ok(gapTo(b, s.foes.x[i], s.foes.y[i]) >= r - 1e-6, `${type} inside at tick ${k}`);
      assert.equal(s.foes.hp[i], hp, type);
      nearest = Math.min(nearest, Math.hypot(s.foes.x[i], s.foes.y[i]));
    }
    const def = DATA.foes[type];
    if (!def || !['swimPast', 'keepDistance'].includes(def.move)) assert.ok(nearest <= r + R + DATA.crowd.touchSlackPx + 1e-6 || type === 'fireShip' && nearest < 40, `${type} from y ${y}: got to ${nearest.toFixed(1)}`);
    else assert.ok(nearest < (def.holdRangePx || 119) + 1, `${type} from y ${y}: got past (${nearest.toFixed(1)})`);
  }
});

test('TERR-4 foes\' cannonballs stop at rocks and islands; the ship\'s own fly over', () => {
  const hits = list => { const s = sea(list, null, { leg: 3 }); spawnFoe(s, 'sloop', 130, 0); s.foes.spd[0] = 0; ticks(s, 6 * HZ); return s.ship.maxHull - s.ship.hull; };
  assert.ok(hits([]) > 0);
  assert.equal(hits([['rocks', 60, 0, 12]]), 0);
  const s = run(); hold(s, ['island', 60, 0, 24]);
  const i = foeIndex(s, spawnFoe(s, 'crab', 110, 0)), hp = s.foes.hp[i];
  s.foes.spd[i] = 0;
  for (let k = 0; k < 3 * HZ && s.foes.n && s.foes.hp[0] === hp; k++) step(s, IDLE);
  assert.ok(!s.foes.n || s.foes.hp[0] < hp);
});

test('TERR-6 nothing appears inside a rock or island: foes and the Port Buoy move straight away from the ship, a crate to the nearest edge', () => {
  const s = sea([['island', 204, 0, 40]]);
  const i = foeIndex(s, spawnFoe(s, 'crab', 204, 10));
  assert.ok(!solidAt(s, s.foes.x[i], s.foes.y[i], s.foes.r[i]));
  assert.ok(Math.hypot(s.foes.x[i], s.foes.y[i]) >= Math.hypot(204, 10), 'never nearer the ship');
  assert.ok(near(Math.atan2(s.foes.y[i], s.foes.x[i]), Math.atan2(10, 204), 1e-9), 'on the same line');
  assert.deepEqual(clearAway(s, 204, 100, 5), [204, 100], 'a clear point stays');
  let moved = 0;
  for (let seed = 1; seed <= 150; seed++) {
    const t = createRun(DATA, { seed, god: true, waves: false });
    t.ship.x = seed * 97; t.ship.y = -seed * 61;
    refreshTerrain(t);
    t.legTick = Math.round(DATA.flotsam.everySec * HZ) - 1;
    step(t, IDLE);
    assert.equal(t.crates.n, 1);
    assert.ok(!solidAt(t, t.crates.x[0], t.crates.y[0], DATA.flotsam.radiusPx), `crate, seed ${seed}`);
    t.legTick = Math.round(legSec(DATA, t.leg) * HZ) - 1;
    step(t, IDLE);
    assert.ok(!solidAt(t, t.storm.bx, t.storm.by, DATA.storm.buoyRadiusPx), `buoy, seed ${seed}`);
    const d = Math.hypot(t.storm.bx - t.ship.x, t.storm.by - t.ship.y);
    assert.ok(d >= DATA.storm.buoyDistPx - 1e-6);
    if (d > DATA.storm.buoyDistPx + 1e-6) moved++;
  }
  assert.ok(moved > 0, 'some were moved');
});

test('TERR-1 DET-1 DET-4 the same seed and inputs give the same run with terrain on, and terrain draws nothing from the run\'s streams', () => {
  const play = () => { const s = createRun(DATA, { seed: 11, god: true, leg: 3 }), out = []; for (let k = 0; k < 90 * HZ; k++) { step(s, botInput(s)); s.ev.n = 0; if (k % 300 === 0) out.push(fingerprint(s)); } return out; };
  assert.deepEqual(play(), play());
  const s = createRun(DATA, { seed: 5 }), t = createRun(data(d => { d.terrain.enabled = false; }), { seed: 5 });
  s.ship.x = t.ship.x = 5000;
  refreshTerrain(s); refreshTerrain(t);
  assert.ok(s.terrain.all.length > 5 && t.terrain.all.length === 0);
  assert.deepEqual(s.rng, t.rng);
});

test('TERR-4 a whole sea of bot sailing: the ship and foes are never inside a rock or island', () => {
  for (const hull of SOLID_HULLS) {
    const s = createRun(DATA, { seed: 21, god: true, leg: 3, hull }), R2 = hullBase(DATA, hull).radiusPx;
    for (let k = 0; k < 60 * HZ; k++) {
      step(s, botInput(s)); s.ev.n = 0;
      assert.ok(!solidAt(s, s.ship.x, s.ship.y, R2 - 1e-6), `ship, tick ${k}`);
      if (s.mode === 'sea') for (let i = 0; i < s.foes.n; i++) if (s.foes.mv[i] !== MOVE.thief && s.foes.mv[i] !== MOVE.nest && !isDiving(s, i)) assert.ok(!solidAt(s, s.foes.x[i], s.foes.y[i], s.foes.r[i] - 1e-6), `foe ${i}, tick ${k}`);
    }
  }
});

test('TERR-7 what is drawn fills the circle that counts: sand and rocks end at the edge that stops ships, seaweed where it slows them', () => {
  assert.deepEqual(Object.keys(ISLANDS).map(Number), T.island.radiiPx, 'data check: every island size is drawn');
  for (const kind of ['seaweed', 'rocks', 'island']) for (const r of T[kind].radiiPx) {
    const t = { kind, x: 700, y: -300, r }, dirs = new Array(16).fill(0);
    assert.equal(layout(t), layout(t), 'laid out once');
    for (const q of layout(t)) {
      const rows = q.spr.frames[Math.max(0, q.at)], [ax, ay] = q.spr.anchor;
      rows.forEach((row, y) => [...row].forEach((c, x) => {
        if (c === '.' || (kind !== 'seaweed' && (c === 'L' || c === 'A'))) return; // surf lies outside
        const dx = q.x + x - ax + 0.5, dy = q.y + y - ay + 0.5, d = Math.hypot(dx, dy), k = Math.floor((Math.atan2(dy, dx) / (2 * Math.PI) + 1) * 16) % 16;
        dirs[k] = Math.max(dirs[k], d);
      }));
    }
    const [lo, hi] = kind === 'island' ? [3, 1.5] : kind === 'rocks' ? [6, 3] : [9, 5];
    for (const d of dirs) assert.ok(d >= r - lo && d <= r + hi, `${kind} ${r}: ${dirs.map(v => v.toFixed(0))}`);
  }
});

test('MOVE-11 TERR-4 pressed against an island the ship gets no carried speed: steering nearly head-on, it slides off as slowly as MOVE-9 alone allows', () => {
  const s = sea([['island', 120, 2, 40]]), top = s.stats.speedPxPerSec;
  let touched = 0;
  for (let k = 0; k < 10 * HZ && s.ship.x < 120; k++) {
    step(s, { mx: 1, my: 0 });
    if (!s.ship.against) continue;
    touched++;
    // Along the shore it can go no faster than the part of its steering that points that way.
    const nx = s.ship.x - 120, ny = s.ship.y - 2, along = Math.abs(ny) / Math.hypot(nx, ny);
    assert.ok(Math.hypot(s.ship.vx, s.ship.vy) <= top * along + top * 0.1, `tick ${k}: ${Math.hypot(s.ship.vx, s.ship.vy)} of ${top * along}`);
  }
  assert.ok(touched > 2 * HZ, `it was held for ${touched} ticks`);
});

// The sheet's pixels: our own files are one or more IDAT chunks of rows without a filter.
function pixels() {
  const png = readFileSync(new URL('../../web/art/foes.png', import.meta.url)), parts = []; for (let o = 8; o < png.length;) { const n = png.readUInt32BE(o); if (png.toString('latin1', o + 4, o + 8) === 'IDAT') parts.push(png.subarray(o + 8, o + 8 + n)); o += n + 12; }
  const raw = inflateSync(Buffer.concat(parts)), row = SHEET[0] * 4 + 1; for (let y = 0; y < SHEET[1]; y++) assert.equal(raw[y * row], 0);
  return (x, y) => raw.subarray(y * row + 1 + x * 4, y * row + 5 + x * 4);
}

test('LOOK-8 TERR-7 the new islands and rocks fill the circle that stops ships, in every frame, and nothing reaches past what is looked for on the screen', () => {
  const at = pixels(); assert.deepEqual(Object.keys(PICTURES).map(Number), [...T.rocks.radiiPx, ...T.island.radiiPx], 'every size is drawn');
  for (const [r, names] of Object.entries(PICTURES)) for (const name of names) {
    const p = FOE_PICS[name], rock = T.rocks.radiiPx.includes(+r); assert.equal(p.at.length, 6, name); let moved = 0;
    for (const [X, Y] of p.at) {
      assert.ok(Math.max(p.anchor[0], p.anchor[1], p.w - p.anchor[0], p.h - p.anchor[1]) <= +r + OVERHANG, `${name}: seen as soon as any of it is on the screen`);
      const dirs = new Array(16).fill(0); let over = 0;
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
        const [R, G, B, A] = at(X + x, Y + y); if (A < 255) continue; const dx = x - p.anchor[0] + 0.5, dy = y - p.anchor[1] + 0.5, d = Math.hypot(dx, dy);
        const k = Math.floor((Math.atan2(dy, dx) / (2 * Math.PI) + 1) * 16) % 16, sand = R > B + 20 && R > G; if (Math.min(R, G, B) > 215) continue; // surf
        if (!rock && d > +r + 1.5) { if (sand) over++; continue; } dirs[k] = Math.max(dirs[k], d); // a palm may hide the shore, or lean out over the water
      }
      assert.ok(over < 12, `${name}: ${over} pixels of land outside`); // a palm's trunk or a flower may be that colour
      const [lo, hi] = rock ? [6, 4] : [4, 1.5]; dirs.forEach((d, k) => assert.ok(d >= +r - lo && d <= +r + hi, `${name}, direction ${k}: ${d.toFixed(1)}`));
    }
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (Buffer.compare(at(p.at[0][0] + x, p.at[0][1] + y), at(p.at[3][0] + x, p.at[3][1] + y))) moved++; assert.ok(moved > 20, `${name}: its surf moves`);
  }
  assert.equal(new Set(Object.values(PICTURES).flat()).size, 9);
});
