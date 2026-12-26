// What the ship looks like (docs/RULES.md, "Looks and paint", LOOK-1 to LOOK-3).
// Drawing only: the simulation never reads this. Skua owns the numbers.
export const look = {
  // SEA-1: the seas, one a run, in this order and round again (their shapes are in web/js/water.js).
  waters: ['swell', 'chop', 'clear', 'alive'],
  // LOOK-1: when each part appears.
  gunsAtWeaponLevels: 10,
  armourAtCrewLevels: 3,
  stripesAtSailmaker: 1,
  emblemAtSailmaker: 3,
  fullSailsAtSailmaker: 4, // LOOK-4
  // LOOK-3: the colours a new save starts with, and every colour with its name on the
  // Ships screen. The keys are those of SAIL_DYES and TRIM_DYES in web/art/sprites/player.js.
  paint: { sail: 'canvas', trim: 'blue' }, // the flag's own colour, `pennant`, is one of the trims, and only there once chosen (LOOK-5)
  sails: { canvas: 'Canvas', crimson: 'Crimson', sunflower: 'Sunflower', emerald: 'Emerald', royal: 'Royal', violet: 'Violet', storm: 'Storm' },
  trims: { blue: 'Blue', red: 'Red', gold: 'Gold', green: 'Green', violet: 'Violet', white: 'White' },
};
