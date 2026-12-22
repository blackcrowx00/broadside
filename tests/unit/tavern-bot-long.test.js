// TAV-13's bot check, High Tide's Long and Random strategies: tavern.botPlays plays through the real engine
// for each. Split over a few files so `npm test` runs them side by side.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { STRATEGIES, exactTide, botTide, checkBot } from './tavern-kit.js';

const plays = DATA.tavern.botPlays, stake = DATA.tavern.minStake;
for (const name of ['Long-1', 'Long-2', 'Long-3', 'Long-4', 'Random']) {
  test(`TAV-13 bot: High Tide ${name}, ${plays} plays through the real engine land within tavern.botToleranceSE of the exact return`, () => {
    assert.equal(plays, 1000000);
    checkBot(assert, name, botTide(STRATEGIES[name], stake, plays, 20261222), exactTide(STRATEGIES[name], stake), plays);
  });
}
