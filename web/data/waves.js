// Waves, surges and lulls, and the screen limits. Skua owns these numbers
// (docs/RULES.md, section 4 and "Starting values").
export const waves = {
  leg1: {
    ratePerMin: [1.5, 2.4, 3.3, 4.1], // foes per second in a surge, for minutes 0 to 3
    mixPerMin: [
      { raider: 100 },
      { raider: 70, shark: 20, seaHorse: 10 },
      { raider: 45, shark: 25, seaHorse: 15, fireShip: 10, moonJelly: 5 },
      { raider: 34, shark: 20, seaHorse: 10, crab: 10, fireShip: 20, moonJelly: 6 },
    ],
    elitesAtSec: [130, 190],
    elites: ['seaSerpent', 'greatWhite'], // WAVE-14
  },
  // Leg 2, the night sea: creatures from below (WAVE-10). Rates are before leg.rateMult (WAVE-11).
  leg2: {
    ratePerMin: [1.5, 2.2, 3.0, 3.8, 4.5],
    mixPerMin: [
      { raider: 50, shark: 15, seaHorse: 25, squid: 10 },
      { raider: 27, shark: 15, seaHorse: 20, crab: 5, squid: 12, mermaid: 8, moonJelly: 5, ghostShip: 3, turtle: 5 },
      { raider: 15, shark: 15, seaHorse: 20, crab: 8, squid: 13, mermaid: 10, sloop: 2, moonJelly: 5, ghostShip: 5, turtle: 5, drummer: 2 },
      { raider: 12, shark: 15, seaHorse: 18, crab: 8, squid: 14, mermaid: 11, sloop: 3, moonJelly: 5, ghostShip: 6, turtle: 6, drummer: 2 },
      { raider: 9, shark: 14, seaHorse: 16, crab: 9, squid: 15, mermaid: 13, sloop: 4, moonJelly: 5, ghostShip: 7, turtle: 6, drummer: 2 },
    ],
    elitesAtSec: [120, 200],
    elites: ['seaSerpent', 'greatWhite', 'oldSnapper', 'queenJelly'], // WAVE-14
    swarm: { foe: 'shark', count: 12, gapPx: 9, atSec: [75, 135, 195, 255] }, // the shark shoal (WAVE-13)
  },
  // Leg 3, the dusk squall: the pirates' home water.
  leg3: {
    ratePerMin: [1.7, 2.4, 3.2, 4.0, 4.7],
    mixPerMin: [
      { raider: 55, shark: 15, crab: 10, fireShip: 10, sloop: 10 },
      { raider: 34, shark: 17, crab: 10, fireShip: 15, squid: 4, sloop: 12, ghostShip: 3, drummer: 2, barge: 3 },
      { raider: 26, shark: 17, crab: 8, fireShip: 20, squid: 2, mermaid: 4, sloop: 12, whale: 1, ghostShip: 3, drummer: 3, barge: 4 },
      { raider: 20, shark: 17, crab: 8, fireShip: 22, squid: 3, mermaid: 5, sloop: 13, whale: 1, ghostShip: 3, drummer: 3, barge: 5 },
      { raider: 15, shark: 17, crab: 8, fireShip: 25, squid: 4, mermaid: 5, sloop: 14, whale: 1, ghostShip: 3, drummer: 3, barge: 5 },
    ],
    elitesAtSec: [70, 200],
    elites: ['seaSerpent', 'greatWhite', 'oldSnapper', 'queenJelly'], // WAVE-14
    swarm: { foe: 'fireShip', count: 8, gapPx: 14, atSec: [90, 150, 210] }, // the fire fleet (WAVE-13)
  },
};

// Swarms (WAVE-13): each leg's own swarm sits in its table above.
export const swarm = {
  outPx: 40, // the swarm's centre, this far outside the spawn ring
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
