// Crew (passives). Skua owns these numbers (docs/RULES.md, section 3 and
// "Starting values").
//
// Each crew member's effect keys are added once per level (CREW-1):
//   damagePct, cooldownCutPct, pickupPct, speedPct: percentage bonuses (CREW-2, CREW-3)
//   hullPerSec, maxHull: flat bonuses (CREW-2); maxHull also repairs that much when taken
//   hullPerSink: flat, base 0: hull repaired per foe sunk that drops its loot (CREW-5)
//   reachPct: percent on every weapon's range, shot speed and leap (CREW-6)
//   hitCutPct: percent off touch damage and shots that hit the ship (CREW-7)
//   goldPct, xpPct: percent more from coins (CREW-8) and gems (CREW-9)
//   rerollsPerLevel: level-up rerolls given once when that level is taken (LVL-7)
export const slots = {
  crew: 6,
};

export const crew = {
  maxLevel: 5,
  masterGunner:  { name: 'Master Gunner', weight: 1, damagePct: 10 },
  powderMonkey:  { name: 'Powder Monkey', weight: 1, cooldownCutPct: 8 },
  lookout:       { name: 'Lookout', weight: 1, pickupPct: 20 },
  carpenter:     { name: 'Carpenter', weight: 1, hullPerSec: 0.2 },
  salvager:      { name: 'Salvager', weight: 1, hullPerSink: 0.1 },
  shipsCook:     { name: "Ship's Cook", weight: 1, maxHull: 20 },
  sailmaker:     { name: 'Sailmaker', weight: 1, speedPct: 8 },
  luckyDoubloon: { name: 'Lucky Doubloon', weight: 1, rerollsPerLevel: 1 },
  spyglass:      { name: 'Spyglass', weight: 1, reachPct: 8 },
  ironFigurehead: { name: 'Iron Figurehead', weight: 1, hitCutPct: 6 },
  quartermaster: { name: 'Quartermaster', weight: 1, goldPct: 8 },
  shipsCat:      { name: "Ship's Cat", weight: 1, xpPct: 8 },
};
