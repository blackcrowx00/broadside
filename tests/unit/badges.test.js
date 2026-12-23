// Sailing badges (BDG rules): the minutes sailed, what they earn, and how it looks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { command, results } from '../../web/engine/sim.js';
import { minutesOf, looksOf, badgeWords, lockedWords, addSailed } from '../../web/js/badges.js';
import { setBadgeLook, cleanPaint, setPaint } from '../../web/js/looks.js';
import { PATTERNS, TO_TRIM } from '../../web/js/patterns.js';
import { dressShip, drawShip, paintKey } from '../../web/js/ship-sprites.js';
import { emptySave, loadSave, changeShips, bankRun, playtestStorage } from '../../web/js/save.js';
import { finishRun } from '../../web/js/results.js';
import { shipsMessage } from '../../web/js/ships.js';
import * as PLAYER from '../../web/art/sprites/player.js';
import * as FLAGS from '../../web/art/sprites/flags.js';
import { run } from './helpers.js';

const B = DATA.badges, KEY = DATA.save.key, HULLS = Object.keys(DATA.hulls), HZ = DATA.sim.tickHz;
const store = v => { const m = new Map(v ? [[KEY, JSON.stringify(v)]] : []); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, x) => m.set(k, String(x)) }; };
const sailed = o => ({ ...emptySave(DATA), sailed: Object.fromEntries(Object.entries(o).map(([k, m]) => [k, m * 60])) });
const look = (save, kind, id) => looksOf(DATA, save, kind).find(l => l.id === id);

test('BDG-1 a banked run adds its minutes to the ship it sailed, however it ended; a test run adds nothing', () => {
  const st = store(), play = (hull, min, o) => { const s = run(null, { hull }); s.tick = min * 60 * HZ; command(s, 'quit'); return finishRun(s, st, DATA, o); };
  assert.ok(!('sailed' in loadSave(st, DATA)));
  play('sloop', 12); play('sloop', 3.5); play('frigate', 7);
  assert.deepEqual(loadSave(st, DATA).sailed, { sloop: 930, frigate: 420 });
  assert.equal(minutesOf(DATA, loadSave(st, DATA), 'sloop'), 15);
  const before = st.getItem(KEY); assert.equal(play('sloop', 50, { bank: false }).badge, ''); assert.equal(st.getItem(KEY), before);
  assert.equal(minutesOf(DATA, sailed({ sloop: 9999 }), 'sloop'), B.fullMinutes, 'never past full');
  for (const bad of [null, 'x', [], { sloop: 'x' }, { sloop: -5 }]) { assert.equal(minutesOf(DATA, { sailed: bad }, 'sloop'), 0); assert.deepEqual(addSailed({ sailed: bad }, 'sloop', 60).sloop, 60); }
  assert.deepEqual(addSailed({ sailed: { raft9: 70 } }, 'sloop', 60), { raft9: 70, sloop: 60 }, 'a newer game\'s ship is kept');
});

test('BDG-2 data check: every ship earns one flag and one pattern of its own, each named and drawn, the flag first', () => {
  assert.deepEqual(Object.keys(B.ships), HULLS); assert.ok(0 < B.flagMinutes && B.flagMinutes < B.fullMinutes);
  for (const [kind, names, drawn] of [['flag', B.flags, FLAGS], ['pattern', B.patterns, PATTERNS]]) {
    const ids = HULLS.map(h => B.ships[h][kind]);
    assert.deepEqual([...new Set(ids)].length, HULLS.length); assert.deepEqual(Object.keys(names).sort(), ['plain', ...ids].sort());
    for (const id of ids) assert.ok(drawn[id], `${id} is drawn`);
  }
  const s = sailed({ frigate: B.flagMinutes });
  assert.deepEqual([look(s, 'flag', 'cross').left, look(s, 'pattern', 'checks').left, look(s, 'flag', 'skull').left], [0, B.fullMinutes - B.flagMinutes, B.flagMinutes]);
  assert.equal(look(sailed({ frigate: B.fullMinutes }), 'pattern', 'checks').left, 0);
});

test('BDG-3 an earned look goes on, for all ships, and comes off again; one not earned says how to get it', () => {
  const st = store(sailed({ sloop: 240, galleon: 43 }));
  assert.equal(changeShips(st, DATA, 'pattern', 'slashes').error, undefined); changeShips(st, DATA, 'flag', 'skull');
  assert.deepEqual(loadSave(st, DATA).paint, { ...DATA.look.paint, pattern: 'slashes', flag: 'skull' });
  const r = changeShips(st, DATA, 'flag', 'crown');
  assert.deepEqual([r.error, shipsMessage(DATA, 'flag', 'crown', r)], ['locked', 'The Crown flag: sail the Galleon 57 more minutes.']);
  assert.equal(loadSave(st, DATA).paint.flag, 'skull');
  assert.equal(shipsMessage(DATA, 'pattern', 'slashes', {}), 'Slashes sails. Saved.');
  changeShips(st, DATA, 'sail', 'storm'); assert.equal(loadSave(st, DATA).paint.pattern, 'slashes', 'paint leaves it on');
  changeShips(st, DATA, 'pattern', 'plain'); changeShips(st, DATA, 'flag', 'plain');
  assert.deepEqual(loadSave(st, DATA).paint, { ...DATA.look.paint, sail: 'storm' });
  const b = emptySave(DATA);
  assert.equal(setBadgeLook(DATA, b, 'flag', 'plain').error, 'same'); for (const [k, id] of [['flag', 'constructor'], ['mast', 'skull'], ['pattern', null]]) assert.equal(setBadgeLook(DATA, b, k, id).error, 'unknown');
  for (const sail of Object.keys(DATA.look.sails)) assert.notEqual(setPaint(DATA, b, 'sail', sail).error, 'locked', 'LOOK-3 paint never needs a badge');
  assert.equal(lockedWords(DATA, look(sailed({ sloop: 239 }), 'pattern', 'slashes')), 'Slashes sails: sail the Sloop 1 more minute.');
  const copy = playtestStorage(store(), DATA); copy.useCopy(true); assert.ok(looksOf(DATA, loadSave(copy, DATA), 'flag').every(l => !l.left), 'playtest mode with unlimited money has them all');
  copy.useCopy(false, true); assert.ok(looksOf(DATA, loadSave(copy, DATA), 'flag').every(l => !l.left), 'and with everything open');
  const own = playtestStorage(store(sailed({ sloop: 43 })), DATA); own.useCopy(false, false); assert.equal(minutesOf(DATA, loadSave(own, DATA), 'sloop'), 43, 'without either, your own minutes');
});

test('BDG-3 BDG-4 a pattern changes sail pixels only, to the trim\'s colour, on every frame and part; it stays put as the ship bobs', () => {
  for (const hull of HULLS) for (const pattern of Object.keys(PATTERNS)) {
    const spr = PLAYER[hull], d = dressShip(hull, { sail: 'canvas', trim: 'blue', pattern });
    let woven = 0;
    const check = (rows, was, x0, y0) => rows.forEach((r, y) => [...r].forEach((c, x) => { const w = was[y][x], on = 'csSE'.includes(w) && PATTERNS[pattern](x + x0, y + y0); if (on) woven++; assert.equal(c, on ? TO_TRIM[w] : w); }));
    for (const dir of [0, 3, 8, 13]) {
      spr.frames[dir].forEach((was, k) => check(d.frames[dir][k], was, 0, -spr.bob[k]));
      const a = spr.parts.stripes[dir]; if (a) check(d.parts.stripes[dir].rows, a.rows, a.x, a.y);
    }
    assert.ok(woven > 20, `${hull} ${pattern}: ${woven}`);
  }
});

test('BDG-4 the flag flies from the masthead toward the stern, over the ship, and its pictures are painted ahead', () => {
  for (const hull of HULLS) {
    const d = dressShip(hull, { sail: 'canvas', trim: 'blue', flag: 'skull' }), F = FLAGS.skull;
    assert.equal(d.mast.length, d.dirs); assert.ok(d.mast.every(([x, y]) => x >= 0 && x < d.w && y >= -2 && y < d.h / 2), hull);
    for (const rows of F.frames) for (const flip of [false, true]) for (const white of [false, true]) assert.ok(d.jobs.some(j => j[0] === rows && j[1] === flip && j[2] === white));
    const seen = [], bank = { get: (rows, flip = false, white = false) => ({ rows, flip, white }) }, ctx = { drawImage: (...a) => seen.push(a) };
    for (const [dir, flip] of [[0, true], [8, false]]) { // sailing right, then left
      seen.length = 0; drawShip(ctx, bank, d, 100, 100, dir, 0, []);
      const [pic, x] = seen.at(-1), mast = 100 - d.anchor[0] + d.mast[dir][0];
      assert.deepEqual([seen.length, pic.rows, pic.flip, x], [2, F.frames[0], flip, flip ? mast - F.w + 1 : mast]);
    }
    const flagY = k => { seen.length = 0; drawShip(ctx, bank, d, 100, 100, 0, k, []); return seen.at(-1)[2]; }, bob = PLAYER[hull].bob;
    bob.forEach((b, k) => assert.equal(flagY(k) - flagY(0), b - bob[0], `${hull}: the flag bobs with the ship, frame ${k}`));
    seen.length = 0; drawShip(ctx, bank, dressShip(hull, { sail: 'canvas', trim: 'blue' }), 100, 100, 0, 0, []); assert.equal(seen.length, 1);
  }
});

test('BDG-5 META-7 paint keeps its two keys unless a flag or pattern is on; an unknown one is dropped, and the rest stays', () => {
  assert.deepEqual(cleanPaint(DATA, { sail: 'storm', trim: 'red', flag: 'zebra', pattern: 'plain' }), { sail: 'storm', trim: 'red' });
  assert.deepEqual(cleanPaint(DATA, { sail: 'storm', trim: 'red', flag: 'crown', figurehead: 'x' }), { sail: 'storm', trim: 'red', flag: 'crown', figurehead: 'x' });
  assert.deepEqual([paintKey('sloop', { sail: 'storm', trim: 'red' }), paintKey('sloop', { sail: 'storm', trim: 'red', flag: 'crown' })], ['sloop:storm:red', 'sloop:storm:red:crown']);
});

test('BDG-6 the results say how far the badge is, or what the run earned', () => {
  const words = (a, b) => badgeWords(DATA, sailed({ frigate: a }), sailed({ frigate: b }), 'frigate');
  assert.equal(words(31, 43), 'Frigate badge: 43 of 240 minutes sailed');
  assert.equal(words(95, 108), 'New for your ships: the Cross flag!');
  assert.equal(words(235, 251), 'New for your ships: Checks sails!');
  assert.equal(words(0, 240), 'New for your ships: the Cross flag and Checks sails!');
  assert.equal(words(240, 250), '', 'nothing more to say once it is full');
  const st = store(sailed({ sloop: 99 })), s = run(); s.tick = 61 * HZ; command(s, 'quit');
  assert.equal(finishRun(s, st, DATA).badge, 'New for your ships: the Skull flag!');
  const broken = { getItem: () => null, setItem: () => { throw new Error('full'); } }, t = run(); command(t, 'quit');
  assert.equal(finishRun(t, broken, DATA).badge, '', 'nothing is promised that was not saved');
  assert.equal(bankRun(st, DATA, 5).save.doubloons, 5); assert.equal(results(t).timeAtSeaSec, 0);
});
