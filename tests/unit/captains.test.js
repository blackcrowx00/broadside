// Captains to choose and keepsakes (CAPN and KEEP rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { createRun, command, fingerprint, results } from '../../web/engine/sim.js';
import { addDeeds, captainsView, pickedCaptain, stowable, keepsakesView, keepsakeOn, newCaptains, buyKeepsake, toggleKeepsake, cleanBottle, boardExtras } from '../../web/engine/captains.js';
import { loadSave, changeCaptains, bankRun, progressCode, useProgress } from '../../web/js/save.js';
import { finishRun, resultText, isTestRun } from '../../web/js/results.js';
import { captainGives, captainCosts, deedWords, captainWords } from '../../web/js/captains.js';

const L = DATA.captains.list, IDS = Object.keys(L), PRICE = DATA.captains.keepsake.price;
const store = (start = {}) => { const m = new Map([[DATA.save.key, JSON.stringify({ version: DATA.save.version, ...start })]]); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
const run = (o = {}) => createRun(DATA, { seed: 3, hull: 'sloop', waves: false, noBounty: true, noWild: true, ...o });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const inPort = s => { s.toPort = true; s.mode = 'levelUp'; s.pendingLevels = 1; s.picker = { id: 1, cards: [] }; command(s, 'skip'); assert.equal(s.mode, 'port'); return s; };

test('CAPN-1 Captain Pip is open from the start and changes nothing; every other captain gives and costs, and matches the table', () => {
  assert.equal(pickedCaptain(DATA, loadSave(store(), DATA)), 'pip'); assert.deepEqual(captainsView(DATA, {}).filter(v => v.open).map(v => v.id), ['pip']);
  assert.equal(fingerprint(run()), fingerprint(run({ captain: 'pip' }))); assert.equal(fingerprint(run()), fingerprint(run({ captain: 'nobody' })));
  const rules = readFileSync(new URL('../../docs/RULES.md', import.meta.url), 'utf8');
  for (const id of IDS.slice(1)) { assert.ok(L[id].weapon || Object.keys(L[id].gives).length); assert.ok(Object.values(L[id].costs).every(v => v < 0) && Object.keys(L[id].costs).length, id); assert.ok(captainGives(DATA, id) && captainCosts(DATA, id) && deedWords({ deed: L[id].deed })); }
  const words = { maxHull: n => `${n} hull`, speedPct: n => `${n}% speed`, damagePct: n => `${n}% damage`, goldPct: n => `${n}% more gold`, rerolls: n => `${n} rerolls`, cooldownCutPct: n => `guns load ${n}% slower` };
  const deeds = { sunk: n => `${n} foes sunk`, legs: n => `${n} legs finished`, whirls: n => `${n} whirlpool bosses beaten`, gold: n => `${n} gold earned at sea`, level: n => `level ${n} in one run`, wins: () => 'a win' };
  const say = part => Object.entries(part).map(([k, v]) => words[k](Math.abs(v))).join(', ');
  for (const id of IDS.slice(1)) { const c = L[id], row = `| ${c.name} | ${c.weapon ? `the ${DATA.weapons[c.weapon].name}` : say(c.gives)} | ${say(c.costs)} | ${deeds[c.deed.key](c.deed.count.toLocaleString('en'))} |`; assert.ok(rules.includes(row), row); }
});

test('CAPN-2 a captain is chosen for the runs to come, only once open; the choice is saved', () => {
  const st = store({ deeds: { legs: 5 } }); assert.equal(changeCaptains(st, DATA, 'pick', 'gus').error, 'locked'); assert.equal(changeCaptains(st, DATA, 'pick', 'constructor').error, 'unknown');
  assert.ok(!changeCaptains(st, DATA, 'pick', 'nell').error); assert.equal(pickedCaptain(DATA, loadSave(st, DATA)), 'nell');
  assert.equal(pickedCaptain(DATA, { skipper: 'nell' }), 'pip', 'not open: does not sail');
  const full = { getItem: st.getItem, setItem: () => { throw new Error('full'); } }; assert.equal(changeCaptains(full, DATA, 'pick', 'pip').error, 'notSaved');
});

test('CAPN-3 deeds add up over finished runs, the level is the best one, old wins count, and a test run counts nothing', () => {
  const r = { foesSunk: 600, legsDone: 2, whirlsWon: 1, goldAtSea: 900.7, level: 20, win: false }, d = addDeeds(addDeeds(undefined, r), { ...r, level: 12, win: true });
  assert.deepEqual([d.sunk, d.legs, d.whirls, d.gold, d.level, d.wins], [1200, 4, 2, 1800, 20, 1]);
  for (const id of IDS.slice(1)) { const { key, count } = L[id].deed; assert.ok(!captainsView(DATA, { deeds: { [key]: count - 1 } }).find(v => v.id === id).open); assert.ok(captainsView(DATA, { deeds: { [key]: count } }).find(v => v.id === id).open); }
  assert.deepEqual(newCaptains(DATA, {}, { bossWins: 1 }), ['ironbeard']); assert.deepEqual(captainsView(DATA, { deeds: 'x' }).filter(v => v.open).map(v => v.id), ['pip']);
  const st = store({ deeds: { sunk: 999 } }), s = run(); s.ship.sunk = 1; command(s, 'quit');
  assert.equal(finishRun(s, st, DATA, { bank: false }).save.deeds.sunk, 999); const f = finishRun(s, st, DATA); assert.equal(f.save.deeds.sunk, 1000); assert.match(f.badge, /Captain Polly will sail with you now! See Ships/); assert.equal(captainWords(DATA, []), ''); assert.match(captainWords(DATA, ['polly', 'nell']), /^2 new captains will sail/);
  assert.ok(isTestRun({ captain: 'nell' }) && isTestRun({ keepsake: 'mortar' }));
});

test('CAPN-4 what a captain gives and costs adds up, a weapon comes aboard if there is room, and the results name the captain', () => {
  const p = run();
  near(run({ captain: 'nell' }).stats.speedPxPerSec, p.stats.speedPxPerSec * 1.12); near(run({ captain: 'nell' }).stats.damageMult, 0.96);
  assert.equal(run({ captain: 'penny' }).stats.goldPct, 20); assert.equal(run({ captain: 'ironbeard' }).ship.maxHull, p.ship.maxHull + 25); assert.equal(run({ captain: 'ironbeard' }).ship.hull, p.ship.maxHull + 25);
  assert.equal(run({ captain: 'jo' }).rerolls, p.rerolls + 3); near(run({ captain: 'jo' }).stats.cooldownMult, 1.02);
  assert.deepEqual(run({ captain: 'polly' }).weapons.map(w => [w.id, w.level]), [['deckCannons', 1], ['parrot', 1]]);
  assert.deepEqual(run({ captain: 'gus', hull: 'bombKetch' }).weapons.map(w => w.id), ['mortar', 'powderKegs'], 'aboard already');
  const none = structuredClone(DATA); none.slots.weapons = 1; assert.equal(createRun(none, { hull: 'sloop', captain: 'polly', keepsake: 'mortar' }).weapons.length, 1, 'no slot');
  const s = run({ captain: 'polly', keepsake: 'mortar' }); command(s, 'quit'); const r = results(s); assert.deepEqual([r.captain, r.keepsake], ['polly', 'mortar']); assert.match(resultText(DATA, r, null).seed, /Captain Polly · keepsake: Mortar/);
});

test('KEEP-1 one bottle a run, in port, for something aboard; the ship keeps it', () => {
  const s = run(); assert.ok(command(s, 'stow', 'deckCannons').error, 'at sea'); inPort(s); assert.ok(command(s, 'stow', 'mortar').error, 'not aboard');
  const before = JSON.stringify(s.weapons), h = fingerprint(s); assert.ok(command(s, 'stow', 'deckCannons').ok); assert.equal(JSON.stringify(s.weapons), before); assert.notEqual(fingerprint(s), h); assert.ok(command(s, 'stow', 'deckCannons').error, 'once');
});

test('KEEP-2 weapons as they were before evolving, and crew, not stowed before', () => {
  const s = run({ weapons: [{ id: 'deckCannons', level: 2 }, { id: 'stormParrot', from: 'parrot' }], crew: [{ id: 'sailmaker', level: 2 }] });
  assert.deepEqual(stowable(DATA, s, {}), ['deckCannons', 'parrot', 'sailmaker']); assert.deepEqual(stowable(DATA, s, { bottle: { found: ['parrot'] } }), ['deckCannons', 'sailmaker']);
});

test('KEEP-3 KEEP-4 bought once for doubloons, one taken along at a time, aboard at level 1 when there is room', () => {
  const st = store({ doubloons: PRICE * 2 }); assert.equal(changeCaptains(st, DATA, 'buy', 'mortar').error, 'unknown', 'not found yet');
  for (const id of ['mortar', 'sailmaker', 'parrot']) assert.ok(!changeCaptains(st, DATA, 'stow', id).error); assert.equal(changeCaptains(st, DATA, 'stow', 'mortar').error, 'found'); assert.equal(changeCaptains(st, DATA, 'stow', 'constructor').error, 'unknown');
  assert.equal(changeCaptains(st, DATA, 'take', 'mortar').error, 'notOwned'); assert.equal(changeCaptains(st, DATA, 'buy', 'mortar').save.doubloons, PRICE); assert.equal(changeCaptains(st, DATA, 'buy', 'mortar').error, 'owned');
  changeCaptains(st, DATA, 'buy', 'sailmaker'); assert.equal(changeCaptains(st, DATA, 'buy', 'parrot').error, 'short'); assert.equal(keepsakeOn(DATA, loadSave(st, DATA)), 'sailmaker');
  assert.equal(keepsakesView(DATA, loadSave(st, DATA)).filter(v => v.on).length, 1); changeCaptains(st, DATA, 'take', 'sailmaker'); assert.equal(keepsakeOn(DATA, loadSave(st, DATA)), null);
  assert.deepEqual(run({ keepsake: 'mortar' }).weapons.map(w => [w.id, w.level]), [['deckCannons', 1], ['mortar', 1]]); assert.equal(run({ keepsake: 'deckCannons' }).weapons.length, 1);
  const c = run({ keepsake: 'sailmaker' }); assert.deepEqual(c.crew, [{ id: 'sailmaker', level: 1 }]); near(c.stats.speedPxPerSec, run().stats.speedPxPerSec * 1.08); assert.equal(run({ keepsake: 'luckyDoubloon' }).rerolls, run().rerolls + 1);
});

test('META-7 CODE-3 captains, deeds and keepsakes survive a run, a broken save and a move to another phone', () => {
  const st = store({ skipper: 'nell', deeds: { legs: 9 }, bottle: { found: ['mortar', 'ghost', 7], paid: { mortar: 120, ghost: 5, parrot: 'x' }, on: 'mortar' } }), other = store();
  bankRun(st, DATA, 5); assert.deepEqual(loadSave(st, DATA).bottle, { found: ['mortar', 'ghost', 'parrot'], paid: { mortar: 120, ghost: 5, parrot: PRICE }, on: 'mortar' }, 'nothing bought is lost');
  assert.ok(!useProgress(other, DATA, progressCode(st, DATA)).error); assert.deepEqual(loadSave(other, DATA), loadSave(st, DATA)); assert.equal(pickedCaptain(DATA, loadSave(other, DATA)), 'nell');
});

test('CAPN-2 CAPN-3 the list shows who sails, the deed and how far it is; odd counts in a save count as nothing', () => {
  const v = captainsView(DATA, { skipper: 'nell', deeds: { legs: 7, sunk: 40.9, whirls: -2, gold: 'x', level: '1e999' } }), at = id => v.find(x => x.id === id);
  assert.deepEqual(v.filter(x => x.on).map(x => x.id), ['nell']); assert.deepEqual([at('nell').done, at('polly').done, at('gus').done, at('penny').done, at('jo').done], [5, 40, 0, 0, 0]);
  assert.deepEqual(at('polly').deed, L.polly.deed); assert.equal(at('pip').deed, null); assert.equal(at('pip').done, 0); assert.deepEqual(captainsView(DATA, { deeds: 7 }).filter(x => x.open).map(x => x.id), ['pip']); assert.equal(pickedCaptain(DATA, { deeds: null }), 'pip');
});

test('KEEP-3 KEEP-4 the list says what is owned, on and missing; a bottle in a damaged save loads as far as it can', () => {
  const bank = { doubloons: PRICE - 30, bottle: { found: ['mortar', 'sailmaker'], paid: { sailmaker: 0 }, on: 'mortar' } }, v = keepsakesView(DATA, bank);
  assert.deepEqual(v.map(x => [x.id, x.kind, x.owned, x.on, x.short]), [['mortar', 'weapon', false, false, 30], ['sailmaker', 'crew', true, false, 30]], 'not on: it was never bought'); assert.equal(keepsakesView(DATA, { ...bank, doubloons: 500 })[0].short, 0);
  assert.deepEqual(buyKeepsake(DATA, bank, 'mortar'), { error: 'short', short: 30 }); const t = toggleKeepsake(DATA, bank, 'sailmaker'); assert.equal(t.on, true); assert.equal(toggleKeepsake(DATA, t.bank, 'sailmaker').on, false);
  assert.deepEqual(cleanBottle(DATA, { found: ['sailmaker', 7, null], paid: { mortar: 1.5 }, on: 5 }), { found: ['sailmaker', 'mortar'], paid: { mortar: PRICE }, on: null });
});

test('CAPN-4 KEEP-4 a full deck or a full crew takes no more, and what is aboard, also in a union, does not come twice', () => {
  const crew = n => Object.keys(DATA.crew).filter(id => typeof DATA.crew[id] === 'object' && id !== 'sailmaker').slice(0, n).map(id => ({ id, level: 1 })), max = DATA.slots.crew, board = (w, c, slots, cap, keep) => boardExtras(DATA, w, c, slots, cap, keep);
  assert.equal(board([], crew(max), 5, 'pip', 'sailmaker').crew.length, max); assert.deepEqual(board([], crew(max - 1), 5, 'pip', 'sailmaker').crew.at(-1), { id: 'sailmaker', level: 1 }); assert.equal(board([], [{ id: 'sailmaker', level: 3 }], 5, 'pip', 'sailmaker').crew.length, 1);
  const u = [{ id: 'firebird', from: 'parrot', also: 'signalFlares' }]; assert.equal(board(u, [], 5, 'pip', 'signalFlares').weapons.length, 1); assert.equal(board(u, [], 5, 'polly', null).weapons.length, 1); assert.equal(board(u, [], 5, 'pip', 'mortar').weapons.length, 2); assert.equal(board(u, [], 1, 'pip', 'mortar').weapons.length, 1);
});

test('KEEP-3 a keepsake from a newer game stays in the save, but is not shown, bought, taken along or put aboard', () => {
  const st = store({ doubloons: 500, bottle: { found: ['ghost', 'constructor', 'mortar'], paid: { ghost: 90 }, on: 'ghost' } }), b = loadSave(st, DATA);
  assert.equal(keepsakeOn(DATA, b), null); assert.deepEqual(keepsakesView(DATA, b).map(v => v.id), ['mortar']); assert.equal(changeCaptains(st, DATA, 'take', 'ghost').error, 'notOwned'); assert.equal(changeCaptains(st, DATA, 'buy', 'constructor').error, 'unknown');
  changeCaptains(st, DATA, 'buy', 'mortar'); const now = JSON.parse(st.getItem(DATA.save.key)).bottle; assert.deepEqual(now, { found: ['ghost', 'constructor', 'mortar'], paid: { ghost: 90, mortar: PRICE }, on: 'mortar' }); assert.equal(run({ keepsake: 'ghost' }).keepsake, null);
});

test('KEEP-2 a union can be stowed as either of its two, an evolved weapon only as the one it was', () => {
  const guns = [{ id: 'firebird', level: 1, from: 'parrot', also: 'signalFlares' }, { id: 'stormParrot', level: 1, from: 'mortar' }], sim = { weapons: guns, crew: [] };
  assert.deepEqual(stowable(DATA, sim, {}), ['parrot', 'signalFlares', 'mortar']);
  for (const id of ['parrot', 'signalFlares', 'mortar']) { const s = inPort(run()); s.weapons = structuredClone(guns); assert.ok(command(s, 'stow', id).ok, id); }
  for (const id of ['firebird', 'stormParrot']) { const s = inPort(run()); s.weapons = structuredClone(guns); assert.ok(command(s, 'stow', id).error, id); }
});

test("CAPN-4 KEEP-4 the captain's weapon goes before the keepsake, a ship's extra slot counts, and a test's own weapons stay as they are", () => {
  assert.deepEqual(boardExtras(DATA, [{ id: 'deckCannons', level: 1 }], [], 2, 'polly', 'mortar').weapons.map(w => w.id), ['deckCannons', 'parrot']);
  const hull = Object.keys(DATA.hulls).find(id => DATA.hulls[id].special?.weaponSlots); assert.ok(hull, 'a ship with an extra slot');
  const d = structuredClone(DATA), start = createRun(d, { hull, waves: false }).weapons.length; d.slots.weapons = start; assert.equal(createRun(d, { hull, captain: 'polly', waves: false }).weapons.length, start + 1);
  assert.deepEqual(run({ captain: 'polly', keepsake: 'mortar', weapons: [{ id: 'chainShot', level: 2 }] }).weapons.map(w => w.id), ['chainShot']);
});

test('CAPN-3 odd deeds are put right as a save loads', () => { assert.deepEqual(loadSave(store({ deeds: { legs: 'x', sunk: -3, gold: 12.9, later: 4 } }), DATA).deeds, { later: 4, sunk: 0, legs: 0, whirls: 0, gold: 12, level: 0, wins: 0 }); });
