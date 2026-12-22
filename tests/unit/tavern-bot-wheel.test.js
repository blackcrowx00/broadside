// TAV-13's bot check, the Wheel's three states: tavern.botPlays spins through the real engine for each.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { WHEEL_STATES, wheelState, exactWheel, botWheel, checkBot } from './tavern-kit.js';

const plays = DATA.tavern.botPlays;
for (const [name, st] of Object.entries(WHEEL_STATES)) {
  test(`TAV-13 bot: the Wheel, ${name}, ${plays} spins through the real engine land within tavern.botToleranceSE of the exact return`, () => {
    assert.equal(plays, 1000000);
    checkBot(assert, name, botWheel(st, plays, 20261222), exactWheel(wheelState(st)), plays);
  });
}
