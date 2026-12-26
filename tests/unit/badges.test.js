// Sailing badges (BDG rules): the minutes sailed, what they earn, and how it looks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { command, results } from '../../web/engine/sim.js';
import { costOf, opensAt } from '../../web/engine/captain.js';
import { minutesOf, looksOf, badgeWords, lockedWords, addSailed, lookOpensAt } from '../../web/js/badges.js';
import { setBadgeLook, cleanPaint, setPaint } from '../../web/js/looks.js';
import { PATTERNS, TO_TRIM } from '../../web/js/patterns.js';
import { dressShip, drawShip, paintKey } from '../../web/js/ship-sprites.js';
import { TRIM_DYES } from '../../web/art/sprites/player.js';
import { lookPicture } from '../../web/js/ships-ui.js';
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
  assert.equal(minutesOf(DATA, sailed({ sloop: 9999 }), 'sloop'), B.sailMinutes.sloop, 'never past full');
  for (const bad of [null, 'x', [], { sloop: 'x' }, { sloop: -5 }]) { assert.equal(minutesOf(DATA, { sailed: bad }, 'sloop'), 0); assert.deepEqual(addSailed({ sailed: bad }, 'sloop', 60).sloop, 60); }
  assert.deepEqual(addSailed({ sailed: { raft9: 70 } }, 'sloop', 60), { raft9: 70, sloop: 60 }, 'a newer game\'s ship is kept');
});

test('BDG-2 data check: every ship earns one flag and one pattern of its own, each named and drawn, the flag first', () => {
  assert.deepEqual(Object.keys(B.ships), HULLS); const mins = HULLS.map(h => B.flagMinutes[h]), byLevel = [...HULLS].sort((a, b) => opensAt(DATA, a) - opensAt(DATA, b));
  assert.deepEqual(Object.keys(B.flagMinutes).sort(), [...HULLS].sort()); assert.ok(mins.every(m => m > 0)); assert.deepEqual([Math.min(...mins), Math.max(...mins)], [10, 100]);
  assert.deepEqual(Object.keys(B.sailMinutes).sort(), [...HULLS].sort()); assert.equal(Math.max(...Object.values(B.sailMinutes)), 100, 'the owner: up to 100 minutes'); // BDG-1
  byLevel.forEach((h, k) => { assert.ok(B.sailMinutes[h] >= B.flagMinutes[h] && (!k || B.sailMinutes[h] > B.sailMinutes[byLevel[k - 1]]), `${h}'s sails come with its flag or later, and after the ship before it`); });
  byLevel.forEach((h, k) => assert.ok(!k || B.flagMinutes[h] > B.flagMinutes[byLevel[k - 1]], `${h} takes longer than the ship before it`));
  for (const [kind, names, drawn] of [['flag', B.flags, FLAGS], ['pattern', B.patterns, PATTERNS]]) {
    const ids = HULLS.map(h => B.ships[h][kind]);
    assert.deepEqual([...new Set(ids)].length, HULLS.length); assert.deepEqual(Object.keys(names).sort(), ['plain', ...ids].sort());
    for (const id of ids) assert.ok(drawn[id], `${id} is drawn`);
  }
  const s = sailed({ frigate: B.flagMinutes.frigate });
  assert.deepEqual([look(s, 'flag', 'cross').left, look(s, 'pattern', 'checks').left, look(s, 'flag', 'skull').left], [0, B.sailMinutes.frigate - B.flagMinutes.frigate, B.flagMinutes.sloop]);
  assert.equal(look(sailed({ frigate: B.sailMinutes.frigate }), 'pattern', 'checks').left, 0);
});

test('BDG-3 an earned look goes on, for all ships, and comes off again; one not earned says how to get it', () => {
  const st = store(sailed({ sloop: 240, galleon: 43 }));
  assert.equal(changeShips(st, DATA, 'pattern', 'slashes').error, undefined); changeShips(st, DATA, 'flag', 'skull');
  assert.deepEqual(loadSave(st, DATA).paint, { ...DATA.look.paint, pattern: 'slashes', flag: 'skull' });
  const r = changeShips(st, DATA, 'flag', 'crown');
  assert.deepEqual([r.error, shipsMessage(DATA, 'flag', 'crown', r)], ['locked', 'The Crown flag: sail the Galleon 42 more minutes.']);
  assert.equal(loadSave(st, DATA).paint.flag, 'skull');
  assert.equal(shipsMessage(DATA, 'pattern', 'slashes', {}), 'Slashes sails. Saved.');
  changeShips(st, DATA, 'sail', 'storm'); assert.equal(loadSave(st, DATA).paint.pattern, 'slashes', 'paint leaves it on');
  changeShips(st, DATA, 'pattern', 'plain'); changeShips(st, DATA, 'flag', 'plain');
  assert.deepEqual(loadSave(st, DATA).paint, { ...DATA.look.paint, sail: 'storm' });
  const b = emptySave(DATA);
  assert.equal(setBadgeLook(DATA, b, 'flag', 'plain').error, 'same'); for (const [k, id] of [['flag', 'constructor'], ['mast', 'skull'], ['pattern', null]]) assert.equal(setBadgeLook(DATA, b, k, id).error, 'unknown');
  for (const sail of Object.keys(DATA.look.sails)) assert.notEqual(setPaint(DATA, b, 'sail', sail).error, 'locked', 'LOOK-3 paint never needs a badge');
  assert.equal(lockedWords(DATA, look(sailed({ sloop: B.sailMinutes.sloop - 1 }), 'pattern', 'slashes')), 'Slashes sails: sail the Sloop 1 more minute.');
  const copy = playtestStorage(store(), DATA); copy.useCopy(true); assert.ok(looksOf(DATA, loadSave(copy, DATA), 'flag').every(l => l.level || !l.left), 'playtest mode with unlimited money has every badge (a captain level\'s prize needs its level, CPT-9)');
  copy.useCopy(false, true); assert.ok(looksOf(DATA, loadSave(copy, DATA), 'flag').every(l => !l.left), 'and with everything open');
  const own = playtestStorage(store(sailed({ sloop: 23 })), DATA); own.useCopy(false, false); assert.equal(minutesOf(DATA, loadSave(own, DATA), 'sloop'), 23, 'without either, your own minutes');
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
  assert.equal(words(31, 43), 'Frigate: 43 of 50 minutes to its flag');
  assert.equal(words(45, 58), 'New for your ships: the Cross flag!'); assert.equal(words(51, 58), 'Frigate: 58 of 60 minutes to its sail pattern');
  assert.equal(words(55, 71), 'New for your ships: Checks sails!');
  assert.equal(words(0, 60), 'New for your ships: the Cross flag and Checks sails!');
  assert.equal(words(60, 70), '', 'nothing more to say once it is full');
  const st = store(sailed({ sloop: 19 })), s = run(); s.tick = 61 * HZ; command(s, 'quit');
  assert.equal(finishRun(s, st, DATA).badge, 'New for your ships: the Skull flag!');
  const broken = { getItem: () => null, setItem: () => { throw new Error('full'); } }, t = run(); command(t, 'quit');
  assert.equal(finishRun(t, broken, DATA).badge, '', 'nothing is promised that was not saved');
  assert.equal(bankRun(st, DATA, 5).save.doubloons, 5); assert.equal(results(t).timeAtSeaSec, 0);
});

// --- The looks captain levels open (CPT-9) -------------------------------------
const XP = L => DATA.captain.levels.slice(0, L).reduce((sum, _, k) => sum + costOf(DATA, k + 1), 0), atLevel = (L, o) => ({ ...emptySave(DATA), captainXp: XP(L), ...o });

test('CPT-9 data check: every prize look is opened by just one captain level, is named and drawn on every ship', () => {
  const all = Object.entries(B.prizes).flatMap(([kind, ids]) => Object.keys(ids).filter(id => id !== 'plain').map(id => `${kind}:${id}`));
  assert.deepEqual(DATA.captain.levels.flatMap(l => l.looks || []).sort(), all.sort());
  assert.deepEqual(['flag:anchor', 'bow:mermaid', 'pattern:stars', 'flag:admiral', 'pattern:gold', 'flag:legend'].map(k => lookOpensAt(DATA, ...k.split(':'))), [4, 13, 15, 17, 19, 20]);
  const size = id => FLAGS[id].w * FLAGS[id].h; assert.ok(Object.keys(FLAGS).every(id => id === 'legend' || !FLAGS[id].w || size(id) < size('legend')), 'the legend\'s is the largest flag');
  for (const id of Object.keys(B.prizes.flag)) assert.ok(FLAGS[id]);
  for (const id of Object.keys(B.prizes.pattern)) assert.ok(PATTERNS[id] || id === 'gold');
  for (const hull of HULLS) for (const id of ['mermaid', 'serpent', 'swan']) {
    const set = PLAYER[hull].bows[id]; assert.equal(set.length, 16);
    assert.ok(set.filter(Boolean).length >= 9, `${hull} ${id} shows from most sides`);
    for (const a of set) if (a) assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.rows[0].length <= PLAYER[hull].w && a.y + a.rows.length <= PLAYER[hull].h);
  }
});

test('CPT-9 CPT-5 a prize goes on at its level and not before, whatever was sailed; one not open says its level', () => {
  const st = store(atLevel(16, { sailed: Object.fromEntries(HULLS.map(h => [h, 1e6])) })), r = changeShips(st, DATA, 'flag', 'admiral');
  assert.deepEqual([r.error, shipsMessage(DATA, 'flag', 'admiral', r)], ['locked', 'The Admiral flag: opens at captain level 17.']);
  const on = changeShips(st, DATA, 'bow', 'mermaid'); assert.equal(shipsMessage(DATA, 'bow', 'mermaid', on), 'Mermaid figurehead. Saved.');
  changeShips(st, DATA, 'pattern', 'stars'); changeShips(st, DATA, 'flag', 'anchor');
  assert.deepEqual(loadSave(st, DATA).paint, { ...DATA.look.paint, flag: 'anchor', pattern: 'stars', bow: 'mermaid' });
  const off = changeShips(st, DATA, 'bow', 'plain'); assert.equal(shipsMessage(DATA, 'bow', 'plain', off), 'A bare bow. Saved.'); assert.ok(!('bow' in loadSave(st, DATA).paint));
  for (const [L, kind, id] of [[4, 'flag', 'anchor'], [13, 'bow', 'swan'], [15, 'pattern', 'chevrons'], [17, 'flag', 'admiral'], [19, 'pattern', 'gold'], [20, 'flag', 'legend']]) {
    assert.equal(setBadgeLook(DATA, atLevel(L - 1), kind, id).error, 'locked'); assert.equal(setBadgeLook(DATA, atLevel(L), kind, id).error, undefined);
  }
  assert.equal(setBadgeLook(DATA, atLevel(20), 'bow', 'whale').error, 'unknown');
  assert.equal(cleanPaint(DATA, { ...DATA.look.paint, bow: 'whale' }).bow, undefined);
});

test('CPT-9 a figurehead rides at the bow on every frame, keeps its own colours, and gives way to the Iron Figurehead', () => {
  for (const hull of HULLS) {
    const d = dressShip(hull, { sail: 'crimson', trim: 'gold', bow: 'swan' }), seen = [], bank = { get: rows => rows }, ctx = { drawImage: (...a) => seen.push(a) };
    for (const id of ['mermaid', 'serpent']) for (const dir of [0, 2, 8]) {
      const a = PLAYER[hull].bows[id][dir], own = a.rows.join('').replace(/[^GvVkK]/g, '').length; // greens and skin
      assert.ok(own >= 2, `${hull} ${id} ${dir}: ${own}`);
    }
    for (let fr = 0; fr < 3; fr++) {
      seen.length = 0; drawShip(ctx, bank, d, 100, 100, 0, fr, []); assert.equal(seen.length, 2);
      assert.equal(seen[1][2], 100 - d.anchor[1] + d.bow[0].y + d.bob[fr]);
      seen.length = 0; drawShip(ctx, bank, d, 100, 100, 0, fr, ['figurehead']); assert.equal(seen.length, 2); assert.equal(seen[1][0], d.parts.figurehead[0].rows);
    }
    for (const a of d.bow) if (a) assert.ok(d.jobs.some(j => j[0] === a.rows) && d.jobs.some(j => j[2] && j[0] === d.white(a.rows)), 'painted ahead');
  }
  assert.notEqual(paintKey('sloop', { sail: 'storm', trim: 'red', bow: 'swan' }), paintKey('sloop', { sail: 'storm', trim: 'red' }));
});

test('CPT-9 golden sails: the whole cloth is gold with a sheen, in any sail colour, and nothing else changes', () => {
  for (const hull of HULLS) {
    const [d, e] = ['canvas', 'crimson'].map(sail => dressShip(hull, { sail, trim: 'blue', pattern: 'gold' })); let gold = 0;
    PLAYER[hull].frames.forEach((fr, dir) => fr.forEach((was, k) => {
      const a = d.frames[dir][k]; assert.deepEqual(a, e.frames[dir][k]);
      was.forEach((r, y) => [...r].forEach((c, x) => { if ('csSE'.includes(c)) { gold++; if (!/[yYuF]/.test(a[y][x])) assert.fail(`${hull} ${dir}`); } else if (a[y][x] !== c) assert.fail(`${hull} ${dir}: ${c}`); }));
    }));
    assert.ok(gold > 1000, `${hull} ${gold}`);
  }
});

test("LOOK-5 the plain flag's picture has the flag's own color, a pattern's keeps the trim's, and a new flag color redraws the ship", () => {
  const colors = (kind, id, paint) => { const used = new Set(), g = { set fillStyle(v) { used.add(v); }, fillRect() {} }; lookPicture({ getContext: () => g }, kind, id, paint); return [...used].sort().join(); };
  const red = { sail: 'canvas', trim: 'red' }, violet = { sail: 'canvas', trim: 'violet' }, both = { ...red, pennant: 'violet' };
  assert.notEqual(colors('flag', 'plain', red), colors('flag', 'plain', violet)); assert.equal(colors('flag', 'plain', both), colors('flag', 'plain', violet));
  assert.notEqual(colors('pattern', 'slashes', red), colors('pattern', 'slashes', violet)); assert.equal(colors('pattern', 'slashes', both), colors('pattern', 'slashes', red));
  assert.notEqual(paintKey('sloop', both), paintKey('sloop', red)); assert.notEqual(paintKey('sloop', both), paintKey('sloop', { ...red, pennant: 'gold' })); assert.notEqual(paintKey('sloop', { ...red, pennant: 'gold' }), paintKey('sloop', { ...red, flag: 'gold' }));
  assert.equal(shipsMessage(DATA, 'pennant', 'violet', { save: { paint: both } }), 'Violet flag. Saved.'); assert.match(shipsMessage(DATA, 'pennant', 'violet', { save: { paint: { ...both, flag: 'crown' } } }), /Saved\. It shows when no mast flag is on\.$/);
});
