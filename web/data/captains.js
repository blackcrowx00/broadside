// Captains to choose and keepsakes (CAPN and KEEP rules). Skua owns these numbers (docs/RULES.md).
// `gives` and `costs` hold crew-style effect keys (crew.js) plus `rerolls`; a cost is a negative number.
// `weapon` comes aboard at level 1 if a slot is free. `deed` opens the captain: a count kept in the save.
export const captains = {
  list: {
    pip:    { name: 'Captain Pip', gives: {}, costs: {} }, // CAPN-1: everyone's first, plain sailing
    polly:  { name: 'Captain Polly', weapon: 'parrot', gives: {}, costs: { maxHull: -10 }, deed: { key: 'sunk', count: 1000 } },
    nell:   { name: 'Captain Nell', gives: { speedPct: 12 }, costs: { damagePct: -4 }, deed: { key: 'legs', count: 5 } },
    gus:    { name: 'Captain Gus', weapon: 'powderKegs', gives: {}, costs: { speedPct: -3 }, deed: { key: 'whirls', count: 3 } },
    penny:  { name: 'Captain Penny', gives: { goldPct: 20 }, costs: { maxHull: -8 }, deed: { key: 'gold', count: 2000 } },
    jo:     { name: 'Captain Jo', gives: { rerolls: 3 }, costs: { cooldownCutPct: -2 }, deed: { key: 'level', count: 25 } },
    ironbeard: { name: 'Captain Ironbeard', gives: { maxHull: 25 }, costs: { speedPct: -10 }, deed: { key: 'wins', count: 1 } },
  },
  // KEEP rules: what a found keepsake costs to own, and the level it starts at.
  keepsake: { price: 120, level: 1 },
};
