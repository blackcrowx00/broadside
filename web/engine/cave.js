// The cave, on foot (CAVE rules): a trip down 25 levels with a sword and one gun.
// Pure and seeded like the sea: caveStep(s, input) moves it on by one tick, and the same seed and inputs
// give the same trip. input: { mx, my, fire }.
import { makeRng, streamSeed, rand, randInt, pickWeighted } from './rng.js';
import { makeLevel, levelNumbers, WALL, THING } from './cavegen.js';
import { setSpot, dealOf, bossAt, nextBoss, relicFor } from './cavespots.js';
import { STONE, setPuzzle, pullLever, pushStone, stonesHome } from './cavepuzzle.js';
import { setSite, siteNear, siteDo, sail } from './cavesites.js';
import { WATER, moveBody, tileAt, middle, steps, downhill, clearLine, blocked } from './walk.js';

const TAU = Math.PI * 2;
const turnBetween = (a, b) => Math.abs(((a - b) % TAU + TAU + Math.PI) % TAU - Math.PI);
const ticks = (s, sec) => Math.round(sec * s.hz);
const say = (s, k, x, y, more) => { if (s.ev.length < 200) s.ev.push({ k, x, y, ...more }); };

export function createCave(data, { seed = 1, gun = 'swivel', level = 1, god = false, start = false, trip = null, relics = [], day = '' } = {}) {
  const C = data.cave;
  if (!C.guns[gun]) throw new Error(`no such gun: ${gun}`);
  const s = {
    data, seed: seed >>> 0, hz: data.sim.tickHz, god, gun, mode: 'walk', ending: '', tick: 0, uid: 0,
    loot: makeRng(streamSeed(seed, 'cave loot')), mind: makeRng(streamSeed(seed, 'cave foes')),
    me: { x: 0, y: 0, r: data.foot.radiusPx, hp: C.health, maxHp: C.health, face: Math.PI / 2, moving: false, swingAt: -99, swingFace: 0, hurtAt: -999, firedAt: -999 },
    sword: 1, arm: 'sword', ore: 0, bombs: C.bombs.start, food: 0, gear: Object.fromEntries(Object.keys(C.gear).map(k => [k, 0])), shots: C.shotsStart, gold: 0, smashed: 0, beaten: 0, treasure: false, bossBeaten: false, bosses: 0, lockedAt: -999, deepest: 0, found: false, have: [...relics], relics: [], day, ev: [],
  };
  s.from = Math.min(Math.max(level | 0, 1), start ? C.levels : C.deep.most);
  if (trip) { // CAVE-23: a kept trip goes on, at the start of its level
    const { hp, maxHp, loot, mind, uid, gear, from, shots, sword, arm, ore, bombs, food, bosses, gold, smashed, beaten, deepest, tick, treasure, bossBeaten } = trip;
    Object.assign(s, { from, shots, sword, arm, ore, bombs, food, bosses, gold, smashed, beaten, deepest, tick, treasure, bossBeaten, day: trip.day, uid, gear: { ...gear }, loot: { s: loot }, mind: { s: mind } });
    arrive(s, trip.level);
    if (trip.found) { s.found = true; s.relic = null; } // CAVE-36: this level's relic is in the museum already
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
  Object.assign(s, { level, is: levelNumbers(s.data.cave, level), layout: L.layout, special: L.special, map: L.map, up: L.up, chest: { t: L.chest, open: false }, things: L.things, foes: [], drops: [], balls: [], flames: [], lit: [], bombAt: -999, traps: L.traps, secret: L.secret, arm0: L.arm, way: null, tried: 0, levelAt: s.tick });
  // What flies goes over the things to smash; what drifts goes through walls too, but never off the map (CAVE-18).
  s.air = { ...L.map, block: L.map.block.map(v => (v === THING || v === STONE || v === WATER ? 0 : v)) };
  s.haze = { ...L.map, block: L.map.block.map((_, t) => (t % L.map.w === 0 || t % L.map.w === L.map.w - 1 || t < 2 * L.map.w || t >= L.map.w * (L.map.h - 1) ? WALL : 0)) };
  for (const f of L.foes) addFoe(s, f.kind, f.x, f.y);
  setPuzzle(s, L.puzzle); setSpot(s, L.spot); layIsle(s, setSite(s, L)); if (L.mimic) addFoe(s, 'mimic', L.mimic.x, L.mimic.y); // CAVE-31 to CAVE-33
  s.relic = null; s.found = false; if (L.relic >= 0) { const id = relicFor(s.data.cave, s.seed, level, s.have); if (id) s.relic = { t: L.relic, id }; } // CAVE-36
  if (L.thief) addFoe(s, 'monkey', L.thief.x, L.thief.y); // CAVE-34
  [s.me.x, s.me.y] = middle(s.map, L.map.block[L.up + L.map.w] === 0 ? L.up + L.map.w : L.up);
  s.me.face = Math.PI / 2;
  s.bird = { x: s.me.x - 10, y: s.me.y, face: 1, ready: 0, drop: null }; // CAVE-35
  s.me.hurtAt = s.tick; // a moment to look round
  if (s.arm0 && s.arm0.kind === s.arm) s.arm0.kind = 'sword'; // CAVE-24: never the one you hold
  s.deepest = Math.max(s.deepest, level);
  s.near = -1;
  say(s, 'arrive', s.me.x, s.me.y);
}

export const hidden = (s, f) => !f.awake && !!s.data.cave.foes[f.kind].hides; // CAVE-33: it still looks like a chest
const landOf = (s, f) => ({ flies: s.air, crushes: s.air, drifts: s.haze })[s.data.cave.foes[f.kind].moves] || s.map;
const goldOf = s => Math.ceil(s.is.goldEach * (s.special ? s.data.cave.special[s.special].goldTimes : (s.site && s.data.cave.sites.kinds[s.site].goldTimes) || 1) * (dealOf(s).goldTimes || 1)); // whole coins only: a trip with half a one would not be kept

// CAVE-22: a trip that starts lower down finds its first chest, with the sword for that depth, a few steps from the ladder.
function chestNear(s) {
  if (s.from === 1 || s.level !== s.from || s.level === s.data.cave.levels || s.sword >= swordsDue(s)) return;
  const d = steps(s.map, tileAt(s.map, s.me.x, s.me.y));
  for (const far of [3, 2, 4, 5]) { const t = d.findIndex((v, k) => v === far && k !== s.up && freeSpot(s, k)); if (t >= 0) { s.chest.t = t; return; } }
}
// CAVE-11: the treasure pays for the levels this trip came down: all of it from the top, a fifth of it from the last place.
export const treasureWorth = s => { const C = s.data.cave; return Math.round(C.treasureGold * (C.levels - s.from + 1) / C.levels); };
const swordsDue = s => s.data.cave.swords.filter(w => w.level <= s.level).length; // CAVE-15: a fall past its level doesn't lose it
const drawPrize = s => { const C = s.data.cave; return pickWeighted(s.loot, Object.fromEntries(Object.entries(C.chest.mix).filter(([k]) => !C.gear[k] || s.gear[k] < C.gear[k].most))); };
function give(s, prize, fill = false) { // CAVE-11, CAVE-16; `fill` is powder only
  const C = s.data.cave;
  if (C.gear[prize] && !fill) s.gear[prize]++;
  if (prize === 'health') { s.me.maxHp += C.chest.maxHealth; s.me.hp = Math.min(s.me.maxHp, s.me.hp + C.chest.maxHealth * 2); }
  else if (prize === 'pouch') s.shots = shotsMost(s);
}

function addFoe(s, kind, x, y) {
  const f = s.data.cave.foes[kind], hp = Math.round(f.hp * s.is.foeHp);
  s.foes.push({ id: ++s.uid, kind, x, y, r: f.radiusPx, hp, awake: false, phase: 'go', left: ticks(s, f.goSec * (0.5 + rand(s.mind))), ready: s.tick + ticks(s, 0.8), dx: 0, dy: 0, face: 1, hitAt: -99, pushX: 0, pushY: 0, ...(f.boss && { most: hp, called: 0, move: '', again: false }) });
}

const freeSpot = (s, t) => !s.traps.some(o => o.t === t) && !(s.arm0 && s.arm0.t === t) && !(s.spot && s.spot.t === t) && !(s.relic && s.relic.t === t) && !s.keep.has(t);
// CAVE-24, CAVE-27: the weapon in the hand: the sword of its strength, by its kind, and how often it was sharpened.
export const sharpOf = s => Math.min(s.data.cave.sharpen.most, Math.floor(s.ore / s.data.cave.sharpen.ore));
export function weaponOf(s, kind = s.arm) {
  const C = s.data.cave, W = C.swords[s.sword - 1], A = C.arms[kind], sharp = sharpOf(s);
  return { kind, name: A.name ? `${C.tiers[s.sword - 1]} ${A.name}` : W.name, what: A.what, art: W.art.replace('sword', A.art), sweep: W.sweep, sharp,
    damage: Math.round(W.damage * A.damageTimes * (1 + sharp * C.sharpen.pct / 100) * (dealOf(s).bladeTimes || 1)), reachPx: W.reachPx + A.reachMorePx, arcDeg: A.arcDeg || W.arcDeg, everySec: W.everySec * A.everyTimes, pushPx: W.pushPx * A.pushTimes };
}
// CAVE-25: what a row of spikes is doing: 'down', 'warn' (the tips show) or 'up'.
export function trapNow(s, o, later = 0) {
  const T = s.data.cave.traps, all = T.downSec + T.warnSec + T.upSec, at = ((s.tick + later) / s.hz + o.phase * all) % all;
  return at < T.downSec ? 'down' : at < T.downSec + T.warnSec ? 'warn' : 'up';
}

// CAVE-39: the lever beside you that can still be pulled, or undefined.
export const leverNear = s => s.puzzle && !s.puzzle.open ? s.puzzle.levers.find(o => { const [x, y] = middle(s.map, o.t); return !o.down && Math.hypot(x - s.me.x, y - s.me.y) <= s.data.foot.reachPx; }) : undefined;
// What the button by the pirate does now: 'down', 'hole', 'up', 'take', 'lever' or null (CAVE-6, CAVE-7, CAVE-12, CAVE-24).
export function caveNear(s) {
  const by = t => { const [x, y] = middle(s.map, t); return Math.hypot(x - s.me.x, y - s.me.y) <= s.data.foot.reachPx; };
  if (s.mode !== 'walk') return null;
  if (s.aboard) return siteNear(s);
  if (s.way && by(s.way.t)) return s.way.falls ? 'hole' : 'down';
  if (by(s.up)) return 'up';
  if (s.arm0 && by(s.arm0.t)) return 'take';
  if (leverNear(s)) return 'lever';
  if (siteNear(s)) return siteNear(s); // CAVE-41, CAVE-42
  return s.spot && by(s.spot.t) && !(s.spot.kind === 'shrine' && s.deal) ? s.spot.kind : null;
}
// CAVE-31: '' if this one can be bought now, or why not: 'sold', 'gold' or 'full'.
export function whyNot(s, w) {
  const C = s.data.cave;
  if (w.sold) return 'sold';
  if ({ bomb: s.bombs >= C.bombs.most, food: s.food >= C.food.most, powder: s.shots >= shotsMost(s), whetstone: sharpOf(s) >= C.sharpen.most, gear: w.gear && s.gear[w.gear] >= C.gear[w.gear].most }[w.kind]) return 'full';
  return s.gold < w.price ? 'gold' : '';
}
function buy(s, w) {
  if (!w || whyNot(s, w)) return false;
  s.gold -= w.price; w.sold = true;
  if (w.kind === 'bomb') s.bombs++;
  else if (w.kind === 'food') s.food++;
  else if (w.kind === 'whetstone') s.ore += s.data.cave.sharpen.ore;
  else give(s, w.kind === 'powder' ? 'pouch' : w.gear, w.kind === 'powder');
  say(s, 'bought', s.me.x, s.me.y, { kind: w.kind });
  return true;
}
// CAVE-32: take the shrine's deal. The Hungry Idol has nothing to give once the way is open.
export const dealOpen = s => !s.deal && !(s.data.cave.deals[s.spot.deal].costPct && s.way);
function strike(s) {
  if (!dealOpen(s)) return false;
  s.deal = s.spot.deal;
  const D = dealOf(s);
  if (D.hurtTimes) s.is = { ...s.is, foeHurt: s.is.foeHurt * D.hurtTimes };
  if (D.costPct) { if (!s.god) s.me.hp = Math.max(1, Math.round(s.me.hp * (1 - D.costPct / 100))); lookForWay(s, tileAt(s.map, s.me.x, s.me.y), true); }
  say(s, 'deal', s.me.x, s.me.y, { kind: s.deal });
  return true;
}

// 'buy': the trader's ware number i. 'deal': the shrine's. 'met': been there. 'take': swap weapons with the one on the floor. 'down': take the ladder or the hole. 'leave': climb out. 'quit': give up. True if it was done.
export function caveCommand(s, cmd, i = 0) {
  const near = caveNear(s);
  if (s.mode !== 'walk') return false;
  if (cmd === 'down' && (near === 'down' || near === 'hole')) {
    const falls = s.way.falls, C = s.data.cave;
    arrive(s, Math.min(C.deep.most, s.level + (falls || 1)));
    if (falls) { if (!s.god) s.me.hp = Math.max(1, s.me.hp - falls * C.way.fallDamage); say(s, 'fell', s.me.x, s.me.y, { n: falls }); } // CAVE-7: never fatal
    return true;
  }
  if (cmd === 'take' && near === 'take') { [s.arm, s.arm0.kind] = [s.arm0.kind, s.arm]; say(s, 'took', s.me.x, s.me.y, { kind: s.arm }); return true; }
  if (['raft', 'shore', 'cart'].includes(cmd) && near === cmd) { siteDo(s, cmd); say(s, cmd, s.me.x, s.me.y); return true; }
  if (cmd === 'lever' && near === 'lever') { if (pullLever(s, leverNear(s))) openVault(s); return true; }
  if (cmd === 'buy' && near === 'trader') return buy(s, s.spot.wares[i]);
  if (cmd === 'deal' && near === 'shrine') return strike(s);
  if (cmd === 'met' && s.spot) { s.spot.met = true; return true; }
  if (cmd === 'leave' && near === 'up') { over(s, 'out'); return true; }
  if (cmd === 'quit') { over(s, 'quit'); return true; }
  return false;
}
const over = (s, ending) => { s.mode = 'over'; s.ending = ending; };

// CAVE-12, CAVE-21: how a finished trip went. All its gold if you climbed out, part of it if not.
export function caveResults(s) {
  const out = s.ending === 'out', C = s.data.cave;
  return { ending: s.ending, level: s.level, deepest: s.deepest, found: s.gold, gold: out ? s.gold : Math.floor(s.gold * C.keepPct / 100), from: s.from, treasure: s.treasure, boss: s.bossBeaten, bosses: s.bosses, sword: weaponOf(s).name, sharp: sharpOf(s), gear: { ...s.gear }, smashed: s.smashed, beaten: s.beaten, sec: s.tick / s.hz, seed: s.seed, relics: [...s.relics], day: s.day };
}

export function caveStep(s, input) {
  if (s.mode !== 'walk') return s;
  s.tick++;
  walk(s, input);
  if (s.tick % 6 === 1 || s.near !== tileAt(s.map, s.me.x, s.me.y)) { s.near = tileAt(s.map, s.me.x, s.me.y); s.field = steps(s.map, s.near); s.airField = steps(s.air, s.near); }
  swing(s);
  if (input.fire) fire(s);
  if (input.bomb) dropBomb(s);
  if (input.eat) eat(s);
  moveBalls(s);
  for (const f of s.foes) moveFoe(s, f);
  fuses(s);
  burn(s);
  spikes(s);
  spread(s);
  touch(s);
  birdStep(s);
  pickUp(s);
  if (s.puzzle) riddle(s);
  if (s.me.hp <= 0) { s.me.hp = 0; say(s, 'dead', s.me.x, s.me.y); over(s, 'dead'); }
  return s;
}

function walk(s, { mx = 0, my = 0 }) {
  const m = s.me, d = Math.hypot(mx, my), v = s.data.foot.speedPxPerSec * (1 + s.gear.boots * s.data.cave.gear.boots.pct / 100) / s.hz / Math.max(1, d);
  if (s.aboard) { sail(s, mx, my, v, (f, damage) => { if (!hidden(s, f)) hurtFoe(s, f, damage, m.face, 12); }); return; }
  m.moving = d > 0;
  if (!(d > 0)) return;
  m.face = Math.atan2(my, mx);
  moveBody(s.map, m, mx * v, my * v, true);
  if (s.puzzle && !s.puzzle.open && pushStone(s, mx, my, t => canLie(s, t))) openVault(s);
}

// Everything that can be smashed: the things on the floor, and a cracked wall (CAVE-26).
const solid = s => (s.secret ? [...s.things, s.secret] : [...s.things]);

// CAVE-5: the sword swings by itself at a foe in reach on any side, or at something to smash ahead.
function swing(s) {
  const m = s.me, W = weaponOf(s);
  if (s.tick - m.swingAt < ticks(s, W.everySec)) return;
  let at = null, near = Infinity;
  for (const f of s.foes) {
    if (hidden(s, f)) continue; // CAVE-33
    const d = Math.hypot(f.x - m.x, f.y - m.y) - f.r;
    if (d <= W.reachPx && d < near && clearLine(landOf(s, f), m.x, m.y, f.x, f.y)) { near = d; at = [f.x, f.y]; }
  }
  if (!at) for (const o of solid(s)) {
    const [x, y] = middle(s.map, o.t), d = Math.hypot(x - m.x, y - m.y);
    if (d <= W.reachPx && d < near && turnBetween(Math.atan2(y - m.y, x - m.x), m.face) < 1.1) { near = d; at = [x, y]; }
  }
  if (!at) return;
  const face = Math.atan2(at[1] - m.y, at[0] - m.x), half = W.arcDeg * Math.PI / 360, dmg = W.damage;
  m.swingAt = s.tick; m.swingFace = face;
  say(s, 'swing', m.x, m.y, { face });
  const inArc = (x, y, r) => Math.hypot(x - m.x, y - m.y) - r <= W.reachPx && turnBetween(Math.atan2(y - m.y, x - m.x), face) <= half;
  for (const f of [...s.foes]) if (!hidden(s, f) && inArc(f.x, f.y, f.r) && clearLine(landOf(s, f), m.x, m.y, f.x, f.y)) hurtFoe(s, f, dmg, Math.atan2(f.y - m.y, f.x - m.x), W.pushPx);
  for (const o of solid(s)) { const [x, y] = middle(s.map, o.t); if (inArc(x, y, 0)) hitThing(s, o, dmg); }
}

// CAVE-8: fired at the nearest foe in sight and in range, or straight ahead.
function fire(s) {
  const m = s.me, C = s.data.cave, G = C.guns[s.gun];
  if (dealOf(s).noGun || s.shots <= 0 || s.tick - m.firedAt < ticks(s, C.fireGapSec)) return;
  s.shots--; m.firedAt = s.tick;
  let face = m.face, near = G.rangePx, hit = 0;
  for (const f of s.foes) {
    const d = Math.hypot(f.x - m.x, f.y - m.y);
    if (!hidden(s, f) && d < near && clearLine(s.map, m.x, m.y, f.x, f.y)) { near = d; hit = d; face = Math.atan2(f.y - m.y, f.x - m.x); }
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
    let done = b.left <= 0, struck = false;
    if (blocked(s.map, b.x, b.y) && s.map.block[tileAt(s.map, b.x, b.y)] !== WATER) {
      done = struck = true;
      const t = tileAt(s.map, b.x, b.y), o = b.mine && !b.blast && solid(s).find(o => o.t === t);
      if (o) hitThing(s, o, b.damage);
      if (b.blast) { b.x -= b.vx; b.y -= b.vy; }
    } else if (b.mine) {
      for (const f of [...s.foes]) {
        if (b.hits.includes(f.id) || Math.hypot(f.x - b.x, f.y - b.y) > f.r + b.r) continue;
        if (b.blast) { done = true; break; }
        b.hits.push(f.id);
        hurtFoe(s, f, gunHurts(s, f, b.damage), Math.atan2(b.vy, b.vx), 5);
        if (b.hits.length > b.pierce) { done = struck = true; break; }
        say(s, 'spark', b.x, b.y); // it flies on: this hit is heard here (SND-1)
      }
    } else if (Math.hypot(s.me.x - b.x, s.me.y - b.y) <= s.me.r + b.r) { hurtMe(s, b.damage); done = struck = true; }
    if (!done) continue;
    b.done = true;
    if (b.blast) blast(s, b); else say(s, struck ? 'spark' : 'spent', b.x, b.y); // 'spent': it ran out in the open air (SND-1)
  }
  s.balls = s.balls.filter(b => !b.done);
}
const gunHurts = (s, f, damage) => Math.round(damage * (s.data.cave.foes[f.kind].gunPct ?? 100) / 100); // CAVE-19
function blast(s, b) {
  say(s, 'blast', b.x, b.y, { r: b.blast });
  for (const f of [...s.foes]) if (Math.hypot(f.x - b.x, f.y - b.y) <= b.blast + f.r) hurtFoe(s, f, gunHurts(s, f, b.damage), Math.atan2(f.y - b.y, f.x - b.x), 10);
  for (const o of solid(s)) { const [x, y] = middle(s.map, o.t); if (Math.hypot(x - b.x, y - b.y) <= b.blast) hitThing(s, o, b.damage); }
}

// CAVE-28: a bomb is put down where you stand; its ring shows until it goes off. It never hurts you.
function dropBomb(s) {
  const B = s.data.cave.bombs;
  if (s.bombs <= 0 || s.tick - s.bombAt < ticks(s, B.gapSec)) return;
  s.bombs--; s.bombAt = s.tick;
  s.lit.push({ x: s.me.x, y: s.me.y, left: ticks(s, B.fuseSec), blast: B.blastPx, damage: Math.round(B.damage * s.is.foeHp) });
  say(s, 'lit', s.me.x, s.me.y);
}
function fuses(s) {
  for (const b of s.lit) if (--b.left <= 0) blast(s, b);
  s.lit = s.lit.filter(b => b.left > 0);
}
// CAVE-29: a bite from the bag.
export const canEat = s => s.food > 0 && s.me.hp < s.me.maxHp;
function eat(s) {
  if (!canEat(s)) return;
  s.food--;
  s.me.hp = Math.min(s.me.maxHp, s.me.hp + s.data.cave.heals.meat);
  say(s, 'ate', s.me.x, s.me.y);
}
// CAVE-25: spikes hurt whoever stands on them while they are up; a foe once, as they come up.
function spikes(s) {
  const T = s.data.cave.traps;
  for (const o of s.traps) {
    if (trapNow(s, o) !== 'up') continue;
    const [x, y] = middle(s.map, o.t), on = (b, r) => Math.abs(b.x - x) < 8 + r && Math.abs(b.y - y) < 8 + r;
    if (on(s.me, -1)) hurtMe(s, Math.round(T.damage * s.is.foeHurt));
    if (trapNow(s, o, -1) !== 'up') for (const f of [...s.foes]) { const F = s.data.cave.foes[f.kind]; if (f.awake && !F.moves && on(f, 0)) hurtFoe(s, f, Math.round(T.foeDamage * s.is.foeHp), 0, 0); }
  }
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
  if (F.boss) { // CAVE-19, CAVE-30: the chest opens now, and what it called for goes
    s.bosses++; s.bossBeaten ||= f.kind === C.boss;
    for (const o of s.foes) if (o.called) say(s, 'beaten', o.x, o.y, { kind: o.kind });
    s.foes = s.foes.filter(o => !o.called);
    for (let i = 0; i < F.goldDrops; i++) { const a = i * TAU / F.goldDrops, o = { x, y, r: 4 }; moveBody(s.map, o, Math.cos(a) * 26, Math.sin(a) * 26); s.drops.push({ kind: i % 4 ? 'gold' : 'pack', x: o.x, y: o.y, n: i % 4 ? goldOf(s) * F.goldTimes : 0, at: s.tick }); }
    for (let i = 0; i < (F.feeds || 0); i++) s.drops.push({ kind: 'meat', x: x + (i ? 8 : -8), y, n: 0, at: s.tick });
    say(s, 'bossBeaten', f.x, f.y, { kind: f.kind });
    lookForWay(s, tileAt(s.map, x, y), true);
    return;
  }
  if (f.loot) for (let i = 0; i < C.thief.coins; i++) { const o = { x, y, r: 3 }; moveBody(s.map, o, (i - 1.5) * 7, i % 2 * 6); s.drops.push({ kind: 'gold', x: o.x, y: o.y, n: Math.ceil(f.loot * C.thief.backTimes / C.thief.coins), at: s.tick }); } // CAVE-34
  if (f.kind === 'slimelet' && ((s.things.length && s.special !== 'infested') || s.foes.some(o => !hidden(s, o)))) return; // the slime already had its drop and its look; but the last one always finds the way (CAVE-6)
  if (f.kind !== 'slimelet') drop(s, C.drops[f.kind] ? f.kind : 'foe', x, y);
  lookForWay(s, tileAt(s.map, x, y));
}
function hitThing(s, o, damage) {
  o.hp -= damage; o.hitAt = s.tick;
  const [x, y] = middle(s.map, o.t);
  if (o.hp > 0) { say(s, 'chip', x, y, { kind: o.kind }); return; }
  if (o === s.secret) { openSecret(s, x, y); return; }
  s.things = s.things.filter(z => z !== o);
  s.map.block[o.t] = 0;
  s.smashed++;
  say(s, 'smash', x, y, { kind: o.kind });
  if (s.data.cave.veins[o.kind]) lay(s, o.kind, x, y); // CAVE-27
  else drop(s, s.special === 'treasure' ? 'treasure' : 'smash', x, y);
  lookForWay(s, o.t);
}
// CAVE-41, CAVE-42: a prize and gems on the lake's island, which the parrot leaves to you, and coins along the rails.
function layIsle(s, isle) {
  const S = s.data.cave.sites, r = makeRng(streamSeed(s.seed, `cave isle ${s.level}`)), put = (kind, t, more) => { const [x, y] = middle(s.map, t); lay(s, kind, x, y); Object.assign(s.drops.at(-1), more); };
  if (isle.length) { const spots = [...isle], pick = () => spots.splice(randInt(r, spots.length), 1)[0]; put('gift', pick(), { isle: true }); for (let i = 0; i < S.isleGems; i++) put('gem', pick(), { isle: true }); }
  if (s.cart) for (let i = 1; i <= S.cart.coins; i++) put('gold', s.cart.rails[Math.round(i * (s.cart.rails.length - 1) / (S.cart.coins + 1))], { isle: true });
}
// CAVE-39: a stone goes only where nothing lies and nobody stands.
const empty = (s, t) => { const [x, y] = middle(s.map, t), over = o => Math.abs(o.x - x) < 8 + o.r && Math.abs(o.y - y) < 8 + o.r; return !over(s.me) && !s.foes.some(f => over(f)); };
const canLie = (s, t) => t !== s.up && t !== s.chest.t && !(s.way && s.way.t === t) && !s.traps.some(o => o.t === t) && ![s.arm0, s.spot, s.relic].some(o => o && o.t === t) && !(s.cart && s.cart.rails.includes(t)) && !(s.raft && s.raft.pier === t) && !s.foes.some(f => tileAt(s.map, f.x, f.y) === t) && empty(s, t);
function riddle(s) {
  const P = s.puzzle, [x, y] = middle(s.map, P.door.t);
  if (P.open) return;
  stonesHome(s, t => empty(s, t));
  if (Math.hypot(x - s.me.x, y - s.me.y) <= 26 && s.tick - P.saidAt > ticks(s, 6)) { P.saidAt = s.tick; P.seen = true; say(s, 'barred', x, y); }
}
function openVault(s) {
  const P = s.puzzle, V = s.data.cave.puzzle, [x, y] = middle(s.map, P.door.t), spots = [...P.door.room, ...P.door.room, ...P.door.room]; // a small vault: more than one to a tile
  P.open = true; s.near = -1;
  for (const k of [P.door.t, ...P.door.room]) s.map.block[k] = s.air.block[k] = 0;
  for (const o of P.stones) if (!o.down) { s.map.block[o.t] = 0; o.down = true; }
  say(s, 'vault', x, y);
  const put = kind => { const [a, b] = middle(s.map, spots.splice(randInt(s.loot, spots.length), 1)[0]); lay(s, kind, a, b); };
  put('gift');
  for (let i = 0; i < V.gems; i++) put('gem');
  for (let i = 0; i < V.coins; i++) put('gold');
}
// CAVE-26: the wall falls in, and what was hidden lies on the floor.
function openSecret(s, x, y) {
  const { t, room } = s.secret, S = s.data.cave.secret;
  for (const k of [t, ...room]) s.map.block[k] = s.air.block[k] = 0;
  s.secret = null; s.near = -1;
  say(s, 'secret', x, y);
  const spots = [...room], put = kind => { const [a, b] = middle(s.map, spots.splice(randInt(s.loot, spots.length), 1)[0]); lay(s, kind, a, b); };
  for (let i = 0; i < S.gems; i++) put('gem');
  for (let i = 0; i < S.coins; i++) put('gold');
  put(['ore', 'bomb', 'pack'][randInt(s.loot, 3)]);
}
const lay = (s, kind, x0, y0) => {
  let x = x0, y = y0;
  if (s.map.block[tileAt(s.map, x, y)] === WATER) { // CAVE-41: it drifts to the nearest shore
    const d = steps(s.map, tileAt(s.map, x, y), t => s.map.block[t] !== WALL), isle = new Set(s.raft.isle); let at = -1;
    for (let k = 0; k < d.length; k++) if (d[k] > 0 && s.map.block[k] === 0 && !isle.has(k) && (at < 0 || d[k] < d[at])) at = k;
    if (at >= 0) [x, y] = middle(s.map, at);
  }
  s.drops.push({ kind, x, y, n: kind === 'gold' ? goldOf(s) : kind === 'gem' ? goldOf(s) * s.data.cave.gemGold : 0, at: s.tick });
};

function drop(s, from, x, y) {
  const C = s.data.cave;
  const all = Object.values(C.drops[from]).reduce((a, b) => a + b), luck = Math.max(1, Math.min(1 + s.gear.charm * C.gear.charm.pct / 100, C.mostDropPct / all));
  let roll = rand(s.loot) * 100 / luck;
  for (const [kind, pct] of Object.entries(C.drops[from])) {
    roll -= pct;
    if (roll < 0) { lay(s, kind, x, y); return; }
  }
}

// CAVE-6: each thing smashed or foe beaten may uncover the way down, more likely each time; the last one always does.
function lookForWay(s, t, sure = false) {
  const W = s.data.cave.way, C = s.data.cave;
  if (s.level >= C.deep.most || s.way) return;
  if (!sure && bossAt(C, s.level)) return; // CAVE-30: only beating the boss uncovers it
  s.tried++;
  sure ||= s.foes.every(f => hidden(s, f)) && (!s.things.length || s.special === 'infested');
  if (s.special === 'infested' && !sure) return; // CAVE-17
  if (!sure && (s.tried < W.least || rand(s.loot) * 100 >= W.pct + W.pctEach * (s.tried - W.least))) return;
  // The nearest clear tile, so it never lies on the ladder up, the chest, spikes or a weapon. A foe beaten over a pocket
  // with no such tile in it uncovers one near you, or failing that the nearest past what can be smashed.
  const nearest = d => { let at = -1; for (let k = 0; k < d.length; k++) if (d[k] >= 0 && s.map.block[k] === 0 && k !== s.up && k !== s.chest.t && freeSpot(s, k) && (at < 0 || d[k] < d[at])) at = k; return at; };
  let at = nearest(steps(s.map, t));
  if (at < 0) at = nearest(steps(s.map, tileAt(s.map, s.me.x, s.me.y)));
  if (at < 0) at = nearest(steps(s.map, t, k => s.map.block[k] === 0 || s.map.block[k] === THING));
  if (at < 0) at = nearest(steps(s.map, s.up)); // you are out on the lake (CAVE-41)
  if (at < 0) return; // nowhere: the next one tries again
  const room = nextBoss(C, s.level) - s.level; // CAVE-7, CAVE-30: never past a boss, and it needs at least its shortest fall below it
  let falls = room >= W.holeFalls[0] && rand(s.loot) * 100 < W.holePct ? W.holeFalls[0] + randInt(s.loot, W.holeFalls[1] - W.holeFalls[0] + 1) : 0;
  if (falls > room) falls = room;
  s.way = { t: at, falls };
  const [x, y] = middle(s.map, at);
  say(s, 'way', x, y, { hole: !!falls });
}

function hurtMe(s, damage) {
  const m = s.me;
  if (s.aboard === 'cart') return; // CAVE-42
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
  if (hidden(s, f)) { if (d > s.data.cave.mimic.wakePx) return; f.awake = true; f.phase = 'rest'; f.left = ticks(s, F.restSec); f.calm = f.ready = s.tick + ticks(s, F.restSec); say(s, 'bites', f.x, f.y); return; }
  if (!f.awake) { if (away >= 0 && away <= s.data.cave.wakeTiles) { f.awake = true; say(s, F.boss ? 'boss' : 'wake', f.x, f.y); } else return; }
  if (F.boss) { moveBoss(s, f, F, d); return; }
  if (f.runs) { run(s, f, F); return; }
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
// Which way each thing a boss throws will go, all round or in a fan.
export function throwLines(f, F) {
  const T = F.throws, n = f.hp / f.most * 100 <= F.angryPct ? T.angryCount : T.count, face = Math.atan2(f.dy, f.dx);
  return Array.from({ length: n }, (_, i) => face + (T.spreadDeg === 360 ? i / n : (i / (n - 1) - 0.5) * T.spreadDeg / 360) * TAU);
}
const clearRound = (map, m, r) => [[-r, 0], [r, 0], [0, -r], [0, r], [-r, -r], [r, -r], [-r, r], [r, r]].every(([a, b]) => !blocked(map, m.x + a, m.y + b));
const MOVES = ['charge', 'slam', 'throws']; // a boss has those that are in its numbers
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
      for (let i = 0; i < S.flames; i++) { const a = i * TAU / S.flames, x = f.x + Math.cos(a) * S.radiusPx * 0.75, y = f.y + Math.sin(a) * S.radiusPx * 0.75; if (!blocked(s.map, x, y)) s.flames.push({ x, y, left: ticks(s, S.flameSec), r: S.flameRadiusPx, look: S.look, damage: Math.round(S.flameDamage * s.is.foeHurt) }); }
    } else {
      const T = F.throws;
      for (const a of throwLines(f, F)) { s.balls.push({ mine: false, look: T.look, x: f.x, y: f.y - 4, vx: Math.cos(a) * T.speedPxPerSec / s.hz, vy: Math.sin(a) * T.speedPxPerSec / s.hz, r: T.radiusPx, damage: Math.round(T.damage * s.is.foeHurt), left: Math.round(T.rangePx * 1.5 / T.speedPxPerSec * s.hz) }); }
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
  const shut = F.slam && d < F.slam.shutPx && !clearRound(s.map, m, F.slam.wallPx);
  const from = MOVES.filter(k => F[k] && !(k === f.move && f.again) && !(k === 'slam' && shut)), next = from.length ? from[randInt(s.mind, from.length)] : MOVES.find(k => F[k] && k !== 'slam');
  f.again = next === f.move; f.move = next;
  f.phase = 'warn'; f.left = ticks(s, F[next].warnSec);
  say(s, 'warn', f.x, f.y, { kind: f.kind });
}

// CAVE-34: it runs for the far side of the level, away from you, and is gone with the gold in the end.
function run(s, f, F) {
  const T = s.data.cave.thief;
  if (--f.runs <= 0) {
    s.foes = s.foes.filter(o => o !== f);
    say(s, 'gone', f.x, f.y, { n: f.loot }); lookForWay(s, tileAt(s.map, f.x, f.y));
    return;
  }
  if (!f.path || f.runs % 30 === 0) {
    const mine = steps(s.map, tileAt(s.map, f.x, f.y)); let to = -1, best = -Infinity;
    for (let t = 0; t < mine.length; t++) if (mine[t] >= 0 && s.field[t] > mine[t]) { const v = s.field[t] - mine[t] / 3; if (v > best) { best = v; to = t; } } // somewhere it gets to before you do
    f.path = to >= 0 ? steps(s.map, to) : null;
  }
  const d = Math.hypot(f.x - s.me.x, f.y - s.me.y) || 1, [dx, dy] = f.path ? downhill(s.map, f.path, f.x, f.y) : [(f.x - s.me.x) / d, (f.y - s.me.y) / d];
  if (Math.abs(dx) > 0.2) f.face = dx < 0 ? -1 : 1;
  moveBody(s.map, f, dx * T.runPxPerSec / s.hz, dy * T.runPxPerSec / s.hz, true);
}
function steal(s, f) {
  const T = s.data.cave.thief, n = Math.min(Math.ceil(s.gold * T.takesPct / 100), T.most * s.is.goldEach);
  if (f.runs || s.aboard === 'cart') return; // CAVE-42: nobody robs you in the cart
  s.gold -= n; f.loot = n; f.runs = ticks(s, T.runSec);
  say(s, 'stole', f.x, f.y, { n });
}
// CAVE-35: the parrot brings you one thing at a time from the floor, if you can use it. Walls don't stop it.
function birdStep(s) {
  const P = s.data.cave.parrot, b = s.bird, m = s.me;
  if (b.drop && !s.drops.includes(b.drop)) b.drop = null;
  if (!b.drop && s.tick >= b.ready) {
    let near = P.rangePx;
    for (const o of s.drops) { const d = Math.hypot(o.x - m.x, o.y - m.y); if (d > s.data.cave.pickupPx && d < near && s.tick - o.at >= ticks(s, P.waitSec) && o.kind !== 'gift' && !o.isle && wants(s, o)) { near = d; b.drop = o; } }
    b.has = false;
  }
  const o = b.drop, [x, y] = o && !b.has ? [o.x, o.y] : [m.x - (o ? 0 : 11 * (Math.cos(m.face) < 0 ? -1 : 1)), m.y - (o ? 0 : 2)], dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy), v = P.speedPxPerSec / s.hz * (o ? 1 : Math.min(1, d / 24));
  if (Math.abs(dx) > 2) b.face = dx < 0 ? -1 : 1;
  if (d > v) { b.x += dx / d * v; b.y += dy / d * v; } else { b.x = x; b.y = y; if (o && !b.has) b.has = true; }
  if (o && b.has) { o.x = b.x; o.y = b.y; if (Math.hypot(b.x - m.x, b.y - m.y) <= s.data.cave.pickupPx) { b.drop = null; b.has = false; b.ready = s.tick + ticks(s, P.restSec); } }
}

// Foes don't stand inside each other.
function spread(s) {
  for (let i = 0; i < s.foes.length; i++) for (let j = i + 1; j < s.foes.length; j++) {
    const a = s.foes[i], b = s.foes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), gap = a.r + b.r - d;
    if (gap <= 0 || hidden(s, a) || hidden(s, b)) continue;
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
  for (const f of s.foes) if (Math.hypot(f.x - s.me.x, f.y - s.me.y) <= f.r + s.me.r && !(s.tick < f.calm)) if (s.data.cave.foes[f.kind].steals) steal(s, f); else hurtMe(s, Math.round((f.phase === 'charge' ? s.data.cave.foes[f.kind].charge.damage : s.data.cave.foes[f.kind].touch) * s.is.foeHurt));
}

// Is it any use to you now? If not, it waits on the floor (CAVE-10).
const goesInBag = (s, o) => s.me.hp >= s.me.maxHp && s.data.cave.food.kinds.includes(o.kind) && s.food < s.data.cave.food.most; // CAVE-29
const wants = (s, o) => !((s.data.cave.heals[o.kind] && s.me.hp >= s.me.maxHp && !goesInBag(s, o)) || (o.kind === 'powder' && s.shots >= shotsMost(s)) || (o.kind === 'bomb' && s.bombs >= s.data.cave.bombs.most));
function pickUp(s) {
  const C = s.data.cave, m = s.me;
  for (const o of s.drops) {
    const d = Math.hypot(m.x - o.x, m.y - o.y);
    if (s.tick - o.at < ticks(s, 0.25) || d > C.pickupPx) continue;
    const bag = goesInBag(s, o);
    if (!wants(s, o)) continue;
    if (d > 6) { o.x += (m.x - o.x) / d * 2.4; o.y += (m.y - o.y) / d * 2.4; continue; }
    o.got = true;
    const was = sharpOf(s);
    if (o.kind === 'gold' || o.kind === 'gem') s.gold += o.n;
    else if (o.kind === 'gift') { const prize = drawPrize(s); give(s, prize); say(s, 'gift', m.x, m.y, { prize }); continue; } // CAVE-39
    else if (o.kind === 'ore') s.ore++;
    else if (o.kind === 'bomb') s.bombs++;
    else if (bag) s.food++;
    else if (C.heals[o.kind]) m.hp = Math.min(m.maxHp, m.hp + C.heals[o.kind]);
    else s.shots = Math.min(shotsMost(s), s.shots + C.powderShots);
    say(s, sharpOf(s) > was ? 'sharper' : 'got', m.x, m.y, { kind: o.kind, bag });
  }
  s.drops = s.drops.filter(o => !o.got);
  if (s.relic) { const [x, y] = middle(s.map, s.relic.t); if (Math.hypot(x - m.x, y - m.y) <= 12) { const { id } = s.relic; s.relics.push(id); s.have.push(id); s.relic = null; s.found = true; say(s, 'relic', x, y, { id }); } } // CAVE-36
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
