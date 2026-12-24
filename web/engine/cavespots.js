// Who and what you meet in the cave: the trader (CAVE-31), old shrines (CAVE-32) and chests that bite (CAVE-33).
// Pure and seeded, like cave.js, which it plugs into.
import { makeRng, streamSeed, rand, randInt, pickWeighted } from './rng.js';

// Which level of its place has the trader, and which a shrine: '', 'trader' or 'shrine'. Never a boss's level.
export function spotOf(C, seed, level, special) {
  const place = Math.ceil(level / C.bandLevels), first = (place - 1) * C.bandLevels + 1, r = makeRng(streamSeed(seed, `cave spots ${place}`)), free = [];
  for (let l = first; l < first + C.bandLevels; l++) if (!C.bosses[l]) free.push(l);
  const draw = (kind, from) => { const some = free.filter(l => l >= from), at = some[randInt(r, some.length)], is = rand(r) * 100 < C.spots[kind].pct; free.splice(free.indexOf(at), 1); return is ? at : -1; };
  if (draw('trader', C.spots.trader.from) === level) return 'trader';
  return draw('shrine', 1) === level && !special ? 'shrine' : ''; // its deal would be lost in a level with a rule of its own
}
export const mimicOn = (C, seed, level, special) => level >= C.mimic.from && !['treasure', 'infested'].includes(special) && rand(makeRng(streamSeed(seed, `cave mimic ${level}`))) * 100 < C.mimic.pct;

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
