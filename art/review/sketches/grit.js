// What the synth can't do yet (2026-12-30), for sounds that are the thing itself: wood that crunches, water that patters, coins, a crowd.
//   q     noise through a narrow band around `from` (to `to`): a knock on wood, a hiss, a drop. The higher, the more it rings.
//   many  that many short copies of a layer within `over` seconds, crowded at first and thinning out, no two alike in
//         pitch, length or loudness (`spread`: how far apart in pitch, in octaves). `seed` deals them out: the same number, the same
//         sound, every time. Two layers with the same seed fall together, so one coin can have its ring and its knock on the wood.
//   grow  the seconds a layer takes to get loud: long for a wave that builds, next to none for metal.
//   hey   a wave: a man shouting "hey", for the crew's cheers. `slide` and the `crew` wave are in the game since 1.4.35.
// art/tools/picks.js adds them to the text of web/js/synth.js, for the owner's page only. To move them into the game, if the
// owner picks a sound that uses them: make the changes in ADD in web/js/synth.js (each is
// [the text there now, the text it becomes]). withGrit() then leaves the text alone. It stops the page if only some are there.
const ADD = [
  // 1. Narrow noise: a ringing filter, as loud whatever its band, that starts at once (a crack that swells is no crack).
  ['{ wave, from, to = from,', '{ wave, from, to = from, at = 0, q = 0, grow = 0,'],
  ['  else for (let i = 0, held = 0,', `  else if (q) for (let i = 0, noise = Math.round(at * rate) * 7919 + 1, y1 = 0, y2 = 0; i < n; i++) {
    const a = TAU * Math.min(hop, 0.45), r = Math.exp(-a / 2 / q);
    noise = (Math.imul(noise, 1103515245) + 12345) >>> 0;
    out[i] = 2 * r * Math.cos(a) * y1 - r * r * y2 + (noise / 2147483648 - 1) * Math.sin(a) * Math.sqrt(2 - 2 * r * r); y2 = y1; y1 = out[i]; hop *= bend;
  }
  else for (let i = 0, held = 0,`],
  ['rise = Math.min(n / 4, (slide ? 0.045 : 0.005) * rate)', 'rise = grow ? grow * rate : q ? 8 : Math.min(n / 4, (slide ? 0.045 : 0.005) * rate)'],
  [`  for (let i = 0; i < rise; i++) out[i] *= i / rise;
  for (let i = Math.ceil(n - 1 - fall); i < n; i++) out[i] *= (n - 1 - i) / fall;`, `  for (let i = 0; i < n; i++) out[i] *= Math.min(1, i / rise, (n - 1 - i) / fall); // it may still be growing when it starts to fall`],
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
// Makes every change in ADD, or none if the text has them all. Anything between the two is a move half done, or a synth.js that has changed.
export function withGrit(synth) {
  const there = ADD.filter(([, then]) => synth.includes(then));
  if (there.length === ADD.length) return synth;
  if (there.length) throw new Error(`grit.js: web/js/synth.js has only some of the changes, still missing: ${ADD.filter(a => !there.includes(a)).map(a => a[1]).join(' | ')}`);
  return ADD.reduce((text, [now, then]) => { if (text.split(now).length !== 2) throw new Error(`grit.js: web/js/synth.js has changed, look for: ${now}`); return text.replace(now, () => then); }, synth);
}
export const load = text => import(`data:text/javascript,${encodeURIComponent(text)}`);
