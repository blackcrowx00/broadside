// The start island (ISLE rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createIsland, islandStep, islandNear, islandEnter, islandLeave, islandDoors } from '../../web/engine/island.js';
import { steps, tileAt, blocked, downhill } from '../../web/engine/walk.js';
import { createFlow, flowEvent, canTick } from '../../web/js/flow.js';
import { comboList, comboHow, comboCount } from '../../web/js/combos.js';
import { allRecipes } from '../../web/engine/sim.js';
import { readFileSync, readdirSync } from 'node:fs';
import { readPng } from './helpers.js';
import { emptySave, bankRun, loadSave } from '../../web/js/save.js';
import { createRetry } from '../../web/js/retry.js';
import { THINGS, SIZE, FOAM_FRAMES } from '../../web/art/island.js';
import { legToPrepare } from '../../web/js/seas.js';
import * as FOOT from '../../web/art/sprites/foot.js';
import { createFront, placeSigns, keepSigns } from '../../web/js/walk-draw.js';
import { startOf } from '../../web/js/view.js';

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

// Every spot the pirate's middle can reach from the start, a pixel at a time.
function reach(data) {
  const s = createIsland(data), r = s.me.r, W = s.map.w * px, H = s.map.h * px, seen = new Uint8Array(W * H), free = (x, y) => ![[-r, -r], [r, -r], [-r, r], [r, r]].some(([a, b]) => blocked(s.map, x + a, y + b));
  const todo = [Math.round(s.me.y) * W + Math.round(s.me.x)]; seen[todo[0]] = 1;
  while (todo.length) { const at = todo.pop(), x = at % W, y = (at - x) / W; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const k = b * W + a; if (!seen[k] && free(a, b)) { seen[k] = 1; todo.push(k); } } }
  return { seen, W, map: s.map };
}
// The spots reached that lie on a filled pixel of a building's picture, drawn as island-ui.js draws it.
function standsOn(data, { seen, W }) {
  const on = [];
  for (const [id, p] of Object.entries(data.island.places)) if (p.sprite) {
    const spr = FOOT[p.sprite], left = Math.round((p.solid[0] + p.solid[2] / 2) * px) - spr.anchor[0], top = Math.round(p.base * px) - 4 - spr.anchor[1];
    spr.frames[0].forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.' && seen[(top + y) * W + left + x]) on.push(id); }));
  }
  return on;
}
test('ISLE-2 nobody can stand on a building: walls, sides and roof, from anywhere the pirate can get to', () => {
  assert.deepEqual([...new Set(standsOn(DATA, reach(DATA)))], []);
  // The check itself: a building cut back to a strip along its front, or thinner than its picture, is caught.
  for (const [id, p] of Object.entries(I.places)) if (p.sprite) for (const solid of [[p.solid[0], p.base - 1, p.solid[2], 1], [p.solid[0] + p.solid[2] / 3, p.solid[1], p.solid[2] / 3, p.solid[3]]]) {
    if (String(solid) === String(p.solid)) continue; // the cat's basket is no deeper than that strip
    const cut = structuredClone(DATA); cut.island.places[id].solid = solid;
    assert.ok(standsOn(cut, reach(cut)).includes(id), `${id} with ${solid} is caught`);
  }
});

test('ISLE-2 the pirate can get to all the open sand and the pier: no part of the island is closed off', () => {
  const { seen, W, map } = reach(DATA), shut = [];
  for (let t = 0; t < map.block.length; t++) if (!map.block[t] && !seen[(Math.floor(t / map.w) * px + px / 2) * W + (t % map.w) * px + px / 2]) shut.push([t % map.w, Math.floor(t / map.w)]);
  assert.deepEqual(shut, []);
});

test('ISLE-6 a door opens as the pirate comes near and shuts behind them, and every way in says "Go inside"', () => {
  const s = createIsland(DATA), open = {}, wait = sec => { for (let t = 0; t < sec; t += 1 / 60) islandDoors(s, open, 1 / 60); };
  wait(1); assert.ok(Object.values(open).every(v => v === 0), 'all shut at the start');
  for (const [id, p] of Object.entries(I.places)) {
    if (!p.door) { assert.ok(['sail', 'voyage', 'cat', 'gunner'].includes(id)); continue; }
    assert.equal(p.button, 'Go inside'); assert.ok(id === 'cave' || FOOT[p.sprite].frames.length === 3, 'shut, half open, open');
    [s.me.x, s.me.y] = p.at.map(v => v * px); wait(I.doorSec / 2); assert.ok(open[id] > 0.3 && open[id] < 0.8, 'on its way'); wait(I.doorSec);
    assert.equal(open[id], 1); for (const o in open) if (o !== id) assert.equal(open[o], 0, `${o} is shut again`);
  }
  const shut = {}; [s.me.x, s.me.y] = I.places.cave.at.map(v => v * px); islandDoors(s, shut, 1, id => id === 'cave'); assert.equal(shut.cave, 0, 'not while it is shut');
});

test('ISLE-7 "Go inside" walks the pirate to the door and in, and coming back they stand before it', () => {
  for (const [id, p] of Object.entries(I.places)) for (const dx of [-0.8, 0, 0.8]) {
    const s = createIsland(DATA); s.me.x = (p.at[0] + dx) * px; s.me.y = p.at[1] * px;
    if (!p.door) { assert.equal(islandEnter(s, id), false); assert.equal(s.enter, null); continue; }
    assert.ok(islandEnter(s, id)); assert.equal(islandEnter(s, id), false, 'once');
    let n = 0; while (!s.inside && n++ < 5 * HZ) { islandStep(s, { mx: 1, my: 1 }); if (s.me.y < p.base * px) assert.ok(Math.abs(s.me.x - p.door * px) < 3, 'through the door, not the wall'); }
    assert.equal(s.inside, id); assert.ok(Math.abs(n / HZ - I.enterSec) < 0.05);
    islandLeave(s); assert.equal(s.inside, ''); assert.equal(islandNear(s), id); assert.ok(!blocked(s.map, s.me.x, s.me.y)); assert.equal(s.me.face, Math.PI / 2);
    islandEnter(s, id); islandStep(s, {}); islandLeave(s); assert.equal(s.enter, null, 'broken off, as when the phone is turned'); assert.ok(!blocked(s.map, s.me.x, s.me.y));
  }
});

test('ISLE-3 every place can be walked to in a few seconds, shows its own button there, and none shows at the start', () => {
  assert.equal(islandNear(createIsland(DATA)), null);
  assert.deepEqual(Object.keys(I.places), ['sail', 'ships', 'shipyard', 'voyage', 'cave', 'cat', 'gunner', 'museum']);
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

test('ISLE-8 the old gunner tells every recipe from the start, what it does, and ticks the ones made', () => {
  const f = createFlow(); assert.equal(flowEvent(f, 'combos'), 'title', 'from the island only');
  flowEvent(f, 'island'); assert.equal(flowEvent(f, 'combos'), 'combos'); assert.equal(canTick(f), false); assert.equal(flowEvent(f, 'combosBack'), 'island');
  const save = emptySave(DATA), list = comboList(DATA, save);
  assert.deepEqual(list.map(c => c.id), allRecipes(DATA).map(r => r.becomes));
  assert.equal(list.length, DATA.evo.recipes.length + DATA.evo.unions.length);
  for (const c of list) { assert.ok(c.name && c.needs.includes(' + ') && !/undefined|\?/.test(c.name + c.needs + c.does), c.id); assert.ok(!/a new weapon/i.test(c.does), `${c.id} says what it does`); assert.equal(c.made, false); }
  const scrap = list.find(c => c.id === 'scrapStorm'); assert.equal(scrap.needs, 'Grapeshot + Salvager'); assert.equal(scrap.does, 'Every blast fires 3 ways at once.');
  assert.equal(list.find(c => c.id === 'firebird').needs, 'Parrot Familiar + Signal Flares');
  assert.equal(comboCount(list), `0 of ${list.length} made`);
  const some = comboList(DATA, { ...save, log: { have: ['scrapStorm', 'grapeshot'] } }); assert.deepEqual(some.filter(c => c.made).map(c => c.id), ['scrapStorm']); assert.equal(comboCount(some), `1 of ${list.length} made`);
  assert.equal(comboCount(comboList(DATA, { ...save, log: { have: list.map(c => c.id) } })), `All ${list.length} made!`);
  const other = structuredClone(DATA); other.evo.weaponLevel = 5; other.evo.unionLevel = 4; other.evo.minLeg = 3;
  assert.match(comboHow(DATA), /level 6 .*level 6\. .*leg 2 /); assert.match(comboHow(other), /level 5 .*level 4\. .*leg 3 /);
});
test('ISLE-8 the gunner\'s button shows from in front of him, from behind and from either side', () => {
  const s = createIsland(DATA); for (const at of [[9, 7.5], [9, 8.5], [7.5, 9], [7.5, 9.5], [9, 10.5]]) { [s.me.x, s.me.y] = at.map(v => v * px); assert.ok(!blocked(s.map, s.me.x, s.me.y)); assert.equal(islandNear(s), 'gunner', String(at)); }
});

test('ISLE-9 the island has one look, Green, also for a save that chose Rocky in 1.4.14, and nothing in that save is lost', () => {
  const box = new Map([[DATA.save.key, JSON.stringify({ ...emptySave(DATA), doubloons: 7, isle: 'rocky' })]]), storage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)) };
  assert.deepEqual(Object.keys(THINGS), ['green']); assert.deepEqual(readdirSync(new URL('../../web/art/island/', import.meta.url)).sort(), ['green-foam.png', 'green-ground.png', 'green-things.png']);
  const was = loadSave(storage, DATA); assert.deepEqual(was, { ...loadSave({ getItem: () => JSON.stringify({ ...emptySave(DATA), doubloons: 7 }), setItem() {} }, DATA), isle: 'rocky' }); assert.equal(was.doubloons, 7); bankRun(storage, DATA, 5); assert.equal(loadSave(storage, DATA).doubloons, 12);
});

test('ISLE-9 ISLE-2 the island\'s palms, rocks and bushes stand only where the pirate can\'t walk', () => {
  const m = createIsland(DATA).map, reach = steps(m, tileAt(m, I.start[0] * px, I.start[1] * px));
  for (const [look, things] of Object.entries(THINGS)) { const feet = things.filter(t => t.foot); assert.ok(feet.length > 8); for (const { foot: [x, y] } of feet) assert.equal(reach[tileAt(m, x, y - (y % px ? 0 : 1))], -1, `${look} at ${x}, ${y}`); }
});

test('ISLE-9 pictures that don\'t come are asked for again later and later, never all the time', () => {
  const r = createRetry(I.retrySec, I.retryMostSec); let asked = 0; for (let t = 0; t < 60; t += 1 / 60) if (r.may('one', t)) { asked++; r.failed('one', t); }
  assert.ok(asked >= 4 && asked <= 6, `${asked} in a minute`); assert.ok(r.may('other', 0), 'another one is not held back');
});

test('ISLE-9 the island has its pictures, every piece lies inside them, and every door can open', () => {
  const size = f => { const b = readFileSync(new URL(`../../web/art/island/${f}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  assert.deepEqual(SIZE, [I.map[0].length * px, I.map.length * px], 'as big as the map');
  const doors = Object.entries(I.places).filter(([, p]) => p.door && p.sprite !== 'caveMouth').map(([id]) => id).sort();
  for (const [look, things] of Object.entries(THINGS)) {
    const [W, H] = size(`${look}-things`);
    assert.deepEqual(size(`${look}-ground`), SIZE); assert.deepEqual(size(`${look}-foam`), [SIZE[0] * 2, SIZE[1] * FOAM_FRAMES / 2]);
    for (const t of things) for (const [x, y, w, h] of t.frames) assert.ok(w > 0 && h > 0 && x >= 0 && y >= 0 && x + w <= W && y + h <= H, `${look} ${t.door || t.y}`);
    assert.deepEqual(things.filter(t => t.door).map(t => t.door).sort(), doors); assert.ok(things.filter(t => t.door).every(t => t.frames.length > 2));
  }
});

// A canvas that writes down what is done to it.
function fakeLayer(w = 0, h = 0) {
  const log = [], g = { globalAlpha: 1, globalCompositeOperation: 'source-over', clearRect: () => log.push('clear'), drawImage: (pic, x, y) => log.push(`${g.globalCompositeOperation} ${pic.name} ${x},${y} ${g.globalAlpha}`) };
  return { log, width: w, height: h, style: {}, getContext: () => g };
}
test('ISLE-10 near a sign what can be seen of who walks there is shown once more above it, and nothing while no sign is near', () => {
  globalThis.devicePixelRatio = 2;
  const el = fakeLayer(), front = createFront(el, 4), view = { scale: 4, w: 300, h: 138, b: { canvas: { name: 'picture' } } }; // 2 CSS px a game px
  const spr = { w: 16, h: 24, anchor: [8, 22], frames: ['a', 'b'] }, hat = { w: 8, h: 4, anchor: [4, 4], frames: ['hat'] };
  const put = (g, s, n, x, y, flip) => g.drawImage({ name: s.frames[n] + (flip ? ' flipped' : '') }, x - 10, y - 5), thing = name => ({ draw: (g, hard) => g.drawImage({ name: name + (hard ? ' hard' : '') }, 0, 0) });
  const pirate = { alpha: 1, shape: pen => pen(spr, 1, 100, 60, true) }, cat = { alpha: 0.5, shape: pen => { pen(spr, 0, 200, 60, false); pen(hat, 0, 200, 40, false); } };
  const go = (signs, all = [pirate, cat]) => { el.log.length = 0; front(view, 10, 5, all, put, signs); const out = el.log.join(' | '); assert.equal(el.style.visibility === 'hidden', !out.includes('source-in'), 'an empty layer is hidden'); return out; };
  assert.equal(el.style.visibility, 'hidden');
  assert.equal(go([[0, 0, 40, 20]]), '', 'no sign near, nothing drawn or cleared');
  // The pirate is at 90, 55 in the view: from 83 to 99 across and 33 to 57 down, in CSS px 166 to 198 and 66 to 114.
  assert.equal(go([[190, 70, 60, 20]]), 'source-over b flipped 90,55 1 | source-in picture 0,0 1', 'the pirate, then the picture inside that shape only');
  assert.deepEqual([el.width, el.height, el.style.transform], [300, 138, 'scale(2)'], 'a dot of the layer is a dot of the picture');
  const both = [[190, 70, 60, 20], [380, 40, 30, 24]];
  assert.equal(go(both), 'clear | source-over b flipped 90,55 1 | source-over a 190,55 0.5 | source-over hat 190,35 0.5 | source-in picture 0,0 1', 'both of them, with the hat, as see-through as they are');
  assert.equal(go([[380, 40, 30, 19]]), 'clear | source-over a 190,55 0.5 | source-over hat 190,35 0.5 | source-in picture 0,0 1', 'a sign over the hat alone is enough');
  assert.equal(go([]), 'clear', 'away from it the layer is wiped'); assert.equal(go([]), '', 'once');
  for (const [box, near] of [[[201, 70, 9, 9], true], [[203, 70, 9, 9], false], [[100, 70, 63, 9], true], [[100, 70, 61, 9], false], [[170, 117, 9, 9], true], [[170, 119, 9, 9], false], [[170, 40, 9, 23], true], [[170, 40, 9, 21], false]]) assert.equal(go([box]).includes('source-in'), near, `from 4 px off: ${box}`);
  // What is drawn after a figure is taken out of its shape, in the picture's own order; what is drawn before it isn't.
  assert.equal(go(both, [thing('wall'), pirate, thing('crate'), cat, thing('palm')]), 'source-over b flipped 90,55 1 | destination-out crate hard 0,0 1 | source-over a 190,55 0.5 | source-over hat 190,35 0.5 | destination-out palm hard 0,0 1 | source-in picture 0,0 1', 'the crate hides the pirate but not the cat before it');
  assert.equal(go(both.slice(0, 1), [cat, thing('wall'), pirate, thing('crate')]), 'clear | source-over b flipped 90,55 1 | destination-out crate hard 0,0 1 | source-in picture 0,0 1', 'a cat far from the signs stays out of it');
});
test('ISLE-10 PORT-12 the pictures of what can stand before the pirate have no see-through dots, so none leaves him half behind a sign', () => {
  for (const f of ['island/green', 'port/sunny', 'port/lantern', 'port/cove']) {
    const { px } = readPng(`web/art/${f}-things.png`), soft = px.filter((v, i) => i % 4 === 3 && v > 0 && v < 255).length;
    assert.equal(soft, 0, f);
  }
});
test('ISLE-10 the layer lies over the signs and under the buttons and the bank, on the island and in the ports', () => {
  const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8'), at = t => { const i = html.indexOf(t); assert.ok(i > 0, t); return i; };
  assert.ok(at('id="islesigns"') < at('<canvas id="islefront"') && at('<canvas id="islefront"') < at('id="islebank"') && at('id="islebank"') < at('id="isledo"'));
  assert.ok(at('id="portsigns"') < at('id="portsay"') && at('id="portsay"') < at('<canvas id="portfront"') && at('<canvas id="portfront"') < at('id="castoff"'));
});
test('ISLE-11 a sign goes by exactly as far as the land it stands on, to the dot of the screen, in the ports too', () => {
  for (const [dpr, scale] of [[3, 8], [2, 7], [2, 9], [2, 4], [1, 2]]) for (const [name, place] of [['island', placeSigns], ['port', (...a) => keepSigns(...a, { left: -1e4, right: 1e4, top: -1e4 })]]) {
    globalThis.devicePixelRatio = dpr;
    const signs = Object.values(I.places).map((p, i) => { const [x, y] = p.sign || [p.at[0], p.base - 2.6]; return { el: { dataset: {}, style: {}, hidden: false, offsetWidth: 41 + i * 7, offsetHeight: 21 + i % 2 }, x: x * px, y: y * 30 * px }; }); // far apart, so that none moves out of another's way
    const where = () => signs.map(g => /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(g.el.style.transform).slice(1).map(Number)), rest = new Set();
    for (let n = 0; n < 200; n++) {
      const cx = startOf(150 + n * 1.2, 317), cy = startOf(90 + n * 0.72, 147); place(signs, { scale }, cx, cy);
      const off = where().map(([x, y]) => [x * dpr + cx * scale, y * dpr + cy * scale]); // where each is on the land, in dots of the screen
      assert.ok(where().flat().every(v => Math.abs(v * dpr - Math.round(v * dpr)) < 1e-6), 'on whole dots'); rest.add(off.flat().map(v => Math.round(v * 1000) / 1000 + 0).join());
    }
    assert.equal(rest.size, 1, `${name}, ${scale} dots a pixel: the signs slide on the land`);
  }
  globalThis.devicePixelRatio = 2;
});
