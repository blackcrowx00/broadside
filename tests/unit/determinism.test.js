// DET rules: fixed ticks, same seed and inputs give the same run, seeded
// streams, and a pure engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { createRun, step, legSec, fingerprint, ringPoint, running, spawnFoe } from '../../web/engine/sim.js';
import { makeStreams, streamSeed, rand } from '../../web/engine/rng.js';
import { botInput } from '../../web/engine/bot.js';
import { run, ticks } from './helpers.js';

test('DET-1 one step is one fixed tick of 1/sim.tickHz seconds and reads one input', () => {
  const s = run();
  step(s, { mx: 1, my: 0 });
  assert.equal(s.tick, 1);
  assert.equal(s.legTick, 1);
  const dt = 1 / DATA.sim.tickHz;
  // From rest the ship gains at most accel × dt of speed, and moves by its new speed × dt.
  assert.ok(Math.abs(s.ship.vx - DATA.ship.accelPxPerSec2 * dt) < 1e-9);
  assert.ok(Math.abs(s.ship.x - s.ship.vx * dt) < 1e-9);
});

// Whole runs (three legs, two ports, the boss) on shorter legs and a weaker boss, so
// five seeds twice over stay quick.
const QUICK = structuredClone(DATA);
QUICK.leg.durationSec = 40; QUICK.boss.hp = 800;

function botRun(seed, maxTicks, data = QUICK) {
  const s = createRun(data, { seed });
  const prints = [];
  while (running(s) && s.tick < maxTicks) { // the bot also picks cards in the level-up picker
    step(s, botInput(s));
    s.ev.n = 0;
    prints.push(fingerprint(s));
  }
  return { prints, mode: s.mode, tick: s.tick, ending: s.ending, ports: s.ports, leg: s.leg, legTick: s.legTick };
}

test('DET-2 the same seed and inputs give an identical fingerprint after every tick (5 seeds, whole bot runs)', () => {
  const maxTicks = 3600 * DATA.sim.tickHz;
  let ported = 0;
  for (const seed of [1, 2, 3, 42, 9001]) {
    const a = botRun(seed, maxTicks), b = botRun(seed, maxTicks);
    assert.ok(a.mode === 'over', `seed ${seed}: the run should end`);
    assert.ok(['victory', 'sunk'].includes(a.ending), `seed ${seed}: ${a.ending}`);
    ported += a.ports;
    assert.equal(a.prints.length, b.prints.length);
    for (let i = 0; i < a.prints.length; i++) assert.equal(a.prints[i], b.prints[i], `seed ${seed} tick ${i + 1}`);
  }
  assert.ok(ported > 0, 'the runs go through port');
  // And different seeds give different runs.
  assert.notEqual(botRun(1, 600).prints.at(-1), botRun(2, 600).prints.at(-1));
});

test('DET-2 the same seed and inputs give an identical fingerprint after every tick (5 seeds, a full-length leg 1 on the real data)', () => {
  // The real 210 s leg 1: wave minutes 1 to 3, surges and lulls, elites and tuna.
  // The leg timer waits during a whirlpool fight (WHIRL-9), so there is time for one on top, with the calm after it (WHIRL-20).
  const maxTicks = (legSec(DATA, 1) + DATA.whirl.fightSec + DATA.whirl.winSec + 5) * DATA.sim.tickHz + 10;
  for (const seed of [1, 2, 3, 42, 9001]) {
    const a = botRun(seed, maxTicks, DATA), b = botRun(seed, maxTicks, DATA);
    assert.ok(a.mode === 'over' || a.leg > 1 || a.legTick >= legSec(DATA, 1) * DATA.sim.tickHz,
      `seed ${seed}: leg 1 should be played to its end or until the ship sinks`);
    assert.equal(a.prints.length, b.prints.length);
    for (let i = 0; i < a.prints.length; i++) assert.equal(a.prints[i], b.prints[i], `seed ${seed} tick ${i + 1}`);
  }
});

test('DET-2 the fingerprint sees the evolutions\' own state: gather and ram clocks, a hook\'s whip, a flare\'s star', () => {
  // Changing one number, and nothing else, must change the fingerprint.
  const sees = (s, what, set) => {
    const before = fingerprint(s);
    assert.equal(fingerprint(s), before, 'reading it changes nothing');
    set();
    assert.notEqual(fingerprint(s), before, `${what} is not in the fingerprint`);
  };
  const evolved = (id, from) => run(d => { for (const k in d.foes) { d.foes[k].hp = 1e6; d.foes[k].speedPxPerSec = 0; } }, { weapons: [{ id, from }] });
  const parrot = evolved('stormParrot', 'parrot'), ram = evolved('ramBattery', 'swivelGun');
  sees(parrot, 'gatherIn', () => { parrot.guns[0].gatherIn -= 1; });
  sees(ram, 'ramWait', () => { ram.guns[0].ramWait += 0.1; });
  const hook = evolved('tideTakerLine', 'harpoonLine');
  spawnFoe(hook, 'whale', 100, 0);
  step(hook, { mx: 0, my: 0 });
  assert.ok(hook.harpoons.n > 0 && hook.harpoons.whip[0] > 0, 'a drag is on');
  sees(hook, 'whip', () => { hook.harpoons.whip[0] += 1; });
  const flare = evolved('starfall', 'signalFlares');
  spawnFoe(flare, 'whale', 60, 0);
  step(flare, { mx: 0, my: 0 });
  assert.ok(flare.flares.n > 0 && flare.flares.star[0] > 0, 'a flare is up');
  sees(flare, 'star', () => { flare.flares.star[0] += 1; });
});

test('DET-3 WHIRL-19 BOSS-20 HULL-9 BNTY-1 WILD-1 GUN-18 RAR-2 WAVE-14 twelve streams (sea, loot, tavern, whirl, boss, start, bounty, wild, crit, rarity, elite, treasure) seeded from the run seed and the stream name', () => {
  const s = run(null, { seed: 7 });
  assert.deepEqual(Object.keys(s.rng).sort(), ['boss', 'bounty', 'crit', 'elite', 'loot', 'rarity', 'sea', 'start', 'tavern', 'treasure', 'whirl', 'wild']);
  const seeds = ['sea', 'loot', 'tavern', 'whirl', 'boss', 'start', 'bounty', 'wild', 'crit', 'rarity', 'elite', 'treasure'].map(n => streamSeed(7, n));
  assert.equal(new Set(seeds).size, 12, 'each stream has its own seed');
  assert.notEqual(streamSeed(7, 'sea'), streamSeed(8, 'sea'), 'the run seed changes the stream');
  assert.equal(s.rng.sea.s, streamSeed(7, 'sea'));
  assert.equal(s.rng.loot.s, streamSeed(7, 'loot'));
  assert.equal(s.rng.tavern.s, streamSeed(7, 'tavern'));
  assert.equal(run(d => { d.whirl.enabled = false; }, { seed: 7 }).rng.whirl.s, streamSeed(7, 'whirl'));
});

test('DET-4 drawing more numbers from one stream never changes another stream', () => {
  const a = makeStreams(11), b = makeStreams(11);
  for (let i = 0; i < 500; i++) rand(a.loot);
  for (let i = 0; i < 3; i++) rand(b.tavern);
  for (let i = 0; i < 50; i++) assert.equal(rand(a.sea), rand(b.sea));
});

test('DET-5 web/engine uses no Math.random, Date, timers, DOM, storage or network, and only relative .js imports', () => {
  const dir = new URL('../../web/engine/', import.meta.url);
  const banned = [/Math\.random/, /\bDate\b/, /performance\./, /setTimeout|setInterval|requestAnimationFrame/,
    /\bdocument\b/, /\bwindow\b/, /\bnavigator\b/, /localStorage|sessionStorage|indexedDB/, /\bfetch\s*\(/,
    /XMLHttpRequest|WebSocket/, /\bprocess\b/, /\brequire\s*\(/];
  const files = readdirSync(dir).filter(f => f.endsWith('.js'));
  assert.ok(files.length >= 3);
  for (const f of files) {
    const src = readFileSync(new URL(f, dir), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const re of banned) assert.ok(!re.test(src), `${f} uses ${re}`);
    for (const m of src.matchAll(/\bfrom\s+['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]/g)) {
      const spec = m[1] || m[2];
      assert.ok(spec.startsWith('./') || spec.startsWith('../'), `${f}: import ${spec} is not relative`);
      assert.ok(spec.endsWith('.js'), `${f}: import ${spec} must end in .js`);
    }
  }
});

test('DET-6 the simulation uses the reference view (view.refW × view.refH) around the ship, never the screen', () => {
  const s = run();
  s.ship.x = 1000; s.ship.y = -500;
  const hw = DATA.view.refW / 2 + DATA.spawn.ringMarginPx, hh = DATA.view.refH / 2 + DATA.spawn.ringMarginPx;
  for (let i = 0; i < 300; i++) {
    const [x, y] = ringPoint(s);
    const dx = Math.abs(x - s.ship.x), dy = Math.abs(y - s.ship.y);
    assert.ok(dx <= hw + 1e-9 && dy <= hh + 1e-9, 'inside the grown view');
    assert.ok(Math.abs(dx - hw) < 1e-9 || Math.abs(dy - hh) < 1e-9, 'on its edge');
  }
  // A smaller reference view moves the ring in: only the data changes it.
  const t = run(d => { d.view.refW = 100; d.view.refH = 50; });
  for (let i = 0; i < 50; i++) {
    const [x, y] = ringPoint(t);
    assert.ok(Math.abs(x) <= 50 + DATA.spawn.ringMarginPx + 1e-9 && Math.abs(y) <= 25 + DATA.spawn.ringMarginPx + 1e-9);
  }
  ticks(s, 1);
});
