// Seaweed, rocks and islands (TERR rules). The owner asked for all three on
// 2026-12-22; the numbers are in docs/RULES.md, section 10 and "Starting values".
export const terrain = {
  enabled: true,     // false: open sea everywhere (for tests)
  cellPx: 240,       // the sea is cut into squares this wide, each holding one thing at most (TERR-1)
  gapPx: 72,         // open water between any two of them; wider than Fort Barnacle (a test checks)
  clearStartPx: 120, // nothing this near the place where a leg starts (TERR-2)
  // The chance, in 100, of each kind in a square, by leg; the rest is open sea.
  leg1: { seaweed: 18, rocks: 12, island: 8 },
  leg2: { seaweed: 28, rocks: 16, island: 6 },
  leg3: { seaweed: 14, rocks: 22, island: 10 },
  seaweed: { radiiPx: [32, 44], slowPct: 40 }, // TERR-3
  rocks: { radiiPx: [12] },                    // TERR-4
  island: { radiiPx: [24, 40] },               // TERR-4
  dropOutPx: 4,      // drops from a foe sunk over land lie this far off the shore (TERR-8)
};
