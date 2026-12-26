// The Ship's Cat on the start island (CAT rules). Skua owns these numbers (docs/RULES.md, "Starting values").
export const cat = {
  gapPx: 20,      // CAT-1: how close behind the pirate it stays
  startPx: 30,    // and how far ahead they get before it sets off
  speedTimes: 1.3, // its speed, in the pirate's
  sitSec: 1.2,    // it sits down once it has stood this long
  // CAT-3: what it can wear, one hat and one bow at a time. Bought once, with doubloons.
  things: {
    hatWool: { kind: 'hat', name: 'Wool cap', price: 40 },
    hatStraw: { kind: 'hat', name: 'Straw hat', price: 40 },
    hatPirate: { kind: 'hat', name: 'Pirate hat', price: 80 },
    hatCrown: { kind: 'hat', name: 'Crown', price: 200 },
    bowRed: { kind: 'bow', name: 'Red bow', price: 20 },
    bowBlue: { kind: 'bow', name: 'Blue bow', price: 20 },
    bowViolet: { kind: 'bow', name: 'Violet bow', price: 30 },
    bowGold: { kind: 'bow', name: 'Gold bow', price: 60 },
  },
};
