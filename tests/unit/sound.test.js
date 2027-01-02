// SND-1 to SND-10: sound and music. Played here on a stand-in for the browser's sound.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { WALL, THING, CRACK } from '../../web/engine/cavegen.js';
import { STONE, DOOR } from '../../web/engine/cavepuzzle.js';
import { WATER } from '../../web/engine/walk.js';
import { EV, createRun, step, emit, fingerprint } from '../../web/engine/sim.js';
import { makeRng, rand } from '../../web/engine/rng.js';
import { botInput } from '../../web/engine/bot.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';
import { makeFx, startTune, tuneSec, stepsIn, readNotes, pitch, waveNames } from '../../web/js/synth.js';
import { createSound, tuneFor, tuneOf, shuffler, isQuiet, mayPlay, nearness } from '../../web/js/sound.js';
import { loadSoundPrefs, saveSoundPrefs, playtestStorage, progressCode, emptySave } from '../../web/js/save.js';
import { meet } from './boss-kit.js';
import { run } from './helpers.js';

const S = DATA.sound, read = f => readFileSync(new URL(`../../web/${f}`, import.meta.url), 'utf8');

const dice = seed => { const r = makeRng(seed); return () => rand(r); };
// A stand-in AudioContext: it notes what starts, and its clock moves only when told to.
// breaks: the one call that goes wrong. piece: the ms one piece of work takes by the pretend clock, whatever the machine (SND-9): 0.1 is a phone
// that does some 30 in `sound.sliceMs`, 1 one that does three.
function fake({ fails = false, breaks = '', piece = 0.1 } = {}) {
  const log = [], all = [], buffers = [], bad = name => { if (breaks === name) throw new Error(`${name} failed`); };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime(v, t) { this.ramp = [v, t]; }, setTargetAtTime(v) { this.value = v; } });
  class Context {
    constructor() { if (fails) throw new Error('no sound here'); this.state = 'suspended'; this.currentTime = 0; this.destination = {}; all.push(this); }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    createGain() { return { gain: param(), connect() {} }; }
    createDynamicsCompressor() { return { connect() {} }; }
    createBuffer(n, length) { bad('createBuffer'); buffers.push(length); const a = new Float32Array(length); return { length, getChannelData: () => a }; }
    createBufferSource() { bad('createBufferSource'); const ctx = this, src = { loop: false, connect(to) { src.to = to; }, start() { bad('start'); src.at = ctx.currentTime; log.push(src); }, stop(t) { src.stopped = t; } }; return src; }
  }
  const clock = { ms: 0 }, now = () => (clock.ms += piece);
  return { Context, log, buffers, clock, now, get ctx() { return all[0]; }, made: all };
}
function setUp(prefs = { fx: true, music: true }, opts, random = dice(1)) {
  const f = fake(opts), kept = [], sound = createSound({ data: DATA, prefs, keep: p => kept.push({ ...p }), Context: f.Context, now: f.now, random });
  return { f, sound, kept };
}
const at = (sound, mode, more = {}) => sound.frame({ mode, before: null, sim: { phase: 'waves', arena: null }, cave: null, money: 0, ...more });
const untilTune = (f, sound, mode, name, more) => { for (let i = 0; i < 3000 && sound.now.tune !== name; i++) { f.ctx.currentTime += 1 / 60; at(sound, mode, more); } assert.equal(sound.now.tune, name); };
// The next tune that comes up, whichever it is: the last one has to go first.
const nextTune = (f, sound, mode, more) => { const n = f.log.filter(s => s.loop).length; for (let i = 0; i < 3000 && f.log.filter(s => s.loop).length === n; i++) { f.ctx.currentTime += 1 / 60; at(sound, mode, more); } assert.equal(f.log.filter(s => s.loop).length, n + 1, `music in '${mode}'`); return sound.now.tune; };
const golem = Object.keys(DATA.cave.foes).find(k => DATA.cave.foes[k].boss), fort = { phase: 'boss', arena: null }, whirl = boss => ({ phase: 'arena', arena: { boss } }), den = () => ({ data: DATA, level: 5, foes: [{ kind: golem, awake: true }] });
const ADMIRAL = 'ghostAdmiral', BOSSES = ['boss', 'boss2', 'boss3', 'boss4', 'ghost'];

test('SND-1 every event of the sea and the cave has a sound that exists, or is silent on purpose', () => {
  assert.deepEqual(Object.keys(S.sea).sort(), Object.keys(EV).sort());
  const said = new Set(readdirSync(new URL('../../web/engine/', import.meta.url)).filter(f => f.startsWith('cave')).flatMap(f => [...read(`engine/${f}`).matchAll(/say\(s, ([^,]+),/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1]))));
  assert.ok(said.size > 30);
  for (const k of said) assert.ok(k in S.cave, `the cave's '${k}'`);
  const used = new Set([...Object.values(S.sea), ...Object.values(S.cave)].filter(Boolean));
  for (const name of used) assert.ok(S.fx[name], name);
  for (const m of ['main', 'sound', 'tavern-ui', 'cave-ui'].flatMap(f => [...read(`js/${f}.js`).matchAll(/(?:hear|play)\(([^;]*?)\)/g)])) for (const [, n] of m[1].matchAll(/[?:(] ?'(\w+)'|^'(\w+)'/g)) if (n) assert.ok(S.fx[n], n);
});

test('SND-1 a run is heard: the events of a frame, each sound once; the cave\'s gold; and money spent', () => {
  const { f, sound } = setUp();
  const sim = createRun(DATA, { seed: 3 });
  sim.ev.n = 0; emit(sim, EV.COIN, 0, 0, 1); emit(sim, EV.COIN, 5, 0, 1); emit(sim, EV.HURT, 0, 0, 1); emit(sim, EV.SPAWN, 0, 0);
  sound.wake(); sound.sea(sim);
  assert.equal(f.log.length, 2, 'a coin and the hurt'); assert.equal(sim.ev.n, 4, 'the events stay for the renderer');
  const cave = { ev: [], gold: 10, me: { x: 0, y: 0 } };
  f.ctx.currentTime = 1; sound.cave(cave); assert.equal(f.log.length, 2);
  cave.gold = 12; cave.ev = [{ k: 'got', kind: 'gold', x: 0, y: 0 }]; sound.cave(cave); assert.equal(f.log.length, 3, 'gold picked up, heard once');
  f.ctx.currentTime = 2; sound.prefs.music = false;
  at(sound, 'shop', { money: 50 }); at(sound, 'shop', { money: 50 }); assert.equal(f.log.length, 3);
  at(sound, 'shop', { money: 30 }); assert.equal(f.log.length, 4, 'bought');
  at(sound, 'shipyard', { money: 900 }); assert.equal(f.log.length, 4, 'another purse is no purchase');
});

test('SND-1 the owner\'s picks (2026-12-30) are the ones heard: how many layers, and the first', () => {
  const picks = {
    shot: [3, 'noise', 2600, 260, 0.24], foeShot: [2, 'noise', 1300, 200, 0.28], lob: [2, 'noise', 500, 1700, 0.18], boom: [3, 'noise', 1100, 90, 0.7], zap: [2, 'noise', 10000, 1800, 0.07], whip: [2, 'noise', 700, 2600, 0.09], gem: [3, 'sine', 1568, undefined, 0.16],
    chest: [6, 'square', 392, undefined, 0.09], lose: [7, 'sine', 196, undefined, 1.3], tap: [2, 'tri', 420, 336, 0.07], crack: [5, 'tri', 260, 208, 0.07], warn: [4, 'tri', 500, 400, 0.07], rumble: [4, 'square', 82, 62, 0.07], stairs: [6, 'tri', 240, 192, 0.07], find: [12, 'sine', 1047, undefined, 0.6],
    sink: [2, 'sine', 420, 130, 0.2], horn: [4, 'reed', 147, undefined, 0.5], thunder: [2, 'noise', 1500, 90, 1.3], swing: [1, 'noise', 1200, 4200, 0.1], clang: [2, 'tri', 1480, 1380, 0.12], nope: [2, 'reed', 196, undefined, 0.1], chatter: [3, 'reed', 900, 1300, 0.07], // these stay as they were
    hit: [4, 'noise', 430, 330, 0.05], splash: [5, 'noise', 1500, 700, 0.03], hurt: [6, 'sine', 190, 80, 0.09], coin: [7, 'sine', 3300, undefined, 0.09], level: [15, 'noise', 450, 1300, 0.2], buy: [5, 'noise', 210, 130, 0.11], wave: [7, 'noise', 1700, 700, 0.5], win: [30, 'sine', 490, undefined, 0.4], // the owner's second list
    heal: [16, 'sine', 134.4, 67.2, 0.13], // and the last one, "H"
  }, ours = ['swell', 'crash', 'ouch', 'whet', 'stone']; // the Breaker in two, and the caves' own: ours, open to change
  assert.deepEqual([...Object.keys(picks), ...ours].sort(), Object.keys(S.fx).sort());
  for (const [name, want] of Object.entries(picks)) { const { layers } = S.fx[name], [l] = layers; assert.deepEqual([layers.length, l.wave, l.from, l.to, l.sec], want, name); }
});

// The loudest 60 ms, with the lows left out as a phone's speaker does.
const loudest = name => { const a = makeFx(S, name), k = Math.exp(-2 * Math.PI * 500 / S.rate), n = Math.round(S.rate * 0.06); let y = 0, top = 0, q = 0; const b = a.map((v, i) => (y = k * (y + v - (a[i - 1] || 0)))); for (let i = 0; i < b.length; i++) { q += b[i] ** 2 - (i >= n ? b[i - n] ** 2 : 0); top = Math.max(top, q); } return 10 * Math.log10(top / n); };

test('SND-1 the caves have their own sounds for a blow, a sharper blade and a shot in the rock; the rest is heard as before', () => {
  assert.deepEqual([S.cave.ouch, S.cave.sharper, S.cave.ate, S.inRock], ['ouch', 'whet', 'heal', { spark: 'stone' }]);
  assert.ok(!Object.values(S.cave).some(n => ['hurt', 'level'].includes(n)), 'no plank and no sail down there');
  assert.ok(loudest('stone') < loudest('hit') && makeFx(S, 'stone').length < 0.15 * S.rate, `the rock is heard often, so it is short and quieter than the thunk: ${loudest('stone')} dB`);
  const { f, sound } = setUp(), px = 16, map = { w: 7, h: 1, px, block: [WALL, 0, THING, WATER, DOOR, CRACK, STONE] }, s = { map, gold: 0, me: { x: 24, y: 8 }, ev: [] }; sound.wake();
  const heard = (x, k = 'spark') => { f.ctx.currentTime += 5; s.ev = [{ k, x, y: 8 }]; sound.cave(s); const { last } = sound.now; return Object.keys(last).filter(n => last[n] === f.ctx.currentTime).join(); };
  for (const x of [15, 88, 104, -3]) assert.equal(heard(x), 'stone', `at ${x}: rock, a cracked wall, a boulder, beyond the edge`);
  for (const x of [24, 40, 56, 72]) assert.equal(heard(x), 'hit', `at ${x}: a creature, a crate, over the water, a door`);
  for (const x of [15, 24, 72]) assert.equal(heard(x, 'spent'), '', `at ${x}: a shot that hit nothing is silent`);
  assert.equal(heard(15, 'ouch'), 'ouch', 'only a shot'); assert.equal(heard(24, 'sharper'), 'whet');
});

// The rogue wave on the real sea, a frame at a time as main.js does. `log`: when the water draws back, when it breaks and when it rolls.
const openWater = wild => run(d => { d.hazards.enabled = wild; d.hazards.rocks.fromSec = d.hazards.tornado.fromSec = 1e6; d.caps.maxAlive = [0, 0, 0]; d.weapons.deckCannons.rangePx = 0; d.flotsam.maxOnSea = 0; }, { waves: true, wildSec: 0, god: true });
function rogue() {
  const { f, sound } = setUp(), sim = openWater(true); sound.wake(); f.ctx.currentTime = 1;
  const log = [], seen = { swell: sound.now.last.swell, crash: sound.now.last.crash }; let rolls = false;
  const hear = () => { sound.sea(sim); sim.ev.n = 0; for (const n of ['swell', 'crash', 'wave']) if (sound.now.last[n] !== seen[n]) { seen[n] = sound.now.last[n]; log.push([n, sim.tick]); } };
  return { f, sound, sim, log, frame: (stopped = false) => { f.ctx.currentTime += 1 / 60; if (!stopped) { step(sim, {}); const q = sim.wild.wave; if (!rolls && q && q.age >= q.ticks) { rolls = true; log.push(['due', sim.tick]); } } hear(); }, hear };
}
const only = (log, n) => log.filter(e => e[0] === n).map(e => e[1]);

test('SND-1 the rogue wave: the water draws back when its path shows, and it breaks when the wave itself rolls, however long the game stood still', () => {
  const W = DATA.hazards.wave, HZ = DATA.sim.tickHz;
  assert.deepEqual([S.sea.WAVE, S.breaks, S.sea.WHIRL, S.sea.WHIRL_OUT], ['swell', 'crash', 'wave', 'wave'], 'a whirlpool has the whole of it');
  assert.ok(Math.abs(loudest('swell') - loudest('wave')) < 1, `the warning is as loud as the wave: ${loudest('swell')} and ${loudest('wave')} dB`);
  const whole = makeFx(S, 'wave'), end = makeFx(S, 'crash'), from = Math.round(0.85 * S.rate), tail = Math.ceil(0.88 * S.rate) - from; let most = 0;
  assert.ok(Math.abs(whole.length - from - end.length) <= 1 && end[0] < 0.02 && end.subarray(0, 0.05 * S.rate).some(v => Math.abs(v) > 0.05), 'it starts at once');
  for (let i = tail; i < end.length - 1; i++) most = Math.max(most, Math.abs(end[i] - whole[from + i])); assert.ok(most < 1e-6, `the owner's Breaker, from where it breaks: ${most}`);
  for (const stops of [[], [30], [0, 100, W.warnSec * HZ - 1]]) { // a pause or a card pick so many ticks after its path showed
    const t = rogue(); let ticks = -1;
    for (let i = 0; i < 6 * HZ; i++) { t.frame(); if (only(t.log, 'swell').length) ticks++; if (stops.includes(ticks)) { const n = t.log.length; for (let k = 0; k < 900; k++) t.frame(true); assert.equal(t.log.length, n, 'nothing while the game stands still'); } }
    const [swell] = only(t.log, 'swell'), [due] = only(t.log, 'due');
    assert.deepEqual([only(t.log, 'swell').length, only(t.log, 'crash'), only(t.log, 'wave')], [1, [due], []]); assert.ok(Math.abs(due - swell - W.warnSec * HZ) <= 1, `${due - swell} ticks`);
  }
});

test('SND-1 a wave that never rolls doesn\'t break: the run ends, another begins, or one is taken up with the wave on its way', () => {
  const HZ = DATA.sim.tickHz, half = () => { const t = rogue(); for (let i = 0; i < 1.5 * HZ; i++) t.frame(); assert.equal(only(t.log, 'swell').length, 1); return t; };
  { const t = half(); for (let i = 0; i < 6 * HZ; i++) t.frame(true); assert.equal(only(t.log, 'crash').length, 0, 'the run ended'); }
  { const t = half(), calm = openWater(false); calm.ev.n = 0; t.sound.sea(calm); t.sound.sea({ ...calm, wild: null }); const n = t.sound.now.last.crash; assert.equal(n, undefined, 'another run'); t.sound.sea(t.sim); t.frame(); assert.equal(t.sound.now.last.crash, undefined); }
  { const t = half(); while (t.sim.wild.wave.age < t.sim.wild.wave.ticks) { step(t.sim, {}); t.sim.ev.n = 0; } for (let i = 0; i < 20; i++) step(t.sim, {}); t.sim.ev.n = 0; const { f, sound } = setUp(); sound.wake(); f.ctx.currentTime = 1; sound.sea(t.sim); assert.equal(sound.now.last.crash, undefined, 'taken up with the wave rolling'); }
  { const t = half(); t.sound.toggle('fx'); for (let i = 0; i < 30; i++) t.frame(); t.sound.toggle('fx'); for (let i = 0; i < 3 * HZ; i++) t.frame(); assert.deepEqual(only(t.log, 'crash'), only(t.log, 'due'), 'the sound switched off and on in between'); }
  { const t = half(); t.sound.toggle('fx'); while (!only(t.log, 'due').length) t.frame(); for (let i = 0; i < 20; i++) t.frame(); t.sound.toggle('fx'); for (let i = 0; i < HZ; i++) t.frame(); assert.deepEqual(only(t.log, 'crash'), [], 'switched on after it broke: not late'); }
});

test('SND-1 the Wheel is heard only when it stops', () => {
  const src = read('js/tavern-ui.js'), end = src.slice(src.indexOf('function endSpin()'), src.indexOf('// Called every frame'));
  assert.match(end, /spin\.done = true[\s\S]*hear\('chest'\)/);
  assert.equal(src.split("hear('chest')").length, 2);
});

test('SND-2 no sound before a touch; it stops out of sight, comes back, and asks to respect the silent switch', () => {
  const { f, sound } = setUp();
  assert.equal(sound.play('coin'), false); at(sound, 'title');
  assert.equal(f.made.length, 0, 'nothing is even opened');
  sound.wake(); assert.equal(f.ctx.state, 'running'); assert.equal(sound.play('coin'), true);
  sound.wake(); assert.equal(f.made.length, 1, 'one is enough');
  sound.sleep(); assert.equal(f.ctx.state, 'suspended'); f.ctx.currentTime = 9; assert.equal(sound.play('coin'), false);
  sound.wake(); assert.equal(sound.play('coin'), true);
  assert.match(read('js/sound.js'), /audioSession\.type = 'ambient'/);
  assert.match(read('js/sound.js'), /visibilitychange', \(\) => \{ if \(document\.hidden\) sound\.sleep\(\); else sound\.wake\(\)/);
});

test('SND-3 sound and music are switched apart, on until switched off, kept on the phone and never in the progress', () => {
  const m = new Map(), store = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  assert.deepEqual(loadSoundPrefs(store, DATA), { fx: true, music: true });
  const code = progressCode(store, DATA);
  saveSoundPrefs(store, DATA, { fx: true, music: false });
  assert.deepEqual(loadSoundPrefs(store, DATA), { fx: true, music: false });
  assert.equal(progressCode(store, DATA), code); assert.equal(m.has(DATA.save.key), false); assert.notEqual(S.key, DATA.save.key);
  const copy = playtestStorage(store, DATA); copy.useCopy(true, true); assert.deepEqual(loadSoundPrefs(store, DATA), { fx: true, music: false });
  for (const bad of ['', 'null', '[]', '7', '{oops']) { m.set(S.key, bad); assert.deepEqual(loadSoundPrefs(store, DATA), { fx: true, music: true }, bad); }
  for (const none of [null, { getItem() { throw new Error('private'); }, setItem() { throw new Error('private'); } }]) { assert.deepEqual(loadSoundPrefs(none, DATA), { fx: true, music: true }); saveSoundPrefs(none, DATA, { fx: false, music: false }); }

  const { f, sound, kept } = setUp(); sound.wake(); untilTune(f, sound, 'title', 'harbour');
  sound.toggle('music'); assert.equal(f.log[0].stopped, f.ctx.currentTime, 'the music stops at once'); at(sound, 'title'); assert.equal(sound.now.tune, ''); assert.equal(sound.play('coin'), true, 'sounds go on');
  sound.toggle('fx'); assert.equal(f.ctx.state, 'suspended', 'both off: nothing runs'); assert.deepEqual(kept, [{ fx: true, music: false }, { fx: false, music: false }]);
  sound.toggle('music'); assert.equal(f.ctx.state, 'running'); untilTune(f, sound, 'title', 'harbour'); assert.equal(sound.play('hurt'), false, 'music alone');
  const html = read('index.html');
  for (const id of ['title', 'pause', 'cavepause']) { const at = html.indexOf(`<section id="${id}"`), part = html.slice(at, html.indexOf('</section>', at)); for (const k of ['fx', 'music']) assert.ok(part.includes(`data-snd="${k}"`), `${id}: ${k}`); }
});

// Every screen, by whose music it has (the owner, 2026-12-30). `either`: they open from the title and from the island, and keep what plays there.
const SCREENS = {
  title: ['title', 'playtest', 'storm', 'full', 'move', 'backups', 'account', 'update', 'news'], island: ['island', 'museum', 'combos', 'cat'],
  port: ['port', 'shop', 'bottle', 'tavern', 'tide', 'wheel', 'wheelPick', 'bones', 'kegs', 'wager'],
  either: ['ships', 'shipyard', 'fittings', 'hauls', 'captains', 'voyage', 'log', 'caveStart', 'sail', 'strength', 'kept'],
  sea: ['play', 'paused', 'levelUp', 'chest', 'treasure'], cave: ['cave', 'caveAsk', 'caveDeal', 'cavePaused'], '': ['over', 'caveOver', 'quitting'],
};
const FROM = ['', 'title', 'island', 'port', 'sea', 'boss', ADMIRAL, 'cave'];

test('SND-4 the tunes of each place are the owner\'s picks, and every tune is heard somewhere', () => {
  assert.deepEqual(S.turns, { title: ['harbour', 'steel'], island: ['steel'], port: ['port', 'port2', 'port3', 'port4'], sea: ['sea', 'sea2', 'sea3', 'sea4'], boss: BOSSES, [ADMIRAL]: ['ghost'], cave: ['cave', 'cave2', 'cave3'] });
  assert.deepEqual([...new Set(Object.values(S.turns).flat())].sort(), Object.keys(S.tunes).sort());
  assert.ok(ADMIRAL in DATA.whirlBosses); assert.equal(S.caveTuneLevels, 5);
});

test('SND-4 SND-8 each screen has the music of its place, bosses have theirs, and a run\'s end has none', () => {
  const sim = { phase: 'waves', arena: null }, cave = { data: DATA, foes: [{ kind: golem, awake: false }] }, all = Object.values(SCREENS).flat();
  const src = read('js/main.js'), modes = [...src.slice(src.indexOf('const screens = {'), src.indexOf('let shownMode')).matchAll(/(\w+): '/g)].map(m => m[1]);
  assert.deepEqual([...new Set([...modes, 'play', 'cave', 'island', 'quitting'])].filter(m => m !== 'rotate').sort(), [...all].sort(), 'a new screen says here whose music it has');
  const turned = [...read('js/flow.js').matchAll(/set\(f, '(\w+)'\)/g)].map(m => m[1]); for (const m of turned) assert.ok(m === 'rotate' || all.includes(m), m);
  for (const from of FROM) for (const [place, list] of Object.entries(SCREENS)) for (const m of list) {
    const want = place !== 'either' ? place : from === 'island' ? 'island' : 'title';
    assert.equal(tuneFor(S, m, null, sim, cave, from), want, `${m}, after '${from}'`); assert.equal(tuneFor(S, 'rotate', m, sim, cave, from), want, `${m} with the phone upright`);
  }
  assert.equal(tuneFor(S, 'rotate', null, sim, null, ''), 'title');
  for (const m of SCREENS.sea) {
    assert.equal(tuneFor(S, m, null, fort, null, 'sea'), 'boss');
    for (const id of Object.keys(DATA.whirlBosses)) assert.equal(tuneFor(S, m, null, whirl(id), null, 'sea'), id === ADMIRAL ? ADMIRAL : 'boss', `${m}: ${id}`);
  }
  cave.foes[0].awake = true; for (const m of SCREENS.cave) for (const s of [sim, null, whirl(ADMIRAL)]) assert.equal(tuneFor(S, m, null, s, cave, 'cave'), 'boss', 'a cave boss, also after a run that ended at the Admiral\'s');
  for (const id of [ADMIRAL, 'kraken', 'skeletonShip']) assert.equal(tuneFor(S, 'play', null, meet(id, { leg: 3 }), null, 'sea'), id === ADMIRAL ? ADMIRAL : 'boss', `the real ${id}`);
  const flow = createFlow(); flowEvent(flow, 'start'); flowEvent(flow, 'portrait'); assert.equal(tuneFor(S, flow.mode, flow.before, sim, null, 'sea'), 'sea', 'turning the phone changes nothing');
});

test('SND-4 the title, the port and the sea take turns, one a visit; the island always has the steel drums', () => {
  for (const [place, list] of [['title', ['harbour', 'steel', 'harbour', 'steel', 'harbour']], ['island', Array(5).fill('steel')], ['port', ['port', 'port2', 'port3', 'port4', 'port']], ['sea', ['sea', 'sea2', 'sea3', 'sea4', 'sea']], [ADMIRAL, Array(5).fill('ghost')]]) assert.deepEqual([0, 1, 2, 3, 4].map(v => tuneOf(S, place, v, 9)), list, place);
  const { f, sound } = setUp(), sunk = { sim: { ending: 'sunk' } }; sound.wake(); untilTune(f, sound, 'title', 'harbour'); untilTune(f, sound, 'play', 'sea'); untilTune(f, sound, 'port', 'port'); untilTune(f, sound, 'play', 'sea2'); untilTune(f, sound, 'port', 'port2');
  for (const m of SCREENS.port) { for (let i = 0; i < 90; i++) { f.ctx.currentTime += 1 / 60; at(sound, m); } assert.equal(sound.now.tune, 'port2', `${m} is the same visit`); }
  untilTune(f, sound, 'play', 'sea3'); untilTune(f, sound, 'over', '', sunk); untilTune(f, sound, 'play', 'sea4'); // "Sail again" from the results
  untilTune(f, sound, 'over', '', sunk); untilTune(f, sound, 'title', 'steel'); untilTune(f, sound, 'play', 'sea'); untilTune(f, sound, 'over', '', sunk); untilTune(f, sound, 'island', 'steel'); untilTune(f, sound, 'title', 'harbour');
});

test('SND-4 screens that open from the title and the island keep the music that plays there; the steel drums go on from one to the other', () => {
  const start = first => { const f = setUp(); f.sound.wake(); untilTune(f.f, f.sound, first, first === 'title' ? 'harbour' : 'steel'); return { ...f, on: () => f.f.log.filter(s => s.loop).length, go: (mode, name, n) => { for (let i = 0; i < 90; i++) { f.f.ctx.currentTime += 1 / 60; at(f.sound, mode); } assert.equal(f.sound.now.tune, name, mode); assert.equal(f.f.log.filter(s => s.loop).length, n, `${mode}: nothing starts again`); assert.equal(f.f.log.filter(s => s.loop)[n - 1].stopped, undefined); } }; };
  for (const [first, name] of [['title', 'harbour'], ['island', 'steel']]) { const k = start(first); for (const m of [...SCREENS.either, first]) k.go(m, name, 1); }
  const k = start('island');
  untilTune(k.f, k.sound, 'title', 'harbour'); untilTune(k.f, k.sound, 'island', 'steel'); const n = k.on();
  for (const m of ['title', 'shipyard', 'ships', 'title', 'island', 'museum', 'island']) k.go(m, 'steel', n); // the title's turn for the steel drums: they go on
  const over = setUp(); over.sound.wake(); untilTune(over.f, over.sound, 'play', 'sea'); untilTune(over.f, over.sound, 'over', '', { sim: { ending: 'sunk' } }); untilTune(over.f, over.sound, 'shipyard', 'harbour'); // from the results it counts as the title
});

test('SND-4 one tune at a time, going round; the last one fades out; each starts from its own notes', () => {
  const { f, sound } = setUp(); sound.wake(); for (const [mode, name] of [['title', 'harbour'], ['play', 'sea'], ['port', 'port'], ['play', 'sea2'], ['port', 'port2'], ['play', 'sea3'], ['port', 'port3'], ['play', 'sea4'], ['port', 'port4'], ['play', 'sea'], ['port', 'port'], ['island', 'steel']]) untilTune(f, sound, mode, name);
  assert.equal(f.log.length, 12); assert.ok(f.log.every(s => s.loop)); const names = ['harbour', 'sea', 'port', 'sea2', 'port2', 'sea3', 'port3', 'sea4', 'port4', 'sea', 'port', 'steel']; f.log.forEach((s, i) => assert.equal(s.buffer.length, Math.round(tuneSec(S.tunes[names[i]]) * S.rate), names[i]));
  for (let k = 0; k < 11; k++) {
    const [a, b] = [f.log[k], f.log[k + 1]];
    assert.deepEqual(a.to.gain.ramp, [0, a.stopped], 'it fades to nothing'); assert.ok(b.at >= a.stopped, 'and only then the next starts');
  }
  assert.ok(f.log[1].stopped > f.log[1].at && f.log[11].stopped === undefined);
  const from = f.ctx.currentTime; at(sound, 'over', { sim: { ending: 'sunk' } }); assert.ok(Math.abs(f.log.find(s => s.loop && s.stopped > from).stopped - from - S.fadeSec) < 1e-9, 'the fade lasts as long as it says');
});

test('SND-4 at sea the tune changes about every five minutes, where it comes round; a boss or a port in between starts them anew', () => {
  assert.equal(S.seaTuneSec, 300); const long = name => Math.round(tuneSec(S.tunes[name]) * S.rate) / S.rate;
  const on = (f, sound, mode, sec, more) => { for (let i = 0; i < sec * 60; i++) { f.ctx.currentTime += 1 / 60; at(sound, mode, more); } }, loops = f => f.log.filter(s => s.loop);
  { // all four go by, each for a whole number of rounds, and nothing in between, on a phone that does three pieces of work a frame
    const { f, sound } = setUp({ fx: false, music: true }, { piece: 1 }); sound.wake(); untilTune(f, sound, 'play', 'sea'); on(f, sound, 'play', 1700); const l = loops(f), names = ['sea', 'sea2', 'sea3', 'sea4', 'sea', 'sea2'];
    assert.equal(l.length, 6); assert.equal(sound.now.tune, 'sea2');
    for (let i = 0; i < 5; i++) {
      const L = long(names[i]), sec = l[i].stopped - l[i].at, rounds = Math.round(sec / L); assert.equal(l[i].buffer.length, Math.round(tuneSec(S.tunes[names[i]]) * S.rate));
      assert.ok(Math.abs(sec - rounds * L) <= 1 / 60 + 1e-6, `${names[i]}: it ends where it comes round (${sec} s)`); assert.ok(Math.abs(sec - S.seaTuneSec) <= L / 2 + 0.1, `about five minutes: ${sec}`);
      assert.ok(l[i + 1].at - l[i].stopped >= 0 && l[i + 1].at - l[i].stopped <= 1 / 60 + 1e-6, 'the next one is ready'); assert.deepEqual(l[i].to.gain.ramp, [0, l[i].stopped]);
    }
  }
  { // a boss at four minutes: after it the next one, for its own five minutes; a pause doesn't change the tune
    const { f, sound } = setUp({ fx: false, music: true }); sound.wake(); untilTune(f, sound, 'play', 'sea'); on(f, sound, 'play', 240); nextTune(f, sound, 'play', { sim: fort }); on(f, sound, 'play', 400, { sim: fort }); assert.ok(BOSSES.includes(sound.now.tune) && loops(f).length === 2, 'a boss keeps its own, however long');
    untilTune(f, sound, 'play', 'sea2'); on(f, sound, 'play', 240); assert.equal(sound.now.tune, 'sea2'); on(f, sound, 'paused', 400); assert.equal(sound.now.tune, 'sea2', 'not under a pause'); assert.equal(loops(f).length, 3);
    on(f, sound, 'play', long('sea2') + 1); assert.equal(sound.now.tune, 'sea3', 'but the next time it comes round'); const l = loops(f)[2]; assert.ok(Math.abs((l.stopped - l.at) / long('sea2') % 1) < 0.001);
    untilTune(f, sound, 'port', 'port'); on(f, sound, 'port', 700); untilTune(f, sound, 'play', 'sea4', undefined); assert.equal(loops(f).length, 6, 'only the sea does this');
  }
  for (const [mode, name, more] of [['title', 'harbour'], ['island', 'steel'], ['cave', 'cave', { cave: { level: 1, foes: [], data: DATA } }], ['play', 'ghost', { sim: whirl(ADMIRAL) }]]) { const { f, sound } = setUp({ fx: false, music: true }); sound.wake(); untilTune(f, sound, mode, name, more); on(f, sound, mode, 700, more); assert.equal(loops(f).length, 1, name); }
});

test('SND-4 the caves change their tune every five levels', () => {
  assert.deepEqual([1, 5, 6, 10, 11, 15, 16, 21, 25].map(l => tuneOf(S, 'cave', 7, l)), ['cave', 'cave', 'cave2', 'cave2', 'cave3', 'cave3', 'cave', 'cave2', 'cave2']);
  const { f, sound } = setUp(), cave = { level: 5, foes: [], data: DATA }; sound.wake(); untilTune(f, sound, 'title', 'harbour'); untilTune(f, sound, 'cave', 'cave', { cave }); cave.level = 6; untilTune(f, sound, 'cave', 'cave2', { cave });
  untilTune(f, sound, 'cavePaused', 'cave2', { cave }); untilTune(f, sound, 'island', 'steel');
  sound.toggle('music'); at(sound, 'island'); sound.toggle('music'); untilTune(f, sound, 'port', 'port');
  untilTune(f, sound, 'over', '', { sim: { ending: 'sunk' } }); untilTune(f, sound, 'title', 'steel');
});

test('SND-4 the bosses\' draw: none comes back before all five were heard, never one twice running, and each as often as the others', () => {
  const firsts = {}, seconds = {}, N = 2000;
  for (let seed = 1; seed <= N; seed++) {
    const bag = shuffler(BOSSES, dice(seed)), got = Array.from({ length: 20 }, () => bag.next());
    for (let i = 0; i < 20; i += 5) assert.deepEqual(got.slice(i, i + 5).sort(), BOSSES, `seed ${seed}: all five`);
    for (let i = 1; i < 20; i++) assert.notEqual(got[i], got[i - 1], `seed ${seed}: twice running`);
    firsts[got[0]] = (firsts[got[0]] || 0) + 1; seconds[got[7]] = (seconds[got[7]] || 0) + 1;
  }
  for (const n of [firsts, seconds]) for (const b of BOSSES) assert.ok(Math.abs(n[b] / N - 1 / 5) < 0.04, `${b}: ${n[b]} of ${N}`);
  for (const v of [0, 0.999999]) { const bag = shuffler(BOSSES, () => v), got = Array.from({ length: 10 }, () => bag.next()); assert.deepEqual([...new Set(got.slice(0, 5))].sort(), BOSSES); assert.notEqual(got[4], got[5]); }
  for (let seed = 1; seed <= 200; seed++) for (let k = 0; k <= 5; k++) { // the Admiral's tune, heard at his own fight after k others, counts as heard
    const bag = shuffler(BOSSES, dice(seed)), before = Array.from({ length: k }, () => bag.next()); bag.heard('ghost'); const after = Array.from({ length: 5 }, () => bag.next());
    assert.notEqual(after[0], 'ghost', 'not again at once'); const left = BOSSES.filter(b => b !== 'ghost' && !before.includes(b)); assert.deepEqual(after.slice(0, left.length).sort(), left, 'first what was not heard yet');
  }
  const bag = shuffler(BOSSES, dice(5)), same = shuffler(BOSSES, dice(5)); same.heard('sea'); assert.deepEqual(Array.from({ length: 9 }, () => bag.next()), Array.from({ length: 9 }, () => same.next()), 'other tunes don\'t matter');
});

test('SND-4 Fort Barnacle, the whirlpool and an awake cave boss draw from the same five; the Ghost Admiral always has the ghost ship', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const { f, sound } = setUp(undefined, undefined, dice(seed)); sound.wake();
    const fights = [['play', { sim: fort }], ['play', { sim: whirl('kraken') }], ['cave', { cave: den() }], ['play', { sim: whirl('skeletonShip') }], ['cave', { cave: den(), sim: whirl(ADMIRAL) }]], got = [];
    const lull = () => { for (let i = 0; i < 5; i++) { f.ctx.currentTime += 1 / 60; at(sound, 'play'); } };
    for (const [mode, more] of fights) { got.push(nextTune(f, sound, mode, more)); lull(); }
    assert.deepEqual([...got].sort(), BOSSES, `seed ${seed}: ${got}`);
    for (let k = 0; k < 2; k++) { assert.equal(nextTune(f, sound, 'play', { sim: whirl(ADMIRAL) }), 'ghost'); lull(); }
    assert.notEqual(nextTune(f, sound, 'play', { sim: fort }), 'ghost', 'not straight after the Admiral');
    const one = setUp(undefined, undefined, dice(seed)), rest = []; one.sound.wake(); // the Admiral first: his counts as heard, so the next four are the other four
    for (const boss of [ADMIRAL, 'kraken', 'davyJones', 'kraken', 'skeletonShip']) { rest.push(nextTune(one.f, one.sound, 'play', { sim: whirl(boss) })); for (let i = 0; i < 5; i++) { one.f.ctx.currentTime += 1 / 60; at(one.sound, 'play'); } }
    assert.equal(rest[0], 'ghost'); assert.deepEqual(rest.sort(), BOSSES, `seed ${seed}`);
  }
  const { f, sound } = setUp(), got = []; sound.wake(); // a run that ends at the boss, and the next one that starts there
  for (let k = 0; k < 5; k++) { got.push(nextTune(f, sound, 'play', { sim: fort })); for (let i = 0; i < 5; i++) { f.ctx.currentTime += 1 / 60; at(sound, 'over', { sim: { ending: 'sunk' } }); } }
  assert.deepEqual(got.sort(), BOSSES, 'each run has its own draw');
});

test('SND-4 a boss keeps its tune for the whole fight: a pause, a level, a chest, the phone upright, and the music off and on', () => {
  for (const [sim, cave, modes] of [[fort, null, SCREENS.sea], [whirl('kraken'), null, SCREENS.sea], [whirl(ADMIRAL), null, SCREENS.sea], [null, den(), SCREENS.cave]]) for (let seed = 1; seed <= 6; seed++) {
    const { f, sound } = setUp(undefined, undefined, dice(seed)), home = cave ? 'cave' : 'play', more = { sim, cave }; sound.wake();
    const name = nextTune(f, sound, home, more), starts = () => f.log.filter(s => s.loop).length;
    for (const m of [...modes, home]) for (const [mode, before] of [[m, null], ['rotate', m], [m, null]]) for (let i = 0; i < 60; i++) { f.ctx.currentTime += 1 / 60; at(sound, mode, { ...more, before }); assert.equal(sound.now.tune, name, `${mode} ${before}`); }
    assert.equal(starts(), 1, 'it never starts again');
    for (const which of [['music'], ['fx', 'music']]) { for (const w of which) sound.toggle(w); for (let i = 0; i < 30; i++) at(sound, home, more); assert.equal(sound.now.tune, ''); for (const w of which) sound.toggle(w); assert.equal(nextTune(f, sound, home, more), name, `${which} off and on`); }
  }
  const { f, sound } = setUp({ fx: true, music: false }); sound.wake(); // fights without music use up none of the five
  for (let k = 0; k < 3; k++) for (const s of [fort, { phase: 'waves', arena: null }]) for (let i = 0; i < 10; i++) { f.ctx.currentTime += 1 / 60; at(sound, 'play', { sim: s }); }
  sound.toggle('music'); const got = []; for (let k = 0; k < 5; k++) { got.push(nextTune(f, sound, 'play', { sim: fort })); for (let i = 0; i < 5; i++) { f.ctx.currentTime += 1 / 60; at(sound, 'play'); } } assert.deepEqual(got.sort(), BOSSES);
});

test('SND-5 the same sound waits its gap, a crowd is capped, and what matters is always heard', () => {
  const last = { hit: 1 };
  assert.equal(mayPlay(S, last, 0, 'hit', 1 + S.fx.hit.gapSec / 2), false); assert.equal(mayPlay(S, last, 0, 'hit', 1 + S.fx.hit.gapSec + 0.001), true);
  assert.equal(mayPlay(S, {}, S.mostAtOnce, 'hit', 1), false); assert.equal(mayPlay(S, {}, S.mostAtOnce - 1, 'hit', 1), true);
  for (const n of ['hurt', 'level', 'chest', 'horn', 'thunder', 'win', 'lose']) assert.equal(mayPlay(S, {}, 99, n, 1), true, n);
  const { f, sound } = setUp({ fx: true, music: false }); sound.wake();
  for (let i = 0; i < 40; i++) { f.ctx.currentTime = i; sound.play('hit'); }
  assert.equal(f.log.length, S.mostAtOnce); f.log[0].onended(); f.ctx.currentTime = 99; assert.equal(sound.play('hit'), true, 'one ended: room for one');
});

test('SND-6 the music is quieter under a pause, a pick or a question', () => {
  const { f, sound } = setUp(); let out = null; const make = f.Context.prototype.createGain; const gains = []; f.Context.prototype.createGain = function () { const g = make.call(this); gains.push(g); return g; };
  sound.wake(); out = gains[1];
  at(sound, 'play'); assert.equal(out.gain.value, S.musicVol);
  for (const m of ['paused', 'levelUp', 'chest', 'cavePaused', 'caveAsk', 'caveDeal', 'rotate']) { assert.ok(isQuiet(m)); at(sound, m, { before: 'play', cave: { data: DATA, foes: [] } }); assert.equal(out.gain.value, S.musicVol * S.quietTimes, m); at(sound, 'play'); assert.equal(out.gain.value, S.musicVol); }
});

test('SND-7 in the cave what is far away is quieter, then silent', () => {
  assert.equal(nearness(S, 0), 1); assert.equal(nearness(S, S.nearPx), 1); assert.equal(nearness(S, (S.nearPx + S.farPx) / 2), 0.5); assert.equal(nearness(S, S.farPx + 50), 0);
  const { f, sound } = setUp(); sound.wake();
  sound.cave({ ev: [{ k: 'burst', x: S.farPx + 1, y: 0 }], gold: 0, me: { x: 0, y: 0 } }); assert.equal(f.log.length, 0);
  const heard = x => { f.ctx.currentTime += 5; const n = f.log.length; sound.cave({ ev: [{ k: 'burst', x, y: 0 }], gold: 0, me: { x: 0, y: 0 } }); assert.equal(f.log.length, n + 1); return f.log[n].to.gain.value; };
  const near = heard(50), half = heard((S.nearPx + S.farPx) / 2), far = heard(S.farPx - 7);
  assert.equal(near, S.fxVol, 'near: straight to the sounds'); assert.ok(Math.abs(half - 0.5) < 1e-9 && Math.abs(far - 0.05) < 1e-9, `${half} ${far}`);
});

test('SND-8 a run and a trip end with a win or a loss, once, also when the phone is turned meanwhile', () => {
  const which = (mode, more) => { const { f, sound } = setUp({ fx: true, music: false }); sound.wake(); at(sound, 'play'); at(sound, mode, more); at(sound, mode, more); at(sound, 'rotate', { ...more, before: mode }); f.ctx.currentTime = 9; at(sound, mode, more); assert.equal(f.log.length, 1); return f.log[0].buffer.length; };
  const len = n => makeFx(S, n).length;
  assert.equal(which('over', { sim: { ending: 'victory' } }), len('win')); assert.equal(which('over', { sim: { ending: 'sunk' } }), len('lose'));
  assert.equal(which('caveOver', { cave: { ending: 'out' } }), len('win')); assert.equal(which('caveOver', { cave: { ending: 'dead' } }), len('lose'));
});

test('SND-9 every sound is clean: heard, never too loud, and it ends without a click', () => {
  for (const n of Object.keys(S.fx)) {
    const a = makeFx(S, n), peak = a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(a.every(Number.isFinite), n); assert.ok(peak > 0.05 && peak <= S.loudest + 1e-6, `${n}: ${peak}`); assert.ok(Math.abs(a[0]) < 0.02 && Math.abs(a[a.length - 1]) < 0.02, n);
    assert.ok(S.fx[n].layers.every(l => waveNames.includes(l.wave) && l.sec > 0 && l.vol > 0)); assert.ok(S.fx[n].gapSec > 0); assert.ok(a.length / S.rate < (n === 'lose' ? 2.6 : 2), n); // the owner's bell for a lost run: once a run, and nothing after it
  }
});

test('SND-9 the tunes: every voice keeps time, every note is in its key, the voices agree, and they are made in small bites', () => {
  assert.equal(pitch('A4'), 440); assert.ok(Math.abs(pitch('C4') - 261.63) < 0.01); assert.equal(pitch('Bb3'), pitch('A#3')); assert.throws(() => pitch('H2')); assert.throws(() => readNotes('A4:x'));
  const keys = { harbour: 'G A B C D E F#', port: 'E F# G A B C D D#', port2: 'F G A Bb A# C D E B C#', port3: 'D E F# G A B C#', port4: 'C D Eb D# F G A Bb A#', sea3: 'C D E F G A B Bb A#', sea4: 'F# G G# A B C# D E F', steel: 'C D E F G A B', sea2: 'E F# G A B C D', boss2: 'D D# Eb E F G A A# Bb C C#', boss3: 'D E F G A Bb B C C#', boss4: 'E F# G A B C D D#', ghost: 'C D D# Eb F F# G G# Ab A# Bb B', cave2: 'A B C D E F G G#', cave3: 'C D D# Eb F G G# Ab B', sea: 'D E F G A B C', boss: 'A B C D E F G G#', cave: 'E F G A B C D' };
  assert.deepEqual(Object.keys(S.tunes).sort(), Object.keys(keys).sort());
  for (const [name, T] of Object.entries(S.tunes)) {
    for (const [p, voices] of Object.entries(T.parts)) {
      assert.equal(new Set(voices.map(v => stepsIn(v.notes))).size, 1, `${name} ${p}: the voices are as long as each other`);
      for (const v of voices) { assert.ok(waveNames.includes(v.wave)); if (v.wave !== 'noise') for (const t of v.notes.split(/\s+/)) if (t[0] !== '-') assert.ok(keys[name].split(' ').includes(/^[A-G][#b]?/.exec(t)[0]), `${name}: ${t}`); }
      // Where the tune and the bass start a note together, they never rub a semitone apart.
      const [top, bass] = voices.map(v => readNotes(v.notes).filter(n => n.hz)); let met = 0;
      for (const a of top) for (const b of bass) if (a.at === b.at) { met++; const semis = Math.round(12 * Math.log2(a.hz / b.hz)) % 12; assert.ok(semis !== 1, `${name} ${p}, step ${a.at}`); }
      assert.ok(met >= 4, name);
    }
    let clock = 0, bites = 1; const job = startTune(S, name, () => (clock += 1)); let a; while (!(a = job.work(S.sliceMs))) bites++;
    assert.ok(bites > 10, `${name}: ${bites}`); assert.equal(a.length, Math.round(tuneSec(T) * S.rate)); assert.ok(tuneSec(T) > 15 && tuneSec(T) < 45, name);
    assert.ok(a.every(v => Number.isFinite(v) && Math.abs(v) <= S.loudest + 1e-6)); assert.ok(Math.abs(a[a.length - 1] - a[0]) < 0.08, `${name}: no click where it goes round`);
  }
});

// What a sound is, worked out the plain way: one sample at a time, each man of the crew by himself. The owner chose by these, so the game's quicker way has to come to the same.
const OVERTONES = { sine: [[1, 1]], tri: [[1, 0.88], [3, -0.098], [5, 0.035]], reed: [[1, 0.5], [2, 0.3], [3, 0.2], [4, 0.12], [6, 0.05]], square: [[1, 0.7], [3, 0.233], [5, 0.14], [7, 0.1], [9, 0.078]], flute: [[1, 0.85], [2, 0.16], [3, 0.05]], fiddle: [[1, 0.42], [2, 0.3], [3, 0.2], [4, 0.13], [5, 0.12], [6, 0.06], [7, 0.05]], crew: [[1, 0.15], [2, 0.23], [3, 0.17], [4, 0.07], [5, 0.03], [6, 0.01], [9, 0.01], [10, 0.012], [11, 0.008]] };
const SHAPES = Object.fromEntries(Object.entries(OVERTONES).map(([w, parts]) => [w, Float32Array.from({ length: 1024 }, (_, i) => parts.reduce((a, [n, v]) => a + v * Math.sin(Math.PI * 2 * n * i / 1024), 0))]));
// `many`: that many small copies, dealt out by a seed. The numbers are part of the sound the owner chose.
function copies(l) {
  let s = l.seed; const chance = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 2 ** 32;
  return !l.many ? [l] : Array.from({ length: l.many }, () => {
    const when = chance() ** 2, pitch = 2 ** ((chance() * 2 - 1) * (l.spread ?? 0.7)), long = 0.6 + 0.8 * chance(), loud = 0.25 + 0.75 * chance() ** 2;
    return { ...l, from: l.from * pitch, to: (l.to ?? l.from) * pitch, at: (l.at ?? 0) + l.over * when, sec: l.sec * long, vol: l.vol * loud * (1 - when / 2) };
  });
}
function plain(out, { wave, from, to = from, at = 0, sec, vol, pluck = true, q = 0, grow = 0, slide = 0 }) {
  const n = Math.max(2, Math.round(sec * S.rate)), start = Math.round(at * S.rate), rise = Math.min(n / 4, (slide ? 0.045 : 0.005) * S.rate), fall = Math.min(n / 3, 0.04 * S.rate);
  let phase = 0, held = 0, noise = q ? start * 7919 + 1 : 0x7a35, left = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n, hz = from * (to / from) ** k * (1 - slide * Math.exp(-i / S.rate / 0.04)); let v;
    if (wave !== 'noise') { phase += hz / S.rate * 1024; v = SHAPES[wave][phase & 1023]; }
    else if (q) { // a filter that rings at `hz`, the longer the higher q is
      const a = 2 * Math.PI * Math.min(hz / S.rate, 0.45), r = Math.exp(-a / 2 / q);
      noise = (Math.imul(noise, 1103515245) + 12345) >>> 0; v = 2 * r * Math.cos(a) * y1 - r * r * y2 + (noise / 2 ** 31 - 1) * Math.sin(a) * Math.sqrt(2 - 2 * r * r); y2 = y1; y1 = v;
    } else { if ((left -= hz / S.rate) <= 0) { left += 1; noise = (noise * 1103515245 + 12345) >>> 0; held += ((noise >>> 8) / 8388608 - 1 - held) * 0.7; } v = held; }
    out[(start + i) % out.length] += v * vol * Math.min(1, i / (grow ? grow * S.rate : q ? 8 : rise), (n - 1 - i) / fall) * (pluck ? (1 - k) ** 2 : 1 - 0.35 * k);
  }
}
const levelled = a => { const top = a.reduce((m, v) => Math.max(m, Math.abs(v)), 0); return top > S.loudest ? a.map(v => v * S.loudest / top) : a; };
const apart = (a, b) => { assert.equal(a.length, b.length); let most = 0; for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(a[i] - b[i])); return most; };

test('SND-9 the quick way to make a tune or a sound gives what the plain way gives; the crew are three men, a little apart, who slide up to their note', () => {
  for (const name of ['port', 'port2', 'port3', 'port4', 'sea3', 'cave3']) { // between them every wave there is
    const T = S.tunes[name], want = new Float32Array(Math.round(tuneSec(T) * S.rate)); let at = 0;
    for (const p of T.order) {
      for (const v of T.parts[p]) for (const n of readNotes(v.notes)) if (n.hz) for (const [off, late] of v.wave === 'crew' ? [[1, 0], [0.993, 0.02], [1.006, 0.035]] : [[1, 0]]) plain(want, { ...v, pluck: !!v.pluck, from: n.hz * off, at: (at + n.at) * T.stepSec + late, sec: n.steps * T.stepSec * (v.pluck ? 1.3 : 0.96), slide: v.wave === 'crew' ? 0.07 : 0 });
      at += stepsIn(T.parts[p][0].notes);
    }
    const most = apart(startTune(S, name).work(1e9), levelled(want)); assert.ok(most < 1e-5, `${name}: ${most}`);
  }
  assert.deepEqual([...new Set(['port', 'port2', 'sea3', 'cave3'].flatMap(n => Object.values(S.tunes[n].parts).flat().map(v => v.wave)))].sort(), [...waveNames].sort());
  for (const name of Object.keys(S.fx)) { const got = makeFx(S, name), from = Math.round(Math.min(...S.fx[name].layers.map(l => l.at ?? 0)) * S.rate), want = new Float32Array(from + got.length); for (const l of S.fx[name].layers.flatMap(copies)) plain(want, l); const most = apart(got.subarray(0, got.length - 1), levelled(want.subarray(from)).subarray(0, got.length - 1)); assert.ok(most < 1e-5, `${name}: ${most}`); }
});

test('SND-9 the next tune is made while the last one fades, so what is ready in time starts as soon as it is gone', () => {
  const { f, sound } = setUp(undefined, { piece: 0.1 }); sound.wake(); untilTune(f, sound, 'title', 'harbour');
  const from = f.ctx.currentTime; while (sound.now.tune !== 'port' && f.ctx.currentTime < from + 9) { f.ctx.currentTime += 1 / 60; at(sound, 'port'); }
  const gap = f.log.at(-1).at - f.log.at(-2).stopped; assert.equal(sound.now.tune, 'port'); assert.ok(gap >= 0 && gap <= 1 / 60 + 1e-9, `${gap} s of silence`);
});

test('SND-9 the port\'s next tune is made in the storm before it (or while the Floating Market is here), so it starts as soon as the sea\'s is gone', () => {
  const leg = (sound, f, sim, sec) => { for (let i = 0; i < sec * 60; i++) { f.ctx.currentTime += 1 / 60; at(sound, 'play', { sim }); } };
  const calm = { mode: 'sea', phase: 'waves', openSea: false, arena: null, seed: 5, leg: 1, market: null };
  const dock = (before, prefs) => { // the silence between the sea's tune and the port's, on a phone that does three pieces of work a frame
    const { f, sound } = setUp(prefs, { piece: 1 }); sound.wake(); leg(sound, f, calm, 9); leg(sound, f, before, 9);
    if (!prefs) assert.equal(sound.now.tune, 'sea', 'the sea\'s plays on');
    const from = f.ctx.currentTime; while (sound.now.tune !== 'port' && f.ctx.currentTime < from + 20) { f.ctx.currentTime += 1 / 60; at(sound, 'port', { sim: { ...before, mode: 'port' } }); }
    return prefs ? f.log.length : f.log.at(-1).at - f.log.at(-2).stopped;
  };
  for (const near of [{ ...calm, phase: 'storm' }, { ...calm, openSea: true, market: { state: 'here' } }]) { const gap = dock(near); assert.ok(gap >= 0 && gap <= 1 / 60 + 1e-9, `${gap} s of silence`); }
  for (const far of [calm, { ...calm, openSea: true, market: { state: 'waits' } }]) assert.ok(dock(far) > 1, 'not before it is near');
  assert.equal(dock({ ...calm, phase: 'storm' }, { fx: true, music: false }), 0, 'nothing is made with the music off');
});

test('SND-9 the last four tunes are kept, never without the one that plays or the one made ahead; going back to one of them makes nothing', () => {
  assert.equal(S.keepTunes, 4); const { f, sound } = setUp({ fx: false, music: true }); sound.wake();
  const kept = () => sound.now.kept, go = (mode, name, more) => { for (let i = 0; i < 3000 && sound.now.tune !== name; i++) { f.ctx.currentTime += 1 / 60; at(sound, mode, more); assert.ok(kept().length <= 4, kept().join()); } assert.equal(sound.now.tune, name); assert.ok(kept().includes(name)); };
  go('title', 'harbour'); go('play', 'sea'); go('port', 'port'); go('play', 'sea2'); assert.deepEqual(kept(), ['harbour', 'sea', 'port', 'sea2']);
  go('title', 'steel'); assert.deepEqual(kept(), ['sea', 'port', 'sea2', 'steel']); go('title', 'steel'); go('play', 'sea3'); go('island', 'steel'); assert.deepEqual(kept(), ['port', 'sea2', 'sea3', 'steel'], 'heard again, it is the last one'); assert.equal(f.buffers.length, 6, 'and not made again');
  go('port', 'port2'); go('title', 'harbour'); assert.equal(f.buffers.length, 8, 'one let go of is made again');
  // the Floating Market is here: the port's tune is made; then three bosses in a row, and it is still there
  const one = setUp({ fx: false, music: true }), near = { mode: 'sea', phase: 'waves', openSea: true, arena: null, seed: 5, leg: 1, market: { state: 'here' } }; one.sound.wake(); let made = 0;
  for (let k = 0; k < 4; k++) { for (let i = 0; i < 400; i++) { one.f.ctx.currentTime += 1 / 60; at(one.sound, 'play', { sim: near }); } if (!k) { assert.ok(one.sound.now.kept.includes('port')); } nextTune(one.f, one.sound, 'play', { sim: { ...near, arena: { boss: 'kraken' } } }); assert.ok(one.sound.now.kept.length <= 4 && one.sound.now.kept.includes('port') && one.sound.now.kept.includes(one.sound.now.tune), one.sound.now.kept.join()); }
  assert.equal(one.f.buffers.length, 9, 'four at sea, four bosses and the port\'s, each made once');
  made = one.f.buffers.length; for (let i = 0; i < 90; i++) { one.f.ctx.currentTime += 1 / 60; at(one.sound, 'port', { sim: { ...near, mode: 'port' } }); } assert.equal(one.sound.now.tune, 'port'); assert.equal(one.f.buffers.length, made, 'nothing to make on arriving');
  const { f: g, sound: bare } = (() => { const f = fake(); return { f, sound: createSound({ data: { ...DATA, sound: { ...S, keepTunes: 1 } }, prefs: { fx: false, music: true }, Context: f.Context, now: f.now, random: dice(1) }) }; })(); bare.wake();
  untilTune(g, bare, 'title', 'harbour'); untilTune(g, bare, 'play', 'sea', { sim: near }); for (let i = 0; i < 400; i++) { g.ctx.currentTime += 1 / 60; at(bare, 'play', { sim: near }); } assert.deepEqual(bare.now.kept, ['sea', 'port'], 'whatever the number, what plays and what is made ahead stay');
});

test('SND-9 the sounds are made ahead, a little each frame, once the music is there: none is made at the moment it is heard', () => {
  const long = Object.keys(S.fx).map(n => makeFx(S, n).length), slow = { piece: 1 }; // three pieces of work a frame
  const frames = (f, sound, n, each = () => {}) => { for (let i = 0; i < n; i++) { f.ctx.currentTime += 1 / 60; const had = f.buffers.length; at(sound, 'title'); each(f.buffers.length - had); } };
  const busy = setUp(undefined, slow); busy.sound.wake(); for (const [mode, phase, n] of [['title', 'waves', 900], ['play', 'waves', 900], ['play', 'storm', 900]]) for (let i = 0; i < n; i++) { busy.f.ctx.currentTime += 1 / 60; const had = busy.f.clock.ms; at(busy.sound, mode, { sim: { mode: 'sea', phase, arena: null } }); const took = busy.f.clock.ms - had; assert.ok(took <= 1 + S.sliceMs, `one frame, one bite: ${took}`); }
  const { f, sound } = setUp(undefined, slow); sound.wake(); untilTune(f, sound, 'title', 'harbour'); assert.equal(f.buffers.length, 1, 'the tune goes first');
  let quiet = 0, most = 0; frames(f, sound, 900, made => { assert.ok(made <= 1, 'at most one a frame'); quiet = made ? 0 : quiet + 1; if (f.buffers.length <= long.length) most = Math.max(most, quiet); });
  assert.deepEqual(f.buffers.slice(1).sort((a, b) => a - b), long.sort((a, b) => a - b), 'every sound, once'); assert.ok(most >= 5, `one of many layers is spread over frames too: ${most}`);
  for (const n of ['win', 'level', 'hurt', 'coin']) { assert.equal(sound.play(n), true); assert.equal(f.log.at(-1).buffer.length, makeFx(S, n).length); } assert.equal(f.buffers.length, 1 + long.length, 'they were ready');
  const early = setUp(undefined, slow); early.sound.wake(); assert.equal(early.sound.play('win'), true, 'one that is wanted before that is made there and then'); frames(early.f, early.sound, 2500); assert.equal(early.f.buffers.length, 1 + long.length, 'and not again');
  const off = setUp({ fx: false, music: true }, slow); off.sound.wake(); untilTune(off.f, off.sound, 'title', 'harbour'); frames(off.f, off.sound, 300); assert.equal(off.f.buffers.length, 1, 'none with the sound off');
  const alone = setUp({ fx: true, music: false }, slow); alone.sound.wake(); frames(alone.f, alone.sound, 900); assert.equal(alone.f.buffers.length, long.length, 'with the music off too');
});

test('SND-9 the player makes a tune in small bites too: never whole in one frame', () => {
  for (const [mode, name] of [['title', 'harbour'], ['play', 'sea']]) {
    const piece = 0.1, { f, sound } = setUp(undefined, { piece }); sound.wake(); // by the pretend clock: a fast machine would make the whole tune in `sound.sliceMs`
    for (let i = 0; i < 3; i++) { const had = f.clock.ms; at(sound, mode); const took = f.clock.ms - had; assert.ok(took >= S.sliceMs && took <= S.sliceMs + 2 * piece, `one bite a frame: ${took} ms`); assert.equal(sound.now.tune, '', `not after frame ${i + 1}`); assert.equal(f.buffers.length, 0); }
    untilTune(f, sound, mode, name);
  }
});

test('SND-10 an error from the browser\'s sound stops nothing: no error gets out, nothing is counted as playing, and the switches still work', () => {
  for (const breaks of ['createBuffer', 'createBufferSource', 'start']) for (const prefs of [{ fx: true, music: true }, { fx: false, music: true }]) {
    const { f, sound, kept } = setUp(prefs, { breaks }), sim = createRun(DATA, { seed: 3 }); sound.wake();
    for (let i = 0; i < 400; i++) { f.ctx.currentTime += 0.5; sim.ev.n = 0; emit(sim, EV.COIN, 0, 0, 1); sound.sea(sim); sound.cave({ ev: [{ k: 'swing', x: 0, y: 0 }], gold: i, me: { x: 0, y: 0 } }); sound.play('hurt'); at(sound, 'play', { sim }); }
    assert.equal(sound.now.playing, 0, breaks); assert.equal(f.log.length, 0); assert.equal(sound.now.tune, '');
    assert.equal(f.ctx.state, 'suspended', 'it is off'); sound.wake(); assert.equal(f.ctx.state, 'suspended', 'and stays off');
    if (prefs.fx) { const one = setUp({ fx: true, music: false }, { breaks }); one.sound.wake(); one.sound.cave({ ev: [{ k: 'swing', x: 0, y: 0 }], gold: 0, me: { x: 0, y: 0 } }); assert.equal(one.sound.now.playing, 0); assert.equal(one.f.ctx.state, 'suspended', 'the cave can be the first to find out'); }
    const was = sound.prefs.music; sound.toggle('music'); assert.equal(sound.prefs.music, !was); assert.equal(kept.length, 1);
  }
});

test('SND-10 sound only listens: the same run with and without it, and none in the browser stops nothing', () => {
  const run = sound => { const s = createRun(DATA, { seed: 11 }); for (let i = 0; i < 1800; i++) { step(s, botInput(s)); if (sound) { sound.sea(s); at(sound, 'play', { sim: s }); } s.ev.n = 0; } return fingerprint(s); };
  const { f, sound } = setUp(); sound.wake(); f.ctx.currentTime = 1;
  assert.equal(run(sound), run(null)); assert.ok(f.log.length > 0);
  const fight = (one, clock) => { const s = createRun(DATA, { seed: 11, bossAge: 0 }); for (let i = 0; i < 900; i++) { step(s, botInput(s)); if (one) { clock.currentTime += 1 / 60; one.sea(s); at(one, 'play', { sim: s }); } s.ev.n = 0; } return fingerprint(s); }, two = setUp(); two.sound.wake();
  assert.equal(fight(two.sound, two.f.ctx), fight(null)); assert.ok(BOSSES.includes(two.sound.now.tune), 'a boss\'s tune is drawn, and the fight goes as without it');
  for (const none of [setUp(undefined, { fails: true }).sound, createSound({ data: DATA, prefs: { fx: true, music: true }, Context: null })]) { none.wake(); none.wake(); none.play('coin'); at(none, 'play'); none.toggle('fx'); none.toggle('fx'); none.sleep(); }
  for (const file of readdirSync(new URL('../../web/engine/', import.meta.url))) assert.doesNotMatch(read(`engine/${file}`), /data\.sound|\/sound\.js|synth/, file);
});
