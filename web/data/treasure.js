// The Cursed Treasure at sea (docs/RULES.md, TREA rules). Skua owns these numbers.
export const treasure = {
  name: 'Cursed Treasure',
  fromLeg: 2,        // TREA-1
  fromSec: 40, jitterSec: 60, // TREA-1: seconds into the leg
  distPx: 170,       // TREA-1: how far from the ship it comes up
  staySec: 40,       // TREA-2
  touchPx: 22,       // TREA-3
  hullShare: 0.35, keepShare: 0.1, // TREA-4: the hull it costs, and what it always leaves
  huntSec: 90,       // TREA-4
};
