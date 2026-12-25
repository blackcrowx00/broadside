// Looks and paint (LOOK-1 to LOOK-3): which parts show, when, and the painted sprites.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { applyUpgrade, dropGem, command } from '../../web/engine/sim.js';
import { lookOf, createLookWatch, setPaint, paintView, cleanPaint } from '../../web/js/looks.js';
import { dressShip } from '../../web/js/ship-sprites.js';
import * as PLAYER from '../../web/art/sprites/player.js';
import { emptySave } from '../../web/js/save.js';
import { run, ticks } from './helpers.js';

const HULLS = Object.keys(DATA.hulls);
const crew = (s, id, n) => { for (let k = 0; k < n; k++) assert.ok(applyUpgrade(s, { kind: s.crew.some(c => c.id === id) ? 'crewLevel' : 'newCrew', id }).ok); };

test('LOOK-1 each run starts plain on every hull, whatever its Shipyard ranks', () => {
  for (const hull of HULLS) assert.deepEqual(lookOf(DATA, run(null, { hull, ranks: { hullPlanks: 5, gunCrew: 5, sailCloth: 3 } })), []);
});

test('LOOK-1 more guns once weapon levels add up to look.gunsAtWeaponLevels; an evolved weapon counts as the top level, 6', () => {
  const s = run();
  s.weapons = [{ id: 'deckCannons', level: 6 }, { id: 'mortar', level: 3 }];
  assert.deepEqual(lookOf(DATA, s), []);
  s.weapons[1].level = 4;
  assert.deepEqual(lookOf(DATA, s), ['cannons']);
  s.weapons = [{ id: 'thunderBattery', from: 'deckCannons', level: 1 }, { id: 'mortar', level: 3 }];
  assert.deepEqual(lookOf(DATA, s), []);
  s.weapons[1].level = 4;
  assert.deepEqual(lookOf(DATA, s), ['cannons']);
});

test('LOOK-1 armour from Carpenter and Ship\'s Cook levels together, the figurehead with the Iron Figurehead', () => {
  const s = run();
  crew(s, 'carpenter', 2);
  assert.deepEqual(lookOf(DATA, s), []);
  crew(s, 'shipsCook', 1);
  assert.deepEqual(lookOf(DATA, s), ['armour']);
  crew(s, 'ironFigurehead', 1);
  assert.deepEqual(lookOf(DATA, s), ['armour', 'figurehead']);
});

test('LOOK-1 stripes from Sailmaker level 1, the emblem instead from level 3; never both, never "plain"; all in PART_ORDER', () => {
  const s = run();
  crew(s, 'sailmaker', 1); assert.deepEqual(lookOf(DATA, s), ['stripes']);
  crew(s, 'sailmaker', 1); assert.deepEqual(lookOf(DATA, s), ['stripes']);
  crew(s, 'sailmaker', 1); assert.deepEqual(lookOf(DATA, s), ['emblem']);
  crew(s, 'carpenter', 3); crew(s, 'ironFigurehead', 1);
  s.weapons[0].level = 6; s.weapons.push({ id: 'mortar', level: 6 });
  const all = lookOf(DATA, s);
  assert.deepEqual(all, ['emblem', 'armour', 'cannons', 'figurehead']);
  assert.deepEqual(all, PLAYER.PART_ORDER.filter(p => all.includes(p)));
});

test('LOOK-2 a new look shows on the tick after the upgrade is taken, not while the picker is up, and stays', () => {
  const s = run(), look = createLookWatch(DATA);
  ticks(s, 1);
  dropGem(s, s.ship.x, s.ship.y, s.ship.xpNext);
  ticks(s, 1);
  assert.equal(s.mode, 'levelUp');
  assert.deepEqual(look(s), []);
  s.picker.cards[0] = { kind: 'newCrew', id: 'sailmaker' };
  command(s, 'pick', 0);
  assert.equal(s.mode, 'sea');
  assert.deepEqual(look(s), [], 'taken, but play has not gone on yet');
  ticks(s, 1);
  assert.deepEqual(look(s), ['stripes']);
  ticks(s, 100);
  assert.deepEqual(look(s), ['stripes']);
  assert.deepEqual(look(run()), [], 'the next run starts plain');
});

test('LOOK-3 paint is free: every sail and trim mix can be chosen, whatever is owned or banked, and it covers all hulls', () => {
  for (const sail of Object.keys(DATA.look.sails)) for (const trim of Object.keys(DATA.look.trims)) {
    let b = emptySave(DATA);
    for (const [part, id] of [['sail', sail], ['trim', trim]]) { const r = setPaint(DATA, b, part, id); if (r.error) assert.deepEqual([r.error, DATA.look.paint[part]], ['same', id]); else b = r.bank; }
    assert.deepEqual(b, { ...emptySave(DATA), paint: { sail, trim } });
  }
  assert.equal(setPaint(DATA, emptySave(DATA), 'sail', 'red').error, 'unknown');
  assert.equal(setPaint(DATA, emptySave(DATA), 'hull', 'red').error, 'unknown');
  assert.deepEqual(paintView(DATA, emptySave(DATA), 'trim').slice(0, 2), [{ id: 'blue', name: 'Blue', on: true }, { id: 'red', name: 'Red', on: false }]);
});

test('LOOK-3 the paint swaps the sail and trim codes once, on every frame and every LOOK-1 part of every hull, and nothing else', () => {
  for (const hull of HULLS) {
    const spr = PLAYER[hull];
    assert.equal(dressShip(hull, { sail: 'canvas', trim: 'blue' }).frames[0][0], spr.frames[0][0], 'the default paint is the drawing itself');
    // Royal sails become the trim's blue: that blue must not be swapped again to gold.
    const paint = { sail: 'royal', trim: 'gold' }, map = { ...PLAYER.SAIL_DYES.royal, ...PLAYER.TRIM_DYES.gold, H: 'y', I: 'Y', Q: 'u' };
    const d = dressShip(hull, paint), dyed = rows => rows.map(r => [...r].map(c => map[c] || c).join(''));
    for (let dir = 0; dir < 16; dir++) {
      spr.frames[dir].forEach((rows, k) => { assert.deepEqual(d.frames[dir][k], dyed(rows)); assert.equal(d.white(d.frames[dir][k]), rows, 'the hit flash is shared by every paint'); });
      for (const p of ['stripes', 'emblem', 'fullSails', 'armour', 'cannons', 'figurehead']) {
        const a = spr.parts[p][dir], b = d.parts[p][dir];
        if (!a) assert.equal(b, null); else assert.deepEqual(b, { x: a.x, y: a.y, rows: dyed(a.rows) });
      }
    }
    // Everything the game can draw of this ship is in the list to paint ahead.
    const plain = new Set(d.jobs.filter(j => !j[2]).map(j => j[0])), white = new Set(d.jobs.filter(j => j[2]).map(j => j[0]));
    for (let dir = 0; dir < 16; dir++) for (const rows of [...d.frames[dir], ...['stripes', 'emblem', 'fullSails', 'armour', 'cannons', 'figurehead'].map(p => d.parts[p][dir]?.rows).filter(Boolean)]) {
      assert.ok(plain.has(rows) && white.has(d.white(rows)));
    }
  }
});

test('LOOK-1 drawing only: nothing in web/engine/ reads looks or paint', () => {
  const dir = new URL('../../web/engine/', import.meta.url);
  for (const f of readdirSync(dir)) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /data\.look|\bpaint\b|looks\.js/, f);
});

test('LOOK-4 bigger sails from Sailmaker level 4, with the emblem on them, and drawn larger on every ship', () => {
  const at = level => lookOf(DATA, run(null, { crew: [{ id: 'sailmaker', level }] })); assert.deepEqual([1, 2, 3, 4, 5].map(l => at(l)[0]), ['stripes', 'stripes', 'emblem', 'fullSails', 'fullSails']); assert.equal(at(4).length, 1);
  const cloth = (hull, part) => { const spr = PLAYER[hull]; let n = 0; for (let d = 0; d < 16; d++) { const g = spr.frames[d][0].map(r => [...r]), a = spr.parts[part][d]; if (a) a.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') g[a.y + y][a.x + x] = c; })); n += g.flat().filter(c => 'csSE'.includes(c)).length; } return n; };
  for (const hull of HULLS) assert.ok(cloth(hull, 'fullSails') > 1.06 * cloth(hull, 'emblem'), `${hull} ${cloth(hull, 'fullSails') / cloth(hull, 'emblem')}`);
});

test('LOOK-5 the flag takes a colour of its own, follows the trim until then, and nothing else changes with it', () => {
  let b = emptySave(DATA); const set = (part, id) => { const r = setPaint(DATA, b, part, id); assert.ok(!r.error, r.error); b = r.bank; }, on = () => paintView(DATA, b, 'pennant').find(v => v.on).id;
  assert.equal(on(), 'blue'); set('trim', 'red'); assert.equal(on(), 'red'); assert.ok(!('pennant' in b.paint)); assert.equal(setPaint(DATA, b, 'pennant', 'red').error, 'same');
  set('pennant', 'gold'); assert.equal(on(), 'gold'); assert.equal(b.paint.trim, 'red'); set('trim', 'green'); assert.equal(on(), 'gold'); set('trim', 'gold'); assert.ok(!('pennant' in b.paint), 'it follows the trim again'); set('trim', 'white'); assert.equal(on(), 'white');
  assert.equal(setPaint(DATA, b, 'pennant', 'canvas').error, 'unknown'); assert.ok(!('pennant' in cleanPaint(DATA, { sail: 'canvas', trim: 'red', pennant: 'x' })));
  const flat = d => d.frames.flat(2).join(''), plain = flat(dressShip('sloop', { sail: 'canvas', trim: 'white' })), own = flat(dressShip('sloop', { sail: 'canvas', trim: 'white', pennant: 'red' })), spr = PLAYER.sloop.frames.flat(2).join(''); let n = 0;
  [...spr].forEach((c, i) => { if ('HIQ'.includes(c)) { n++; assert.equal(own[i], { H: 'r', I: 'R', Q: 'q' }[c]); } else if (own[i] !== plain[i]) assert.fail(`another pixel changed: ${c}`); }); assert.ok(n > 100);
});
