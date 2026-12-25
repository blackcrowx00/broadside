// Seeded random numbers (mulberry32, from the Lab prototype). The only
// randomness the engine may use, so the same seed and inputs give the same run.
//
// A run has twelve streams (DET-3): sea, loot, tavern, whirl, boss, start, bounty, wild, crit, rarity, elite and treasure. Each stream's seed is
// made from the run seed and the stream's name, and each keeps its own state,
// so drawing from one never changes another (DET-4).
export const STREAMS = ['sea', 'loot', 'tavern', 'whirl', 'boss', 'start', 'bounty', 'wild', 'crit', 'rarity', 'elite', 'treasure'];

export function makeRng(seed) {
  return { s: seed >>> 0 };
}

// A number in [0, 1).
export function rand(r) {
  r.s = (r.s + 0x6d2b79f5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// A whole number from 0 to n - 1, every one exactly as likely (n up to 2^32): the
// few raw draws that would tip the balance are thrown back and drawn again.
export function randInt(r, n) {
  const top = 4294967296 - (4294967296 % n);
  let v;
  do v = rand(r) * 4294967296; while (v >= top);
  return v % n;
}

// A stream's seed: FNV-1a over the stream name, mixed with the run seed.
export function streamSeed(runSeed, name) {
  let h = 0x811c9dc5 ^ (runSeed >>> 0);
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function makeStreams(runSeed) {
  const out = {};
  for (const name of STREAMS) out[name] = makeRng(streamSeed(runSeed, name));
  return out;
}

// Pick a key from { key: weight } (keys in their insertion order).
export function pickWeighted(r, weights) {
  let total = 0;
  for (const k in weights) total += weights[k];
  let roll = rand(r) * total;
  let last = null;
  for (const k in weights) {
    if (weights[k] <= 0) continue;
    last = k;
    roll -= weights[k];
    if (roll < 0) return k;
  }
  return last;
}
