// SND-1 to SND-10: sound and music. Played here on a stand-in for the browser's sound.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { EV, createRun, step, emit, fingerprint } from '../../web/engine/sim.js';
import { makeRng, rand } from '../../web/engine/rng.js';
import { botInput } from '../../web/engine/bot.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';
import { makeFx, startTune, tuneSec, stepsIn, readNotes, pitch, waveNames } from '../../web/js/synth.js';
import { createSound, tuneFor, tuneOf, shuffler, isQuiet, mayPlay, nearness } from '../../web/js/sound.js';
import { loadSoundPrefs, saveSoundPrefs, playtestStorage, progressCode, emptySave } from '../../web/js/save.js';
import { meet } from './boss-kit.js';

const S = DATA.sound, read = f => readFileSync(new URL(`../../web/${f}`, import.meta.url), 'utf8');

const dice = seed => { const r = makeRng(seed); return () => rand(r); };
// A stand-in AudioContext: it notes what starts, and its clock moves only when told to.
function fake({ fails = false, breaks = '' } = {}) { // breaks: the one call that goes wrong
  const log = [], all = [], bad = name => { if (breaks === name) throw new Error(`${name} failed`); };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime(v, t) { this.ramp = [v, t]; }, setTargetAtTime(v) { this.value = v; } });
  class Context {
    constructor() { if (fails) throw new Error('no sound here'); this.state = 'suspended'; this.currentTime = 0; this.destination = {}; all.push(this); }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    createGain() { return { gain: param(), connect() {} }; }
    createDynamicsCompressor() { return { connect() {} }; }
    createBuffer(n, length) { bad('createBuffer'); const a = new Float32Array(length); return { length, getChannelData: () => a }; }
    createBufferSource() { bad('createBufferSource'); const ctx = this, src = { loop: false, connect(to) { src.to = to; }, start() { bad('start'); src.at = ctx.currentTime; log.push(src); }, stop(t) { src.stopped = t; } }; return src; }
  }
  return { Context, log, get ctx() { return all[0]; }, made: all };
}
function setUp(prefs = { fx: true, music: true }, opts, random = dice(1)) {
  const f = fake(opts), kept = [], sound = createSound({ data: DATA, prefs, keep: p => kept.push({ ...p }), Context: f.Context, random });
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
  either: ['ships', 'shipyard', 'fittings', 'hauls', 'captains', 'voyage', 'log', 'caveStart', 'sail', 'kept'],
  sea: ['play', 'paused', 'levelUp', 'chest', 'treasure'], cave: ['cave', 'caveAsk', 'caveDeal', 'cavePaused'], '': ['over', 'caveOver', 'quitting'],
};
const FROM = ['', 'title', 'island', 'port', 'sea', 'boss', ADMIRAL, 'cave'];

test('SND-4 the tunes of each place are the owner\'s picks, and every tune is heard somewhere', () => {
  assert.deepEqual(S.turns, { title: ['harbour', 'steel'], island: ['steel'], port: ['harbour2', 'harbour'], sea: ['sea', 'sea2'], boss: BOSSES, [ADMIRAL]: ['ghost'], cave: ['cave', 'cave2', 'cave3'] });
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

test('SND-4 the title and the sea take turns, one a visit; the island always has the steel drums; the port has its two', () => {
  for (const [place, list] of [['title', ['harbour', 'steel', 'harbour']], ['island', ['steel', 'steel', 'steel']], ['port', ['harbour2', 'harbour', 'harbour2']], ['sea', ['sea', 'sea2', 'sea']], [ADMIRAL, ['ghost', 'ghost', 'ghost']]]) assert.deepEqual([0, 1, 2].map(v => tuneOf(S, place, v, 9)), list, place);
  const { f, sound } = setUp(), sunk = { sim: { ending: 'sunk' } }; sound.wake(); untilTune(f, sound, 'title', 'harbour'); untilTune(f, sound, 'play', 'sea'); untilTune(f, sound, 'port', 'harbour2'); untilTune(f, sound, 'play', 'sea2'); untilTune(f, sound, 'port', 'harbour');
  for (const m of SCREENS.port) { for (let i = 0; i < 90; i++) { f.ctx.currentTime += 1 / 60; at(sound, m); } assert.equal(sound.now.tune, 'harbour', `${m} is the same visit`); }
  untilTune(f, sound, 'play', 'sea'); untilTune(f, sound, 'over', '', sunk); untilTune(f, sound, 'play', 'sea2'); // "Sail again" from the results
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

test('SND-4 one tune at a time, going round; the last one fades out; a place left and entered again makes nothing twice', () => {
  const { f, sound } = setUp(); sound.wake(); untilTune(f, sound, 'title', 'harbour'); untilTune(f, sound, 'play', 'sea'); untilTune(f, sound, 'port', 'harbour2'); untilTune(f, sound, 'play', 'sea2'); untilTune(f, sound, 'port', 'harbour'); untilTune(f, sound, 'play', 'sea');
  assert.equal(f.log.length, 6); assert.ok(f.log.every(s => s.loop)); assert.equal(f.log[1].buffer, f.log[5].buffer); assert.equal(f.log[0].buffer, f.log[4].buffer, 'the title and the port share the waltz');
  for (const k of [0, 1, 2, 3, 4]) {
    const [a, b] = [f.log[k], f.log[k + 1]];
    assert.deepEqual(a.to.gain.ramp, [0, a.stopped], 'it fades to nothing'); assert.ok(b.at >= a.stopped, 'and only then the next starts');
  }
  assert.ok(f.log[1].stopped > f.log[1].at && f.log[5].stopped === undefined);
  const from = f.ctx.currentTime; at(sound, 'over', { sim: { ending: 'sunk' } }); assert.ok(Math.abs(f.log.find(s => s.loop && s.stopped > from).stopped - from - S.fadeSec) < 1e-9, 'the fade lasts as long as it says');
});

test('SND-4 the caves change their tune every five levels', () => {
  assert.deepEqual([1, 5, 6, 10, 11, 15, 16, 21, 25].map(l => tuneOf(S, 'cave', 7, l)), ['cave', 'cave', 'cave2', 'cave2', 'cave3', 'cave3', 'cave', 'cave2', 'cave2']);
  const { f, sound } = setUp(), cave = { level: 5, foes: [], data: DATA }; sound.wake(); untilTune(f, sound, 'title', 'harbour'); untilTune(f, sound, 'cave', 'cave', { cave }); cave.level = 6; untilTune(f, sound, 'cave', 'cave2', { cave });
  untilTune(f, sound, 'cavePaused', 'cave2', { cave }); untilTune(f, sound, 'island', 'steel');
  sound.toggle('music'); at(sound, 'island'); sound.toggle('music'); untilTune(f, sound, 'port', 'harbour2');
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
    assert.ok(S.fx[n].layers.every(l => waveNames.includes(l.wave) && l.sec > 0 && l.vol > 0)); assert.ok(S.fx[n].gapSec > 0); assert.ok(a.length / S.rate < 2, n);
  }
});

test('SND-9 the tunes: every voice keeps time, every note is in its key, the voices agree, and they are made in small bites', () => {
  assert.equal(pitch('A4'), 440); assert.ok(Math.abs(pitch('C4') - 261.63) < 0.01); assert.equal(pitch('Bb3'), pitch('A#3')); assert.throws(() => pitch('H2')); assert.throws(() => readNotes('A4:x'));
  const keys = { harbour: 'G A B C D E F#', harbour2: 'D E F# G A B C#', steel: 'C D E F G A B', sea2: 'E F# G A B C D', boss2: 'D D# Eb E F G A A# Bb C C#', boss3: 'D E F G A Bb B C C#', boss4: 'E F# G A B C D D#', ghost: 'C D D# Eb F F# G G# Ab A# Bb B', cave2: 'A B C D E F G G#', cave3: 'C D D# Eb F G G# Ab B', sea: 'D E F G A B C', boss: 'A B C D E F G G#', cave: 'E F G A B C D' };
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

test('SND-9 the player makes a tune in small bites too: never whole in one frame', () => {
  for (const [mode, name] of [['title', 'harbour'], ['play', 'sea']]) {
    const { f, sound } = setUp(); sound.wake(); at(sound, mode); assert.equal(sound.now.tune, '', 'not after one frame'); untilTune(f, sound, mode, name);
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
