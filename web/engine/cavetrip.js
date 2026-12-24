// What a cave trip leaves behind (CAVE-20 to CAVE-23): what it pays, where the next one can start, and a trip
// kept to go on with later. Pure, like cave.js; web/js/save.js writes it to the phone.
import { createCave } from './cave.js';

const whole = (v, least, most) => Number.isInteger(v) && v >= least && v <= most;
const BIG = 2 ** 32;

// CAVE-22: the first level of every place reached so far.
export function startLevels(data, best) {
  const C = data.cave, out = [];
  for (let l = 1; l <= C.levels; l += C.bandLevels) if (l === 1 || l <= best) out.push(l);
  return out;
}

// CAVE-23: a trip as it stands on arriving at a level: enough to dig the same level again.
export function tripOf(s) {
  const m = s.me;
  return { v: s.data.cave.tripVersion, seed: s.seed, gun: s.gun, level: s.level, from: s.from, hp: m.hp, maxHp: m.maxHp, shots: s.shots, sword: s.sword, arm: s.arm, ore: s.ore, bombs: s.bombs, food: s.food, bosses: s.bosses, gear: { ...s.gear }, gold: s.gold, smashed: s.smashed, beaten: s.beaten, deepest: s.deepest, tick: s.tick, loot: s.loot.s, ...s.before };
}
// A kept trip that makes sense, or null: a damaged one is dropped, never half used.
export function cleanTrip(data, t) {
  const C = data.cave;
  if (t && typeof t === 'object' && (t.v === 1 || t.v === 2)) t = { arm: 'sword', ore: 0, bombs: C.bombs.start, food: 0, bosses: 0, ...t, v: C.tripVersion }; // kept before 0.8.2 or 0.8.3: the same trip, with a fresh bag
  if (!t || typeof t !== 'object' || t.v !== C.tripVersion || !Object.hasOwn(C.arms, String(t.arm)) || !Object.hasOwn(C.guns, String(t.gun))) return null;
  const gear = t.gear && typeof t.gear === 'object' ? t.gear : {};
  const ok = whole(t.level, 1, C.levels) && whole(t.from, 1, t.level) && whole(t.deepest, t.level, C.levels) && whole(t.maxHp, 1, 9999) && whole(t.hp, 1, t.maxHp) && whole(t.shots, 0, 999)
    && whole(t.sword, 1, C.swords.length) && whole(t.ore, 0, 1e6) && whole(t.bombs, 0, C.bombs.most) && whole(t.food, 0, C.food.most) && Object.entries(C.gear).every(([k, g]) => whole(gear[k], 0, g.most)) && ['gold', 'bosses', 'smashed', 'beaten', 'tick', 'uid'].every(k => whole(t[k], 0, 1e9)) && ['seed', 'loot', 'mind'].every(k => whole(t[k], 0, BIG - 1));
  return ok ? { ...Object.fromEntries(['v', 'seed', 'gun', 'level', 'from', 'hp', 'maxHp', 'shots', 'sword', 'arm', 'ore', 'bombs', 'food', 'bosses', 'gold', 'smashed', 'beaten', 'deepest', 'tick', 'loot', 'mind', 'uid'].map(k => [k, t[k]])), gear: Object.fromEntries(Object.keys(C.gear).map(k => [k, gear[k]])) } : null;
}
export const resumeTrip = (data, t) => createCave(data, { seed: t.seed, gun: t.gun, trip: t });

// What the save holds about the cave, tidied: the deepest level reached, treasures brought out, and the kept trip.
export function cleanCave(data, c) {
  const o = c && typeof c === 'object' && !Array.isArray(c) ? c : {}, trip = cleanTrip(data, o.trip);
  return { best: whole(o.best, 0, data.cave.levels) ? o.best : 0, treasures: whole(o.treasures, 0, 1e9) ? o.treasures : 0, ...(trip ? { trip } : {}) };
}

// CAVE-21: the gold a trip keeps, and the doubloons it is worth.
export const goldKept = (data, gold, out) => (out ? gold : Math.floor(gold * data.cave.keepPct / 100));
export const doubloonsFor = (data, gold) => Math.floor(gold / data.meta.goldPerDoubloon);
