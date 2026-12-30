// The "crew" wave (2026-12-30): men singing "oh", for the tunes in sounds.js that need a voice. The game doesn't have it yet.
// art/tools/picks.js adds it to the text of web/js/synth.js, for the owner's page only.
//
// To move it into the game, if the owner picks a tune that sings: make the changes in ADD in web/js/synth.js (each is
// [the text there now, the text it becomes]). Nothing else is needed: `waveNames` picks it up, and withCrew() then leaves the text alone. It stops the page if only some are there.
const ADD = [
  // 1. The wave: overtones 2 and 3 are the strongest, so from G3 to D4 it is loudest from 390 to 880 Hz, as a man's "oh" is. CREW: three men, [how far off the note, seconds late].
  ['[6, 0.06], [7, 0.05]]) };', `[6, 0.06], [7, 0.05]]),
  crew: table([[1, 0.15], [2, 0.23], [3, 0.17], [4, 0.07], [5, 0.03], [6, 0.01], [9, 0.01], [10, 0.012], [11, 0.008]]) };
const CREW = [[1, 0], [0.993, 0.02], [1.006, 0.035]];`],
  // 2. Each man slides up into his note, from `slide` under it, and starts it softly. `glide` is worked out once a note, not for every
  // sample: a singing tune is made in half the time, and every sample is the same.
  ['at = 0, sec, vol, pluck = true }', 'at = 0, sec, vol, pluck = true, slide = 0 }'],
  ['hz = bend ? from * Math.exp(bend * k) : from;', 'hz = (bend ? from * Math.exp(bend * k) : from) * (1 - slide); slide *= glide;'],
  ['let phase = 0,', 'const glide = Math.exp(-1 / rate / 0.04); let phase = 0,'],
  ['rise = Math.min(n / 4, 0.005 * rate)', 'rise = Math.min(n / 4, (slide ? 0.045 : 0.005) * rate)'],
  // 3. In a tune, one crew note is three notes.
  ['if (n.hz) todo.push({ wave: v.wave, vol: v.vol, pluck: !!v.pluck, from: n.hz, at: (at + n.at) * tune.stepSec,', "if (n.hz) for (const [off, late] of v.wave === 'crew' ? CREW : [[1, 0]]) todo.push({ wave: v.wave, vol: v.vol, pluck: !!v.pluck, slide: v.wave === 'crew' ? 0.07 : 0, from: n.hz * off, at: (at + n.at) * tune.stepSec + late,"],
];
// Makes every change in `add`, or none if the text has them all. Anything between the two is a move half done, or a synth.js that has changed.
export function patch(who, add, synth) {
  const there = add.filter(([, then]) => synth.includes(then));
  if (there.length === add.length) return synth;
  if (there.length) throw new Error(`${who}: web/js/synth.js has only some of the changes, still missing: ${add.filter(a => !there.includes(a)).map(a => a[1]).join(' | ')}`);
  return add.reduce((text, [now, then]) => { if (text.split(now).length !== 2) throw new Error(`${who}: web/js/synth.js has changed, look for: ${now}`); return text.replace(now, () => then); }, synth);
}
export const withCrew = synth => patch('crew.js', ADD, synth);
export const load = text => import(`data:text/javascript,${encodeURIComponent(text)}`);
