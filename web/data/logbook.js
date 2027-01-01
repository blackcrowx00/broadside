// The Captain's Log (LOG rules): ship mastery's stars and the best runs. Skua owns these numbers (docs/RULES.md).
export const logbook = {
  bestRuns: 10, // LOG-5: how many are kept
  stars: [ // LOG-4: one star each, for every ship
    { key: 'leg', count: 3, words: 'Reach leg 3' },
    { key: 'whirls', count: 1, words: 'Beat a whirlpool boss' },
    { key: 'wins', count: 1, words: 'Sink Fort Barnacle' },
    { key: 'minutes', count: 100, words: 'Sail 100 minutes' }, // the owner, 2027-01-01; it was 240
    { key: 'storm', count: 3, words: 'Win at Storm level 3' },
  ],
};
