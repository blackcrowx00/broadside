// The Open Sea (OSEA rules): one 30-minute run with no legs, the other way to set sail. Inside, its three
// tides of 10 minutes are the run's legs 1 to 3, so every rule that goes by the leg works here too.
// `change` replaces those parts of the game data for an Open Sea run (web/engine/opensea.js); all the
// rest is the same as on the three legs. Skua owns these numbers (docs/RULES.md).
export const openSea = {
  name: 'Open Sea',
  tides: ['Sunny', 'Moonlit', 'Dusk'], // OSEA-3: by leg.palette
  sayTideSec: 5,      // OSEA-3: how long the banner may still come up after the tide
  paintAheadSec: 120, // the next tide's colours are painted this long before it, a little a frame
  // OSEA-6 to OSEA-9: the Floating Market, once a tide
  market: {
    name: 'The Floating Market',
    atSec: 330,       // of each tide
    distPx: 150,      // how far from the ship it drops anchor
    staySec: 45,
    touchPx: 26,      // its reach
  },
  change: {
    leg: {
      durationSec: [600, 600, 600],
      hpMult: [1, 2.1, 3.5],           // as each tide begins (RUN-4)
      hpGrowPerMin: [0.12, 0.07, 0.06], // OSEA-4: and this share of it more each minute
      rateMult: [1, 1, 1],            // the tables below hold the whole rate
    },
    xp: { curve: 0.46 },              // OSEA-4: levels come slower than on the legs (0.3)
    evo: { minLeg: 1 },               // OSEA-5: what counts here is the boss, not the leg
    boss: { hp: 60000 },              // OSEA-10
    meta: { goldPerDoubloon: 15 },    // OSEA-11: a longer run finds far more gold; this keeps the pay for the time about even
    shop: { portPriceMult: [1, 1.25, 1.5] },
    whirl: {
      // OSEA-5: two whirlpools a tide, each opening at a drawn time in its window
      windows: [[150, 210], [450, 510]],
      bossHp: [1000, 2200, 4000, 6500, 9500, 13000], // by whirlpool, 1 to 6
    },
    waves: {
      leg1: {
        ratePerMin: [1.5, 2.4, 3.2, 3.6, 3.8, 4, 4.1, 4.2, 4.3, 4.4],
        mixPerMin: [
          { raider: 100 },
          { raider: 70, shark: 20, seaHorse: 10 },
          { raider: 50, shark: 25, seaHorse: 15, fireShip: 5, moonJelly: 5 },
          { raider: 45, shark: 25, seaHorse: 10, crab: 5, fireShip: 10, moonJelly: 5 },
          { raider: 40, shark: 20, seaHorse: 10, crab: 10, fireShip: 14, moonJelly: 6 },
          { raider: 36, shark: 20, seaHorse: 12, crab: 12, fireShip: 14, moonJelly: 6 },
          { raider: 32, shark: 22, seaHorse: 12, crab: 12, fireShip: 15, moonJelly: 7 },
          { raider: 28, shark: 22, seaHorse: 13, crab: 14, fireShip: 16, moonJelly: 7 },
          { raider: 26, shark: 22, seaHorse: 13, crab: 14, fireShip: 18, moonJelly: 7 },
          { raider: 24, shark: 22, seaHorse: 12, crab: 15, fireShip: 20, moonJelly: 7 },
        ],
        elitesAtSec: [130, 260, 390, 550],
      },
      leg2: {
        ratePerMin: [4.5, 4.6, 4.7, 4.9, 5.1, 5.3, 5.5, 5.7, 5.9, 6.1],
        mixPerMin: [
          { raider: 45, shark: 15, seaHorse: 25, squid: 10, turtle: 5 },
          { raider: 35, shark: 15, seaHorse: 20, crab: 5, squid: 12, mermaid: 5, moonJelly: 5, turtle: 3 },
          { raider: 27, shark: 15, seaHorse: 20, crab: 5, squid: 12, mermaid: 8, moonJelly: 5, ghostShip: 3, turtle: 5 },
          { raider: 22, shark: 15, seaHorse: 20, crab: 6, squid: 13, mermaid: 9, moonJelly: 5, ghostShip: 4, turtle: 5, drummer: 1 },
          { raider: 17, shark: 15, seaHorse: 20, crab: 8, squid: 13, mermaid: 10, moonJelly: 5, ghostShip: 5, turtle: 5, drummer: 2 },
          { raider: 15, shark: 15, seaHorse: 20, crab: 8, squid: 13, mermaid: 10, sloop: 2, moonJelly: 5, ghostShip: 5, turtle: 5, drummer: 2 },
          { raider: 13, shark: 15, seaHorse: 19, crab: 8, squid: 14, mermaid: 11, sloop: 2, moonJelly: 5, ghostShip: 6, turtle: 5, drummer: 2 },
          { raider: 12, shark: 15, seaHorse: 18, crab: 8, squid: 14, mermaid: 11, sloop: 3, moonJelly: 5, ghostShip: 6, turtle: 6, drummer: 2 },
          { raider: 10, shark: 15, seaHorse: 17, crab: 9, squid: 14, mermaid: 12, sloop: 4, moonJelly: 5, ghostShip: 6, turtle: 6, drummer: 2 },
          { raider: 9, shark: 14, seaHorse: 16, crab: 9, squid: 15, mermaid: 13, sloop: 4, moonJelly: 5, ghostShip: 7, turtle: 6, drummer: 2 },
        ],
        elitesAtSec: [70, 200, 310, 430, 550],
        swarm: { atSec: [75, 195, 315, 435, 555] },
      },
      leg3: {
        ratePerMin: [6.2, 6.3, 6.4, 6.5, 6.6, 6.8, 7, 7.3, 7.6, 8],
        mixPerMin: [
          { raider: 45, shark: 17, crab: 10, fireShip: 14, sloop: 10, squid: 4 },
          { raider: 34, shark: 17, crab: 10, fireShip: 15, squid: 4, sloop: 12, ghostShip: 3, drummer: 2, barge: 3 },
          { raider: 30, shark: 17, crab: 9, fireShip: 18, squid: 3, mermaid: 2, sloop: 12, ghostShip: 3, drummer: 3, barge: 3 },
          { raider: 26, shark: 17, crab: 8, fireShip: 20, squid: 2, mermaid: 4, sloop: 12, whale: 1, ghostShip: 3, drummer: 3, barge: 4 },
          { raider: 23, shark: 17, crab: 8, fireShip: 21, squid: 3, mermaid: 5, sloop: 12, whale: 1, ghostShip: 3, drummer: 3, barge: 4 },
          { raider: 20, shark: 17, crab: 8, fireShip: 22, squid: 3, mermaid: 5, sloop: 13, whale: 1, ghostShip: 3, drummer: 3, barge: 5 },
          { raider: 18, shark: 17, crab: 8, fireShip: 23, squid: 4, mermaid: 5, sloop: 13, whale: 1, ghostShip: 3, drummer: 3, barge: 5 },
          { raider: 16, shark: 17, crab: 8, fireShip: 24, squid: 4, mermaid: 5, sloop: 14, whale: 1, ghostShip: 3, drummer: 3, barge: 5 },
          { raider: 15, shark: 17, crab: 8, fireShip: 25, squid: 4, mermaid: 5, sloop: 14, whale: 1, ghostShip: 3, drummer: 3, barge: 5 },
          { raider: 14, shark: 17, crab: 8, fireShip: 25, squid: 4, mermaid: 5, sloop: 14, whale: 2, ghostShip: 3, drummer: 3, barge: 5 },
        ],
        elitesAtSec: [70, 190, 310, 430, 550],
        swarm: { atSec: [90, 210, 330, 450, 570] },
      },
    },
  },
};
