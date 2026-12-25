// Upgrade tiers (RAR rules) and cursed items (CURSE rules). Skua owns these numbers
// (docs/RULES.md, "Starting values"). Every list goes by tier: Rope, Brass, Silver, Gold.
export const rarity = {
  names: ['Rope', 'Brass', 'Silver', 'Gold'],
  fromSec: [0, 120, 300, 420],  // RAR-2: play time at sea from which a tier can come on a card or offer
  weights: [60, 25, 11, 4],     // RAR-2: of the tiers open by then
  chestWeights: [0, 60, 30, 10], // RAR-3: a chest is Brass at least, at any time
  damagePct: [0, 2, 4, 8],     // RAR-4: added to that weapon's damage, for the run
  crewShare: [0, 0.1, 0.25, 0.5], // RAR-5: this much of a level more
  priceMult: [1, 1.2, 1.5, 2],  // RAR-6
};

// Effect keys are those of crew (CREW-2), counted once. `rule`: it changes how something works (CURSE-4).
//   noMend: nothing mends the hull by itself; lure: gems and coins fly in from anywhere, and packs do nothing;
//   lastPlank: the first time the hull runs out, this share of it comes back.
export const curses = {
  fromSec: 120,   // CURSE-1
  chancePct: 10,  // CURSE-1: a level-up's last card
  max: 2,         // CURSE-3: held in a run
  minHull: 20,    // CURSE-5
  items: {
    widowsPowder:   { name: "Widow's Powder", damagePct: 30, maxHull: -30 },
    bloodySails:    { name: 'Bloody Sails', speedPct: 25, hitCutPct: -20 },
    misersPurse:    { name: "Miser's Purse", goldPct: 60, xpPct: -15 },
    crackedGlass:   { name: 'Cracked Hourglass', rule: true, cooldownCutPct: 20, noMend: 1 },
    sirensLantern:  { name: "Siren's Lantern", rule: true, damagePct: 10, lure: 1 },
    lastPlank:      { name: 'The Last Plank', rule: true, maxHull: -30, lastPlank: 0.3 },
  },
};
