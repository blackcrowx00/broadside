// TAV-8 and TAV-13's exact check: every possible outcome listed, for each named strategy and wheel state.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { STRATEGIES, exactTide, WHEEL_STATES, wheelState, exactWheel } from './tavern-kit.js';

const { minReturn, maxReturn, minStake } = DATA.tavern;

test('TAV-13 the named strategies: Safe-0 to Safe-4, Long-1 to Long-4 and Random', () => {
  assert.deepEqual(Object.keys(STRATEGIES), ['Safe-0', 'Safe-1', 'Safe-2', 'Safe-3', 'Safe-4', 'Long-1', 'Long-2', 'Long-3', 'Long-4', 'Random']);
});

for (const [name, st] of Object.entries(STRATEGIES)) {
  test(`TAV-8 TAV-13 exact: High Tide ${name} over all 30,240 deals returns between tavern.minReturn and tavern.maxReturn`, () => {
    const a = exactTide(st, minStake);
    assert.equal(a.deals, 30240);
    assert.ok(a.ret >= minReturn && a.ret <= maxReturn, `${name}: ${a.ret}`);
    // Each guess returns 1.02 to 1.03 (HT-4), so k guesses return between 1.02^k and 1.03^k; Safe-0 gives the stake back (HT-7).
    if (!st.random) assert.ok(a.ret >= 1.02 ** st.stop - 1e-12 && a.ret <= 1.03 ** st.stop + 1e-12, `${name}: ${a.ret}`);
    if (name === 'Safe-0') assert.equal(a.ret, 1);
    // The return is the same share of any stake.
    if (!st.random) assert.ok(Math.abs(exactTide(st, 1237).ret - a.ret) < 1e-12);
  });
}

for (const [name, st] of Object.entries(WHEEL_STATES)) {
  test(`TAV-8 TAV-13 WHL-5 exact: the Wheel, ${name}, pays ${st.gold} gold on average for its fee`, () => {
    const { mean } = exactWheel(wheelState(st)), ret = mean / DATA.wheel.fee;
    assert.ok(Math.abs(mean - st.gold) < 1e-9, `${mean}`);
    assert.ok(ret >= minReturn && ret <= maxReturn, `${ret}`);
  });
}
