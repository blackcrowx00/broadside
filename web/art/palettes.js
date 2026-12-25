// Broadside palettes (Heron, art passes 1 and 2).
//
// Every sprite is drawn with the one-character codes in SLOTS. Each palette
// gives one colour per slot, in the same order, so a level can swap the whole
// look (Sunny Tropics -> Moonlit Curse -> Dusk Squall) with no new drawing.
//
// Ramps run dark -> light. Light always comes from the top left.
// '.' in a sprite grid means a clear pixel.

export const SLOTS = [
  // [code, name]                      index
  ['O', 'ink (outer outline)'],        // 0
  ['o', 'line (inner dark)'],          // 1
  ['d', 'wood darkest'],               // 2
  ['w', 'wood dark'],                  // 3
  ['W', 'wood'],                       // 4
  ['h', 'wood light'],                 // 5
  ['c', 'sail shadow'],                // 6
  ['s', 'sail shade'],                 // 7
  ['S', 'sail'],                       // 8
  ['E', 'white'],                      // 9
  ['r', 'enemy red dark'],             // 10
  ['R', 'enemy red'],                  // 11
  ['q', 'enemy red light'],            // 12
  ['y', 'gold dark'],                  // 13
  ['Y', 'gold'],                       // 14
  ['u', 'gold light'],                 // 15
  ['f', 'flame orange'],               // 16
  ['F', 'flame core'],                 // 17
  ['g', 'green darkest'],              // 18
  ['G', 'green dark'],                 // 19
  ['v', 'green'],                      // 20
  ['V', 'green light'],                // 21
  ['m', 'stone darkest'],              // 22
  ['M', 'stone dark'],                 // 23
  ['n', 'stone'],                      // 24
  ['N', 'stone light'],                // 25
  ['x', 'gem darkest'],                // 26
  ['X', 'gem dark'],                   // 27
  ['j', 'gem'],                        // 28
  ['J', 'gem shine'],                  // 29
  ['b', 'sea deepest'],                // 30
  ['B', 'sea deep'],                   // 31
  ['a', 'sea'],                        // 32
  ['A', 'shallows'],                   // 33
  ['L', 'foam'],                       // 34
  ['t', 'wet sand'],                   // 35
  ['T', 'sand'],                       // 36
  ['i', 'sand light'],                 // 37
  ['k', 'skin shade'],                 // 38
  ['K', 'skin'],                       // 39
  ['p', 'player blue dark'],           // 40
  ['P', 'player blue'],                // 41
  ['l', 'player blue light'],          // 42
  ['z', 'ghost dark'],                 // 43
  ['Z', 'ghost'],                      // 44
  ['e', 'ghost glow'],                 // 45
  // added in art pass 2 (new slots go at the end so the old indexes never move)
  ['1', 'violet dark'],                // 46
  ['2', 'violet'],                     // 47
  ['3', 'violet light'],               // 48
  ['4', 'slate dark'],                 // 49
  ['5', 'slate'],                      // 50
  ['6', 'slate light'],                // 51
  // added for the Content phase, for the dark seas: in sunny they equal ink and line, so nothing there changes
  ['7', 'foe shot rim'],               // 52
  ['8', 'tarred hull'],                // 53
  ['9', 'pirate sloop edge'],          // 54
  // the harpoon's rope: the sand colours in sunny and dusk, lighter on the moonlit sea, where it was faint
  ['C', 'rope'],                       // 55
  ['D', 'rope light'],                 // 56
  // the flag at the masthead: the player blues, in codes of its own so it can take another paint (LOOK-5)
  ['H', 'flag dark'],                  // 57
  ['I', 'flag'],                       // 58
  ['Q', 'flag light'],                 // 59
];

// code -> palette index
export const LEGEND = Object.fromEntries(SLOTS.map(([code], i) => [code, i]));

// Style A, the base look: bright midday on a turquoise sea.
const sunny = [
  '#1f1220', '#4a2631',
  '#5a2c22', '#8c4727', '#bd6d36', '#e6a35a',
  '#b5a088', '#e0cba4', '#fff3d8', '#ffffff',
  '#7a1630', '#c8283e', '#f45a46',
  '#a35e10', '#e9a426', '#ffe066',
  '#ff8a2a', '#fff2a6',
  '#0f4a3c', '#1f8048', '#4cc05a', '#b6ec72',
  '#333a4f', '#5e6678', '#959eb0', '#d6dbe6',
  '#5c1859', '#b0277c', '#f0589c', '#ffc2de',
  '#0a5482', '#1272a8', '#2499cc', '#52cfe0', '#c4f7ff',
  '#c98b4a', '#ebbb72', '#ffe7aa',
  '#c9785a', '#f8bf92',
  '#1b2a78', '#2f5bd8', '#7fa6ff',
  '#14605c', '#45c4a0', '#b4ffda',
  '#43206e', '#7a44b8', '#b88cf0',
  '#2a3654', '#4d6890', '#8eaed0',
  '#1f1220', '#4a2631', '#1f1220',
  '#ebbb72', '#ffe7aa',
  '#1b2a78', '#2f5bd8', '#7fa6ff',
];

// Style B: night sailing by lantern light; curse glow is the bright colour.
const moonlit = [
  '#04060e', '#151b31',
  '#33263f', '#493a58', '#675674', '#8e7e9c',
  '#45608a', '#7b98c2', '#b3cae8', '#eef5ff',
  '#661a3c', '#a82c4c', '#c8405c',
  '#9a5a1a', '#ffb53e', '#ffe68e',
  '#ff6f3c', '#fff0b8',
  '#0c3836', '#1d7560', '#3dbd8d', '#90f6c8',
  '#3e4a74', '#6576a6', '#8f9dca', '#cdd7f0',
  '#10405a', '#1e86a8', '#4fd8ee', '#caf8ff',
  '#060c1c', '#0c1830', '#18325a', '#2a5584', '#8fb2d8',
  '#3e3a52', '#716b8c', '#aaa6c4',
  '#7c6078', '#b9939c',
  '#232c74', '#4664d8', '#93abff',
  '#1a6e66', '#5af2be', '#dcfff2',
  '#2c1652', '#5e36a4', '#a284ec',
  '#161e34', '#2e4066', '#5e78a4',
  '#ff6a4a', '#5e3654', '#8a4a6c',
  '#c9b48e', '#f4e6c0',
  '#232c74', '#4664d8', '#93abff',
];

// Style D: sunset under storm clouds; warm light, dark teal sea.
const dusk = [
  '#1c0e22', '#3a1d3a',
  '#5a3036', '#683c36', '#8c5a40', '#c48c5c',
  '#9a6670', '#d4977c', '#f6c890', '#fff1cf',
  '#6e1e3c', '#b03e50', '#d8584a',
  '#a65a26', '#f39a4a', '#ffd47a',
  '#ff8436', '#ffeaa8',
  '#14353a', '#285a4c', '#4c875a', '#9cb96a',
  '#332d46', '#5c5570', '#857a92', '#bdb0bd',
  '#4e1a52', '#9a3676', '#e86898', '#ffc0cc',
  '#0b1d2a', '#132e3d', '#1f4c5a', '#367479', '#9ad3c0',
  '#7e5246', '#b07a58', '#dcac78',
  '#b07a62', '#e8b08a',
  '#22306a', '#4b5cbc', '#8c9cec',
  '#285a58', '#6ad0b0', '#d4ffe8',
  '#3a1a50', '#70408e', '#b484c6',
  '#2c3550', '#4f5d80', '#7884a2',
  '#f0603c', '#74404e', '#9c5458',
  '#b07a58', '#dcac78',
  '#22306a', '#4b5cbc', '#8c9cec',
];

export const PALETTES = {
  sunny: { name: 'Sunny Tropics', colors: sunny },
  moonlit: { name: 'Moonlit Curse', colors: moonlit },
  dusk: { name: 'Dusk Squall', colors: dusk },
};
