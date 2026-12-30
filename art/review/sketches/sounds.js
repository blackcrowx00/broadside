// Options for the owner to pick from (2026-12-28): two more of every sound and tune (2026-12-29: five for the title and the bosses), in the game's own format
// (web/data/sound.js), so a pick is only a change of numbers. B is "Wood and sea", C is "Arcade". Shown by art/tools/picks.js.
// 2026-12-30: four tunes for the port and four more for the sea, all our own. The `crew` voice is in the game since 1.4.35.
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
  // no options yet: their one version is A, in before.js
  ouch: ['Hurt in a cave', 'something hits you in a cave: a dull thump, and it knocks the breath out of you'],
  whet: ['Sharper weapon', 'your weapon gets sharper in a cave: a blade drawn twice over a whetstone'],
  stone: ['Shot in the rock', 'a shot hits the wall of a cave: a small crack, and bits of stone that fly'],
};

// ---------- sounds the owner asked to try again: made from what really happens, not from a game's beep. The `hey` wave is not in the game (grit.js) ----------
// One line a sound: what we listened for, then the new versions: [name, what it is like, layers]. They become D, E, F and so on, and the page
// puts the sound at its top by itself. band: noise in a narrow band (q: how much it rings); bits: how many, within how many seconds, dealt by which seed.
const band = (from, to, q, sec, vol, at, more) => ({ ...n(from, to, sec, vol, at), q, ...more }), bits = (many, over, seed, spread) => ({ many, over, seed, ...(spread !== undefined && { spread }) });
const swell = grow => ({ grow, pluck: false }), modes = (list, sec, vol, at, more) => list.map(([hz, long, loud]) => ({ ...s(hz, 0, sec * long, vol * loud, at), grow: 0.0005, ...more }));
const coin = (hz, sec, vol, at, more) => modes([[hz, 1, 1], [hz * 1.73, 0.7, 0.6], [hz * 2.33, 0.5, 0.45]], sec, vol, at, more); // a free round plate rings at 1, 1.73 and 2.33
const shipBell = (hz, sec, vol, at) => [...modes([[hz / 2, 1, 0.45], [hz, 1, 0.6], [hz * 1.005, 1, 0.35], [hz * 1.19, 0.7, 0.45], [hz * 1.5, 0.5, 0.2], [hz * 2, 0.6, 0.6], [hz * 2.66, 0.35, 0.35], [hz * 4.07, 0.2, 0.25]], sec, vol, at), band(3800, 3200, 2, 0.008, vol * 0.6, at)];
const nail = (hz, vol, at) => [band(420, 330, 4, 0.06, vol * 0.7, at), band(5200, 4200, 1, 0.006, vol * 0.8, at), ...modes([[hz, 1, 0.45], [hz * 2.7, 0.5, 0.3]], 0.05, vol, at)];
const tok = (hz, sec, vol, at) => [...modes([[hz, 1, 0.8], [hz * 1.06, 0.7, 0.3], [hz * 2.42, 0.45, 0.4], [hz * 4.1, 0.2, 0.2]], sec, vol, at), band(3000, 1800, 1, 0.005, vol * 0.5, at)]; // wood that rings: hollow, and over at once
const saw = (from, to, sec, vol, at) => [band(from, to, 1.4, sec, vol * 0.4, at, swell(0.04)), ...Array.from({ length: Math.round(sec * 80) }, (_, i) => band(from * 1.5, to * 1.5, 3, 0.008, vol, at + i / 80))]; // its teeth, 80 a second
const cannon = (vol, at) => [n(1900, 160, 0.5, vol, at), s(125, 45, 0.3, vol * 0.45, at), n(6000, 1500, 0.03, vol * 0.7, at)];
const shout = (wave, from, to, sec, vol, at, more) => ({ ...layer(wave)(from, to, sec, vol, at), slide: 0.12, grow: 0.02, ...more });
// What the player hears on healing: a soft chord that swells and glides up to its notes, each sung by three that are not quite in tune; a heart, lub and dub; a swallow.
const glow = (up, notes, sec, vol, at, seed) => notes.map((hz, i) => ({ ...t(hz * up, hz, sec, vol / (1 + i * 0.35), at), slide: 0.1, grow: sec * 0.45, ...bits(3, 0.05, seed + i, 0.012) }));
const thump = (hz, sec, vol, at) => [s(hz * 0.24, hz * 0.12, sec * 1.3, vol * 0.3, at), t(hz * 0.8, hz * 0.45, sec, vol * 0.45, at), { ...band(hz, hz * 0.75, 3, sec * 0.8, vol, at), grow: 0.005 }]; // the chest, and the knock a phone can play
const beat = (vol, at) => [...thump(560, 0.1, vol, at), ...thump(700, 0.075, vol * 0.8, at + 0.14)];
const gulp = (up, vol, at) => [band(560 * up, 400 * up, 3, 0.03, vol * 0.6, at), { ...s(340 * up, 590 * up, 0.08, vol, at + 0.01), grow: 0.018 }, { ...s(680 * up, 1180 * up, 0.07, vol * 0.2, at + 0.01), grow: 0.018 }, s(600 * up, 860 * up, 0.03, vol * 0.45, at + 0.078)];
export const AGAIN = {
  hit: ['A cannonball knocks into another ship, some way off: a short thunk, and a chip or two.',
    ['Thunk', 'Dull: a low knock on thick planks', [band(430, 330, 5, 0.05, 1), band(900, 700, 6, 0.022, 0.5), band(2300, 1900, 6, 0.008, 0.3, 0.034), band(2900, 2500, 6, 0.006, 0.2, 0.056)]],
    ['Hollow knock', 'Hollow: like knuckles on a barrel', tok(560, 0.075, 0.8)],
    ['Chip', 'Crisp: a small crack, and chips that fly', [band(1250, 900, 3, 0.018, 1), band(5000, 3000, 1, 0.005, 0.5), band(2700, 2300, 5, 0.009, 0.7, 0.014, bits(6, 0.075, 3))]]],
  coin: ['A gold coin lands on other coins.',
    ['Clink', 'One coin on a pile, with a small bounce', [...coin(3050, 0.1, 0.5), ...coin(3420, 0.07, 0.35, 0.004), ...coin(3180, 0.06, 0.28, 0.07), ...coin(3560, 0.04, 0.16, 0.112), band(6500, 5500, 1, 0.005, 0.3)]],
    ['Coin on deck', 'One coin drops on wood and rattles till it lies still', [0, 0.075, 0.13, 0.17, 0.2, 0.222, 0.238].flatMap((at, i) => [...coin(2700 + i * 40, 0.035, 0.5 * 0.8 ** i, at), band(700 + i * 30, 620, 6, 0.018, 0.55 * 0.8 ** i, at)])],
    ['Three coins', 'A few coins at once, light and jingly', [...coin(3300, 0.09, 0.7, 0, bits(5, 0.11, 6, 0.3)), ...coin(2850, 0.08, 0.4), band(6500, 5500, 1, 0.005, 0.25)]]],
  heal: ['A heart in a bubble floats out of a broken crate and flies into your ship. It is also what you hear when you eat something in a cave.',
    // D, E and F are a carpenter at work, which is not what happens: the owner turned all three down (2026-12-30). G, H and I are the heart in its bubble, and something good to eat or drink
    ['Hammer and nail', 'Three good blows drive a nail in, and one light tap', [...nail(1900, 0.8), ...nail(2080, 0.9, 0.16), ...nail(2300, 1, 0.32), ...nail(2300, 0.4, 0.45)]],
    ['Wooden mallet', 'A wooden mallet taps the planks tight', [...tok(820, 0.09, 0.7), ...tok(750, 0.09, 0.7, 0.12), ...tok(820, 0.09, 0.7, 0.24), ...tok(930, 0.11, 0.9, 0.42)]],
    ['Saw and hammer', 'Two strokes of a saw, then two blows', [...saw(1500, 2300, 0.15, 0.8, 0), ...saw(2100, 1400, 0.14, 0.7, 0.17), ...nail(2000, 0.9, 0.36), ...nail(2250, 1, 0.5)]],
    ['Bubble pop', 'The bubble bursts with a wet little pop, then something soft and warm rises', [n(9000, 3500, 0.006, 0.4), s(520, 1500, 0.034, 1, 0.002), s(1150, 2100, 0.018, 0.35, 0.032), { ...s(1700, 2500, 0.014, 0.25, 0.04), ...bits(5, 0.08, 4) }, ...glow(0.64, [392, 587, 784, 988], 0.46, 0.5, 0.07, 5), band(700, 1200, 2, 0.34, 0.04, 0.08, { grow: 0.15 })]],
    ['Heartbeat', 'Two heartbeats, the second one stronger, with a warm hum under it', [...beat(0.6, 0), ...beat(1, 0.38), ...glow(0.94, [220, 330, 440, 554], 0.36, 0.7, 0.33, 7)]],
    ['Swig of rum', 'A cork pops, two gulps, and a happy "ahh"', [n(7000, 2500, 0.004, 0.5), band(950, 800, 5, 0.03, 0.8), s(520, 880, 0.04, 0.7, 0.001), band(640, 610, 12, 0.08, 0.45, 0.004), ...gulp(1, 0.5, 0.14), ...gulp(1.12, 0.5, 0.29), shout('ah', 170, 132, 0.6, 0.75, 0.46, { grow: 0.06 }), shout('ah', 164, 146, 0.32, 0.3, 0.47, { pluck: false, grow: 0.07, ...bits(3, 0.03, 5, 0.02) }), band(1500, 1050, 1.5, 0.5, 0.08, 0.43, { grow: 0.07 }), band(2700, 2300, 2, 0.45, 0.07, 0.43, { grow: 0.07 })]]],
  level: ['Good news on board: your ship is stronger.',
    ['Ship\'s bell', 'The bell on deck, rung twice', [...shipBell(980, 0.5, 0.45), ...shipBell(980, 0.95, 0.6, 0.19)]],
    ['Crew shouts hey', 'Stamp, stamp, and the whole crew shouts', [0, 0.15].flatMap(at => [band(260, 160, 1.5, 0.08, 0.6, at), n(1800, 500, 0.03, 0.4, at)]).concat(band(2300, 1700, 1, 0.05, 0.3, 0.29, swell(0.02)), shout('hey', 300, 225, 0.3, 0.7, 0.31, { pluck: false, ...bits(12, 0.04, 3, 0.3) }), shout('crew', 210, 165, 0.28, 0.7, 0.31, { pluck: false, ...bits(6, 0.04, 8, 0.25) }))],
    ['Sail snaps full', 'A gust, the sail fills with a clap, and the bell rings once', [band(450, 1300, 1.2, 0.2, 0.5, 0, swell(0.17)), n(7000, 900, 0.05, 1, 0.2), band(230, 140, 1.4, 0.17, 1, 0.2), band(900, 600, 2, 0.03, 0.6, 0.31), band(800, 560, 2, 0.028, 0.45, 0.375), band(760, 520, 2, 0.025, 0.3, 0.425), ...shipBell(1170, 0.7, 0.3, 0.24)]]],
  buy: ['A handful of coins goes over a wooden counter.',
    ['Handful of coins', 'Coins poured out on the counter', [...coin(3000, 0.07, 0.7, 0, bits(15, 0.34, 4, 0.3)), band(620, 540, 6, 0.022, 0.7, 0, bits(15, 0.34, 4, 0.3))]],
    ['Slid across', 'A small stack slides over the wood and clinks down', [band(2100, 3100, 2, 0.24, 0.22, 0, swell(0.06)), ...coin(2700, 0.02, 0.35, 0.01, bits(20, 0.26, 5, 0.35)), ...[0.25, 0.29, 0.345].flatMap((at, i) => [...coin(2900 + i * 230, 0.06, 0.5 - i * 0.1, at), band(560, 500, 6, 0.025, 0.5 - i * 0.1, at)])]],
    ['Purse on the counter', 'A full purse lands with a thump and a jingle', [band(210, 130, 1.5, 0.11, 1), n(1200, 400, 0.04, 0.5), ...coin(2500, 0.05, 0.45, 0.006, bits(14, 0.2, 9, 0.3))]]],
  wave: ['The water draws back, a roar grows, it breaks, and the foam hisses away.',
    ['Breaker', 'A big wave builds up and crashes over', [band(1700, 700, 0.7, 0.5, 0.2, 0, swell(0.2)), { ...n(220, 800, 0.82, 0.45, 0.05), ...swell(0.8) }, band(260, 520, 1, 0.75, 0.4, 0.12, swell(0.7)), n(7000, 700, 0.7, 1.5, 0.85), band(800, 350, 0.7, 0.55, 1.5, 0.85), band(5200, 3400, 0.6, 1, 0.45, 0.9), band(3800, 3200, 5, 0.012, 0.6, 1, bits(44, 0.85, 3))]],
    ['Whirlpool', 'Water that turns faster and faster, and gurgles', [...[[0, 0.42], [0.42, 0.37], [0.78, 0.33], [1.09, 0.3], [1.36, 0.42]].flatMap(([at, sec], i) => [band(420 + i * 60, 1100 + i * 140, 1.3, sec, 1.2, at, { grow: sec * 0.5 }), band(2600, 3800, 0.9, sec, 0.5, at, { grow: sec * 0.5 })]), { ...n(160, 260, 1.7, 0.2), ...swell(0.6) }, { ...s(330, 560, 0.07, 0.9, 0.12), ...bits(18, 1.5, 5, 0.5) }]],
    ['Crash and foam', 'It hits at once, then a long hiss of foam', [n(9000, 900, 0.5, 1), band(700, 260, 0.7, 0.45, 1), s(95, 45, 0.4, 0.6), band(5600, 2600, 0.5, 1.4, 0.55, 0.08), band(3400, 2900, 5, 0.013, 0.8, 0.15, bits(56, 1.2, 6)), { ...s(700, 1000, 0.025, 0.25, 0.3), ...bits(12, 1, 2) }]]],
  win: ['The fight is won, and everyone on deck knows it.',
    ['Cannon salute', 'Three cannons, and the crew cheers', [...cannon(0.7), ...cannon(0.75, 0.27), ...cannon(0.8, 0.54), shout('hey', 270, 250, 0.92, 0.6, 0.5, { grow: 0.2, ...bits(18, 0.16, 4, 0.35) }), shout('crew', 220, 240, 0.9, 0.55, 0.5, { grow: 0.2, ...bits(8, 0.16, 9, 0.3) }), band(1500, 1200, 1, 1.2, 0.5, 0.55, { grow: 0.3 })]],
    ['Hip hip hooray', 'Two short shouts, one long cheer, and the bell rings', [...[0, 0.3].flatMap((at, i) => [shout('hey', 255, 215, 0.16, 0.7, at, { pluck: false, ...bits(10, 0.03, 3 + i, 0.25) }), shout('crew', 190, 165, 0.16, 0.6, at, { pluck: false, ...bits(5, 0.03, 6 + i, 0.2) })]), shout('crew', 200, 215, 0.13, 0.8, 0.6, { pluck: false, ...bits(9, 0.03, 5, 0.25) }), shout('hey', 270, 310, 0.8, 0.6, 0.76, bits(18, 0.08, 8, 0.32)), shout('crew', 200, 230, 0.8, 0.5, 0.76, bits(7, 0.08, 2, 0.25)), band(1600, 1300, 1, 1, 0.4, 0.78, { grow: 0.1 }), ...[0.8, 0.98, 1.26, 1.44].flatMap(at => shipBell(980, 0.45, 0.3, at))]],
    ['Bell, song and cannon', 'The bell twice, the crew sings three proud notes, and one cannon', [...shipBell(980, 0.4, 0.4), ...shipBell(980, 0.6, 0.45, 0.17), ...[[0.42, 0.26, [196, 262, 330]], [0.68, 0.24, [220, 262, 349]], [0.93, 0.72, [196, 262, 392]]].flatMap(([at, sec, notes], i) => notes.map((hz, k) => shout('crew', hz, 0, sec, 0.62, at, { slide: 0.07, ...(i < 2 && { pluck: false }), ...bits(3, 0.03, 2 + i * 3 + k, 0.012) }))), ...cannon(0.55, 0.95)]]],
  hurt: ['A cannonball goes through the side of your ship: a thud, wood that crunches, splinters that fly.',
    ['Hull smash', 'Big: a heavy thud, a long crunch, and bits that rattle off', [s(150, 46, 0.26, 0.55), band(280, 160, 1.5, 0.14, 0.7), n(4200, 700, 0.05, 0.6), band(950, 640, 5, 0.032, 1, 0.01, bits(28, 0.42, 3)), band(2400, 1600, 3, 0.014, 1, 0.015, bits(26, 0.46, 8)), band(500, 420, 9, 0.06, 0.8, 0.05, bits(7, 0.3, 11)), band(2900, 2600, 9, 0.022, 0.7, 0.24, bits(12, 0.38, 5))]],
    ['Plank snap', 'Short: one hard crack, then a few dry snaps', [s(190, 80, 0.09, 0.35), n(8000, 2500, 0.014, 0.8), band(1100, 800, 4, 0.05, 1), band(1500, 1050, 5, 0.03, 0.8, 0.066), band(860, 640, 6, 0.045, 0.9, 0.118), band(2600, 1700, 3, 0.012, 0.9, 0.012, bits(12, 0.23, 4))]],
    ['Splinters flying', 'Sharp: the wood bursts, and splinters rain on the deck', [s(170, 70, 0.1, 0.4), n(9000, 2500, 0.045, 0.6), band(1500, 1100, 3, 0.022, 0.9, 0.006, bits(14, 0.16, 2)), band(3300, 2700, 5, 0.014, 0.6, 0.03, bits(30, 0.62, 6)), band(1250, 1150, 16, 0.03, 0.5, 0.14, bits(10, 0.5, 9))]]],
  splash: ['Something drops into the water: a small slap, the plunk of the bubble closing, and the spray that falls back.',
    ['Plunk', 'Heavy: a deep plunk, like a stone in a pond', [band(1500, 700, 0.8, 0.03, 0.45), s(300, 540, 0.11, 0.6, 0.028), s(520, 800, 0.05, 0.22, 0.135), band(3600, 2400, 0.8, 0.17, 0.13, 0.012), { ...s(1300, 1700, 0.018, 0.13, 0.12), ...bits(5, 0.13, 3) }]],
    ['Plip', 'Light: a pebble, a quick little plip and a few drops', [band(3200, 2200, 0.8, 0.018, 0.4), s(840, 1250, 0.045, 0.4, 0.014), s(1250, 1650, 0.03, 0.2, 0.07), band(4800, 3600, 0.8, 0.1, 0.09, 0.008), { ...s(1900, 2400, 0.014, 0.18, 0.04), ...bits(6, 0.12, 5) }]],
    ['Spray', 'Sharp: a slap, then a shower of drops that patter back', [band(1700, 4600, 0.8, 0.05, 0.4), band(5200, 3000, 0.8, 0.19, 0.2, 0.035), s(340, 620, 0.07, 0.22, 0.03), { ...s(1900, 2600, 0.016, 0.3, 0.09), ...bits(14, 0.25, 7) }, band(4200, 3800, 3, 0.012, 0.3, 0.1, bits(16, 0.24, 2))]]],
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
      [crew(0.28), 'D4:8 | D4:8 | E4:8 | D4:6 -:2 | D4:8 | E4:8 | E4:8 | C#4:6 -:2'], [crew(0.2), 'B3:8 | A3:8 | B3:8 | B3:6 -:2 | B3:8 | B3:8 | C4:8 | A#3:6 -:2'], [ring(0.09), '-:8 | -:6 A6 - | -:8 | -:7 F#6 | -:8 | -:5 B6 -:2 | -:8 | -:8']] })],
  // 2026-12-30, after the owner liked B and D: three more where the crew sings and stamps.
  ['Fill the mugs', 'Fast and merry: the crew sings in short bursts, stamps, and holds the long notes together', song(0.17, 'abcb', {
    a: ['D D D D G G A A D A D G Em A D D', [crew(0.5), 'F#4:3 E4 D4:2 A3:2 | B3 D4 D4:2 -:4 | G4:3 F#4 E4:2 B3:2 | C#4 E4 E4:2 -:4 | F#4:2 D4:2 G4:2 E4:2 | F#4:2 D4:2 B3:4 | E4:2 G4:2 F#4 E4 C#4:2 | D4:2 D4:2 D4:3 -'],
      [bass(['0:4', '2:4'], 2, { vol: 0.36 }), strum('-:2 1 2', 3, 0.15), drum(['C4:2 C7:2', 'C4:2 C7 C7'], 0.12)],
      [crew(0.3), 'D4:3 C#4 A3:2 F#3:2 | F#3 A3 A3:2 -:4 | B3:3 A3 G3:2 G3:2 | A3 C#4 C#4:2 -:4 | D4:2 A3:2 C#4:2 C#4:2 | D4:2 A3:2 G3:4 | B3:2 B3:2 A3 A3 A3:2 | A3:2 A3:2 F#3:3 -'],
      [reed(0.24), '-:8 | -:4 D5 E5 F#5 A5 | -:8 | -:4 E5 F#5 G5 E5 | F#5:2 D5:2 G5:2 E5:2 | F#5:2 D5:2 B4:4 | E5:2 G5:2 F#5 E5 C#5:2 | D5 F#5 A5 F#5 D5:3 -']],
    b: ['G G D D G G A A G G D D Em A D D', [crew(0.5), 'G4:4 D4:2 E4:2 | F#4:4 D4:4 | G4:4 D4:2 B3:2 | E4:6 -:2 | G4:4 D4:2 E4:2 | F#4:4 D4:2 A3:2 | B3:2 E4:2 E4:2 C#4:2 | D4:6 -:2'],
      [bass(['0:4', '2:4'], 2, { vol: 0.36 }), strum('-:2 1 2', 3, 0.13), drum(['C4:2 C7:2', 'C4:2 C7 C7'], 0.12)],
      [crew(0.3), 'B3:4 B3:2 B3:2 | D4:4 A3:4 | D4:4 B3:2 G3:2 | C#4:6 -:2 | B3:4 B3:2 B3:2 | D4:4 A3:2 F#3:2 | G3:2 B3:2 C#4:2 A3:2 | F#3:6 -:2'],
      [fiddle(0.18), '-:2 G5 A5 B5:2 G5:2 | A5 F#5 D5 F#5 A5:2 F#5:2 | -:2 G5 A5 B5 A5 G5:2 | E5 F#5 E5 C#5 A4:2 -:2 | -:2 G5 A5 B5:2 G5:2 | A5 F#5 D5 F#5 A5 G5 F#5 D5 | E5 G5 B5 G5 A5 G5 E5 C#5 | D5 F#5 A5 F#5 D5:2 -:2']],
    c: ['Bm Bm F#m F#m G G D D Em Em Bm Bm Em Em A A', [reed(), 'B4 D5 F#5 D5 B5:2 F#5:2 | A5:2 F#5 C#5 F#5:4 | B5 A5 G5 D5 G5:2 D5:2 | F#5:2 A5 F#5 D5:4 | E5 G5 B5 G5 E5:2 B4:2 | D5 F#5 B5 A5 F#5:2 D5:2 | E5:2 G5:2 B5:2 G5:2 | A5:2 A5:2 A5:3 -'],
      [bass(['0:4', '2:4'], 2, { vol: 0.36 }), strum('-:2 1 2', 3, 0.15), drum(['C4:2 C7:2', 'C4 C8 C7:2'], 0.12)],
      [crew(0.45), '-:8 | -:4 C#4:2 F#4:2 | -:8 | -:4 F#4:2 D4:2 | -:8 | -:4 F#4:2 D4:2 | -:8 | E4:2 E4:2 E4:3 -'], [crew(0.3), '-:8 | -:4 A3:2 C#4:2 | -:8 | -:4 D4:2 A3:2 | -:8 | -:4 D4:2 B3:2 | -:8 | C#4:2 C#4:2 C#4:3 -']] })],
  ['One-eyed waltz', 'A cheeky dark waltz: stamp, clap, clap, and a fiddle that shows off', song(0.16, 'abc', {
    a: ['Am Am E E E E Am Am Dm Dm Am Am F E Am Am', [crew(0.5), 'E4:4 C4:2 | A3:4 B3:2 | C4:2 B3:2 G#3:2 | B3:5 - | D4:4 B3:2 | G#3:4 B3:2 | C4:2 B3:2 A3:2 | E4:5 - | F4:4 D4:2 | A3:4 D4:2 | E4:2 D4:2 C4:2 | A3:5 - | A3:2 C4:2 F4:2 | E4:2 D4:2 B3:2 | A3:5 - | -:2 E4:2 E4 -'],
      [bass(['0:2 -:4', '2:2 -:4'], 2, { vol: 0.42 }), strum('-:2 1:2 1:2', 3, 0.12, 'reed'), strum('-:2 2:2 2:2', 3, 0.12, 'reed'), drum('C4:2 C7:2 C7:2', 0.1)],
      [crew(0.3), 'C4:4 A3:2 | E3:4 G#3:2 | A3:2 G#3:2 E3:2 | G#3:5 - | B3:4 G#3:2 | E3:4 G#3:2 | A3:2 G#3:2 E3:2 | C4:5 - | D4:4 A3:2 | F3:4 A3:2 | C4:2 B3:2 A3:2 | E3:5 - | F3:2 A3:2 C4:2 | B3:2 B3:2 G#3:2 | E3:5 - | -:2 C4:2 C4 -'],
      [fiddle(0.2), '-:18 | -:2 E5 F5 E5 D5 | -:18 | -:2 A5 G#5 A5 E5 | -:18 | -:2 A4 C5 E5 A5 | -:18 | -:6']],
    b: ['C C G G Am Am E E F F C C Dm E Am Am', [crew(0.5), 'E4:2 F4:2 G4:2 | G4:4 E4:2 | D4:2 E4:2 F4:2 | D4:5 - | C4:2 D4:2 E4:2 | E4:4 C4:2 | B3:2 C4:2 D4:2 | B3:5 - | A3:2 C4:2 F4:2 | F4:4 D4:2 | E4:2 G4:2 E4:2 | C4:5 - | D4:2 F4:2 D4:2 | E4:2 D4:2 B3:2 | C4:3 B3 A3:2 | A3:5 -'],
      [bass(['0:2 -:4', '2:2 -:4'], 2, { vol: 0.42 }), strum('-:2 1:2 1:2', 3, 0.12, 'reed'), strum('-:2 2:2 2:2', 3, 0.12, 'reed'), drum(['C4:2 C7:2 C7:2', 'C4:2 C7:2 C7 C7'], 0.1)],
      [crew(0.3), 'C4:2 C4:2 E4:2 | E4:4 C4:2 | B3:2 C4:2 D4:2 | B3:5 - | A3:2 B3:2 C4:2 | C4:4 A3:2 | G#3:2 A3:2 B3:2 | G#3:5 - | F3:2 A3:2 A3:2 | A3:4 A3:2 | C4:2 E4:2 C4:2 | G3:5 - | A3:2 A3:2 A3:2 | G#3:2 G#3:2 G#3:2 | A3:3 G#3 E3:2 | E3:5 -'],
      [reed(0.18), '-:18 | -:2 B4 D5 G5:2 | -:18 | -:2 E5 D5 B4 G#4 | -:18 | -:2 G5 E5 C5:2 | -:18 | A5:2 A5:2 -:2']],
    c: ['Am Dm E Am F Dm E E', [fiddle(), 'A5:3 G#5 A5:2 | F5:3 E5 D5:2 | G#5 F5 E5 D5 B4 G#4 | A4 C5 E5:3 - | C6:3 B5 A5:2 | F5:2 A5:2 D5:2 | E5 F5 E5 D5 B4 D5 | G#5:2 E5:2 -:2'],
      [bass(['0:2 -:4', '2:2 -:4'], 2, { vol: 0.42 }), strum('-:2 1:2 1:2', 3, 0.12, 'reed'), strum('-:2 2:2 2:2', 3, 0.12, 'reed'), drum('C4:2 C7:2 C7:2', 0.1)],
      [crew(0.45), '-:6 | -:6 | -:6 | -:4 E4 E4 | -:6 | -:6 | -:6 | E4:2 E4:2 -:2'], [crew(0.3), '-:6 | -:6 | -:6 | -:4 C4 C4 | -:6 | -:6 | -:6 | B3:2 B3:2 -:2']] })],
  ['Two tables', 'Nearly all voices: one table sings a line, the other sings it back, with boots, fists and mugs', song(0.15, 'abc', {
    a: ['Cm Cm F Bb Cm Cm Bb Cm Eb Eb Bb Bb Eb F Gm Cm', [crew(0.5), 'C4:2 C4 Eb4:2 F4 G4:5 - | -:12 | C4:2 C4 Eb4:2 F4 G4:5 - | -:12 | G4:2 F4 Eb4:2 F4 G4:5 - | -:12 | G4:3 Eb4:3 F4:3 C4:3 | D4:3 Bb3:3 C4:5 -'],
      [bass(['0:6', '2:3 0:3'], 2, { vol: 0.24 }), strum('-:3 1:3', 3, 0.1, 'reed'), drum(['C4:3 C7:3', 'C4:2 C8 C7:2 C8'], 0.1)],
      [crew(0.46), '-:12 | F4:2 F4 Eb4:2 C4 Bb3:5 - | -:12 | F4:2 D4 Bb3:2 D4 C4:5 - | -:12 | F4:2 Eb4 D4:2 Eb4 F4:5 - | Eb4:3 Bb3:3 C4:3 A3:3 | Bb3:3 G3:3 G3:5 -'],
      [crew(0.24), '-:12 | A3:2 A3 C4:2 A3 F3:5 - | -:12 | D4:2 Bb3 F3:2 Bb3 G3:5 - | -:12 | D4:2 C4 Bb3:2 C4 D4:5 - | -:12 | -:12'],
      [ring(0.09), '-:9 G6:3 | -:12 | -:9 G6:3 | -:12 | -:9 G6:3 | -:12 | -:12 | -:6 G6:3 C7:3']],
    b: ['Cm Cm F F Eb Eb Bb Bb Cm Cm F F Eb Bb Cm Cm', [crew(0.5), 'G4:5 F4 Eb4:3 C4:3 | C4:2 D4 Eb4:2 D4 C4:5 - | G4:5 F4 Eb4:3 Bb3:3 | D4:2 Eb4 F4:2 Eb4 D4:5 - | G4:5 F4 Eb4:3 C4:3 | A3:2 C4 Eb4:2 C4 F4:5 - | Eb4:3 G4:3 F4:3 D4:3 | C4:3 C4:3 C4:5 -'],
      [bass(['0:6', '2:3 0:3'], 2, { vol: 0.24 }), strum('-:3 1:3', 3, 0.12, 'reed'), drum(['C4:3 C7:3', 'C4:2 C8 C7:2 C7'], 0.1)],
      [crew(0.26), 'Eb4:5 D4 C4:3 G3:3 | A3:2 Bb3 C4:2 Bb3 A3:5 - | Eb4:5 D4 Bb3:3 G3:3 | Bb3:2 C4 D4:2 C4 Bb3:5 - | Eb4:5 D4 C4:3 G3:3 | F3:2 A3 C4:2 A3 A3:5 - | Bb3:3 Eb4:3 D4:3 Bb3:3 | G3:3 G3:3 G3:5 -'],
      [ring(0.09), '-:12 | -:6 F6:3 C7:3 | -:12 | -:6 F6:3 Bb6:3 | -:12 | -:6 F6:3 C7:3 | -:12 | -:6 G6:3 C7:3']],
    c: ['Cm Cm F F Eb Eb Bb Gm', [crew(0.5), 'C4:3 -:3 Eb4:3 -:3 | C4:3 -:3 Eb4:3 -:3 | Bb3:3 -:3 Eb4:3 -:3 | D4:3 D4:3 D4:5 -'],
      [bass(['0:3 0:3', '2:3 0:3'], 2, { vol: 0.24 }), strum('-:3 1:3', 3, 0.1, 'reed'), drum(['C4:3 C7:3', 'C4:3 C7:2 C7'], 0.12)],
      [crew(0.46), '-:3 G4:3 -:3 G4:3 | -:3 F4:3 -:3 F4:3 | -:3 G4:3 -:3 G4:3 | F4:3 F4:3 G4:5 -'],
      [crew(0.26), '-:3 Eb4:3 -:3 Eb4:3 | -:3 C4:3 -:3 C4:3 | -:3 Eb4:3 -:3 Bb3:3 | -:12']] })]],
};
for (const [k, [, , ...o]] of Object.entries(TUNES)) for (const [name, , { parts }] of o) for (const p of Object.values(parts)) { const l = p.map(v => stepsIn(v.notes)); if (new Set(l).size > 1) throw new Error(`${k}, ${name}: the voices are ${l} steps long`); }
