// Ship fittings (FIT rules): bought once, two fitted at a time, each gives something and costs
// something. Skua owns these numbers (docs/RULES.md). `gives` and `costs` hold crew-style effect
// keys (crew.js), or `bowDamage` (FIT-5) and `weedProof` (FIT-6); a cost is a negative number.
export const fittings = {
  slots: 2,
  bowArcDeg: 120, // FIT-5: how wide the front of the ship is
  parts: {
    ramBow:       { name: 'Ram Bow', price: 150, gives: { bowDamage: 120 }, costs: { cooldownCutPct: -5 } },
    copperBottom: { name: 'Copper Bottom', price: 150, gives: { weedProof: 1 }, costs: { maxHull: -5 } },
    extraSails:   { name: 'Extra Sails', price: 150, gives: { speedPct: 10 }, costs: { maxHull: -10 } },
  },
};
