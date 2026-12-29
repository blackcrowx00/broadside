// SND-1 to SND-10: sound and music. Played here on a stand-in for the browser's sound.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DATA } from '../../web/data/index.js';
import { EV, createRun, step, emit, fingerprint } from '../../web/engine/sim.js';
import { botInput } from '../../web/engine/bot.js';
import { createFlow, flowEvent } from '../../web/js/flow.js';
import { makeFx, startTune, tuneSec, stepsIn, readNotes, pitch, waveNames } from '../../web/js/synth.js';
import { createSound, tuneFor, tuneOf, isQuiet, mayPlay, nearness } from '../../web/js/sound.js';
import { loadSoundPrefs, saveSoundPrefs, playtestStorage, progressCode, emptySave } from '../../web/js/save.js';

const S = DATA.sound, read = f => readFileSync(new URL(`../../web/${f}`, import.meta.url), 'utf8');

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
function setUp(prefs = { fx: true, music: true }, opts) {
  const f = fake(opts), kept = [], sound = createSound({ data: DATA, prefs, keep: p => kept.push({ ...p }), Context: f.Context });
  return { f, sound, kept };
}
const at = (sound, mode, more = {}) => sound.frame({ mode, before: null, sim: { phase: 'waves', arena: null }, cave: null, money: 0, ...more });
const untilTune = (f, sound, mode, name, more) => { for (let i = 0; i < 3000 && sound.now.tune !== name; i++) { f.ctx.currentTime += 1 / 60; at(sound, mode, more); } assert.equal(sound.now.tune, name); };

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

test('SND-4 SND-8 each place has its tune, bosses have theirs, and a run\'s end has none', () => {
  const sim = { phase: 'waves', arena: null }, golem = Object.keys(DATA.cave.foes).find(k => DATA.cave.foes[k].boss), cave = { data: DATA, foes: [{ kind: golem, awake: false }] };
  const src = read('js/main.js'), modes = [...src.slice(src.indexOf('const screens = {'), src.indexOf('let shownMode')).matchAll(/(\w+): '/g)].map(m => m[1]);
  assert.ok(modes.length > 15);
  for (const m of [...modes, 'play', 'cave', 'island']) { const t = tuneFor(m, null, sim, cave); assert.ok(t === '' || S.turns[t].every(n => S.tunes[n]), m); }
  for (const m of ['title', 'port', 'shop', 'tavern', 'wheel', 'island', 'shipyard', 'caveStart']) assert.equal(tuneFor(m, null, sim, cave), 'harbour', m);
  for (const m of ['play', 'paused', 'levelUp', 'chest']) { assert.equal(tuneFor(m, null, sim, null), 'sea'); assert.equal(tuneFor(m, null, { phase: 'boss' }, null), 'boss'); assert.equal(tuneFor(m, null, { phase: 'waves', arena: {} }, null), 'boss'); }
  assert.equal(tuneFor('cave', null, sim, cave), 'cave'); cave.foes[0].awake = true; assert.equal(tuneFor('cavePaused', null, sim, cave), 'boss');
  for (const m of ['over', 'caveOver']) assert.equal(tuneFor(m, null, sim, cave), '');
  const flow = createFlow(); flowEvent(flow, 'start'); flowEvent(flow, 'portrait'); assert.equal(tuneFor(flow.mode, flow.before, sim, null), 'sea', 'turning the phone changes nothing');
});

test('SND-4 one tune at a time, going round; the last one fades out; a place left and entered again makes nothing twice', () => {
  const { f, sound } = setUp(); sound.wake(); untilTune(f, sound, 'title', 'harbour'); untilTune(f, sound, 'play', 'sea'); untilTune(f, sound, 'title', 'harbour2'); untilTune(f, sound, 'play', 'sea');
  assert.equal(f.log.length, 4); assert.ok(f.log.every(s => s.loop)); assert.equal(f.log[1].buffer, f.log[3].buffer);
  for (const k of [0, 1, 2]) {
    const [a, b] = [f.log[k], f.log[k + 1]];
    assert.deepEqual(a.to.gain.ramp, [0, a.stopped], 'it fades to nothing'); assert.ok(b.at >= a.stopped, 'and only then the next starts');
  }
  assert.ok(f.log[1].stopped > f.log[1].at && f.log[3].stopped === undefined);
  const from = f.ctx.currentTime; at(sound, 'over', { sim: { ending: 'sunk' } }); assert.ok(Math.abs(f.log.find(s => s.loop && s.stopped > from).stopped - from - S.fadeSec) < 1e-9, 'the fade lasts as long as it says');
});

test('SND-4 the caves change their tune every five levels; elsewhere the tunes take turns, one a visit', () => {
  assert.deepEqual([1, 5, 6, 10, 11, 15, 16, 21, 25].map(l => tuneOf(S, 'cave', 7, l)), ['cave', 'cave', 'cave2', 'cave2', 'cave3', 'cave3', 'cave', 'cave2', 'cave2']);
  assert.deepEqual([0, 1, 2].map(v => tuneOf(S, 'boss', v)), ['boss', 'boss2', 'boss']); assert.deepEqual([0, 1, 2].map(v => tuneOf(S, 'harbour', v, 9)), ['harbour', 'harbour2', 'harbour']);
  assert.deepEqual(Object.values(S.turns).flat().sort(), Object.keys(S.tunes).sort(), 'every tune is heard somewhere');
  const { f, sound } = setUp(), cave = { level: 5, foes: [], data: DATA }; sound.wake(); untilTune(f, sound, 'title', 'harbour'); untilTune(f, sound, 'cave', 'cave', { cave }); cave.level = 6; untilTune(f, sound, 'cave', 'cave2', { cave });
  untilTune(f, sound, 'cavePaused', 'cave2', { cave }); untilTune(f, sound, 'island', 'harbour2');
  sound.toggle('music'); at(sound, 'island'); sound.toggle('music'); untilTune(f, sound, 'port', 'harbour2');
  untilTune(f, sound, 'over', '', { sim: { ending: 'sunk' } }); untilTune(f, sound, 'title', 'harbour2');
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
  const keys = { harbour: 'G A B C D E F#', harbour2: 'D E F# G A B C#', boss2: 'D D# Eb E F G A A# Bb C C#', cave2: 'A B C D E F G G#', cave3: 'C D D# Eb F G G# Ab B', sea: 'D E F G A B C', boss: 'A B C D E F G G#', cave: 'E F G A B C D' };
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
  for (const none of [setUp(undefined, { fails: true }).sound, createSound({ data: DATA, prefs: { fx: true, music: true }, Context: null })]) { none.wake(); none.wake(); none.play('coin'); at(none, 'play'); none.toggle('fx'); none.toggle('fx'); none.sleep(); }
  for (const file of readdirSync(new URL('../../web/engine/', import.meta.url))) assert.doesNotMatch(read(`engine/${file}`), /data\.sound|\/sound\.js|synth/, file);
});
