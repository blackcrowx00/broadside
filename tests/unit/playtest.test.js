// The playtest tool: the recipe bot (tools/recipe-bot.js) and --patch's check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DATA } from '../../web/data/index.js';
import { createRun, step, running, fingerprint } from '../../web/engine/sim.js';
import { botPick } from '../../web/engine/bot.js';
import { createRecipeBot } from '../../tools/recipe-bot.js';
import { run, sailToPort } from './helpers.js';

const TOOL = fileURLToPath(new URL('../../tools/playtest.js', import.meta.url));
const card = (kind, id, level = 1) => ({ kind, id, level });
const JUNK = [card('newWeapon', 'mortar'), card('newCrew', 'carpenter'), card('patchHull')];
// A run at `level` in a picker showing `cards`; only the Deck Cannons are aboard, so the target is Thunder Battery.
function picking(cards, level = 5, patch = null, opts = {}) {
  const s = run(patch, opts);
  s.ship.level = level;
  s.mode = 'levelUp'; s.pendingLevels = 1; s.picker = { id: 1, cards };
  return s;
}
const act = (bot, s) => { const { cmd, arg } = bot.input(s); return arg === undefined ? [cmd] : [cmd, arg]; };

test('recipe bot: the plain bot\'s pick until level 5, then one seeded target from the recipes aboard, never the Swivel Gun', () => {
  const bot = createRecipeBot(), s = picking([JUNK[0], card('weaponLevel', 'deckCannons', 2), JUNK[1]], 4);
  assert.deepEqual(act(bot, s), ['pick', botPick(s).arg]);
  assert.equal(bot.target, null);
  s.ship.level = 5;
  act(bot, s);
  assert.equal(bot.target.becomes, 'thunderBattery');
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const t = picking(JUNK, 5, null, { seed, weapons: ['swivelGun', 'mortar', 'parrot', 'grapeshot'].map(id => ({ id, level: 1 })) });
    const a = createRecipeBot(), b = createRecipeBot(), before = JSON.stringify([t.rng, Object.keys(t)]);
    a.input(t); b.input(t);
    assert.equal(a.target, b.target);
    assert.equal(JSON.stringify([t.rng, Object.keys(t)]), before, 'nothing drawn from the run or kept in it');
    seen.add(a.target.weapon);
  }
  assert.deepEqual([...seen].sort(), ['grapeshot', 'mortar', 'parrot']); // the Mortar has a recipe since 1.1.2 (EVO-15)
});

test('recipe bot: target weapon, then partner, then reroll while they last, then the plain pick; plain again once ready', () => {
  const bot = createRecipeBot(), W = card('weaponLevel', 'deckCannons', 2), P = card('newCrew', 'masterGunner');
  assert.deepEqual(act(bot, picking([P, JUNK[0], W])), ['pick', 2]);
  assert.deepEqual(act(bot, picking([JUNK[0], P, JUNK[2]])), ['pick', 1]);
  const s = picking(JUNK);
  assert.deepEqual(act(bot, s), ['reroll']);
  s.rerolls = 0;
  assert.deepEqual(act(bot, s), ['pick', botPick(s).arg]);
  for (const need of [8, 6]) {
    const opts = { weapons: [{ id: 'deckCannons', level: need }], crew: [{ id: 'masterGunner', level: 1 }] };
    const t = picking(JUNK, 9, d => { d.evo.weaponLevel = need; }, opts);
    assert.deepEqual(act(bot, t), ['pick', botPick(t).arg], 'ready');
    t.weapons = [{ id: 'thunderBattery', from: 'deckCannons' }];
    assert.deepEqual(act(bot, t), ['pick', botPick(t).arg], 'evolved');
  }
});

test('recipe bot: the last crew slot is only for the partner, on cards and in port', () => {
  const five = ['carpenter', 'lookout', 'sailmaker', 'powderMonkey', 'shipsCook'].map(id => ({ id, level: 1 }));
  assert.equal(DATA.slots.crew, 6);
  const others = [card('newCrew', 'salvager'), card('newCrew', 'spyglass'), card('newCrew', 'quartermaster')];
  for (let id = 1; id <= 40; id++) {
    const s = picking([others[0], JUNK[0], others[1]], 5, null, { crew: five });
    s.rerolls = 0; s.picker.id = id;
    assert.deepEqual(act(createRecipeBot(), s), ['pick', 1]);
  }
  const s = picking(others, 5, null, { crew: five });
  s.rerolls = 0;
  assert.deepEqual(act(createRecipeBot(), s), ['skip']);
  const p = run(null, { crew: five });
  sailToPort(p);
  assert.equal(p.mode, 'port');
  p.ship.level = 5; p.ship.gold = 1e6;
  const bot = createRecipeBot(), W = card('weaponLevel', 'deckCannons', 2), P = card('newCrew', 'masterGunner');
  p.shop.offers = [others[0], P, W, null];
  assert.deepEqual(act(bot, p), ['buy', 2]);
  p.shop.offers = [others[0], P, null, null];
  assert.deepEqual(act(bot, p), ['buy', 1]);
  p.shop.offers = [others[0], null, others[1], null];
  assert.deepEqual(act(bot, p), ['castOff']);
  p.shop.offers = [others[0], JUNK[0], null, null];
  assert.deepEqual(act(bot, p), ['buy', 1], 'then as the plain bot');
  p.ship.hull = 1; p.shop.offers = [W, null, null, null];
  assert.deepEqual(act(bot, p), ['repair'], 'repairs come first');
  p.ship.hull = p.ship.maxHull; p.ship.gold = 0;
  assert.deepEqual(act(bot, p), ['castOff'], 'nothing it can pay for');
});

test('recipe bot: whole runs repeat tick for tick', () => {
  const d = structuredClone(DATA);
  d.leg.durationSec = 60; d.boss.hp = 800;
  const play = seed => {
    const s = createRun(d, { seed, god: true }), bot = createRecipeBot(), out = [];
    for (let i = 0; i < 100000 && running(s); i++) { step(s, bot.input(s)); s.ev.n = 0; out.push(fingerprint(s)); }
    assert.equal(s.ending, 'victory');
    assert.ok(bot.target);
    return out;
  };
  for (const seed of [1, 2]) assert.deepEqual(play(seed), play(seed));
});

test('playtest --patch and --bot stop with a clear error on a name that isn\'t there', () => {
  const tool = (...args) => spawnSync(process.execPath, [TOOL, '--seeds', '1', ...args], { encoding: 'utf8' });
  for (const [patch, says] of [['{"evo":{"weaponLvl":6}}', 'evo.weaponLvl'], ['{"chests":{"driftPxPerSec":40}}', 'chests'], ['{"foes":{"toString":1}}', 'foes.toString']]) {
    const r = tool('--patch', patch);
    assert.notEqual(r.status, 0);
    assert.ok(r.stderr.includes(`--patch: no key called ${says} in the data`), r.stderr);
    assert.equal(r.stdout, '', 'no runs');
  }
  assert.match(tool('--bot', 'recipes').stderr, /--bot: no bot called recipes/);
});
