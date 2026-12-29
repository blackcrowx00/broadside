// Makes sounds from numbers (SND-9): web/data/sound.js in, samples out. Pure, so Node tests it; sound.js plays them.
const SIZE = 1024, MASK = SIZE - 1, TAU = Math.PI * 2;
const table = parts => Float32Array.from({ length: SIZE }, (_, i) => parts.reduce((a, [n, v]) => a + v * Math.sin(TAU * n * i / SIZE), 0));
const WAVES = { sine: table([[1, 1]]), tri: table([[1, 0.88], [3, -0.098], [5, 0.035]]), reed: table([[1, 0.5], [2, 0.3], [3, 0.2], [4, 0.12], [6, 0.05]]),
  square: table([[1, 0.7], [3, 0.233], [5, 0.14], [7, 0.1], [9, 0.078]]), flute: table([[1, 0.85], [2, 0.16], [3, 0.05]]), fiddle: table([[1, 0.42], [2, 0.3], [3, 0.2], [4, 0.13], [5, 0.12], [6, 0.06], [7, 0.05]]) };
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

// Adds one note to `out`. A tune's last notes ring on into its start (`wrap`), so it loops without a seam.
function addNote(out, rate, { wave, from, to = from, at = 0, sec, vol, pluck = true }, wrap = false) {
  const n = Math.max(2, Math.round(sec * rate)), start = Math.round(at * rate), t = WAVES[wave], rise = Math.min(n / 4, 0.005 * rate), fall = Math.min(n / 3, 0.04 * rate), bend = Math.log(to / from);
  let phase = 0, held = 0, noise = 0x7a35, left = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n, hz = bend ? from * Math.exp(bend * k) : from;
    let v;
    if (t) { phase += hz / rate * SIZE; v = t[phase & MASK]; }
    else {
      if ((left -= hz / rate) <= 0) { left += 1; noise = (noise * 1103515245 + 12345) >>> 0; held += ((noise >>> 8) / 8388608 - 1 - held) * 0.7; }
      v = held;
    }
    const env = Math.min(1, i / rise, (n - 1 - i) / fall) * (pluck ? (1 - k) * (1 - k) : 1 - 0.35 * k), j = start + i;
    if (j < out.length) out[j] += v * vol * env; else if (wrap) out[j % out.length] += v * vol * env;
  }
}
function level(out, most) {
  let top = 0;
  for (let i = 0; i < out.length; i++) { const v = Math.abs(out[i]); if (v > top) top = v; }
  if (top > most) for (let i = 0; i < out.length; i++) out[i] *= most / top;
  return out;
}

export function makeFx(sound, name) {
  const { layers } = sound.fx[name], out = new Float32Array(Math.ceil(Math.max(...layers.map(l => (l.at || 0) + l.sec)) * sound.rate));
  for (const l of layers) addNote(out, sound.rate, l);
  return level(out, sound.loudest);
}
export function tuneSec(tune) { return [...tune.order].reduce((a, p) => a + stepsIn(tune.parts[p][0].notes), 0) * tune.stepSec; }
// A tune is made a little at a time: call `work(ms)` until it returns the samples, so no frame waits for it.
export function startTune(sound, name, now = () => performance.now()) {
  const tune = sound.tunes[name], out = new Float32Array(Math.round(tuneSec(tune) * sound.rate)), todo = [];
  let at = 0;
  for (const p of tune.order) {
    for (const v of tune.parts[p]) for (const n of readNotes(v.notes)) if (n.hz) todo.push({ wave: v.wave, vol: v.vol, pluck: !!v.pluck, from: n.hz, at: (at + n.at) * tune.stepSec, sec: n.steps * tune.stepSec * (v.pluck ? 1.3 : 0.96) });
    at += stepsIn(tune.parts[p][0].notes);
  }
  let i = 0;
  return { name, work(ms) {
    const end = now() + ms;
    do { if (i >= todo.length) return level(out, sound.loudest); addNote(out, sound.rate, todo[i++], true); } while (now() < end);
    return null;
  } };
}
