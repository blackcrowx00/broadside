// Looks and paint (LOOK-1 to LOOK-3): which parts show, when, and the painted sprites.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { applyUpgrade, dropGem, command } from '../../web/engine/sim.js';
import { lookOf, createLookWatch, setPaint, paintView } from '../../web/js/looks.js';
import { dressShip } from '../../web/js/ship-sprites.js';
import * as PLAYER from '../../web/art/sprites/player.js';
import { emptySave } from '../../web/js/save.js';
import { run, ticks } from './helpers.js';

const HULLS = Object.keys(DATA.hulls);
const crew = (s, id, n) => { for (let k = 0; k < n; k++) assert.ok(applyUpgrade(s, { kind: s.crew.some(c => c.id === id) ? 'crewLevel' : 'newCrew', id }).ok); };

test('LOOK-1 each run starts plain on every hull, whatever its Shipyard ranks', () => {
  for (const hull of HULLS) assert.deepEqual(lookOf(DATA, run(null, { hull, ranks: { hullPlanks: 5, gunCrew: 5, sailCloth: 3 } })), []);
});

test('LOOK-1 more guns once weapon levels add up to look.gunsAtWeaponLevels; an evolved weapon counts as 8', () => {
  const s = run();
  s.weapons = [{ id: 'deckCannons', level: 8 }, { id: 'mortar', level: 1 }];
  assert.deepEqual(lookOf(DATA, s), []);
  s.weapons[1].level = 2;
  assert.deepEqual(lookOf(DATA, s), ['cannons']);
  s.weapons = [{ id: 'thunderBattery', from: 'deckCannons', level: 1 }, { id: 'mortar', level: 1 }];
  assert.deepEqual(lookOf(DATA, s), []);
  s.weapons[1].level = 2;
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
  s.weapons[0].level = 8; s.weapons.push({ id: 'mortar', level: 8 });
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
    const paint = { sail: 'royal', trim: 'gold' }, map = { ...PLAYER.SAIL_DYES.royal, ...PLAYER.TRIM_DYES.gold };
    const d = dressShip(hull, paint), dyed = rows => rows.map(r => [...r].map(c => map[c] || c).join(''));
    for (let dir = 0; dir < 16; dir++) {
      spr.frames[dir].forEach((rows, k) => { assert.deepEqual(d.frames[dir][k], dyed(rows)); assert.equal(d.white(d.frames[dir][k]), rows, 'the hit flash is shared by every paint'); });
      for (const p of ['stripes', 'emblem', 'armour', 'cannons', 'figurehead']) {
        const a = spr.parts[p][dir], b = d.parts[p][dir];
        if (!a) assert.equal(b, null); else assert.deepEqual(b, { x: a.x, y: a.y, rows: dyed(a.rows) });
      }
    }
    // Everything the game can draw of this ship is in the list to paint ahead.
    const plain = new Set(d.jobs.filter(j => !j[2]).map(j => j[0])), white = new Set(d.jobs.filter(j => j[2]).map(j => j[0]));
    for (let dir = 0; dir < 16; dir++) for (const rows of [...d.frames[dir], ...['stripes', 'emblem', 'armour', 'cannons', 'figurehead'].map(p => d.parts[p][dir]?.rows).filter(Boolean)]) {
      assert.ok(plain.has(rows) && white.has(d.white(rows)));
    }
  }
});

test('LOOK-1 drawing only: nothing in web/engine/ reads looks or paint', () => {
  const dir = new URL('../../web/engine/', import.meta.url);
  for (const f of readdirSync(dir)) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /data\.look|\bpaint\b|looks\.js/, f);
});
