// Flotsam crates (HEAL-2 to HEAL-7): a crate of ship's stores bobs up near the
// ship now and then; sail over it for a health pack. Skua owns these numbers
// (docs/RULES.md, section 4 and "Starting values").
export const flotsam = {
  everySec: 25,  // one crate at each whole multiple of this leg time (HEAL-2)
  minDistPx: 48, // how near the ship a crate appears (HEAL-3)
  maxDistPx: 80, // how far; must stay below view.refH / 2 (a test checks)
  maxOnSea: 2,   // crates afloat at once; a new one replaces the oldest (HEAL-4)
  radiusPx: 6,   // the crate's body; the ship's body must overlap it (HEAL-5)
};
