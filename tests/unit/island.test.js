// The start island (ISLE rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createIsland, islandStep, islandNear } from '../../web/engine/island.js';
import { steps, tileAt, blocked, downhill } from '../../web/engine/walk.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { legToPrepare } from '../../web/js/seas.js';
import * as FOOT from '../../web/art/sprites/foot.js';

const I = DATA.island, px = DATA.foot.tilePx, HZ = DATA.sim.tickHz;
// Walks to a place as a player would, one tick at a time; the seconds it took.
function walkTo(s, id) {
  const to = steps(s.map, tileAt(s.map, I.places[id].at[0] * px, I.places[id].at[1] * px));
  for (let n = 0; n < 20 * HZ; n++) { if (islandNear(s) === id) return n / HZ; const [mx, my] = downhill(s.map, to, s.me.x, s.me.y); islandStep(s, { mx, my }); }
  return Infinity;
}

test('ISLE-1 ashore from the title and back, never during a run, and the sea stands still', () => {
  const f = createFlow();
  assert.equal(flowEvent(f, 'island'), 'island');
  assert.equal(canTick(f), false);
  for (const ev of ['pauseButton', 'pauseKey', 'hidden', 'blur']) assert.equal(flowEvent(f, ev), 'island', 'nothing to pause');
  flowEvent(f, 'portrait'); assert.equal(flowEvent(f, 'landscape'), 'island');
  assert.equal(legToPrepare('island', 3, 1), 1, 'the next run\'s sea is made ready');
  assert.equal(flowEvent(f, 'title'), 'title');
  for (const mode of ['play', 'paused', 'port', 'levelUp', 'over', 'cave']) { f.mode = mode; assert.equal(flowEvent(f, 'island'), mode); }
});

test('ISLE-2 the pirate walks on the beach and the pier, and never into the sea or a building', () => {
  const s = createIsland(DATA);
  assert.equal(new Set(I.map.map(r => r.length)).size, 1, 'the map is square-edged');
  assert.ok(!blocked(s.map, s.me.x, s.me.y));
  I.map.forEach((row, y) => [...row].forEach((c, x) => {
    const free = s.map.block[y * s.map.w + x] === 0;
    if (c === '=') assert.ok(free, 'the pier');
    if ('.Tob'.includes(c)) assert.ok(!free, `${c} at ${x}, ${y}`);
  }));
  for (const p of Object.values(I.places)) if (p.solid) assert.ok(blocked(s.map, (p.solid[0] + p.solid[2] / 2) * px, (p.solid[1] + p.solid[3] / 2) * px), p.name);
  for (let a = 0; a < 16; a++) {
    const z = createIsland(DATA), v = { mx: Math.cos(a * Math.PI / 8), my: Math.sin(a * Math.PI / 8) };
    for (let n = 0; n < 8 * HZ; n++) { islandStep(z, v); const r = z.me.r; for (const [i, j] of [[r, r], [-r, r], [r, -r], [-r, -r]]) assert.ok(!blocked(z.map, z.me.x + i, z.me.y + j)); }
  }
  const w = createIsland(DATA); for (let n = 0; n < 30; n++) islandStep(w, { mx: 1, my: 0 });
  assert.ok(Math.abs(w.me.x - I.start[0] * px - DATA.foot.speedPxPerSec / 2) < 1e-6);
});

test('ISLE-3 every place can be walked to in a few seconds, shows its own button there, and none shows at the start', () => {
  assert.equal(islandNear(createIsland(DATA)), null);
  assert.deepEqual(Object.keys(I.places), ['sail', 'ships', 'shipyard', 'voyage', 'cave', 'museum']);
  for (const [id, p] of Object.entries(I.places)) {
    const t = walkTo(createIsland(DATA), id);
    assert.ok(t < 5, `${p.name}: ${t.toFixed(1)} s`);
    assert.ok(p.button && p.name);
    if (p.sprite) assert.ok(FOOT[p.sprite], p.sprite);
    const s = createIsland(DATA); [s.me.x, s.me.y] = p.at.map(v => v * px); assert.equal(islandNear(s), id);
  }
});

test('ISLE-4 the ship lies in the sea beside the pier, near where you set sail', () => {
  const s = createIsland(DATA), [x, y] = I.ship;
  assert.equal(s.kind(Math.floor(x), Math.floor(y)), '.');
  assert.ok(Math.hypot(x - I.places.sail.at[0], y - I.places.sail.at[1]) < 4);
});

test('ISLE-5 what was opened on the island goes back there, and so does a run or a cave trip that began there', () => {
  for (const home of ['title', 'island']) {
    const f = createFlow(), go = (...evs) => { for (const ev of evs) flowEvent(f, ev); return f.mode; };
    if (home === 'island') go('island');
    assert.equal(go('ships', 'shipsBack'), home);
    assert.equal(go('ships', 'fittings', 'fittingsBack', 'shipsBack'), home);
    assert.equal(go('shipyard', 'shipyardBack'), home);
    assert.equal(go('shipyard', 'ships', 'shipsBack', 'shipyardBack'), home);
    assert.equal(go('voyage', 'voyageBack'), home);
    assert.equal(go('cave', 'caveBack'), home);
    assert.equal(go('cave', 'caveGo', 'caveEnd', 'caveGo', 'caveEnd', 'home'), home);
    assert.equal(go('start', 'runOver', 'shipyard', 'shipyardBack', 'home'), home);
  }
  const f = createFlow(); // the last way in counts
  for (const ev of ['island', 'start', 'runOver', 'home', 'title', 'start', 'runOver', 'home']) flowEvent(f, ev);
  assert.equal(f.mode, 'title');
});
