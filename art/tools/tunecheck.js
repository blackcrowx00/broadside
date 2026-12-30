// Checks the tunes on the owner's page as they are there, after levelling: node art/tools/tunecheck.js <folder with index.html>
// First what SND-9 in tests/unit/sound.test.js asks of a tune in the game, so a pick can go straight in. Then what else can be
// measured without ears: each instrument's range, gaps, rubs between the held voices, the melody against the backing, and near-copies.
import fs from 'node:fs';
import path from 'node:path';
import { sound as S } from '../../web/data/sound.js';
import { withCrew, load } from '../review/sketches/crew.js';

const html = fs.readFileSync(path.join(process.argv[2] || '.', 'index.html'), 'utf8'), TUNES = JSON.parse(/,TUNES=(\[.*?\]),FONTS=/s.exec(html)[1]);
const { startTune, tuneSec, stepsIn, readNotes, waveNames } = await load(withCrew(fs.readFileSync(path.join(import.meta.dirname, '../../web/js/synth.js'), 'utf8')));
// The notes each new tune may use, written as in the test.
const KEYS = {
  'sea D': 'C D E F G A B Bb A#', 'sea E': 'G A Bb A# C D Eb D# E F F#', 'sea F': 'A B C# D E F# G G#', 'sea G': 'F# G G# A B C# D E F',
  'port F': 'D E F# G A B C#', 'port G': 'A B C D E F G G#', 'port H': 'C D Eb D# F G A Bb A#',
  'port B': 'E F# G A B C D D#', 'port C': 'A B C# D E F# G', 'port D': 'F G A Bb A# C D E B C#', 'port E': 'B C C# D E F# G A A#',
};
// Tunes from before this check, each heard and answered by the owner. Any other needs a line in KEYS.
const BEFORE = new Set('harbour A,harbour B,harbour C,harbour D,harbour E,harbour F,sea A,sea B,sea C,boss A,boss B,boss C,boss D,boss E,boss F,cave A,cave B,cave C,port A'.split(','));
const db = v => 20 * Math.log10(v), rms = a => Math.sqrt(a.reduce((q, v) => q + v * v, 0) / a.length), semis = (a, b) => Math.round(12 * Math.log2(a / b));
const phone = a => { const o = new Float32Array(a.length), k = Math.exp(-2 * Math.PI * 500 / S.rate); for (let i = 1; i < a.length; i++) o[i] = k * (o[i - 1] + a[i] - a[i - 1]); return o; }; // a phone's speaker has no lows
const make = (t, loudest = S.loudest) => startTune({ ...S, loudest, tunes: { x: t } }, 'x').work(1e9);
const only = (t, keep) => ({ ...t, parts: Object.fromEntries(Object.entries(t.parts).map(([p, vs]) => [p, vs.map((v, i) => (keep(v, i) ? v : { ...v, vol: 0 }))])) });
const sings = (v, i) => i !== 1 && !v.pluck && v.wave !== 'noise'; // voice 1 is the bass
const notes = v => readNotes(v.notes).filter(n => n.hz);
// The tune as one line: the first voice, and whoever sings while it rests.
const line = t => [...new Set(t.order)].flatMap(p => { const all = t.parts[p], got = notes(all[0]); for (const v of all.filter(sings).slice(1)) for (const n of notes(v)) if (!got.some(g => g.at < n.at + n.steps && n.at < g.at + g.steps)) got.push(n); return got.sort((a, b) => a.at - b.at); });
const steps4 = (t, long) => { const l = line(t), out = new Set(); for (let i = 4; i < l.length; i++) out.add([3, 2, 1, 0].map(k => semis(l[i - k].hz, l[i - k - 1].hz) + (long ? `:${l[i - k].steps}` : '')).join(' ')); return out; };

let bad = 0; const all = [];
for (const { k, o } of TUNES) o.forEach(({ d: t, name }, n) => {
  const id = `${k} ${'ABCDEFGHIJ'[n]}`, isNew = id in KEYS, wrong = [], ok = (yes, say) => { if (!yes) wrong.push(say); };
  if (n || k !== 'port') all.push({ id, t });
  if (!isNew) { if (!BEFORE.has(id)) { bad++; console.log(`${id} ${name}: WRONG: not checked, it has no line in KEYS`); } return; }
  // SND-9
  for (const [p, vs] of Object.entries(t.parts)) {
    ok(new Set(vs.map(v => stepsIn(v.notes))).size === 1, `${p}: voices of different lengths`);
    for (const v of vs) { ok(waveNames.includes(v.wave), v.wave); if (v.wave !== 'noise') for (const x of v.notes.split(/\s+/)) if (x[0] !== '-') ok(KEYS[id].split(' ').includes(/^[A-G][#b]?/.exec(x)[0]), `${p}: ${x} is not in the key`); }
    let met = 0; for (const a of notes(vs[0])) for (const b of notes(vs[1])) if (a.at === b.at) { met++; ok(semis(a.hz, b.hz) % 12 !== 1, `${p}, step ${a.at}: rubs on the bass`); }
    ok(met >= 4, `${p}: meets the bass ${met} times`);
  }
  let clock = 0, bites = 1, a; const job = startTune({ ...S, tunes: { x: t } }, 'x', () => (clock += 1)); while (!(a = job.work(S.sliceMs))) bites++;
  const sec = tuneSec(t), peak = a.reduce((m, v) => Math.max(m, Math.abs(v)), 0), seam = Math.abs(a.at(-1) - a[0]);
  ok(bites > 10, `${bites} bites`); ok(a.length === Math.round(sec * S.rate), 'length'); ok(sec > 15 && sec < 45, `${sec} s`); ok(a.every(Number.isFinite) && peak <= S.loudest + 1e-6, `peak ${peak}`); ok(seam < 0.08, `seam ${seam}`);
  // What else can be measured
  const l = line(t), ranges = {}; for (const vs of Object.values(t.parts)) for (const v of vs.filter(sings)) for (const x of v.notes.split(/\s+/)) if (x[0] !== '-') { const n = x.split(':')[0], hz = notes({ notes: n })[0].hz, was = ranges[v.wave] ||= [hz, n, hz, n]; if (hz < was[0]) was.splice(0, 2, hz, n); if (hz > was[2]) was.splice(2, 2, hz, n); } let gap = 0, rubs = [];
  { const busy = []; let at = 0; for (const p of t.order + t.order[0]) { for (const v of t.parts[p].filter((v, i) => sings(v, i))) for (const n of notes(v)) busy.push([at + n.at, at + n.at + n.steps]); at += stepsIn(t.parts[p][0].notes); } busy.sort((x, y) => x[0] - y[0]); let end = 0; for (const [f, e] of busy) { gap = Math.max(gap, f - end); end = Math.max(end, e); } }
  for (const [p, vs] of Object.entries(t.parts)) { const held = vs.filter(sings).map(notes); held.forEach((v, i) => held.slice(i + 1).forEach(w => { for (const x of v) for (const y of w) { const both = Math.min(x.at + x.steps, y.at + y.steps) - Math.max(x.at, y.at), s = Math.abs(semis(x.hz, y.hz)) % 12; if (both > 1 && (s === 1 || s === 11)) rubs.push(`${p}${Math.max(x.at, y.at)}(${both})`); } })); }
  const lead = db(rms(phone(make(only(t, sings), 9)))), back = db(rms(phone(make(only(t, (v, i) => !sings(v, i)), 9))));
  const leadAll = db(rms(make(only(t, sings), 9))), backAll = db(rms(make(only(t, (v, i) => !sings(v, i)), 9))), now = db(rms(phone(make(o[0].d)))), mine = db(rms(phone(a)));
  const byPart = Object.keys(t.parts).map(p => { const one = { ...t, order: p }, m = db(rms(phone(make(only(one, sings), 9)))), b = db(rms(phone(make(only(one, (v, i) => !sings(v, i)), 9)))); ok(m > b, `part ${p}: the backing is louder`); return [p, m, m - b]; }), loudest = Math.max(...byPart.map(x => x[1]));
  ok(byPart.every(x => loudest - x[1] < 6), 'one part is much quieter than another');
  ok(gap * t.stepSec <= 1.5, `a gap of ${(gap * t.stepSec).toFixed(1)} s`); ok(lead >= back, 'the backing is louder than the melody'); for (const [w, [low, , high]] of Object.entries(ranges)) ok(semis(high, low) <= 26, `${w}: range ${semis(high, low)}`); ok(semis(Math.max(...l.map(n => n.hz)), Math.min(...l.map(n => n.hz))) >= 7, 'hardly a melody'); if (ranges.crew) ok(semis(ranges.crew[2], 392) <= 0 && semis(ranges.crew[0], 130.8) >= 0, 'too high or too low to sing'); ok(Math.abs(mine - now) < 3, `${(mine - now).toFixed(1)} dB from today's`);
  bad += wrong.length;
  console.log(`${id} ${name}: ${wrong.length ? `WRONG: ${wrong.join('; ')}` : 'passes'}\n   ${sec.toFixed(1)} s, peak ${peak.toFixed(2)}, seam ${seam.toFixed(3)}, ${l.length} melody notes, ${Object.entries(ranges).map(([w, r]) => `${w} ${r[1]} to ${r[3]}`).join(', ')}, longest gap ${(gap * t.stepSec).toFixed(2)} s, melody over backing ${(lead - back).toFixed(1)} dB on a phone, by part ${byPart.map(([p, m, d]) => `${p} ${d.toFixed(0)} (${(m - loudest).toFixed(0)})`).join(', ')} (${(leadAll - backAll).toFixed(1)} on headphones), against today's ${(mine - now).toFixed(1)} dB, held rubs ${rubs.join(' ') || 'none'}`);
});
// Near-copies: how many of the shorter tune's 4-step turns the other has too, by steps alone and by steps and lengths.
const share = (x, y) => [...x].filter(v => y.has(v)).length / Math.min(x.size, y.size), pairs = [];
all.forEach((a, i) => all.slice(i + 1).forEach(b => { if (a.id in KEYS || b.id in KEYS) pairs.push([share(steps4(a.t), steps4(b.t)), share(steps4(a.t, 1), steps4(b.t, 1)), `${a.id} and ${b.id}`]); }));
pairs.sort((a, b) => b[0] - a[0]); console.log(`Most alike of ${pairs.length} pairs:`); for (const [x, y, who] of pairs.slice(0, 6)) console.log(`   ${who}: ${Math.round(x * 100)}% of the turns, ${Math.round(y * 100)}% with the same lengths`);
if (pairs[0][0] > 0.3) { bad++; console.log('WRONG: two are near-copies'); }
process.exitCode = bad ? 1 : 0;
