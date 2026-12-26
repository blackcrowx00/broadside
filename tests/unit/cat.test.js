// The Ship's Cat (CAT rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createIsland, islandStep, islandNear, islandEnter, islandLeave } from '../../web/engine/island.js';
import { catSits, cleanCat, buyThing, wearThing } from '../../web/engine/cat.js';
import { steps, tileAt, blocked, downhill } from '../../web/engine/walk.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';
import { emptySave, loadSave, changeCat } from '../../web/js/save.js';
import { thingState } from '../../web/js/cat.js';
import * as FOOT from '../../web/art/sprites/foot.js';

const I = DATA.island, K = DATA.cat, px = DATA.foot.tilePx, HZ = DATA.sim.tickHz, gap = s => Math.hypot(s.cat.x - s.me.x, s.cat.y - s.me.y);
const store = (v, full = false) => { let s = v ? JSON.stringify(v) : null; return { getItem: k => (k === DATA.save.key ? s : null), setItem: (k, x) => { if (full) throw new Error('full'); if (k === DATA.save.key) s = String(x); }, removeItem() {} }; };

test('CAT-1 the cat follows close behind to every place, through nothing, and sits down when the pirate stops', () => {
  const s = createIsland(DATA); assert.ok(!blocked(s.map, s.cat.x, s.cat.y));
  const ids = Object.keys(I.places);
  for (const id of [...ids, ...ids.slice(0, -1).reverse(), 'museum', 'ships', 'cave']) {
    const to = steps(s.map, tileAt(s.map, I.places[id].at[0] * px, I.places[id].at[1] * px));
    for (let n = 0; n < 20 * HZ && islandNear(s) !== id; n++) {
      const was = { ...s.cat }, [mx, my] = downhill(s.map, to, s.me.x, s.me.y); islandStep(s, { mx, my });
      assert.ok(!blocked(s.map, s.cat.x, s.cat.y), `on the way to ${id}`); assert.ok(gap(s) < K.startPx + 6, `it keeps up: ${gap(s)}`);
      assert.ok(Math.hypot(s.cat.x - was.x, s.cat.y - was.y) <= DATA.foot.speedPxPerSec * K.speedTimes / HZ + 1e-6, 'no jumps');
    }
    assert.equal(islandNear(s), id); assert.ok(!s.cat.moving || !catSits(DATA, s.cat)); // (a hop shorter than startPx doesn't get it up)
    for (let n = 0; n < 3 * HZ; n++) islandStep(s, {});
    assert.ok(catSits(DATA, s.cat) && !s.cat.moving, 'it sits');
  }
});

test('CAT-1 it waits outside while the pirate goes in, and follows again when they come out', () => {
  const s = createIsland(DATA), p = I.places.ships; [s.me.x, s.me.y] = [p.at[0] * px, p.at[1] * px]; for (let n = 0; n < 5 * HZ; n++) islandStep(s, {});
  const at = [s.cat.x, s.cat.y]; islandEnter(s, 'ships'); while (!s.inside) islandStep(s, {});
  assert.deepEqual([s.cat.x, s.cat.y], at); islandLeave(s);
  for (let n = 0; n < 2 * HZ; n++) { islandStep(s, { mx: 0, my: n < 20 ? 1 : 0 }); assert.ok(!blocked(s.map, s.cat.x, s.cat.y)); }
  assert.ok(gap(s) <= K.startPx);
});

test('CAT-2 the cat\'s screen opens from the island only, and goes back to it', () => {
  const f = createFlow(); assert.equal(flowEvent(f, 'cat'), 'title'); flowEvent(f, 'island'); assert.equal(flowEvent(f, 'cat'), 'cat'); assert.equal(flowEvent(f, 'catBack'), 'island');
  assert.equal(I.places.cat.button, 'Dress the cat');
});

test('CAT-3 a hat and a bow are bought once, go on at once, and one of each is worn at a time', () => {
  const kinds = Object.values(K.things).map(t => t.kind); assert.deepEqual([kinds.filter(k => k === 'hat').length, kinds.filter(k => k === 'bow').length], [4, 4]);
  for (const id in K.things) { assert.ok(FOOT[id], `${id} is drawn`); assert.ok(K.things[id].price > 0); }
  for (const n of ['catSouth', 'catNorth', 'catEast', 'catSit']) assert.ok(FOOT[n].wear.hat && FOOT[n].wear.bow, n);
  let bank = { ...emptySave(DATA), doubloons: 125 };
  const go = (f, id) => { const r = f(DATA, bank, id); if (r.bank) bank = r.bank; return r; };
  assert.equal(go(buyThing, 'hatWool').cost, 40); assert.equal(go(buyThing, 'bowRed').cost, 20); go(buyThing, 'hatStraw');
  assert.deepEqual([bank.doubloons, bank.cat], [25, { own: ['hatWool', 'bowRed', 'hatStraw'], hat: 'hatStraw', bow: 'bowRed' }]);
  assert.deepEqual([go(buyThing, 'hatWool'), go(buyThing, 'bowGold'), go(buyThing, 'toString'), go(wearThing, 'hatCrown')], [{ error: 'owned' }, { error: 'short', short: 35 }, { error: 'unknown' }, { error: 'notOwned' }]);
  assert.equal(go(wearThing, 'hatWool').on, true); assert.equal(bank.cat.hat, 'hatWool'); assert.equal(go(wearThing, 'hatWool').on, false); assert.deepEqual([bank.cat.hat, bank.cat.bow, bank.doubloons], ['', 'bowRed', 25]);
  assert.deepEqual(['', 'bowRed', 'hatWool', 'bowBlue', 'bowGold'].map(id => { const t = thingState(DATA, bank, id); return [t.button, t.off, t.bar ? t.bar.words : '']; }),
    [['', true, ''], ['Take off', false, ''], ['Put on', false, ''], ['Buy for 20', false, ''], ['Buy for 60', true, '25/60']]);
});

test('CAT-4 it is kept in the save, a damaged record is made safe, and nothing changes if it can\'t be written', () => {
  const st = store({ ...emptySave(DATA), doubloons: 50 }); assert.equal('cat' in loadSave(st, DATA), false);
  changeCat(st, DATA, 'buy', 'bowRed'); assert.deepEqual(loadSave(st, DATA).cat, { own: ['bowRed'], hat: '', bow: 'bowRed' }); assert.equal(loadSave(st, DATA).doubloons, 30);
  changeCat(st, DATA, 'wear', 'bowRed'); assert.equal(loadSave(st, DATA).cat.bow, '');
  const r = changeCat(store({ ...emptySave(DATA), doubloons: 50 }, true), DATA, 'buy', 'bowRed'); assert.deepEqual([r.error, r.save.doubloons], ['notSaved', 50]);
  for (const bad of [null, 3, 'x', [], { own: 5 }, { own: [null, 7], hat: 'hatCrown' }, { hat: {}, bow: [] }]) assert.deepEqual(cleanCat(DATA, bad), { own: [], hat: '', bow: '' });
  assert.deepEqual(cleanCat(DATA, { own: ['hatWool', 'hatWool', 'hatNew'], hat: 'hatNew', bow: 'hatWool' }), { own: ['hatWool', 'hatNew'], hat: '', bow: '' }, 'a newer game\'s hat is kept, not worn');
});
