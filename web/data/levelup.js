// The level-up picker. Skua owns these numbers (docs/RULES.md, section 5 and
// "Starting values").
export const levelUp = {
  inputLockSec: 0.4,   // LVL-1
  cards: 3,            // LVL-2 (owner agreed)
  ownedWeightMult: 3, // LVL-4 (balance pass 2, 2026-12-22: was 1.5)
  rerolls: 3,          // LVL-7, per run
  banishes: 1,         // LVL-9, per run
  skipGold: 5,         // LVL-8
  patchHull: 20,       // LVL-5 fill-in card
  goldPouch: 15,       // LVL-5 fill-in card
};
