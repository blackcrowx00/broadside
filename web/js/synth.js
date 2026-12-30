// Makes sounds from numbers (SND-9): web/data/sound.js in, samples out. Pure, so Node tests it; sound.js plays them.
const SIZE = 1024, MASK = SIZE - 1, TAU = Math.PI * 2;
const table = parts => Float32Array.from({ length: SIZE }, (_, i) => parts.reduce((a, [n, v]) => a + v * Math.sin(TAU * n * i / SIZE), 0));
const WAVES = { sine: table([[1, 1]]), tri: table([[1, 0.88], [3, -0.098], [5, 0.035]]), reed: table([[1, 0.5], [2, 0.3], [3, 0.2], [4, 0.12], [6, 0.05]]),
  square: table([[1, 0.7], [3, 0.233], [5, 0.14], [7, 0.1], [9, 0.078]]), flute: table([[1, 0.85], [2, 0.16], [3, 0.05]]), fiddle: table([[1, 0.42], [2, 0.3], [3, 0.2], [4, 0.13], [5, 0.12], [6, 0.06], [7, 0.05]]),
  crew: table([[1, 0.15], [2, 0.23], [3, 0.17], [4, 0.07], [5, 0.03], [6, 0.01], [9, 0.01], [10, 0.012], [11, 0.008]]) }; // loudest from 390 to 880 Hz, as a man's "oh" is
const CREW = [[1, 0], [0.993, 0.02], [1.006, 0.035]], ONE = [[1, 0]]; // three men sing a crew note: how far off it each is, and how late (seconds)
export const waveNames = [...Object.keys(WAVES), 'noise'];

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function pitch(name) { // 'A4' is 440 Hz
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`no such note: ${name}`);
  return 440 * 2 ** ((SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12 * (Number(m[3]) + 1) - 69) / 12);
}
// 'D5:2 - E5' as [{ hz (0: a rest), at, steps }].
export function readNotes(text) {
  let at = 0;
  return text.trim().split(/\s+/).map(t => {
    const [name, n = '1'] = t.split(':'), steps = Number(n), note = { hz: name === '-' ? 0 : pitch(name), at, steps };
    if (!Number.isInteger(steps) || steps < 1) throw new Error(`no such length: ${t}`);
    at += steps;
    return note;
  });
}
export const stepsIn = text => readNotes(text).reduce((a, n) => a + n.steps, 0);

// One note's samples. A tune has millions, so what can be carried from one sample to the next isn't worked out again.
// `slide`: how far under its note it starts (it is there after a tenth of a second), and then it starts softly too.
function makeNote(rate, { wave, from, to = from, sec, vol, pluck = true, slide = 0 }) {
  const n = Math.max(2, Math.round(sec * rate)), out = new Float32Array(n), t = WAVES[wave], rise = Math.min(n / 4, (slide ? 0.045 : 0.005) * rate), fall = Math.min(n / 3, 0.04 * rate);
  const bend = (to / from) ** (1 / n), settle = Math.exp(-1 / rate / 0.04);
  let hop = from / rate, under = slide;
  if (t) for (let i = 0, phase = 0; i < n; i++) { phase += hop * SIZE * (1 - under); out[i] = t[phase & MASK]; hop *= bend; under *= settle; }
  else for (let i = 0, held = 0, noise = 0x7a35, left = 0; i < n; i++) {
    if ((left -= hop) <= 0) { left += 1; noise = (noise * 1103515245 + 12345) >>> 0; held += ((noise >>> 8) / 8388608 - 1 - held) * 0.7; }
    out[i] = held; hop *= bend;
  }
  if (pluck) for (let i = 0; i < n; i++) { const k = 1 - i / n; out[i] *= vol * k * k; }
  else for (let i = 0; i < n; i++) out[i] *= vol * (1 - 0.35 * i / n);
  for (let i = 0; i < rise; i++) out[i] *= i / rise;
  for (let i = Math.ceil(n - 1 - fall); i < n; i++) out[i] *= (n - 1 - i) / fall;
  return out;
}
// Lays a note into `out`. A tune's last notes ring on into its start (`wrap`), so it loops without a seam.
function lay(out, note, start, wrap = false) {
  const end = Math.min(note.length, out.length - start);
  for (let i = 0; i < end; i++) out[start + i] += note[i];
  if (wrap) for (let i = Math.max(0, end); i < note.length; i++) out[(start + i) % out.length] += note[i];
}
function level(out, most) {
  let top = 0;
  for (let i = 0; i < out.length; i++) { const v = Math.abs(out[i]); if (v > top) top = v; }
  if (top > most) for (let i = 0; i < out.length; i++) out[i] *= most / top;
  return out;
}

export function makeFx(sound, name) {
  const { layers } = sound.fx[name], out = new Float32Array(Math.ceil(Math.max(...layers.map(l => (l.at || 0) + l.sec)) * sound.rate));
  for (const l of layers) lay(out, makeNote(sound.rate, l), Math.round((l.at || 0) * sound.rate));
  return level(out, sound.loudest);
}
export function tuneSec(tune) { return [...tune.order].reduce((a, p) => a + stepsIn(tune.parts[p][0].notes), 0) * tune.stepSec; }
// A tune is made a little at a time: call `work(ms)` until it returns the samples, so no frame waits for it. A note that
// comes back (a drum, a bass) is made once and laid in at each of its places: most of a tune is the same few dozen notes.
export function startTune(sound, name, now = () => performance.now()) {
  const tune = sound.tunes[name], rate = sound.rate, out = new Float32Array(Math.round(tuneSec(tune) * rate)), notes = new Map();
  let at = 0;
  for (const p of tune.order) {
    for (const v of tune.parts[p]) for (const n of readNotes(v.notes)) if (n.hz) for (const [off, late] of v.wave === 'crew' ? CREW : ONE) {
      const key = `${v.wave} ${v.vol} ${!!v.pluck} ${n.hz * off} ${n.steps}`, start = Math.round(((at + n.at) * tune.stepSec + late) * rate);
      if (!notes.has(key)) notes.set(key, { wave: v.wave, vol: v.vol, pluck: !!v.pluck, slide: v.wave === 'crew' ? 0.07 : 0, from: n.hz * off, sec: n.steps * tune.stepSec * (v.pluck ? 1.3 : 0.96), starts: [] });
      notes.get(key).starts.push(start);
    }
    at += stepsIn(tune.parts[p][0].notes);
  }
  const todo = [...notes.values()];
  let i = 0, k = 0, note = null;
  return { name, work(ms) {
    const end = now() + ms;
    do {
      if (i >= todo.length) return level(out, sound.loudest);
      if (!note) note = makeNote(rate, todo[i]);
      else { lay(out, note, todo[i].starts[k++], true); if (k === todo[i].starts.length) { i++; k = 0; note = null; } }
    } while (now() < end);
    return null;
  } };
}
