// Sailing badges (docs/RULES.md, BDG rules): each ship's bar fills with the minutes you sail it, and
// earns a mast flag part of the way and a sail pattern at the end. Looks only, never power. Skua owns the numbers.
export const badges = {
  // BDG-2: a flag's minutes by ship, in the order captain levels open them, so the first comes in a run or so.
  flagMinutes: { junkyardRaft: 10, sloop: 20, brigantine: 30, schooner: 40, frigate: 50, bombKetch: 60, turtleShip: 70, galleon: 85, flyingDutchman: 100 },
  // BDG-1: a sail pattern's, where the bar is full: a little after the flag, and 100 at the most.
  sailMinutes: { junkyardRaft: 20, sloop: 30, brigantine: 40, schooner: 50, frigate: 60, bombKetch: 70, turtleShip: 80, galleon: 95, flyingDutchman: 100 },
  // What each ship earns. A flag's key is its sprite (web/art/sprites/flags.js); a pattern's is its painter (web/js/patterns.js).
  ships: {
    junkyardRaft: { flag: 'patchwork', pattern: 'patches' },
    sloop: { flag: 'skull', pattern: 'slashes' },
    brigantine: { flag: 'swords', pattern: 'hoops' },
    schooner: { flag: 'bars', pattern: 'waves' },
    frigate: { flag: 'cross', pattern: 'checks' },
    bombKetch: { flag: 'fireball', pattern: 'dots' },
    turtleShip: { flag: 'scales', pattern: 'net' },
    galleon: { flag: 'crown', pattern: 'diamonds' },
    flyingDutchman: { flag: 'wisp', pattern: 'mist' },
  },
  // Names on the Ships screen. The first of each is what every ship has.
  flags: { plain: 'Pennant', skull: 'Skull', patchwork: 'Patches', swords: 'Swords', cross: 'Cross', bars: 'Bars', fireball: 'Fireball', scales: 'Turtle', crown: 'Crown', wisp: 'Wisp' },
  patterns: { plain: 'Plain', slashes: 'Slashes', patches: 'Patches', hoops: 'Hoops', checks: 'Checks', waves: 'Waves', dots: 'Dots', net: 'Net', diamonds: 'Diamonds', mist: 'Mist' },
  // CPT-9: the looks captain levels open (`looks` in web/data/captain.js), by kind. `bow` is a figurehead, and its first is what every ship has.
  prizes: {
    bow: { plain: 'None', mermaid: 'Mermaid', serpent: 'Serpent', swan: 'Swan' },
    flag: { anchor: 'Anchor', admiral: 'Admiral', legend: 'Legend' },
    pattern: { stars: 'Stars', chevrons: 'Chevron', lines: 'Lines', gold: 'Golden' },
  },
  // HAUL rules: looks fished up in a Salvage Haul, or bought one by one. Looks only, never power.
  salvage: {
    flag: { fish: 'Fish', heart: 'Heart', moon: 'Moon', cat: 'Cat' },
    pattern: { zigzag: 'Zigzag', bricks: 'Bricks', bubbles: 'Bubbles', rain: 'Rain', plaid: 'Plaid' },
  },
  haulCost: 60,   // HAUL-1: doubloons for one haul
  haulPick: 120,  // HAUL-3: doubloons to choose the look yourself
};
