// Doubloons and the Shipyard (between runs). Skua owns these numbers
// (docs/RULES.md, sections 6 and 8, and "Starting values").
export const meta = {
  goldPerDoubloon: 10, // META-1 (owner agreed)
  winMult: 1.5,        // META-1 (owner agreed)
  refundShare: 1.0,    // META-4
  refundHulls: false,  // HULL-5: does Refund All also sell back bought hulls? (open item 2 for the owner)
  // META-3, META-5. Bought on the Shipyard screen; ranks start at 0.
  // Each rank adds its effect keys once (the same keys as crew, CREW-2; rerolls: LVL-7; banishes, packPct and startGold: META-8).
  shipyard: {
    hullPlanks:  { name: 'Hull Planks', maxHull: 10, maxRanks: 5, costBase: 40, costStep: 20 },
    gunCrew:     { name: 'Gun Crew', damagePct: 5, maxRanks: 5, costBase: 50, costStep: 25 },
    sailCloth:   { name: 'Sail Cloth', speedPct: 5, maxRanks: 3, costBase: 40, costStep: 20 },
    longGlass:   { name: 'Long Glass', pickupPct: 10, maxRanks: 3, costBase: 30, costStep: 15 },
    spareCharts: { name: 'Spare Charts', rerolls: 1, maxRanks: 3, costBase: 60, costStep: 30 },
    // META-8
    blackSpots:  { name: 'Black Spots', banishes: 1, maxRanks: 2, costBase: 50, costStep: 50 },
    seaBiscuits: { name: 'Sea Biscuits', packPct: 20, maxRanks: 3, costBase: 50, costStep: 50 },
    seaChest:    { name: 'Sea Chest', startGold: 15, maxRanks: 3, costBase: 50, costStep: 75 },
  },
};

// Playtest mode's "unlimited money" (TEST-3): far more than everything costs.
export const playtest = { doubloons: 99999, gold: 9999 };

// The save on the phone (META-6): where it lives and its format's version.
// Bump `version` only with a migration in web/js/save.js.
export const save = {
  key: 'broadside.save',
  version: 3, // META-7: 2 added the hulls, the paint and what was paid; 3 the captain levels, with a fresh start (CPT-8)
  freshFrom: 3, // CPT-8: a save older than this keeps its doubloons and paint, and starts again
  asideKey: 'broadside.save.before-levels', // where that older save is kept
  // What the ranks cost while games kept saves without a record of what was paid (every
  // release up to 0.2.6): [costBase, costStep]. A rank with no record was bought at these,
  // so it is refunded at these (META-4). History: never change it, whatever the prices do.
  oldCosts: { hullPlanks: [40, 20], gunCrew: [50, 25], sailCloth: [40, 20], longGlass: [30, 15], spareCharts: [60, 30] },
  // How many unreadable saves are kept aside ("<key>.unreadable", then
  // "<key>.unreadable.2" ...); past this the oldest goes. (Tern's value, storage only.)
  unreadableKeep: 3,
};
