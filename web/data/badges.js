// Sailing badges (docs/RULES.md, BDG rules): each ship's bar fills with the minutes you sail it, and
// earns a mast flag part of the way and a sail pattern at the end. Looks only, never power. Skua owns the numbers.
export const badges = {
  flagMinutes: 100,  // BDG-2
  fullMinutes: 240,  // BDG-1: about 20 runs
  // What each ship earns. A flag's key is its sprite (web/art/sprites/flags.js); a pattern's is its painter (web/js/patterns.js).
  ships: {
    sloop: { flag: 'skull', pattern: 'slashes' },
    junkyardRaft: { flag: 'patchwork', pattern: 'patches' },
    brigantine: { flag: 'swords', pattern: 'hoops' },
    frigate: { flag: 'cross', pattern: 'checks' },
    schooner: { flag: 'bars', pattern: 'waves' },
    bombKetch: { flag: 'fireball', pattern: 'dots' },
    turtleShip: { flag: 'scales', pattern: 'net' },
    galleon: { flag: 'crown', pattern: 'diamonds' },
    flyingDutchman: { flag: 'wisp', pattern: 'mist' },
  },
  // Names on the Ships screen. The first of each is what every ship has.
  flags: { plain: 'Pennant', skull: 'Skull', patchwork: 'Patches', swords: 'Swords', cross: 'Cross', bars: 'Bars', fireball: 'Fireball', scales: 'Turtle', crown: 'Crown', wisp: 'Wisp' },
  patterns: { plain: 'Plain', slashes: 'Slashes', patches: 'Patches', hoops: 'Hoops', checks: 'Checks', waves: 'Waves', dots: 'Dots', net: 'Net', diamonds: 'Diamonds', mist: 'Mist' },
};
