// Waves, surges and lulls, and the screen limits. Skua owns these numbers
// (docs/RULES.md, section 4 and "Starting values").
export const waves = {
  leg1: {
    ratePerMin: [1.5, 2.2, 3.0, 3.8, 4.5], // foes per second in a surge, for minutes 0 to 4
    mixPerMin: [
      { raider: 100 },
      { raider: 70, shark: 20, seaHorse: 10 },
      { raider: 50, shark: 25, seaHorse: 15, fireShip: 10 },
      { raider: 40, shark: 20, seaHorse: 10, crab: 10, fireShip: 20 },
      { raider: 30, shark: 25, seaHorse: 10, crab: 10, fireShip: 25 },
    ],
    elitesAtSec: [130, 190],
    elite: 'seaSerpent',
  },
  // Legs 2 and 3 reuse leg 1's table (WAVE-8), with these weights added.
  newcomers: [
    {},
    { squid: 10, mermaid: 8, sloop: 6 },
    { squid: 10, mermaid: 8, sloop: 6, whale: 1 }, // whale was 4: whales piled up and made most of leg 3's coverage spikes (balance pass 1)
  ],
};

export const wave = {
  lullsEnabled: true,
  surgeSec: 45,
  lullSec: 15,
  lullRateMult: 0.15,
};

export const caps = {
  enabled: true,
  maxAlive: [200, 220, 240], // by leg (owner approved 2026-12-21, after Petrel's playtest)
  maxCoverage: 0.25,
  lullTargetCoverage: 0.10,
};

export const coverage = {
  cellPx: 5,
};
