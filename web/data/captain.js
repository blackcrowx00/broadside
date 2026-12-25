// Captain levels (CPT rules): one level for the player, raised by the XP every run earns. Levels open
// things; they never make a ship stronger. Skua owns these numbers (docs/RULES.md, "Starting values").
export const captain = {
  xpPerMinute: 10, // CPT-1: each full minute at sea
  xpPerLeg: 50,    // each leg finished
  xpPerWhirl: 50,  // each whirlpool boss sunk
  xpForWin: 200,   // Fort Barnacle sunk
  cavesCardBelow: 5, // CAVE-20: who gets the caves' card on the title
  firstCost: 100,  // CPT-2: what level 2 costs
  costBase: 230,   // level 3
  costStep: 30,    // each level after that costs this much more
  // CPT-3, CPT-4: level 1 up. `hull` is a ship that opens, `yard` Shipyard upgrades, `looks` prizes for the
  // ship's looks (CPT-9, names in web/data/badges.js), `feature` a part of the game (or a list); `soon` marks what isn't built yet (CPT-5).
  levels: [
    { rank: 'Castaway', opens: 'Junkyard Raft', hull: 'junkyardRaft' },
    { rank: 'Deckhand', opens: 'Sloop', hull: 'sloop' },
    { rank: 'Powder Monkey', opens: 'Brigantine and the caves', hull: 'brigantine', feature: 'caves' },
    { rank: 'Ordinary Seaman', opens: 'A flag and 2 Shipyard ranks', yard: ['ironPlating', 'caulking'], looks: ['flag:anchor'] },
    { rank: 'Able Seaman', opens: 'Schooner', hull: 'schooner' },
    { rank: 'Gunner', opens: 'More Shipyard ranks', yard: ['blackSpots', 'seaBiscuits', 'seaChest'] },
    { rank: 'Boatswain', opens: 'Frigate', hull: 'frigate' },
    { rank: 'Quartermaster', opens: 'Bounty Captain, 3 Shipyard ranks', yard: ['dryPowder', 'seaStories', 'deepPockets'], feature: 'bounty' },
    { rank: 'Sailing Master', opens: 'Bomb Ketch', hull: 'bombKetch' },
    { rank: 'Midshipman', opens: 'Wild seas, Fittings, 2 Shipyard ranks', yard: ['keenEye', 'heavyShot'], feature: ['fittings', 'wild'] },
    { rank: 'Lieutenant', opens: 'Turtle Ship', hull: 'turtleShip' },
    { rank: 'Commander', opens: 'The Armoury', yard: ['armoury'] },
    { rank: 'Captain', opens: 'A figurehead', looks: ['bow:mermaid', 'bow:serpent', 'bow:swan'] },
    { rank: 'Commodore', opens: 'Galleon', hull: 'galleon' },
    { rank: 'Rear Admiral', opens: 'Patterned sails', looks: ['pattern:stars', 'pattern:chevrons', 'pattern:lines'] },
    { rank: 'Vice Admiral', opens: 'Davy Jones', feature: 'davyJones' },
    { rank: 'Admiral', opens: "An admiral's flag", looks: ['flag:admiral'] },
    { rank: 'Admiral of the Fleet', opens: 'Flying Dutchman', hull: 'flyingDutchman' },
    { rank: 'Pirate Lord', opens: 'Golden sails', looks: ['pattern:gold'] },
    { rank: 'Pirate Legend', opens: "The legend's flag", looks: ['flag:legend'] },
  ],
};
