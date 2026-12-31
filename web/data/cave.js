// The cave, on foot (CAVE rules, 0.7.0; 25 levels since 0.7.2). Skua owns these numbers (docs/RULES.md, "Starting values").
export const foot = {
  viewWPx: 300, viewHPx: 138, // the patch of land that always fits on the screen
  tilePx: 16,
  speedPxPerSec: 72,          // CAVE-2
  radiusPx: 5,
  reachPx: 15,                // how near a ladder or a door must be for its button
  signNearPx: 8,              // ISLE-10, PORT-12: how near a sign, in CSS px, who walks there is drawn over it too: about two frames before they meet
};

export const cave = {
  levels: 25,
  bandLevels: 5, // CAVE-13: a new place every so many levels
  bands: [
    { name: 'the Sandy Caves', look: 'sand', foeMix: { caveCrab: 42, slime: 28, snake: 12, bat: 18 } },
    { name: 'the Mossy Grotto', look: 'moss', foeMix: { caveCrab: 15, slime: 30, snake: 30, puffcap: 25 } },
    { name: 'the Crypt', look: 'crypt', foeMix: { slime: 12, snake: 20, skeleton: 38, bat: 10, ghost: 20 } },
    { name: 'the Crystal Halls', look: 'crystal', foeMix: { caveCrab: 22, slime: 18, snake: 18, skeleton: 15, bat: 10, golem: 17 } },
    { name: 'the Fire Deep', look: 'ember', foeMix: { snake: 24, skeleton: 32, ghost: 12, fireSlime: 32 } },
  ],
  // CAVE-17: each place has one level of each kind, never its first level nor the bottom; `pct` is how often it does.
  special: {
    infested: { say: 'Infested! Beat every foe to go on.', pct: 100, foeTimes: 1.5, smashTimes: 1, goldTimes: 1 },
    dark: { say: 'Pitch dark! Twice the gold here.', pct: 100, foeTimes: 1, smashTimes: 1, goldTimes: 2, seePx: [34, 84] },
    treasure: { say: 'A treasure room! No foes here.', pct: 35, foeTimes: 0, smashTimes: 1.4, goldTimes: 2, smashMix: { rock: 0, crate: 35, pot: 65 } },
  },
  // Level 1, and what each level below it adds.
  smash: { first: 20, each: 0.3 },
  foeCount: { first: 7, each: 0.55 },
  foeHp: { first: 1, each: 0.12 },   // times a foe's hp; the gun's damage grows with it (CAVE-8)
  foeHurt: { first: 1, each: 0.13 }, // times what a foe's touch or bone takes
  goldEach: { first: 2, each: 0.3 },
  size: { w: [28, 34], h: [18, 22], each: 0.3 }, // CAVE-3, in tiles: any size from the one to the other
  // CAVE-14: how a level can be laid out. Every one comes up before any comes back.
  layouts: ['cavern', 'rooms', 'tunnels', 'pillars', 'ring', 'cells', 'river', 'cross'],
  boss: 'cinderbones', // the last one, who guards the treasure (CAVE-19)
  bosses: { 5: 'pincers', 10: 'puffKing', 15: 'boneBosun', 20: 'shatterhorn', 25: 'cinderbones' }, // CAVE-30: who waits on which level
  // CAVE-37: below the treasure there is no bottom. The levels go on, each with another place's look, and the bosses take turns.
  // Levels stop growing in size and number at `growsTo`; a coin is worth no more than on level 25. The foes never stop getting stronger, by `harderPct` more a level. `most` is only a safety stop.
  deep: { name: 'the Deep Below', growsTo: 35, harderPct: 10, most: 999, foeMix: { caveCrab: 8, slime: 10, snake: 12, bat: 10, skeleton: 14, puffcap: 8, ghost: 12, golem: 12, fireSlime: 14 } },
  den: { smash: 12, foeCount: 2, w: [24, 27], h: [17, 19] }, // CAVE-30: the hall of every boss but the last
  lair: { smash: 24, foeCount: 5 }, // CAVE-19: the bottom level, one great round hall
  wallPct: 43, smoothTimes: 4, minFloorPct: 32, // how the rooms are dug
  foeGapTiles: 7,  // no foe starts nearer than this many steps
  wakeTiles: 8,    // a foe this many steps away notices you
  way: { least: 5, pct: 5, pctEach: 4, holePct: 20, holeFalls: [2, 3], fallDamage: 5 }, // CAVE-6, CAVE-7
  health: 60, safeSec: 0.8, // CAVE-4
  keepPct: 50,     // CAVE-21: how much of its gold a lost trip keeps
  startPrizes: 2,  // CAVE-22: chest prizes in the bag for each place a trip starts below
  tripVersion: 4,  // CAVE-23: a kept trip of a version newer than this one, or one that makes no sense, is dropped
  // CAVE-15: every trip starts with the first; each other one waits in the first chest opened on its level or below.
  swords: [
    { name: 'Rusty Cutlass', level: 1, art: 'swordRusty', sweep: 'slash', damage: 10, reachPx: 21, arcDeg: 150, everySec: 0.42, pushPx: 9 },
    { name: 'Steel Sabre', level: 10, art: 'swordSteel', sweep: 'slashSteel', damage: 24, reachPx: 23, arcDeg: 150, everySec: 0.36, pushPx: 9 },
    { name: "Kraken's Tooth", level: 20, art: 'swordKraken', sweep: 'slashKraken', damage: 42, reachPx: 26, arcDeg: 190, everySec: 0.42, pushPx: 14 },
  ],
  // CAVE-24: other kinds of weapon, one lying somewhere in each place. Each is as good as the sword it goes with
  // (CAVE-15): these are times that sword's numbers, and pixels or degrees of its own.
  arms: {
    sword: { name: '', what: 'Quick, and all round.', art: 'sword', damageTimes: 1, everyTimes: 1, pushTimes: 1, reachMorePx: 0 },
    axe: { name: 'Axe', what: 'Slow, but it hits hard and wide.', art: 'axe', damageTimes: 1.8, everyTimes: 1.75, pushTimes: 1.8, reachMorePx: 1, arcDeg: 230 },
    pike: { name: 'Pike', what: 'A long reach, straight ahead.', art: 'pike', damageTimes: 1.05, everyTimes: 1, pushTimes: 1.3, reachMorePx: 13, arcDeg: 50 },
  },
  tiers: ['Rusty', 'Steel', 'Kraken'], // what an axe or a pike is called with each sword's strength
  // CAVE-25: spikes in the floor, in short rows, from `from` down. Down, then the tips show, then up.
  traps: { from: 3, first: 1, each: 0.16, most: 4, row: [2, 4], downSec: 1.7, warnSec: 0.6, upSec: 0.7, damage: 7, foeDamage: 14 },
  // CAVE-26: a cracked wall with a small room behind it.
  secret: { pct: 50, hp: 30, room: [3, 2], gems: 1, coins: 3 },
  // CAVE-27: veins to dig, and what the ore is for.
  veins: { ore: { first: 1, each: 0.09 }, gem: { first: 0.4, each: 0.06 } },
  gemGold: 4, // times a coin's gold on that level
  sharpen: { ore: 5, pct: 6, most: 5 },
  // CAVE-28: bombs carried as well as the gun.
  bombs: { start: 2, most: 5, fuseSec: 1.1, blastPx: 42, damage: 30, gapSec: 0.4 },
  // CAVE-29: food carried for later.
  food: { most: 3, kinds: ['meat', 'bread'] },
  // CAVE-31, CAVE-32: at most one of each in a place, on a level of its own; `pct` is how often. Prices are times a coin's gold on that level.
  spots: { trader: { from: 2, pct: 65, wares: 3 }, shrine: { pct: 60 } },
  wares: {
    bomb: { name: 'Bomb', what: 'One more to throw down.', price: 8, weight: 20 },
    food: { name: 'Bread', what: 'For your bag.', price: 8, weight: 25 },
    powder: { name: 'Powder', what: 'Fills your gun right up.', price: 9, weight: 15 },
    whetstone: { name: 'Whetstone', what: 'Sharpens your weapon once.', price: 24, weight: 20 },
    gear: { name: '', what: '', price: 36, weight: 20 }, // one of cave.gear
  },
  deals: { // for this level only
    greed: { name: 'The Greedy Idol', what: 'Twice the gold on this level. But foes and spikes hurt half as much again.', goldTimes: 2, hurtTimes: 1.5 },
    fury: { name: 'The Silent Idol', what: 'Your blade hits half as hard again on this level. But your gun stays quiet.', bladeTimes: 1.5, noGun: true },
    path: { name: 'The Hungry Idol', what: 'It shows you the way on, right now. It takes a quarter of your health.', costPct: 25 },
  },
  mimic: { from: 3, pct: 20, wakePx: 17 }, // CAVE-33: how often a level has a chest that bites, and how near it lets you come
  // CAVE-34: a monkey that takes some of your gold and runs. `most` is times a coin's gold on that level.
  thief: { from: 2, pct: 22, takesPct: 25, most: 15, runSec: 11, runPxPerSec: 63, backTimes: 2, coins: 4 },
  // CAVE-35: the parrot: what it fetches lies within `rangePx` of you.
  parrot: { rangePx: 120, speedPxPerSec: 135, waitSec: 0.7, restSec: 0.9, seeMorePx: 20 },
  // CAVE-36: old finds for the museum on the start island, two to a place, and two in the Deep Below. `pct` is how often a place has one you don't have yet.
  relic: { pct: 45 },
  relics: {
    relicCrab: { name: 'Golden Crab', place: 1, what: 'It walks sideways when nobody looks.' },
    relicCompass: { name: 'Old Compass', place: 1, what: 'It points at the nearest snack.' },
    relicFrog: { name: 'Jade Frog', place: 2, what: 'Rub its back and it hums a sea song.' },
    relicMask: { name: 'Mossy Mask', place: 2, what: 'The face on it was smiling yesterday.' },
    relicSkull: { name: 'Silver Skull', place: 3, what: 'Captain Nobody. He never says a word.' },
    relicFlute: { name: 'Bone Flute', place: 3, what: 'It knows one song, and skeletons hate it.' },
    relicStar: { name: 'Frozen Star', place: 4, what: 'Cold to touch. It never melts.' },
    relicEye: { name: 'Crystal Eye', place: 4, what: 'It sees around corners, and won\'t tell.' },
    relicScale: { name: 'Dragon Scale', place: 5, what: 'Still warm. Best not to ask.' },
    relicOpal: { name: 'Fire Opal', place: 5, what: 'There is a tiny sunset inside.' },
    relicEgg: { name: 'Kraken Egg', place: 6, what: 'Keep it dry. Please keep it dry.' },
    relicCrown: { name: 'Sunken Crown', place: 6, what: 'It belonged to a king with a very small head.' },
  },
  // CAVE-39: a barred door with a vault behind it. `rooms` are the vault's sizes in tiles, the biggest that fits first. `slide` is how many tiles a stone is from its plate.
  puzzle: { from: 2, pct: 75, rooms: [[3, 2], [3, 1], [1, 2]], kinds: ['levers', 'stones'], signs: ['sun', 'moon', 'star'], stones: 2, slide: [2, 3], pushSec: 0.3, backSec: 6, gems: 1, coins: 3 },
  // CAVE-40 to CAVE-42: levels that are a place of their own.
  sites: {
    pct: 65, reachPx: 21, isleGems: 2,
    kinds: {
      wreck: { from: 6, say: 'A wrecked ship! How did it get down here?', foeMix: { skeleton: 36, ghost: 18, caveCrab: 24, bat: 22 }, smashMix: { rock: 0, crate: 70, pot: 30 }, goldTimes: 1.5 },
      lake: { from: 2, say: 'A lake! Something shines on the island.' },
      mine: { from: 2, say: 'An old mine. Does the cart still run?' },
    },
    cart: { speedPxPerSec: 190, widePx: 12, damage: 40, coins: 6 },
  },
  // CAVE-16: found in the other chests, each up to `most` times. `pct` is what one adds.
  gear: {
    boots: { name: 'Boots', what: 'You walk faster.', pct: 8, most: 3 },
    coat: { name: 'Coat', what: 'Hits hurt less.', pct: 12, most: 3 },
    pouch: { name: 'Powder pouch', what: 'More shots, and your gun is full.', shots: 4, most: 3 },
    charm: { name: 'Lucky charm', what: 'More things drop something.', pct: 15, most: 3 },
  },
  smashHp: { rock: 18, crate: 9, pot: 1, ore: 40, gem: 40 },
  smashMix: { rock: 45, crate: 30, pot: 25 },
  shotsStart: 6, shotsMax: 10, fireGapSec: 0.45, // CAVE-8
  guns: {
    swivel: { name: 'Swivel Gun', what: 'One heavy ball. It goes through two foes.', icon: 'swivelGun', damage: 26, count: 1, spreadDeg: 0, speedPxPerSec: 210, rangePx: 150, radiusPx: 3, pierce: 1 },
    grape: { name: 'Grapeshot', what: 'Six pellets in a fan. Best up close.', icon: 'grapeshot', damage: 9, count: 6, spreadDeg: 55, speedPxPerSec: 190, rangePx: 75, radiusPx: 2, pierce: 0 },
    keg: { name: 'Powder Keg', what: 'A thrown keg. It blows up foes and rocks around it.', icon: 'powderKegs', damage: 24, count: 1, spreadDeg: 0, speedPxPerSec: 120, rangePx: 70, radiusPx: 3, pierce: 0, blastPx: 32 },
  },
  foes: { // CAVE-9
    caveCrab: { name: 'Crab', hp: 16, touch: 7, speedPxPerSec: 52, radiusPx: 6, goSec: 0.8, restSec: 0.55 },
    slime: { name: 'Slime', hp: 22, touch: 8, speedPxPerSec: 78, radiusPx: 6, goSec: 0.35, restSec: 0.6, splits: 2, into: 'slimelet' },
    slimelet: { name: 'Slimelet', hp: 8, touch: 4, speedPxPerSec: 84, radiusPx: 4, goSec: 0.28, restSec: 0.45 },
    snake: { name: 'Snake', hp: 18, touch: 9, speedPxPerSec: 30, radiusPx: 5, goSec: 1, restSec: 0, strike: { rangePx: 66, warnSec: 0.55, speedPxPerSec: 170, sec: 0.38, everySec: 2.2 } },
    skeleton: { name: 'Skeleton', hp: 30, touch: 8, speedPxPerSec: 26, radiusPx: 5, goSec: 1, restSec: 0, throws: { rangePx: 100, warnSec: 0.6, speedPxPerSec: 85, damage: 9, radiusPx: 3, everySec: 2.6 } },
    // CAVE-18: one more for each place. `moves` 'flies' goes over things to smash, 'drifts' through walls too.
    bat: { name: 'Bat', hp: 10, touch: 5, speedPxPerSec: 74, radiusPx: 5, goSec: 1.3, restSec: 0.5, moves: 'flies', weave: 1 },
    puffcap: { name: 'Puffcap', hp: 24, touch: 4, speedPxPerSec: 0, radiusPx: 6, goSec: 1, restSec: 0, heavy: true, burst: { rangePx: 34, warnSec: 0.75, radiusPx: 38, damage: 10, everySec: 2.4 } },
    mimic: { name: 'Biting chest', hides: true, hp: 40, touch: 9, speedPxPerSec: 46, radiusPx: 7, goSec: 0.5, restSec: 0.6, strike: { rangePx: 50, warnSec: 0.5, speedPxPerSec: 165, sec: 0.32, everySec: 1.9 } }, // CAVE-33
    monkey: { name: 'Monkey', steals: true, hp: 26, touch: 0, speedPxPerSec: 108, radiusPx: 6, goSec: 1, restSec: 0 }, // CAVE-34
    ghost: { name: 'Ghost', hp: 20, touch: 8, speedPxPerSec: 34, radiusPx: 6, goSec: 1, restSec: 0, moves: 'drifts', weave: 0.4 },
    golem: { name: 'Crystal golem', hp: 52, touch: 9, speedPxPerSec: 22, radiusPx: 7, goSec: 1, restSec: 0, heavy: true, burst: { rangePx: 30, warnSec: 0.85, radiusPx: 42, damage: 13, everySec: 2.8 } },
    // CAVE-19: the boss on the bottom level. `at` is the share of its health left when it calls for help, in percent.
    cinderbones: { name: 'Cinderbones', boss: true, hp: 420, touch: 6, speedPxPerSec: 34, radiusPx: 12, goSec: 1.1, restSec: 0, heavy: true, moves: 'crushes', gunPct: 50, // how much of a gun's damage it takes
      angryPct: 45, angryGoSec: 0.6,
      charge: { warnSec: 0.8, speedPxPerSec: 200, sec: 0.7, dazedSec: 1.4, damage: 9 },
      slam: { warnSec: 1.3, radiusPx: 50, shutPx: 28, wallPx: 14, // no slam at someone this close to it and to a wall
        damage: 8, flames: 8, flameSec: 2.2, flameRadiusPx: 6, flameDamage: 4 },
      throws: { warnSec: 0.7, count: 5, angryCount: 8, spreadDeg: 90, speedPxPerSec: 90, rangePx: 130, damage: 5, radiusPx: 3 },
      calls: { at: [66, 33], kind: 'bat', count: 3 }, goldTimes: 4, goldDrops: 8 },
    // CAVE-30: a boss for each other place, made of the same moves.
    pincers: { name: 'Old Pincers', boss: true, hp: 140, touch: 4, speedPxPerSec: 36, radiusPx: 13, goSec: 1.2, restSec: 0, heavy: true, moves: 'crushes', gunPct: 60, angryPct: 40, angryGoSec: 0.8,
      charge: { warnSec: 0.85, speedPxPerSec: 170, sec: 0.7, dazedSec: 1.6, damage: 6 },
      slam: { warnSec: 1.2, radiusPx: 42, shutPx: 28, wallPx: 14, damage: 6, flames: 0 },
      calls: { at: [50], kind: 'caveCrab', count: 2 }, feeds: 2, goldTimes: 2, goldDrops: 6 },
    puffKing: { name: 'The Puffcap King', boss: true, hp: 115, touch: 3, speedPxPerSec: 16, radiusPx: 13, goSec: 1.2, restSec: 0, heavy: true, moves: 'crushes', gunPct: 60, angryPct: 40, angryGoSec: 0.8,
      slam: { warnSec: 1.3, radiusPx: 46, shutPx: 28, wallPx: 14, damage: 6, flames: 8, flameSec: 2.4, flameRadiusPx: 6, flameDamage: 2, look: 'sporeCloud' },
      throws: { warnSec: 0.8, count: 7, angryCount: 9, spreadDeg: 360, speedPxPerSec: 65, rangePx: 110, damage: 3, radiusPx: 3, look: 'spore' },
      calls: { at: [60, 30], kind: 'slime', count: 1 }, feeds: 2, goldTimes: 2, goldDrops: 6 },
    boneBosun: { name: 'The Bone Bosun', boss: true, hp: 250, touch: 4, speedPxPerSec: 32, radiusPx: 11, goSec: 1.1, restSec: 0, heavy: true, moves: 'crushes', gunPct: 60, angryPct: 40, angryGoSec: 0.7,
      charge: { warnSec: 0.8, speedPxPerSec: 185, sec: 0.6, dazedSec: 1.5, damage: 6 },
      throws: { warnSec: 0.7, count: 4, angryCount: 6, spreadDeg: 75, speedPxPerSec: 90, rangePx: 130, damage: 3, radiusPx: 3 },
      calls: { at: [60, 30], kind: 'skeleton', count: 1 }, feeds: 2, goldTimes: 2, goldDrops: 7 },
    shatterhorn: { name: 'Shatterhorn', boss: true, hp: 290, touch: 4, speedPxPerSec: 24, radiusPx: 14, goSec: 1.2, restSec: 0, heavy: true, moves: 'crushes', gunPct: 60, angryPct: 40, angryGoSec: 0.8,
      charge: { warnSec: 0.9, speedPxPerSec: 180, sec: 0.7, dazedSec: 1.6, damage: 7 },
      slam: { warnSec: 1.35, radiusPx: 52, shutPx: 30, wallPx: 14, damage: 7, flames: 0 },
      throws: { warnSec: 0.8, count: 9, angryCount: 13, spreadDeg: 360, speedPxPerSec: 75, rangePx: 120, damage: 3, radiusPx: 3, look: 'splinter' },
      calls: { at: [], kind: 'bat', count: 0 }, feeds: 2, goldTimes: 2, goldDrops: 8 },
    fireSlime: { name: 'Fire slime', hp: 22, touch: 8, speedPxPerSec: 76, radiusPx: 6, goSec: 0.35, restSec: 0.7, flame: { sec: 1.8, radiusPx: 6, damage: 6 } },
  },
  drops: { treasure: { gold: 70, pack: 8, powder: 12 }, smash: { gold: 25, pack: 5, powder: 9, bread: 3, bomb: 4 }, foe: { gold: 44, pack: 14, powder: 18, bomb: 4 }, snake: { meat: 35, gold: 35, powder: 15 }, mimic: { gem: 90 } }, // CAVE-10, in percent; the rest drops nothing
  mostDropPct: 90, // however many lucky charms (CAVE-16)
  heals: { pack: 20, meat: 12, bread: 12 }, powderShots: 2, pickupPx: 24,
  chest: { mix: { health: 32, boots: 14, coat: 22, pouch: 18, charm: 14 }, maxHealth: 15 }, // CAVE-11
  treasureGold: 500,
};
