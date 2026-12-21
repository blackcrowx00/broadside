// Doubloons and the Shipyard (between runs). Skua owns these numbers
// (docs/RULES.md, sections 6 and 8, and "Starting values").
export const meta = {
  goldPerDoubloon: 10, // META-1 (owner agreed)
  winMult: 1.5,        // META-1 (owner agreed)
  refundShare: 1.0,    // META-4
  // META-3, META-5. The Shipyard screen comes in the Content phase; until then every rank is 0.
  // Each rank adds its effect keys once (the same keys as crew, CREW-2; rerolls: LVL-7).
  shipyard: {
    hullPlanks:  { name: 'Hull Planks', maxHull: 10, maxRanks: 5, costBase: 40, costStep: 20 },
    gunCrew:     { name: 'Gun Crew', damagePct: 5, maxRanks: 5, costBase: 50, costStep: 25 },
    sailCloth:   { name: 'Sail Cloth', speedPct: 5, maxRanks: 3, costBase: 40, costStep: 20 },
    longGlass:   { name: 'Long Glass', pickupPct: 10, maxRanks: 3, costBase: 30, costStep: 15 },
    spareCharts: { name: 'Spare Charts', rerolls: 1, maxRanks: 3, costBase: 60, costStep: 30 },
  },
};

// The save on the phone (META-6): where it lives and its format's version.
// Bump `version` only with a migration in web/js/save.js.
export const save = {
  key: 'broadside.save',
  version: 1,
  // How many unreadable saves are kept aside ("<key>.unreadable", then
  // "<key>.unreadable.2" ...); past this the oldest goes. (Tern's value, storage only.)
  unreadableKeep: 3,
};
