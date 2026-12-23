// Playtest mode (TEST rules). The screen itself is checked in the browser (tools/ships-checks.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { topXp, levelAt } from '../../web/engine/captain.js';
import { step, command, spawnFoe } from '../../web/engine/sim.js';
import { emptySave, loadSave, changeShips, changeShipyard, playtestStorage } from '../../web/js/save.js';
import { playtestOff, playtestOn, playtestOpts, playtestWords, STARTS } from '../../web/js/playtest.js';
import { isTestRun, finishRun } from '../../web/js/results.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { run, ticks, sailToPort, IDLE } from './helpers.js';

const KEY = DATA.save.key, BASE = { god: false, leg: 1, bossAge: null };
const on = more => ({ ...playtestOff(), ...more });
function store(v) { const m = new Map(v ? [[KEY, JSON.stringify(v)]] : []); return { getItem: k => m.get(k) ?? null, setItem: (k, x) => m.set(k, String(x)) }; }

test('TEST-1 the Playtest screen opens from the title only and goes back there', () => {
  const f = createFlow();
  assert.equal(flowEvent(f, 'playtest'), 'playtest'); assert.equal(canTick(f), false);
  assert.equal(flowEvent(f, 'start'), 'playtest');
  assert.equal(flowEvent(f, 'playtestBack'), 'title');
  flowEvent(f, 'start'); assert.equal(flowEvent(f, 'playtest'), 'play');
});

test('TEST-2 TEST-5 the choices reach the run: no hull is lost, and it starts where it is told', () => {
  const o = playtestOpts(DATA, BASE, on({ god: true })), s = run(null, o);
  spawnFoe(s, 'raider', 5, 0); ticks(s, 120);
  assert.equal(s.ship.hull, s.ship.maxHull);
  assert.deepEqual(STARTS.map(x => { const q = playtestOpts(DATA, BASE, on({ start: x.id })); return [q.leg, q.bossAge]; }), [[1, null], [2, null], [3, null], [3, 0]]);
  assert.ok(run(null, playtestOpts(DATA, BASE, on({ start: 'fort' }))).boss);
  assert.equal(run(null, playtestOpts(DATA, BASE, on({ start: '2' }))).leg, 2);
  assert.equal(playtestOpts(DATA, BASE, playtestOff()), BASE, 'off: nothing changes');
});

test('TEST-3 unlimited money: every port opens with plenty of gold, which never counts as earned; a normal run\'s port is as before', () => {
  const s = run(null, playtestOpts(DATA, BASE, on({ rich: true })));
  sailToPort(s);
  assert.equal(s.mode, 'port'); assert.ok(s.ship.gold >= DATA.playtest.gold); assert.ok(s.goldEarned < 1000);
  s.ship.hull = 1; assert.equal(command(s, 'repair').error, undefined);
  const n = run(null, BASE); sailToPort(n); assert.ok(n.ship.gold < 1000);
  // Doubloons enough for everything there is to buy.
  const all = Object.values(DATA.hulls).reduce((a, h) => a + h.price + DATA.hullLevels.costs.reduce((x, c) => x + c, 0), 0)
    + Object.values(DATA.meta.shipyard).reduce((a, u) => a + u.maxRanks * u.costBase + u.costStep * u.maxRanks * (u.maxRanks - 1) / 2, 0);
  assert.ok(DATA.playtest.doubloons > 5 * all);
});

test('TEST-4 the real save is never written while it is on, and is back as it was once it is off', () => {
  const real = store({ ...emptySave(DATA), captainXp: topXp(DATA), doubloons: 33 }), before = real.getItem(KEY), st = playtestStorage(real, DATA);
  st.useCopy(true);
  assert.equal(loadSave(st, DATA).doubloons, DATA.playtest.doubloons);
  assert.equal(changeShips(st, DATA, 'buy', 'flyingDutchman').error, undefined, 'HULL-14 every ship can be tried');
  changeShips(st, DATA, 'buy', 'frigate'); changeShips(st, DATA, 'level', 'frigate'); changeShips(st, DATA, 'sail', 'storm'); changeShipyard(st, DATA, 'buy', 'gunCrew');
  assert.deepEqual([loadSave(st, DATA).hull, loadSave(st, DATA).hullLevels.frigate], ['frigate', [60]], 'the copy works like a save');
  const o = playtestOpts(DATA, BASE, on({ rich: true })), s = run(null, o); s.goldEarned = 900; command(s, 'quit');
  assert.ok(isTestRun(o));
  finishRun(s, st, DATA, { bank: !isTestRun(o) });
  assert.equal(real.getItem(KEY), before);
  st.useReal(); assert.equal(loadSave(st, DATA).doubloons, 33);
  st.useCopy(false); assert.equal(loadSave(st, DATA).doubloons, 33, 'without "rich", your own doubloons to play with');
  st.useReal(); changeShips(st, DATA, 'sail', 'storm'); assert.notEqual(real.getItem(KEY), before, 'and the real save works again');
  // No storage at all (private browsing), and an unreadable save: neither breaks it nor is touched.
  const none = playtestStorage(null, DATA); none.useCopy(true); assert.equal(loadSave(none, DATA).doubloons, DATA.playtest.doubloons);
  none.useReal(); assert.equal(loadSave(none, DATA).doubloons, 0); assert.equal(changeShips(none, DATA, 'sail', 'storm').error, 'notSaved');
});

test('TEST-6 the words say what is on and that nothing is saved', () => {
  assert.equal(playtestWords(playtestOff()), '');
  assert.equal(playtestWords(on({ god: true, rich: true, start: 'fort' })), 'Playtest: can\'t sink, unlimited money, starts at Fort Barnacle. Nothing is saved.');
  for (const p of [{ god: true }, { rich: true }, { start: '3' }]) assert.ok(playtestOn(on(p)) && isTestRun(playtestOpts(DATA, BASE, on(p))));
});

test('TEST-7 CPT-4 "Everything open" puts the copy at the top level, and your own level is back once it is off', () => {
  const real = store({ ...emptySave(DATA), doubloons: 500, captainXp: 120 }), before = real.getItem(KEY), st = playtestStorage(real, DATA);
  assert.equal(changeShips(st, DATA, 'buy', 'frigate').error, 'locked');
  st.useCopy(false, true);
  assert.equal(levelAt(DATA, loadSave(st, DATA).captainXp), 20);
  assert.equal(changeShips(st, DATA, 'buy', 'frigate').error, undefined); assert.equal(changeShipyard(st, DATA, 'buy', 'blackSpots').error, undefined);
  assert.equal(real.getItem(KEY), before);
  st.useReal(); assert.equal(levelAt(DATA, loadSave(st, DATA).captainXp), 2);
  st.useCopy(true, false); assert.equal(levelAt(DATA, loadSave(st, DATA).captainXp), 2, 'money alone opens nothing');
  assert.ok(playtestOn(on({ open: true })) && isTestRun(playtestOpts(DATA, BASE, on({ open: true }))));
  assert.equal(playtestWords(on({ open: true })), 'Playtest: everything open. Nothing is saved.');
});
