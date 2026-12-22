// EVO-8 to EVO-14: Storm Parrot, Tide-Taker Line, Mast Breaker, Ram Battery,
// Boarding Party, Scrap Storm and Starfall (and EVO-1 to EVO-4, EVO-7 for their recipes).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA } from '../../web/data/index.js';
import { step, command, spawnFoe, dropGem, dropCoin, dropChest, weaponStats, applyUpgrade, upgradePool, results, isDiving, EV } from '../../web/engine/sim.js';
import { chestText } from '../../web/js/chest.js';
import { iconFor } from '../../web/js/icons.js';
import * as ICONS from '../../web/art/sprites/icons.js';
import { run, ticks, foeIndex, countEvents, near, sailToPort, IDLE } from './helpers.js';

const HZ = DATA.sim.tickHz, F = DATA.foes, E = DATA.evo, DEG = Math.PI / 180, BOSS = DATA.boss.id;
const BIG = 1e6, T = sec => Math.round(sec * HZ);
const NEW = E.recipes.slice(2), BASE = Object.fromEntries(E.recipes.map(r => [r.becomes, r.weapon]));
const L8 = id => weaponStats(DATA, BASE[id], DATA.weapons.maxLevel);
const still = d => { for (const k in d.foes) { d.foes[k].speedPxPerSec = 0; d.foes[k].hp = BIG; } d.foes.squid.jetSpeedPxPerSec = d.foes.squid.driftSpeedPxPerSec = 0; d.boss.speedPxPerSec = 0; d.boss.volleySec = 1e9; d.xp.first = 1e9; };
const calm = d => { still(d); d.crowd.strength = 0; };
// A run that starts with one evolved weapon and nothing else.
const evolved = (id, patch = calm, opts = {}) => run(patch, { weapons: [{ id, from: BASE[id] }], ...opts });
const hold = s => { for (const g of s.guns) g.timer = 1e12; };
const at = (s, uid) => foeIndex(s, uid);
const lost = (s, uid, hp = BIG) => hp - s.foes.hp[at(s, uid)];
const setHp = (s, uid, hp) => { s.foes.hp[at(s, uid)] = hp; };
const put = (s, type, x, y, hp) => { const u = spawnFoe(s, type, x, y); if (hp) setHp(s, u, hp); return u; };
const dive = (s, uid) => { s.foes.timer[at(s, uid)] = F.mermaid.diveEverySec; }; // under water from the next tick
const hooked = (s, uid) => s.foes.pull[at(s, uid)] > 0;
const storm = s => { s.legTick = T(DATA.leg.durationSec) - 1; step(s, IDLE); assert.equal(s.phase, 'storm'); };
const maxed = (s, id) => {
  if (!s.weapons.some(w => w.id === id)) assert.deepEqual(applyUpgrade(s, { kind: 'newWeapon', id }), { ok: true });
  while (s.weapons.find(w => w.id === id).level < DATA.weapons.maxLevel) applyUpgrade(s, { kind: 'weaponLevel', id });
};
const openChest = s => { dropChest(s, s.ship.x, s.ship.y); step(s, IDLE); };

// --- The recipes --------------------------------------------------------------

test('EVO-1 EVO-2 EVO-3 EVO-7 EVO-8 EVO-9 EVO-10 EVO-11 EVO-12 EVO-13 EVO-14 each new recipe is marked known with both halves aboard, and a leg-2 chest evolves it in its slot', () => {
  assert.deepEqual(NEW.map(r => [r.weapon, r.crew, r.becomes]), [
    ['parrot', 'lookout', 'stormParrot'], ['harpoonLine', 'sailmaker', 'tideTakerLine'], ['chainShot', 'spyglass', 'mastBreaker'],
    ['swivelGun', 'ironFigurehead', 'ramBattery'], ['boardingCrew', 'shipsCook', 'boardingParty'], ['grapeshot', 'salvager', 'scrapStorm'], ['signalFlares', 'luckyDoubloon', 'starfall']]);
  for (const r of NEW) {
    const s = run(calm, { leg: 2 });
    applyUpgrade(s, { kind: 'newWeapon', id: r.weapon });
    assert.deepEqual(s.known, [], `${r.becomes}: half a recipe`);
    applyUpgrade(s, { kind: 'newCrew', id: r.crew });
    assert.deepEqual(s.known, [r.becomes], 'both halves at level 1');
    applyUpgrade(s, { kind: 'newWeapon', id: 'mortar' });
    maxed(s, r.weapon);
    openChest(s);
    assert.deepEqual(s.reveals, [{ id: 1, kind: 'evolution', from: r.weapon, crew: r.crew, becomes: r.becomes }]);
    assert.deepEqual(s.weapons, [{ id: 'deckCannons', level: 1 }, { id: r.becomes, from: r.weapon }, { id: 'mortar', level: 1 }]);
    assert.deepEqual(s.known, [r.becomes]);
    assert.ok(!upgradePool(s).some(p => [r.weapon, r.becomes].includes(p.item.id)), 'never offered again');
    // Not on leg 1.
    const one = run(calm, { crew: [{ id: r.crew, level: 1 }], weapons: [{ id: r.weapon, level: 8 }] });
    openChest(one);
    assert.equal(one.weapons[0].id, r.weapon);
  }
});

test('EVO-4 with every recipe ready, chests evolve them one at a time in data order: the two old ones first', () => {
  const s = run(d => { calm(d); d.slots.weapons = d.slots.crew = 99; }, { leg: 2 });
  for (const r of [...E.recipes].reverse()) { maxed(s, r.weapon); applyUpgrade(s, { kind: 'newCrew', id: r.crew }); }
  const seen = [];
  for (let k = 0; k < E.recipes.length; k++) { openChest(s); seen.push(s.reveals[0].becomes); command(s, 'closeChest'); }
  assert.deepEqual(seen, ['thunderBattery', 'blackpowderWake', 'stormParrot', 'tideTakerLine', 'mastBreaker', 'ramBattery', 'boardingParty', 'scrapStorm', 'starfall']);
});

test('EVO-8 to EVO-14 (EVO-3) level-8 stats of the base weapon, plus only the evolution\'s own change; the Spyglass still counts (CREW-6)', () => {
  const change = {
    stormParrot: { boltSec: 2, boltDamage: 70, gatherSec: 45 },
    tideTakerLine: { hooks: 4, whipDamage: 40, whipPx: 28 },
    mastBreaker: { shotRadiusPx: 12, slowPct: 100, slowSec: 1 },
    ramBattery: { ramDamage: 40, ramShots: 8, ramSpreadDeg: 120, ramEverySec: 0.5 },
    boardingParty: { boarders: 6, aboardSec: 0, stay: 1 },
    scrapStorm: { cones: 3 },
    starfall: { flares: L8('starfall').flares + E.starfall.extraFlares, aimed: 1, starDamage: E.starfall.starDamage, burnSec: E.starfall.burnSec },
  };
  for (const r of NEW) {
    const g = evolved(r.becomes).guns[0], want = { ...L8(r.becomes), ...change[r.becomes] };
    for (const k in want) assert.deepEqual(g[k], want[k], `${r.becomes}.${k}`);
    const far = evolved(r.becomes, calm, { crew: [{ id: 'spyglass', level: 5 }] }).guns[0];
    for (const k of ['rangePx', 'shotSpeedPxPerSec', 'leapPx']) if (g[k]) assert.ok(near(far[k], g[k] * 1.4), `${r.becomes}.${k}`);
  }
});

test('EVO-8 to EVO-14 the pools hold everything an evolved ship can have out at the shortest cooldown', () => {
  const min = DATA.stats.minCooldownMult, gun = id => evolved(id).guns[0], out = (n, life, cd) => n * Math.ceil(life / (cd * min));
  const h = gun('tideTakerLine'), f = gun('starfall');
  assert.ok(out(h.hooks, h.pullSec + 1 / HZ, h.cooldownSec) <= DATA.limits.harpoons);
  assert.ok(gun('boardingParty').boarders <= DATA.limits.boarders);
  assert.ok(out(f.flares, f.flightSec + f.burnSec, f.cooldownSec) <= DATA.limits.flares);
});

test('EVO-8 to EVO-14 (GUN-11) no random draws, and the results credit the evolved weapon under its own name', () => {
  for (const r of NEW) {
    const s = evolved(r.becomes, calm, { god: true });
    for (let k = 0; k < 40; k++) spawnFoe(s, k % 3 ? 'raider' : 'whale', Math.cos(k) * (10 + 3 * k), Math.sin(k) * (10 + 3 * k));
    const before = JSON.stringify(s.rng);
    ticks(s, T(8));
    assert.equal(JSON.stringify(s.rng), before, r.becomes);
    const [d, ...rest] = results(s).damage;
    assert.deepEqual([d.id, d.name, rest.length, d.total > 0], [r.becomes, E[r.becomes].name, 0, true]);
  }
});

test('EVO-8 to EVO-14 damage is × the damage multiplier (CREW-2)', () => {
  // The part each evolution adds, with the multiplier at 2.
  const s = evolved('stormParrot'); s.stats.damageMult = 2;
  const a = put(s, 'raider', 100, 0); step(s, IDLE);
  assert.equal(lost(s, a), 140);
  const t = evolved('tideTakerLine'); t.stats.damageMult = 2;
  const b = put(t, 'whale', 30, 0); step(t, IDLE); // too close to drag: hook and whip at once
  assert.equal(lost(t, b), 2 * (60 + 40));
  const u = evolved('ramBattery', calm, { god: true }); u.stats.damageMult = 2;
  const c = put(u, 'raider', -10, 0); u.guns[0].ramWait = 9; step(u, IDLE);
  assert.equal(lost(u, c), 80);
  const v = evolved('starfall'); v.stats.damageMult = 2;
  const e = put(v, 'raider', 100, 0); step(v, IDLE); hold(v); v.stats.damageMult = 50; ticks(v, T(0.5));
  assert.equal(lost(v, e), 2 * (E.starfall.starDamage + v.guns[0].damage), 'fixed when it was fired');
});

test('CHEST-3 EVO-8 to EVO-14 every evolution has its icon, its name and plain words from the data on the chest screen', () => {
  for (const r of NEW) {
    const reveal = { id: 1, kind: 'evolution', from: r.weapon, crew: r.crew, becomes: r.becomes };
    assert.ok(ICONS[r.becomes] && iconFor(reveal) === r.becomes, r.becomes);
    const t = chestText(DATA, reveal);
    assert.deepEqual([t.title, t.tag], [E[r.becomes].name, 'Evolution!']);
    assert.ok(t.body.startsWith(`${DATA.weapons[r.weapon].name} + ${DATA.crew[r.crew].name}: `), t.body);
    assert.doesNotMatch(t.body, /undefined|NaN|new weapon|Px|Sec/, t.body);
    assert.ok(t.body.length < 150, t.body);
  }
  const say = id => chestText(DATA, { kind: 'evolution', becomes: id, from: BASE[id], crew: 'x' }).body;
  assert.match(say('stormParrot'), /every 2 s.*every 45 s/);
  assert.match(say('tideTakerLine'), /\+1 hook,.*whip/);
  assert.match(say('mastBreaker'), /stop dead for 1 s/);
  assert.match(say('ramBattery'), /40 damage.*fan of 8 balls/);
  assert.match(say('boardingParty'), /\+2 boarders/);
  assert.match(say('scrapStorm'), /3 ways/);
  assert.match(say('starfall'), new RegExp(`\\+${E.starfall.extraFlares} flare`));
});

// --- Storm Parrot -----------------------------------------------------------------

const boltsAt = (s, n, input = IDLE) => { const out = []; for (let k = 1; k <= n; k++) { s.ev.n = 0; step(s, input); if (countEvents(s, EV.BOLT)) out.push(k); } return out; };

test('EVO-8 lightning strikes the toughest targetable foe inside the reference view every boltSec, whatever its distance', () => {
  const s = evolved('stormParrot');
  const hw = DATA.view.refW / 2, hh = DATA.view.refH / 2;
  const out1 = put(s, 'raider', hw + 1, 0, 9000), out2 = put(s, 'raider', 0, -hh - 1, 9000);
  const tough = put(s, 'raider', hw - 1, hh - 1, 5000), nearBy = put(s, 'raider', 70, 0, 4000);
  assert.deepEqual(boltsAt(s, 1 + 3 * T(2)), [1, 121, 241, 361]);
  assert.deepEqual([lost(s, out1, 9000), lost(s, out2, 9000)], [0, 0]);
  assert.deepEqual([lost(s, tough, 5000), lost(s, nearBy, 4000)], [280, 0], 'the toughest, far as it is');
  // Ties: the nearer, then the lower id. The boss counts by its hit points.
  const t = evolved('stormParrot');
  const c = put(t, 'raider', 0, 70), b = put(t, 'raider', 70, 0), a = put(t, 'raider', 80, 0);
  step(t, IDLE);
  assert.deepEqual([lost(t, a), lost(t, b), lost(t, c)], [0, 0, 70]);
  const boss = put(t, BOSS, 120, 0, 2 * BIG);
  ticks(t, 120);
  assert.equal(lost(t, boss, 2 * BIG), 70);
});

test('EVO-8 the bolt waits, ready, when nothing is in view or only a diving mermaid is, and strikes the tick a foe is there', () => {
  const s = evolved('stormParrot', d => { calm(d); d.foes.mermaid.diveSec = 1; });
  const m = put(s, 'mermaid', 100, 0);
  dive(s, m);
  assert.deepEqual(boltsAt(s, T(1)), []);
  assert.ok(isDiving(s, at(s, m)) && s.guns[0].timer === 0);
  assert.deepEqual(boltsAt(s, 5), [1], 'the tick she comes up');
  const t = evolved('stormParrot');
  const far = put(t, 'raider', DATA.view.refW, 0);
  assert.deepEqual(boltsAt(t, 500), []);
  t.foes.x[at(t, far)] = 100;
  assert.deepEqual(boltsAt(t, 130), [1, 121], 'then every boltSec from that strike');
});

test('EVO-8 the bolt lands after the parrots\' own hits: a foe they sink that tick is not struck', () => {
  const s = evolved('stormParrot');
  s.guns[0].timer = 1; step(s, IDLE); // where the birds are
  s.guns[0].timer = 0;
  s.guns[0].orbitDegPerSec = 0;
  const pecked = put(s, 'raider', s.parrots.x[0], s.parrots.y[0], 15), other = put(s, 'raider', -150, 60, 10);
  step(s, IDLE);
  assert.equal(at(s, pecked), -1);
  assert.equal(at(s, other), -1, 'the bolt took the only foe left, though the other began tougher');
});

test('EVO-8 every gatherSec from when it evolves, every gem on the sea flies to the ship; coins and packs stay; Powder Monkey changes neither clock', () => {
  const s = run(calm, { leg: 2, weapons: [{ id: 'parrot', level: 8 }], crew: [{ id: 'lookout', level: 1 }, { id: 'powderMonkey', level: 5 }] });
  ticks(s, 100);
  openChest(s);
  assert.equal(s.weapons[0].id, 'stormParrot');
  command(s, 'closeChest');
  assert.ok(s.stats.cooldownMult < 1);
  const foe = put(s, 'whale', 170, 70);
  for (let k = 0; k < 5; k++) dropGem(s, 300 + k * 200, -400, 1);
  dropCoin(s, 300, 0, 1);
  const bolts = boltsAt(s, T(45) - 1);
  assert.deepEqual(bolts.slice(0, 3), [1, 121, 241], 'every 2 s, not faster');
  assert.equal(Array.from(s.gems.pull.subarray(0, 5)).join(''), '00000', 'one tick short of 45 s');
  step(s, IDLE);
  assert.equal(Array.from(s.gems.pull.subarray(0, 5)).join(''), '11111');
  assert.equal(s.coins.pull[0], 0);
  const xp = s.ship.xp;
  ticks(s, T(6));
  assert.deepEqual([s.gems.n, s.ship.xp - xp, s.coins.n], [0, 5, 1]);
  // A gem dropped after it waits for the next one, 45 s on.
  dropGem(s, 500, 0, 1);
  ticks(s, T(45) - T(6) - 1);
  assert.equal(s.gems.pull[0], 0);
  step(s, IDLE);
  assert.equal(s.gems.pull[0], 1);
  assert.ok(at(s, foe) >= 0);
});

test('EVO-8 both clocks stop in a picker or port (play ticks only) and carry on through a level change of anything else', () => {
  const s = evolved('stormParrot');
  put(s, 'whale', 100, 0);
  ticks(s, 50);
  const { timer, gatherIn } = s.guns[0];
  s.mode = 'levelUp'; ticks(s, 30); s.mode = 'sea';
  applyUpgrade(s, { kind: 'newWeapon', id: 'mortar' });
  assert.deepEqual([s.guns[0].timer, s.guns[0].gatherIn], [timer, gatherIn]);
  assert.equal(gatherIn, T(45) - 50);
});

// --- Tide-Taker Line ---------------------------------------------------------------

test('EVO-9 one more hook, and when the drag\'s time is up a blast at the dragged foe hurts every targetable foe within whipPx, that one too', () => {
  const s = evolved('tideTakerLine');
  const g = s.guns[0], v = g.pullPx / HZ / g.pullSec; // px a tick
  const u = put(s, 'whale', 140, 0, 2 * BIG);
  const end = 140 - 30 * v, r = F.raider.radiusPx;
  step(s, IDLE); hold(s);
  // Placed off the drag's line, so only the whip can reach them.
  const inR = put(s, 'raider', end, 28 + r - 0.01), outR = put(s, 'raider', end, -28 - r - 0.01), m = put(s, 'mermaid', end, 26);
  s.foes.timer[at(s, m)] = F.mermaid.diveEverySec;
  ticks(s, 29);
  assert.deepEqual([countEvents(s, EV.WHIP), lost(s, u, 2 * BIG), lost(s, inR)], [0, 60, 0]);
  step(s, IDLE);
  assert.ok(near(s.foes.x[at(s, u)], end));
  assert.deepEqual([countEvents(s, EV.WHIP), lost(s, u, 2 * BIG), lost(s, inR), lost(s, outR), lost(s, m)], [1, 100, 40, 0, 0]);
  assert.deepEqual([s.harpoons.n, hooked(s, u)], [0, false]);
  ticks(s, 60);
  assert.equal(countEvents(s, EV.WHIP), 1, 'once');
  // Four foes, four hooks.
  const t = evolved('tideTakerLine');
  for (let k = 0; k < 6; k++) put(t, 'whale', 130 * Math.cos(k), 130 * Math.sin(k));
  step(t, IDLE);
  assert.equal(t.harpoons.n, 4);
});

test('EVO-9 a drag that ends close to the ship cracks too, on that tick; so does one hooked already that close', () => {
  const s = evolved('tideTakerLine');
  const u = put(s, 'raider', 40, 0);
  step(s, IDLE); hold(s);
  assert.deepEqual([lost(s, u), hooked(s, u)], [60, true]);
  ticks(s, 2); // 3 px a tick: 34 px off after two
  assert.deepEqual([lost(s, u), hooked(s, u), countEvents(s, EV.WHIP)], [100, false, 1]);
  const t = evolved('tideTakerLine');
  const w = put(t, 'raider', 30, 0);
  step(t, IDLE);
  assert.deepEqual([lost(t, w), countEvents(t, EV.WHIP)], [100, 1]);
});

test('EVO-9 no blast when the foe dives, when the hook itself sinks it, or for the boss (never dragged)', () => {
  const s = evolved('tideTakerLine');
  const m = put(s, 'mermaid', 140, 0), by = put(s, 'raider', 140, 20, 5);
  s.foes.pull[at(s, by)] = 0;
  step(s, IDLE); hold(s);
  assert.ok(hooked(s, m));
  dive(s, m);
  ticks(s, 90);
  assert.deepEqual([lost(s, m), countEvents(s, EV.WHIP), s.harpoons.n], [60, 0, 0]);
  const t = evolved('tideTakerLine');
  put(t, 'raider', 140, 0, 60);
  ticks(t, 60);
  assert.deepEqual([t.ship.sunk, countEvents(t, EV.WHIP)], [1, 0], 'sunk outright: no drag, no whip');
  const b = evolved('tideTakerLine');
  const boss = put(b, BOSS, 120, 0);
  ticks(b, 60);
  assert.deepEqual([lost(b, boss, DATA.boss.hp), countEvents(b, EV.WHIP)], [60, 0]);
});

test('EVO-9 a dragged foe sunk before the harpoon step cracks that tick; sunk after it, in the next tick\'s harpoon step, where it sank', () => {
  // Before: by a shot, keg, shell or parrot (here its hit points are simply gone by then).
  const s = evolved('tideTakerLine');
  const u = put(s, 'raider', 140, 0), by = put(s, 'raider', 130, 25, 5000);
  step(s, IDLE); hold(s);
  s.foes.pull[at(s, by)] = 0; s.harpoons.n = 1; // only u is on a hook
  assert.equal(s.harpoons.uid[0], u);
  setHp(s, u, 0);
  step(s, IDLE);
  assert.deepEqual([at(s, u), countEvents(s, EV.WHIP), lost(s, by, 5000)], [-1, 1, 60 + 40]);
  // After: by a flare, later in the same tick. Its slot is used again at once by a new foe elsewhere.
  const t = run(calm, { weapons: [{ id: 'tideTakerLine', from: 'harpoonLine' }, { id: 'signalFlares', level: 1 }] });
  hold(t); t.guns[0].timer = 0;
  const v = put(t, 'raider', 140, 0), w = put(t, 'raider', 100, 25, 5);
  step(t, IDLE);
  t.foes.pull[at(t, w)] = 0;
  for (let i = t.harpoons.n - 1; i >= 0; i--) if (t.harpoons.uid[i] !== v) t.harpoons.n--;
  assert.deepEqual([t.harpoons.n, t.harpoons.uid[0]], [1, v]);
  const w2 = at(t, w) >= 0 ? w : put(t, 'raider', 137, 30, 5000);
  ticks(t, 5);
  const x = t.foes.x[at(t, v)];
  // A flare due to land on it on the next tick, 3 px on.
  const fl = t.flares; fl.n = 1; fl.x[0] = x - 3; fl.y[0] = 0; fl.r[0] = 2; fl.land[0] = t.tick + 1; fl.out[0] = t.tick + 1000; fl.every[0] = 30; fl.dmg[0] = 10; fl.star[0] = 0; fl.src[0] = t.guns[1].code;
  setHp(t, v, 5);
  const h0 = t.foes.hp[at(t, w2)];
  step(t, IDLE);
  assert.deepEqual([at(t, v), countEvents(t, EV.WHIP), t.foes.hp[at(t, w2)]], [-1, 0, h0], 'sunk; no whip yet');
  const fresh = put(t, 'raider', -100, 0); // may take the freed slot
  t.ev.n = 0;
  step(t, IDLE);
  assert.equal(countEvents(t, EV.WHIP), 1);
  const i = t.ev.type.indexOf(EV.WHIP);
  assert.ok(near(t.ev.x[i], x - 3, 1e-3) && near(t.ev.y[i], 0, 1e-3), 'where it sank');
  assert.deepEqual([h0 - t.foes.hp[at(t, w2)], lost(t, fresh), hooked(t, fresh), t.harpoons.n], [40, 0, false, 0]);
  ticks(t, 40);
  assert.equal(countEvents(t, EV.WHIP), 1, 'only once');
});

test('EVO-9 a foe the storm wall takes, or cleared as the leg ends, sets off no blast; nor does one whose slot a new foe takes', () => {
  const s = evolved('tideTakerLine', calm, { god: true });
  storm(s);
  const { ux, uy } = s.storm;
  const u = put(s, 'whale', -ux * 100, -uy * 100);
  step(s, IDLE);
  hold(s);
  assert.ok(hooked(s, u));
  s.storm.wall = 1e4; // the wall passes over it
  step(s, IDLE);
  assert.deepEqual([at(s, u), s.harpoons.n], [-1, 0]);
  const n = put(s, 'whale', 1e5, 0);
  assert.equal(at(s, n), 0);
  s.storm.wall = -1e4;
  ticks(s, 3);
  assert.deepEqual([countEvents(s, EV.WHIP), hooked(s, n)], [0, false]);
  // Sunk by a weapon and behind the wall on the same tick: it is the wall's (no drops), so no blast.
  const w = evolved('tideTakerLine', calm, { god: true });
  storm(w);
  const v = put(w, 'whale', -w.storm.ux * 100, -w.storm.uy * 100);
  step(w, IDLE); hold(w); w.storm.wall = 1e4;
  const fl = w.flares; fl.n = 1; fl.x[0] = w.foes.x[0]; fl.y[0] = w.foes.y[0]; fl.r[0] = 9; fl.land[0] = w.tick + 1; fl.out[0] = w.tick + 99; fl.every[0] = 30; fl.dmg[0] = 2 * BIG; fl.star[0] = 0;
  ticks(w, 3);
  assert.deepEqual([at(w, v), countEvents(w, EV.WHIP), w.gems.n], [-1, 0, 0]);
  // The leg ends with foes on hooks.
  const e = evolved('tideTakerLine', d => { calm(d); d.storm.buoyDistPx = 30; }, { god: true });
  for (let k = 0; k < 4; k++) put(e, 'whale', 120, 20 * k);
  ticks(e, 3);
  assert.equal(e.harpoons.n, 4);
  sailToPort(e);
  command(e, 'castOff'); hold(e);
  put(e, 'whale', 140, 0); ticks(e, 10);
  assert.deepEqual([countEvents(e, EV.WHIP), e.harpoons.n], [0, 0]);
});

test('EVO-9 one whip can sink another dragged foe: that one cracks as well, this tick or the next, and each foe sinks once', () => {
  const s = evolved('tideTakerLine');
  const a = put(s, 'raider', 140, 0, 100), b = put(s, 'raider', 140, 10, 100); // 40 left after the hooks
  step(s, IDLE); hold(s);
  assert.deepEqual([hooked(s, a), hooked(s, b)], [true, true]);
  for (const u of [a, b]) setHp(s, u, 30 + 18); // each also takes the other's drag damage, once
  ticks(s, 31);
  assert.deepEqual([countEvents(s, EV.WHIP), s.ship.sunk, s.foes.n], [2, 2, 0]);
});

test('EVO-9 hooks thrown before it evolved are plain ones: their drags end without a blast', () => {
  const s = run(calm, { leg: 2, weapons: [{ id: 'harpoonLine', level: 8 }], crew: [{ id: 'sailmaker', level: 1 }] });
  const u = put(s, 'whale', 140, 0, BIG);
  ticks(s, 3);
  openChest(s);
  command(s, 'closeChest'); hold(s);
  assert.equal(s.weapons[0].id, 'tideTakerLine');
  ticks(s, 60);
  assert.deepEqual([lost(s, u), countEvents(s, EV.WHIP), s.harpoons.n], [60, 0, 0]);
});

// --- Mast Breaker -----------------------------------------------------------------------

test('EVO-10 the chain\'s radius is × radiusMult and a foe it hits stops dead for holdSec; its timers and gun go on; the boss is hurt but never stopped', () => {
  const live = d => { d.crowd.strength = 0; d.boss.volleySec = 1e9; for (const k in d.foes) d.foes[k].hp = BIG; };
  const s = evolved('mastBreaker', live);
  const u = put(s, 'whale', 150, 0), side = put(s, 'crab', 100, 12 + F.crab.radiusPx - 0.5), miss = put(s, 'crab', 60, 12 + F.crab.radiusPx + 3);
  step(s, IDLE); hold(s);
  assert.equal(s.shots.r[0], 12);
  s.shots.n = 1; s.shots.vy[0] = 0; s.shots.vx[0] = L8('mastBreaker').shotSpeedPxPerSec; // one chain, due east
  for (const v of [side, miss]) s.foes.spd[at(s, v)] = 0;
  while (lost(s, u) === 0) step(s, IDLE);
  assert.ok(lost(s, side) === 24 && lost(s, miss) === 0);
  assert.deepEqual([s.foes.slowPct[at(s, u)], s.foes.slowLeft[at(s, u)]], [100, 1]);
  const x = s.foes.x[at(s, u)], t0 = s.foes.timer[at(s, u)];
  ticks(s, T(1));
  assert.equal(s.foes.x[at(s, u)], x, 'not an inch for 1 s');
  assert.ok(near(s.foes.timer[at(s, u)] - t0, 1, 1e-9));
  step(s, IDLE);
  assert.ok(s.foes.x[at(s, u)] < x, 'then it comes on');
  const b = evolved('mastBreaker', live);
  const boss = put(b, BOSS, 150, 0);
  step(b, IDLE); hold(b);
  const bx = b.foes.x[at(b, boss)];
  ticks(b, T(1.5));
  assert.equal(lost(b, boss, DATA.boss.hp), 24);
  assert.deepEqual([b.foes.slowPct[at(b, boss)], b.foes.slowLeft[at(b, boss)]], [0, 0]);
  assert.ok(near(bx - b.foes.x[at(b, boss)], DATA.boss.speedPxPerSec * 1.5, 1e-6));
});

test('EVO-10 (GUN-14) a stop isn\'t replaced by a weaker slow, a stopped foe is still pushed and pulled, and a new foe in its slot moves freely', () => {
  const s = run(d => { d.crowd.strength = 0; d.foes.raider.hp = BIG; }, { weapons: [{ id: 'chainShot', level: 1 }] });
  const u = put(s, 'raider', 100, 0);
  s.foes.slowPct[0] = 100; s.foes.slowLeft[0] = 1;
  ticks(s, 50);
  assert.ok(lost(s, u) > 0, 'a plain chain has hit it');
  assert.equal(s.foes.slowPct[at(s, u)], 100);
  assert.equal(s.foes.x[at(s, u)], 100);
  setHp(s, u, 0);
  step(s, IDLE); hold(s); s.shots.n = 0;
  const v = put(s, 'raider', 100, 0);
  assert.equal(at(s, v), 0);
  ticks(s, 6);
  assert.ok(near(100 - s.foes.x[0], F.raider.speedPxPerSec / 10, 1e-6));
  const t = evolved('tideTakerLine');
  put(t, 'raider', 140, 0);
  step(t, IDLE); hold(t);
  t.foes.slowPct[0] = 100; t.foes.slowLeft[0] = 1;
  step(t, IDLE);
  assert.ok(near(t.foes.x[0], 137), 'a hook drags it all the same');
});

// --- Ram Battery -------------------------------------------------------------------------

test('EVO-11 a foe that does touch damage takes ramDamage on the spot, and the same tick a fan of ramShots balls goes out over ramSpreadDeg with its middle on it', () => {
  const s = evolved('ramBattery');
  const a0 = 100 * DEG, u = put(s, 'raider', 13 * Math.cos(a0), 13 * Math.sin(a0)); // not ahead: no normal shots
  const hull = s.ship.hull;
  step(s, IDLE);
  assert.ok(near(hull - s.ship.hull, F.raider.touchDamage), 'it still hurts the ship');
  assert.equal(countEvents(s, EV.FIRE), 1, 'one flash');
  const g = s.guns[0], ang = Array.from({ length: s.shots.n }, (_, i) => Math.atan2(s.shots.vy[i], s.shots.vx[i]) / DEG);
  assert.ok(ang.every(a => a >= 40 - 1e-6 && a <= 160 + 1e-6));
  assert.ok(near(Math.min(...ang), 40, 1e-6) && near(Math.max(...ang), 160, 1e-6), 'edge to edge');
  assert.ok(Array.from(s.shots.dmg.subarray(0, s.shots.n)).every(d => d === g.damage), 'its own balls');
  assert.equal(g.timer, 0, 'the normal shot is still ready');
  assert.ok(lost(s, u) >= 40);
  // Far from everything, the whole fan is there to count.
  const t = evolved('ramBattery', d => { calm(d); d.weapons.swivelGun.shotRadiusPx = 0; d.foes.raider.radiusPx = 0.5; });
  put(t, 'raider', -8, 0);
  step(t, IDLE);
  const fan = Array.from({ length: t.shots.n }, (_, i) => (Math.atan2(t.shots.vy[i], t.shots.vx[i]) / DEG + 360) % 360).sort((a, b) => a - b);
  assert.equal(fan.length, 8);
  fan.forEach((a, k) => assert.ok(near(a, 120 + k * 120 / 7, 1e-6), `ball ${k} at ${a}°`));
  assert.deepEqual([E.ramBattery.ramShots, E.ramBattery.ramSpreadDeg], [8, 120]);
});

test('EVO-11 at most one fan every ramEverySec, however many foes touch; a touch while it reloads is hurt but never saved up; the first foe to touch is the middle', () => {
  const s = evolved('ramBattery', d => { calm(d); d.foes.raider.radiusPx = 4; }, { god: true });
  const fans = [];
  const foes = [180, 90, 270].map(a => put(s, 'raider', 12.5 * Math.cos(a * DEG), 12.5 * Math.sin(a * DEG)));
  // The first two touch at once; the third 10 ticks later, then all every 0.5 s.
  s.foes.touchCd[at(s, foes[2])] = 10 / HZ;
  for (let k = 1; k <= 125; k++) { s.ev.n = 0; step(s, IDLE); if (countEvents(s, EV.FIRE)) { fans.push(k); const i = s.ev.type.indexOf(EV.FIRE); assert.ok(near(Math.abs(s.ev.v[i]), Math.PI, 1e-3)); } s.shots.n = 0; }
  assert.deepEqual(fans, [1, 31, 61, 91, 121]);
  assert.ok(foes.every(u => lost(s, u) >= 4 * 40), 'each touch is answered');
  // One touch only, while it reloads: no fan later.
  const t = evolved('ramBattery', calm, { god: true });
  put(t, 'raider', -12, 0, 30);
  t.guns[0].ramWait = 0.2;
  ticks(t, 60);
  assert.deepEqual([t.ship.sunk, countEvents(t, EV.FIRE)], [1, 0]);
});

test('EVO-11 the fan neither waits for nor uses up the normal cooldown, and no touch means no fan', () => {
  const s = evolved('ramBattery', calm, { god: true });
  put(s, 'raider', 12, 0); // dead ahead: normal shots as well
  s.guns[0].timer = 0.1;
  step(s, IDLE);
  assert.equal(countEvents(s, EV.FIRE), 1, 'the fan alone');
  assert.ok(near(s.guns[0].timer, 0.1 - 1 / HZ), 'the cooldown runs on');
  const t = evolved('ramBattery', calm, { god: true });
  put(t, 'raider', 12, 0);
  step(t, IDLE);
  assert.equal(countEvents(t, EV.FIRE), 2, 'both on one tick');
  assert.ok(near(t.guns[0].timer, L8('ramBattery').cooldownSec));
  const u = evolved('ramBattery', calm, { god: true });
  put(u, 'raider', -60, 0); put(u, 'tuna', 0, 5); const m = put(u, 'mermaid', 5, 5); dive(u, m); // tuna and a diving mermaid do no touch damage
  ticks(u, 60);
  assert.deepEqual([countEvents(u, EV.FIRE), u.shots.n], [0, 0]);
});

test('EVO-11 a Fire Ship sinks anyway, with the ram credited only for what it had left; a foe the ram sinks drops its loot once; the boss is rammed too', () => {
  const s = evolved('ramBattery', d => { calm(d); d.foes.fireShip.hp = 30; }, { god: true });
  put(s, 'fireShip', -14, 0);
  step(s, IDLE);
  assert.deepEqual([s.ship.sunk, s.foes.n, results(s).damage[0].total], [1, 0, 30]);
  assert.equal(countEvents(s, EV.FIRE), 1, 'and it sets off the fan');
  const big = evolved('ramBattery', calm, { god: true });
  put(big, 'fireShip', -14, 0, 5000);
  big.guns[0].ramWait = 9;
  step(big, IDLE);
  assert.deepEqual([big.ship.sunk, results(big).damage[0].total], [1, 40]);
  const t = evolved('ramBattery', calm, { god: true });
  put(t, 'raider', -12, 0, 40);
  step(t, IDLE);
  assert.deepEqual([t.ship.sunk, t.gems.n + (t.ship.xp > 0 ? 1 : 0)], [1, 1]);
  const b = evolved('ramBattery', calm, { god: true });
  const boss = put(b, BOSS, -36, 0);
  b.guns[0].ramWait = 9;
  ticks(b, 31);
  assert.equal(lost(b, boss, DATA.boss.hp), 80, 'at 0 and 0.5 s');
});

// --- Boarding Party -------------------------------------------------------------------------

test('EVO-12 six boarders with no time limit: they stay until their foe is lost, leap on, and go home only when no foe is in reach', () => {
  const s = evolved('boardingParty');
  const foes = Array.from({ length: 8 }, (_, k) => put(s, 'whale', 60 * Math.cos(k * 0.78), 60 * Math.sin(k * 0.78)));
  step(s, IDLE);
  assert.equal(s.boarders.n, 6);
  ticks(s, T(30));
  assert.deepEqual([s.boarders.n, countEvents(s, EV.BOARDER_HOME)], [6, 0], '30 s on, all still aboard');
  assert.equal(foes.reduce((a, u) => a + lost(s, u), 0), 6 * 60 * 8);
  hold(s);
  // Lose a boarded foe: its boarder leaps to one of the two free ones.
  const taken = foes.find(u => s.foes.boarded[at(s, u)]);
  setHp(s, taken, 1);
  ticks(s, T(0.5));
  assert.deepEqual([at(s, taken), s.boarders.n, countEvents(s, EV.BOARDER_HOME)], [-1, 6, 0]);
  // Everything gone but one far foe: home.
  s.foes.n = 0;
  put(s, 'whale', 0, L8('boardingParty').recallPx + 100);
  step(s, IDLE);
  assert.deepEqual([s.boarders.n, countEvents(s, EV.BOARDER_HOME)], [0, 6]);
});

test('EVO-12 boarders out when it evolves come home at once, their foes are free, and all six can leap on the next tick', () => {
  const s = run(calm, { leg: 2, weapons: [{ id: 'boardingCrew', level: 8 }], crew: [{ id: 'shipsCook', level: 1 }] });
  for (let k = 0; k < 6; k++) put(s, 'whale', 60 * Math.cos(k), 60 * Math.sin(k));
  ticks(s, 10);
  assert.equal(s.boarders.n, 4);
  openChest(s);
  assert.equal(s.weapons[0].id, 'boardingParty');
  assert.deepEqual([s.boarders.n, countEvents(s, EV.BOARDER_HOME)], [0, 4], 'home before the reveal is closed');
  assert.ok(Array.from(s.foes.boarded.subarray(0, 6)).every(v => v === 0));
  command(s, 'closeChest');
  step(s, IDLE);
  assert.equal(s.boarders.n, 6);
  // Another evolution leaves them where they are.
  const t = run(calm, { leg: 2, weapons: [{ id: 'boardingCrew', level: 8 }, { id: 'parrot', level: 8 }], crew: [{ id: 'lookout', level: 1 }] });
  put(t, 'whale', 60, 0); ticks(t, 5); openChest(t);
  assert.deepEqual([t.weapons[1].id, t.boarders.n], ['stormParrot', 1]);
});

// --- Scrap Storm ------------------------------------------------------------------------------

test('EVO-13 each blast fires three full cones, 120° apart, the first with its middle on the nearest foe', () => {
  const s = evolved('scrapStorm'), g = s.guns[0];
  const a0 = 37;
  put(s, 'raider', 80 * Math.cos(a0 * DEG), 80 * Math.sin(a0 * DEG)); put(s, 'whale', -85, 0);
  step(s, IDLE);
  assert.equal(s.shots.n, 3 * g.shots);
  for (let i = 0; i < s.shots.n; i++) {
    const want = a0 + 120 * Math.floor(i / g.shots) + ((i % g.shots) / (g.shots - 1) - 0.5) * g.coneDeg, got = Math.atan2(s.shots.vy[i], s.shots.vx[i]) / DEG;
    assert.ok(near(((got - want) % 360 + 540) % 360, 180, 1e-6), `pellet ${i}: ${got}, not ${want}`);
  }
  assert.equal(countEvents(s, EV.FIRE), 3, 'a flash each');
  assert.ok(near(g.timer, g.cooldownSec), 'one cooldown');
  const t = evolved('scrapStorm');
  put(t, 'raider', g.rangePx + 1, 0);
  step(t, IDLE);
  assert.deepEqual([t.shots.n, t.guns[0].timer], [0, 0], 'nobody in range: it stays ready');
});

// --- Starfall --------------------------------------------------------------------------------------

const flaresOf = s => Array.from({ length: s.flares.n }, (_, i) => [s.flares.x[i], s.flares.y[i]]);

test('EVO-14 five flares, each at one of the toughest foes in the reference view when it fired, toughest first; spares follow the spiral, and only they move it on', () => {
  const five = d => { calm(d); d.evo.starfall.extraFlares = 2; };
  const s = evolved('starfall', five);
  assert.equal(s.guns[0].flares, 5);
  const foes = [[170, 80, 900], [60, 0, 800], [-60, 0, 700], [0, 60, 600], [0, -60, 500], [30, 30, 400]].map(([x, y, hp]) => [x, y, put(s, 'raider', x, y, hp)]);
  put(s, 'raider', 181, 0, 9000); // out of view
  const m = put(s, 'mermaid', 40, 40, 9000); dive(s, m);
  step(s, IDLE);
  assert.deepEqual(flaresOf(s), foes.slice(0, 5).map(([x, y]) => [x, y]));
  assert.equal(s.flareCount, 0, 'the spiral hasn\'t moved');
  // Two foes: three spares.
  const t = evolved('starfall', five);
  put(t, 'raider', 100, 10, 500); put(t, 'raider', -100, 10, 700);
  const D = DATA.weapons.signalFlares.distPx, spiral = n => [Math.cos(n * 137.5 * DEG) * D[n % 4], Math.sin(n * 137.5 * DEG) * D[n % 4]];
  const same = (got, want) => got.every((v, i) => near(v[0], want[i][0], 1e-9) && near(v[1], want[i][1], 1e-9));
  step(t, IDLE);
  assert.ok(same(flaresOf(t), [[-100, 10], [100, 10], spiral(0), spiral(1), spiral(2)]));
  assert.equal(t.flareCount, 3);
  t.flares.n = 0; t.foes.n = 0; t.guns[0].timer = 0;
  step(t, IDLE);
  assert.ok(same(flaresOf(t), [3, 4, 5, 6, 7].map(spiral)), 'with no foes it still fires, along the spiral from where it was');
  assert.equal(t.flareCount, 8);
});

test('EVO-14 a flare comes down where its foe was, with a blast of starDamage within patchPx and then the first burn; a foe the blast sinks isn\'t burnt', () => {
  const s = evolved('starfall', d => { calm(d); d.weapons.signalFlares.distPx = [1000]; });
  const g = s.guns[0], r = F.raider.radiusPx, star = E.starfall.starDamage;
  const u = put(s, 'raider', 100, 0);
  step(s, IDLE); hold(s);
  s.foes.x[at(s, u)] = 100 + g.patchPx + r - 0.1; // it moved on; the patch still just reaches it
  const out = put(s, 'raider', 100 - g.patchPx - r - 0.1, 0), weak = put(s, 'raider', 100, 5, star), m = put(s, 'mermaid', 100, -5);
  s.foes.timer[at(s, m)] = F.mermaid.diveEverySec;
  ticks(s, T(g.flightSec) - 1);
  assert.deepEqual([lost(s, u), countEvents(s, EV.STAR)], [0, 0]);
  step(s, IDLE);
  assert.deepEqual([lost(s, u), lost(s, out), lost(s, m), at(s, weak)], [star + g.damage, 0, 0, -1]);
  assert.equal(s.ship.sunk, 1);
  assert.equal(results(s).damage[0].total, star + g.damage + star);
  assert.equal(countEvents(s, EV.STAR), g.flares, 'every flare lands with a star');
  ticks(s, T(0.5));
  assert.equal(lost(s, u), star + 2 * g.damage, 'then only burns');
});

test('EVO-14 Starfall\'s patches burn for evo.starfall.burnSec, not the base weapon\'s: 4 burns at half-second ticks, then out', () => {
  const s = evolved('starfall', d => { calm(d); d.evo.starfall.burnSec = 2; }), g = s.guns[0];
  assert.equal(g.burnSec, 2);
  assert.notEqual(g.burnSec, L8('starfall').burnSec);
  const u = put(s, 'raider', 100, 0);
  step(s, IDLE); hold(s);
  ticks(s, T(g.flightSec) + T(g.burnSec) + 2);
  assert.equal(lost(s, u), E.starfall.starDamage + g.burnSec / g.burnTickSec * g.damage);
  assert.equal(s.flares.n, 0, 'all out');
});
