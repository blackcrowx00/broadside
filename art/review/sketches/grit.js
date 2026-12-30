// What the synth can't do yet (2026-12-30), for sounds that are the thing itself: wood that crunches, water that patters, coins, a crowd.
//   q     noise through a narrow band around `from` (to `to`): a knock on wood, a hiss, a drop. The higher, the more it rings.
//   many  that many short copies of a layer within `over` seconds, crowded at first and thinning out, no two alike in
//         pitch, length or loudness (`spread`: how far apart in pitch, in octaves). `seed` deals them out: the same number, the same
//         sound, every time. Two layers with the same seed fall together, so one coin can have its ring and its knock on the wood.
//   grow  the seconds a layer takes to get loud: long for a wave that builds, next to none for metal.
//   hey   a wave: a man shouting "hey", for the crew's cheers. `slide` and the `crew` wave come from crew.js, so that goes in first.
// art/tools/picks.js adds them to the text of web/js/synth.js, for the owner's page only. To move them into the game, if the
// owner picks a sound that uses them: make the changes in ADD in web/js/synth.js, as in crew.js. 
import { patch } from './crew.js';
const ADD = [
  // 1. Narrow noise: a ringing filter, as loud whatever its band, that starts at once (a crack that swells is no crack).
  ['{ wave, from, to = from,', '{ wave, from, to = from, q = 0, grow = 0,'],
  ['noise = 0x7a35, left = 0;', 'noise = q ? start * 7919 + 1 : 0x7a35, left = 0, y1 = 0, y2 = 0;'],
  ['if (t) { phase += hz / rate * SIZE; v = t[phase & MASK]; }', `if (t) { phase += hz / rate * SIZE; v = t[phase & MASK]; }
    else if (q) {
      const a = TAU * Math.min(hz, rate * 0.45) / rate, r = Math.exp(-a / 2 / q);
      noise = (Math.imul(noise, 1103515245) + 12345) >>> 0;
      v = 2 * r * Math.cos(a) * y1 - r * r * y2 + (noise / 2147483648 - 1) * Math.sin(a) * Math.sqrt(2 - 2 * r * r); y2 = y1; y1 = v;
    }`],
  ['Math.min(1, i / rise,', 'Math.min(1, i / (grow ? grow * rate : q ? 8 : rise),'],
  // 2. The shout: strong low down, and again where the "ey" is (about 1700 Hz for a note near 240).
  ['sine: table([[1, 1]]),', 'sine: table([[1, 1]]), hey: table([[1, 0.12], [2, 0.24], [3, 0.2], [4, 0.09], [5, 0.05], [6, 0.07], [7, 0.1], [8, 0.08], [9, 0.04], [11, 0.02]]),'],
  // 3. Many small copies of a layer.
  ['export function makeFx(sound, name) {', `function bits(l) {
  if (!l.many) return [l];
  let s = l.seed || 1; const chance = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  return Array.from({ length: l.many }, () => { const when = chance() ** 2, pitch = 2 ** ((chance() * 2 - 1) * (l.spread ?? 0.7)); return { ...l, from: l.from * pitch, to: (l.to || l.from) * pitch, at: (l.at || 0) + l.over * when, sec: l.sec * (0.6 + 0.8 * chance()), vol: l.vol * (0.25 + 0.75 * chance() ** 2) * (1 - when / 2) }; });
}
export function makeFx(sound, name) {`],
  ['const { layers } = sound.fx[name],', 'const layers = sound.fx[name].layers.flatMap(bits),'],
];
export const withGrit = synth => patch('grit.js', ADD, synth);
