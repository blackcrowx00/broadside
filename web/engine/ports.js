// The ports to walk about in (PORT-5 to PORT-11): which one it is, and its ground. The walking is ashore.js. Pure, and no part of the run.
import { createAshore } from './ashore.js';
import { makeRng, randInt, streamSeed } from './rng.js';

// PORT-6: the ports of a run in the order they come: the deck shuffled by the run's seed alone. The generator is its own and
// is thrown away, so the run's other luck stays as it was, and nothing about it needs to be kept.
export function portOrder(data, seed) {
  const r = makeRng(streamSeed(seed, 'ports')), deck = [...data.ports.deck];
  for (let i = deck.length - 1; i > 0; i--) { const j = randInt(r, i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck;
}
// The port of the stop after leg (or in tide) `leg`.
export const portAt = (data, seed, leg) => { const order = portOrder(data, seed); return order[(Math.max(1, leg) - 1) % order.length]; };

// PORT-11: only a '#' can be walked on.
export function createPort(data, id) {
  const P = data.ports, land = { doorSec: P.doorSec, enterSec: P.enterSec, ...P.list[id] }, h = land.map.length, w = land.map[0].length;
  return { id, ...createAshore(data, land, { w, h, px: data.foot.tilePx, block: Uint8Array.from(land.map.join(''), c => (c === '#' ? 0 : 1)) }) };
}
