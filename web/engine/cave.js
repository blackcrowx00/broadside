// The cave, on foot (CAVE rules): a trip down 25 levels with a sword and one gun.
// Pure and seeded like the sea: caveStep(s, input) moves it on by one tick, and the same seed and inputs
// give the same trip. input: { mx, my, fire }.
import { makeRng, streamSeed, rand, randInt, pickWeighted } from './rng.js';
import { makeLevel, levelNumbers, WALL } from './cavegen.js';
import { moveBody, tileAt, middle, steps, downhill, clearLine, blocked } from './walk.js';

const TAU = Math.PI * 2;
const turnBetween = (a, b) => Math.abs(((a - b) % TAU + TAU + Math.PI) % TAU - Math.PI);
const ticks = (s, sec) => Math.round(sec * s.hz);
const say = (s, k, x, y, more) => { if (s.ev.length < 200) s.ev.push({ k, x, y, ...more }); };

export function createCave(data, { seed = 1, gun = 'swivel', level = 1, god = false, start = false, trip = null } = {}) {
  const C = data.cave;
  if (!C.guns[gun]) throw new Error(`no such gun: ${gun}`);
  const s = {
    data, seed: seed >>> 0, hz: data.sim.tickHz, god, gun, mode: 'walk', ending: '', tick: 0, uid: 0,
    loot: makeRng(streamSeed(seed, 'cave loot')), mind: makeRng(streamSeed(seed, 'cave foes')),
    me: { x: 0, y: 0, r: data.foot.radiusPx, hp: C.health, maxHp: C.health, face: Math.PI / 2, moving: false, swingAt: -99, swingFace: 0, hurtAt: -999, firedAt: -999 },
    sword: 1, gear: Object.fromEntries(Object.keys(C.gear).map(k => [k, 0])), shots: C.shotsStart, gold: 0, smashed: 0, beaten: 0, treasure: false, bossBeaten: false, lockedAt: -999, deepest: 0, ev: [],
  };
  s.from = Math.min(Math.max(level | 0, 1), C.levels);
  if (trip) { // CAVE-23: a kept trip goes on, at the start of its level
    const { hp, maxHp, loot, mind, uid, gear, from, shots, sword, gold, smashed, beaten, deepest, tick } = trip;
    Object.assign(s, { from, shots, sword, gold, smashed, beaten, deepest, tick, uid, gear: { ...gear }, loot: { s: loot }, mind: { s: mind } });
    arrive(s, trip.level);
    Object.assign(s.me, { hp, maxHp });
  } else {
    if (start) for (let n = Math.floor((s.from - 1) / C.bandLevels) * C.startPrizes; n > 0; n--) give(s, drawPrize(s)); // CAVE-22: a bag for the places passed over
    s.me.hp = s.me.maxHp;
    arrive(s, s.from);
  }
  if (start || trip) chestNear(s);
  return s;
}

function arrive(s, level) {
  s.before = { mind: s.mind.s, uid: s.uid }; // CAVE-23: so a kept trip draws the same foes again
  const L = makeLevel(s.data, s.seed, level);
  Object.assign(s, { level, is: levelNumbers(s.data.cave, level), layout: L.layout, special: L.special, map: L.map, up: L.up, chest: { t: L.chest, open: false }, things: L.things, foes: [], drops: [], balls: [], flames: [], way: null, tried: 0, levelAt: s.tick });
  // What flies goes over the things to smash; what drifts goes through walls too, but never off the map (CAVE-18).
  s.air = { ...L.map, block: L.map.block.map(v => (v === WALL ? WALL : 0)) };
  s.haze = { ...L.map, block: L.map.block.map((_, t) => (t % L.map.w === 0 || t % L.map.w === L.map.w - 1 || t < 2 * L.map.w || t >= L.map.w * (L.map.h - 1) ? WALL : 0)) };
  for (const f of L.foes) addFoe(s, f.kind, f.x, f.y);
  [s.me.x, s.me.y] = middle(s.map, L.map.block[L.up + L.map.w] === 0 ? L.up + L.map.w : L.up);
  s.me.face = Math.PI / 2;
  s.me.hurtAt = s.tick; // a moment to look round
  s.deepest = Math.max(s.deepest, level);
  s.near = -1;
  say(s, 'arrive', s.me.x, s.me.y);
}

const landOf = (s, f) => ({ flies: s.air, crushes: s.air, drifts: s.haze })[s.data.cave.foes[f.kind].moves] || s.map;
const goldOf = s => s.is.goldEach * (s.special ? s.data.cave.special[s.special].goldTimes : 1);

// CAVE-22: a trip that starts lower down finds its first chest, with the sword for that depth, a few steps from the ladder.
function chestNear(s) {
  if (s.from === 1 || s.level !== s.from || s.level === s.data.cave.levels || s.sword >= swordsDue(s)) return;
  const d = steps(s.map, tileAt(s.map, s.me.x, s.me.y));
  for (const far of [3, 2, 4, 5]) { const t = d.findIndex((v, k) => v === far && k !== s.up); if (t >= 0) { s.chest.t = t; return; } }
}
// CAVE-11: the treasure pays for the levels this trip came down: all of it from the top, a fifth of it from the last place.
export const treasureWorth = s => { const C = s.data.cave; return Math.round(C.treasureGold * (C.levels - s.from + 1) / C.levels); };
const swordsDue = s => s.data.cave.swords.filter(w => w.level <= s.level).length; // CAVE-15: a fall past its level doesn't lose it
const drawPrize = s => { const C = s.data.cave; return pickWeighted(s.loot, Object.fromEntries(Object.entries(C.chest.mix).filter(([k]) => !C.gear[k] || s.gear[k] < C.gear[k].most))); };
function give(s, prize) { // CAVE-11, CAVE-16
  const C = s.data.cave;
  if (C.gear[prize]) s.gear[prize]++;
  if (prize === 'health') { s.me.maxHp += C.chest.maxHealth; s.me.hp = Math.min(s.me.maxHp, s.me.hp + C.chest.maxHealth * 2); }
  else if (prize === 'pouch') s.shots = shotsMost(s);
}

function addFoe(s, kind, x, y) {
  const f = s.data.cave.foes[kind], hp = Math.round(f.hp * s.is.foeHp);
  s.foes.push({ id: ++s.uid, kind, x, y, r: f.radiusPx, hp, awake: false, phase: 'go', left: ticks(s, f.goSec * (0.5 + rand(s.mind))), ready: s.tick + ticks(s, 0.8), dx: 0, dy: 0, face: 1, hitAt: -99, pushX: 0, pushY: 0, ...(f.boss && { most: hp, called: 0, move: '', again: false }) });
}

// What the button by the pirate does now: 'down', 'hole', 'up' or null (CAVE-6, CAVE-7, CAVE-12).
export function caveNear(s) {
  const by = t => { const [x, y] = middle(s.map, t); return Math.hypot(x - s.me.x, y - s.me.y) <= s.data.foot.reachPx; };
  if (s.mode !== 'walk') return null;
  if (s.way && by(s.way.t)) return s.way.falls ? 'hole' : 'down';
  return by(s.up) ? 'up' : null;
}

// 'down': take the ladder or the hole. 'leave': climb out. 'quit': give up. True if it was done.
export function caveCommand(s, cmd) {
  const near = caveNear(s);
  if (s.mode !== 'walk') return false;
  if (cmd === 'down' && (near === 'down' || near === 'hole')) {
    const falls = s.way.falls, C = s.data.cave;
    arrive(s, Math.min(C.levels, s.level + (falls || 1)));
    if (falls) { if (!s.god) s.me.hp = Math.max(1, s.me.hp - falls * C.way.fallDamage); say(s, 'fell', s.me.x, s.me.y, { n: falls }); } // CAVE-7: never fatal
    return true;
  }
  if (cmd === 'leave' && near === 'up') { over(s, 'out'); return true; }
  if (cmd === 'quit') { over(s, 'quit'); return true; }
  return false;
}
const over = (s, ending) => { s.mode = 'over'; s.ending = ending; };

// CAVE-12, CAVE-21: how a finished trip went. All its gold if you climbed out, part of it if not.
export function caveResults(s) {
  const out = s.ending === 'out', C = s.data.cave;
  return { ending: s.ending, level: s.level, deepest: s.deepest, found: s.gold, gold: out ? s.gold : Math.floor(s.gold * C.keepPct / 100), from: s.from, treasure: s.treasure, boss: s.bossBeaten, sword: C.swords[s.sword - 1].name, gear: { ...s.gear }, smashed: s.smashed, beaten: s.beaten, sec: s.tick / s.hz, seed: s.seed };
}

export function caveStep(s, input) {
  if (s.mode !== 'walk') return s;
  s.tick++;
  walk(s, input);
  if (s.tick % 6 === 1 || s.near !== tileAt(s.map, s.me.x, s.me.y)) { s.near = tileAt(s.map, s.me.x, s.me.y); s.field = steps(s.map, s.near); s.airField = steps(s.air, s.near); }
  swing(s);
  if (input.fire) fire(s);
  moveBalls(s);
  for (const f of s.foes) moveFoe(s, f);
  burn(s);
  spread(s);
  touch(s);
  pickUp(s);
  if (s.me.hp <= 0) { s.me.hp = 0; say(s, 'dead', s.me.x, s.me.y); over(s, 'dead'); }
  return s;
}

function walk(s, { mx = 0, my = 0 }) {
  const m = s.me, d = Math.hypot(mx, my), v = s.data.foot.speedPxPerSec * (1 + s.gear.boots * s.data.cave.gear.boots.pct / 100) / s.hz / Math.max(1, d);
  m.moving = d > 0;
  if (!(d > 0)) return;
  m.face = Math.atan2(my, mx);
  moveBody(s.map, m, mx * v, my * v, true);
}

// CAVE-5: the sword swings by itself at a foe in reach on any side, or at something to smash ahead.
function swing(s) {
  const m = s.me, W = s.data.cave.swords[s.sword - 1];
  if (s.tick - m.swingAt < ticks(s, W.everySec)) return;
  let at = null, near = Infinity;
  for (const f of s.foes) {
    const d = Math.hypot(f.x - m.x, f.y - m.y) - f.r;
    if (d <= W.reachPx && d < near && clearLine(landOf(s, f), m.x, m.y, f.x, f.y)) { near = d; at = [f.x, f.y]; }
  }
  if (!at) for (const o of s.things) {
    const [x, y] = middle(s.map, o.t), d = Math.hypot(x - m.x, y - m.y);
    if (d <= W.reachPx && d < near && turnBetween(Math.atan2(y - m.y, x - m.x), m.face) < 1.1) { near = d; at = [x, y]; }
  }
  if (!at) return;
  const face = Math.atan2(at[1] - m.y, at[0] - m.x), half = W.arcDeg * Math.PI / 360, dmg = W.damage;
  m.swingAt = s.tick; m.swingFace = face;
  say(s, 'swing', m.x, m.y, { face });
  const inArc = (x, y, r) => Math.hypot(x - m.x, y - m.y) - r <= W.reachPx && turnBetween(Math.atan2(y - m.y, x - m.x), face) <= half;
  for (const f of [...s.foes]) if (inArc(f.x, f.y, f.r) && clearLine(landOf(s, f), m.x, m.y, f.x, f.y)) hurtFoe(s, f, dmg, Math.atan2(f.y - m.y, f.x - m.x), W.pushPx);
  for (const o of [...s.things]) { const [x, y] = middle(s.map, o.t); if (inArc(x, y, 0)) hitThing(s, o, dmg); }
}

// CAVE-8: fired at the nearest foe in sight and in range, or straight ahead.
function fire(s) {
  const m = s.me, C = s.data.cave, G = C.guns[s.gun];
  if (s.shots <= 0 || s.tick - m.firedAt < ticks(s, C.fireGapSec)) return;
  s.shots--; m.firedAt = s.tick;
  let face = m.face, near = G.rangePx, hit = 0;
  for (const f of s.foes) {
    const d = Math.hypot(f.x - m.x, f.y - m.y);
    if (d < near && clearLine(s.map, m.x, m.y, f.x, f.y)) { near = d; hit = d; face = Math.atan2(f.y - m.y, f.x - m.x); }
  }
  m.face = face;
  for (let i = 0; i < G.count; i++) {
    const a = face + (G.count > 1 ? (i / (G.count - 1) - 0.5) * G.spreadDeg * Math.PI / 180 : 0);
    s.balls.push({ mine: true, x: m.x, y: m.y, vx: Math.cos(a) * G.speedPxPerSec / s.hz, vy: Math.sin(a) * G.speedPxPerSec / s.hz, r: G.radiusPx, damage: Math.round(G.damage * s.is.foeHp), left: Math.max(1, Math.round((G.blastPx && hit ? hit : G.rangePx) / G.speedPxPerSec * s.hz)), pierce: G.pierce, blast: G.blastPx || 0, hits: [] });
  }
  say(s, 'fire', m.x + Math.cos(face) * 8, m.y + Math.sin(face) * 8, { face });
}

function moveBalls(s) {
  for (const b of s.balls) {
    b.left--;
    b.x += b.vx; b.y += b.vy;
    let done = b.left <= 0;
    if (blocked(s.map, b.x, b.y)) {
      done = true;
      const t = tileAt(s.map, b.x, b.y), o = b.mine && !b.blast && s.things.find(o => o.t === t);
      if (o) hitThing(s, o, b.damage);
      if (b.blast) { b.x -= b.vx; b.y -= b.vy; }
    } else if (b.mine) {
      for (const f of [...s.foes]) {
        if (b.hits.includes(f.id) || Math.hypot(f.x - b.x, f.y - b.y) > f.r + b.r) continue;
        if (b.blast) { done = true; break; }
        b.hits.push(f.id);
        hurtFoe(s, f, gunHurts(s, f, b.damage), Math.atan2(b.vy, b.vx), 5);
        if (b.hits.length > b.pierce) { done = true; break; }
      }
    } else if (Math.hypot(s.me.x - b.x, s.me.y - b.y) <= s.me.r + b.r) { hurtMe(s, b.damage); done = true; }
    if (!done) continue;
    b.done = true;
    if (b.blast) blast(s, b); else say(s, 'spark', b.x, b.y);
  }
  s.balls = s.balls.filter(b => !b.done);
}
const gunHurts = (s, f, damage) => Math.round(damage * (s.data.cave.foes[f.kind].gunPct ?? 100) / 100); // CAVE-19
function blast(s, b) {
  say(s, 'blast', b.x, b.y, { r: b.blast });
  for (const f of [...s.foes]) if (Math.hypot(f.x - b.x, f.y - b.y) <= b.blast + f.r) hurtFoe(s, f, gunHurts(s, f, b.damage), Math.atan2(f.y - b.y, f.x - b.x), 10);
  for (const o of [...s.things]) { const [x, y] = middle(s.map, o.t); if (Math.hypot(x - b.x, y - b.y) <= b.blast) hitThing(s, o, b.damage); }
}

function hurtFoe(s, f, damage, angle, push) {
  f.hp -= damage; f.hitAt = s.tick; f.awake = true;
  if (!s.data.cave.foes[f.kind].heavy) { f.pushX += Math.cos(angle) * push; f.pushY += Math.sin(angle) * push; }
  if (f.hp > 0) return;
  s.foes = s.foes.filter(x => x !== f);
  s.beaten++;
  say(s, 'beaten', f.x, f.y, { kind: f.kind });
  const C = s.data.cave, F = C.foes[f.kind], [x, y] = blocked(s.map, f.x, f.y) ? [s.me.x, s.me.y] : [f.x, f.y]; // over a rock or in a wall: by you
  for (let i = 0; i < (F.splits || 0); i++) {
    const o = { x: f.x, y: f.y, r: s.data.cave.foes[F.into].radiusPx };
    moveBody(s.map, o, i % 2 ? 7 : -7, 0);
    addFoe(s, F.into, o.x, o.y);
    Object.assign(s.foes[s.foes.length - 1], { awake: true, phase: 'rest', left: ticks(s, 0.5) });
  }
  if (F.boss) { // CAVE-19: the chest opens now, and what it called for goes
    s.bossBeaten = true;
    for (const o of s.foes) if (o.called) say(s, 'beaten', o.x, o.y, { kind: o.kind });
    s.foes = s.foes.filter(o => !o.called);
    for (let i = 0; i < F.goldDrops; i++) { const a = i * TAU / F.goldDrops, o = { x, y, r: 4 }; moveBody(s.map, o, Math.cos(a) * 26, Math.sin(a) * 26); s.drops.push({ kind: i % 4 ? 'gold' : 'pack', x: o.x, y: o.y, n: i % 4 ? goldOf(s) * 4 : 0, at: s.tick }); }
    say(s, 'bossBeaten', f.x, f.y);
    return;
  }
  if (f.kind === 'slimelet' && ((s.things.length && s.special !== 'infested') || s.foes.length)) return; // the slime already had its drop and its look; but the last one always finds the way (CAVE-6)
  if (f.kind !== 'slimelet') drop(s, C.drops[f.kind] ? f.kind : 'foe', x, y);
  lookForWay(s, tileAt(s.map, x, y));
}
function hitThing(s, o, damage) {
  o.hp -= damage; o.hitAt = s.tick;
  const [x, y] = middle(s.map, o.t);
  if (o.hp > 0) { say(s, 'chip', x, y, { kind: o.kind }); return; }
  s.things = s.things.filter(z => z !== o);
  s.map.block[o.t] = 0;
  s.smashed++;
  say(s, 'smash', x, y, { kind: o.kind });
  drop(s, s.special === 'treasure' ? 'treasure' : 'smash', x, y);
  lookForWay(s, o.t);
}

function drop(s, from, x, y) {
  const C = s.data.cave;
  const all = Object.values(C.drops[from]).reduce((a, b) => a + b), luck = Math.max(1, Math.min(1 + s.gear.charm * C.gear.charm.pct / 100, C.mostDropPct / all));
  let roll = rand(s.loot) * 100 / luck;
  for (const [kind, pct] of Object.entries(C.drops[from])) {
    roll -= pct;
    if (roll < 0) { s.drops.push({ kind, x, y, n: kind === 'gold' ? goldOf(s) : 0, at: s.tick }); return; }
  }
}

// CAVE-6: each thing smashed or foe beaten may uncover the way down, more likely each time; the last one always does.
function lookForWay(s, t) {
  const W = s.data.cave.way, last = s.data.cave.levels;
  if (s.level >= last || s.way) return;
  s.tried++;
  const sure = !s.foes.length && (!s.things.length || s.special === 'infested');
  if (s.special === 'infested' && !sure) return; // CAVE-17
  if (!sure && (s.tried < W.least || rand(s.loot) * 100 >= W.pct + W.pctEach * (s.tried - W.least))) return;
  // The nearest clear tile, so it never lies on the ladder up or the chest.
  const d = steps(s.map, t);
  let at = -1;
  for (let k = 0; k < d.length; k++) if (d[k] >= 0 && k !== s.up && k !== s.chest.t && (at < 0 || d[k] < d[at])) at = k;
  const room = last - s.level; // CAVE-7: a hole needs at least its shortest fall below it
  let falls = room >= W.holeFalls[0] && rand(s.loot) * 100 < W.holePct ? W.holeFalls[0] + randInt(s.loot, W.holeFalls[1] - W.holeFalls[0] + 1) : 0;
  if (falls > room) falls = room;
  s.way = { t: at, falls };
  const [x, y] = middle(s.map, at);
  say(s, 'way', x, y, { hole: !!falls });
}

function hurtMe(s, damage) {
  const m = s.me;
  if (s.tick - m.hurtAt < ticks(s, s.data.cave.safeSec)) return; // CAVE-4
  m.hurtAt = s.tick;
  const n = Math.max(1, Math.round(damage * (1 - s.gear.coat * s.data.cave.gear.coat.pct / 100))); // CAVE-16
  if (!s.god) m.hp -= n;
  say(s, 'ouch', m.x, m.y, { n });
}

// CAVE-9: crabs scuttle, slimes hop, snakes strike and skeletons throw; strikes and throws show first.
function moveFoe(s, f) {
  const F = s.data.cave.foes[f.kind], m = s.me, d = Math.hypot(m.x - f.x, m.y - f.y), land = landOf(s, f), field = F.moves === 'flies' ? s.airField : s.field;
  if (f.pushX || f.pushY) {
    moveBody(land, f, f.pushX * 0.25, f.pushY * 0.25);
    f.pushX *= 0.75; f.pushY *= 0.75;
    if (Math.abs(f.pushX) + Math.abs(f.pushY) < 0.1) f.pushX = f.pushY = 0;
  }
  const away = field[tileAt(s.map, f.x, f.y)];
  if (!f.awake) { if (away >= 0 && away <= s.data.cave.wakeTiles) { f.awake = true; say(s, F.boss ? 'boss' : 'wake', f.x, f.y); } else return; }
  if (F.boss) { moveBoss(s, f, F, d); return; }
  f.left--;
  if (f.phase === 'warn') {
    if (f.left > 0) return;
    if (F.burst) { // all round it: be outside the ring
      if (d <= F.burst.radiusPx + m.r && clearLine(s.map, f.x, f.y, m.x, m.y)) hurtMe(s, Math.round(F.burst.damage * s.is.foeHurt));
      say(s, 'burst', f.x, f.y, { r: F.burst.radiusPx, kind: f.kind });
      f.phase = 'go'; f.left = ticks(s, F.goSec);
    } else if (F.throws) {
      const T = F.throws;
      s.balls.push({ mine: false, x: f.x, y: f.y - 4, vx: f.dx * T.speedPxPerSec / s.hz, vy: f.dy * T.speedPxPerSec / s.hz, r: T.radiusPx, damage: Math.round(T.damage * s.is.foeHurt), left: Math.round(T.rangePx * 1.5 / T.speedPxPerSec * s.hz) });
      f.phase = 'go'; f.left = ticks(s, F.goSec);
    } else { f.phase = 'strike'; f.left = ticks(s, F.strike.sec); }
    return;
  }
  if (f.phase === 'strike') {
    moveBody(s.map, f, f.dx * F.strike.speedPxPerSec / s.hz, f.dy * F.strike.speedPxPerSec / s.hz);
    if (f.left <= 0) { f.phase = 'go'; f.left = ticks(s, F.goSec); }
    return;
  }
  const A = F.strike || F.throws || F.burst;
  if (A && s.tick >= f.ready && d <= A.rangePx && clearLine(s.map, f.x, f.y, m.x, m.y)) {
    f.phase = 'warn'; f.left = ticks(s, A.warnSec); f.ready = s.tick + ticks(s, A.everySec);
    f.dx = (m.x - f.x) / (d || 1); f.dy = (m.y - f.y) / (d || 1); // where you are now: step aside
    f.face = f.dx < 0 ? -1 : 1;
    say(s, 'warn', f.x, f.y, { kind: f.kind });
    return;
  }
  if (f.left <= 0) {
    f.phase = f.phase === 'go' && F.restSec ? 'rest' : 'go';
    f.left = ticks(s, f.phase === 'go' ? F.goSec : F.restSec);
    if (F.flame && f.phase === 'rest') s.flames.push({ x: f.x, y: f.y, left: ticks(s, F.flame.sec), r: F.flame.radiusPx, damage: Math.round(F.flame.damage * s.is.foeHurt) }); // where it lands
  }
  if (f.phase === 'rest' || d < f.r + m.r) return;
  let [dx, dy] = d < 24 || away < 0 || F.moves === 'drifts' ? [(m.x - f.x) / d, (m.y - f.y) / d] : downhill(land, field, f.x, f.y);
  if (F.weave && d > 20) { const a = Math.sin(s.tick / s.hz * 5 + f.id * 2) * F.weave, c = Math.cos(a), n = Math.sin(a); [dx, dy] = [dx * c - dy * n, dx * n + dy * c]; }
  if (Math.abs(dx) > 0.2) f.face = dx < 0 ? -1 : 1;
  moveBody(land, f, dx * F.speedPxPerSec / s.hz, dy * F.speedPxPerSec / s.hz, true);
}

// CAVE-19: it walks at you, then does one of three things, each shown first: a charge that leaves it dazed, a slam
// that leaves a ring of fire, or a fan of bones. It never does the same thing three times running. At two marks of its health it calls for help.
const clearRound = (map, m, r) => [[-r, 0], [r, 0], [0, -r], [0, r], [-r, -r], [r, -r], [-r, r], [r, r]].every(([a, b]) => !blocked(map, m.x + a, m.y + b));
const MOVES = ['charge', 'slam', 'throws'];
function moveBoss(s, f, F, d) {
  const m = s.me, left = f.hp / f.most * 100, angry = left <= F.angryPct, step = v => moveBody(s.air, f, f.dx * v / s.hz, f.dy * v / s.hz);
  for (const o of [...s.things]) { const [x, y] = middle(s.map, o.t); if (Math.hypot(x - f.x, y - f.y) < f.r + 7) hitThing(s, o, 9999); } // rocks don't stop it
  f.left--;
  const rest = () => { f.phase = 'go'; f.left = ticks(s, angry ? F.angryGoSec : F.goSec); };
  if (f.phase === 'warn') {
    if (f.left > 0) return;
    if (f.move === 'charge') { f.phase = 'charge'; f.left = ticks(s, F.charge.sec); return; }
    if (f.move === 'slam') {
      const S = F.slam;
      if (d <= S.radiusPx + m.r) hurtMe(s, Math.round(S.damage * s.is.foeHurt));
      say(s, 'burst', f.x, f.y, { r: S.radiusPx, kind: f.kind });
      for (let i = 0; i < S.flames; i++) { const a = i * TAU / S.flames, x = f.x + Math.cos(a) * S.radiusPx * 0.75, y = f.y + Math.sin(a) * S.radiusPx * 0.75; if (!blocked(s.map, x, y)) s.flames.push({ x, y, left: ticks(s, S.flameSec), r: S.flameRadiusPx, damage: Math.round(S.flameDamage * s.is.foeHurt) }); }
    } else {
      const T = F.throws, n = angry ? T.angryCount : T.count, face = Math.atan2(f.dy, f.dx);
      for (let i = 0; i < n; i++) { const a = face + (i / (n - 1) - 0.5) * T.spreadDeg * Math.PI / 180; s.balls.push({ mine: false, x: f.x, y: f.y - 4, vx: Math.cos(a) * T.speedPxPerSec / s.hz, vy: Math.sin(a) * T.speedPxPerSec / s.hz, r: T.radiusPx, damage: Math.round(T.damage * s.is.foeHurt), left: Math.round(T.rangePx * 1.5 / T.speedPxPerSec * s.hz) }); }
    }
    rest(); return;
  }
  if (f.phase === 'charge') {
    if (!step(F.charge.speedPxPerSec) || f.left <= 0) { f.phase = 'dazed'; f.left = ticks(s, F.charge.dazedSec); say(s, 'burst', f.x, f.y, { r: 12, kind: f.kind }); }
    return;
  }
  if (f.phase === 'dazed') { if (f.left <= 0) rest(); return; }
  f.dx = (m.x - f.x) / (d || 1); f.dy = (m.y - f.y) / (d || 1);
  if (Math.abs(f.dx) > 0.2) f.face = f.dx < 0 ? -1 : 1;
  if (f.called < F.calls.at.length && left <= F.calls.at[f.called]) {
    f.called++;
    for (let i = 0; i < F.calls.count; i++) {
      const a = i * TAU / F.calls.count, o = { x: f.x, y: f.y, r: 5 };
      moveBody(s.air, o, Math.cos(a) * 30, Math.sin(a) * 30);
      addFoe(s, F.calls.kind, o.x, o.y); Object.assign(s.foes[s.foes.length - 1], { awake: true, called: true });
    }
    say(s, 'calls', f.x, f.y);
  }
  if (f.left > 0) { if (d > f.r + m.r) step(F.speedPxPerSec); return; }
  // Never a slam at someone it has shut in against a wall: there is no way out of that one.
  const shut = d < F.slam.shutPx && !clearRound(s.map, m, F.slam.wallPx);
  const from = MOVES.filter(k => !(k === f.move && f.again) && !(k === 'slam' && shut)), next = from[randInt(s.mind, from.length)];
  f.again = next === f.move; f.move = next;
  f.phase = 'warn'; f.left = ticks(s, F[next].warnSec);
  say(s, 'warn', f.x, f.y, { kind: f.kind });
}

// Foes don't stand inside each other.
function spread(s) {
  for (let i = 0; i < s.foes.length; i++) for (let j = i + 1; j < s.foes.length; j++) {
    const a = s.foes[i], b = s.foes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), gap = a.r + b.r - d;
    if (gap <= 0) continue;
    const ux = d > 1e-6 ? dx / d : 1, uy = d > 1e-6 ? dy / d : 0, k = Math.min(gap / 2, 1);
    moveBody(a.awake ? landOf(s, a) : s.map, a, -ux * k, -uy * k); moveBody(b.awake ? landOf(s, b) : s.map, b, ux * k, uy * k); // asleep, a ghost stays on the floor: in a wall nothing would wake it
  }
}
// CAVE-18: the fire a fire slime leaves where it lands.
function burn(s) {
  for (const o of s.flames) { o.left--; if (Math.hypot(o.x - s.me.x, o.y - s.me.y) <= o.r + s.me.r - 2) hurtMe(s, o.damage); }
  s.flames = s.flames.filter(o => o.left > 0);
}
function touch(s) {
  for (const f of s.foes) if (Math.hypot(f.x - s.me.x, f.y - s.me.y) <= f.r + s.me.r) hurtMe(s, Math.round((f.phase === 'charge' ? s.data.cave.foes[f.kind].charge.damage : s.data.cave.foes[f.kind].touch) * s.is.foeHurt));
}

function pickUp(s) {
  const C = s.data.cave, m = s.me;
  for (const o of s.drops) {
    const d = Math.hypot(m.x - o.x, m.y - o.y);
    if (s.tick - o.at < ticks(s, 0.25) || d > C.pickupPx) continue;
    if ((C.heals[o.kind] && m.hp >= m.maxHp) || (o.kind === 'powder' && s.shots >= shotsMost(s))) continue; // it waits for you
    if (d > 6) { o.x += (m.x - o.x) / d * 2.4; o.y += (m.y - o.y) / d * 2.4; continue; }
    o.got = true;
    if (o.kind === 'gold') s.gold += o.n;
    else if (C.heals[o.kind]) m.hp = Math.min(m.maxHp, m.hp + C.heals[o.kind]);
    else s.shots = Math.min(shotsMost(s), s.shots + C.powderShots);
    say(s, 'got', m.x, m.y, { kind: o.kind });
  }
  s.drops = s.drops.filter(o => !o.got);
  if (s.chest.open || s.chest.t < 0) return;
  const [x, y] = middle(s.map, s.chest.t);
  if (Math.hypot(x - m.x, y - m.y) > 12) return;
  if (!bossOf(s)) openChest(s, x, y);
  else if (s.tick - s.lockedAt > ticks(s, 3)) { s.lockedAt = s.tick; say(s, 'locked', x, y); } // CAVE-19
}

export const bossOf = s => s.foes.find(f => s.data.cave.foes[f.kind].boss) || null; // CAVE-19
export const shotsMost = s => s.data.cave.shotsMax + s.gear.pouch * s.data.cave.gear.pouch.shots;

// CAVE-11: a small prize on the way down, the treasure at the bottom.
function openChest(s, x, y) {
  const C = s.data.cave;
  s.chest.open = true;
  let prize;
  if (s.level === C.levels) { prize = 'treasure'; s.gold += treasureWorth(s); s.treasure = true; }
  else {
    const due = swordsDue(s);
    if (due > s.sword) { prize = 'sword'; s.sword = due; }
    else { prize = drawPrize(s); give(s, prize); }
  }
  s.chest.prize = prize;
  say(s, 'chest', x, y, { prize });
}
