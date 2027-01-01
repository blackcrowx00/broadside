// Doubloons and the Shipyard (between runs). Skua owns these numbers
// (docs/RULES.md, sections 6 and 8, and "Starting values").
export const meta = {
  goldPerDoubloon: 10, // META-1 (owner agreed)
  winMult: 1.5,        // META-1 (owner agreed)
  // META-3, META-5. Bought on the Shipyard screen; ranks start at 0.
  // Each rank adds its effect keys once (the same keys as crew, CREW-2; rerolls: LVL-7; banishes, packPct and startGold: META-8;
  // critPct, critDamagePct and guns: META-10, META-11).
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
    // META-10
    ironPlating: { name: 'Iron Plating', hitCutPct: 2, maxRanks: 5, costBase: 60, costStep: 40 },
    caulking:    { name: 'Caulking', hullPerSec: 0.025, maxRanks: 4, costBase: 60, costStep: 40 },
    dryPowder:   { name: 'Dry Powder', cooldownCutPct: 2, maxRanks: 4, costBase: 70, costStep: 40 },
    seaStories:  { name: 'Sea Stories', xpPct: 3, maxRanks: 3, costBase: 60, costStep: 50 },
    deepPockets: { name: 'Deep Pockets', goldPct: 5, maxRanks: 3, costBase: 60, costStep: 50 },
    keenEye:     { name: 'Keen Eye', critPct: 2, maxRanks: 5, costBase: 60, costStep: 40 },
    heavyShot:   { name: 'Heavy Shot', critDamagePct: 20, maxRanks: 4, costBase: 60, costStep: 40 },
    // META-11
    armoury:     { name: 'Armoury', guns: 1, maxRanks: 2, costBase: 200, costStep: 200 },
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
  backupsKey: 'broadside.save.backups', // SAFE-2: the save as it was before each of the last updates
  backups: 3, // how many
  runKey: 'broadside.run', // MID-2: the run in progress, apart from the save
  runsPaid: 60, // MID-4: how many of the last paid runs the save remembers, so that none is paid twice; and SAFE-3: an earlier save that is further back than this can't be proved to be overtaken, and stays
  runsPaidLeast: 12, // SAFE-3: how many the games before 1.4.40 remembered: a shorter list was never cut
  replacedKey: 'broadside.save.before-code', // where the games before 1.4.40 kept the last save that another took the place of: only read now (SAFE-3)
  putAsideKey: 'broadside.save.put-aside', // SAFE-3: every save that another took the place of, until it is put back
  // What the ranks cost while games kept saves without a record of what was paid (every
  // release up to 0.2.6): [costBase, costStep]. A rank with no record was bought at these,
  // so that is what its record says (META-7). History: never change it, whatever the prices do.
  oldCosts: { hullPlanks: [40, 20], gunCrew: [50, 25], sailCloth: [40, 20], longGlass: [30, 15], spareCharts: [60, 30] },
  // How many unreadable saves are kept aside ("<key>.unreadable", then
  // "<key>.unreadable.2" ...); past this the oldest goes. (Tern's value, storage only.)
  unreadableKeep: 3,
};

// Newer versions of the game (SAFE-7, SAFE-8). (Tern's values.)
export const update = {
  askEverySec: 600, // SAFE-8: once it was answered, the game doesn't ask again by itself for this long
  askAgainSec: 20, // SAFE-8: nor for this long after no answer, or a download that broke off
  checkMostSec: 10, // SAFE-7: "Checking..." never shows for longer
  saySec: 6, // SAFE-7: how long the button says what a tap found
  startMostSec: 3, // SAFE-9: how long a tap on "Update to" waits for the new version to take over
  reloadMostSec: 10, // SAFE-9: is the game still here this long after that, the button is itself again
  lookEverySec: 1, // SAFE-7: how often the button looks how far a download is
  lookMostSec: 2, // SAFE-8: how long it waits for the phone to tell what is here
  stepSec: 0.1, // the pause between two looks while something is about to change
};
