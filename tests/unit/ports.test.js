// The ports to walk about in (PORT-5 to PORT-11). The island's side of the shared walking is in island.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { ashoreStep, ashoreNear, ashoreEnter, ashoreLeave, ashoreDoors } from '../../web/engine/ashore.js';
import { createPort, portOrder, portAt } from '../../web/engine/ports.js';
import { createRun, command, fingerprint } from '../../web/engine/sim.js';
import { packRun, unpackRun } from '../../web/engine/runsave.js';
import { isTestRun } from '../../web/js/results.js';
import { steps, tileAt, blocked, downhill } from '../../web/engine/walk.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { portAhead, portLines, createPictures } from '../../web/js/ports.js';
import { spread, keepSigns, placeSigns } from '../../web/js/walk-draw.js';
import { createRetry } from '../../web/js/retry.js';
import { coverScale } from '../../web/js/view.js';
import { legToPrepare } from '../../web/js/seas.js';
import { tuneFor } from '../../web/js/sound.js';

const P = DATA.ports, IDS = Object.keys(P.list), px = DATA.foot.tilePx, HZ = DATA.sim.tickHz, W = 32, H = 16;
const PLACES = ['shipwright', 'tavern', 'bottle', 'castOff'];
const inPort = (o = {}) => { const s = createRun(DATA, { seed: 5, ...o }); s.toPort = true; s.mode = 'levelUp'; s.pendingLevels = 1; s.picker = { id: 1, cards: [] }; command(s, 'skip'); assert.equal(s.mode, 'port'); return s; };
// Walks to a place as a player would, one tick at a time; the seconds it took.
function walkTo(s, id) {
  const p = s.land.places[id], to = steps(s.map, tileAt(s.map, p.at[0] * px, p.at[1] * px));
  for (let n = 0; n < 30 * HZ; n++) {
    if (ashoreNear(s) === id) return n / HZ;
    const [mx, my] = downhill(s.map, to, s.me.x, s.me.y); ashoreStep(s, { mx, my });
    assert.ok(!blocked(s.map, s.me.x, s.me.y), `${id}: on a tile nobody can stand on`);
  }
  return Infinity;
}

test('PORT-11 every port has a map the size of its picture, and the pirate starts on it by the ship', () => {
  assert.deepEqual(IDS, ['sunny', 'lantern', 'cove']);
  for (const id of IDS) {
    const { map, start, ship, places } = P.list[id]; assert.equal(map.length, H, id);
    for (const row of map) { assert.equal(row.length, W, id); assert.match(row, /^[.#]+$/, id); }
    const s = createPort(DATA, id), r = s.me.r; for (const [x, y] of [[-r, -r], [r, -r], [-r, r], [r, r]]) assert.ok(!blocked(s.map, s.me.x + x, s.me.y + y), `${id}: starts on the ground`);
    assert.deepEqual([s.me.x, s.me.y], start.map(v => v * px)); assert.deepEqual(Object.keys(places), PLACES, id);
    assert.ok(Math.hypot(ship[0] - start[0], ship[1] - start[1]) < 9 && Math.hypot(places.castOff.at[0] - start[0], places.castOff.at[1] - start[1]) < 5, `${id}: begins at the ship`);
  }
});

test('PORT-4 PORT-11 nobody arrives beside a place: the first touch or press cannot cast off', () => {
  for (const id of IDS) {
    const s = createPort(DATA, id), p = s.land.places; assert.equal(ashoreNear(s), null, id);
    for (const place of PLACES) assert.ok(Math.hypot(p[place].at[0] - s.land.start[0], p[place].at[1] - s.land.start[1]) > p[place].near + 0.5, `${id}: ${place} is at least half a tile out of reach`);
  }
});

test('PORT-11 every place in every port, the Bottle too, can be reached on foot from the start and from every other place', () => {
  for (const id of IDS) for (const to of PLACES) {
    const s = createPort(DATA, id), t = walkTo(s, to); assert.ok(t < 12, `${id}: ${to} takes ${t} s`);
    for (const next of PLACES) { const n = walkTo(s, next); assert.ok(n < 12, `${id}: from ${to} to ${next} takes ${n} s`); }
    const p = P.list[id].places[to]; assert.ok(!blocked(s.map, p.at[0] * px, p.at[1] * px), `${id}: ${to} stands on the ground`);
    [s.me.x, s.me.y] = p.at.map(v => v * px); assert.equal(ashoreNear(s), to, `${id}: its own button shows at ${to}`);
  }
});

test('PORT-11 no walking anywhere leads into the water, a wall or a stall', () => {
  for (const id of IDS) {
    const s = createPort(DATA, id), r = s.me.r; let turn = 7;
    for (let n = 0; n < 60 * HZ; n++) {
      if (n % 40 === 0) turn = (turn * 1103515245 + 12345) % 2147483648; // any way at all, the same every time
      ashoreStep(s, { mx: Math.cos(turn), my: Math.sin(turn) });
      for (const [x, y] of [[-r, -r], [r, -r], [-r, r], [r, r]]) assert.equal(P.list[id].map[Math.floor((s.me.y + y) / px)][Math.floor((s.me.x + x) / px)], '#', id);
      assert.ok(!blocked(s.map, s.cat.x, s.cat.y), `${id}: nor does the cat`);
    }
  }
});

test('PORT-5 "Go inside" walks in through the door, then opens; coming back you stand before that door', () => {
  for (const id of IDS) for (const to of ['shipwright', 'tavern']) {
    const s = createPort(DATA, id), p = P.list[id].places[to]; assert.equal(p.button, 'Go inside'); assert.ok(p.door && p.base, `${id}: ${to} has a door`);
    walkTo(s, to); assert.ok(ashoreEnter(s, to)); assert.equal(ashoreEnter(s, to), false, 'once');
    let n = 0; while (!s.inside && n++ < 5 * HZ) ashoreStep(s, { mx: 1, my: 1 });
    assert.equal(s.inside, to); assert.ok(Math.abs(n / HZ - P.enterSec) < 0.05);
    ashoreLeave(s); assert.equal(s.inside, ''); assert.equal(ashoreNear(s), to); assert.deepEqual([s.me.x, s.me.y], [p.door * px, p.at[1] * px]);
    const r = s.me.r; for (const [x, y] of [[-r, -r], [r, -r], [-r, r], [r, r]]) assert.ok(!blocked(s.map, s.me.x + x, s.me.y + y), `${id}: stands on the ground before the ${to}`);
    ashoreEnter(s, to); ashoreStep(s, {}); ashoreLeave(s); assert.equal(s.enter, null, 'broken off, as when the phone is turned');
  }
  const s = createPort(DATA, 'sunny'); for (const to of ['bottle', 'castOff']) assert.equal(ashoreEnter(s, to), false, `${to} has no way in`);
});

test('PORT-5 a door opens as the pirate comes near and shuts behind them', () => {
  for (const id of IDS) {
    const s = createPort(DATA, id), open = {}, wait = sec => { for (let t = 0; t < sec; t += 1 / HZ) ashoreDoors(s, open, 1 / HZ); };
    for (const to of ['shipwright', 'tavern', 'castOff']) { [s.me.x, s.me.y] = P.list[id].places[to].at.map(v => v * px); wait(P.doorSec + 0.05); for (const d of ['shipwright', 'tavern']) assert.equal(open[d], d === to ? 1 : 0, `${id}: ${d} at ${to}`); }
    assert.ok(!('castOff' in open));
  }
});

test('PORT-5 the cat follows as on the island, and waits outside', () => {
  const s = createPort(DATA, 'sunny'), from = s.cat.x; walkTo(s, 'shipwright'); assert.ok(Math.abs(s.cat.x - from) > 5 * px); assert.ok(Math.hypot(s.cat.x - s.me.x, s.cat.y - s.me.y) <= DATA.cat.startPx + 4);
  const at = [s.cat.x, s.cat.y]; ashoreEnter(s, 'shipwright'); while (!s.inside) ashoreStep(s, {}); assert.deepEqual([s.cat.x, s.cat.y], at);
});

test('PORT-5 the Bottle has a button and a sign only while there is a bottle (PORT-3, KEEP-1)', () => {
  for (const id of IDS) { const s = createPort(DATA, id); [s.me.x, s.me.y] = P.list[id].places.bottle.at.map(v => v * px); assert.equal(ashoreNear(s), 'bottle'); s.off.add('bottle'); assert.notEqual(ashoreNear(s), 'bottle'); s.off.delete('bottle'); assert.equal(ashoreNear(s), 'bottle'); }
});

test('PORT-5 walking about, in and out, changes nothing in the run', () => {
  const run = inPort(), was = [fingerprint(run), JSON.stringify(run.rng)], data = JSON.stringify(DATA.ports);
  for (const id of IDS) { const s = createPort(DATA, id); for (const to of PLACES) { walkTo(s, to); if (ashoreEnter(s, to)) { while (!s.inside) ashoreStep(s, {}); ashoreLeave(s); } } }
  assert.deepEqual([fingerprint(run), JSON.stringify(run.rng)], was); assert.equal(JSON.stringify(DATA.ports), data);
  const walk = () => { const s = createPort(DATA, 'cove'); walkTo(s, 'tavern'); return JSON.stringify([s.me, s.cat]); }; assert.equal(walk(), walk(), 'the same steps, the same walk');
});

test('PORT-5 PORT-8 the shop, the tavern and the bottle go back to where they were opened: the walk or the open list', () => {
  for (const list of [false, true]) for (const [open, back] of [['shop', 'shopBack'], ['tavern', 'tavernLeave'], ['tavernCards', 'tavernLeave'], ['bottle', 'bottleBack']]) {
    const f = createFlow(); flowEvent(f, 'start'); flowEvent(f, 'port'); assert.equal(f.list, false, 'every port begins with the walk');
    if (list) flowEvent(f, 'portList'); assert.equal(canTick(f), false);
    flowEvent(f, open); assert.notEqual(f.mode, 'port'); flowEvent(f, 'portrait'); flowEvent(f, 'landscape'); flowEvent(f, back);
    assert.deepEqual([f.mode, f.list], ['port', list], `${open}, ${list ? 'list' : 'walk'}`);
  }
  const f = createFlow(); flowEvent(f, 'start'); flowEvent(f, 'portList'); assert.equal(f.list, false, 'only in port');
  flowEvent(f, 'port'); flowEvent(f, 'portList'); flowEvent(f, 'portListBack'); assert.deepEqual([f.mode, f.list], ['port', false]);
  flowEvent(f, 'portList'); assert.equal(flowEvent(f, 'castOff'), 'play'); flowEvent(f, 'port'); assert.equal(f.list, false, 'the next port begins with the walk again');
  for (const ev of ['pauseKey', 'hidden', 'blur', 'pauseButton']) assert.equal(flowEvent(f, ev), 'port', 'nothing to pause');
  flowEvent(f, 'portrait'); assert.equal(flowEvent(f, 'landscape'), 'port');
  assert.equal(legToPrepare('port', 1, 1), 2); for (const from of ['', 'sea', 'title']) assert.equal(tuneFor(DATA.sound, 'port', null, null, null, from), 'port');
});

test('PORT-6 the ports come in an order drawn from the seed: the same for the same seed, none twice in a run, each first about equally often', () => {
  assert.deepEqual([...P.deck].sort(), [...IDS].sort(), 'every port is in the deck, once');
  for (const openSea of [false, true]) {
    const first = {}, second = {}, N = 3000;
    for (let seed = 1; seed <= N; seed++) {
      const order = portOrder(DATA, seed), stops = [1, 2, 3].map(leg => portAhead(DATA, { mode: 'port', openSea, seed, leg, market: null }));
      assert.deepEqual(stops, order); assert.deepEqual(portOrder(DATA, seed), order); assert.equal(new Set(stops).size, 3, `seed ${seed}`);
      first[order[0]] = (first[order[0]] || 0) + 1; second[order[1]] = (second[order[1]] || 0) + 1;
    }
    for (const n of [first, second]) for (const id of IDS) assert.ok(Math.abs(n[id] / N - 1 / 3) < 0.04, `${id}: ${n[id]} of ${N}`);
  }
  assert.ok(IDS.includes(portAt(DATA, 5, 4)), 'and never none');
});

test('PORT-6 MID-3 which port it is takes nothing from the run, and a run taken up again is at the same one', () => {
  for (const openSea of [false, true]) {
    const s = inPort({ openSea }), was = [fingerprint(s), JSON.stringify(s.rng)], id = portAhead(DATA, s);
    assert.equal(id, portAt(DATA, s.seed, s.leg)); assert.deepEqual([fingerprint(s), JSON.stringify(s.rng)], was);
    assert.equal(portAhead(DATA, unpackRun(DATA, JSON.parse(JSON.stringify(packRun(s))))), id);
    assert.equal(portAhead(DATA, s, 'cove'), 'cove', '?port=cove');
  }
  assert.equal(isTestRun({ port: 'cove' }), true); assert.equal(isTestRun({ port: '' }), false);
});

test('PORT-6 PORT-9 the pictures of the coming stop are fetched ahead: in the storm, and while the market is here', () => {
  const at = o => portAhead(DATA, { mode: 'sea', phase: 'waves', openSea: false, leg: 1, seed: 9, market: null, ...o });
  assert.equal(at({}), ''); assert.equal(at({ phase: 'boss', leg: 3 }), ''); for (const ending of ['victory', 'sunk']) assert.equal(at({ mode: 'over', phase: 'storm', ending }), '');
  for (const leg of [1, 2]) for (const mode of ['sea', 'levelUp', 'chest', 'port']) assert.equal(at({ mode, phase: 'storm', leg }), portAt(DATA, 9, leg));
  for (const leg of [1, 2, 3]) { const open = { openSea: true, leg }; assert.equal(at({ ...open, market: { state: 'here' } }), portAt(DATA, 9, leg)); assert.equal(at({ ...open, market: { state: 'waits' } }), ''); assert.equal(at({ ...open, mode: 'port', market: { state: 'gone' } }), portAt(DATA, 9, leg)); }
});

test('PORT-9 pictures that do not come are asked for again after ports.retrySec, then twice as long each time, one port at a time', async () => {
  const asked = [], sec = { t: 0 }; let good = false;
  const pics = createPictures({ first: P.retrySec, most: P.retryMostSec, now: () => sec.t, load: async id => { asked.push([id, sec.t]); if (!good) throw new Error('no'); return { id }; } });
  const settle = () => new Promise(r => setImmediate(r));
  for (; sec.t < 15; sec.t++) { assert.equal(pics.get('sunny'), null); await settle(); }
  assert.deepEqual(asked, [0, 2, 6, 14].map(t => ['sunny', t]));
  good = true; sec.t = 100; assert.equal(pics.get('sunny'), null, 'on their way: the list shows'); await settle(); assert.deepEqual(pics.get('sunny'), { id: 'sunny' }); assert.equal(asked.length, 5); pics.get('sunny'); assert.equal(asked.length, 5, 'once they are in, never again');
  pics.get('lantern'); await settle(); assert.deepEqual(pics.held, ['lantern'], 'the last one is let go');
  const slow = []; const p2 = createPictures({ first: 2, most: 60, now: () => 0, load: id => new Promise(r => slow.push([id, r])) }); p2.get('sunny'); p2.get('lantern'); slow[0][1]({ id: 'sunny' }); await settle(); assert.equal(p2.get('lantern'), null, 'a late one never shows in another\'s place'); slow[1][1]({ id: 'lantern' }); await settle(); assert.deepEqual(p2.get('lantern'), { id: 'lantern' });
  const r = createRetry(P.retrySec, P.retryMostSec); for (let k = 0; k < 9; k++) r.failed('x', 0); assert.ok(!r.may('x', P.retryMostSec - 1) && r.may('x', P.retryMostSec));
});

test('PORT-10 the port says what the dockhands repaired, the hull and the gold, and what leaving the tavern paid', () => {
  const s = inPort(); s.portRepaired = 23.6; s.ship.gold = 123;
  const l = portLines(DATA, s, 'High Tide: cashed out 9 gold.'); assert.equal(l.repaired, 'The dockhands patched the hull (+24).'); assert.equal(l.has, `Hull ${Math.round(s.ship.hull)}/${Math.round(s.ship.maxHull)} · 123 gold`); assert.equal(l.paid, 'High Tide: cashed out 9 gold.'); assert.match(l.next, /leg 2/);
  assert.equal(portLines(DATA, s, '').paid, ''); s.openSea = true; assert.match(portLines(DATA, s, '').repaired, /^The market's crew/); assert.match(portLines(DATA, s, '').title, new RegExp(DATA.openSea.market.name));
});

test('PORT-3 PORT-8 Cast Off and the Quick list are on the walk, and the list has the four buttons of before with their names', () => {
  const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8'), walk = html.slice(html.indexOf('id="portwalk"'), html.indexOf('id="port"')), list = html.slice(html.indexOf('id="port"'), html.indexOf('id="shop"'));
  assert.match(walk, /<button id="castoff"[^>]*>Cast Off</); assert.match(walk, /<button id="quicklist"[^>]*>Quick list</); assert.match(walk, /<button id="portdo"/);
  assert.deepEqual([...list.matchAll(/<button id="(\w+)" class="[^"]*tile[^"]*"[^>]*>(.*?)<\/button>/g)].map(m => [m[1], m[2].replace(/<[^>]*>/g, '').trim()]), [['shipwright', 'Shipwright'], ['tavern', 'Tavern'], ['bottlebtn', 'Bottle'], ['listcastoff', 'Cast Off']]);
  const f = createFlow(); flowEvent(f, 'start'); flowEvent(f, 'port'); assert.equal(flowEvent(f, 'castOff'), 'play');
});

test('PORT-5 the view is the largest one that fits inside the picture, on every phone', () => {
  for (const [w, h, dpr] of [[568, 320, 2], [667, 375, 2], [812, 375, 3], [844, 390, 3], [852, 393, 3], [932, 430, 3], [1024, 768, 2], [1280, 720, 1], [2560, 1080, 1], [300, 140, 1]]) {
    const v = coverScale(w, h, dpr, W * px, H * px), devW = Math.floor(w * dpr), devH = Math.floor(h * dpr); assert.ok(Number.isInteger(v.scale) && v.scale >= 1); assert.ok(v.bufW <= W * px && v.bufH <= H * px, `${w} × ${h}: ${v.bufW} × ${v.bufH}`);
    assert.ok(v.bufW * v.scale >= devW && v.bufH * v.scale >= devH, 'and covers the screen'); if (v.scale > 1) assert.ok(devW / (v.scale - 1) > W * px || devH / (v.scale - 1) > H * px, 'one step smaller would show past its edge');
  }
});

test('PORT-5 the signs stay whole on the screen and never lie on each other', () => {
  const area = { left: 59, right: 793, top: 58 }, box = (x, y, w = 90) => ({ x, y, w, h: 25 });
  for (const list of [[box(-80, 60), box(-20, 70), box(300, 200)], [box(100, 90), box(110, 95), box(120, 100), box(900, 100)], [box(400, 200)]]) {
    const out = spread(list, area); assert.equal(out.length, list.length);
    for (const r of out) assert.ok(r.left >= area.left && r.left + r.w <= area.right && r.top >= area.top, JSON.stringify(r));
    out.forEach((a, i) => { for (const b of out.slice(i + 1)) assert.ok(a.left + a.w <= b.left || b.left + b.w <= a.left || a.top + a.h <= b.top || b.top + b.h <= a.top, `${JSON.stringify(a)} on ${JSON.stringify(b)}`); });
  }
  const [r] = spread([box(400, 200)], area); assert.deepEqual([r.left, r.top], [355, 175], 'one with room hangs where the map has it');
});

test('PORT-12 the signs tell the layer of the walkers where they hang, those at the edge too, but not a hidden one', () => {
  globalThis.devicePixelRatio = 2;
  const sign = (x, y, hidden = false) => ({ x, y, el: { offsetWidth: 80, offsetHeight: 24, hidden, style: {}, dataset: {} } }), view = { scale: 4 }, area = { left: 10, right: 558, top: 58 };
  const signs = [sign(100, 100), sign(-50, 120), sign(200, 100, true)];
  assert.deepEqual(keepSigns(signs, view, 0, 0, area), [[160, 176, 80, 24], [10, 216, 80, 24]]);
  assert.deepEqual(signs.map(g => g.el.dataset.away || ''), ['', 'left', '']);
  assert.deepEqual(placeSigns(signs, view, 0, 0), [[160, 176, 80, 24], [-140, 216, 80, 24]], 'on the island they hang where they are');
});
