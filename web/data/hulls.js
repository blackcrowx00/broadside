// The hull classes (docs/RULES.md, "Hull classes", HULL-1 to HULL-6). Skua owns
// these numbers. A hull with price 0 is owned from the start, and the first of
// those is the one a new save picks. The Sloop's numbers are the same as in
// ship.js and run.startWeapon, which is where a run reads them (HULL-3; a test
// checks they agree). The key is also the ship's sprite (web/art/sprites/player.js).
export const hulls = {
  sloop: {
    name: 'Sloop', price: 0, hull: 100, speedPxPerSec: 80, turnDegPerSec: 360, radiusPx: 8,
    startWeapons: [{ id: 'deckCannons', level: 1 }],
  },
  brigantine: {
    name: 'Brigantine', price: 150, hull: 120, speedPxPerSec: 76, turnDegPerSec: 360, radiusPx: 9,
    startWeapons: [{ id: 'deckCannons', level: 1 }, { id: 'swivelGun', level: 1 }],
  },
  frigate: {
    name: 'Frigate', price: 350, hull: 180, speedPxPerSec: 70, turnDegPerSec: 240, radiusPx: 10,
    startWeapons: [{ id: 'deckCannons', level: 2 }],
  },
};
