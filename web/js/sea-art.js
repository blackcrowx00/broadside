// The last of the older drawings, in the new look (LOOK-10): blasts, smoke, splashes, seaweed and the whirlpool at sea, and the
// water, rails, spikes, torches and flames in the caves. They come from the sheet web/art/bits.png; without it the older ones stay.
// Since LOOK-11 the treasure, the Floating Market, the shots, the lights and all that stands about in the caves are on it too.
// All else about a sprite (how far a blast reaches, its frames) is the letter grid's, so only the look changes.
import * as SHOTS from '../art/sprites/weapons.js';
import * as SPARKS from '../art/sprites/effects.js';
import * as GROUND from '../art/sprites/tiles.js';
import * as BIG from '../art/sprites/boss.js';
import * as HARBOR from '../art/sprites/port.js';
import * as LOOT from '../art/sprites/pickups.js';
import { BIT_PICS, BITS_SHEET } from '../art/bits.js';
import { FOOT } from './foot-art.js';
import { fetchSheet } from './foe-pics.js';

export const ARMS = { ...SHOTS }, EFFECTS = { ...SPARKS }, TILES = { ...GROUND }, BOSS = { ...BIG }, PORT = { ...HARBOR }, PICKUPS = { ...LOOT };
export function useBits(pics) {
  if (pics) for (const set of [ARMS, EFFECTS, TILES, BOSS, PORT, PICKUPS, FOOT]) for (const n in pics) if (set[n]) set[n] = { ...set[n], ...pics[n] };
  if (pics?.parrotFly) ARMS.parrot = { ...ARMS.parrot, ...pics.parrotFly }; // the one on the wing; the island's parrot sits, and has a picture of its own
  return !!pics;
}
export const loadBitPics = async () => useBits(await fetchSheet('bits.png', BITS_SHEET, BIT_PICS));
