// The start island (ISLE rules, 0.7.1). Skua owns these numbers (docs/RULES.md, "Starting values").
// The map, a character a tile: '.' sea, '#' land, '=' the pier, 'T' a palm, 'o' a rock, 'b' a barrel.
export const island = {
  map: [
    '............................',
    '............................',
    '.....#################......',
    '...#####################....',
    '..#######################...',
    '..########################..',
    '..########################..',
    '..#T####################T#..',
    '..###o####################..',
    '...######b#######b#####T##..',
    '.....#######==#########.....',
    '......######==########......',
    '............==..............',
    '............==..............',
    '............==..............',
    '............................',
    '............................',
  ],
  start: [13.5, 7.7], // in tiles, like everything here
  ship: [16.4, 13.4],
  // ISLE-3: where a button shows, how near (in tiles), and its building: left, top, width and depth of what you can't walk through.
  // `shutSign`: where the board hangs that says when it opens (CAVE-20).
  places: {
    sail: { name: 'Pier', button: 'Set sail', at: [13, 13.6], near: 1.6, sign: [13, 11.7] },
    ships: { name: 'Ships', button: 'See the ships', at: [7.5, 7.4], near: 1.3, sprite: 'boatShed', solid: [5.9, 4, 3.2, 2.5] },
    shipyard: { name: 'Shipyard', button: 'Go into the Shipyard', at: [11.5, 7.4], near: 1.3, sprite: 'yardHut', solid: [9.9, 4, 3.2, 2.5] },
    voyage: { name: 'Voyage log', button: 'Read the Voyage log', at: [15, 7.4], near: 1.1, sign: [15, 4.7], sprite: 'noticeBoard', solid: [14.4, 5.6, 1.2, 1] },
    cave: { name: 'Cave', button: 'Climb down', at: [18.5, 7.4], near: 1.3, sprite: 'caveMouth', solid: [16.9, 4, 3.2, 2.5], shutSign: [18.5, 6.3] },
    museum: { name: 'Museum', button: 'Look inside', at: [20.6, 10.3], near: 1.3, sign: [20.6, 7.3], sprite: 'museum', solid: [19.4, 8, 2.4, 1.7] }, // CAVE-36
  },
};
