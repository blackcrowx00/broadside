// Options for the owner to pick from (2026-12-28): two more of every sound and tune (2026-12-29: five for the title and the bosses), in the game's own format
// (web/data/sound.js), so a pick is only a change of numbers. B is "Wood and sea", C is "Arcade". Shown by art/tools/picks.js.
// 2026-12-30: four tunes for the port and four more for the sea, all our own. Those with a `crew` voice need crew.js in the game first.
import { stepsIn } from '../../../web/js/synth.js';

const layer = wave => (from, to, sec, vol, at) => ({ wave, from, ...(to ? { to } : {}), sec, vol, ...(at ? { at } : {}) });
const [n, s, t, r, q, f] = ['noise', 'sine', 'tri', 'reed', 'square', 'flute'].map(layer);
const bell = (hz, sec, vol, at = 0) => [s(hz, 0, sec, vol, at), s(hz * 2.76, 0, sec * 0.5, vol * 0.4, at), s(hz * 5.4, 0, sec * 0.2, vol * 0.2, at)];
const knock = (hz, vol, at = 0) => [t(hz, hz * 0.8, 0.07, vol, at), n(hz * 6, hz * 3, 0.025, vol * 0.6, at)];
const run = (make, notes, gap, sec, vol, last = sec) => notes.flatMap((hz, i) => make(hz, 0, i === notes.length - 1 ? last : sec, vol, i * gap));
const bells = (notes, gap, sec, vol) => notes.flatMap((hz, i) => bell(hz, sec, vol, i * gap));

// name: [what it is called, when it is heard, B, C]
export const FX = {
  tap: ['Button', 'you press a button', knock(420, 0.3), [q(880, 0, 0.03, 0.2)]],
  shot: ['Your cannon', 'your guns fire', [n(2600, 260, 0.24, 0.5), s(130, 48, 0.24, 0.7), t(300, 120, 0.04, 0.3)], [q(620, 90, 0.13, 0.3), n(7000, 2500, 0.05, 0.25)]],
  foeShot: ['Enemy cannon', 'an enemy fires', [n(1300, 200, 0.28, 0.4), s(95, 42, 0.26, 0.5)], [q(330, 70, 0.16, 0.25)]],
  hit: ['Hit', 'a shot hits an enemy', [...knock(210, 0.3), n(2200, 900, 0.06, 0.2)], [q(260, 160, 0.05, 0.22)]],
  sink: ['Enemy sinks', 'an enemy goes under', [n(1100, 260, 0.34, 0.25), s(300, 90, 0.16, 0.3), s(240, 420, 0.07, 0.22, 0.18), s(300, 520, 0.06, 0.18, 0.27)], [q(520, 65, 0.22, 0.25)]],
  splash: ['Splash', 'a shot lands in the water', [n(1900, 5200, 0.07, 0.14), n(5200, 1400, 0.2, 0.14, 0.05), s(500, 900, 0.05, 0.08, 0.1)], [n(9000, 3500, 0.09, 0.14)]],
  lob: ['Throw', 'a keg or mortar shell is thrown', [n(500, 1700, 0.18, 0.22), s(140, 230, 0.16, 0.3)], [q(220, 760, 0.14, 0.2)]],
  boom: ['Explosion', 'something blows up', [n(1100, 90, 0.7, 0.7), s(110, 34, 0.55, 0.8), n(4200, 1500, 0.06, 0.3)], [n(3600, 500, 0.3, 0.45), q(180, 40, 0.3, 0.4)]],
  zap: ['Lightning', 'lightning strikes', [n(10000, 1800, 0.07, 0.35), n(1600, 160, 0.4, 0.35, 0.05)], [q(2100, 300, 0.06, 0.2), q(1700, 200, 0.08, 0.2, 0.06)]],
  whip: ['Whip and harpoon', 'the whip cracks or a harpoon flies', [n(700, 2600, 0.09, 0.2), n(9500, 3500, 0.05, 0.4, 0.09)], [q(300, 1700, 0.08, 0.2)]],
  gem: ['Gem', 'you pick up a gem', bell(1568, 0.16, 0.22), [q(1175, 0, 0.035, 0.16), q(1568, 0, 0.06, 0.16, 0.035)]],
  coin: ['Coin', 'you pick up gold', [...bell(2093, 0.14, 0.2), ...bell(2349, 0.22, 0.2, 0.055)], [q(988, 0, 0.07, 0.2), q(1319, 0, 0.24, 0.2, 0.07)]],
  heal: ['Healing', 'your ship is repaired', [f(392, 0, 0.2, 0.3), f(494, 0, 0.2, 0.3, 0.11), f(587, 0, 0.4, 0.3, 0.22)], run(q, [523, 659, 784, 1047], 0.06, 0.07, 0.2, 0.16)],
  hurt: ['You are hit', 'your ship takes damage', [n(1000, 160, 0.26, 0.5), ...knock(150, 0.6), ...knock(120, 0.4, 0.07)], [q(220, 60, 0.2, 0.42), n(2400, 800, 0.1, 0.3)]],
  crack: ['Breaking wood', 'a crate or rock breaks', [...knock(260, 0.4), ...knock(190, 0.35, 0.05), n(3200, 700, 0.16, 0.35, 0.02)], [n(8000, 2000, 0.06, 0.35), n(4000, 900, 0.08, 0.35, 0.06)]],
  level: ['Level up', 'you gain a level', bells([784, 988, 1175, 1568], 0.12, 0.45, 0.32), run(q, [523, 659, 784, 1047, 1319], 0.07, 0.08, 0.28, 0.34)],
  chest: ['Chest', 'a chest opens or the Wheel stops', [r(110, 165, 0.22, 0.2), ...knock(180, 0.35, 0.2), ...bells([1047, 1319, 1568, 2093], 0.1, 0.4, 0.26).map(l => ({ ...l, at: (l.at || 0) + 0.28 }))], [...run(q, [392, 523, 659, 784], 0.09, 0.09, 0.25), q(1047, 0, 0.45, 0.25, 0.36), t(523, 0, 0.45, 0.3, 0.36)]],
  buy: ['Buying', 'you spend gold', [...knock(330, 0.3), ...bell(1760, 0.18, 0.2, 0.07), ...bell(2217, 0.28, 0.2, 0.13)], run(q, [784, 988, 1568], 0.05, 0.05, 0.2, 0.18)],
  horn: ['Boss horn', 'a boss arrives', [r(98, 0, 1.4, 0.5), r(147, 0, 1.4, 0.35), f(98, 92, 1.4, 0.4), n(300, 160, 1.2, 0.2)], [0, 0.28, 0.56].flatMap(at => [q(147, 0, 0.13, 0.35, at), q(208, 0, 0.13, 0.3, at + 0.14)]).concat(q(104, 0, 0.6, 0.4, 0.84))],
  thunder: ['Thunder', 'the storm comes', [n(7000, 1200, 0.12, 0.5), n(800, 60, 1.9, 0.8, 0.08), s(60, 36, 1.6, 0.6, 0.1), n(500, 90, 0.9, 0.4, 0.75)], [n(2600, 250, 0.9, 0.55), q(75, 38, 0.8, 0.4)]],
  wave: ['Big wave', 'a wave or whirlpool comes', [n(260, 1500, 0.9, 0.4), n(1500, 5200, 0.35, 0.22, 0.6), n(3800, 300, 1.1, 0.36, 0.85)], [n(900, 7500, 0.45, 0.3), n(7500, 900, 0.5, 0.3, 0.42)]],
  win: ['You win', 'a run is won', [...run(f, [392, 494, 587, 784], 0.2, 0.24, 0.35, 0.3), f(988, 0, 1.2, 0.35, 0.82), f(784, 0, 1.2, 0.28, 0.82), f(392, 0, 1.2, 0.35, 0.82), ...bells([1568, 1976, 2349], 0.13, 0.7, 0.14).map(l => ({ ...l, at: (l.at || 0) + 0.85 }))], [...run(q, [523, 523, 523, 698, 784, 880], 0.13, 0.11, 0.28), q(1047, 0, 0.9, 0.3, 0.8), q(659, 0, 0.9, 0.2, 0.8), t(262, 0, 0.9, 0.4, 0.8)]],
  lose: ['You sink', 'a run is lost', [...bell(196, 1.3, 0.5), ...bell(156, 1.8, 0.5, 0.75), n(400, 120, 1.6, 0.18, 0.6)], [q(494, 0, 0.14, 0.28), q(466, 0, 0.14, 0.28, 0.16), q(440, 0, 0.14, 0.28, 0.32), q(415, 110, 0.7, 0.28, 0.48)]],
  swing: ['Sword swing', 'you swing in a cave', [n(600, 2100, 0.13, 0.2)], [q(500, 1100, 0.05, 0.12)]],
  clang: ['Metal clang', 'metal hits stone, or a lever moves', bells([1245], 0, 0.3, 0.26), [q(1760, 0, 0.03, 0.2), q(1319, 0, 0.07, 0.2, 0.03)]],
  warn: ['Danger near', 'a cave creature is about to strike', [...knock(500, 0.3), ...knock(500, 0.3, 0.09)], [q(740, 0, 0.05, 0.2), q(988, 0, 0.08, 0.2, 0.06)]],
  rumble: ['Stone moving', 'a heavy stone slides', [n(260, 120, 0.55, 0.6), n(900, 500, 0.5, 0.12), s(62, 50, 0.5, 0.4)], [0, 0.08, 0.16, 0.24].map(at => q(82, 62, 0.07, 0.3, at))],
  stairs: ['Going down', 'you reach a new cave level', [0, 0.17, 0.34].flatMap((at, i) => knock(240 - i * 40, 0.4, at)), run(q, [659, 523, 392, 262], 0.08, 0.08, 0.22, 0.16)],
  find: ['Secret found', 'you find a secret or a relic', bells([1047, 1245, 1568, 2093], 0.14, 0.6, 0.24), run(q, [784, 740, 622, 440, 415, 659, 831, 1047], 0.075, 0.08, 0.2, 0.3)],
  nope: ['Not allowed', 'a door is locked', [...knock(130, 0.5), ...knock(110, 0.5, 0.13)], [q(147, 0, 0.09, 0.26), q(147, 0, 0.16, 0.26, 0.12)]],
  chatter: ['Monkey thief', 'the monkey steals from you', [f(1100, 1700, 0.06, 0.25), f(1300, 1900, 0.06, 0.25, 0.09), f(1200, 1800, 0.06, 0.25, 0.18), f(1700, 800, 0.16, 0.25, 0.27)], [0, 0.06, 0.12, 0.18].map((at, i) => q(i % 2 ? 1175 : 1568, 0, 0.05, 0.18, at))],
};

// ---------- tunes: a melody, with the bass and the plucks worked out from one chord a bar (8 steps) ----------
const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], SHARP = { Bb: 'A#', Eb: 'D#', Ab: 'G#' };
const tone = (chord, i, oct) => { const [, root, minor] = /^([A-G][#b]?)(m?)$/.exec(chord), k = NOTE.indexOf(SHARP[root] || root) + [0, minor ? 3 : 4, 7, 12][i]; return NOTE[k % 12] + (oct + Math.floor(k / 12)); };
// `how`: one bar, '0' the root, '1' the third, '2' the fifth, '3' the root above; '-' a rest; '0:4' four steps
const turn = (how, i) => (Array.isArray(how) ? how[i % how.length] : how); // a list of bars takes turns
const chords = (names, how, oct) => names.split(' ').map((c, i) => turn(how, i).split(' ').map(x => (x[0] === '-' ? x : tone(c, Number(x[0]), oct) + x.slice(1))).join(' ')).join(' ');
const part = (lead, melody, names, voices) => [{ ...lead, notes: melody.replace(/\| /g, '') }, ...voices.map(({ how, oct, drum, ...v }) => ({ ...v, notes: drum ? names.split(' ').map((_, i) => turn(drum, i)).join(' ') : chords(names, how, oct) }))];
const tune = (stepSec, order, lead, voices, a, b) => ({ stepSec, order, parts: { a: part(lead, a[0], a[1], voices), b: part(lead, b[0], b[1], voices) } });
const bass = (how, oct = 2, more) => ({ wave: 'tri', vol: 0.5, pluck: true, how, oct, ...more }), drum = (d, vol = 0.1) => ({ wave: 'noise', vol, pluck: true, drum: d });

// A longer tune, with as many parts as it likes. A part: [chords, [lead, melody], backing (the bass first), ...more melodies]
const song = (stepSec, order, parts) => ({ stepSec, order, parts: Object.fromEntries(Object.entries(parts).map(([p, [names, lead, voices, ...more]]) => [p, [...part(...lead, names, voices), ...more.map(([v, notes]) => ({ ...v, notes: notes.replace(/\| /g, '') }))]])) });
const reed = (vol = 0.34) => ({ wave: 'reed', vol }), fiddle = (vol = 0.3) => ({ wave: 'fiddle', vol }), flute = (vol = 0.36) => ({ wave: 'flute', vol }), crew = (vol = 0.4) => ({ wave: 'crew', vol }), ring = (vol = 0.08) => ({ wave: 'sine', vol, pluck: true });
const strum = (how, oct, vol = 0.18, wave = 'tri') => ({ wave, vol, pluck: true, how, oct });

export const TUNES = {
  harbour: ['Title and island', 'A slow squeezebox waltz', ['Quiet evening', 'A calm flute over soft plucked strings', tune(0.25, 'aab', { wave: 'flute', vol: 0.36 }, [bass('0:8', 3, { pluck: false, vol: 0.34 }), { wave: 'tri', vol: 0.24, pluck: true, how: '- 2 3 1 - 2 3 2', oct: 3 }],
    ['F#5:3 E5 D5:2 A4:2 | E5:3 F#5 E5:4 | D5:3 C#5 B4:2 F#4:2 | G4:2 B4:2 D5:4 | F#5:3 G5 A5:2 F#5:2 | G5:2 F#5 E5 D5:2 B4:2 | C#5:2 E5:2 A4:2 C#5:2 | D5:6 -:2', 'D A Bm G D G A D'],
    ['B4:2 D5:2 F#5:4 | G5:2 F#5:2 D5:4 | A5:3 F#5 D5:2 E5:2 | E5:6 C#5:2 | D5:2 B4:2 F#5:4 | B5:3 A5 G5:2 E5:2 | A5:2 G5:2 E5:2 C#5:2 | D5:6 -:2', 'Bm G D A Bm G A D'])],
  ['Busy tavern', 'A bouncy arcade polka', tune(0.16, 'aab', { wave: 'square', vol: 0.22 }, [bass('0:2 - - 2:2 - -', 2), { wave: 'tri', vol: 0.22, pluck: true, how: '- - 1:2 - - 2:2', oct: 4 }, drum('- - C8:2 - - C8:2', 0.07)],
    ['E5 G5 E5 C5 G4:2 C5:2 | A4 C5 F5 C5 A5:2 F5:2 | G5 E5 C5 E5 G5:2 E5:2 | D5 E5 D5 B4 G4:4 | E5 G5 E5 C5 G4:2 C5:2 | A5:2 G5 F5 E5:2 D5:2 | B4 D5 G5 F5 D5:2 B4:2 | C5:2 G4:2 C5:2 -:2', 'C F C G C F G C'],
    ['A5:2 E5 C5 A4:2 C5:2 | B4:2 E5 G5 B5:2 G5:2 | A5 G5 F5 A5 C6:2 A5:2 | G5:4 E5:4 | F5 A5 F5 C5 A4:2 C5:2 | E5 G5 E5 C5 G4:2 E5:2 | D5 E5 F5 D5 B4:2 G4:2 | C5:4 -:4', 'Am Em F C F C G C'])],
  ['Steel drums', 'Sunny island drums with a lazy sway', tune(0.17, 'aab', { wave: 'sine', vol: 0.5, pluck: true }, [bass('0:3 2:3 0:2', 2), { wave: 'tri', vol: 0.2, pluck: true, how: '- - 1 - - 1 2 -', oct: 4 }, drum('C8 - C7 C8 - C8 C7 -', 0.07)],
    ['E5 - G5 E5 - C5 E5:2 | F5 - A5 F5 - C5 F5:2 | G5 - B5 G5 - D5 G5:2 | E5 C5 G4 C5 E5:2 -:2 | E5 - G5 E5 - C5 E5:2 | A5 - C6 A5 - F5 A5:2 | G5 F5 E5 D5 B4 D5 F5 D5 | C5:2 E5 C5:3 -:2', 'C F G C C F G C'],
    ['A5 - C6 A5 - E5 A5:2 | G5 - C6 G5 - E5 G5:2 | F5 - A5 F5 - D5 F5:2 | G5 A5 G5 F5 D5:2 -:2 | A5 - C6 A5 - E5 A5:2 | G5 E5 C5 E5 G5:2 C6:2 | B5 A5 G5 F5 D5 F5 B4 D5 | C5:4 -:4', 'Am C Dm G Am C G C'])],
  ['Shore leave', 'A cheerful pirate jig on a squeezebox', tune(0.16, 'aab', { wave: 'reed', vol: 0.34 }, [bass('0:3 2:3', 2), { wave: 'tri', vol: 0.2, pluck: true, how: '- 1 2 - 1 2', oct: 3 }, drum('C6 - C8 C7 - C8', 0.07)],
    ['D5:2 B4 G4 A4 B4 | C5:2 E5 G5:3 | F#5:2 D5 A4 B4 C5 | B4:2 G4 D5:3 | D5:2 B4 G4 A4 B4 | C5 D5 E5 G5:2 E5 | D5 C5 A4 F#4:2 A4 | G4:5 -', 'G C D G G C D G'],
    ['G5:2 E5 B4 E5 G5 | F#5:2 D5 A4:3 | E5:2 C5 G4 C5 E5 | D5 E5 F#5 A5:3 | B5:2 G5 E5 F#5 G5 | A5:2 F#5 D5:3 | C5 E5 G5 F#5 D5 A4 | G4:5 -', 'Em D C D Em D D G'])],
  ['Campfire shanty', 'A slow pirate song: a fiddle over a strummed guitar', tune(0.22, 'aab', { wave: 'fiddle', vol: 0.32 }, [bass('0:4 2:4', 2), { wave: 'tri', vol: 0.22, pluck: true, how: '0 1 2 3 2 1 2 1', oct: 3 }],
    ['A4:2 D5:2 D5:2 E5 F5 | E5:2 C5:2 A4:4 | A4:2 D5:2 F5:2 G5:2 | A5:6 -:2 | Bb5:2 A5:2 G5:2 F5 G5 | A5:2 F5:2 D5:4 | E5:2 F5 E5 C5:2 A4:2 | D5:6 -:2', 'Dm Am Dm F Gm Dm Am Dm'],
    ['F5:2 F5 G5 A5:4 | G5:2 E5:2 C5:4 | F5:2 F5 G5 A5:2 C6:2 | D6:6 -:2 | D6:2 C6:2 A5:2 F5:2 | G5:2 A5 G5 E5:2 C5:2 | D5:2 F5:2 E5:2 C5:2 | D5:6 -:2', 'F C F Bb Dm C Am Dm'])]],
  sea: ['At sea', 'A squeezebox jig', ['Fast fiddle', 'A quick fiddle reel with a stamping beat', tune(0.15, 'aabb', { wave: 'fiddle', vol: 0.3 }, [bass('0:2 2:2 0:2 2:2', 2), { wave: 'tri', vol: 0.16, pluck: true, how: '- 1 - 2 - 1 - 2', oct: 3 }, drum('C5:2 C7:2 C5 C5 C7:2', 0.1)],
    ['E5:2 B4 E5 G5 F#5 E5 D5 | F#5:2 D5 A4 D5 E5 F#5 D5 | G5:2 E5 G5 B5 A5 G5 E5 | F#5 D5 B4 D5 F#5:4 | E5:2 B4 E5 G5 F#5 E5 D5 | F#5 G5 A5 F#5 D5:2 F#5:2 | B5 A5 F#5 D5 E5 F#5 D5 B4 | E5:4 E5:2 -:2', 'Em D Em Bm Em D Bm Em'],
    ['B5:2 G5 D5 B4 D5 G5 B5 | A5:2 F#5 D5 A4 D5 F#5 A5 | C6 B5 A5 C6 E5 A5 C6:2 | B5 G5 E5 G5 B5:4 | D5 G5 B5 G5 D6:2 B5:2 | A5 F#5 D5 F#5 A5:2 F#5:2 | G5 F#5 E5 D5 B4 D5 F#5 D5 | E5:4 E5:2 -:2', 'G D Am Em G D Bm Em'])],
  ['Arcade chase', 'A driving old video game tune', tune(0.14, 'aabb', { wave: 'square', vol: 0.22 }, [bass('0 0 3 0 0 3 0 3', 2), { wave: 'square', vol: 0.07, pluck: true, how: '0 1 2 1 0 1 2 1', oct: 4 }, drum('C5 - C8 - C7 - C8 C8', 0.11)],
    ['D5 A4 D5 F5 A5:2 F5:2 | E5 F5 E5 D5 A4:4 | D5 Bb4 D5 F5 Bb5:2 A5:2 | G5 A5 G5 E5 C5:4 | F5:2 E5 D5 A5:2 D5:2 | Bb5:2 A5 G5 D5:2 G5:2 | E5 C#5 E5 G5 A5:2 E5:2 | D5:6 -:2', 'Dm Dm Bb C Dm Gm A Dm'],
    ['A5:3 G5 F5:2 C5:2 | G5:3 F5 E5:2 C5:2 | F5 E5 D5 F5 A5:4 | E5:2 C5 E5 A5:4 | D6:2 C6 Bb5 F5:2 D5:2 | C6:2 Bb5 G5 E5:2 C5:2 | A5 G5 E5 C#5 E5:2 A4:2 | D5:6 -:2', 'F C Dm Am Bb C A Dm'])],
  ['Full sail', 'Proud and bright: squeezebox and fiddle side by side, over a marching drum', song(0.17, 'abac', {
    a: ['C F G C Am F Bb G', [reed(), 'G4:2 C5:3 D5 E5:2 | F5:3 E5 C5:4 | D5:2 G5:3 F5 D5:2 | E5:6 -:2 | C5:2 A5:3 G5 E5:2 | F5:3 G5 A5:4 | D5:2 F5:2 Bb5:3 A5 | G5:6 -:2'],
      [bass('0:3 0 2:2 0:2', 2), strum('- 1 2 - 1 2 3 -', 3), drum(['C5:2 C8 C8 C6:2 C8:2', 'C5:2 C8 C8 C6 C8 C8 C8'], 0.09)],
      [fiddle(0.18), 'E4:2 G4:3 G4 C5:2 | A4:3 A4 F4:4 | G4:2 D5:3 B4 B4:2 | C5:6 -:2 | A4:2 E5:3 C5 C5:2 | C5:3 C5 F5:4 | Bb4:2 D5:2 F5:3 F5 | D5:6 -:2']],
    b: ['F C Dm Am F C G C', [reed(), 'A5:3 G5 F5:2 C5:2 | G5:4 E5:4 | F5:3 E5 D5:2 A4:2 | E5:4 C5:4 | A4:2 C5:2 F5:2 A5:2 | G5:3 A5 G5:2 E5:2 | D5:2 E5 F5 D5:2 B4:2 | C5:6 -:2'],
      [bass('0:2 2:2 0:2 2:2', 2), strum('- 1 2 - 1 2 3 -', 3), drum(['C5:2 C8 C8 C6:2 C8:2', 'C5:2 C8 C8 C6 C8 C8 C8'], 0.09)],
      [fiddle(0.18), 'C5:3 C5 A4:2 A4:2 | E5:4 C5:4 | D5:3 A4 A4:2 F4:2 | C5:4 A4:4 | F4:2 A4:2 C5:2 F5:2 | E5:3 F5 E5:2 C5:2 | B4:2 C5 D5 B4:2 G4:2 | E4:6 -:2']],
    c: ['Am Em F C Dm Bb G G', [flute(), 'E5:2 C5 E5 A5:4 | G5:2 E5 G5 B5:4 | A5:2 C6:2 A5:2 F5:2 | G5:6 E5:2 | F5:2 D5 F5 A5:4 | Bb5:3 A5 F5:2 D5:2 | G5:2 F5 D5 B4:2 D5:2 | G5:4 -:4'],
      [bass('0:6 2:2', 2), strum('0 1 2 3 2 1 2 1', 3, 0.15), drum(['C8:2 C8:2 C8:2 C8:2', 'C8:2 C8:2 C8 C8 C8:2'], 0.05)]] })],
  ['Pull together', 'A slow rowing song: the crew sings and pulls the oars in time', song(0.2, 'abcb', {
    a: ['Gm Gm F Dm Eb Bb D Gm', [reed(), 'D5:3 Bb4:2 G4 | A4:2 Bb4 G4:3 | C5:3 A4:2 F4 | A4:5 - | Bb4:3 G4:2 Bb4 | D5:2 F5 D5:3 | C5:2 Bb4 A4:2 F#4 | G4:5 -'],
      [bass('0:5 2', 2, { vol: 0.34 }), strum('- 1 2 - 1 2', 3, 0.15), drum('C4:3 C7:3', 0.12)]],
    b: ['Bb F Gm Dm Eb Bb D Gm', [crew(0.5), 'D4:3 F4:2 D4 | C4:3 A3:2 C4 | Bb3:3 D4:2 Bb3 | A3:5 - | G4:3 F4:2 Eb4 | D4:2 Bb3 F4:3 | D4:2 C4 A3:2 F#3 | G3:5 -'],
      [bass('0:5 2', 2, { vol: 0.34 }), strum('- 1 2 - 1 2', 3, 0.12), drum(['C4:3 C7:3', 'C4:3 C7:2 C7'], 0.08)],
      [crew(0.28), 'Bb3:3 D4:2 Bb3 | A3:3 F3:2 A3 | G3:3 Bb3:2 G3 | F3:5 - | Bb3:3 Bb3:2 G3 | F3:2 F3 Bb3:3 | F#3:2 F#3 F#3:2 D3 | D3:5 -'],
      [reed(0.14), '-:6 | -:3 F5 E5 F5 | G5:3 Bb5:2 G5 | F5:2 E5 D5:3 | Eb5:3 G5:3 | F5:5 - | F#5:3 A5:3 | G5:5 -']],
    c: ['Bb Eb F Gm Eb Cm D Gm', [fiddle(), 'F5:2 D5 Bb4 D5 F5 | G5:3 Eb5:3 | A5:2 F5 C5 F5 A5 | Bb5:3 G5:3 | G5:2 F5 Eb5 F5 G5 | C6:2 Bb5 G5:2 Eb5 | A5:2 F#5 D5 F#5 A5 | G5:5 -'],
      [bass('0:3 2:3', 2, { vol: 0.34 }), strum('- 1 2 - 1 2', 3, 0.15), drum('C4:3 C7 C8 C8', 0.07)]] })],
  ['Wide open water', 'Calm: a slow flute over rolling waves', song(0.3, 'abc', {
    a: ['A F#m D A A D Bm E', [flute(), 'E5:5 C#5 | F#5:4 C#5:2 | D5:3 E5 F#5:2 | E5:6 | C#5:3 E5 A5:2 | A5:4 F#5:2 | F#5:3 E5 D5:2 | E5:5 -'],
      [bass('0:6', 3, { pluck: false, vol: 0.26 }), strum(['0 2 3 1 3 2', '0 2 3 2 1 2'], 3, 0.2), drum(['A7:6', 'C8:6'], 0.05)]],
    b: ['D E C#m F#m D A Bm E', [flute(), 'A5:4 F#5:2 | G#5:4 E5:2 | E5:3 G#5 E5:2 | C#5:5 - | D5:3 E5 F#5:2 | A5:3 E5 C#6:2 | B5:4 F#5:2 | G#5:5 -'],
      [bass('0:6', 3, { pluck: false, vol: 0.26 }), strum(['0 1 2 3 2 1', '0 2 1 2 3 2'], 3, 0.2), drum(['A7:6', 'C8:6'], 0.05)],
      [fiddle(0.07), 'F#4:6 | G#4:6 | G#4:6 | A4:6 | F#4:6 | A4:6 | D5:6 | B4:6']],
    c: ['A G D A F#m D E A', [flute(), 'C#5:4 E5:2 | D5:4 B4:2 | A4:3 D5 F#5:2 | E5:5 - | A5:4 C#5:2 | F#5:3 E5 D5:2 | B4:3 C#5 D5:2 | A4:5 -'],
      [bass('0:6', 3, { pluck: false, vol: 0.26 }), strum(['0 2 3 1 3 2', '0 2 3 2 1 2'], 3, 0.2), drum(['A7:6', 'C8:6'], 0.05)]] })],
  ['Surrounded', 'Tense: a restless fiddle over drums that never sit still, for a crowded sea', song(0.13, 'aabcb', {
    a: ['F#m F#m D E F#m F#m Bm C#', [fiddle(), 'C#5:3 F#5:3 E5:2 | C#5:3 A4:3 B4:2 | D5:3 F#5:3 E5:2 | B4:3 E5:3 D5:2 | C#5:3 F#5:3 G#5:2 | B5:3 A5:3 F#5:2 | F#5:3 D5:3 B4:2 | C#5:3 F5:3 G#5:2'],
      [bass('0:3 0:3 2:2', 2, { vol: 0.4 }), strum('0 0 2 0 0 2 3 2', 3, 0.16), drum(['C5:3 C5:3 C7:2', 'C5:3 C5:3 C7 C7'], 0.1)]],
    b: ['F#m E D C# F#m D G C#', [fiddle(), 'A5 F#5 G#5 A5 C#5 F#5 A5:2 | G#5 E5 F#5 G#5 B4 E5 G#5:2 | F#5 D5 E5 F#5 A4 D5 F#5:2 | F5:2 G#5:2 C#5:4 | A5 F#5 G#5 A5 C#5 F#5 A5 B5 | A5:2 D5:2 F#5 A5 D6:2 | B5:3 G5:3 D5:2 | C#5 F5 G#5 B5 G#5:4'],
      [bass('0:3 0:3 2:2', 2, { vol: 0.4 }), strum('0 0 2 0 0 2 3 2', 3, 0.16), drum(['C5:3 C5:3 C7:2', 'C5 C8 C8 C5 C8 C8 C7 C7'], 0.1)],
      [reed(0.12), 'F#4:8 | E4:8 | D4:8 | F4:8 | A4:8 | F#4:8 | G4:8 | F4:8']],
    c: ['F#m F#m D C# Bm D G C#', [reed(), 'F#4:6 G#4:2 | A4:6 F#4:2 | F#4:4 A4:4 | G#4:6 -:2 | B4:6 C#5:2 | D5:4 A4:4 | B4:4 D5:4 | C#5:4 F5:3 -'],
      [bass('0:3 0:3 0:2', 2, { vol: 0.4 }), strum('3 2 1 2 3 2 1 2', 4, 0.07, 'fiddle'), drum(['C4:3 C4:3 C4:2', 'C4:3 C4:3 C6 C6'], 0.13)]] })]],
  boss: ['Boss fight', 'A squeezebox march', ['War drums', 'Slow, low and heavy, with big drums', tune(0.17, 'aab', { wave: 'fiddle', vol: 0.36 }, [bass('0:3 0 0:2 2:2', 2, { vol: 0.6 }), { wave: 'reed', vol: 0.12, how: '0:8', oct: 3 }, drum('C4:3 C4 C6:2 C4:2', 0.32)],
    ['D4:3 D4 F4:2 D4:2 | A4:4 G4 F4 E4:2 | Eb4:3 Eb4 G4:2 Bb4:2 | A4:6 -:2 | Bb4:3 A4 G4:2 D4:2 | F4:3 E4 D4:2 A3:2 | C#4:2 E4:2 G4:2 E4:2 | A4:4 D4:4', 'Dm Dm Eb Dm Gm Dm A Dm'],
    ['D5:3 C5 Bb4:2 F4:2 | C5:3 Bb4 G4:2 E4:2 | D5:4 A4:4 | F4:2 A4:2 D5:4 | G4:2 Bb4:2 D5:3 C5 | Bb4:3 G4 Eb4:4 | A4:2 C#5:2 E5:3 D5 | C#5:6 -:2', 'Bb C Dm Dm Gm Eb A A'])],
  ['Arcade boss', 'Fast and tense, like an old game', tune(0.12, 'aab', { wave: 'square', vol: 0.22 }, [bass('0 0 0 3 0 0 3 0', 2, { vol: 0.55 }), { wave: 'square', vol: 0.07, pluck: true, how: '3 2 1 2 3 2 1 2', oct: 3 }, drum('C5 C8 C7 C8 C5 C5 C7 C8', 0.13)],
    ['E5 B4 E5 B4 G5 E5 B4 E5 | F5 C5 F5 C5 A5 F5 C5 F5 | E5 G5 B5 G5 E5:2 B4:2 | F5:2 E5 F5 A5:4 | G5 D5 G5 B5 D6:2 B5:2 | C6 A5 F5 A5 C6:2 A5:2 | B5 F#5 D#5 F#5 B5:2 A5:2 | G5 F#5 E5 D#5 E5:2 -:2', 'Em F Em F G F B Em'],
    ['G5:4 E5 F5 G5:2 | A5:4 F#5 G5 A5:2 | B5:3 A5 G5:2 F#5:2 | E5:4 B4:4 | C6:3 B5 A5:2 E5:2 | A5:3 G5 F5:2 C5:2 | D#5 F#5 B5 F#5 D#5:2 B4:2 | E5:6 -:2', 'C D Em Em Am F B Em'])],
  ['Broadside!', 'A galloping sea battle: a fast fiddle and cannon drums', tune(0.125, 'aab', { wave: 'fiddle', vol: 0.34 }, [bass('0 0 0 2 2 0', 2, { vol: 0.6 }), { wave: 'reed', vol: 0.1, how: '0:6', oct: 3 }, drum('C4:2 C7 C5 C7 C7', 0.28)],
    ['D5:2 A5 F5 E5 D5 | C5:2 E5 G5:3 | D5:2 A5 F5 G5 A5 | Bb5 A5 G5 A5:3 | Bb5:2 A5 G5 A5 Bb5 | A5:2 F5 D5:3 | G5 F5 E5 C#5 E5 G5 | F5 E5 C#5 D5:3', 'Dm C Dm Dm Gm Dm A Dm'],
    ['F5:2 A5 C6:3 | Bb5:2 G5 D5:3 | E5:2 G5 C6 B5 G5 | A5:2 E5 C5:3 | D6:2 C6 Bb5 A5 G5 | A5 F5 D5 F5:3 | E5 G5 Bb5 A5 G5 E5 | C#5:3 A4:3', 'F Gm C Am Gm Dm A A'])],
  ['Hands to the guns', 'A heavy crew song with stamping boots', tune(0.18, 'aab', { wave: 'reed', vol: 0.36 }, [bass('0:2 0:2 2:2 0:2', 2, { vol: 0.6 }), { wave: 'fiddle', vol: 0.12, how: '0:4 2:4', oct: 3 }, drum('C3:2 C8 C8 C5:2 C8 C8', 0.3)],
    ['E4:2 E4 G4 B4:2 B4:2 | A4 G4 F#4 G4 E4:4 | E4:2 G4:2 B4:2 D5:2 | E5:6 -:2 | D5:2 D5 B4 G4:2 B4:2 | A4 B4 A4 F#4 D4:4 | G4:2 F#4:2 E4:2 D#4:2 | E4:6 -:2', 'Em Em Em Em G D B Em'],
    ['E5:2 E5 F#5 G5:2 E5:2 | D5:2 D5 E5 D5 B4:3 | C5:2 C5 D5 E5:2 C5:2 | B4:6 -:2 | E5:2 E5 F#5 G5:2 B5:2 | A5:2 F#5:2 D5:4 | G5:2 F#5 E5 D#5:2 F#5:2 | E5:6 -:2', 'Em G C Em Em D B Em'])],
  ['Ghost ship', 'Dark and rolling, like a chase in a storm', tune(0.13, 'aab', { wave: 'fiddle', vol: 0.34 }, [bass('0 0 - 0 0 - 0 0', 2, { vol: 0.55 }), { wave: 'square', vol: 0.06, pluck: true, how: '0 1 2 1 3 2 1 2', oct: 4 }, drum('C5 C8 C8 C5 C8 C8 C5 C8', 0.14)],
    ['C5:3 Eb5 D5:2 B4:2 | C5:2 G4:2 Ab4:4 | C5:3 Eb5 G5:2 F#5:2 | G5:6 -:2 | Ab5:3 G5 F5:2 C5:2 | G5:3 F5 Eb5:2 C5:2 | D5:2 F5:2 B4:2 D5:2 | C5:6 -:2', 'Cm Ab Cm G Fm Cm G Cm'],
    ['Eb5:2 G5:2 Bb5:4 | Ab5:2 F5:2 C5:4 | D5:2 F5:2 Bb5:2 Ab5:2 | G5:6 -:2 | C6:3 B5 C6:2 G5:2 | Ab5:3 G5 F5:2 C5:2 | B4 D5 F5 G5 Ab5:2 F5:2 | G5:4 B4:4', 'Eb Fm Bb Eb Cm Fm G G'])]],
  cave: ['Caves', 'Slow and sparse, with drips', ['Deep bells', 'Far-off bells over a low hum', tune(0.32, 'ab', { wave: 'sine', vol: 0.42, pluck: true }, [{ wave: 'flute', vol: 0.3, how: '0:8', oct: 2 }, { wave: 'sine', vol: 0.1, pluck: true, how: '-:3 3:2 -:1 2:2', oct: 5 }],
    ['A4:2 E5:2 C5:4 | -:2 C5:2 F5:4 | D5:2 A4:2 F5:4 | E5:2 G#4:2 B4:4', 'Am F Dm E'], ['E5:2 A5:2 E5:4 | D5:2 G5:2 B4:4 | C5:2 F5:2 A4:4 | G#4:2 B4:2 E5:4', 'Am G F E'])],
  ['Tiptoe', 'Sneaky plucked notes', tune(0.21, 'aab', { wave: 'square', vol: 0.26, pluck: true }, [bass('0:2 -:2 2:2 -:2', 2), drum('- - C8 - - - C8 C8', 0.06)],
    ['C4 - Eb4 - G4 - Eb4 - | Ab4:2 G4 - Eb4 - C4 - | C4 - Eb4 - Ab4 - F4 - | D4 - F4 - B3:2 -:2', 'Cm Cm Ab G'], ['F4 - Ab4 - C5:2 Ab4 - | G4 - Eb4 - C4 - Eb4 - | B3 - D4 - F4 D4 B3 - | C4:2 G3:2 C4:2 -:2', 'Fm Cm G Cm'])]],
  port: ['Port', 'A slow squeezebox waltz',
  ['Yo ho, haul away', 'A stamping crew song: the squeezebox calls and the crew answers', song(0.25, 'abc', {
    a: ['Em Em Em Em G G D D C C G G Am Am B Em', [reed(), 'G5:3 E5 D5 E5 B4:2 | -:8 | B4 D5 G5:2 A5 G5 D5:2 | -:8 | G5:3 E5 C5 D5 E5:2 | -:8 | A5:2 G5 F#5 E5:2 C5:2 | F#5:2 D#5:2 E5:3 -'],
      [bass(['0:4', '2:2 0:2'], 2, { vol: 0.4 }), strum('- 1 2 1', 3, 0.15), drum(['C4:2 C7:2', 'C4:2 C7:2', 'C4:2 C7:2', 'C4:2 C7 C7'], 0.15)],
      [crew(0.5), '-:8 | E4:2 D4:2 E4:3 - | -:8 | D4:2 B3:2 A3:3 - | -:8 | B3:2 C4:2 D4:3 - | C4:2 C4:2 E4:2 E4:2 | D#4:2 F#4:2 E4:3 -'],
      [crew(0.3), '-:8 | B3:2 A3:2 B3:3 - | -:8 | A3:2 G3:2 F#3:3 - | -:8 | G3:2 A3:2 B3:3 - | A3:2 A3:2 C4:2 A3:2 | B3:2 B3:2 G3:3 -']],
    b: ['C C G G D D Em Em C C G G Am B Em Em', [crew(0.5), 'E4:2 G4:4 E4:2 | D4:2 D4 E4 D4:2 B3:2 | A3:2 D4:3 E4 F#4:2 | E4:6 -:2 | E4:2 G4:4 E4:2 | D4:2 B3 D4 G4:4 | E4:2 C4:2 D#4:2 F#4:2 | E4:6 -:2'],
      [bass('0:4', 2, { vol: 0.4 }), strum('- 1 2 1', 3, 0.15), drum(['C4:2 C7:2', 'C4:2 C7:2', 'C4:2 C7:2', 'C4:2 C7 C7'], 0.15)],
      [crew(0.3), 'C4:2 E4:4 C4:2 | B3:2 B3 C4 B3:2 G3:2 | F#3:2 A3:3 A3 D4:2 | B3:6 -:2 | C4:2 E4:4 C4:2 | B3:2 G3 B3 D4:4 | C4:2 A3:2 B3:2 D#4:2 | B3:6 -:2'],
      [reed(0.2), 'E5:2 G5:4 E5:2 | D5:2 D5 E5 D5:2 B4:2 | A4:2 D5:3 E5 F#5:2 | E5:3 G5 F#5 E5 D5 F#5 | E5:2 G5:4 E5:2 | D5:2 B4 D5 G5:4 | E5:2 C5:2 D#5:2 F#5:2 | E5:3 D5 B4 D5 E5:2']],
    c: ['Em Em D D Am Am B B', [fiddle(), 'E5 F#5 G5 E5 B4 E5 G5:2 | D5 E5 F#5 D5 A4 D5 F#5:2 | C5 D5 E5 C5 A4 C5 E5:2 | B4 D#5 F#5 A5 B5:3 -'],
      [bass('0:2 0:2', 2, { vol: 0.4 }), strum('- 1 2 1', 3, 0.15), drum(['C4:2 C7:2', 'C4 C4 C7:2'], 0.15)],
      [crew(0.45), 'E4:2 -:2 E4:2 -:2 | D4:2 -:2 D4:2 -:2 | E4:2 -:2 E4:2 -:2 | D#4:2 D#4:2 F#4:3 -'], [crew(0.3), 'B3:2 -:2 B3:2 -:2 | A3:2 -:2 A3:2 -:2 | C4:2 -:2 C4:2 -:2 | B3:2 B3:2 B3:3 -']] })],
  ['Rum and fiddles', 'A rowdy tavern jig: fiddle, then squeezebox, with claps and shouts', song(0.155, 'aabcb', {
    a: ['A D G A A D G A', [fiddle(), 'A5:2 E5 C#5 B4 C#5 | D5 F#5 A5 F#5:3 | G5:2 D5 B4 A4 B4 | C#5 E5 C#5 A4:3 | A5:2 E5 C#5 D5 E5 | F#5 A5 F#5 D5:2 F#5 | G5 F#5 E5 D5 B4 G4 | A4:2 C#5 A4:2 -'],
      [bass('0:3 2:3', 2, { vol: 0.36 }), strum('- 1 2 - 1 2', 3, 0.16), drum('C5:3 C7:2 C8', 0.08)]],
    b: ['D G D A D G A A', [reed(), 'D5:2 F#5 A5:2 F#5 | B5 A5 G5 D5:3 | F#5:2 D5 A4 D5 F#5 | E5:3 C#5:3 | D5:2 F#5 A5 B5 A5 | G5:2 B5 G5 F#5 D5 | E5 C#5 A4 C#5 D5 E5 | C#5:2 B4 A4:3'],
      [bass('0:3 2:3', 2, { vol: 0.36 }), strum('- 1 2 - 1 2', 3, 0.16), drum(['C5:3 C7:3', 'C5:3 C7 C7 C7'], 0.09)],
      [crew(0.4), '-:6 | -:3 D4:2 - | -:6 | -:3 E4:2 - | -:6 | -:3 D4:2 - | -:6 | E4:2 - E4:2 -'], [crew(0.25), '-:6 | -:3 B3:2 - | -:6 | -:3 C#4:2 - | -:6 | -:3 B3:2 - | -:6 | C#4:2 - C#4:2 -']],
    c: ['F#m D Em A F#m D Em A', [fiddle(), 'C#5:2 A4 F#5:2 C#5 | D5:2 A4 F#5:3 | E5:2 B4 G5:2 E5 | E5 F#5 E5 C#5:3 | F#5 A5 F#5 C#5 F#5 A5 | A5:2 F#5 D5 F#5 A5 | B5 G5 E5 B4 E5 G5 | A5:2 A5 A5:2 -'],
      [bass('0:3 0:3', 2, { vol: 0.36 }), strum('- 1 2 - 1 2', 3, 0.16), drum(['C5:2 C8 C7:2 C8', 'C5:2 C8 C7 C7 C8'], 0.09)],
      [reed(0.18), 'A4:2 F#4 C#5:2 A4 | A4:2 F#4 D5:3 | B4:2 G4 E5:2 B4 | C#5 D5 C#5 A4:3 | C#5 F#5 C#5 A4 C#5 F#5 | F#5:2 D5 A4 D5 F#5 | G5 E5 B4 G4 B4 E5 | C#5:2 C#5 E5:2 -'],
      [crew(0.4), '-:6 | -:6 | -:6 | -:6 | -:6 | -:6 | -:6 | E4:2 E4 E4:2 -']] })],
  ['Last round', 'A swaying waltz: the whole tavern sings, arm in arm, and mugs clink', song(0.21, 'ab', {
    a: ['F Dm Bb F F A G C Bb F Bb A Dm G C F', [crew(0.5), 'F4:4 C4:2 | D4:4 A3:2 | Bb3:2 C4:2 D4:2 | C4:5 - | F4:4 C4:2 | E4:4 C#4:2 | D4:2 E4:2 D4:2 | C4:5 - | D4:4 F4:2 | C4:4 A3:2 | D4:2 F4:2 G4:2 | E4:4 C#4:2 | F4:3 E4 D4:2 | D4:2 B3:2 D4:2 | C4:2 D4:2 E4:2 | F4:5 -'],
      [bass(['0:2 -:4', '2:2 -:4'], 2), strum('-:2 1:2 1:2', 3, 0.13, 'reed'), strum('-:2 2:2 2:2', 3, 0.13, 'reed'), drum('-:2 C8:2 C8:2', 0.05)],
      [crew(0.3), 'A3:4 F3:2 | F3:4 F3:2 | F3:4 Bb3:2 | A3:5 - | A3:4 A3:2 | C#4:4 A3:2 | B3:4 B3:2 | G3:5 - | Bb3:4 D4:2 | A3:4 F3:2 | Bb3:2 D4:2 D4:2 | C#4:4 A3:2 | A3:4 F3:2 | B3:2 G3:2 B3:2 | G3:4 C4:2 | A3:5 -'],
      [fiddle(0.2), '-:6 | -:6 | -:6 | -:2 A5 G5 F5 C5 | -:6 | -:6 | -:6 | -:2 G5 A5 G5 E5 | -:6 | -:6 | -:6 | -:2 A5 G5 E5 C#5 | -:6 | -:6 | -:6 | -:2 F5 G5 A5 C6'],
      [ring(), '-:18 | -:2 F7 C7:3 | -:18 | -:2 G7 C7:3 | -:18 | -:6 | -:18 | -:2 F7 C7:3']],
    b: ['Bb F C F Bb F G C F A Dm Bb F C F F', [fiddle(), 'D5:2 F5:2 Bb5:2 | A5:3 G5 F5:2 | E5:4 G5:2 | F5:3 E5 C5:2 | Bb5:3 A5 G5:2 | A5:2 F5:2 C5:2 | B4:2 D5:2 G5:2 | G5:3 F5 E5:2 | F5:2 A5:2 C6:2 | A5:3 G5 E5:2 | F5:2 E5:2 D5:2 | F5:3 D5 Bb4:2 | C5:2 F5:2 A5:2 | Bb5:2 G5:2 E5:2 | F5:4 C5:2 | F5:4 -:2'],
      [bass(['0:2 -:4', '2:2 -:4'], 2), strum('-:2 1:2 1:2', 3, 0.13, 'reed'), strum('-:2 2:2 2:2', 3, 0.13, 'reed'), drum(['-:2 C8:2 C8:2', '-:2 C8:2 C8 C8'], 0.05)],
      [crew(0.24), 'D4:6 | C4:6 | C4:6 | C4:5 - | D4:6 | C4:6 | D4:6 | E4:5 - | F4:6 | E4:6 | D4:6 | D4:5 - | C4:4 F4:2 | E4:3 F4 G4:2 | F4:4 C4:2 | F4:5 -'],
      [crew(0.16), 'Bb3:6 | A3:6 | G3:6 | A3:5 - | Bb3:6 | A3:6 | B3:6 | C4:5 - | A3:6 | C#4:6 | A3:6 | Bb3:5 - | A3:4 A3:2 | G3:4 C4:2 | A3:4 A3:2 | A3:5 -']] })],
  ['Smugglers\' cove', 'Dark and secret: the crew hums low, and water drips in the cave', song(0.28, 'ab', {
    a: ['Bm Bm G F# Bm Em C F#', [crew(0.5), 'F#3:2 D4:4 C#4:2 | B3:6 -:2 | G3:2 D4:4 B3:2 | C#4:4 A#3:4 | F#3:2 D4:4 E4:2 | E4:3 D4 B3:4 | C4:2 E4:4 D4:2 | C#4:2 A#3:5 -'],
      [bass('0:8', 2), strum(['- - 2 - 3 - 1 -', '- - 2 - 3 2 1 -'], 4, 0.16), drum(['A7:8', 'C8:8'], 0.05)],
      [crew(0.22), 'D3:8 | D3:8 | D3:8 | C#3:8 | D3:8 | E3:8 | E3:8 | C#3:8'], [ring(0.09), '-:7 F#6 | -:3 B6 -:4 | -:8 | -:5 C#7 -:2 | -:8 | -:6 B6 - | -:8 | -:4 F#6 -:3']],
    b: ['G D Em Bm G Em C F#', [fiddle(0.28), 'B4:3 D5 G5:4 | F#5:3 E5 D5:2 A4:2 | G4:2 B4:2 E5:3 F#5 | D5:6 -:2 | B4:3 D5 G5:2 A5:2 | B5:3 A5 G5:2 E5:2 | E5:3 D5 C5:4 | A#4:2 C#5:2 F#5:4'],
      [bass('0:5 2:3', 2), strum(['- - 2 - 3 - 1 -', '- - 2 - 3 2 1 -'], 4, 0.14), drum(['A7:8', 'C8:8'], 0.05)],
      [crew(0.28), 'D4:8 | D4:8 | E4:8 | D4:6 -:2 | D4:8 | E4:8 | E4:8 | C#4:6 -:2'], [crew(0.2), 'B3:8 | A3:8 | B3:8 | B3:6 -:2 | B3:8 | B3:8 | C4:8 | A#3:6 -:2'], [ring(0.09), '-:8 | -:6 A6 - | -:8 | -:7 F#6 | -:8 | -:5 B6 -:2 | -:8 | -:8']] })]],
};
for (const [k, [, , ...o]] of Object.entries(TUNES)) for (const [name, , { parts }] of o) for (const p of Object.values(parts)) { const l = p.map(v => stepsIn(v.notes)); if (new Set(l).size > 1) throw new Error(`${k}, ${name}: the voices are ${l} steps long`); }
