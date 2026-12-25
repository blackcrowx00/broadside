// Upgrade tiers (RAR rules) and cursed items (CURSE rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { createRun, step, command, applyUpgrade, drawItems, upgradePool, recomputeStats, offerInfo, shopPrice, hitShip } from '../../web/engine/sim.js';
import { withTier, runSec, curseIds, maybeCurse } from '../../web/engine/rarity.js';
import { cardText, tierText, curseList } from '../../web/js/picker.js';

const R = DATA.rarity, C = DATA.curses, HZ = DATA.sim.tickHz, near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m || ''} ${a} is not ${b}`);
const run = (o = {}) => createRun(DATA, { seed: 5, hull: 'sloop', waves: false, noBounty: true, noWild: true, ...o });
const at = (s, sec) => { s.legTick = Math.round(sec * HZ); return s; };
const gun = (s, id) => s.guns.find(g => g.id === id);

test('RAR-1 RAR-2 tiers open by time, by their weights, all from the rarity stream', () => {
  const item = { kind: 'weaponLevel', id: 'mortar', level: 2 };
  for (const [sec, top] of [[0, 0], [119, 0], [120, 1], [299, 1], [300, 2], [200, 1]]) {
    const s = at(run(), sec), seen = new Set(); for (let k = 0; k < 600; k++) seen.add(withTier(s, item, s.rng.rarity).tier || 0);
    assert.equal(Math.max(...seen), top, `${sec} s`);
  }
  const s = at(run({ leg: 3 }), 0), n = [0, 0, 0, 0]; assert.equal(runSec(s), DATA.leg.durationSec[0] + DATA.leg.durationSec[1], 'the legs before count');
  const other = { loot: s.rng.loot.s, sea: s.rng.sea.s }, N = 20000;
  for (let k = 0; k < N; k++) n[withTier(s, item, s.rng.rarity).tier || 0]++;
  R.weights.forEach((w, t) => assert.ok(Math.abs(n[t] / N - w / 100) < 0.015, `${R.names[t]}: ${n[t]}`));
  assert.deepEqual({ loot: s.rng.loot.s, sea: s.rng.sea.s }, other);
  assert.equal(R.weights.reduce((a, b) => a + b), 100);
});

test('RAR-3 a chest is Brass at least, from the first second', () => {
  const s = run(), n = [0, 0, 0, 0]; for (let k = 0; k < 4000; k++) n[withTier(s, { kind: 'newWeapon', id: 'mortar', level: 1 }, s.rng.rarity, true).tier || 0]++;
  assert.equal(n[0], 0); assert.ok(n[1] > n[2] && n[2] > n[3] && n[3] > 0, String(n));
});

test('RAR-4 a weapon\'s tiers add up on all its damage, and an evolution keeps them', () => {
  const s = run({ weapons: [{ id: 'deckCannons', level: 1 }] }), plain = run({ weapons: [{ id: 'deckCannons', level: 3 }] });
  applyUpgrade(s, { kind: 'weaponLevel', id: 'deckCannons', level: 2, tier: 3 }); applyUpgrade(s, { kind: 'weaponLevel', id: 'deckCannons', level: 3, tier: 1 });
  assert.equal(s.weapons[0].level, 3); near(gun(s, 'deckCannons').damage, gun(plain, 'deckCannons').damage * (1 + (R.damagePct[3] + R.damagePct[1]) / 100));
  assert.equal(gun(s, 'deckCannons').shots, gun(plain, 'deckCannons').shots, 'nothing but damage');
  recomputeStats(s); recomputeStats(s); near(gun(s, 'deckCannons').damage, gun(plain, 'deckCannons').damage * (1 + (R.damagePct[3] + R.damagePct[1]) / 100), 'counted once however often');
  // The evolution, through a real chest.
  const e = run({ leg: 2, weapons: [{ id: 'deckCannons', level: 8 }], crew: [{ id: 'masterGunner', level: 1 }] }), p = run({ leg: 2, weapons: [{ id: 'deckCannons', level: 8 }], crew: [{ id: 'masterGunner', level: 1 }] });
  e.weapons[0].fine = 10;
  for (const t of [e, p]) { const c = t.chests; c.x[c.n] = 0; c.y[c.n] = 0; c.pull[c.n] = 1; c.n++; step(t, { mx: 0, my: 0 }); assert.equal(t.reveals[0].kind, 'evolution'); }
  near(e.guns[0].damage, p.guns[0].damage * 1.1); assert.equal(e.weapons[0].fine, 10);
});

test('RAR-5 RAR-7 a crew tier gives part of a level more, no level; Lucky Doubloon has none', () => {
  const s = run(); applyUpgrade(s, { kind: 'newCrew', id: 'masterGunner', level: 1, tier: 2 });
  assert.equal(s.crew[0].level, 1); near(s.stats.damageMult, 1 + DATA.crew.masterGunner.damagePct * (1 + R.crewShare[2]) / 100);
  s.ship.hull = 10; const before = s.ship.maxHull; applyUpgrade(s, { kind: 'newCrew', id: 'shipsCook', level: 1, tier: 3 });
  near(s.ship.maxHull, before + 30); near(s.ship.hull, 40, 'and it repairs as much');
  const l = at(run({ leg: 3 }), 100); for (let k = 0; k < 200; k++) assert.equal(withTier(l, { kind: 'newCrew', id: 'luckyDoubloon', level: 1 }, l.rng.rarity, true).tier, undefined);
});

test('RAR-6 the Shipwright charges by tier, and a locked offer keeps its tier', () => {
  const s = run({ leg: 1 }); s.toPort = true; s.mode = 'levelUp'; s.pendingLevels = 1; s.picker = { id: 1, cards: [] }; command(s, 'skip');
  assert.equal(s.mode, 'port'); const item = { kind: 'weaponLevel', id: 'deckCannons', level: 2 }, base = shopPrice(s, item);
  assert.deepEqual([1, 2, 3].map(tier => shopPrice(s, { ...item, tier })), R.priceMult.slice(1).map(m => Math.floor(DATA.shop.price.weaponLevel * DATA.shop.portPriceMult[0] * m))); assert.ok(base > 0);
  s.shop.offers[0] = { ...item, tier: 2 }; assert.equal(offerInfo(s, 0).item.tier, 2);
  command(s, 'lock', 0); command(s, 'castOff'); s.toPort = true; s.mode = 'levelUp'; s.pendingLevels = 1; s.picker = { id: 2, cards: [] }; command(s, 'skip');
  assert.deepEqual([s.shop.offers[0].id, s.shop.offers[0].tier], ['deckCannons', 2]);
  s.ship.gold = 999; assert.ok(command(s, 'buy', 0).ok); assert.equal(s.weapons[0].fine, R.damagePct[2]);
});

test('RAR-8 CURSE-2 every tier has its word, and a card says what its tier adds', () => {
  assert.deepEqual([undefined, 1, 2, 3].map(tier => tierText(DATA, { kind: 'newWeapon', id: 'mortar', tier })), ['Rope', 'Brass', 'Silver', 'Gold']);
  assert.equal(tierText(DATA, { kind: 'patchHull' }), ''); assert.equal(tierText(DATA, { kind: 'cursed', id: 'lastPlank' }), 'Cursed');
  assert.match(cardText(DATA, { kind: 'weaponLevel', id: 'deckCannons', level: 3, tier: 2 }).body, /\+3 damage, \+4% damage/);
  assert.match(cardText(DATA, { kind: 'newCrew', id: 'masterGunner', level: 1, tier: 1 }).body, /11% damage/);
  for (const id of Object.keys(C.items)) { const t = cardText(DATA, { kind: 'cursed', id }); assert.match(t.body, /^.+\. But .+\.$/, id); assert.ok(!/undefined|NaN/.test(t.body)); }
});

test('CURSE-1 CURSE-3 CURSE-4 a cursed card comes about one level-up in ten, after two minutes, at most two aboard and one that bends a rule', () => {
  const early = at(run(), 119), cards = () => [{ a: 1 }, { a: 2 }, { a: 3 }];
  for (let k = 0; k < 300; k++) { const c = cards(); maybeCurse(early, c); assert.deepEqual(c, cards()); }
  const s = at(run(), 120), seen = {}; let n = 0;
  for (let k = 0; k < 20000; k++) { const c = cards(); maybeCurse(s, c); assert.deepEqual(c.slice(0, 2), cards().slice(0, 2)); if (c[2].kind === 'cursed') { n++; seen[c[2].id] = 1; } }
  assert.ok(Math.abs(n / 20000 - C.chancePct / 100) < 0.01, String(n)); assert.equal(Object.keys(seen).length, 6);
  const take = id => applyUpgrade(s, { kind: 'cursed', id });
  assert.ok(take('lastPlank').ok); assert.ok(!curseIds(s).some(id => C.items[id].rule), 'one bent rule'); assert.ok(take('crackedGlass').error); assert.ok(take('lastPlank').error);
  assert.ok(take('widowsPowder').ok); assert.deepEqual(curseIds(s), []); assert.ok(take('bloodySails').error);
  assert.equal(s.weapons.length + s.crew.length, 1, 'no slot'); assert.equal(curseList(DATA, s.curses).length, 2);
  const b = at(run(), 120); b.banished.push('bloodySails'); assert.ok(!curseIds(b).includes('bloodySails'), 'LVL-9: banished');
});

test('CURSE-2 CURSE-5 what each gives and costs, and the least hull', () => {
  const plain = run(), has = (...curses) => run({ curses });
  near(has('widowsPowder').stats.damageMult, 1.3); assert.equal(has('widowsPowder').ship.maxHull, plain.ship.maxHull - 30);
  near(has('bloodySails').stats.speedPxPerSec, plain.stats.speedPxPerSec * 1.25); near(has('bloodySails').stats.hitMult, 1.2);
  assert.deepEqual([has('misersPurse').stats.goldPct, has('misersPurse').stats.xpPct], [60, -15]);
  const weak = structuredClone(DATA); weak.curses.items.widowsPowder.maxHull = -500; assert.equal(createRun(weak, { curses: ['widowsPowder'] }).ship.maxHull, C.minHull);
});

test('CURSE-6 the Cracked Hourglass: faster guns, and nothing mends by itself', () => {
  const s = run({ curses: ['crackedGlass'], crew: [{ id: 'carpenter', level: 5 }, { id: 'salvager', level: 5 }] });
  near(s.stats.cooldownMult, 0.8); assert.deepEqual([s.stats.hullRegenPerSec, s.stats.hullPerSink], [0, 0]);
  s.ship.hull = 10; for (let k = 0; k < 60; k++) step(s, { mx: 0, my: 0 }); assert.equal(s.ship.hull, 10);
  applyUpgrade(s, { kind: 'patchHull' }); assert.equal(s.ship.hull, 30, 'a repair still works');
});

test('CURSE-7 the Siren\'s Lantern: gems and coins from anywhere, packs do nothing, chests as ever', () => {
  const put = (s, name, x) => { const p = s[name]; p.x[p.n] = x; p.y[p.n] = 0; p.val && (p.val[p.n] = 1); p.pull[p.n] = 0; p.n++; };
  for (const curses of [[], ['sirensLantern']]) {
    const s = run({ curses }); s.ship.hull = 10; put(s, 'gems', 400); put(s, 'coins', -400); put(s, 'packs', 10);
    for (let k = 0; k < 3 * HZ; k++) step(s, { mx: 0, my: 0 });
    assert.deepEqual([s.gems.n, s.coins.n], curses.length ? [0, 0] : [1, 1]); assert.equal(s.packs.n, 0); assert.equal(s.ship.hull > 10, !curses.length);
  }
});

test('CURSE-8 the Last Plank: back with part of the hull, once, safe for two seconds, and never spent in a whirlpool', () => {
  const s = run({ curses: ['lastPlank'] }); s.ship.hull = 0; step(s, { mx: 0, my: 0 });
  assert.equal(s.mode, 'sea'); near(s.ship.hull, s.ship.maxHull * C.items.lastPlank.lastPlank); hitShip(s, 50, 0, 0); near(s.ship.hull, s.ship.maxHull * C.items.lastPlank.lastPlank, 'safe');
  s.tick = s.safeUntil + 1; s.ship.hull = 0; step(s, { mx: 0, my: 0 }); assert.deepEqual([s.mode, s.ending], ['over', 'sunk'], 'only once');
  const w = run({ curses: ['lastPlank'], whirlSec: 1, waves: true }); for (let k = 0; k < 20 * HZ && !w.arena; k++) { if (w.whirl && w.whirl.open) { w.ship.x = w.whirl.x; w.ship.y = w.whirl.y; } step(w, { mx: 0, my: 0 }); }
  assert.ok(w.arena, 'in the arena'); w.ship.hull = 0; step(w, { mx: 0, my: 0 }); assert.equal(w.plankUsed, false);
});

test('LVL-3 RAR-1 the pool and what is drawn stay as they were: only a tier is added', () => {
  const s = at(run({ leg: 3 }), 100), names = upgradePool(s).map(p => `${p.item.kind}:${p.item.id}`), d = drawItems(s, 3);
  assert.equal(new Set(d.map(i => i.id)).size, 3); for (const i of d) assert.ok(names.includes(`${i.kind}:${i.id}`));
});

test('CURSE-8 BOSS-6 the storm in the last fight can\'t hurt it in those two seconds either', () => {
  const s = run({ curses: ['lastPlank'], leg: DATA.run.legs, bossAge: DATA.boss.squallAfterSec + 90, waves: true });
  const idle = () => { s.foes.n = Math.min(s.foes.n, 1); s.ship.safe = 1; step(s, { mx: 0, my: 0 }); };
  s.ship.hull = 0; idle(); const back = s.ship.hull, end = s.safeUntil; assert.ok(s.plankUsed && s.boss);
  while (s.tick < end - 1) { idle(); near(s.ship.hull, back, `tick ${s.tick}`); }
  idle(); idle(); assert.ok(s.ship.hull < back, 'and then it does');
});

// A level-up, a shop, a reroll and a chest through the real commands, after `sec` seconds.
const levelUp = s => { s.mode = 'sea'; s.pendingLevels = 1; step(s, { mx: 0, my: 0 }); assert.equal(s.mode, 'levelUp'); return s.picker.cards; };
const bare = x => { const { tier, ...rest } = x; return rest; };

test('RAR-2 DET-4 CURSE-1 real level-ups, rerolls, shops and chests draw their tiers and cursed items from the rarity stream alone', () => {
  const plain = structuredClone(DATA); plain.rarity.weights = [100, 0, 0, 0]; plain.curses.fromSec = 1e9; const full = structuredClone(DATA); full.curses.chancePct = 50;
  for (const d of [plain, full]) d.chest.prizeWeights = { 1: 100 }; // CHEST-6: how many a chest holds is drawn from the rarity stream too (hauls.test.js)
  let tiers = 0, cursed = 0;
  for (let seed = 1; seed <= 25; seed++) {
    const [a, b] = [plain, full].map(d => { const s = at(createRun(d, { seed, leg: 3, waves: false, noBounty: true, noWild: true }), 60); s.rerolls = 2; return s; }), start = b.rng.rarity.s;
    const same = (x, y) => y.forEach((c, k) => { if (c.tier) tiers++; if (c.kind === 'cursed') cursed++; else assert.deepEqual(bare(c), bare(x[k]), `seed ${seed}`); });
    same(levelUp(a), levelUp(b)); for (const s of [a, b]) command(s, 'reroll'); same(a.picker.cards, b.picker.cards); for (const s of [a, b]) command(s, 'skip');
    for (const s of [a, b]) { const c = s.chests; c.x[c.n] = 0; c.y[c.n] = 0; c.pull[c.n] = 1; c.n++; step(s, { mx: 0, my: 0 }); assert.equal(s.mode, 'chest'); }
    same([a.reveals[0].item], [b.reveals[0].item]); for (const s of [a, b]) { command(s, 'closeChest'); s.leg = 1; s.toPort = true; levelUp(s); command(s, 'skip'); assert.equal(s.mode, 'port'); }
    same(a.shop.offers, b.shop.offers); for (const s of [a, b]) { s.ship.gold = 99; assert.ok(command(s, 'shopReroll').ok); } same(a.shop.offers, b.shop.offers);
    for (const name of Object.keys(a.rng)) if (name !== 'rarity') assert.equal(b.rng[name].s, a.rng[name].s, `seed ${seed}: ${name}`);
    assert.notEqual(b.rng.rarity.s, start);
  }
  assert.ok(tiers > 50 && cursed > 10, `${tiers} ${cursed}`);
});

test('RAR-2 TAV-7 the Wheel\'s Free Upgrade draws its tiers from the tavern stream, not the rarity stream', () => {
  const s = at(run({ leg: 1 }), 0); s.toPort = true; levelUp(s); command(s, 'skip'); s.leg = 3; s.legTick = 100 * HZ; let won = 0;
  for (let k = 0; k < 200 && won < 5; k++) { s.ship.gold = 500; s.tavern.plays = s.tavern.spins = 0; const rare = s.rng.rarity.s; command(s, 'wheelSpin'); if (s.tavern.picker) { won++; assert.ok(s.tavern.picker.cards.length === 3); s.tavern.picker = null; } assert.equal(s.rng.rarity.s, rare); }
  assert.equal(won, 5);
});

test('CURSE-1 CURSE-3 a real level-up and its reroll offer one as the last card; picking it puts it aboard; with two aboard none comes', () => {
  const d = structuredClone(DATA); d.curses.chancePct = 100; const s = at(createRun(d, { seed: 5, waves: false, noBounty: true, noWild: true }), 119); s.rerolls = 9;
  assert.ok(levelUp(s).every(c => c.kind !== 'cursed'), 'not before two minutes'); command(s, 'skip'); at(s, 121);
  for (let n = 1; n <= C.max; n++) {
    assert.deepEqual(levelUp(s).map(c => c.kind === 'cursed'), [false, false, true]); command(s, 'reroll'); assert.deepEqual(s.picker.cards.map(c => c.kind === 'cursed'), [false, false, true]);
    const id = s.picker.cards[2].id; assert.ok(command(s, 'pick', 2).ok); assert.equal(s.curses.length, n); assert.equal(s.curses.at(-1), id);
  }
  for (let k = 0; k < 5; k++) { assert.ok(levelUp(s).every(c => c.kind !== 'cursed')); command(s, 'skip'); }
});
