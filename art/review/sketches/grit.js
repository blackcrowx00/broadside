// What the game's synth can't do, for the sounds on the owner's page only. art/tools/picks.js adds it to the text of web/js/synth.js.
//   hey   a wave: a man shouting "hey", for the crew's cheers ("Crew shouts hey", "Cannon salute", "Hip hip hooray"). None of them was picked.
// Narrow noise (q), many small copies (many) and a slow start (grow) were here too. The owner's second list of 2026-12-30 uses them, so they
// are in the game since 1.4.35. Another trick for a new sound goes into ADD: [the text there now, the text it becomes]. If the owner picks
// that sound, make the change in the game. withGrit() then leaves the text alone, and it stops the page if only some are there.
const ADD = [
  // The shout: strong low down, and again where the "ey" is (about 1700 Hz for a note near 240).
  ['sine: table([[1, 1]]),', 'sine: table([[1, 1]]), hey: table([[1, 0.12], [2, 0.24], [3, 0.2], [4, 0.09], [5, 0.05], [6, 0.07], [7, 0.1], [8, 0.08], [9, 0.04], [11, 0.02]]),'],
];
// Makes every change in ADD, or none if the text has them all. Anything between the two is a move half done, or a synth.js that has changed.
export function withGrit(synth) {
  const there = ADD.filter(([, then]) => synth.includes(then));
  if (there.length === ADD.length) return synth;
  if (there.length) throw new Error(`grit.js: web/js/synth.js has only some of the changes, still missing: ${ADD.filter(a => !there.includes(a)).map(a => a[1]).join(' | ')}`);
  return ADD.reduce((text, [now, then]) => { if (text.split(now).length !== 2) throw new Error(`grit.js: web/js/synth.js has changed, look for: ${now}`); return text.replace(now, () => then); }, synth);
}
export const load = text => import(`data:text/javascript,${encodeURIComponent(text)}`);
