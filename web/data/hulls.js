// The hull classes (docs/RULES.md, "Hull classes", HULL-1 to HULL-6). Skua owns
// these numbers. The ships are in the order
// they open (captain.js, CPT-4). One with price 0 is a gift at its level; the first of
// those, the Junkyard Raft, is the one a new save sails (HULL-1). The Sloop's numbers are the same as in
// ship.js and run.startWeapon, which is where a run reads them (HULL-3; a test
// checks they agree). The key is also the ship's sprite (web/art/sprites/player.js).
// `special` (HULL-7) always counts while sailing the ship; `top` is what its last level
// adds (SHIP-4). Both hold crew-style effect keys (crew.js), `rerolls`, `blastPct`
// (percent on every blastPx), `spikeDamage`, `weaponSlots` (HULL-11) or `ghostHull` (HULL-12); `top.weapon` is a starting weapon that begins one level up.
// `pushCutPct` (HULL-13): how much less a crowd pushes a big ship (0 if missing).
// `needsWins` (HULL-14): boss wins it takes before it can be bought.
export const hulls = {
  junkyardRaft: {
    name: 'Junkyard Raft', price: 0, hull: 70, speedPxPerSec: 78, turnDegPerSec: 360, radiusPx: 8,
    startWeapons: [], randomWeapon: 3, // HULL-9: one weapon at random, at this level
    special: { goldPct: 30 }, top: { goldPct: 20 },
  },
  sloop: {
    name: 'Sloop', price: 0, hull: 100, speedPxPerSec: 80, turnDegPerSec: 360, radiusPx: 8,
    startWeapons: [{ id: 'deckCannons', level: 1 }],
    top: { rerolls: 1 },
  },
  brigantine: {
    name: 'Brigantine', price: 150, hull: 150, speedPxPerSec: 76, turnDegPerSec: 360, radiusPx: 9,
    startWeapons: [{ id: 'deckCannons', level: 1 }, { id: 'swivelGun', level: 1 }],
    top: { weapon: 'swivelGun' },
  },
  schooner: {
    name: 'Schooner', price: 250, hull: 80, speedPxPerSec: 90, turnDegPerSec: 360, radiusPx: 8,
    startWeapons: [{ id: 'harpoonLine', level: 3 }],
    special: { pickupPct: 30 }, top: { pickupPct: 20 },
  },
  frigate: {
    name: 'Frigate', price: 350, hull: 150, speedPxPerSec: 70, turnDegPerSec: 240, radiusPx: 9, pushCutPct: 30,
    startWeapons: [{ id: 'deckCannons', level: 2 }],
    top: { weapon: 'deckCannons' },
  },
  bombKetch: {
    name: 'Bomb Ketch', price: 400, hull: 160, speedPxPerSec: 72, turnDegPerSec: 300, radiusPx: 9, pushCutPct: 30,
    startWeapons: [{ id: 'mortar', level: 1 }, { id: 'powderKegs', level: 1 }],
    special: { blastPct: 25 }, top: { blastPct: 15 },
  },
  turtleShip: {
    name: 'Turtle Ship', price: 600, hull: 170, speedPxPerSec: 70, turnDegPerSec: 200, radiusPx: 9, pushCutPct: 60,
    startWeapons: [{ id: 'deckCannons', level: 1 }],
    special: { spikeDamage: 60 }, top: { spikeDamage: 30 }, // HULL-10
  },
  galleon: {
    name: 'Galleon', price: 1000, hull: 225, speedPxPerSec: 70, turnDegPerSec: 150, radiusPx: 9, pushCutPct: 75,
    startWeapons: [{ id: 'deckCannons', level: 1 }],
    special: { weaponSlots: 1 }, top: { weapon: 'deckCannons' }, // HULL-11
  },
  flyingDutchman: {
    name: 'Flying Dutchman', price: 1200, needsWins: 1, hull: 80, speedPxPerSec: 84, turnDegPerSec: 360, radiusPx: 8,
    startWeapons: [{ id: 'deckCannons', level: 1 }, { id: 'boardingCrew', level: 1 }],
    special: { ghostHull: 1 }, top: { hullPerSink: 0.1 }, // HULL-12
  },
};

// Ship levels (SHIP rules), the same for every ship but for the last one's `top`.
export const hullLevels = {
  costs: [60, 120, 180, 240, 300], // SHIP-2: what level 1, 2, ... costs
  gives: [{ maxHull: 10 }, { speedPct: 3 }, { damagePct: 5 }, { maxHull: 10 }], // SHIP-3: levels 1 to 4
};
