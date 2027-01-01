// The cave, on foot (CAVE rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { createCave, caveStep, caveNear, caveCommand, caveResults, shotsMost, bossOf, weaponOf, trapNow, canEat, throwLines, whyNot, dealOpen, hidden, leverNear } from '../../web/engine/cave.js';
import { makeLevel, levelNumbers, layoutOf, specialOf, armOf, WALL, THING, CRACK } from '../../web/engine/cavegen.js';
import { caveBot } from '../../web/engine/cavebot.js';
import { steps, middle, tileAt, blocked, moveBody, clearLine, WATER } from '../../web/engine/walk.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { caveSays, askWords, gearWords, levelWords, caveResultWords, nearWords, takeWords, leverWords, armWords, dealWords, sightPx, bestWords, dayOf, dayWords } from '../../web/js/cave.js';
import { spotOf, mimicOn, thiefOn, relicOn, relicFor, bossAt, nextBoss } from '../../web/engine/cavespots.js';
import { siteOn, siteNear, cartSpot, shoreBy } from '../../web/engine/cavesites.js';
import { puzzleOn, STONE, DOOR } from '../../web/engine/cavepuzzle.js';
import { startLevels, tripOf, cleanTrip, cleanCave, resumeTrip, doubloonsFor, goldKept, daySeed, betterDay, isDay } from '../../web/engine/cavetrip.js';
import { loadSave, keepTrip, keepRelic, endTrip, dropTrip, playtestStorage } from '../../web/js/save.js';
import { featureOpen, featureOpensAt, topXp, costOf } from '../../web/engine/captain.js';
import { slamToSpare } from './slam.js';
import { relicWords, countWords } from '../../web/js/museum.js';
import * as ICONS from '../../web/art/sprites/icons.js';
import * as FOOT from '../../web/art/sprites/foot.js';

const C = DATA.cave, HZ = DATA.sim.tickHz, STILL = { mx: 0, my: 0 };
const go = (s, n, input = STILL) => { for (let i = 0; i < n; i++) caveStep(s, input); return s; };
// A bare hall of 20 x 20 tiles with the pirate in the middle and nothing else in it.
function hall(opts = {}) {
  const s = createCave(DATA, { seed: 1, ...opts }), w = 20, h = 20;
  s.map = { w, h, px: 16, block: Uint8Array.from({ length: w * h }, (_, t) => (t % w === 0 || t % w === w - 1 || t < w || t >= w * (h - 1) ? WALL : 0)) };
  Object.assign(s, { foes: [], things: [], drops: [], balls: [], way: null, traps: [], secret: null, arm0: null, spot: null, relic: null, puzzle: null, site: '', raft: null, cart: null, aboard: '', keep: new Set(), deal: '', lit: [], up: 2 * w + 2, chest: { t: 17 * w + 17, open: false } });
  [s.me.x, s.me.y] = [160, 160];
  s.me.hurtAt = -999;
  s.ev.length = 0;
  return s;
}
const foe = (s, kind, x, y, more) => { const F = C.foes[kind], f = { id: ++s.uid, kind, x, y, r: F.radiusPx, hp: F.hp, awake: true, phase: 'go', left: 9999, ready: s.tick, dx: 0, dy: 0, face: 1, hitAt: -99, pushX: 0, pushY: 0, ...more }; s.foes.push(f); return f; };
const goldMost = s => s.is.goldEach * C.gemGold;
const swingOnce = s => { s.me.swingAt = -99; go(s, 1); assert.equal(s.me.swingAt, s.tick, 'it swung'); };
const thing = (s, kind, x, y) => { const t = tileAt(s.map, x, y), o = { t, kind, hp: C.smashHp[kind], hitAt: -99 }; s.things.push(o); s.map.block[t] = THING; return o; };

test('CAVE-1 the cave opens from the title, never during a run, and a trip starts on level 1 with the chosen gun', () => {
  const f = createFlow();
  assert.equal(flowEvent(f, 'cave'), 'caveStart');
  assert.equal(flowEvent(f, 'caveBack'), 'title');
  flowEvent(f, 'cave');
  assert.equal(flowEvent(f, 'caveGo'), 'cave');
  assert.equal(canTick(f), false, 'the sea stands still');
  assert.equal(flowEvent(f, 'pauseButton'), 'cavePaused');
  assert.equal(flowEvent(f, 'caveStay'), 'cave');
  assert.equal(flowEvent(f, 'hidden'), 'cavePaused', 'and when the game loses focus');
  assert.equal(flowEvent(f, 'pauseKey'), 'cave');
  flowEvent(f, 'portrait');
  assert.equal(flowEvent(f, 'landscape'), 'cavePaused', 'turning the phone back never goes on by itself');
  flowEvent(f, 'caveStay');
  assert.equal(flowEvent(f, 'caveEnd'), 'caveOver');
  assert.equal(flowEvent(f, 'home'), 'title');
  for (const mode of ['play', 'paused', 'port', 'levelUp', 'over']) { f.mode = mode; for (const ev of ['cave', 'caveGo', 'caveAsk', 'caveEnd']) assert.equal(flowEvent(f, ev), mode, `${ev} in ${mode}`); }
  for (const gun of Object.keys(C.guns)) { const s = createCave(DATA, { seed: 3, gun }); assert.deepEqual([s.level, s.gun, s.shots, s.gold, s.sword], [1, gun, C.shotsStart, 0, 1]); }
  assert.equal(C.levels, 25);
  assert.throws(() => createCave(DATA, { gun: 'broadside' }));
});

test('CAVE-1 the same seed and inputs give the same trip, and another seed another cave', () => {
  const trip = seed => { const s = createCave(DATA, { seed }); while (s.mode === 'walk' && s.tick < 90 * HZ) caveStep(s, caveBot(s)); s.ev.length = 0; return JSON.stringify({ ...s, data: 0, map: { ...s.map, block: [...s.map.block] }, field: [...s.field] }); /* the whole state */ };
  assert.equal(trip(7), trip(7));
  assert.notEqual(trip(7), trip(8));
});

test('CAVE-2 walking: full speed at full strength, half at half, and never into a wall or a thing', () => {
  const s = hall(), v = DATA.foot.speedPxPerSec;
  go(s, HZ / 2, { mx: 1, my: 0 });
  assert.ok(Math.abs(s.me.x - 160 - v / 2) < 1e-6);
  go(s, HZ / 2, { mx: 0, my: -0.5 });
  assert.ok(Math.abs(160 - s.me.y - v / 4) < 1e-6);
  go(s, HZ / 2, { mx: 5, my: 0 });
  assert.ok(s.me.x <= 160 + v + 1e-6, 'an input over 1 is no faster');
  for (const [mx, my] of [[1, 0], [0, 1], [-1, 0], [0, -1], [0.7, 0.7], [-0.6, 0.8]]) {
    const z = hall();
    go(z, HZ * 5, { mx, my });
    const r = z.me.r;
    for (const [a, b] of [[r, r], [-r, r], [r, -r], [-r, -r]]) assert.ok(!blocked(z.map, z.me.x + a, z.me.y + b), `${mx}, ${my}`);
  }
  const k = hall();
  k.me.y = 24; // along the top wall, pushing into it: it slides
  go(k, 30, { mx: 0.7, my: -0.7 });
  assert.ok(k.me.x > 160 + 15, 'slides along a wall');
  const o = { x: 40, y: 40, r: 5 };
  moveBody(k.map, o, -500, 0);
  assert.ok(o.x > 16, 'not through a wall in one jump');
});

test('CAVE-3 every level: the ladder, the chest, the foes and every thing to smash can be reached, and foes start well away', () => {
  for (let seed = 1; seed <= 60; seed++) for (let level = 1; level <= C.levels; level++) {
    const L = makeLevel(DATA, seed, level), guard = C.bosses[level], last = level === C.levels, is = { ...levelNumbers(C, level), ...(guard && (last ? C.lair : C.den)) }, what = `seed ${seed} level ${level} (${L.layout})`, { w, h, block } = L.map;
    const more = Math.floor(C.size.each * (level - 1));
    if (guard && !last) assert.ok(w >= C.den.w[0] && w <= C.den.w[1] && h >= C.den.h[0] && h <= C.den.h[1], `${what}: ${w} x ${h}`);
    else assert.ok(w >= C.size.w[0] + more && w <= C.size.w[1] + more && h >= C.size.h[0] + (more >> 1) && h <= C.size.h[1] + (more >> 1), `${what}: ${w} x ${h}`);
    const d = steps(L.map, L.up, t => block[t] !== WALL);
    for (let t = 0; t < block.length; t++) { assert.equal(d[t] >= 0, block[t] !== WALL, what); if (t % w === 0 || t % w === w - 1 || t < 2 * w || t >= w * (h - 1)) assert.equal(block[t], WALL, `${what}: closed all round`); }
    const P = C.special[L.special] || { foeTimes: 1, smashTimes: 1 }; // CAVE-17
    assert.equal(L.things.filter(o => !C.veins[o.kind]).length, Math.floor(is.smash * P.smashTimes), what); // and veins, CAVE-27
    assert.equal(L.foes.length, Math.floor(is.foeCount * P.foeTimes) + +!!guard, what);
    assert.ok(L.chest >= 0 && d[L.chest] >= 10, `${what}: the chest is ${d[L.chest]} steps away`);
    const boss = L.foes.filter(f => C.foes[f.kind].boss); assert.deepEqual(boss.map(f => f.kind), guard ? [guard] : [], `${what}: its own boss, or none`);
    for (const f of L.foes) if (!boss.includes(f)) { assert.ok((C.sites.kinds[L.site]?.foeMix || is.band.foeMix)[f.kind], what); assert.ok(steps(L.map, L.up, t => block[t] !== WALL && block[t] !== WATER)[tileAt(L.map, f.x, f.y)] >= C.foeGapTiles, `${what}: a foe too near`); }
    const spots = [L.up, L.chest, ...L.things.map(o => o.t), ...(L.spot ? [L.spot.t] : []), ...L.traps.map(o => o.t)];
    assert.equal(new Set(spots).size, spots.length, `${what}: one thing a tile`);
    for (const o of L.things) assert.equal(block[o.t], THING);
    assert.equal(block[L.up], 0);
  }
  const [top, low] = [levelNumbers(C, 1), levelNumbers(C, C.levels)];
  for (const k of ['smash', 'foeCount', 'foeHp', 'foeHurt', 'goldEach']) assert.ok(low[k] > top[k], `${k} grows on the way down`);
});

test('CAVE-13 five places of five levels, each with its own look, foes and name', () => {
  assert.equal(C.bands.length * C.bandLevels, C.levels);
  for (let level = 1; level <= C.levels; level++) assert.equal(levelNumbers(C, level).band, C.bands[Math.floor((level - 1) / 5)]);
  assert.equal(new Set(C.bands.map(b => b.look)).size, 5);
  assert.equal(caveSays(DATA, Object.assign(createCave(DATA, { level: 6 }), { special: '', site: '' }), { k: 'arrive' }), 'Level 6, the Mossy Grotto');
  assert.equal(caveSays(DATA, Object.assign(createCave(DATA, { level: 12 }), { special: '', site: '' }), { k: 'fell', n: 2 }), 'You fell 2 levels, to level 12, the Crypt!');
  for (const { look } of C.bands) for (const part of ['Floor', 'Face', 'Top']) assert.ok(FOOT[look + part], look + part);
  for (const { foeMix } of C.bands) { assert.equal(Object.values(foeMix).reduce((a, b) => a + b), 100); for (const k of Object.keys(foeMix)) assert.ok(C.foes[k] && FOOT[k], k); }
});

test('CAVE-14 eight layouts: a random round of all of them, never the same twice running, and a new cave every trip', () => {
  const firsts = new Set(), shapes = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const all = Array.from({ length: C.levels }, (_, i) => layoutOf(C, seed, i + 1));
    for (let i = 1; i < all.length; i++) assert.notEqual(all[i], all[i - 1], `seed ${seed} level ${i + 1}`);
    for (let i = 0; i + 8 <= all.length; i += 8) assert.equal(new Set(all.slice(i, i + 8)).size, 8);
    firsts.add(all[0]);
    const L = makeLevel(DATA, seed, 1); assert.equal(L.layout, all[0]); shapes.add(L.map.block.join(''));
  }
  assert.equal(firsts.size, 8); assert.equal(shapes.size, 200);
  // The digging works for each: no level falls back to the plain open hall.
  for (let seed = 1; seed <= 40; seed++) for (let level = 1; level <= C.levels; level++) {
    const { map: { w, h, block }, layout } = makeLevel(DATA, seed, level);
    assert.ok(block.filter(v => v === WALL).length > 2 * h + 3 * (w - 2), `seed ${seed} level ${level} (${layout})`);
  }
});

test('CAVE-4 a hit hurts once, then nothing does for a moment; at 0 the trip is lost; an unsinkable captain is safe here too', () => {
  const s = hall();
  foe(s, 'skeleton', 166, 160, { hp: 9999, ready: 1e9 });
  go(s, 1);
  assert.equal(s.me.hp, C.health - C.foes.skeleton.touch);
  for (let i = 0; i < Math.round(C.safeSec * HZ) - 1; i++) { s.foes[0].x = s.me.x + 6; s.foes[0].y = s.me.y; caveStep(s, STILL); }
  assert.equal(s.me.hp, C.health - C.foes.skeleton.touch, 'safe for a moment');
  s.foes[0].x = s.me.x + 6; go(s, 1);
  assert.equal(s.me.hp, C.health - 2 * C.foes.skeleton.touch);
  s.me.hp = 1; s.me.hurtAt = -999; s.foes[0].x = s.me.x + 6; go(s, 1);
  assert.deepEqual([s.me.hp, s.mode, s.ending], [0, 'over', 'dead']);
  const at = s.tick; go(s, 5); assert.equal(s.tick, at, 'and nothing moves any more');
  const g = hall({ god: true });
  foe(g, 'skeleton', 166, 160, { hp: 9999 }); go(g, HZ * 3);
  assert.equal(g.me.hp, C.health);
  const a = createCave(DATA, { seed: 2 }); // arriving is safe
  foe(a, 'snake', a.me.x + 5, a.me.y, { hp: 9999 }); go(a, 1); assert.equal(a.me.hp, C.health);
});

test('CAVE-5 the sword swings by itself: at a foe on any side, at a thing only ahead, not through a wall, and no faster than it may', () => {
  for (const [dx, dy] of [[20, 0], [-20, 0], [0, 20], [0, -20]]) {
    const s = hall(), f = foe(s, 'skeleton', 160 + dx, 160 + dy, { ready: 1e9 });
    go(s, 1);
    assert.equal(f.hp, C.foes.skeleton.hp - C.swords[0].damage);
    go(s, 6);
    assert.ok(Math.hypot(f.x - s.me.x, f.y - s.me.y) > 22, 'pushed back');
    go(s, Math.round(C.swords[0].everySec * HZ) - 7);
    assert.equal(f.hp, C.foes.skeleton.hp - C.swords[0].damage, 'one swing at a time');
  }
  const s = hall(), ahead = thing(s, 'rock', 168 + 16, 160);
  s.me.x = 170; s.me.face = Math.PI; go(s, 30);
  assert.equal(ahead.hp, C.smashHp.rock, 'behind you: left alone');
  s.me.face = 0; go(s, 1);
  assert.equal(ahead.hp, C.smashHp.rock - C.swords[0].damage);
  go(s, HZ);
  assert.deepEqual([s.things.length, s.smashed, s.map.block[ahead.t]], [0, 1, 0], 'smashed, and the way is free');
  const w = hall(); // a wall between: x 176 to 191
  for (let y = 1; y < 19; y++) w.map.block[y * 20 + 11] = WALL;
  w.me.x = 170; const f = foe(w, 'slimelet', 197, 160, { ready: 1e9, left: 9999, phase: 'rest' });
  assert.ok(!clearLine(w.map, 170, 160, 197, 160));
  go(w, 5); assert.equal(f.hp, C.foes.slimelet.hp);
  const up = hall(); up.sword = 3; const g = foe(up, 'skeleton', 175, 160, { ready: 1e9 }); go(up, 1);
  assert.equal(g.hp, C.foes.skeleton.hp - C.swords[2].damage, 'a better sword hits harder');
});

test('CAVE-6 the way down: not before the fifth, always by the last, on the treasure level too once its boss is beaten, on a free spot, and only by its button', () => {
  let ways = 0;
  for (let seed = 1; seed <= 40; seed++) for (const level of [1, 13, C.levels]) {
    const s = createCave(DATA, { seed, level, god: true });
    let n = 0;
    while (s.things.length || s.foes.length) {
      if (s.things.length) { const o = s.things[0], [x, y] = middle(s.map, o.t); s.me.x = x; s.me.y = y; } else { s.me.x = s.foes[0].x; s.me.y = s.foes[0].y; }
      const before = s.smashed + s.beaten;
      s.me.face = 0; s.me.swingAt = -99; s.chest.open = true; caveStep(s, STILL);
      for (const o of s.things) o.hp = Math.min(o.hp, 1);
      n += s.smashed + s.beaten - before;
      if (s.way) break;
      if (level === C.levels) assert.ok(bossOf(s), 'CAVE-37: only the boss opens it here');
      assert.ok(s.tick < HZ * 300, `seed ${seed}`);
    }
    assert.ok(s.way, `seed ${seed} level ${level}: found`);
    assert.ok(n >= C.way.least, `after ${n}`);
    ways++;
    assert.equal(s.map.block[s.way.t], 0);
    assert.ok(s.way.t !== s.up && s.way.t !== s.chest.t);
    [s.me.x, s.me.y] = middle(s.map, s.way.t);
    const near = caveNear(s);
    assert.equal(near, s.way.falls ? 'hole' : 'down');
    s.foes = []; go(s, 30);
    assert.equal(s.level, level, 'standing on it does nothing');
    const falls = s.way.falls;
    assert.ok(caveCommand(s, 'down'));
    assert.equal(s.level, level + (falls || 1));
    assert.equal(caveCommand(s, 'down'), false, 'not twice');
  }
  assert.equal(ways, 120);
});

test('CAVE-6 the last one is the last slimelet: it still uncovers the way down', () => {
  const s = hall(); foe(s, 'slime', 175, 160, { hp: 1 });
  for (let n = 0; n < HZ * 20 && !s.way; n++) caveStep(s, caveBot(s));
  assert.equal(s.foes.length, 0);
  assert.ok(s.way);
});

test('CAVE-6 the way never lies on spikes or a weapon, and a foe beaten over a shut-in pocket of spikes still uncovers one that can be reached', () => {
  for (let seed = 1; seed <= 60; seed++) { // spikes all round: only the free tiles will do
    const s = hall({ seed }), row = [165, 166, 167, 185, 186, 187, 205, 206, 207]; s.traps = row.slice(0, 8).map(t => ({ t, phase: 0 })); s.arm0 = { t: row[8], kind: 'axe' };
    s.tried = 99; const [x, y] = middle(s.map, row[4]); foe(s, 'bat', x, y, { hp: 1 }); s.me.swingAt = 1e9; s.lit = [{ x, y, left: 1, blast: 10, damage: 99 }]; go(s, 1);
    assert.equal(s.foes.length, 0); assert.ok(s.way && !row.includes(s.way.t) && s.way.t >= 0, `seed ${seed}`);
  }
  const s = hall(), pocket = 5 * 20 + 5; // rocks and walls on every side of one spiked tile
  s.traps = [{ t: pocket, phase: 0 }]; for (const t of [pocket - 1, pocket + 1, pocket - 20]) s.map.block[t] = WALL; const rock = thing(s, 'rock', ...middle(s.map, pocket + 20));
  s.tried = 99; const [x, y] = middle(s.map, pocket); foe(s, 'bat', x, y, { hp: 1 }); s.me.swingAt = 1e9; s.lit = [{ x, y, left: 1, blast: 10, damage: 99 }]; go(s, 1);
  assert.ok(s.things.includes(rock) && s.way && s.map.block[s.way.t] === 0 && s.way.t !== pocket); assert.ok(steps(s.map, tileAt(s.map, s.me.x, s.me.y))[s.way.t] >= 0);
});

test('CAVE-6 CAVE-31 neither the way down nor the near chest lies on the trader or a shrine', () => {
  for (const kind of ['trader', 'shrine']) { const s = hall(), t = 9 * 20 + 9, [x, y] = middle(s.map, t); s.spot = { kind, t, wares: [], deal: 'greed' }; s.tried = 99; s.me.swingAt = 1e9; foe(s, 'bat', x, y, { hp: 1 }); s.lit = [{ x, y, left: 1, blast: 9, damage: 99 }]; go(s, 1); assert.ok(s.way && s.way.t !== t); }
  let near = 0; for (let seed = 1; seed <= 160; seed++) for (const level of [6, 11, 16, 21]) { const s = createCave(DATA, { seed, level, start: true }); if (s.spot) { assert.notEqual(s.chest.t, s.spot.t); near++; } } assert.ok(near > 40);
});

test('CAVE-7 holes: about 1 in 5, 2 or 3 levels, never past the bottom, never from the level above it, and never fatal', () => {
  const seen = { 0: 0, 2: 0, 3: 0 };
  for (let seed = 1; seed <= 300; seed++) for (const level of [1, C.levels - 2, C.levels - 1]) {
    const s = createCave(DATA, { seed, level });
    s.tried = 99; s.foes = []; s.chest.open = true; s.me.face = 0;
    const o = s.things[0]; s.things = [o]; o.hp = 1; [s.me.x, s.me.y] = middle(s.map, o.t);
    caveStep(s, STILL);
    assert.ok(s.way, `seed ${seed}`);
    const f = s.way.falls;
    if (level === C.levels - 1) assert.equal(f, 0); else if (level === C.levels - 2) assert.ok(f === 0 || f === 2); else seen[f]++;
    if (!f) continue;
    s.me.hp = 3; [s.me.x, s.me.y] = middle(s.map, s.way.t);
    assert.ok(caveCommand(s, 'down'));
    assert.deepEqual([s.level, s.me.hp, s.mode], [level + f, 1, 'walk']);
  }
  const holes = seen[2] + seen[3];
  assert.ok(holes > 36 && holes < 84 && seen[2] > 10 && seen[3] > 10, JSON.stringify(seen));
});

test('CAVE-8 the gun: at the nearest foe in sight, or ahead; it uses a shot, waits between shots and stops when empty', () => {
  const s = hall(), far = foe(s, 'skeleton', 160, 60, { ready: 1e9 }), near = foe(s, 'skeleton', 230, 160, { ready: 1e9 });
  s.me.face = Math.PI;
  go(s, 1, { ...STILL, fire: true });
  assert.equal(s.shots, C.shotsStart - 1);
  assert.ok(s.balls.length === 1 && s.balls[0].vx > 0, 'turned to the nearest');
  go(s, 5, { ...STILL, fire: true });
  assert.equal(s.shots, C.shotsStart - 1, 'not at once again');
  go(s, 25); assert.equal(near.hp, C.foes.skeleton.hp - C.guns.swivel.damage); assert.equal(far.hp, C.foes.skeleton.hp);
  s.foes = []; go(s, HZ * 6, { ...STILL, fire: true });
  assert.equal(s.shots, 0);
  s.balls = []; go(s, HZ, { ...STILL, fire: true }); assert.equal(s.balls.length, 0, 'empty');
  const p = hall(); // the ball goes through one foe into the next, and no further
  const row = [200, 220, 240].map(x => foe(p, 'skeleton', x, 160, { ready: 1e9, awake: false, hp: 100 }));
  p.data = { ...DATA, cave: { ...C, wakeTiles: 0 } };
  go(p, 1, { ...STILL, fire: true }); p.me.x = 60; go(p, 60);
  assert.deepEqual(row.map(f => 100 - f.hp), [26, 26, 0]);
  const g = hall({ gun: 'grape' }); go(g, 1, { ...STILL, fire: true });
  assert.equal(g.balls.length, C.guns.grape.count);
  const k = hall({ gun: 'keg' }); k.data = p.data; const a = foe(k, 'skeleton', 215, 150, { awake: false }), b = foe(k, 'skeleton', 215, 172, { awake: false }), rock = thing(k, 'rock', 232, 160);
  go(k, 1, { ...STILL, fire: true }); go(k, 45);
  assert.ok(a.hp < C.foes.skeleton.hp && b.hp < C.foes.skeleton.hp, 'both in the blast');
  assert.ok(!k.things.includes(rock), 'and the rock'); assert.equal(k.me.hp, C.health);
});

// What the cave says of its shots, tick by tick: how often one hit ('spark') and ran out in the open air ('spent'), and where.
function shotsIn(s, n, fire = true) { const said = []; for (let i = 0; i < n; i++) { caveStep(s, { ...STILL, fire: fire && i === 0 }); said.push(...s.ev.filter(e => ['spark', 'spent', 'blast'].includes(e.k)).map(e => [e.k, Math.round(e.x)])); s.ev.length = 0; } return said; }
const kinds = said => said.map(e => e[0]).join();

test('SND-1 CAVE-8 a shot that runs out in the open air hits nothing; one that hits says so where it hits, also when it flies on', () => {
  const G = C.guns, asleep = { ready: 1e9, awake: false, hp: 500 }, quiet = { ...DATA, cave: { ...C, wakeTiles: 0 } }, room = gun => { const s = hall({ gun }); s.data = quiet; s.me.face = 0; s.me.x = 60; return s; };
  for (const gun of ['swivel', 'grape']) { const s = room(gun); if (gun === 'swivel') s.me.y = 160; const said = shotsIn(s, 90); assert.equal(kinds(said), Array(G[gun].count).fill('spent').join(), gun); assert.ok(!s.balls.length); }
  { const s = room('swivel'); foe(s, 'skeleton', 120, 160, asleep); const said = shotsIn(s, 90); assert.equal(kinds(said), 'spark,spent', 'through one, and on'); assert.ok(Math.abs(said[0][1] - 120) < 12 && said[1][1] > 200, JSON.stringify(said)); }
  { const s = room('swivel'); for (const x of [100, 130, 160]) foe(s, 'skeleton', x, 160, asleep); const said = shotsIn(s, 90); assert.equal(kinds(said), 'spark,spark', 'it ends in the second'); assert.ok(said[1][1] < 142); }
  { const s = room('swivel'); thing(s, 'crate', 120, 160); assert.equal(kinds(shotsIn(s, 90)), 'spark', 'a crate'); }
  { const s = room('swivel'); s.me.x = 260; const said = shotsIn(s, 90); assert.equal(kinds(said), 'spark', 'the rock'); assert.equal(s.map.block[tileAt(s.map, said[0][1], 160)], WALL); }
  { const s = room('keg'); assert.equal(kinds(shotsIn(s, 90)), 'blast', 'a keg always goes off'); }
  for (const hits of [true, false]) { // a skeleton's bone: into you, or past you
    const s = room('swivel'), F = C.foes.skeleton; s.balls.push({ mine: false, x: 20, y: 160, vx: F.throws.speedPxPerSec / HZ, vy: 0, r: F.throws.radiusPx, damage: 1, left: 60, hits: [] }); if (!hits) s.me.y = 60;
    assert.equal(kinds(shotsIn(s, 90, false)), hits ? 'spark' : 'spent'); assert.equal(s.me.hp < s.me.maxHp, hits);
  }
});

test('CAVE-9 foes sleep until you are near; a slime splits in two; strikes and throws show first and can be stepped out of', () => {
  const s = hall(), z = foe(s, 'caveCrab', 40, 40, { awake: false });
  go(s, 30); assert.deepEqual([z.x, z.y, z.awake], [40, 40, false]);
  s.me.x = 100; s.me.y = 40; go(s, 10); assert.ok(z.awake && z.x > 40, 'awake, and coming');
  const q = hall(); foe(q, 'slime', 175, 160, { hp: 1 }); go(q, 1);
  assert.deepEqual(q.foes.map(f => f.kind), ['slimelet', 'slimelet']);
  for (const kind of ['snake', 'skeleton']) {
    const F = C.foes[kind], A = F.strike || F.throws;
    for (const step of [false, true]) {
      const h = hall(), f = foe(h, kind, 160 + 55, 160, { hp: 9999 });
      go(h, 1);
      assert.equal(f.phase, 'warn', kind);
      const at = [f.x, f.y];
      go(h, Math.round(A.warnSec * HZ) - 1, step ? { mx: 0, my: 1 } : STILL);
      assert.deepEqual([f.x, f.y, h.me.hp, h.balls.length], [...at, C.health, 0], `${kind} waits while it shows`);
      go(h, Math.round((F.strike ? F.strike.sec : 1) * HZ), step ? { mx: 0, my: 1 } : STILL);
      assert.equal(h.me.hp < C.health, !step, `${kind}: ${step ? 'stepped aside in time' : 'stood still'}`);
    }
  }
  const deep = createCave(DATA, { seed: 4, level: 5 });
  for (const f of deep.foes) assert.equal(f.hp, Math.round(C.foes[f.kind].hp * levelNumbers(C, 5).foeHp));
});

test('CAVE-10 drops fly to you when you are near; health packs, meat and powder you can\'t use wait; not every foe drops something', () => {
  const s = hall(), put = kind => { s.drops = [{ kind, x: 175, y: 160, n: 4, at: -99 }]; go(s, 20); return s.drops.length; };
  assert.equal(put('gold'), 0); assert.equal(s.gold, 4);
  s.food = C.food.most; // a full bag (CAVE-29)
  for (const kind of ['pack', 'meat', 'bread']) { s.me.hp = C.health; assert.equal(put(kind), 1, 'full health'); s.me.hp = 55; assert.equal(put(kind), 0); assert.equal(s.me.hp, C.health, 'never over the most'); s.me.hp = 10; put(kind); assert.equal(s.me.hp, 10 + C.heals[kind]); }
  s.shots = C.shotsMax; assert.equal(put('powder'), 1); s.shots = 1; assert.equal(put('powder'), 0); assert.equal(s.shots, 1 + C.powderShots);
  s.drops = [{ kind: 'gold', x: 200, y: 160, n: 4, at: -99 }]; go(s, 30); assert.equal(s.drops.length, 1, 'too far');
  const drops = kind => { const got = { none: 0 }, q = hall(); for (let i = 0; i < 600; i++) { q.drops = []; q.foes = []; q.me.swingAt = -99; foe(q, kind, 175, 160, { hp: 1, ready: 1e9 }); go(q, 1); const d = q.drops[0]; got[d ? d.kind : 'none'] = (got[d ? d.kind : 'none'] || 0) + 1; } return got; };
  const snake = drops('snake'), crab = drops('caveCrab');
  assert.ok(snake.meat > 160 && snake.meat < 260 && !snake.pack && snake.none > 40, JSON.stringify(snake));
  assert.ok(crab.pack > 50 && crab.pack < 120 && !crab.meat && crab.none > 70, JSON.stringify(crab));
  for (const from of Object.values(C.drops)) assert.ok(Object.values(from).reduce((a, b) => a + b) < 100);
});

test('CAVE-11 a chest opens once, as you touch it: a prize that always helps above the bottom, the treasure at the bottom', () => {
  const got = {}, carry = s => [s.sword, s.me.maxHp, ...Object.values(s.gear)];
  for (let seed = 1; seed <= 200; seed++) {
    const s = hall({ seed }); s.me.hp = 20; s.shots = 2; [s.me.x, s.me.y] = middle(s.map, s.chest.t);
    const was = carry(s); go(s, 1);
    assert.ok(s.chest.open); got[s.chest.prize] = (got[s.chest.prize] || 0) + 1;
    const now = carry(s);
    assert.equal(now.filter((v, i) => v > was[i]).length, 1, s.chest.prize);
    go(s, 5); assert.deepEqual(carry(s), now, 'only once');
    assert.ok(caveSays(DATA, s, { k: 'chest' }));
  }
  assert.deepEqual(Object.keys(got).sort(), ['boots', 'charm', 'coat', 'health', 'pouch'], 'no sword above level 10');
  const b = hall({ level: C.levels }); b.from = 1; [b.me.x, b.me.y] = middle(b.map, b.chest.t); go(b, 1);
  assert.deepEqual([b.chest.prize, b.gold, b.treasure], ['treasure', C.treasureGold, true]);
});

test('CAVE-12 CAVE-21 the ladder takes you out from any level and you keep all the gold; lost or given up, half of it', () => {
  const f = createFlow(); f.mode = 'cave';
  assert.equal(flowEvent(f, 'caveDeal'), 'caveDeal'); assert.equal(flowEvent(f, 'pauseKey'), 'cave'); assert.equal(flowEvent(f, 'caveDeal'), 'caveDeal'); assert.equal(flowEvent(f, 'caveStay'), 'cave'); // CAVE-31
  assert.equal(flowEvent(f, 'caveAsk'), 'caveAsk'); assert.equal(flowEvent(f, 'caveStay'), 'cave');
  for (let level = 1; level <= C.levels; level++) {
    const s = createCave(DATA, { seed: 5, level }); s.gold = 37;
    [s.me.x, s.me.y] = middle(s.map, s.up);
    assert.equal(caveNear(s), 'up');
    assert.ok(askWords(DATA, s).includes('37 gold'));
    assert.ok(caveCommand(s, 'leave'));
    assert.deepEqual([caveResults(s).ending, caveResults(s).gold, caveResults(s).deepest], ['out', 37, level]);
    assert.match(caveResultWords(DATA, caveResults(s)).text, /37 gold: 3 doubloons\.$/);
    assert.match(caveResultWords(DATA, caveResults(s), { banked: false }).text, /nothing is saved/);
  }
  const s = hall(); s.gold = 20;
  assert.equal(caveCommand(s, 'leave'), false, 'not from the middle of the room');
  assert.ok(caveCommand(s, 'quit'));
  assert.equal(caveResults(s).gold, 20 * C.keepPct / 100);
  assert.match(caveResultWords(DATA, caveResults(s)).text, /You kept 10 of the 20 gold you found: 1 doubloon\./);
  assert.match(caveResultWords(DATA, caveResults(s), { saved: false }).text, /Couldn't save/);
  assert.deepEqual(Object.keys(nearWords), ['up', 'down', 'hole', 'trader', 'shrine', 'raft', 'shore', 'cart']);
});

test('CAVE-3 CAVE-6 the bot always gets to the end of a trip, with every gun', () => {
  let out = 0;
  for (const gun of Object.keys(C.guns)) for (let seed = 1; seed <= 12; seed++) {
    const s = createCave(DATA, { seed, gun });
    while (s.mode === 'walk' && s.tick < 1500 * HZ) { caveStep(s, caveBot(s)); s.ev.length = 0; }
    assert.equal(s.mode, 'over', `${gun} seed ${seed} stuck on level ${s.level}`);
    if (s.ending === 'out') { out++; assert.ok(s.treasure); }
    assert.ok(s.deepest >= 5, `${gun} seed ${seed}: level ${s.deepest}`);
  }
  assert.ok(out >= 9, `${out} of 36`);
});

const arrived = f => { for (let seed = 1; ; seed++) for (let level = 2; level < C.levels; level++) { const s = createCave(DATA, { seed, level }); if (f(s)) return s; } };

test('CAVE-24 one other weapon lies in each place; a button swaps it for yours; axes are slow and wide, pikes long and narrow, each as good as its sword', () => {
  for (let seed = 1; seed <= 100; seed++) for (let place = 0; place < 5; place++) {
    const kinds = Array.from({ length: 5 }, (_, i) => armOf(C, seed, place * 5 + i + 1)).filter(Boolean);
    assert.equal(kinds.length, 1); assert.ok(['axe', 'pike'].includes(kinds[0])); assert.equal(armOf(C, seed, C.levels), '');
  }
  const s = arrived(s => s.arm0), kind = s.arm0.kind;
  assert.equal(s.arm, 'sword', 'every trip starts with the sword'); assert.equal(s.map.block[s.arm0.t], 0);
  s.foes = []; assert.equal(caveCommand(s, 'take'), false, 'not from afar');
  [s.me.x, s.me.y] = middle(s.map, s.arm0.t); assert.equal(caveNear(s), 'take'); assert.match(takeWords(s), /^Take Rusty (Axe|Pike)$/);
  go(s, 5); assert.equal(s.arm, 'sword', 'only by its button');
  assert.ok(caveCommand(s, 'take')); assert.deepEqual([s.arm, s.arm0.kind], [kind, 'sword']); assert.ok(caveSays(DATA, s, { k: 'took' }).includes(C.arms[kind].what));
  assert.ok(caveCommand(s, 'take')); assert.equal(s.arm, 'sword', 'and back');
  const t = tripOf(s); t.arm = kind; assert.equal(resumeTrip(DATA, t).arm0.kind, 'sword', 'never the kind you hold');
  // A better sword (CAVE-15) makes the axe better too.
  const h = hall({ level: 10 }); h.arm = 'axe'; [h.me.x, h.me.y] = middle(h.map, h.chest.t); go(h, 1); assert.equal(weaponOf(h).name, 'Steel Axe'); assert.match(caveSays(DATA, h, { k: 'chest' }), /Steel Axe/);
  for (const sword of [1, 2, 3]) {
    const w = hall(); w.sword = sword; const [a, b, c] = ['sword', 'axe', 'pike'].map(k => weaponOf(w, k));
    assert.ok(b.damage > a.damage && b.everySec > a.everySec && b.arcDeg > a.arcDeg); assert.ok(c.reachPx > a.reachPx + 10 && c.arcDeg < a.arcDeg);
    for (const k of [b, c]) { const r = k.damage / k.everySec / (a.damage / a.everySec); assert.ok(r > 0.95 && r < 1.15, `${k.name}: ${r}`); }
    for (const k of [a, b, c]) assert.equal(FOOT[k.art].frames.length, 8, k.art);
  }
  const p = hall(); p.arm = 'pike'; const far = foe(p, 'skeleton', 160 + 37, 160, { ready: 1e9 }), side = foe(p, 'skeleton', 160, 160 + 38.5, { ready: 1e9 }); go(p, 1);
  assert.ok(far.hp < C.foes.skeleton.hp && side.hp === C.foes.skeleton.hp, 'far ahead, and only ahead');
});

test('CAVE-25 spikes: from level 3, in rows, never by the ladder or under anything; the tips show first; they hurt you and foes on foot, not what flies', () => {
  const T = C.traps; let rows = 0;
  for (let seed = 1; seed <= 40; seed++) for (let level = 1; level <= C.levels; level++) {
    const L = makeLevel(DATA, seed, level), d = steps(L.map, L.up, t => L.map.block[t] !== WALL), at = L.traps.map(o => o.t);
    if (level < T.from || level === C.levels || L.special === 'treasure') assert.equal(at.length, 0); else rows += at.length;
    assert.equal(new Set([...at, L.up, L.chest, ...L.things.map(o => o.t), ...(L.arm ? [L.arm.t] : [])]).size, at.length + 2 + L.things.length + (L.arm ? 1 : 0), `seed ${seed} level ${level}`);
    for (const t of at) assert.ok(L.map.block[t] === 0 && d[t] >= 3);
  }
  assert.ok(rows > 1000);
  const s = hall(), t = tileAt(s.map, 160, 160), o = { t, phase: 0 }; s.traps = [o]; [s.me.x, s.me.y] = middle(s.map, t);
  const seen = []; for (let i = 0; i < Math.round((T.downSec + T.warnSec + T.upSec) * HZ); i++) { go(s, 1); const now = trapNow(s, o); if (now !== seen.at(-1)) seen.push(now); if (now === 'warn' || seen.length === 1) assert.equal(s.me.hp, C.health); }
  assert.deepEqual(seen.slice(0, 3), ['down', 'warn', 'up']); assert.equal(s.me.hp, C.health - T.damage, 'once');
  assert.ok(T.warnSec * DATA.foot.speedPxPerSec > 16 + 5, 'time to step off');
  const hit = kind => { const q = hall(); q.me.swingAt = 1e9; q.god = true; const f = foe(q, kind, ...middle(q.map, 5 * 20 + 5), { hp: 999, phase: 'rest', left: 1e9 }); q.traps = [{ t: 5 * 20 + 5, phase: 0 }]; go(q, Math.round((T.downSec + T.warnSec + T.upSec) * HZ)); return 999 - f.hp; };
  assert.equal(hit('caveCrab'), T.foeDamage); assert.equal(hit('bat'), 0);
});

test('CAVE-26 a cracked wall hides a room: about 1 level in 4, solid until it is broken by a weapon, the gun or a bomb, with a gem and gold inside', () => {
  let n = 0, all = 0;
  for (let seed = 1; seed <= 60; seed++) for (let level = 1; level <= C.levels; level++) {
    const { secret: S, map: { block, w }, up } = makeLevel(DATA, seed, level); all++;
    if (!S) { assert.ok(!block.includes(CRACK)); continue; }
    n++; assert.ok(level < C.levels && block[S.t] === CRACK && block[S.t + w] !== WALL && S.t !== up - w);
    for (const t of S.room) for (const k of [t, t - 1, t + 1, t - w]) assert.ok(block[k] === WALL && k % w > 0 && k % w < w - 1 && k >= w, 'rock all round');
  }
  assert.ok(n / all > 0.17 && n / all < 0.35, `${n / all}`);
  for (const by of ['sword', 'gun', 'bomb']) {
    const s = arrived(s => s.secret && s.map.block[s.secret.t + s.map.w] === 0), { t, room } = s.secret, [x, y] = middle(s.map, t), smashed = s.smashed;
    s.foes = []; s.god = true; s.traps = []; s.shots = 9; s.tried = 99; s.me.x = x; s.me.y = y + 16; s.me.face = -Math.PI / 2;
    if (by !== 'sword') s.me.swingAt = 1e9;
    for (let i = 0; i < HZ * 6 && s.secret; i++) caveStep(s, { ...STILL, fire: by === 'gun', bomb: by === 'bomb' });
    assert.equal(s.secret, null, by); if (by === 'sword') assert.deepEqual([s.smashed, s.way], [smashed, null], 'it doesn\'t count for the way down (CAVE-6)');
    const d = steps(s.map, tileAt(s.map, s.me.x, s.me.y)); for (const k of [t, ...room]) assert.ok(d[k] >= 0 && s.air.block[k] === 0, 'open');
    const got = s.drops.filter(o => room.includes(tileAt(s.map, o.x, o.y))).map(o => o.kind);
    assert.equal(got.filter(k => k === 'gem').length, 1); assert.equal(got.filter(k => k === 'gold').length, 3); assert.equal(got.length, 5);
  }
});

test('CAVE-27 veins: ore sharpens the weapon five times at most, a gem is gold, and both always drop', () => {
  const count = level => { let n = 0; for (let seed = 1; seed <= 60; seed++) n += makeLevel(DATA, seed, level).things.filter(o => C.veins[o.kind]).length; return n / 60; };
  assert.ok(count(2) > 0.8 && count(24) > count(2) + 1.5); assert.equal(count(C.levels), 0);
  for (const kind of ['ore', 'gem']) for (let i = 0; i < 20; i++) {
    const s = hall({ seed: i + 1 }); s.me.x = 170; s.me.face = 0; const o = thing(s, kind, 184, 160); go(s, HZ * 3);
    assert.ok(!s.things.includes(o)); assert.deepEqual(kind === 'ore' ? [s.ore, s.gold] : [s.ore, s.gold], kind === 'ore' ? [1, 0] : [0, s.is.goldEach * C.gemGold]);
  }
  const s = hall(), base = C.swords[0].damage, K = C.sharpen;
  for (const [ore, n] of [[0, 0], [K.ore - 1, 0], [K.ore, 1], [K.ore * K.most, K.most], [999, K.most]]) { s.ore = ore; assert.equal(weaponOf(s).damage, Math.round(base * (1 + n * K.pct / 100))); assert.equal(armWords(s), `Rusty Cutlass${n ? ` +${n}` : ''}`); }
  s.ore = K.ore - 1; s.drops = [{ kind: 'ore', x: 165, y: 160, n: 0, at: -99 }]; go(s, 20); assert.ok(s.ev.some(e => e.k === 'sharper')); assert.match(caveSays(DATA, s, { k: 'sharper' }), /6% harder/);
});

test('CAVE-28 bombs: two to start, five at most; one is put down, shows its ring, then hits foes and rocks all round, never you', () => {
  const s = hall(), B = C.bombs; assert.equal(s.bombs, B.start); s.me.swingAt = 1e9;
  const near = foe(s, 'skeleton', 190, 160, { ready: 1e9, phase: 'rest' }), far = foe(s, 'skeleton', 160 + B.blastPx + 20, 200, { ready: 1e9, phase: 'rest' }), rock = thing(s, 'rock', 136, 160);
  go(s, 1, { ...STILL, bomb: true }); assert.deepEqual([s.bombs, s.lit.length], [B.start - 1, 1]);
  go(s, 5, { ...STILL, bomb: true }); assert.equal(s.lit.length, 1, 'not all at once');
  go(s, Math.round(B.fuseSec * HZ) - 7); assert.equal(near.hp, C.foes.skeleton.hp, 'the fuse burns first');
  go(s, 2); assert.equal(s.lit.length, 0); assert.ok(near.hp < C.foes.skeleton.hp || !s.foes.includes(near)); assert.equal(far.hp, C.foes.skeleton.hp); assert.ok(!s.things.includes(rock)); assert.equal(s.me.hp, C.health);
  s.bombs = 0; s.lit = []; go(s, 60, { ...STILL, bomb: true }); assert.equal(s.lit.length, 0, 'none left');
  s.foes = []; s.bombs = B.most; s.drops = [{ kind: 'bomb', x: 170, y: 160, n: 0, at: -99 }]; go(s, 20); assert.equal(s.drops.length, 1, 'it waits when you have all you can carry'); s.bombs = 1; go(s, 20); assert.equal(s.bombs, 2);
});

test('CAVE-29 food found at full health goes in the bag, three at most, and is eaten by its button when you are hurt', () => {
  const s = hall(), put = kind => { s.drops = [{ kind, x: 170, y: 160, n: 0, at: -99 }]; go(s, 20); return s.drops.length; };
  for (const [i, kind] of ['meat', 'bread', 'meat'].entries()) { assert.equal(put(kind), 0); assert.equal(s.food, i + 1); }
  assert.equal(put('bread'), 1, 'the bag is full'); assert.equal(put('pack'), 1, 'a health pack is not food'); s.drops = [];
  assert.ok(!canEat(s)); go(s, 1, { ...STILL, eat: true }); assert.equal(s.food, 3, 'not at full health');
  s.me.hp = 20; assert.ok(canEat(s)); go(s, 1, { ...STILL, eat: true }); assert.deepEqual([s.food, s.me.hp], [2, 20 + C.heals.meat]);
  assert.equal(put('meat'), 0); assert.deepEqual([s.food, s.me.hp], [2, 20 + 2 * C.heals.meat], 'hurt: it heals at once');
  s.food = 0; go(s, 1, { ...STILL, eat: true }); assert.equal(s.me.hp, 20 + 2 * C.heals.meat);
  for (const k of ['spikes', 'crack', 'caveOre', 'caveGem', 'ore', 'gem', 'bread', 'bomb']) assert.ok(FOOT[k], k);
});

test('CAVE-15 three swords: every trip starts with the rusty one, and the others wait in the first chest on their level or below', () => {
  assert.deepEqual(C.swords.map(w => w.level), [1, 10, 20]);
  const opened = (level, sword) => { const s = hall({ level }); s.sword = sword; [s.me.x, s.me.y] = middle(s.map, s.chest.t); go(s, 1); return s; };
  assert.equal(createCave(DATA, { seed: 9 }).sword, 1);
  assert.notEqual(opened(9, 1).chest.prize, 'sword');
  for (const [level, had, has] of [[10, 1, 2], [13, 1, 2], [20, 2, 3], [22, 1, 3]]) {
    const s = opened(level, had);
    assert.deepEqual([s.chest.prize, s.sword], ['sword', has], `level ${level}`);
    assert.equal(caveSays(DATA, s, { k: 'chest' }), `You found the ${C.swords[has - 1].name}!`);
  }
  assert.notEqual(opened(11, 2).chest.prize, 'sword', 'only once');
  for (let i = 1; i < C.swords.length; i++) assert.ok(C.swords[i].damage > C.swords[i - 1].damage && C.swords[i].reachPx > C.swords[i - 1].reachPx);
  const looks = C.swords.map(w => FOOT[w.art]);
  for (const a of looks) assert.equal(a.frames.length, 8, 'drawn pointing eight ways');
  assert.equal(new Set(looks.map(a => JSON.stringify(a.frames[0]))).size, 3, 'each looks different');
});

test('CAVE-16 gear helps for the rest of the trip, stops at its most, and is listed', () => {
  const walked = n => { const s = hall(); s.gear.boots = n; const x = s.me.x; go(s, 30, { mx: 1, my: 0 }); return s.me.x - x; };
  assert.ok(Math.abs(walked(2) / walked(0) - (1 + 2 * C.gear.boots.pct / 100)) < 0.01);
  const hurt = n => { const s = hall(); s.gear.coat = n; foe(s, 'skeleton', 160, 160, { ready: 1e9 }); go(s, 1); return C.health - s.me.hp; };
  const touch = C.foes.skeleton.touch;
  assert.deepEqual([hurt(0), hurt(3)], [touch, Math.max(1, Math.round(touch * (1 - 3 * C.gear.coat.pct / 100)))]);
  const p = hall(); p.gear.pouch = 2; p.shots = C.shotsMax; assert.equal(shotsMost(p), C.shotsMax + 2 * C.gear.pouch.shots);
  p.drops = [{ kind: 'powder', x: 165, y: 160, n: 1, at: -99 }]; go(p, 20); assert.equal(p.shots, C.shotsMax + C.powderShots);
  const dropped = n => { let k = 0; const q = hall(); q.gear.charm = n; for (let i = 0; i < 900; i++) { q.drops = []; q.foes = []; q.me.swingAt = -99; foe(q, 'caveCrab', 175, 160, { hp: 1, ready: 1e9 }); go(q, 1); k += q.drops.length; } return k; };
  assert.ok(dropped(3) > dropped(0) * 1.1);
  const q = hall(); q.gear.charm = 3; let none = 0; for (let i = 0; i < 400; i++) { q.drops = []; q.foes = []; q.me.swingAt = -99; foe(q, 'snake', 175, 160, { hp: 1, ready: 1e9 }); go(q, 1); none += !q.drops.length; } assert.ok(none > 20, 'never every foe, even a snake');
  for (let seed = 1; seed <= 40; seed++) { // all gear at its most: only health is left
    const s = hall({ seed }); for (const k in C.gear) s.gear[k] = C.gear[k].most;
    [s.me.x, s.me.y] = middle(s.map, s.chest.t); go(s, 1); assert.equal(s.chest.prize, 'health');
  }
  assert.equal(gearWords(DATA, { boots: 2, coat: 0, pouch: 1, charm: 0 }), 'Boots 2 · Powder pouch 1');
  const r = createCave(DATA, {}); r.gear.coat = 1; assert.match(caveResultWords(DATA, { ...caveResults(r), ending: 'dead' }).count, /Rusty Cutlass · Coat 1$/);
});

test('CAVE-17 each place has its special levels: infested, dark, and now and then a treasure room; never its first level, nor the bottom', () => {
  const rooms = [];
  for (let seed = 1; seed <= 200; seed++) for (let place = 0; place < C.levels / C.bandLevels; place++) {
    const kinds = Array.from({ length: C.bandLevels }, (_, i) => specialOf(C, seed, place * C.bandLevels + i + 1));
    assert.equal(kinds[0], ''); assert.deepEqual(['infested', 'dark'].map(k => kinds.filter(x => x === k).length), [1, 1]);
    rooms.push(kinds.filter(k => k === 'treasure').length);
  }
  assert.equal(Math.max(...rooms), 1); const n = rooms.reduce((a, b) => a + b) / rooms.length * 100; assert.ok(Math.abs(n - C.special.treasure.pct) < 6, `${n}`);
  for (let seed = 1; seed <= 200; seed++) assert.equal(specialOf(C, seed, C.levels), '');
  const at = kind => { for (let seed = 1; ; seed++) for (let l = 2; l < 10; l++) if (specialOf(C, seed, l) === kind) return createCave(DATA, { seed, level: l }); };
  const room = at('treasure'), full = at('infested');
  assert.equal(room.foes.length, 0); assert.ok(room.things.length > levelNumbers(C, room.level).smash);
  assert.ok(full.foes.length > levelNumbers(C, full.level).foeCount);
  assert.match(levelWords(DATA, full), / to beat$/); assert.equal(levelWords(DATA, room), `Level ${room.level} of 25`);
  for (const s of [room, full, at('dark')]) for (const k of ['arrive', 'fell']) assert.ok(caveSays(DATA, s, { k, n: 2 }).includes(C.special[s.special].say));
  // Infested: smashing uncovers nothing, and the last foe always does, whatever is left to smash.
  const s = hall(); s.special = 'infested'; s.tried = 99; foe(s, 'skeleton', 40, 260, { awake: false }); s.map.block[16 * 20 + 2] = 0;
  s.me.x = 170; for (let i = 0; i < 30; i++) { thing(s, 'pot', 176, 160); s.me.face = 0; s.me.swingAt = -99; go(s, 1); s.foes[0].awake = false; }
  assert.ok(s.smashed >= 30 && !s.way); thing(s, 'pot', 40, 40);
  s.foes[0].hp = 1; Object.assign(s.foes[0], { x: 175, y: 160 }); s.me.swingAt = -99; go(s, 1); assert.ok(s.way, 'the last foe');
  // Twice the gold in the dark.
  const d = hall(); d.special = 'dark'; d.me.x = 170; for (let i = 0; i < 40 && !d.drops.some(o => o.kind === 'gold'); i++) { thing(d, 'pot', 176, 160); d.me.swingAt = -99; d.me.face = 0; go(d, 1); }
  assert.equal(d.drops.find(o => o.kind === 'gold').n, d.is.goldEach * 2);
});

test('CAVE-18 each place has a foe of its own: bats fly over rocks, ghosts drift through walls, puffcaps and golems burst in a ring, fire slimes leave fire', () => {
  const own = C.bands.map(b => Object.keys(b.foeMix)); for (const [i, k] of ['bat', 'puffcap', 'ghost', 'golem', 'fireSlime'].entries()) assert.ok(own[i].includes(k));
  const wallAt = (s, v) => { for (let y = 1; y < 19; y++) { s.map.block[y * 20 + 12] = v; s.air.block[y * 20 + 12] = v === WALL ? WALL : 0; } };
  const cross = (kind, v) => { const s = hall(); s.air = { ...s.map, block: s.map.block.slice() }; s.haze = { ...s.map, block: s.map.block.slice() }; wallAt(s, v); s.god = true; const f = foe(s, kind, 230, 160, { left: 99999, ready: 1e9 }); s.data = { ...DATA, cave: { ...C, swords: C.swords.map(w => ({ ...w, damage: 0 })) } }; let least = 999; for (let i = 0; i < 400; i++) { go(s, 1); least = Math.min(least, f.x); } return least; };
  assert.ok(cross('bat', THING) < 192, 'over rocks'); assert.ok(cross('bat', WALL) > 200, 'not through a wall');
  assert.ok(cross('ghost', WALL) < 192, 'through a wall'); assert.ok(cross('skeleton', WALL) > 200);
  for (const kind of ['puffcap', 'golem']) {
    const B = C.foes[kind].burst, hit = dist => { const s = hall(); s.me.swingAt = 1e9; const f = foe(s, kind, 160 + 25, 160, { ready: 0 }); go(s, 1); assert.equal(f.phase, 'warn'); assert.equal(s.me.hp, C.health, 'it shows first'); s.me.x = f.x - dist; go(s, Math.round(B.warnSec * HZ)); return C.health - s.me.hp; };
    assert.equal(hit(25), B.damage, kind); assert.equal(hit(B.radiusPx + 8), 0, 'outside the ring');
    const s = hall(), f = foe(s, kind, 180, 160, { ready: 1e9, phase: 'go', awake: true }), x = f.x; go(s, 1); assert.ok(f.x <= x, 'too heavy to push');
  }
  const s = hall(); s.me.swingAt = 1e9; foe(s, 'fireSlime', 220, 160, { left: 1, ready: 1e9 }); go(s, 1); assert.equal(s.flames.length, 1);
  [s.me.x, s.me.y] = [220, 160]; s.foes.length = 0; go(s, 1); assert.equal(s.me.hp, C.health - C.foes.fireSlime.flame.damage);
  go(s, Math.round(C.foes.fireSlime.flame.sec * HZ)); assert.equal(s.flames.length, 0, 'it burns out');
  // Asleep, nothing is nudged into a wall, where it would never wake.
  const g = hall(); g.haze = { ...g.map, block: new Uint8Array(400) }; const a = foe(g, 'ghost', 22.5, 100, { awake: false }), b = foe(g, 'ghost', 24, 100, { awake: false }); go(g, 60);
  for (const o of [a, b]) assert.ok(!blocked(g.map, o.x, o.y));
  for (const k of ['bat', 'puffcap', 'ghost', 'golem', 'fireSlime', 'flame']) assert.ok(FOOT[k].frames.length >= 2, k);
});

test('CAVE-19 the slam can be walked out of from anywhere in its hall, back to the wall too, with time to see it', () => {
  for (const off of [6, 11]) { const w = slamToSpare(DATA, { every: 32, off }); assert.ok(w.spare >= 0.3, JSON.stringify(w)); }
  // Shut in against a wall by it, you get one of the other two.
  const slams = x => { const s = hall({ level: C.levels }), F = C.foes[C.boss]; s.god = true; s.me.swingAt = 1e9; const b = foe(s, C.boss, x + 20, 160, { hp: 1000, most: 1000, called: 9, move: '', again: false }); let n = 0;
    for (let i = 0; i < 300; i++) { [s.me.x, s.me.y] = [x, 160]; Object.assign(b, { x: x + 20, y: 160, phase: 'go', left: 1, move: '', again: false }); go(s, 1); n += b.phase === 'warn' && b.move === 'slam'; } return n; };
  assert.equal(slams(16 + 6), 0); assert.ok(slams(160) > 50);
});

test('CAVE-19 the boss sleeps clear of rocks and walls, and wakes as you come near', () => {
  const F = C.foes[C.boss], seeds = [31676, 364274, 1132417, ...Array.from({ length: 400 }, (_, i) => i * 101 + 1)];
  for (const seed of seeds) {
    const s = createCave(DATA, { seed, level: C.levels }), b = bossOf(s), d = steps(s.map, tileAt(s.map, b.x, b.y));
    for (const o of s.things) { const [x, y] = middle(s.map, o.t); assert.ok(Math.max(Math.abs(x - b.x), Math.abs(y - b.y)) >= F.radiusPx + 8, `seed ${seed}: clear of things`); }
    const t = d.indexOf(C.wakeTiles - 1); assert.ok(t >= 0, `seed ${seed}`); s.god = true; [s.me.x, s.me.y] = middle(s.map, t); go(s, 30); assert.ok(b.awake, `seed ${seed}: awake`);
  }
});

test('CAVE-19 Cinderbones guards the treasure: a round hall, a locked chest, three moves that show first, help at two marks, and the chest when it is beaten', () => {
  const F = C.foes[C.boss], wide = r => ({ x: 0, y: 0, r });
  for (let seed = 1; seed <= 40; seed++) {
    const s = createCave(DATA, { seed, level: C.levels }), b = bossOf(s), [cx, cy] = middle(s.map, s.chest.t);
    assert.equal(s.layout, 'lair'); assert.ok(b && !b.awake && Math.hypot(b.x - cx, b.y - cy) < 40, 'asleep by the chest');
    const o = { ...wide(F.radiusPx), x: b.x, y: b.y }; assert.ok(moveBody(s.air, o, 1, 0) || moveBody(s.air, o, -1, 0), 'with room to move');
  }
  assert.ok(!C.layouts.includes('lair')); assert.equal(bossOf(createCave(DATA, { level: C.levels - 1 })), null);
  const arena = more => { const s = hall({ level: C.levels }); s.air = { ...s.map, block: s.map.block.slice() }; s.god = true; s.me.swingAt = 1e9; const b = foe(s, C.boss, 220, 160, { hp: 1000, most: 1000, called: 9, move: '', again: false, left: 1, ...more }); return [s, b]; };
  // The chest stays shut.
  const [k, kb] = arena({ awake: false, x: 40, y: 40 }); k.field = null; [k.me.x, k.me.y] = middle(k.map, k.chest.t); go(k, 1);
  assert.ok(!k.chest.open && k.ev.some(e => e.k === 'locked')); assert.match(caveSays(DATA, k, { k: 'locked' }), /Beat Cinderbones first/);
  // Its moves, each shown first, never one three times running.
  const [s, b] = arena(), seen = [];
  for (let i = 0, was = ''; i < 60 * 200; i++) { go(s, 1); if (b.phase === 'warn' && was !== 'warn') seen.push(b.move); if (b.phase === 'charge' || (was === 'warn' && b.phase === 'go')) assert.ok(was === 'warn' || was === 'charge'); was = b.phase; s.drops = []; }
  assert.deepEqual([...new Set(seen)].sort(), ['charge', 'slam', 'throws']);
  for (let i = 2; i < seen.length; i++) assert.ok(!(seen[i] === seen[i - 1] && seen[i] === seen[i - 2]), 'three times running');
  // The slam: out of the ring is safe; the charge: to its side is safe, and it is dazed after; the bones: more when angry.
  const strike = (move, x, y, more) => { const [q, f] = arena({ phase: 'warn', move, left: 1, dx: -1, dy: 0, ...more }); q.god = false; [q.me.x, q.me.y] = [x, y]; f.ready = 1e9; go(q, 1); return [q, f]; };
  assert.ok(strike('slam', 200, 160)[0].me.hp < C.health); const [safe] = strike('slam', 220 - F.slam.radiusPx - 8, 160); assert.equal(safe.me.hp, C.health); assert.ok(safe.flames.length > 0, 'fire on the floor');
  const [c, cf] = strike('charge', 160, 160); let dazed = 0; for (let i = 0; i < 200; i++) { go(c, 1); dazed += cf.phase === 'dazed'; } assert.ok(c.me.hp < C.health && dazed >= F.charge.dazedSec * HZ - 2, `${dazed}`);
  const [d] = strike('charge', 160, 200); go(d, Math.round(F.charge.sec * HZ)); assert.equal(d.me.hp, C.health, 'step aside');
  assert.equal(strike('throws', 160, 160)[0].balls.length, F.throws.count); assert.equal(strike('throws', 160, 160, { hp: 100 })[0].balls.length, F.throws.angryCount);
  // It crushes what is in its way, takes half from a gun, and calls for help at two marks.
  const [h, hf] = arena({ called: 0, left: 9999 }); thing(h, 'rock', 200, 160); go(h, 60); assert.equal(h.things.length, 0);
  hf.hp = 660; go(h, 1); assert.equal(h.foes.filter(f => f.called === true).length, F.calls.count); hf.hp = 320; go(h, 1); go(h, 5); assert.equal(h.foes.filter(f => f.called === true).length, F.calls.count * 2);
  const [g, gf] = arena({ left: 9999 }); g.me.face = 0; caveStep(g, { mx: 0, my: 0, fire: true }); go(g, 30); assert.equal(gf.hp, 1000 - Math.round(Math.round(C.guns.swivel.damage * g.is.foeHp) * F.gunPct / 100));
  // Beaten: its help goes, the chest opens, and the results say so.
  h.me.swingAt = -99; hf.hp = 1; hf.x = h.me.x + 20; hf.y = h.me.y; h.foes = [hf, ...h.foes.filter(f => f !== hf).map(f => ({ ...f, x: 40, y: 40 }))]; go(h, 1);
  assert.ok(h.bossBeaten && !bossOf(h) && !h.foes.some(f => f.called)); [h.me.x, h.me.y] = middle(h.map, h.chest.t); go(h, 1); assert.ok(h.treasure);
  assert.match(caveResultWords(DATA, { ...caveResults(h), ending: 'out' }).count, /Cinderbones beaten/);
  for (const k of ['boss', 'calls', 'bossBeaten']) assert.match(caveSays(DATA, h, { k }), /Cinderbones/);
  assert.equal(FOOT.cinderbones.frames.length, 6);
});

test('CAVE-30 a boss for every place: its own hall, moves, picture and name, and it guards the way down and the chest', () => {
  assert.deepEqual(Object.keys(C.bosses).map(Number), C.bands.map((_, i) => (i + 1) * C.bandLevels)); assert.equal(C.bosses[C.levels], C.boss); assert.equal(new Set(Object.values(C.bosses)).size, 5);
  for (const [l, kind] of Object.entries(C.bosses)) {
    const level = +l, F = C.foes[kind], s = createCave(DATA, { seed: 3, level }), b = bossOf(s);
    assert.ok(b.kind === kind && !b.awake && s.layout === 'lair' && !s.special && !s.traps.length); assert.equal(FOOT[kind].frames.length, 6);
    for (const k of ['arrive', 'fell']) if (level < C.levels) assert.ok(caveSays(DATA, s, { k, n: 2 }).includes(`${F.name} guards the way down`));
    for (const look of [F.throws?.look, F.slam?.look]) if (look) assert.ok(FOOT[look], look);
    if (level === C.levels) continue;
    // Nothing else uncovers the way, and a hole never passes a boss.
    s.god = true; s.me.swingAt = 1e9; s.tried = 99; s.foes = [b]; s.lit = s.things.map(o => { const [x, y] = middle(s.map, o.t); return { x, y, left: 1, blast: 9, damage: 9999 }; }); go(s, 1); assert.ok(!s.way && !s.things.length, 'everything smashed, no way yet');
    [s.me.x, s.me.y] = middle(s.map, s.chest.t); go(s, 1); assert.ok(!s.chest.open && s.ev.some(e => e.k === 'locked'));
    b.hp = 1; s.lit = [{ x: b.x, y: b.y, left: 1, blast: 20, damage: 99 }]; go(s, 1);
    assert.ok(!bossOf(s) && s.way && !s.bossBeaten && s.bosses === 1 && s.drops.filter(o => o.kind === 'meat').length + s.food >= 1); [s.me.x, s.me.y] = middle(s.map, s.chest.t); s.me.x += 1; go(s, 2); assert.ok(s.chest.open);
    assert.match(caveResultWords(DATA, { ...caveResults(s), ending: 'out' }).count, /1 boss beaten/);
  }
  const falls = new Set(); // from every level, however lucky
  for (let level = 1; level < C.levels; level++) if (!C.bosses[level]) for (let seed = 1; seed <= 60; seed++) { const s = createCave(DATA, { seed, level }), next = Object.keys(C.bosses).map(Number).find(l => l > level); s.traps = []; s.tried = 99; s.special = ''; s.foes = []; s.me.swingAt = 1e9; const [x, y] = middle(s.map, s.up); foe(s, 'bat', x, y, { hp: 1 }); s.lit = [{ x, y, left: 1, blast: 10, damage: 99 }]; go(s, 1); assert.ok(level + (s.way.falls || 1) <= next, `${level} + ${s.way.falls}`); falls.add(s.way.falls); }
  assert.deepEqual([...falls].sort(), [0, 2, 3]);
});

test('CAVE-30 each boss has only its own moves, shown first; one that throws all round leaves gaps to stand in, on the lines it showed', () => {
  for (const kind of Object.values(C.bosses)) {
    const F = C.foes[kind], s = hall({ level: 12 }); s.air = { ...s.map, block: s.map.block.slice() }; s.god = true; s.me.swingAt = 1e9;
    const b = foe(s, kind, 220, 160, { hp: 1000, most: 1000, called: 9, move: '', again: false, left: 1 }), seen = new Set(); let was = '';
    for (let i = 0; i < 60 * 90; i++) { go(s, 1); if (b.phase === 'warn') seen.add(b.move); if (b.phase === 'charge') assert.ok(was === 'warn' || was === 'charge'); was = b.phase; s.balls = []; s.drops = []; }
    assert.deepEqual([...seen].sort(), ['charge', 'slam', 'throws'].filter(k => F[k]), kind);
    if (F.throws?.spreadDeg !== 360) continue;
    for (const hp of [1000, 100]) {
      Object.assign(b, { x: 160, y: 160, dx: 1, dy: 0, hp, phase: 'warn', move: 'throws', left: 1 }); s.me.x = 40; const lines = throwLines(b, F); s.balls = []; go(s, 1);
      assert.equal(lines.length, hp === 1000 ? F.throws.count : F.throws.angryCount); assert.deepEqual(s.balls.map(o => Math.atan2(o.vy, o.vx).toFixed(4)), lines.map(a => Math.atan2(Math.sin(a), Math.cos(a)).toFixed(4)));
      const near = F.radiusPx + 20; assert.ok(near * Math.sin(Math.PI / lines.length) > s.me.r + F.throws.radiusPx, `${kind}: room between two of ${lines.length}`);
    }
  }
});

test('CAVE-30 every slam can be walked out of, in every hall', () => {
  for (const level of [5, 10, 20]) { const w = slamToSpare(DATA, { every: 32, off: 11, level }); assert.ok(w.spare >= 0.25, `${level} ${JSON.stringify(w)}`); }
});

test('CAVE-31 the trader: at most one in a place, never on the first level nor a boss\'s, with three different wares that cost gold and do what they say', () => {
  const kinds = new Set(); let had = 0;
  for (let seed = 1; seed <= 120; seed++) for (let place = 0; place < 5; place++) {
    const at = [1, 2, 3, 4, 5].map(i => place * 5 + i).filter(l => spotOf(C, seed, l, k => specialOf(C, seed, k)) === 'trader'); assert.ok(at.length <= 1 && at.every(l => l >= 2 && !C.bosses[l])); had += at.length;
    if (!at.length || place * 5 + seed > 40) continue;
    const s = createCave(DATA, { seed, level: at[0] }), again = createCave(DATA, { seed, level: at[0] }); assert.deepEqual(s.spot, again.spot); assert.equal(s.spot.kind, 'trader');
    assert.equal(new Set(s.spot.wares.map(w => w.kind)).size, 3); for (const w of s.spot.wares) { kinds.add(w.kind); assert.equal(w.price, C.wares[w.kind].price * levelNumbers(C, at[0]).goldEach); }
  }
  assert.ok(had > 600 * 0.55 && had < 600 * 0.75); assert.equal(kinds.size, 5);
  const shop = wares => { const s = hall(); s.spot = { kind: 'trader', t: tileAt(s.map, 170, 160), met: false, wares: wares.map(w => ({ price: 10, sold: false, ...w })) }; return s; };
  const s = shop([{ kind: 'bomb' }, { kind: 'food' }, { kind: 'whetstone' }, { kind: 'powder' }, { kind: 'gear', gear: 'pouch' }]), was = s.shots = 2;
  assert.equal(caveNear(s), 'trader'); assert.equal(caveCommand(s, 'buy', 0), false, 'no gold'); assert.equal(whyNot(s, s.spot.wares[0]), 'gold');
  s.gold = 45; for (const i of [0, 1, 2, 3]) assert.ok(caveCommand(s, 'buy', i)); assert.equal(caveCommand(s, 'buy', 4), false); assert.equal(caveCommand(s, 'buy', 9), false);
  assert.deepEqual([s.gold, s.bombs, s.food, s.ore, s.shots > was, s.gear.pouch], [5, C.bombs.start + 1, 1, C.sharpen.ore, true, 0]); assert.equal(s.shots, shotsMost(s));
  s.gold = 100; assert.equal(caveCommand(s, 'buy', 0), false, 'sold'); assert.ok(caveCommand(s, 'buy', 4)); assert.equal(s.gear.pouch, 1);
  const full = shop([{ kind: 'bomb' }, { kind: 'food' }, { kind: 'powder' }, { kind: 'whetstone' }, { kind: 'gear', gear: 'boots' }]); Object.assign(full, { gold: 999, bombs: C.bombs.most, food: C.food.most, ore: 99, shots: 99 }); full.gear.boots = C.gear.boots.most;
  for (let i = 0; i < 5; i++) { assert.equal(caveCommand(full, 'buy', i), false); assert.equal(dealWords(DATA, full).buttons[i].price, 'You have enough'); } assert.equal(full.gold, 999);
  full.me.x = 60; assert.equal(caveNear(full), null); assert.equal(caveCommand(full, 'buy', 0), false, 'too far away');
  assert.match(dealWords(DATA, s).text, /90 gold/); assert.equal(dealWords(DATA, s).buttons[0].price, 'Sold');
});

test('CAVE-32 old shrines: at most one in a place, a deal to take or leave, and it ends with the level', () => {
  const where = new Map(); for (let seed = 1; seed <= 200; seed++) for (let l = 1; l <= C.levels; l++) if (spotOf(C, seed, l, k => specialOf(C, seed, k)) === 'shrine') { assert.ok(!C.bosses[l] && !specialOf(C, seed, l)); const p = `${seed} ${Math.ceil(l / 5)}`; assert.ok(!where.has(p)); where.set(p, l); }
  assert.ok(where.size > 1000 * 0.45 && where.size < 1000 * 0.65, `${where.size} of 1000 places`);
  const at = deal => { const s = hall({ level: 7 }); s.spot = { kind: 'shrine', t: tileAt(s.map, 170, 160), met: false, deal }; return s; };
  const left = at('greed'), before = JSON.stringify(left.is); assert.equal(caveNear(left), 'shrine'); go(left, 5); assert.deepEqual([JSON.stringify(left.is), left.deal], [before, ''], 'nothing until you take it');
  const g = at('greed'), hurt = g.is.foeHurt; assert.ok(caveCommand(g, 'deal')); assert.equal(g.is.foeHurt, hurt * C.deals.greed.hurtTimes); assert.equal(caveNear(g), null, 'once'); assert.equal(caveCommand(g, 'deal'), false);
  const pot = s => { s.drops = []; for (let i = 0; i < 300; i++) { const o = thing(s, 'pot', 60, 60); s.lit.push({ x: 60, y: 60, left: 1, blast: 12, damage: 999 }); go(s, 1); } return Math.max(...s.drops.filter(o => o.kind === 'gold').map(o => o.n)); }; assert.equal(pot(g), pot(at('greed')) * C.deals.greed.goldTimes);
  g.way = { t: tileAt(g.map, g.me.x, g.me.y), falls: 0 }; g.spot = null; assert.ok(caveCommand(g, 'down')); assert.deepEqual([g.deal, g.is.foeHurt], ['', levelNumbers(C, 8).foeHurt], 'the next level is as ever');
  const f = at('fury'), dmg = weaponOf(f).damage; caveCommand(f, 'deal'); assert.equal(weaponOf(f).damage, Math.round(dmg * C.deals.fury.bladeTimes)); const shots = f.shots; go(f, 60, { mx: 0, my: 0, fire: true }); assert.equal(f.shots, shots, 'the gun stays quiet');
  const p = at('path'); caveCommand(p, 'deal'); assert.ok(p.way && p.me.hp === Math.round(p.me.maxHp * 0.75) && p.mode === 'walk'); const open = at('path'); open.way = { t: 45, falls: 0 }; assert.ok(!dealOpen(open) && !caveCommand(open, 'deal') && !dealWords(DATA, open).buttons.length);
  p.me.hp = 1; assert.ok(p.me.hp > 0); for (const k of Object.keys(C.deals)) { assert.equal(dealWords(DATA, at(k)).buttons.length, 1); assert.ok(caveSays(DATA, at(k), { k: 'deal', kind: k })); }
});

test('CAVE-33 a chest that bites: it looks like a chest until you are close, nothing gives it away, it always pays, and it never hides the way down', () => {
  const at = () => { const s = hall({ level: 7 }), f = foe(s, 'mimic', 220, 160, { awake: false, phase: 'go' }); return [s, f]; };
  const [s, f] = at(); go(s, 120, { mx: 0, my: 0, fire: true }); assert.ok(hidden(s, f) && !f.awake, 'a few steps away it sleeps on'); assert.equal(f.hp, C.foes.mimic.hp, 'the gun does not aim at it');
  s.me.x = 220 - C.mimic.wakePx - 3; go(s, 60); assert.ok(!f.awake && s.me.swingAt < 0, 'nor does the sword'); s.me.x = 220 - C.mimic.wakePx + 1; s.me.hp = 60; s.me.swingAt = 1e9; go(s, 1); assert.ok(f.awake && s.ev.some(e => e.k === 'bites')); assert.equal(s.me.hp, 60);
  go(s, Math.round(HZ * 0.25), { mx: 1, my: 0 }); go(s, 30, { mx: -1, my: 0 }); assert.equal(s.me.hp, 60, 'a moment to step back, even after walking on for a quarter of a second'); const [q0, m0] = at(); Object.assign(q0.me, { x: 214, swingAt: 1e9 }); go(q0, 60); assert.ok(m0.awake && q0.me.hp < 60, 'but not for long');
  let paid = 0; for (let i = 0; i < 200; i++) { const [q, m] = at(); q.loot.s = i * 977; m.hp = 1; q.lit = [{ x: 220, y: 160, left: 1, blast: 9, damage: 99 }]; go(q, 1); paid += q.drops.some(o => o.kind === 'gem'); } assert.ok(paid > 165);
  const [w] = at(); const bat = foe(w, 'bat', 100, 100, { hp: 1 }); w.me.swingAt = 1e9; w.lit = [{ x: 100, y: 100, left: 1, blast: 9, damage: 99 }]; go(w, 1); assert.ok(!w.foes.includes(bat) && w.way, 'the last foe you can see always uncovers it');
  const [z] = at(); foe(z, 'slimelet', 100, 100, { hp: 1 }); z.tried = 99; z.me.swingAt = 1e9; z.lit = [{ x: 100, y: 100, left: 1, blast: 9, damage: 99 }]; go(z, 1); assert.ok(z.way, 'a last slimelet too');
  const [v, vm] = at(); v.me.x = 220 - 19; foe(v, 'skeleton', 216, 170, { hp: 999, ready: 1e9, left: 9999 }); v.field = null; const hp = vm.hp; swingOnce(v); assert.equal(vm.hp, hp, 'a sweep at something else passes it by'); const at0 = vm.x; vm.x = at0; foe(v, 'golem', vm.x + 3, vm.y, { ready: 1e9 }); go(v, 5); assert.deepEqual([vm.x, vm.awake], [at0, false], 'and nothing pushes it');
  for (let seed = 1; seed <= 300; seed++) for (let l = 1; l <= C.levels; l++) { const sp = specialOf(C, seed, l); if (mimicOn(C, seed, l, sp)) assert.ok(l >= C.mimic.from && sp !== 'treasure' && sp !== 'infested'); }
  assert.equal(FOOT.mimic.frames.length, 4); assert.equal(FOOT.trader.frames.length, 2); assert.equal(FOOT.shrine.frames.length, 2);
});

test('CAVE-34 a monkey takes some of your gold and runs; catch it and it pays double, or it gets away with it', () => {
  const T = C.thief, at = (gold, more) => { const s = hall({ level: 7 }); s.gold = gold; s.me.swingAt = 1e9; s.bird.ready = 1e9; return [s, foe(s, 'monkey', 166, 160, more)]; };
  const [s, f] = at(100); go(s, 1); assert.deepEqual([s.gold, f.loot, s.me.hp], [75, 25, C.health], 'gold, never health'); assert.match(caveSays(DATA, s, { k: 'stole', n: 25 }), /took 25 gold/);
  go(s, HZ * 2); assert.ok(Math.hypot(f.x - s.me.x, f.y - s.me.y) > 60, 'it runs'); assert.equal(s.gold, 75, 'once only');
  f.hp = 1; s.lit = [{ x: f.x, y: f.y, left: 1, blast: 9, damage: 99 }]; go(s, 1); const paid = s.drops.filter(o => o.kind === 'gold').reduce((n, o) => n + o.n, 0); assert.ok(paid >= 50 && paid < 50 + T.coins + goldMost(s), `${paid}`);
  const [g, h] = at(100); s.things = []; go(g, 1); go(g, T.runSec * HZ); assert.ok(!g.foes.includes(h) && g.gold === 75 && g.ev.some(e => e.k === 'gone') && g.way && !g.beaten, 'gone, and the last one gone still uncovers the way');
  const [r] = at(1e5); go(r, 1); assert.equal(r.gold, 1e5 - T.most * r.is.goldEach, 'never more than so much'); const [n, nf] = at(0); go(n, 1); assert.deepEqual([n.gold, nf.loot], [0, 0]); assert.ok(caveSays(DATA, n, { k: 'stole', n: 0 }));
  assert.ok(DATA.foot.speedPxPerSec > T.runPxPerSec, 'you can catch it'); const [k, kf] = at(100); k.me.swingAt = -99; go(k, 1); for (let i = 0; i < HZ * T.runSec && k.foes.includes(kf); i++) { const [mx, my] = [kf.x - k.me.x, kf.y - k.me.y]; go(k, 1, { mx, my }); } assert.equal(k.beaten, 1, 'by running after it');
  let had = 0, all = 0; for (let seed = 1; seed <= 300; seed++) for (let l = 1; l <= C.levels; l++) { const sp = specialOf(C, seed, l), is = thiefOn(C, seed, l, sp); if (is) assert.ok(l >= T.from && !C.bosses[l] && sp !== 'treasure' && sp !== 'infested'); if (l > 1 && !C.bosses[l]) { all++; had += is; } } assert.ok(had / all > 0.1 && had / all < 0.2, `${had / all}`);
  let there = 0; for (let seed = 1; seed <= 25; seed++) for (let level = 1; level <= C.levels; level++) { const z = createCave(DATA, { seed, level }), m = z.foes.filter(o => o.kind === 'monkey'); if (!thiefOn(C, seed, level, z.special)) { assert.equal(m.length, 0); continue; } assert.ok(m.length === 1 && !blocked(z.map, m[0].x, m[0].y), `seed ${seed} level ${level}`); there++; } assert.ok(there > 40, `${there} really there`);
  assert.equal(FOOT.monkey.frames.length, 5);
});

test('CAVE-35 the parrot brings what lies near, one thing at a time, over walls too, but only what is any use, and it lights up the dark', () => {
  const s = hall(), put = (kind, x, y, n = 0) => { const o = { kind, x, y, n, at: -999 }; s.drops.push(o); return o; };
  s.map.block.fill(WALL, 5 * 20 + 1, 5 * 20 + 19); s.air = s.map; const gem = put('gem', 160, 72, 9), far = put('gold', 40, 300, 5), meat = put('meat', 220, 160), other = put('gold', 220, 170, 3); s.food = C.food.most;
  let most = 0; for (let i = 0; i < HZ * 6; i++) { const was = [gem, other].map(o => o.x + o.y); go(s, 1); most = Math.max(most, [gem, other].filter((o, k) => o.x + o.y !== was[k] && Math.hypot(o.x - 160, o.y - 160) > C.pickupPx).length); }
  assert.equal(s.gold, 12); assert.equal(most, 1); assert.ok(s.drops.includes(far) && far.x === 40, 'too far away'); assert.ok(s.drops.includes(meat) && meat.x === 220, 'full, and the bag is too');
  s.me.hp = 10; go(s, HZ * 3); assert.ok(!s.drops.includes(meat) && s.me.hp > 10);
  const z = createCave(DATA, { seed: 9 }); assert.ok(Math.hypot(z.bird.x - z.me.x, z.bird.y - z.me.y) < 20); assert.deepEqual(sightPx(DATA, 'dark'), [54, 104]); assert.equal(sightPx(DATA, ''), null); assert.match(readFileSync(new URL('../../web/js/cave-render.js', import.meta.url), 'utf8'), /dark = sightPx\(data, s\.special\)/, 'and that is what is drawn');
  const t = hall(); t.drops.push({ kind: 'gold', x: 230, y: 160, n: 1, at: t.tick }); go(t, Math.round(C.parrot.waitSec * HZ) - 2); assert.equal(t.bird.drop, null, 'it lets a thing land first');
  const q = hall(); for (const x of [230, 90]) q.drops.push({ kind: 'gold', x, y: 160, n: 1, at: -999 }); for (let i = 0; i < 10 * HZ && !q.bird.ready; i++) go(q, 1); assert.ok(q.bird.ready, 'it rests'); for (let i = 1; i < C.parrot.restSec * HZ; i++) { assert.equal(q.bird.drop, null, 'and rests between two'); go(q, 1); } go(q, 1); assert.ok(q.bird.drop);
});

test('CAVE-36 relics: at most one in a place, only ones you miss, yours for good as you walk over them, and shown in the museum', () => {
  const all = Object.keys(C.relics); assert.equal(all.length, 12); for (let p = 1; p <= 6; p++) assert.equal(all.filter(k => C.relics[k].place === p).length, 2); for (const k of all) assert.equal(ICONS[k].w, 16);
  let had = 0; for (let seed = 1; seed <= 200; seed++) for (let place = 0; place < 7; place++) { const at = [1, 2, 3, 4, 5].map(i => place * 5 + i).filter(l => relicOn(C, seed, l)); assert.ok(at.length <= 1 && at.every(l => !bossAt(C, l))); had += at.length; } assert.ok(had / 1400 > 0.38 && had / 1400 < 0.52, `${had / 1400}`);
  const on = (from, to) => { for (let seed = 1; seed <= 500; seed++) for (let l = from; l <= to; l++) if (relicOn(C, seed, l)) { const L = makeLevel(DATA, seed, l); if (L.relic >= 0) return { seed, level: l, L }; } assert.fail(`no relic on levels ${from} to ${to}`); };
  for (const [from, to, place] of [[1, 5, 1], [21, 25, 5], [26, 30, 6], [36, 40, 6]]) {
    const { seed, level, L } = on(from, to), s = createCave(DATA, { seed, level }), mine = all.filter(k => C.relics[k].place === place);
    assert.equal(s.relic.t, L.relic); assert.ok(mine.includes(s.relic.id)); assert.ok(s.map.block[L.relic] === 0 && ![s.up, s.chest.t, s.arm0?.t, s.spot?.t, ...s.traps.map(o => o.t)].includes(L.relic) && steps(s.map, s.up, t => s.map.block[t] !== WALL)[L.relic] >= 0);
    assert.equal(createCave(DATA, { seed, level, relics: [mine[0]] }).relic.id, mine[1], 'the one you miss'); assert.equal(createCave(DATA, { seed, level, relics: mine }).relic, null);
    assert.deepEqual(createCave(DATA, { seed, level, relics: mine }).foes, s.foes, 'the level itself is the same');
  }
  const s = hall(); s.relic = { t: tileAt(s.map, 200, 160), id: 'relicFrog' }; go(s, 30); assert.equal(s.relics.length, 0, 'the parrot leaves it'); go(s, 40, { mx: 1, my: 0 }); assert.deepEqual([s.relics, s.have, s.relic], [['relicFrog'], ['relicFrog'], null]);
  assert.match(caveSays(DATA, s, s.ev.find(e => e.k === 'relic')), /Jade Frog/);
  const w = hall(); w.relic = { t: 5 * 20 + 5, id: 'relicFrog' }; w.tried = 99; const [x, y] = middle(w.map, w.relic.t); w.me.swingAt = 1e9; foe(w, 'bat', x, y, { hp: 1 }); w.lit = [{ x, y, left: 1, blast: 9, damage: 99 }]; go(w, 1); assert.ok(w.way && w.way.t !== w.relic.t, 'never under the way down');
  // Written at once: stop, then a new trip or the same one, and it is kept, with no second one on its level.
  { const { seed, level } = on(1, 5), one = phone({ version: 3 }), t = createCave(DATA, { seed, level }), { id } = t.relic, other = all.find(k => C.relics[k].place === 1 && k !== id); keepTrip(one, DATA, tripOf(t)); assert.equal(held(one).cave.trip.found, false);
    [t.me.x, t.me.y] = middle(t.map, t.relic.t); go(t, 1); assert.ok(t.found && t.ev.some(e => e.k === 'relic' && e.id === id)); assert.ok(keepRelic(one, DATA, id).saved); assert.deepEqual(held(one).cave.relics, [id]);
    const again = resumeTrip(DATA, cleanCave(DATA, held(one).cave).trip, held(one).cave.relics); assert.equal(again.level, level); assert.equal(again.relic, null, 'no second one'); assert.equal(relicFor(C, seed, level, [id]), other, 'though one is still missing'); keepTrip(one, DATA, tripOf(again)); assert.equal(held(one).cave.trip.found, true, 'and it still knows after going on');
    dropTrip(one, DATA); assert.deepEqual(held(one).cave.relics, [id]); assert.equal(held(one).cave.trip, undefined); keepRelic(one, DATA, other); assert.deepEqual(held(one).cave.relics.length, 2); assert.equal(held(one).cave.trip, undefined);
    again.way = { t: again.up + again.map.w, falls: 0 }; [again.me.x, again.me.y] = middle(again.map, again.way.t); assert.ok(caveCommand(again, 'down')); assert.equal(again.found, false, 'only that level'); }
  // Kept as the next level begins, and however the trip ends.
  const st = phone({ version: 3 }); keepTrip(st, DATA, tripOf(s), s.relics); assert.deepEqual(held(st).cave.relics, ['relicFrog']); assert.deepEqual(resumeTrip(DATA, held(st).cave.trip, held(st).cave.relics).have, ['relicFrog']);
  s.relics.push('relicCrab'); caveCommand(s, 'quit'); const r = caveResults(s); endTrip(st, DATA, r); assert.deepEqual(loadSave(st, DATA).cave.relics, ['relicFrog', 'relicCrab'].sort((a, b) => all.indexOf(a) - all.indexOf(b))); assert.match(caveResultWords(DATA, r).count, /Jade Frog found · Golden Crab found/);
  endTrip(st, DATA, { gold: 0 }); assert.equal(held(st).cave.relics.length, 2, 'a later trip loses none'); assert.deepEqual(cleanCave(DATA, { relics: ['relicFrog', 'toString', 4, 'relicFrog'] }).relics, ['relicFrog']); assert.equal(cleanCave(DATA, { relics: 'x' }).relics, undefined);
  assert.match(relicWords(DATA, 'relicFrog', ['relicFrog']), /Jade Frog.*Mossy Grotto/); assert.doesNotMatch(relicWords(DATA, 'relicEgg', []), /Kraken/); assert.match(relicWords(DATA, 'relicEgg', []), /Deep Below/); assert.deepEqual([countWords(DATA, ['relicFrog']), countWords(DATA, all)], ['1 of 12', 'All 12 found!']);
  const f = createFlow(); assert.equal(flowEvent(f, 'museum'), 'title', 'from the island only'); flowEvent(f, 'island'); assert.equal(flowEvent(f, 'museum'), 'museum'); assert.equal(flowEvent(f, 'museumBack'), 'island');
});

test('CAVE-37 the Deep Below: beating Cinderbones opens the way on, the bosses take turns, it never ends, and the treasure is only safe outside', () => {
  const s = createCave(DATA, { seed: 3, level: C.levels }), b = bossOf(s); s.god = true; s.me.swingAt = 1e9; b.hp = 1; s.lit = [{ x: b.x, y: b.y, left: 1, blast: 20, damage: 99 }]; go(s, 1); assert.ok(s.way && s.bossBeaten); assert.match(caveSays(DATA, s, { k: 'way' }), /goes on below/);
  [s.me.x, s.me.y] = middle(s.map, s.chest.t); s.foes = []; go(s, 1); assert.ok(s.treasure); [s.me.x, s.me.y] = middle(s.map, s.way.t); assert.ok(caveCommand(s, 'down')); assert.ok(s.level > C.levels && s.level <= 30 && s.treasure && s.is.band.name === C.deep.name);
  const back = resumeTrip(DATA, cleanTrip(DATA, JSON.parse(JSON.stringify(tripOf(s))))); assert.ok(back.treasure && back.bossBeaten && back.level === s.level, 'a kept trip still has it');
  assert.equal(levelWords(DATA, { level: 31, foes: [] }), 'Level 31'); assert.doesNotMatch(askWords(DATA, { level: 31, gold: 5 }), /treasure/); assert.match(caveResultWords(DATA, { ...caveResults(s), deepest: 31 }).count, /Deepest level 31 ·/); assert.equal(bestWords(DATA, { best: 31, treasures: 2 }), 'Treasures: 2 · Deepest: 31'); assert.equal(bestWords(DATA, { best: 25, treasures: 2 }), 'Treasures: 2');
  assert.deepEqual([5, 25, 26, 30, 35, 50, 55].map(l => bossAt(C, l)), ['pincers', 'cinderbones', undefined, 'pincers', 'puffKing', 'cinderbones', 'pincers']); assert.deepEqual([1, 5, 24, 25, 29].map(l => nextBoss(C, l)), [5, 10, 25, 30, 30]);
  const N = l => levelNumbers(C, l); for (const k of ['smash', 'foeCount']) assert.equal(N(80)[k], N(C.deep.growsTo)[k]); assert.equal(N(80).goldEach, N(25).goldEach); for (const k of ['foeHp', 'foeHurt']) for (const l of [25, 26, 40, 80]) assert.ok(N(l + 1)[k] > N(l)[k]); assert.equal(N(26).band.look, 'sand'); assert.equal(N(31).band.look, 'moss');
  for (const kind of Object.keys(C.deep.foeMix)) assert.ok(C.foes[kind] && FOOT[kind]);
  for (let seed = 1; seed <= 12; seed++) for (const level of [26, 28, 30, 33, 45, 50, 75, 100]) { const L = makeLevel(DATA, seed, level), d = steps(L.map, L.up, t => L.map.block[t] !== WALL), all = [L.chest, ...L.things.map(o => o.t), ...L.foes.map(f => tileAt(L.map, f.x, f.y))]; assert.ok(all.every(t => d[t] >= 0) && L.map.w <= 45, `seed ${seed} level ${level}`); assert.equal(L.foes.filter(f => C.foes[f.kind].boss).length, level % 5 ? 0 : 1); }
  assert.ok(Math.abs(N(26).foeHp / (N(25).foeHp + (N(25).foeHp - N(24).foeHp)) - (1 + C.deep.harderPct / 100)) < 0.02, 'and 10% stronger for each level below 25');
  // Below the treasure too: only beating the boss uncovers the way, and no hole goes past one.
  for (const level of [30, 35]) { const h = createCave(DATA, { seed: 4, level, god: true }), b = bossOf(h); h.me.swingAt = 1e9; h.bird.ready = 1e9; h.tried = 99; h.foes = [b]; b.awake = false; for (const o of [...h.things]) { const [x, y] = middle(h.map, o.t); h.lit.push({ x, y, left: 1, blast: 5, damage: 999 }); } go(h, 1); assert.equal(h.things.length, 0); assert.equal(h.way, null, `level ${level}: not without the boss`);
    b.hp = 1; h.lit = [{ x: b.x, y: b.y, left: 1, blast: 20, damage: 99 }]; go(h, 1); assert.ok(h.way, `level ${level}: open now`); }
  { let holes = 0; for (const level of [26, 27, 28, 29, 33]) for (let seed = 1; seed <= 60; seed++) { const h = hall({ level, seed }); h.tried = 99; h.me.swingAt = 1e9; foe(h, 'bat', 200, 160, { hp: 1 }); h.lit = [{ x: 200, y: 160, left: 1, blast: 5, damage: 99 }]; go(h, 1); assert.ok(h.way); if (h.way.falls) holes++; assert.ok(level + h.way.falls <= (level < 30 ? 30 : 35), `from level ${level} by ${h.way.falls}`); if (level === 29) assert.equal(h.way.falls, 0); } assert.ok(holes > 20, `${holes} holes`); }
  const deep = createCave(DATA, { seed: 5, level: 27, god: true }); for (let i = 0; i < HZ * 900 && deep.level < 32; i++) { caveStep(deep, caveBot(deep, true)); deep.ev.length = 0; } assert.ok(deep.level >= 32, 'and on past a boss');
  for (const from of [6, 21]) { const t = hall({ level: 31 }); t.from = from; [t.me.x, t.me.y] = middle(t.map, t.chest.t); go(t, 1); assert.ok(t.chest.open && !t.treasure && t.gold === 0, 'one treasure only'); }
  assert.deepEqual(startLevels(DATA, 60).at(-1), 21, 'a trip starts no lower than before');
});

test('CAVE-38 the cave of the day: the same for everyone, new each day, always from the top, and the phone keeps its best of the latest day', () => {
  assert.equal(dayOf(new Date(2026, 0, 5, 23, 59)), '2026-01-05'); assert.equal(daySeed('2026-12-24'), daySeed('2026-12-24')); assert.equal(new Set(Array.from({ length: 28 }, (_, i) => daySeed(`2026-02-${String(i + 1).padStart(2, '0')}`))).size, 28);
  const one = createCave(DATA, { seed: daySeed('2026-12-24'), start: true, day: '2026-12-24' }), two = createCave(DATA, { seed: daySeed('2026-12-24'), start: true, day: '2026-12-24', relics: Object.keys(C.relics) }); for (const k of ['map', 'foes', 'things', 'chest', 'spot']) assert.deepEqual(one[k], two[k], 'whatever is in your museum');
  assert.equal(one.level, 1); assert.equal(resumeTrip(DATA, cleanTrip(DATA, tripOf(one))).day, '2026-12-24'); assert.equal(cleanTrip(DATA, { ...tripOf(one), day: 'x' }), null);
  const d = (day, deepest, gold) => ({ day, deepest, gold }), a = d('2026-12-24', 9, 50); assert.equal(betterDay(null, a), a); assert.equal(betterDay(a, null), a); assert.equal(betterDay(a, d('2026-12-24', 8, 900)), a); assert.equal(betterDay(a, d('2026-12-23', 20, 900)), a, 'yesterday ends late'); for (const o of [d('2026-12-24', 9, 51), d('2026-12-24', 10, 0), d('2026-12-25', 1, 0)]) assert.equal(betterDay(a, o), o);
  const st = phone({ version: 3 }); keepTrip(st, DATA, tripOf(one)); one.gold = 80; caveCommand(one, 'quit'); endTrip(st, DATA, caveResults(one)); assert.deepEqual(held(st).cave.day, d('2026-12-24', 1, 40)); keepTrip(st, DATA, tripOf(two)); dropTrip(st, DATA); assert.deepEqual(loadSave(st, DATA).cave.day, d('2026-12-24', 1, 40)); endTrip(st, DATA, { gold: 900, deepest: 9 }); assert.equal(held(st).cave.day.gold, 40, 'other trips never count');
  for (const day of ['2026-13-45', '2026-00-10', '2026-02-00']) assert.equal(isDay(day), false); const best = phone({ version: 3 }); two.gold = 100; keepTrip(best, DATA, tripOf(two)); dropTrip(best, DATA); assert.deepEqual(held(best).cave.day, d('2026-12-24', 1, 50), 'a kept one given up counts too');
  assert.match(dayWords(loadSave(st, DATA).cave, '2026-12-24'), /level 1, 40 gold/); assert.doesNotMatch(dayWords(loadSave(st, DATA).cave, '2026-12-25'), /40 gold/); assert.match(caveResultWords(DATA, caveResults(one)).count, /^Cave of the day, December 24/);
});

// Real levels with a puzzle of this kind, foes and spikes gone so nothing gets in the way.
const riddles = (kind, n) => { const out = []; for (let seed = 1; seed <= 400 && out.length < n; seed++) for (let level = 1; level <= 30 && out.length < n; level++) { if (puzzleOn(C, seed, level, l => specialOf(C, seed, l)) !== kind) continue; const s = createCave(DATA, { seed, level, god: true }); if (s.puzzle?.kind !== kind) continue; s.foes = []; s.traps = []; s.me.swingAt = 1e9; s.bird.ready = 1e9; out.push(s); } assert.equal(out.length, n, `enough levels with ${kind}`); return out; };
const stand = (s, t) => { [s.me.x, s.me.y] = middle(s.map, t); };
const ahead = (s, o) => { const f = o.plate - o.home, w = s.map.w; return Math.abs(f) >= w ? [Math.sign(f) * w, { mx: 0, my: Math.sign(f) }] : [Math.sign(f), { mx: Math.sign(f), my: 0 }]; };
const walkable = s => steps(s.map, s.up, t => s.map.block[t] === 0 || s.map.block[t] === THING);

test('CAVE-39 a puzzle: at most one in a place, never dark, infested or a boss\'s, everything in reach, and the way down never needs it', () => {
  let there = 0; const kinds = { levers: 0, stones: 0 };
  for (let seed = 1; seed <= 60; seed++) for (let place = 0; place < 6; place++) {
    const at = [1, 2, 3, 4, 5].map(i => place * 5 + i).filter(l => puzzleOn(C, seed, l, k => specialOf(C, seed, k))); assert.ok(at.length <= 1);
    for (const level of at) {
      assert.ok(level >= C.puzzle.from && !bossAt(C, level) && !['dark', 'infested'].includes(specialOf(C, seed, level)));
      const s = createCave(DATA, { seed, level }), P = s.puzzle, w = s.map.w, what = `seed ${seed} level ${level}`; if (!P) continue;
      there++; kinds[P.kind]++; const d = walkable(s), floor = [...s.map.block.keys()].filter(t => (s.map.block[t] === 0 || s.map.block[t] === THING) && !(s.raft && s.raft.isle.includes(t))); // the island is for the raft (CAVE-41)
      assert.ok(floor.every(t => d[t] >= 0), `${what}: no stone shuts anything off`); assert.equal(s.map.block[P.door.t], DOOR); assert.ok(d[P.door.t + w] >= 0 && P.door.room.every(t => s.map.block[t] === WALL));
      assert.ok(!(s.secret && [s.secret.t, ...s.secret.room].some(t => P.door.room.includes(t))), 'apart from the secret room');
      const used = [s.up, s.chest.t, s.arm0?.t, s.spot?.t, s.relic?.t, ...s.traps.map(o => o.t), ...s.foes.map(f => tileAt(s.map, f.x, f.y))];
      if (P.kind === 'levers') { assert.deepEqual([...P.order].sort(), [...C.puzzle.signs].sort()); assert.deepEqual(P.levers.map(o => o.sign).sort(), [...C.puzzle.signs].sort()); for (const o of P.levers) assert.ok(d[o.t] >= 0 && s.map.block[o.t] === 0 && !used.includes(o.t), what); }
      else { assert.ok(P.stones.length === C.puzzle.stones || (s.site && P.stones.length === 1), what); for (const o of P.stones) { const [e] = ahead(s, o); assert.equal(s.map.block[o.home], STONE); for (let t = o.home - e; ; t += e) { assert.ok((t === o.home || s.map.block[t] === 0) && !used.includes(t), what); if (t === o.plate) break; } } }
    }
  }
  assert.ok(there / 360 > 0.35 && there / 360 < 0.65, `${there / 360} a place`); assert.ok(kinds.levers > 40 && kinds.stones > 40);
  for (const s of [...riddles('levers', 4), ...riddles('stones', 4)]) { s.tried = 99; const o = s.puzzle.levers[0]?.t ?? s.puzzle.stones[0].plate, [x, y] = middle(s.map, o); foe(s, 'bat', x, y, { hp: 1 }); s.lit = [{ x, y, left: 1, blast: 5, damage: 99 }]; go(s, 1); assert.ok(s.way && !s.keep.has(s.way.t), 'the way opens, and never in the puzzle\'s way'); }
});

test('CAVE-39 levers: the right order opens the door, a wrong one starts over, and the door tells the order', () => {
  for (const s of riddles('levers', 5)) {
    const P = s.puzzle, pull = i => { const o = P.levers.find(l => l.sign === P.order[i]); stand(s, o.t); assert.equal(caveNear(s), 'lever'); assert.equal(leverWords(leverNear(s)), `Pull the ${P.order[i]} lever`); assert.ok(caveCommand(s, 'lever')); };
    stand(s, P.door.t + s.map.w); go(s, 1); assert.ok(caveSays(DATA, s, s.ev.find(e => e.k === 'barred')).includes(P.order.join(', '))); s.ev.length = 0;
    pull(0); assert.equal(P.pulled, 1); assert.equal(caveNear(s), null, 'not twice'); assert.equal(caveCommand(s, 'lever'), false); pull(2); assert.equal(P.pulled, 0); assert.ok(P.levers.every(o => !o.down)); assert.match(caveSays(DATA, s, s.ev.find(e => e.k === 'wrongLever')), /spring back/);
    pull(0); pull(1); assert.ok(!P.open && s.map.block[P.door.t] === DOOR); pull(2); assert.ok(P.open); assert.match(caveSays(DATA, s, s.ev.find(e => e.k === 'vault')), /open/);
    vault(s);
  }
});
// What an open vault holds: a prize from the chests, gems and gold, all of it in reach.
function vault(s) {
  const P = s.puzzle, inside = s.drops.filter(o => P.door.room.includes(tileAt(s.map, o.x, o.y))), n = k => inside.filter(o => o.kind === k).length, d = walkable(s);
  assert.deepEqual([n('gift'), n('gem'), n('gold')], [1, C.puzzle.gems, C.puzzle.coins]); assert.ok(P.door.room.every(t => d[t] >= 0)); const gift = inside.find(o => o.kind === 'gift'); s.drops = [gift]; const from = walkable(s)[P.door.t], [far] = [...s.map.block.keys()].filter(t => s.map.block[t] === 0 && t !== s.up && Math.abs(Math.hypot(middle(s.map, t)[0] - gift.x, middle(s.map, t)[1] - gift.y) - C.pickupPx * 2.5) < 14); assert.ok(from >= 0 && far >= 0); stand(s, far); s.bird.ready = 0; go(s, HZ * 6); assert.ok(s.drops.includes(gift) && Math.hypot(gift.x - s.me.x, gift.y - s.me.y) > C.pickupPx, 'the parrot leaves the prize');
  const was = JSON.stringify([s.gear, s.me.maxHp]); s.drops = [gift]; [s.me.x, s.me.y] = [gift.x, gift.y]; go(s, 20); assert.ok(!s.drops.includes(gift) && JSON.stringify([s.gear, s.me.maxHp]) !== was); assert.ok(caveSays(DATA, s, s.ev.find(e => e.k === 'gift')).length > 5);
}

test('CAVE-39 stones: lean on one to push it a tile at a time, onto its plate it sinks, and one left alone slides home', () => {
  for (const s of riddles('stones', 6)) {
    const P = s.puzzle; let left = P.stones.length;
    for (const o of P.stones) {
      const [e, push] = ahead(s, o); stand(s, o.t - e); go(s, 8, push); go(s, 1); assert.equal(o.t, o.home, 'a touch does nothing');
      for (let i = 0; i < HZ && o.t === o.home; i++) go(s, 1, push); assert.equal(o.t, o.home + e); assert.equal(s.map.block[o.home], 0); if (!o.down) assert.equal(s.map.block[o.t], STONE);
      go(s, HZ * (C.puzzle.backSec - 1)); assert.equal(o.t, o.home + e, 'it waits a while'); stand(s, s.up + s.map.w); go(s, HZ * 1.2); assert.equal(o.t, o.home); assert.equal(s.map.block[o.home], STONE); assert.equal(s.map.block[o.home + e], 0);
      stand(s, o.t - e); for (let i = 0; i < HZ * 6 && !o.down; i++) go(s, 1, push); assert.ok(o.down && s.map.block[o.plate] === 0); left--; assert.equal(P.open, left === 0);
    }
    vault(s);
  }
  // It won't go onto anything that stays put.
  { const [s] = riddles('stones', 1), o = s.puzzle.stones[0], [e, push] = ahead(s, o), t = o.home + e, try1 = (set, what) => { const undo = set(); stand(s, o.home - e); go(s, HZ, push); assert.equal(o.t, o.home, `not onto ${what}`); undo(); };
    const field = (k, v) => () => { const was = s[k]; s[k] = v; return () => { s[k] = was; }; };
    try1(field('up', t), 'the ladder'); try1(field('chest', { t, open: true }), 'the chest'); try1(field('way', { t, falls: 0 }), 'the way down'); try1(field('traps', [{ t, phase: 0 }]), 'spikes'); try1(field('relic', { t, id: 'relicFrog' }), 'a relic'); try1(field('arm0', { t, kind: 'axe' }), 'a weapon'); try1(field('spot', { t, kind: 'trader', wares: [], met: true }), 'the trader'); try1(field('spot', { t, kind: 'shrine', deal: 'greed', met: true }), 'a shrine'); try1(field('cart', { rails: [t], at: 0, to: 0, hit: [], rides: 0 }), 'the rails'); try1(field('raft', { x: -99, y: -99, pier: t, isle: [] }), 'the landing of the raft');
    stand(s, o.home - e); go(s, HZ, push); assert.notEqual(o.t, o.home, 'and with nothing there it goes'); }
  // It never lands on anything, nor on you as it slides home.
  const [s] = riddles('stones', 1), o = s.puzzle.stones[0], [e, push] = ahead(s, o), [x, y] = middle(s.map, o.home + e), f = foe(s, 'golem', x, y, { ready: 1e9, left: 1e9, awake: true, hp: 999 }); s.me.swingAt = 1e9;
  stand(s, o.t - e); for (let i = 0; i < 30; i++) { [f.x, f.y] = [x, y]; go(s, 1, push); } assert.equal(o.t, o.home, 'a foe is in the way'); s.foes = []; for (let i = 0; i < HZ && o.t === o.home; i++) go(s, 1, push); stand(s, o.home); go(s, HZ * 8); assert.notEqual(o.t, o.home); stand(s, o.home - e); go(s, 2); assert.equal(o.t, o.home);
});

test('CAVE-39 whatever you push where, waiting a little always frees you, and nothing on the level is lost', () => {
  let r = 7; const dice = n => { r = (r * 16807) % 2147483647; return r % n; };
  for (const s of riddles('stones', 12)) { const all = s.puzzle.stones.map(o => o.home); for (let k = 0; k < 40; k++) { const o = s.puzzle.stones[dice(all.length)], w = s.map.w, d = [1, -1, w, -w][dice(4)]; if (o.down || s.map.block[o.t - d] !== 0) continue; stand(s, o.t - d); go(s, 25, { mx: Math.abs(d) < w ? Math.sign(d) : 0, my: Math.abs(d) < w ? 0 : Math.sign(d) }); }
    go(s, HZ * 13); const d = steps(s.map, tileAt(s.map, s.me.x, s.me.y), t => s.map.block[t] === 0 || s.map.block[t] === THING); assert.ok(d[s.up] >= 0 && d[s.chest.t] >= 0); stand(s, s.up + s.map.w); go(s, HZ * 7); assert.ok(s.puzzle.stones.every((o, i) => o.down || o.t === all[i])); }
});

// Real levels of this kind, calm: no foes, no spikes.
const sites = (kind, n) => { const out = []; for (let seed = 1; seed <= 400 && out.length < n; seed++) for (let level = 2; level <= 30 && out.length < n; level++) { if (bossAt(C, level) || siteOn(C, seed, level, l => specialOf(C, seed, l)) !== kind) continue; const s = createCave(DATA, { seed, level, god: true }); if (s.site !== kind) continue; s.foes = []; s.traps = []; s.me.swingAt = 1e9; s.bird.ready = 1e9; s.ev.length = 0; out.push(s); } assert.equal(out.length, n, kind); return out; };

test('CAVE-40 a wrecked ship, a lake or a mine: at most one in a place, on a plain level, and the way down needs none of them', () => {
  const n = { wreck: 0, lake: 0, mine: 0 }; let places = 0;
  for (let seed = 1; seed <= 50; seed++) for (let place = 0; place < 6; place++) {
    const at = [1, 2, 3, 4, 5].map(i => place * 5 + i).filter(l => siteOn(C, seed, l, k => specialOf(C, seed, k))); places++; assert.ok(at.length <= 1);
    for (const level of at) {
      const s = createCave(DATA, { seed, level }), what = `seed ${seed} level ${level}`; if (!s.site) continue;
      n[s.site]++; assert.ok(level >= C.sites.kinds[s.site].from && !bossAt(C, level) && !s.special, what);
      const d = walkable(s), isle = new Set(s.raft ? s.raft.isle : []), must = [s.chest.t, s.arm0?.t, s.spot?.t, s.relic?.t, s.puzzle && s.puzzle.door.t + s.map.w, ...s.things.map(o => o.t), ...s.traps.map(o => o.t), ...s.foes.map(f => tileAt(s.map, f.x, f.y))].filter(t => t !== undefined && t !== null);
      assert.ok(must.every(t => d[t] >= 0 && !isle.has(t)), `${what}: all in reach on foot`); assert.ok([...s.map.block.keys()].every(t => s.map.block[t] !== 0 || d[t] >= 0 || isle.has(t)), `${what}: no pocket but the island`);
      for (const V of [s.secret, s.puzzle && { t: s.puzzle.door.t, room: s.puzzle.door.room }]) if (V) assert.ok([V.t, ...V.room].every(t => s.map.block[t] !== WATER && !isle.has(t)), `${what}: no room in the lake`);
    }
  }
  const all = n.wreck + n.lake + n.mine; assert.ok(all / places > 0.45 && all / places < 0.75, `${all / places} a place`); for (const k in n) assert.ok(n[k] > 25, `${k} ${n[k]}`);
  for (const kind of Object.keys(C.sites.kinds)) { const [s] = sites(kind, 1); assert.ok(caveSays(DATA, s, { k: 'arrive' }).includes(C.sites.kinds[kind].say)); }
  const [w] = sites('wreck', 1); assert.equal(w.raft, null); for (const seed of [1, 2, 3, 4]) for (let l = 6; l < 25; l++) { const s = createCave(DATA, { seed, level: l }); if (s.site === 'wreck') assert.ok(s.foes.every(f => f.kind === 'mimic' || f.kind === 'monkey' || C.sites.kinds.wreck.foeMix[f.kind])); }
  for (const kind of ['wreck', 'lake', 'mine']) for (const c of sites(kind, 2)) { const s = createCave(DATA, { seed: c.seed, level: c.level, god: true }); for (let i = 0; i < HZ * 200 && s.level === c.level; i++) { caveStep(s, caveBot(s)); s.ev.length = 0; } assert.notEqual(s.level, c.level, `${kind}: the bot gets through`); }
  for (const s of sites('wreck', 12)) { s.gold = 0; for (let i = 0; i < 40; i++) foe(s, 'bat', s.me.x + 20, s.me.y, { hp: 1 }); s.lit = [{ x: s.me.x + 20, y: s.me.y, left: 1, blast: 20, damage: 99 }]; go(s, 2); const coins = s.drops.filter(o => o.kind === 'gold'); assert.ok(coins.length && coins.every(o => Number.isInteger(o.n) && o.n >= s.is.goldEach * 1.5), 'whole coins, or the trip would not be kept'); s.gold = coins[0].n; s.from = 1; assert.ok(cleanTrip(DATA, tripOf(s))); }
});

test('CAVE-41 the lake: nobody walks on it, shots and bats cross it, the raft takes you to the island and back, and nothing is lost in it', () => {
  for (const s of sites('lake', 6)) {
    const w = s.map.w, isle = new Set(s.raft.isle), on = () => tileAt(s.map, s.me.x, s.me.y), prizes = s.drops.filter(o => o.isle);
    assert.deepEqual(prizes.map(o => o.kind).sort(), ['gem', 'gem', 'gift']); assert.ok(prizes.every(o => isle.has(tileAt(s.map, o.x, o.y)))); assert.equal(walkable(s)[s.raft.isle[0]], -1);
    stand(s, s.raft.pier); const [rx, ry] = middle(s.map, s.raft.dock), [px, py] = middle(s.map, s.raft.pier), out = { mx: Math.sign(rx - px), my: Math.sign(ry - py) }; go(s, 20, out); assert.ok(s.map.block[on()] !== WATER, 'not on foot');
    stand(s, s.raft.pier); assert.equal(caveNear(s), 'raft'); assert.equal(nearWords.raft, 'Take the raft'); assert.ok(caveCommand(s, 'raft')); assert.equal(s.aboard, 'raft'); assert.equal(s.map.block[on()], WATER); assert.equal(caveNear(s), 'shore');
    // Out: the bot steers, the rules hold every step of the way.
    const bot = createCave(DATA, { seed: s.seed, level: s.level, god: true }); bot.foes = []; bot.traps = []; bot.chest.open = true; let sailed = 0, was = 0;
    for (let i = 0; i < HZ * 80 && bot.drops.some(o => o.isle); i++) { const g = bot.gold; caveStep(bot, { ...caveBot(bot), fire: false }); const t = tileAt(bot.map, bot.me.x, bot.me.y); if (bot.aboard) { sailed++; assert.equal(bot.map.block[t], WATER); assert.deepEqual([bot.raft.x, bot.raft.y], [bot.me.x, bot.me.y]); } else assert.notEqual(bot.map.block[t], WATER); was += bot.gold - g; }
    assert.ok(sailed > 10 && !bot.drops.some(o => o.isle) && was > 0, 'all of it fetched'); assert.ok(bot.ev.some(e => e.k === 'gift'));
    for (let i = 0; i < HZ * 60 && isle.has(tileAt(bot.map, bot.me.x, bot.me.y)) | !!bot.aboard; i++) caveStep(bot, caveBot(bot)); assert.ok(walkable(bot)[tileAt(bot.map, bot.me.x, bot.me.y)] >= 0, 'and back on the shore');
    // What a bat drops over the water drifts ashore; from the raft the way down still opens where you can walk to it.
    for (let i = 0; i < 30; i++) foe(s, 'bat', s.me.x, s.me.y, { hp: 1 }); const n = s.drops.length; s.tried = 99; s.lit = [{ x: s.me.x, y: s.me.y, left: 1, blast: 9, damage: 99 }]; go(s, 1); assert.deepEqual(s.drops.filter(o => s.map.block[tileAt(s.map, o.x, o.y)] !== 0), []); assert.ok(s.drops.length > n); assert.ok(s.way && walkable(s)[s.way.t] >= 0 && !isle.has(s.way.t));
    assert.ok(caveCommand(s, 'shore')); assert.equal(s.aboard, ''); assert.ok(s.map.block[on()] === 0); assert.equal(caveCommand(s, 'shore'), false);
    s.bird.ready = 0; stand(s, s.raft.isle[0] - w); [s.raft.x, s.raft.y] = [s.me.x, s.me.y]; s.aboard = 'raft'; const left = s.drops.filter(o => o.isle && Math.hypot(o.x - s.me.x, o.y - s.me.y) > C.pickupPx * 1.5).length; go(s, 60); assert.ok(s.drops.filter(o => o.isle).length >= left, 'the parrot leaves them'); assert.ok(shoreBy(s) >= 0);
    s.me.hp = s.me.maxHp; s.god = false; const t = [...s.map.block.keys()].find(k => s.map.block[k] === WATER && s.map.block[k + 1] === WATER && s.map.block[k + 2] === WATER), [x, y] = middle(s.map, t); assert.ok(clearLine(s.map, x, y, x + 32, y), 'you see across');
  }
});

test('CAVE-42 the mine: rails without a gap, the cart rides end to end and back, runs foes down once a ride, and keeps you from harm', () => {
  for (const s of sites('mine', 6)) {
    const R = s.cart.rails, w = s.map.w, d = walkable(s); assert.ok(R.length > 8 && R.every((t, i) => s.map.block[t] === 0 && d[t] >= 0 && (!i || [1, w].includes(Math.abs(t - R[i - 1])))), 'in one piece'); assert.equal(s.drops.filter(o => o.isle && R.includes(tileAt(s.map, o.x, o.y))).length, C.sites.cart.coins);
    for (const o of [...s.things, s.arm0, s.spot, s.relic].filter(Boolean)) assert.ok(!R.includes(o.t));
    stand(s, R[0]); assert.equal(caveNear(s), 'cart'); assert.equal(nearWords.cart, 'Ride the cart'); assert.ok(caveCommand(s, 'cart')); s.god = false; const [mx, my] = middle(s.map, R[4]), f = foe(s, 'golem', mx, my, { hp: 5000, ready: 1e9 }), hp = s.me.hp, gold = s.gold; let secs = 0;
    for (; s.aboard && secs < HZ * 20; secs++) { [f.x, f.y] = [mx, my]; const was = [s.me.x, s.me.y]; go(s, 1, { mx: 0, my: 1 }); assert.ok(R.includes(tileAt(s.map, s.me.x, s.me.y)), 'on the rails'); assert.ok(Math.hypot(s.me.x - was[0], s.me.y - was[1]) < 12, 'no leaps'); if (s.aboard) assert.equal(caveNear(s), null); }
    assert.equal(s.aboard, ''); assert.equal(tileAt(s.map, s.me.x, s.me.y), R.at(-1)); assert.equal(s.me.hp, hp, 'nothing hurts you aboard'); assert.equal(f.hp, 5000 - C.sites.cart.damage, 'once'); assert.ok(s.gold > gold, 'the coins on the way'); assert.equal(Math.hypot(cartSpot(s)[0] - s.me.x, cartSpot(s)[1] - s.me.y), 0);
    s.foes = []; assert.equal(siteNear(s), 'cart'); assert.ok(caveCommand(s, 'cart')); go(s, secs + 5); assert.equal(tileAt(s.map, s.me.x, s.me.y), R[0], 'and back');
  }
});

test('CAVE-41 what crosses the lake: shots, bats and ghosts; the parrot leaves the island alone; and the way down is never out there', () => {
  let far = 0;
  for (const s of sites('lake', 8)) {
    const w = s.map.w, B = s.map.block, isle = new Set(s.raft.isle), mid = s.raft.isle[s.raft.isle.length >> 1], row = Math.floor(mid / w) * w, wet = k => B[k] === WATER;
    // A row through the lake's middle: the last tile of land before the water, and the island beyond it.
    let shore = mid; while (B[shore] !== WATER) shore--; while (B[shore] === WATER) shore--; if (B[shore] !== 0) continue; far++; assert.ok(!isle.has(shore));
    const [sx, sy] = middle(s.map, shore), [ix] = middle(s.map, mid);
    // A shot goes all the way over; a bat flies to you; a crab has to stay on its side.
    stand(s, shore); const target = foe(s, 'golem', ix, sy, { hp: 9999, awake: false, ready: 1e9 }); s.balls = [{ mine: true, x: sx, y: sy, vx: 4, vy: 0, left: Math.ceil((ix - sx) / 4) + 4, r: 3, damage: 7, blast: 0, hits: [] }]; go(s, Math.ceil((ix - sx) / 4) + 3); assert.equal(target.hp, 9992, 'the shot arrives'); s.foes = []; s.balls = [];
    s.god = true; stand(s, shore); const bat = foe(s, 'bat', ix, sy, { hp: 9999 }), crab = foe(s, 'caveCrab', ix, sy, { hp: 9999 }); let over = false; for (let i = 0; i < HZ * 12; i++) { go(s, 1); if (wet(tileAt(s.map, bat.x, bat.y))) over = true; assert.ok(!wet(tileAt(s.map, crab.x, crab.y))); } assert.ok(over, 'the bat flies over'); s.foes = []; s.balls = [];
    // The parrot, with a prize in its range and out of yours.
    { const o = s.drops.find(o => o.isle && o.kind === 'gem'), was = [o.x, o.y], other = { kind: 'gem', x: o.x, y: o.y, n: 1, at: -999 }; s.drops = [o]; [s.me.x, s.me.y] = [o.x - 60, o.y]; s.bird.ready = 0; s.bird.drop = null; s.me.swingAt = 1e9; const at = [s.me.x, s.me.y]; go(s, HZ * 5); assert.deepEqual([o.x, o.y], was, 'it leaves the island alone'); s.drops = [other]; [s.me.x, s.me.y] = at; s.bird.ready = 0; go(s, HZ * 5); assert.ok(!s.drops.includes(other), 'though it could fetch it'); s.bird.ready = 1e9; }
    // The last foe beaten: over the island, over deep water with you on the raft beside it, and with you on the island.
    const deep = [...B.keys()].find(k => wet(k) && [k - 1, k + 1, k - w, k + w].every(wet));
    for (const [you, foeAt, aboard] of [[shore, mid, ''], [deep, deep, 'raft'], [mid, mid, ''], [mid, deep, '']]) { s.way = null; s.tried = 99; s.foes = []; s.drops = []; stand(s, you); s.aboard = aboard; if (aboard) [s.raft.x, s.raft.y] = [s.me.x, s.me.y]; const [x, y] = middle(s.map, foeAt); foe(s, 'bat', x, y, { hp: 1 }); s.lit = [{ x, y, left: 1, blast: 9, damage: 99 }]; go(s, 1); assert.ok(s.way, 'the way down opens'); assert.ok(!isle.has(s.way.t) && walkable(s)[s.way.t] >= 0, 'where you can walk to it'); }
  }
  assert.ok(far >= 5, `${far} lakes tried`);
});

test('CAVE-42 the mine has its rooms and its rails in the open; and in the cart neither a shot, a foe nor a monkey touches you', () => {
  let n = 0, two = 0; const dug = (seed, level) => { const L = makeLevel(DATA, seed, level); if (L.site !== 'mine') return; n++; const d = steps(L.map, L.up, t => [0, THING, STONE].includes(L.map.block[t])); assert.ok(L.plan.rails.every(t => L.map.block[t] === 0 && d[t] >= 0), `seed ${seed} level ${level}: rails`); assert.ok(L.plan.rooms.every(t => d[t] >= 0), `seed ${seed} level ${level}: rooms`); if (L.plan.rooms.length === 2) two++; };
  dug(162, 29); for (let seed = 1; seed <= 120; seed++) for (let level = 2; level <= 30; level++) if (!bossAt(C, level) && siteOn(C, seed, level, l => specialOf(C, seed, l)) === 'mine') dug(seed, level); assert.ok(n > 80 && two > n * 0.9, `${two} of ${n} with both rooms`);
  for (const how of ['shot', 'foe', 'monkey']) for (const aboard of [true, false]) {
    const [s] = sites('mine', 1), hp = s.me.hp; s.god = false; s.me.hurtAt = -999; s.gold = 100; s.drops = []; stand(s, s.cart.rails[0]); if (aboard) assert.ok(caveCommand(s, 'cart')); let f = null; if (how !== 'shot') f = foe(s, how === 'foe' ? 'caveCrab' : 'monkey', s.me.x, s.me.y, { hp: 1e6 });
    for (let i = 0; i < 20; i++) { if (f) [f.x, f.y] = [s.me.x, s.me.y]; else s.balls = [{ mine: false, x: s.me.x, y: s.me.y, vx: 0, vy: 0, left: 9, r: 4, damage: 9, hits: [] }]; go(s, 1); }
    const safe = s.me.hp === hp && s.gold === 100; assert.equal(safe, aboard, `${how}, ${aboard ? 'aboard' : 'on foot'}`);
  }
});

const phone = v => { const m = new Map(v ? [[DATA.save.key, JSON.stringify(v)]] : []); return { getItem: k => m.get(k) ?? null, setItem: (k, x) => m.set(k, String(x)) }; };
const held = st => JSON.parse(st.getItem(DATA.save.key));

test('CAVE-20 the cave opens at captain level 3, and a board across its mouth says so until then', () => {
  const three = Array.from({ length: 3 }, (_, k) => costOf(DATA, k + 1)).reduce((a, b) => a + b);
  assert.equal(featureOpensAt(DATA, 'caves'), 3); assert.equal(featureOpensAt(DATA, 'fittings'), 10, 'the Fittings stay');
  assert.ok(featureOpen(DATA, three, 'caves') && !featureOpen(DATA, three - 1, 'caves') && featureOpen(DATA, topXp(DATA), 'caves'));
  assert.ok(!DATA.captain.levels[2].soon, 'built'); assert.match(DATA.captain.levels[2].opens, /caves/);
  const { shutSign: [x, y], solid: [left, top, w, h] } = DATA.island.places.cave; assert.ok(x > left && x < left + w && y > top && y <= top + h, 'on the cave');
});

test('CAVE-21 a finished trip banks its doubloons once, all or half, with its record, and the kept trip goes', () => {
  assert.equal(doubloonsFor(DATA, 1459), 145); assert.deepEqual([goldKept(DATA, 81, true), goldKept(DATA, 81, false)], [81, 40]);
  const st = phone({ version: 3, doubloons: 5, captainXp: 8830, keepMe: 1 }), s = createCave(DATA, { seed: 4 });
  s.gold = 250; keepTrip(st, DATA, tripOf(s)); assert.equal(held(st).doubloons, 5, 'nothing until it ends');
  const r = endTrip(st, DATA, { gold: 250, treasure: true, deepest: 25 });
  assert.ok(r.saved); assert.deepEqual([held(st).doubloons, held(st).cave, held(st).keepMe, held(st).captainXp], [30, { best: 25, treasures: 1 }, 1, 8830]);
  const full = { getItem: st.getItem, setItem() { throw new Error('full'); } }; assert.equal(endTrip(full, DATA, { gold: 99 }).saved, false);
  // The treasure pays for the way down this trip took.
  const worth = from => { const h = hall({ level: C.levels }); h.from = from; [h.me.x, h.me.y] = middle(h.map, h.chest.t); go(h, 1); assert.ok(caveSays(DATA, h, { k: 'chest' }).includes(`${h.gold} gold`)); return h.gold; };
  assert.deepEqual([1, 6, 11, 16, 21].map(worth), [500, 400, 300, 200, 100]);
});

test('CAVE-22 a trip can start at any place reached: rusty sword, a bag of prizes, and the sword for that depth close by', () => {
  assert.deepEqual([0, 1, 5, 6, 13, 25].map(b => startLevels(DATA, b)), [[1], [1], [1], [1, 6], [1, 6, 11], [1, 6, 11, 16, 21]]);
  for (const from of [1, 6, 11, 16, 21]) for (let seed = 1; seed <= 40; seed++) {
    const s = createCave(DATA, { seed, level: from, start: true }), places = (from - 1) / 5;
    assert.deepEqual([s.level, s.from, s.sword, s.me.hp], [from, from, 1, s.me.maxHp]);
    assert.equal(Object.values(s.gear).reduce((a, b) => a + b) + (s.me.maxHp - C.health) / C.chest.maxHealth, places * C.startPrizes, 'the bag');
    if (from < 10) continue;
    assert.ok([2, 3, 4, 5].includes(steps(s.map, tileAt(s.map, s.me.x, s.me.y))[s.chest.t]), 'the chest is close');
    assert.ok(s.chest.t !== s.up && s.map.block[s.chest.t] === 0 && !s.traps.some(o => o.t === s.chest.t) && !(s.arm0 && s.arm0.t === s.chest.t)); [s.me.x, s.me.y] = middle(s.map, s.chest.t); s.foes = []; go(s, 1);
    assert.deepEqual([s.chest.prize, s.sword], ['sword', from >= 20 ? 3 : 2]);
  }
});

test('CAVE-23 a trip is kept as each level begins, goes on just as it was, and a damaged one is dropped', () => {
  const st = phone(), play = (s, n) => { for (let i = 0; i < n && s.mode === 'walk'; i++) { caveStep(s, caveBot(s)); s.ev.length = 0; } return s; };
  for (const start of [1, 11]) {
    const s = createCave(DATA, { seed: 12, gun: 'keg', level: start, start: true, god: true });
    for (;;) { const input = caveBot(s); if (s.level >= start + 2) break; caveStep(s, input); s.ev.length = 0; } // kept as the ladder is taken, before the next tick, as the game does
    s.god = false; Object.assign(s, { arm: 'axe', ore: 7, bombs: 1, food: 2, bosses: 1 }); if (s.arm0) s.arm0.kind = 'pike'; keepTrip(st, DATA, tripOf(s));
    const back = resumeTrip(DATA, loadSave(st, DATA).cave.trip); assert.deepEqual(tripOf(back), tripOf(s)); assert.deepEqual([back.arm, back.ore, back.bombs, back.food, back.bosses], ['axe', 7, 1, 2, 1]);
    for (const k of ['up', 'special', 'layout', 'things', 'chest']) assert.deepEqual(back[k], s[k], k);
    play(s, 900); play(back, 900); assert.deepEqual([back.me.hp, back.gold, back.level, back.smashed], [s.me.hp, s.gold, s.level, s.smashed], 'the same from here on');
  }
  const first = createCave(DATA, { seed: 3, level: 11, start: true }); assert.equal(resumeTrip(DATA, tripOf(first)).chest.t, first.chest.t, 'with the near chest too');
  const good = tripOf(first); assert.deepEqual(cleanTrip(DATA, JSON.parse(JSON.stringify(good))), good);
  // One kept by 0.8.1 goes on, with a fresh bag.
  const { arm, ore, bombs, food, bosses, ...old } = good; assert.deepEqual(cleanTrip(DATA, { ...old, v: 1 }), { ...good, arm: 'sword', ore: 0, bombs: C.bombs.start, food: 0, bosses: 0 });
  assert.deepEqual(cleanTrip(DATA, { ...old, arm, ore, bombs, food, v: 2 }), { ...good, bosses: 0 }); const { treasure, bossBeaten, day, ...v3 } = good; assert.deepEqual(cleanTrip(DATA, { ...v3, v: 3 }), good); // and one kept by 0.8.2 (CAVE-30)
  for (const bad of [{ ...good, arm: 'toString' }, { ...good, bombs: 99 }, { ...good, food: -1 }, null, 7, {}, { ...good, v: 0 }, { ...good, level: 26 }, { ...good, treasure: 1 }, { ...good, from: 26, level: 26, deepest: 26 }, { ...good, gun: 'toString' }, { ...good, hp: 0 }, { ...good, hp: 1e6 }, { ...good, sword: 9 }, { ...good, gear: { boots: 9 } }, { ...good, gold: 'a' }, { ...good, seed: -1 }]) assert.equal(cleanTrip(DATA, bad), null);
  assert.deepEqual(cleanCave(DATA, { best: 'x', trip: 3 }), { best: 0, treasures: 0 });
  assert.equal(loadSave(phone({ version: 3 }), DATA).cave, undefined, 'only once a trip has begun');
  // A new trip ends the kept one, with half its gold.
  const st2 = phone(); first.gold = 100; keepTrip(st2, DATA, tripOf(first)); dropTrip(st2, DATA);
  assert.deepEqual([held(st2).doubloons, held(st2).cave], [5, { best: 11, treasures: 0 }]); assert.equal(dropTrip(st2, DATA), null, 'once');
  // Stop is on the pause screen only, and goes back where the cave was opened.
  const f = createFlow(); f.mode = 'island'; flowEvent(f, 'cave'); flowEvent(f, 'caveGo'); assert.equal(flowEvent(f, 'caveStop'), 'cave'); flowEvent(f, 'pauseButton'); assert.equal(flowEvent(f, 'caveStop'), 'island');
  // Playtest mode's copy can start anywhere, and never touches the phone's (TEST-4, TEST-7).
  const real = phone({ version: 3, doubloons: 3 }), copy = playtestStorage(real, DATA); copy.useCopy(false, true);
  assert.equal(startLevels(DATA, loadSave(copy, DATA).cave.best).length, 5); keepTrip(copy, DATA, tripOf(first)); assert.equal(held(real).cave, undefined);
});
