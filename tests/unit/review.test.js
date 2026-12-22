// Jack's review follow-ups (2026-12-21): the save keeps every unreadable copy
// aside (capped), test runs never bank, blasts carry their weapon, and foe shots
// carry the kind of foe that fired them. META-6, RUN-8, GUN-6, GUN-8, FOE-12, BOSS-3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, command, spawnFoe, applyUpgrade, running, bossIndex, weaponKind, dmgIdsOf, EV } from '../../web/engine/sim.js';
import { loadSave, bankDoubloons, unreadableKeys } from '../../web/js/save.js';
import { finishRun, resultText, isTestRun, startWeapons } from '../../web/js/results.js';
import { run, ticks, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz;
const KEY = DATA.save.key;
function store(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), map: m };
}
const kept = st => unreadableKeys(DATA).map(k => st.getItem(k));

test('META-6 (Jack\'s review) a save that is JSON but not a save object (null, [], "x", true) is kept aside like an unreadable one', () => {
  for (const raw of ['null', '[]', '"x"', 'true', '[1,2]']) {
    const st = store({ [KEY]: raw });
    assert.equal(loadSave(st, DATA).doubloons, 0, raw);
    bankDoubloons(st, DATA, 3);
    assert.equal(st.getItem(unreadableKeys(DATA)[0]), raw, `${raw}: kept aside`);
    assert.equal(JSON.parse(st.getItem(KEY)).doubloons, 3);
  }
  // A bare number is an old (version 0) save: migrated, not kept aside.
  const old = store({ [KEY]: '9' });
  bankDoubloons(old, DATA, 1);
  assert.equal(JSON.parse(old.getItem(KEY)).doubloons, 10);
  assert.deepEqual(kept(old), kept(store()), 'nothing kept aside');
});

test('META-6 (Jack\'s review) every unreadable save is kept aside, numbered, up to save.unreadableKeep; past that the oldest goes', () => {
  const n = DATA.save.unreadableKeep;
  assert.ok(Number.isInteger(n) && n >= 2);
  const keys = unreadableKeys(DATA);
  assert.equal(keys.length, n);
  assert.equal(keys[0], `${KEY}.unreadable`, 'the first copy keeps the old name');
  assert.equal(new Set(keys).size, n);
  const st = store();
  for (let k = 1; k <= n + 2; k++) {
    st.setItem(KEY, `{bad ${k}`);
    bankDoubloons(st, DATA, 1);
    const want = [];
    for (let j = Math.max(1, k - n + 1); j <= k; j++) want.push(`{bad ${j}`);
    while (want.length < n) want.push(null);
    assert.deepEqual(kept(st), want, `after ${k} unreadable saves`);
  }
  // Never more than unreadableKeep copies in storage.
  assert.equal([...st.map.keys()].filter(k => k.startsWith(`${KEY}.unreadable`)).length, n);
  // A good save keeps nothing aside.
  const good = store({ [KEY]: JSON.stringify({ version: 1, doubloons: 4, ranks: {} }) });
  bankDoubloons(good, DATA, 1);
  assert.deepEqual(kept(good), Array(n).fill(null));
});

test('RUN-8 (Jack\'s review) test runs (?god=1, ?auto=1, ?leg=, ?target=) never bank, and the results say "test run, not banked"', () => {
  assert.equal(isTestRun({ leg: 1, auto: false, god: false, target: 0 }), false, 'a real run');
  assert.equal(isTestRun({ leg: 1, auto: false, god: false, target: 0, seed: 7, debug: true }), false, '?seed and ?debug still bank');
  for (const o of [{ god: true }, { auto: true }, { leg: 2 }, { leg: 3 }, { target: 400 }, { weapons: startWeapons('mortar', DATA) }, { weapons: startWeapons('nonsense', DATA) }]) {
    assert.equal(isTestRun({ leg: 1, auto: false, god: false, target: 0, ...o }), true, JSON.stringify(o));
  }
  const s = run(null, { seed: 4242 });
  s.goldEarned = 100;
  command(s, 'quit');
  assert.equal(s.mode, 'over');
  const st = store({ [KEY]: JSON.stringify({ version: 1, doubloons: 20, ranks: {} }) });
  const before = [...st.map.entries()];
  const t = finishRun(s, st, DATA, { bank: false });
  assert.equal(t.banked, false);
  assert.deepEqual([...st.map.entries()], before, 'storage untouched');
  assert.equal(t.save.doubloons, 20, 'the bank as it was');
  assert.ok(t.results.doubloons > 0);
  const words = resultText(DATA, t.results, t.save, t.banked).doubloons;
  assert.match(words, /test run, not banked/);
  assert.doesNotMatch(words, /\d+ banked/, 'no bank total for a test run');
  // A real run still banks (the default).
  const r = finishRun(s, st, DATA);
  assert.equal(r.banked, true);
  assert.equal(JSON.parse(st.getItem(KEY)).doubloons, 20 + r.results.doubloons);
  assert.match(resultText(DATA, r.results, r.save, r.banked).doubloons, new RegExp(`${20 + r.results.doubloons} banked`));
  assert.doesNotMatch(resultText(DATA, r.results, r.save, r.banked).doubloons, /test run/);
});

// A run with this weapon only (the Deck Cannons held back), on foes that sit still.
function withWeapon(id) {
  const s = run(d => { for (const k in d.foes) { d.foes[k].speedPxPerSec = 0; d.foes[k].hp = 1e9; } });
  s.guns.find(g => g.id === 'deckCannons').timer = 1e12;
  assert.deepEqual(applyUpgrade(s, { kind: 'newWeapon', id }), { ok: true });
  return s;
}
function blastsSeen(s, n) {
  const seen = [];
  for (let t = 0; t < n; t++) {
    s.ev.n = 0;
    step(s, IDLE);
    for (let i = 0; i < s.ev.n; i++) if (s.ev.type[i] === EV.BLAST) seen.push(s.ev.k[i]);
  }
  return seen;
}

test('GUN-6 GUN-8 (Jack\'s review) a blast event carries the weapon that set it off, so a Mortar blast is told from a keg blast', () => {
  const ids = dmgIdsOf(DATA);
  assert.equal(weaponKind(DATA, 'mortar'), 'mortar');
  assert.equal(weaponKind(DATA, 'powderKegs'), 'kegs');
  assert.equal(weaponKind(DATA, 'blackpowderWake'), 'kegs', 'an evolution keeps its base weapon\'s kind');
  assert.equal(weaponKind(DATA, 'thunderBattery'), 'cannons');
  const m = withWeapon('mortar');
  spawnFoe(m, 'crab', 60, 0);
  const mb = blastsSeen(m, Math.round(3 * HZ));
  assert.ok(mb.length >= 1, 'the mortar blasts');
  assert.ok(mb.every(k => weaponKind(DATA, ids[k]) === 'mortar' && ids[k] === 'mortar'), `mortar sources: ${mb}`);
  const k = withWeapon('powderKegs');
  const kb = blastsSeen(k, Math.round((DATA.weapons.powderKegs.fuseSec + 1) * HZ));
  assert.ok(kb.length >= 1, 'a keg blasts');
  assert.ok(kb.every(c => ids[c] === 'powderKegs'), `keg sources: ${kb}`);
});

test('FOE-12 BOSS-3 (Jack\'s review) each foe shot carries the kind of foe that fired it', () => {
  // A Pirate Sloop's ball.
  const s = run(d => { d.foes.sloop.speedPxPerSec = 0; });
  for (const g of s.guns) g.timer = 1e12;
  spawnFoe(s, 'sloop', 150, 0);
  ticks(s, DATA.foes.sloop.shotSec * HZ + 2);
  assert.equal(s.foeShots.n, 1);
  assert.equal(s.types[s.foeShots.kind[0]], 'sloop');
  // Fort Barnacle's volley.
  const b = run(d => { d.leg.durationSec = 1; d.run.legs = 1; });
  for (const g of b.guns) g.timer = 1e12;
  for (let k = 0; k < 100000 && running(b) && b.phase === 'waves'; k++) {
    step(b, b.mode === 'levelUp' ? { ...IDLE, cmd: 'skip' } : b.mode === 'chest' ? { ...IDLE, cmd: 'closeChest' } : IDLE);
  }
  b.ship.x = 0; b.ship.y = 0;
  const i = bossIndex(b);
  b.foes.x[i] = 0; b.foes.y[i] = -250;
  b.foeShots.n = 0;
  ticks(b, Math.round(DATA.boss.volleySec * HZ));
  assert.equal(b.foeShots.n, DATA.boss.volleyShots);
  for (let j = 0; j < b.foeShots.n; j++) assert.equal(b.types[b.foeShots.kind[j]], DATA.boss.id);
});

test('?weapon= starts a (test) run with the weapons and levels asked for; unknown names, repeats and any past the slots are left out', () => {
  const W = DATA.weapons;
  assert.deepEqual(startWeapons('chainShot:8', DATA), [{ id: 'chainShot', level: 8 }]);
  assert.deepEqual(startWeapons('swivelGun:3, mortar,swivelGun:5', DATA), [{ id: 'swivelGun', level: 3 }, { id: 'mortar', level: 1 }]);
  assert.deepEqual(startWeapons('mortar:99,grapeshot:-2,parrot:x', DATA).map(w => w.level), [W.maxLevel, 1, 1]);
  assert.deepEqual(startWeapons('maxLevel,constructor,,laser:2', DATA), []);
  assert.equal(startWeapons(Object.keys(W).join(), DATA).length, DATA.slots.weapons);
  // An evolution's name starts with it already evolved; it and its base weapon count as one.
  assert.deepEqual(startWeapons('stormParrot,thunderBattery:3,parrot:8,mortar', DATA), [{ id: 'stormParrot', from: 'parrot' }, { id: 'thunderBattery', from: 'deckCannons' }, { id: 'mortar', level: 1 }]);
  assert.deepEqual(startWeapons('parrot:2,stormParrot', DATA), [{ id: 'parrot', level: 2 }]);
  const all = run(null, { weapons: startWeapons(DATA.evo.recipes.map(r => r.becomes).join(), DATA) });
  assert.deepEqual(all.weapons, DATA.evo.recipes.slice(0, DATA.slots.weapons).map(r => ({ id: r.becomes, from: r.weapon })));
  assert.deepEqual(all.guns.map(g => g.id), all.weapons.map(w => w.id));
  const s = run(null, { weapons: startWeapons('chainShot:8,grapeshot', DATA) });
  assert.deepEqual(s.guns.map(g => [g.id, g.level]), [['chainShot', 8], ['grapeshot', 1]]);
  assert.deepEqual(run(null, { weapons: [] }).weapons, [{ id: DATA.run.startWeapon, level: 1 }], 'nothing usable: the normal start');
});
