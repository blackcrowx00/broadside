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
    '...##############b#####T##..',
    '.....#######==###########...',
    '......######==##########....',
    '............==..............',
    '............==..............',
    '............==..............',
    '............................',
    '............................',
  ],
  looks: { green: 'Green', rocky: 'Rocky' }, // ISLE-9: the island's looks; the first is what a new save has
  retrySec: 2, retryMostSec: 60, // ISLE-9: a look's pictures that didn't come are asked for again after this long, twice as long each time
  start: [13.5, 7.7], // in tiles, like everything here
  ship: [16.4, 13.4],
  doorSec: 0.25, // ISLE-6: a door opens, or shuts, in this time
  enterSec: 0.45, // ISLE-7: and the pirate walks in
  // ISLE-3: where a button shows, how near (in tiles), and its building: `solid` is the left, top, width and depth of what you
  // can't walk through, whole tiles by their middles; `base` where its front wall meets the sand; `door` the middle of a way in.
  // `shutSign`: where the board hangs that says when it opens (CAVE-20).
  places: {
    sail: { name: 'Pier', button: 'Set sail', at: [13, 13.6], near: 1.6, sign: [13, 11.7] },
    ships: { name: 'Ships', button: 'Go inside', at: [6.8, 7.5], near: 1.4, sprite: 'boatShed', solid: [5.9, 3, 3.2, 3.6], base: 6.5, door: 6.75 },
    shipyard: { name: 'Shipyard', button: 'Go inside', at: [11.5, 7.5], near: 1.3, sprite: 'yardHut', solid: [9.9, 3, 3.2, 3.6], base: 6.5, door: 11.5 },
    voyage: { name: 'Voyage log', button: 'Read the Voyage log', at: [15, 7.5], near: 1.1, sign: [15, 4.7], sprite: 'noticeBoard', solid: [14, 5, 2, 1.6], base: 6.6 },
    cave: { name: 'Cave', button: 'Go inside', at: [18.5, 7.5], near: 1.3, sprite: 'caveMouth', solid: [16.9, 3, 3.2, 3.6], base: 6.5, door: 18.5, shutSign: [18.5, 6.3] },
    cat: { name: 'Cat', button: 'Dress the cat', at: [11, 8.5], near: 0.9, sign: [11, 10.9], sprite: 'catBasket', solid: [10, 9, 2, 1], base: 10 },
    gunner: { name: 'Old gunner', button: 'Ask about combos', at: [9, 8.5], near: 2.1, sign: [8.1, 11.4], sprite: 'oldGunner', solid: [8, 9, 2, 1], base: 10 }, // ISLE-8
    museum: { name: 'Museum', button: 'Go inside', at: [20.6, 10.5], near: 1.3, sign: [20.6, 7.3], sprite: 'museum', solid: [19.4, 7, 2.4, 2.7], base: 9.7, door: 20.6 }, // CAVE-36
  },
};
