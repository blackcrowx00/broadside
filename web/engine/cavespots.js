// Who and what you meet in the cave: the trader (CAVE-31), old shrines (CAVE-32) and chests that bite (CAVE-33).
// Pure and seeded, like cave.js, which it plugs into.
import { makeRng, streamSeed, rand, randInt, pickWeighted } from './rng.js';

// CAVE-30, CAVE-37: the boss of a level, or undefined. Below the treasure they take turns, in the same order.
export function bossAt(C, level) {
  const all = Object.values(C.bosses);
  return level <= C.levels ? C.bosses[level] : level % C.bandLevels ? undefined : all[(level / C.bandLevels - 1) % all.length];
}
export const nextBoss = (C, level) => (Math.floor(level / C.bandLevels) + 1) * C.bandLevels;

// CAVE-36: whether a relic lies on this level: at most one in a place, never on a boss's level.
export function relicOn(C, seed, level) {
  const place = Math.ceil(level / C.bandLevels), r = makeRng(streamSeed(seed, `cave relic ${place}`)), is = rand(r) * 100 < C.relic.pct;
  return is && (place - 1) * C.bandLevels + 1 + randInt(r, C.bandLevels - 1) === level;
}
// Which one it is: one of that place's you don't have yet, or '' if you have them all.
export function relicFor(C, seed, level, have) {
  const place = Math.min(Math.ceil(level / C.bandLevels), C.bands.length + 1), left = Object.keys(C.relics).filter(k => C.relics[k].place === place && !have.includes(k));
  return left.length ? left[randInt(makeRng(streamSeed(seed, `cave relic kind ${level}`)), left.length)] : '';
}

// Which level of its place has the trader, and which a shrine: '', 'trader' or 'shrine'. Never a boss's level.
// `specialAt(level)` is what is special about a level: a shrine stands only on an ordinary one, or its deal would be lost there.
export function spotOf(C, seed, level, specialAt) {
  const place = Math.ceil(level / C.bandLevels), first = (place - 1) * C.bandLevels + 1, r = makeRng(streamSeed(seed, `cave spots ${place}`)), free = [];
  for (let l = first; l < first + C.bandLevels; l++) if (!bossAt(C, l)) free.push(l);
  const draw = (kind, ok) => { const some = free.filter(ok), is = rand(r) * 100 < C.spots[kind].pct; if (!some.length || !is) return -1; const at = some[randInt(r, some.length)]; free.splice(free.indexOf(at), 1); return at; };
  if (draw('trader', l => l >= C.spots.trader.from) === level) return 'trader';
  return draw('shrine', l => !specialAt(l)) === level ? 'shrine' : '';
}
export const mimicOn = (C, seed, level, special) => level >= C.mimic.from && !['treasure', 'infested'].includes(special) && rand(makeRng(streamSeed(seed, `cave mimic ${level}`))) * 100 < C.mimic.pct;

export const thiefOn = (C, seed, level, special) => level >= C.thief.from && !bossAt(C, level) && !['treasure', 'infested'].includes(special) && rand(makeRng(streamSeed(seed, `cave thief ${level}`))) * 100 < C.thief.pct;

// What the trader has, or the shrine's deal, drawn as you arrive from the trip's seed: a kept trip finds the same.
export function setSpot(s, spot) {
  s.deal = '';
  s.spot = spot && { ...spot, met: false };
  if (!spot) return;
  const C = s.data.cave, r = makeRng(streamSeed(s.seed, `cave wares ${s.level}`));
  if (spot.kind === 'shrine') { const all = Object.keys(C.deals); s.spot.deal = all[randInt(r, all.length)]; return; }
  const mix = Object.fromEntries(Object.entries(C.wares).map(([k, w]) => [k, w.weight])), gear = Object.keys(C.gear).filter(k => s.gear[k] < C.gear[k].most);
  s.spot.wares = [];
  for (let i = 0; i < C.spots.trader.wares; i++) {
    if (!gear.length) delete mix.gear;
    const kind = pickWeighted(r, mix); delete mix[kind];
    s.spot.wares.push({ kind, ...(kind === 'gear' && { gear: gear[randInt(r, gear.length)] }), price: C.wares[kind].price * s.is.goldEach, sold: false });
  }
}
// The things a level's deal changes: s.deal is the one you took here, and it ends with the level.
export const dealOf = s => s.data.cave.deals[s.deal] || {};
