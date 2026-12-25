// The Storm level dial (DIAL rules).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { createRun, command, fingerprint, results, hitShip, hitByBoss, shopPrice } from '../../web/engine/sim.js';
import { stormData, stormOpen, pickedStorm, topStorm, stormPay, pickStorm, cleanStorm } from '../../web/engine/tempest.js';
import { changeCaptains, bankRun, loadSave } from '../../web/js/save.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';
import { finishRun, resultText, isTestRun } from '../../web/js/results.js';

const TOP = topStorm(DATA), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const store = (start = {}) => { const m = new Map([[DATA.save.key, JSON.stringify({ version: DATA.save.version, ...start })]]); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const run = (storm, o = {}) => createRun(DATA, { seed: 3, hull: 'sloop', waves: false, noBounty: true, noWild: true, storm, ...o });
const NUMBERS = d => ({ hull: d.leg.hpMult[1], more: d.leg.rateMult[1], price: d.shop.portPriceMult[0], speed: d.foes.shark.speedPxPerSec, whirl: d.whirl.bossHp[2], elites: d.waves.leg2.elitesAtSec.length, rerolls: d.levelUp.rerolls, fort: d.boss.hp });

test('DIAL-1 each level adds its own step and keeps the ones before it; level 0 is the usual run', () => {
  assert.equal(stormData(DATA, 0), DATA); assert.equal(fingerprint(run(0)), fingerprint(run(undefined))); const before = JSON.stringify(DATA);
  const at = Array.from({ length: TOP + 1 }, (_, n) => NUMBERS(stormData(DATA, n))), b = at[0];
  const want = { 1: ['price', b.price * 1.2], 2: ['rerolls', b.rerolls - 1], 3: ['whirl', b.whirl * 1.15], 4: ['speed', b.speed * 1.05], 5: ['fort', b.fort * 1.2], 6: ['hull', b.hull * 1.05], 7: ['elites', b.elites + 1], 9: ['more', b.more * 1.1] };
  for (let n = 1; n <= TOP; n++) for (const k of Object.keys(b)) near(at[n][k], want[n] && want[n][0] === k ? want[n][1] : at[n - 1][k]);
  for (const [n, pct] of [[7, 0], [8, 5], [9, 5], [10, 15]]) { const s = run(n), h = s.ship.hull; hitShip(s, 10, 0, 0); near(h - s.ship.hull, 10 * (1 + pct / 100)); }
  assert.equal(JSON.stringify(DATA), before, 'the game\'s own numbers never change'); assert.equal(run(99).stormLevel, TOP); assert.equal(run('x').stormLevel, 0);
  assert.deepEqual(stormData(DATA, 7).waves.leg1.elitesAtSec, [60, ...DATA.waves.leg1.elitesAtSec]); assert.equal(run(8).rerolls, run(0).rerolls - 1);
  assert.ok(shopPrice(run(4), { kind: 'newWeapon', id: 'mortar' }) > 0);
  const rules = readFileSync(new URL('../../docs/RULES.md', import.meta.url), 'utf8'); DATA.tempest.steps.forEach((s, k) => assert.ok(rules.includes(`| ${k + 1} | ${s.words} |`), s.words));
});

test('DIAL-2 the first win opens level 1, a win at the top open level the next; what is not open cannot be chosen', () => {
  const st = store(); assert.equal(stormOpen(DATA, loadSave(st, DATA)), 0); assert.equal(changeCaptains(st, DATA, 'storm', 1).error, 'locked');
  const won = storm => bankRun(st, DATA, 1, { win: true, run: { win: true, storm } }).save;
  assert.equal(stormOpen(DATA, won(0)), 1); assert.equal(stormOpen(DATA, won(0)), 1); assert.equal(stormOpen(DATA, won(1)), 2); assert.equal(stormOpen(DATA, won(0)), 2, 'an easier win closes nothing');
  assert.equal(stormOpen(DATA, bankRun(st, DATA, 1, { run: { win: false, storm: 2 } }).save), 2, 'a loss opens nothing');
  assert.ok(!changeCaptains(st, DATA, 'storm', 2).error); assert.equal(pickedStorm(DATA, loadSave(st, DATA)), 2); for (const n of [3, -1, 1.5, 'x', 11]) assert.ok(changeCaptains(st, DATA, 'storm', n).error, String(n));
  assert.equal(pickedStorm(DATA, { storm: 5 }), 0); assert.equal(stormOpen(DATA, { bossWins: 1, stormWon: 99 }), TOP); assert.ok(isTestRun({ storm: 1 }));
});

test('DIAL-3 DIAL-4 a level pays 15% more each, the bounty and the captain XP as ever; the results name it and what it opened', () => {
  assert.equal(stormPay(DATA, 0, 77), 77); assert.equal(stormPay(DATA, 2, 77), 100); assert.equal(stormPay(DATA, 10, 100), 250);
  const paid = n => { const s = run(n); s.goldEarned = 1000; command(s, 'quit'); return results(s); }; assert.deepEqual([paid(0).doubloons, paid(3).doubloons, paid(3).storm], [100, 145, 3]);
  assert.match(resultText(DATA, paid(3), null).seed, /Storm level 3/); assert.ok(!/Storm/.test(resultText(DATA, paid(0), null).seed));
  const s = run(1); command(s, 'quit'); s.result = 'win'; s.ending = 'victory'; assert.match(finishRun(s, store({ bossWins: 1 }), DATA).badge, /Storm level 2 is open/);
});

test('DIAL-1 DIAL-2 leg 3 changes too, both ends of the dial can be chosen, and odd levels in a save count as none', () => {
  const d = stormData(DATA, 7); for (const leg of [1, 2, 3]) assert.deepEqual(d.waves[`leg${leg}`].elitesAtSec, [...DATA.waves[`leg${leg}`].elitesAtSec, 60].sort((a, b) => a - b), `leg ${leg}`);
  const all = { bossWins: 1, stormWon: TOP }; for (const n of [0, TOP]) assert.equal(pickStorm(DATA, all, n).bank.storm, n); assert.equal(pickStorm(DATA, all, TOP + 1).error, 'unknown'); assert.equal(pickStorm(DATA, all, -1).error, 'unknown');
  for (const [v, n] of [[2.7, 2], ['x', 0], [-3, 0], [Infinity, 0], [undefined, 0], ['4', 4]]) assert.equal(cleanStorm(DATA, v), n, String(v)); assert.equal(stormOpen(DATA, { bossWins: 0.5 }), 0);
});

test('DIAL-1 every foe that moves is faster, also one that jets or charges; shots and the bosses are not', () => {
  const d = stormData(DATA, 4); let n = 0;
  for (const [id, f] of Object.entries(DATA.foes)) { if (!f || typeof f !== 'object') continue; for (const [k, v] of Object.entries(f)) { if (typeof v !== 'number' || !/speedPxPerSec$/i.test(k)) continue; near(d.foes[id][k], /^shot/.test(k) ? v : v * 1.05); if (v && !/^shot/.test(k)) n++; } }
  assert.ok(n > 20 && DATA.foes.squid.jetSpeedPxPerSec > 0, `${n} speeds`); assert.deepEqual(d.boss, DATA.boss); assert.deepEqual(d.bounty, DATA.bounty);
});

test("DIAL-1 Fort Barnacle's own hits are harder too", () => { const hit = n => { const s = run(n); s.boss = { taken: 0 }; const h = s.ship.hull; hitByBoss(s, 10, 0, 0); return h - s.ship.hull; }; assert.ok(hit(0) > 0); near(hit(10), hit(0) * 1.15); });

test("DIAL-3 the Bounty Captain's reward is not raised", () => {
  const paid = n => { const s = run(n); s.goldEarned = 1000; s.bounty = { ...s.bounty, state: 'sunk' }; command(s, 'quit'); return results(s); }, a = paid(0), b = paid(10); assert.ok(a.bounty > 0); assert.equal(b.bounty, a.bounty); assert.equal(b.doubloons - b.bounty, stormPay(DATA, 10, a.doubloons - a.bounty));
});

test('DIAL-4 the dial opens from the title only', () => {
  for (const mode of ['title', 'play', 'paused', 'port', 'over', 'ships', 'levelUp', 'island']) { const f = createFlow(); f.mode = mode; flowEvent(f, 'storm'); assert.equal(f.mode, mode === 'title' ? 'storm' : mode, mode); }
});
