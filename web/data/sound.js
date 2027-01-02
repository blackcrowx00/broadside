// Every sound and tune (docs/RULES.md, "Sound and music", SND-1 to SND-10). The game makes them itself from these
// numbers (web/js/synth.js): there are no audio files. The simulation never reads this.
//
// A sound is a list of layers: wave, from and to (Hz; `to` left out: steady), sec, vol, `at` (seconds in, 0 if left out).
// Waves: 'sine', 'tri', 'square', 'reed' (a squeezebox), 'flute', 'fiddle', 'crew' (men singing "oh") and 'noise' (from and to say how bright).
// A layer dies away, unless `pluck` is false. It may also have: q (noise in a narrow band; the higher, the more it rings), grow (the seconds it
// takes to get loud), slide (how far under its note it starts), and many, over, seed, spread (many small copies: `copies` in the synth).
// A tune is a list of parts played in `order`; in a part every voice has the same number of steps.
// Notes: 'D5:2' is D5 for two steps, '-' a rest; 'F#4' and 'Bb3' work too.
export const sound = {
  key: 'broadside.sound', // where the phone keeps what is on (SND-3)
  rate: 22050, // samples a second
  fxVol: 0.5, musicVol: 0.3, // of 1
  quietTimes: 0.4, // SND-6: the music under a menu
  fadeSec: 0.6, // from one tune to the next
  mostAtOnce: 14, // SND-5
  sliceMs: 3, // SND-9: the most time a frame gives to making a tune
  keepTunes: 4, // SND-9: so many stay in memory (3 MB each)
  nearPx: 90, farPx: 230, // SND-7: in the cave, full volume up to the first, silent from the second

  // gapSec: SND-5, the shortest time between two of the same. top: always heard.
  fx: {
    tap: { gapSec: 0.03, layers: [{ wave: 'tri', from: 420, to: 336, sec: 0.07, vol: 0.281 }, { wave: 'noise', from: 2520, to: 1260, sec: 0.025, vol: 0.169 }] },
    shot: { gapSec: 0.09, layers: [{ wave: 'noise', from: 2600, to: 260, sec: 0.24, vol: 0.34 }, { wave: 'sine', from: 130, to: 48, sec: 0.24, vol: 0.476 }, { wave: 'tri', from: 300, to: 120, sec: 0.04, vol: 0.204 }] },
    foeShot: { gapSec: 0.15, layers: [{ wave: 'noise', from: 1300, to: 200, sec: 0.28, vol: 0.368 }, { wave: 'sine', from: 95, to: 42, sec: 0.26, vol: 0.46 }] },
    hit: { gapSec: 0.08, layers: [{ wave: 'noise', from: 430, to: 330, sec: 0.05, vol: 0.239, q: 5 }, { wave: 'noise', from: 900, to: 700, sec: 0.022, vol: 0.12, q: 6 }, { wave: 'noise', from: 2300, to: 1900, sec: 0.008, vol: 0.072, at: 0.034, q: 6 }, { wave: 'noise', from: 2900, to: 2500, sec: 0.006, vol: 0.048, at: 0.056, q: 6 }] },
    sink: { gapSec: 0.1, layers: [{ wave: 'sine', from: 420, to: 130, sec: 0.2, vol: 0.32 }, { wave: 'noise', from: 1800, to: 500, sec: 0.18, vol: 0.18 }] },
    splash: { gapSec: 0.25, layers: [{ wave: 'noise', from: 1500, to: 700, sec: 0.03, vol: 0.069, q: 0.8 }, { wave: 'sine', from: 300, to: 540, sec: 0.11, vol: 0.092, at: 0.028 }, { wave: 'sine', from: 520, to: 800, sec: 0.05, vol: 0.034, at: 0.135 }, { wave: 'noise', from: 3600, to: 2400, sec: 0.17, vol: 0.02, at: 0.012, q: 0.8 }, { wave: 'sine', from: 1300, to: 1700, sec: 0.018, vol: 0.02, at: 0.12, many: 5, over: 0.13, seed: 3 }] },
    lob: { gapSec: 0.15, layers: [{ wave: 'noise', from: 500, to: 1700, sec: 0.18, vol: 0.232 }, { wave: 'sine', from: 140, to: 230, sec: 0.16, vol: 0.316 }] },
    boom: { gapSec: 0.14, layers: [{ wave: 'noise', from: 1100, to: 90, sec: 0.7, vol: 0.406 }, { wave: 'sine', from: 110, to: 34, sec: 0.55, vol: 0.464 }, { wave: 'noise', from: 4200, to: 1500, sec: 0.06, vol: 0.174 }] },
    zap: { gapSec: 0.15, layers: [{ wave: 'noise', from: 10000, to: 1800, sec: 0.07, vol: 0.37 }, { wave: 'noise', from: 1600, to: 160, sec: 0.4, vol: 0.37, at: 0.05 }] },
    whip: { gapSec: 0.15, layers: [{ wave: 'noise', from: 700, to: 2600, sec: 0.09, vol: 0.164 }, { wave: 'noise', from: 9500, to: 3500, sec: 0.05, vol: 0.329, at: 0.09 }] },
    gem: { gapSec: 0.06, layers: [{ wave: 'sine', from: 1568, sec: 0.16, vol: 0.105 }, { wave: 'sine', from: 4327.68, sec: 0.08, vol: 0.042 }, { wave: 'sine', from: 8467.2, sec: 0.032, vol: 0.021 }] },
    coin: { gapSec: 0.08, layers: [{ wave: 'sine', from: 3300, sec: 0.09, vol: 0.28, grow: 0.0005, many: 5, over: 0.11, seed: 6, spread: 0.3 }, { wave: 'sine', from: 5709, sec: 0.063, vol: 0.168, grow: 0.0005, many: 5, over: 0.11, seed: 6, spread: 0.3 }, { wave: 'sine', from: 7689, sec: 0.045, vol: 0.126, grow: 0.0005, many: 5, over: 0.11, seed: 6, spread: 0.3 }, { wave: 'sine', from: 2850, sec: 0.08, vol: 0.16, grow: 0.0005 }, { wave: 'sine', from: 4930.5, sec: 0.056, vol: 0.096, grow: 0.0005 }, { wave: 'sine', from: 6640.5, sec: 0.04, vol: 0.072, grow: 0.0005 }, { wave: 'noise', from: 6500, to: 5500, sec: 0.005, vol: 0.1, q: 1 }] },
    heal: { gapSec: 0.2, layers: [{ wave: 'sine', from: 134.4, to: 67.2, sec: 0.13, vol: 0.112 }, { wave: 'tri', from: 448, to: 252, sec: 0.1, vol: 0.168 }, { wave: 'noise', from: 560, to: 420, sec: 0.08, vol: 0.374, q: 3, grow: 0.005 }, { wave: 'sine', from: 168, to: 84, sec: 0.0975, vol: 0.09, at: 0.14 }, { wave: 'tri', from: 560, to: 315, sec: 0.075, vol: 0.134, at: 0.14 }, { wave: 'noise', from: 700, to: 525, sec: 0.06, vol: 0.299, at: 0.14, q: 3, grow: 0.005 }, { wave: 'sine', from: 134.4, to: 67.2, sec: 0.13, vol: 0.187, at: 0.38 }, { wave: 'tri', from: 448, to: 252, sec: 0.1, vol: 0.28, at: 0.38 }, { wave: 'noise', from: 560, to: 420, sec: 0.08, vol: 0.623, at: 0.38, q: 3, grow: 0.005 }, { wave: 'sine', from: 168, to: 84, sec: 0.0975, vol: 0.149, at: 0.52 }, { wave: 'tri', from: 560, to: 315, sec: 0.075, vol: 0.224, at: 0.52 }, { wave: 'noise', from: 700, to: 525, sec: 0.06, vol: 0.498, at: 0.52, q: 3, grow: 0.005 }, { wave: 'tri', from: 206.8, to: 220, sec: 0.36, vol: 0.436, at: 0.33, grow: 0.162, slide: 0.1, many: 3, over: 0.05, seed: 7, spread: 0.012 }, { wave: 'tri', from: 310.2, to: 330, sec: 0.36, vol: 0.323, at: 0.33, grow: 0.162, slide: 0.1, many: 3, over: 0.05, seed: 8, spread: 0.012 }, { wave: 'tri', from: 413.6, to: 440, sec: 0.36, vol: 0.256, at: 0.33, grow: 0.162, slide: 0.1, many: 3, over: 0.05, seed: 9, spread: 0.012 }, { wave: 'tri', from: 520.76, to: 554, sec: 0.36, vol: 0.213, at: 0.33, grow: 0.162, slide: 0.1, many: 3, over: 0.05, seed: 10, spread: 0.012 }] },
    hurt: { gapSec: 0.2, top: true, layers: [{ wave: 'sine', from: 190, to: 80, sec: 0.09, vol: 0.154 }, { wave: 'noise', from: 8000, to: 2500, sec: 0.014, vol: 0.351 }, { wave: 'noise', from: 1100, to: 800, sec: 0.05, vol: 0.439, q: 4 }, { wave: 'noise', from: 1500, to: 1050, sec: 0.03, vol: 0.351, at: 0.066, q: 5 }, { wave: 'noise', from: 860, to: 640, sec: 0.045, vol: 0.395, at: 0.118, q: 6 }, { wave: 'noise', from: 2600, to: 1700, sec: 0.012, vol: 0.395, at: 0.012, q: 3, many: 12, over: 0.23, seed: 4 }] },
    crack: { gapSec: 0.08, layers: [{ wave: 'tri', from: 260, to: 208, sec: 0.07, vol: 0.42 }, { wave: 'noise', from: 1560, to: 780, sec: 0.025, vol: 0.252 }, { wave: 'tri', from: 190, to: 152, sec: 0.07, vol: 0.368, at: 0.05 }, { wave: 'noise', from: 1140, to: 570, sec: 0.025, vol: 0.221, at: 0.05 }, { wave: 'noise', from: 3200, to: 700, sec: 0.16, vol: 0.368, at: 0.02 }] },
    level: { gapSec: 0.3, top: true, layers: [{ wave: 'noise', from: 450, to: 1300, sec: 0.2, vol: 0.294, q: 1.2, grow: 0.17, pluck: false }, { wave: 'noise', from: 7000, to: 900, sec: 0.05, vol: 0.587, at: 0.2 }, { wave: 'noise', from: 230, to: 140, sec: 0.17, vol: 0.587, at: 0.2, q: 1.4 }, { wave: 'noise', from: 900, to: 600, sec: 0.03, vol: 0.352, at: 0.31, q: 2 }, { wave: 'noise', from: 800, to: 560, sec: 0.028, vol: 0.264, at: 0.375, q: 2 }, { wave: 'noise', from: 760, to: 520, sec: 0.025, vol: 0.176, at: 0.425, q: 2 }, { wave: 'sine', from: 585, sec: 0.7, vol: 0.079, at: 0.24, grow: 0.0005 }, { wave: 'sine', from: 1170, sec: 0.7, vol: 0.106, at: 0.24, grow: 0.0005 }, { wave: 'sine', from: 1175.85, sec: 0.7, vol: 0.062, at: 0.24, grow: 0.0005 }, { wave: 'sine', from: 1392.3, sec: 0.49, vol: 0.079, at: 0.24, grow: 0.0005 }, { wave: 'sine', from: 1755, sec: 0.35, vol: 0.035, at: 0.24, grow: 0.0005 }, { wave: 'sine', from: 2340, sec: 0.42, vol: 0.106, at: 0.24, grow: 0.0005 }, { wave: 'sine', from: 3112.2, sec: 0.245, vol: 0.062, at: 0.24, grow: 0.0005 }, { wave: 'sine', from: 4761.9, sec: 0.14, vol: 0.044, at: 0.24, grow: 0.0005 }, { wave: 'noise', from: 3800, to: 3200, sec: 0.008, vol: 0.106, at: 0.24, q: 2 }] },
    chest: { gapSec: 0.3, top: true, layers: [{ wave: 'square', from: 392, sec: 0.09, vol: 0.313 }, { wave: 'square', from: 523, sec: 0.09, vol: 0.313, at: 0.09 }, { wave: 'square', from: 659, sec: 0.09, vol: 0.313, at: 0.18 }, { wave: 'square', from: 784, sec: 0.09, vol: 0.313, at: 0.27 }, { wave: 'square', from: 1047, sec: 0.45, vol: 0.313, at: 0.36 }, { wave: 'tri', from: 523, sec: 0.45, vol: 0.375, at: 0.36 }] },
    buy: { gapSec: 0.1, layers: [{ wave: 'noise', from: 210, to: 130, sec: 0.11, vol: 0.49, q: 1.5 }, { wave: 'noise', from: 1200, to: 400, sec: 0.04, vol: 0.245 }, { wave: 'sine', from: 2500, sec: 0.05, vol: 0.22, at: 0.006, grow: 0.0005, many: 14, over: 0.2, seed: 9, spread: 0.3 }, { wave: 'sine', from: 4325, sec: 0.035, vol: 0.132, at: 0.006, grow: 0.0005, many: 14, over: 0.2, seed: 9, spread: 0.3 }, { wave: 'sine', from: 5825, sec: 0.025, vol: 0.099, at: 0.006, grow: 0.0005, many: 14, over: 0.2, seed: 9, spread: 0.3 }] },
    horn: { gapSec: 1, top: true, layers: [{ wave: 'reed', from: 147, sec: 0.5, vol: 0.5 }, { wave: 'reed', from: 220, sec: 0.5, vol: 0.35 }, { wave: 'reed', from: 156, sec: 0.8, vol: 0.5, at: 0.5 }, { wave: 'reed', from: 233, sec: 0.8, vol: 0.35, at: 0.5 }] },
    thunder: { gapSec: 1, top: true, layers: [{ wave: 'noise', from: 1500, to: 90, sec: 1.3, vol: 0.7 }, { wave: 'sine', from: 90, to: 45, sec: 1.1, vol: 0.5 }] },
    wave: { gapSec: 1, top: true, layers: [{ wave: 'noise', from: 1700, to: 700, sec: 0.5, vol: 0.022, q: 0.7, grow: 0.2, pluck: false }, { wave: 'noise', from: 220, to: 800, sec: 0.82, vol: 0.048, at: 0.05, grow: 0.8, pluck: false }, { wave: 'noise', from: 260, to: 520, sec: 0.75, vol: 0.043, at: 0.12, q: 1, grow: 0.7, pluck: false }, { wave: 'noise', from: 7000, to: 700, sec: 0.7, vol: 0.161, at: 0.85 }, { wave: 'noise', from: 800, to: 350, sec: 0.55, vol: 0.161, at: 0.85, q: 0.7 }, { wave: 'noise', from: 5200, to: 3400, sec: 1, vol: 0.048, at: 0.9, q: 0.6 }, { wave: 'noise', from: 3800, to: 3200, sec: 0.012, vol: 0.065, at: 1, q: 5, many: 44, over: 0.85, seed: 3 }] },
    // the same Breaker for the rogue wave, in two: its water draws back (louder, as nothing else warns you), and it breaks
    swell: { gapSec: 1, top: true, layers: [{ wave: 'noise', from: 1700, to: 700, sec: 0.5, vol: 0.198, q: 0.7, grow: 0.2, pluck: false }, { wave: 'noise', from: 220, to: 800, sec: 1.8, vol: 0.433, at: 0.05, grow: 0.8 }, { wave: 'noise', from: 260, to: 520, sec: 1.7, vol: 0.388, at: 0.12, q: 1, grow: 0.7 }] },
    crash: { gapSec: 1, top: true, layers: [{ wave: 'noise', from: 7000, to: 700, sec: 0.7, vol: 0.161, at: 0.85 }, { wave: 'noise', from: 800, to: 350, sec: 0.55, vol: 0.161, at: 0.85, q: 0.7 }, { wave: 'noise', from: 5200, to: 3400, sec: 1, vol: 0.048, at: 0.9, q: 0.6 }, { wave: 'noise', from: 3800, to: 3200, sec: 0.012, vol: 0.065, at: 1, q: 5, many: 44, over: 0.85, seed: 3 }] },
    win: { gapSec: 1, top: true, layers: [{ wave: 'sine', from: 490, sec: 0.4, vol: 0.14, grow: 0.0005 }, { wave: 'sine', from: 980, sec: 0.4, vol: 0.186, grow: 0.0005 }, { wave: 'sine', from: 984.9, sec: 0.4, vol: 0.109, grow: 0.0005 }, { wave: 'sine', from: 1166.2, sec: 0.28, vol: 0.14, grow: 0.0005 }, { wave: 'sine', from: 1470, sec: 0.2, vol: 0.062, grow: 0.0005 }, { wave: 'sine', from: 1960, sec: 0.24, vol: 0.186, grow: 0.0005 }, { wave: 'sine', from: 2606.8, sec: 0.14, vol: 0.109, grow: 0.0005 }, { wave: 'sine', from: 3988.6, sec: 0.08, vol: 0.078, grow: 0.0005 }, { wave: 'noise', from: 3800, to: 3200, sec: 0.008, vol: 0.186, q: 2 }, { wave: 'sine', from: 490, sec: 0.6, vol: 0.157, at: 0.17, grow: 0.0005 }, { wave: 'sine', from: 980, sec: 0.6, vol: 0.21, at: 0.17, grow: 0.0005 }, { wave: 'sine', from: 984.9, sec: 0.6, vol: 0.122, at: 0.17, grow: 0.0005 }, { wave: 'sine', from: 1166.2, sec: 0.42, vol: 0.157, at: 0.17, grow: 0.0005 }, { wave: 'sine', from: 1470, sec: 0.3, vol: 0.07, at: 0.17, grow: 0.0005 }, { wave: 'sine', from: 1960, sec: 0.36, vol: 0.21, at: 0.17, grow: 0.0005 }, { wave: 'sine', from: 2606.8, sec: 0.21, vol: 0.122, at: 0.17, grow: 0.0005 }, { wave: 'sine', from: 3988.6, sec: 0.12, vol: 0.087, at: 0.17, grow: 0.0005 }, { wave: 'noise', from: 3800, to: 3200, sec: 0.008, vol: 0.21, at: 0.17, q: 2 }, { wave: 'crew', from: 196, sec: 0.26, vol: 0.482, at: 0.42, slide: 0.07, grow: 0.02, pluck: false, many: 3, over: 0.03, seed: 2, spread: 0.012 }, { wave: 'crew', from: 262, sec: 0.26, vol: 0.482, at: 0.42, slide: 0.07, grow: 0.02, pluck: false, many: 3, over: 0.03, seed: 3, spread: 0.012 }, { wave: 'crew', from: 330, sec: 0.26, vol: 0.482, at: 0.42, slide: 0.07, grow: 0.02, pluck: false, many: 3, over: 0.03, seed: 4, spread: 0.012 }, { wave: 'crew', from: 220, sec: 0.24, vol: 0.482, at: 0.68, slide: 0.07, grow: 0.02, pluck: false, many: 3, over: 0.03, seed: 5, spread: 0.012 }, { wave: 'crew', from: 262, sec: 0.24, vol: 0.482, at: 0.68, slide: 0.07, grow: 0.02, pluck: false, many: 3, over: 0.03, seed: 6, spread: 0.012 }, { wave: 'crew', from: 349, sec: 0.24, vol: 0.482, at: 0.68, slide: 0.07, grow: 0.02, pluck: false, many: 3, over: 0.03, seed: 7, spread: 0.012 }, { wave: 'crew', from: 196, sec: 0.72, vol: 0.482, at: 0.93, slide: 0.07, grow: 0.02, many: 3, over: 0.03, seed: 8, spread: 0.012 }, { wave: 'crew', from: 262, sec: 0.72, vol: 0.482, at: 0.93, slide: 0.07, grow: 0.02, many: 3, over: 0.03, seed: 9, spread: 0.012 }, { wave: 'crew', from: 392, sec: 0.72, vol: 0.482, at: 0.93, slide: 0.07, grow: 0.02, many: 3, over: 0.03, seed: 10, spread: 0.012 }, { wave: 'noise', from: 1900, to: 160, sec: 0.5, vol: 0.427, at: 0.95 }, { wave: 'sine', from: 125, to: 45, sec: 0.3, vol: 0.192, at: 0.95 }, { wave: 'noise', from: 6000, to: 1500, sec: 0.03, vol: 0.299, at: 0.95 }] },
    lose: { gapSec: 1, top: true, layers: [{ wave: 'sine', from: 196, sec: 1.3, vol: 0.323 }, { wave: 'sine', from: 540.96, sec: 0.65, vol: 0.129 }, { wave: 'sine', from: 1058.4, sec: 0.26, vol: 0.065 }, { wave: 'sine', from: 156, sec: 1.8, vol: 0.323, at: 0.75 }, { wave: 'sine', from: 430.56, sec: 0.9, vol: 0.129, at: 0.75 }, { wave: 'sine', from: 842.4, sec: 0.36, vol: 0.065, at: 0.75 }, { wave: 'noise', from: 400, to: 120, sec: 1.6, vol: 0.116, at: 0.6 }] },
    swing: { gapSec: 0.12, layers: [{ wave: 'noise', from: 1200, to: 4200, sec: 0.1, vol: 0.16 }] },
    clang: { gapSec: 0.1, layers: [{ wave: 'tri', from: 1480, to: 1380, sec: 0.12, vol: 0.25 }, { wave: 'tri', from: 2210, to: 2090, sec: 0.08, vol: 0.18 }] },
    warn: { gapSec: 0.25, layers: [{ wave: 'tri', from: 500, to: 400, sec: 0.07, vol: 0.239 }, { wave: 'noise', from: 3000, to: 1500, sec: 0.025, vol: 0.144 }, { wave: 'tri', from: 500, to: 400, sec: 0.07, vol: 0.239, at: 0.09 }, { wave: 'noise', from: 3000, to: 1500, sec: 0.025, vol: 0.144, at: 0.09 }] },
    rumble: { gapSec: 0.3, layers: [{ wave: 'square', from: 82, to: 62, sec: 0.07, vol: 1.125 }, { wave: 'square', from: 82, to: 62, sec: 0.07, vol: 1.125, at: 0.08 }, { wave: 'square', from: 82, to: 62, sec: 0.07, vol: 1.125, at: 0.16 }, { wave: 'square', from: 82, to: 62, sec: 0.07, vol: 1.125, at: 0.24 }] },
    stairs: { gapSec: 0.5, layers: [{ wave: 'tri', from: 240, to: 192, sec: 0.07, vol: 0.535 }, { wave: 'noise', from: 1440, to: 720, sec: 0.025, vol: 0.321 }, { wave: 'tri', from: 200, to: 160, sec: 0.07, vol: 0.535, at: 0.17 }, { wave: 'noise', from: 1200, to: 600, sec: 0.025, vol: 0.321, at: 0.17 }, { wave: 'tri', from: 160, to: 128, sec: 0.07, vol: 0.535, at: 0.34 }, { wave: 'noise', from: 960, to: 480, sec: 0.025, vol: 0.321, at: 0.34 }] },
    find: { gapSec: 0.3, top: true, layers: [{ wave: 'sine', from: 1047, sec: 0.6, vol: 0.256 }, { wave: 'sine', from: 2889.72, sec: 0.3, vol: 0.102 }, { wave: 'sine', from: 5653.8, sec: 0.12, vol: 0.051 }, { wave: 'sine', from: 1245, sec: 0.6, vol: 0.256, at: 0.14 }, { wave: 'sine', from: 3436.2, sec: 0.3, vol: 0.102, at: 0.14 }, { wave: 'sine', from: 6723, sec: 0.12, vol: 0.051, at: 0.14 }, { wave: 'sine', from: 1568, sec: 0.6, vol: 0.256, at: 0.28 }, { wave: 'sine', from: 4327.68, sec: 0.3, vol: 0.102, at: 0.28 }, { wave: 'sine', from: 8467.2, sec: 0.12, vol: 0.051, at: 0.28 }, { wave: 'sine', from: 2093, sec: 0.6, vol: 0.256, at: 0.42 }, { wave: 'sine', from: 5776.68, sec: 0.3, vol: 0.102, at: 0.42 }, { wave: 'sine', from: 11302.2, sec: 0.12, vol: 0.051, at: 0.42 }] },
    nope: { gapSec: 0.3, layers: [{ wave: 'reed', from: 196, sec: 0.1, vol: 0.32 }, { wave: 'reed', from: 165, sec: 0.18, vol: 0.32, at: 0.12 }] },
    chatter: { gapSec: 0.4, layers: [{ wave: 'reed', from: 900, to: 1300, sec: 0.07, vol: 0.25 }, { wave: 'reed', from: 1000, to: 1400, sec: 0.07, vol: 0.25, at: 0.1 }, { wave: 'reed', from: 1100, to: 700, sec: 0.12, vol: 0.25, at: 0.2 }] },
    // on foot in a cave: a blow, a blade on the whetstone, a shot in the rock
    ouch: { gapSec: 0.2, top: true, layers: [{ wave: 'sine', from: 120, to: 58, sec: 0.14, vol: 0.144 }, { wave: 'tri', from: 330, to: 190, sec: 0.1, vol: 0.258 }, { wave: 'noise', from: 430, to: 300, sec: 0.08, vol: 0.574, q: 2.5, grow: 0.003 }, { wave: 'noise', from: 1800, to: 600, sec: 0.025, vol: 0.115 }, { wave: 'crew', from: 205, to: 138, sec: 0.18, vol: 0.316, at: 0.05, grow: 0.018, slide: 0.05 }, { wave: 'noise', from: 1300, to: 850, sec: 0.2, vol: 0.069, at: 0.07, q: 1, grow: 0.05 }] },
    whet: { gapSec: 0.3, top: true, layers: [{ wave: 'noise', from: 2600, to: 4800, sec: 0.2, vol: 0.134, q: 2.5, grow: 0.05, pluck: false }, { wave: 'noise', from: 6800, to: 8400, sec: 0.19, vol: 0.049, at: 0.01, q: 2, grow: 0.06, pluck: false }, { wave: 'noise', from: 3000, to: 6000, sec: 0.23, vol: 0.167, at: 0.27, q: 2.5, grow: 0.05, pluck: false }, { wave: 'noise', from: 7200, to: 8800, sec: 0.21, vol: 0.062, at: 0.28, q: 2, grow: 0.06, pluck: false }, { wave: 'sine', from: 3120, sec: 0.42, vol: 0.022, at: 0.34, grow: 0.06 }, { wave: 'sine', from: 5180, sec: 0.28, vol: 0.011, at: 0.34, grow: 0.06 }, { wave: 'sine', from: 8060, sec: 0.14, vol: 0.006, at: 0.34, grow: 0.04 }] },
    stone: { gapSec: 0.1, layers: [{ wave: 'noise', from: 6500, to: 3000, sec: 0.008, vol: 0.073 }, { wave: 'noise', from: 2300, to: 1700, sec: 0.022, vol: 0.145, q: 3 }, { wave: 'noise', from: 3900, to: 3200, sec: 0.007, vol: 0.087, at: 0.02, q: 5, many: 5, over: 0.07, seed: 5, spread: 0.4 }] },
  },

  // SND-1: what each event of the simulation (EV in web/engine/sim.js) sounds like; '' is on purpose.
  sea: {
    FIRE: 'shot', HIT: 'hit', SINK: 'sink', PICKUP: 'gem', HURT: 'hurt', LEVEL: 'level', SPLASH: 'splash', HEAL: 'heal', FOE_FIRE: 'foeShot', SPAWN: '', COIN: 'coin', SWIM_AWAY: '',
    BLAST: 'boom', KEG: 'lob', LOB: 'lob', CHEST: 'chest', STORM: 'thunder', BOSS: 'horn', VOLLEY: 'foeShot', STORM_SINK: '', CRATE: '', CRATE_OPEN: 'crack', HARPOON: 'whip', BOARDER_HOME: '',
    FLARE_OUT: '', BOLT: 'zap', WHIP: 'whip', STAR: 'boom', BOMB: 'boom', WHIRL: 'wave', WHIRL_OUT: 'wave', ARENA: 'horn', SLAM: 'boom', STAGE: 'horn', WAVE: 'swell',
  },
  breaks: 'crash', // the rogue wave, the moment it rolls: WAVE is hazards.wave.warnSec before that
  // The same for the cave's events (`say` in web/engine/cave.js and cavepuzzle.js).
  cave: {
    arrive: 'stairs', ate: 'heal', barred: 'nope', beaten: 'sink', bites: 'crack', blast: 'boom', boss: 'horn', bossBeaten: 'win', bought: 'buy', burst: 'boom', calls: 'warn', chest: 'chest', chip: 'clang', dead: '', deal: 'find',
    fell: 'lob', fire: 'shot', gift: 'chest', gone: 'chatter', got: 'gem', home: 'rumble', lever: 'clang', lit: 'lob', locked: 'nope', ouch: 'ouch', push: 'rumble', relic: 'find', secret: 'find', sharper: 'whet', smash: 'crack', spark: 'hit', spent: '',
    stole: 'chatter', sunk: 'splash', swing: 'swing', took: 'clang', vault: 'find', wake: '', warn: 'warn', way: 'find', wrongLever: 'nope',
  },
  inRock: { spark: 'stone' }, // instead, where it happens in the rock: a shot that hits a creature or a crate still thuds
  // Screens where money going up or down is heard.
  spendIn: ['shop', 'shipyard', 'ships', 'fittings'],

  // SND-4: the tunes each place has. They take turns, one a visit; the caves change theirs every `caveTuneLevels` levels, and
  // the bosses' are drawn by chance. A boss with a line of its own here (an id from web/data/whirl.js) always has that.
  turns: {
    title: ['harbour', 'steel'], island: ['steel'], port: ['port', 'port2', 'port3', 'port4'], sea: ['sea', 'sea2', 'sea3', 'sea4'],
    boss: ['boss', 'boss2', 'boss3', 'boss4', 'ghost'], ghostAdmiral: ['ghost'], cave: ['cave', 'cave2', 'cave3'],
  },
  caveTuneLevels: 5,
  seaTuneSec: 300, // at sea the next tune comes after about this long, where the one that plays comes round
  // SND-4: whose music each screen has (the modes of web/js/flow.js). `either`: the island's if that is where it was opened,
  // or else the title's, as for every screen not named here.
  screens: {
    island: ['island', 'museum', 'combos', 'cat'],
    port: ['port', 'shop', 'bottle', 'tavern', 'tide', 'wheel', 'wheelPick', 'bones', 'kegs', 'wager'],
    either: ['ships', 'shipyard', 'fittings', 'hauls', 'captains', 'voyage', 'log', 'caveStart', 'sail', 'strength', 'kept'],
  },

  tunes: {
    // The title: a slow waltz in G.
    harbour: { stepSec: 0.25, order: 'aab', parts: {
      a: [
        { wave: 'reed', vol: 0.34, notes: 'B4:2 D5:2 G5:2 E5:3 D5 B4:2 C5:2 E5:2 G5:2 F#5:3 E5 D5:2 B4:2 D5:2 G5:2 E5:3 D5 B4:2 A4:3 B4 A4:2 G4:4 -:2' },
        { wave: 'tri', vol: 0.5, notes: 'G3:6 E3:6 C3:6 D3:6 G3:6 E3:6 D3:6 G3:6' },
        { wave: 'tri', vol: 0.2, pluck: true, notes: '-:2 B3:2 D4:2 -:2 B3:2 G3:2 -:2 G3:2 E4:2 -:2 A3:2 F#4:2 -:2 B3:2 D4:2 -:2 B3:2 G3:2 -:2 F#3:2 C4:2 -:2 B3:2 D4:2' },
      ],
      b: [
        { wave: 'reed', vol: 0.34, notes: 'E5:3 F#5 G5:2 D5:3 B4 G4:2 C5:3 B4 A4:2 D5:5 - E5:3 F#5 G5:2 D5:2 B4:2 D5:2 C5:2 A4:2 F#4:2 G4:5 -' },
        { wave: 'tri', vol: 0.5, notes: 'C3:6 G3:6 A3:6 D3:6 C3:6 G3:6 D3:6 G3:6' },
        { wave: 'tri', vol: 0.2, pluck: true, notes: '-:2 G3:2 E4:2 -:2 B3:2 D4:2 -:2 C4:2 E4:2 -:2 F#3:2 A3:2 -:2 G3:2 E4:2 -:2 B3:2 D4:2 -:2 A3:2 C4:2 -:2 B3:2 D4:2' },
      ],
    } },
    // At sea: a jig in D (Dorian).
    sea: { stepSec: 0.18, order: 'aabb', parts: {
      a: [
        { wave: 'reed', vol: 0.34, notes: 'D5:2 A4 D5 E5 F5 F5:2 E5 D5:3 E5:2 C5 G4 C5 D5 E5:2 D5 C5:3 D5:2 A4 D5 E5 F5 A5:2 G5 F5:3 E5 F5 E5 C5:2 E5 D5:5 -' },
        { wave: 'tri', vol: 0.5, pluck: true, notes: 'D3:3 A3:3 D3:3 A3:3 C3:3 G3:3 C3:3 G3:3 D3:3 A3:3 F3:3 C4:3 C3:3 G3:3 D3:3 A3:3' },
        { wave: 'noise', vol: 0.1, pluck: true, notes: 'C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 C7 C7' },
      ],
      b: [
        { wave: 'reed', vol: 0.34, notes: 'A5:2 F5 A5 G5 F5 G5:2 E5 C5:3 F5:2 D5 F5 E5 D5 E5:2 C5 A4:3 A5:2 F5 C6:2 A5 G5:2 A5 G5 E5 C5 E5:2 E5 C5 D5 E5 D5:5 -' },
        { wave: 'tri', vol: 0.5, pluck: true, notes: 'F3:3 C4:3 C3:3 G3:3 D3:3 A3:3 A3:3 E3:3 F3:3 C4:3 C3:3 G3:3 A3:3 E3:3 D3:3 A3:3' },
        { wave: 'noise', vol: 0.1, pluck: true, notes: 'C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 - C8 C6 - C8 C7 C7 C7' },
      ],
    } },
    // Bosses, at sea and in the cave. A march in A minor.
    boss: { stepSec: 0.15, order: 'aab', parts: {
      a: [
        { wave: 'reed', vol: 0.34, notes: 'A4:3 C5 E5:2 D5 C5 E5:3 D5 C5:4 A4:2 C5:2 F5:3 E5 E5:2 D5 B4 G#4:4 A4:3 C5 E5:2 A5:2 F5:3 E5 D5:4 B4:2 D5:2 G#5:2 E5:2 A5:6 -:2' },
        { wave: 'tri', vol: 0.5, pluck: true, notes: 'A2 A2 A3 A2 A2 A3 A2 A3 A2 A2 A3 A2 A2 A3 A2 A3 F2 F2 F3 F2 F2 F3 F2 F3 E2 E2 E3 E2 E2 E3 E2 E3 A2 A2 A3 A2 A2 A3 A2 A3 D3 D3 D4 D3 D3 D4 D3 D4 E2 E2 E3 E2 E2 E3 E2 E3 A2 A2 A3 A2 A2 A3 G3 G#3' },
        { wave: 'noise', vol: 0.12, pluck: true, notes: 'C5 - C8 - C7 - C8 C8 C5 - C8 - C7 - C8 C8 C5 - C8 - C7 - C8 C8 C5 - C8 - C7 - C7 C7 C5 - C8 - C7 - C8 C8 C5 - C8 - C7 - C8 C8 C5 - C8 - C7 - C8 C8 C5 - C8 - C7 C7 C7 C7' },
      ],
      b: [
        { wave: 'reed', vol: 0.34, notes: 'C5:2 C5 D5 E5:4 F5:2 F5 E5 C5:4 B4:2 B4 D5 G5:4 E5:2 D5 C5 B4:4 D5:2 F5:2 A5:3 G5 E5:2 C5:2 A4:4 G#4:2 B4:2 E5:2 D5:2 A4:6 -:2' },
        { wave: 'tri', vol: 0.5, pluck: true, notes: 'A2 A2 A3 A2 A2 A3 A2 A3 F2 F2 F3 F2 F2 F3 F2 F3 G2 G2 G3 G2 G2 G3 G2 G3 E2 E2 E3 E2 E2 E3 E2 E3 D3 D3 D4 D3 D3 D4 D3 D4 A2 A2 A3 A2 A2 A3 A2 A3 E2 E2 E3 E2 E2 E3 E2 E3 A2 A2 A3 A2 A2 A3 G3 G#3' },
        { wave: 'noise', vol: 0.12, pluck: true, notes: 'C5 - C8 - C7 - C8 C8 C5 - C8 - C7 - C8 C8 C5 - C8 - C7 - C8 C8 C5 - C8 - C7 - C7 C7 C5 - C8 - C7 - C8 C8 C5 - C8 - C7 - C8 C8 C5 - C8 - C7 - C8 C8 C5 - C8 - C7 C7 C7 C7' },
      ],
    } },
    // The caves: slow and sparse, in E (Phrygian), with drips.
    cave: { stepSec: 0.3, order: 'ab', parts: {
      a: [
        { wave: 'sine', vol: 0.4, notes: 'E4:3 G4 B4:4 A4:2 F4:2 C5:4 B4:3 A4 G4:4 F4:2 D4:2 E4:4' },
        { wave: 'tri', vol: 0.42, notes: 'E3:8 F3:8 E3:8 D3:4 E3:4' },
        { wave: 'sine', vol: 0.14, pluck: true, notes: '-:5 B6 -:2 -:3 E6 -:4 -:6 G6 - -:2 B6 -:5' },
      ],
      b: [
        { wave: 'sine', vol: 0.4, notes: 'G4:3 A4 B4:4 C5:2 B4:2 A4:4 F4:3 G4 A4:2 F4:2 E4:6 -:2' },
        { wave: 'tri', vol: 0.42, notes: 'G3:8 A3:8 F3:8 E3:8' },
        { wave: 'sine', vol: 0.14, pluck: true, notes: '-:2 D6 -:5 -:6 E6 - -:4 C7 -:3 -:3 B6 -:4' },
      ],
    } },
    // The island and the title. Steel drums with a lazy sway, in C.
    steel: { stepSec: 0.17, order: 'aab', parts: {
      a: [
        { wave: 'sine', vol: 0.359, pluck: true, notes: 'E5 - G5 E5 - C5 E5:2 F5 - A5 F5 - C5 F5:2 G5 - B5 G5 - D5 G5:2 E5 C5 G4 C5 E5:2 -:2 E5 - G5 E5 - C5 E5:2 A5 - C6 A5 - F5 A5:2 G5 F5 E5 D5 B4 D5 F5 D5 C5:2 E5 C5:3 -:2' },
        { wave: 'tri', vol: 0.359, pluck: true, notes: 'C2:3 G2:3 C2:2 F2:3 C3:3 F2:2 G2:3 D3:3 G2:2 C2:3 G2:3 C2:2 C2:3 G2:3 C2:2 F2:3 C3:3 F2:2 G2:3 D3:3 G2:2 C2:3 G2:3 C2:2' },
        { wave: 'tri', vol: 0.144, pluck: true, notes: '- - E4 - - E4 G4 - - - A4 - - A4 C5 - - - B4 - - B4 D5 - - - E4 - - E4 G4 - - - E4 - - E4 G4 - - - A4 - - A4 C5 - - - B4 - - B4 D5 - - - E4 - - E4 G4 -' },
        { wave: 'noise', vol: 0.05, pluck: true, notes: 'C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 -' },
      ],
      b: [
        { wave: 'sine', vol: 0.359, pluck: true, notes: 'A5 - C6 A5 - E5 A5:2 G5 - C6 G5 - E5 G5:2 F5 - A5 F5 - D5 F5:2 G5 A5 G5 F5 D5:2 -:2 A5 - C6 A5 - E5 A5:2 G5 E5 C5 E5 G5:2 C6:2 B5 A5 G5 F5 D5 F5 B4 D5 C5:4 -:4' },
        { wave: 'tri', vol: 0.359, pluck: true, notes: 'A2:3 E3:3 A2:2 C2:3 G2:3 C2:2 D2:3 A2:3 D2:2 G2:3 D3:3 G2:2 A2:3 E3:3 A2:2 C2:3 G2:3 C2:2 G2:3 D3:3 G2:2 C2:3 G2:3 C2:2' },
        { wave: 'tri', vol: 0.144, pluck: true, notes: '- - C5 - - C5 E5 - - - E4 - - E4 G4 - - - F4 - - F4 A4 - - - B4 - - B4 D5 - - - C5 - - C5 E5 - - - E4 - - E4 G4 - - - B4 - - B4 D5 - - - E4 - - E4 G4 -' },
        { wave: 'noise', vol: 0.05, pluck: true, notes: 'C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 - C8 - C7 C8 - C8 C7 -' },
      ],
    } },
    // At sea. Fast fiddle: a reel with a stamping beat, in E minor.
    sea2: { stepSec: 0.15, order: 'aabb', parts: {
      a: [
        { wave: 'fiddle', vol: 0.301, notes: 'E5:2 B4 E5 G5 F#5 E5 D5 F#5:2 D5 A4 D5 E5 F#5 D5 G5:2 E5 G5 B5 A5 G5 E5 F#5 D5 B4 D5 F#5:4 E5:2 B4 E5 G5 F#5 E5 D5 F#5 G5 A5 F#5 D5:2 F#5:2 B5 A5 F#5 D5 E5 F#5 D5 B4 E5:4 E5:2 -:2' },
        { wave: 'tri', vol: 0.501, pluck: true, notes: 'E2:2 B2:2 E2:2 B2:2 D2:2 A2:2 D2:2 A2:2 E2:2 B2:2 E2:2 B2:2 B2:2 F#3:2 B2:2 F#3:2 E2:2 B2:2 E2:2 B2:2 D2:2 A2:2 D2:2 A2:2 B2:2 F#3:2 B2:2 F#3:2 E2:2 B2:2 E2:2 B2:2' },
        { wave: 'tri', vol: 0.16, pluck: true, notes: '- G3 - B3 - G3 - B3 - F#3 - A3 - F#3 - A3 - G3 - B3 - G3 - B3 - D4 - F#4 - D4 - F#4 - G3 - B3 - G3 - B3 - F#3 - A3 - F#3 - A3 - D4 - F#4 - D4 - F#4 - G3 - B3 - G3 - B3' },
        { wave: 'noise', vol: 0.1, pluck: true, notes: 'C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2' },
      ],
      b: [
        { wave: 'fiddle', vol: 0.301, notes: 'B5:2 G5 D5 B4 D5 G5 B5 A5:2 F#5 D5 A4 D5 F#5 A5 C6 B5 A5 C6 E5 A5 C6:2 B5 G5 E5 G5 B5:4 D5 G5 B5 G5 D6:2 B5:2 A5 F#5 D5 F#5 A5:2 F#5:2 G5 F#5 E5 D5 B4 D5 F#5 D5 E5:4 E5:2 -:2' },
        { wave: 'tri', vol: 0.501, pluck: true, notes: 'G2:2 D3:2 G2:2 D3:2 D2:2 A2:2 D2:2 A2:2 A2:2 E3:2 A2:2 E3:2 E2:2 B2:2 E2:2 B2:2 G2:2 D3:2 G2:2 D3:2 D2:2 A2:2 D2:2 A2:2 B2:2 F#3:2 B2:2 F#3:2 E2:2 B2:2 E2:2 B2:2' },
        { wave: 'tri', vol: 0.16, pluck: true, notes: '- B3 - D4 - B3 - D4 - F#3 - A3 - F#3 - A3 - C4 - E4 - C4 - E4 - G3 - B3 - G3 - B3 - B3 - D4 - B3 - D4 - F#3 - A3 - F#3 - A3 - D4 - F#4 - D4 - F#4 - G3 - B3 - G3 - B3' },
        { wave: 'noise', vol: 0.1, pluck: true, notes: 'C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2 C5:2 C7:2 C5 C5 C7:2' },
      ],
    } },
    // At sea. Full sail: squeezebox and fiddle side by side over a marching drum, in C.
    sea3: { stepSec: 0.17, order: 'abac', parts: {
      a: [
        { wave: 'reed', vol: 0.275, notes: 'G4:2 C5:3 D5 E5:2 F5:3 E5 C5:4 D5:2 G5:3 F5 D5:2 E5:6 -:2 C5:2 A5:3 G5 E5:2 F5:3 G5 A5:4 D5:2 F5:2 Bb5:3 A5 G5:6 -:2' },
        { wave: 'tri', vol: 0.404, pluck: true, notes: 'C2:3 C2 G2:2 C2:2 F2:3 F2 C3:2 F2:2 G2:3 G2 D3:2 G2:2 C2:3 C2 G2:2 C2:2 A2:3 A2 E3:2 A2:2 F2:3 F2 C3:2 F2:2 A#2:3 A#2 F3:2 A#2:2 G2:3 G2 D3:2 G2:2' },
        { wave: 'tri', vol: 0.145, pluck: true, notes: '- E3 G3 - E3 G3 C4 - - A3 C4 - A3 C4 F4 - - B3 D4 - B3 D4 G4 - - E3 G3 - E3 G3 C4 - - C4 E4 - C4 E4 A4 - - A3 C4 - A3 C4 F4 - - D4 F4 - D4 F4 A#4 - - B3 D4 - B3 D4 G4 -' },
        { wave: 'noise', vol: 0.073, pluck: true, notes: 'C5:2 C8 C8 C6:2 C8:2 C5:2 C8 C8 C6 C8 C8 C8 C5:2 C8 C8 C6:2 C8:2 C5:2 C8 C8 C6 C8 C8 C8 C5:2 C8 C8 C6:2 C8:2 C5:2 C8 C8 C6 C8 C8 C8 C5:2 C8 C8 C6:2 C8:2 C5:2 C8 C8 C6 C8 C8 C8' },
        { wave: 'fiddle', vol: 0.145, notes: 'E4:2 G4:3 G4 C5:2 A4:3 A4 F4:4 G4:2 D5:3 B4 B4:2 C5:6 -:2 A4:2 E5:3 C5 C5:2 C5:3 C5 F5:4 Bb4:2 D5:2 F5:3 F5 D5:6 -:2' },
      ],
      b: [
        { wave: 'reed', vol: 0.275, notes: 'A5:3 G5 F5:2 C5:2 G5:4 E5:4 F5:3 E5 D5:2 A4:2 E5:4 C5:4 A4:2 C5:2 F5:2 A5:2 G5:3 A5 G5:2 E5:2 D5:2 E5 F5 D5:2 B4:2 C5:6 -:2' },
        { wave: 'tri', vol: 0.404, pluck: true, notes: 'F2:2 C3:2 F2:2 C3:2 C2:2 G2:2 C2:2 G2:2 D2:2 A2:2 D2:2 A2:2 A2:2 E3:2 A2:2 E3:2 F2:2 C3:2 F2:2 C3:2 C2:2 G2:2 C2:2 G2:2 G2:2 D3:2 G2:2 D3:2 C2:2 G2:2 C2:2 G2:2' },
        { wave: 'tri', vol: 0.145, pluck: true, notes: '- A3 C4 - A3 C4 F4 - - E3 G3 - E3 G3 C4 - - F3 A3 - F3 A3 D4 - - C4 E4 - C4 E4 A4 - - A3 C4 - A3 C4 F4 - - E3 G3 - E3 G3 C4 - - B3 D4 - B3 D4 G4 - - E3 G3 - E3 G3 C4 -' },
        { wave: 'noise', vol: 0.073, pluck: true, notes: 'C5:2 C8 C8 C6:2 C8:2 C5:2 C8 C8 C6 C8 C8 C8 C5:2 C8 C8 C6:2 C8:2 C5:2 C8 C8 C6 C8 C8 C8 C5:2 C8 C8 C6:2 C8:2 C5:2 C8 C8 C6 C8 C8 C8 C5:2 C8 C8 C6:2 C8:2 C5:2 C8 C8 C6 C8 C8 C8' },
        { wave: 'fiddle', vol: 0.145, notes: 'C5:3 C5 A4:2 A4:2 E5:4 C5:4 D5:3 A4 A4:2 F4:2 C5:4 A4:4 F4:2 A4:2 C5:2 F5:2 E5:3 F5 E5:2 C5:2 B4:2 C5 D5 B4:2 G4:2 E4:6 -:2' },
      ],
      c: [
        { wave: 'flute', vol: 0.291, notes: 'E5:2 C5 E5 A5:4 G5:2 E5 G5 B5:4 A5:2 C6:2 A5:2 F5:2 G5:6 E5:2 F5:2 D5 F5 A5:4 Bb5:3 A5 F5:2 D5:2 G5:2 F5 D5 B4:2 D5:2 G5:4 -:4' },
        { wave: 'tri', vol: 0.404, pluck: true, notes: 'A2:6 E3:2 E2:6 B2:2 F2:6 C3:2 C2:6 G2:2 D2:6 A2:2 A#2:6 F3:2 G2:6 D3:2 G2:6 D3:2' },
        { wave: 'tri', vol: 0.121, pluck: true, notes: 'A3 C4 E4 A4 E4 C4 E4 C4 E3 G3 B3 E4 B3 G3 B3 G3 F3 A3 C4 F4 C4 A3 C4 A3 C3 E3 G3 C4 G3 E3 G3 E3 D3 F3 A3 D4 A3 F3 A3 F3 A#3 D4 F4 A#4 F4 D4 F4 D4 G3 B3 D4 G4 D4 B3 D4 B3 G3 B3 D4 G4 D4 B3 D4 B3' },
        { wave: 'noise', vol: 0.04, pluck: true, notes: 'C8:2 C8:2 C8:2 C8:2 C8:2 C8:2 C8 C8 C8:2 C8:2 C8:2 C8:2 C8:2 C8:2 C8:2 C8 C8 C8:2 C8:2 C8:2 C8:2 C8:2 C8:2 C8:2 C8 C8 C8:2 C8:2 C8:2 C8:2 C8:2 C8:2 C8:2 C8 C8 C8:2' },
      ],
    } },
    // At sea. Surrounded: a restless fiddle over drums that never sit still, in F# minor.
    sea4: { stepSec: 0.13, order: 'aabcb', parts: {
      a: [
        { wave: 'fiddle', vol: 0.289, notes: 'C#5:3 F#5:3 E5:2 C#5:3 A4:3 B4:2 D5:3 F#5:3 E5:2 B4:3 E5:3 D5:2 C#5:3 F#5:3 G#5:2 B5:3 A5:3 F#5:2 F#5:3 D5:3 B4:2 C#5:3 F5:3 G#5:2' },
        { wave: 'tri', vol: 0.385, pluck: true, notes: 'F#2:3 F#2:3 C#3:2 F#2:3 F#2:3 C#3:2 D2:3 D2:3 A2:2 E2:3 E2:3 B2:2 F#2:3 F#2:3 C#3:2 F#2:3 F#2:3 C#3:2 B2:3 B2:3 F#3:2 C#2:3 C#2:3 G#2:2' },
        { wave: 'tri', vol: 0.154, pluck: true, notes: 'F#3 F#3 C#4 F#3 F#3 C#4 F#4 C#4 F#3 F#3 C#4 F#3 F#3 C#4 F#4 C#4 D3 D3 A3 D3 D3 A3 D4 A3 E3 E3 B3 E3 E3 B3 E4 B3 F#3 F#3 C#4 F#3 F#3 C#4 F#4 C#4 F#3 F#3 C#4 F#3 F#3 C#4 F#4 C#4 B3 B3 F#4 B3 B3 F#4 B4 F#4 C#3 C#3 G#3 C#3 C#3 G#3 C#4 G#3' },
        { wave: 'noise', vol: 0.096, pluck: true, notes: 'C5:3 C5:3 C7:2 C5:3 C5:3 C7 C7 C5:3 C5:3 C7:2 C5:3 C5:3 C7 C7 C5:3 C5:3 C7:2 C5:3 C5:3 C7 C7 C5:3 C5:3 C7:2 C5:3 C5:3 C7 C7' },
      ],
      b: [
        { wave: 'fiddle', vol: 0.289, notes: 'A5 F#5 G#5 A5 C#5 F#5 A5:2 G#5 E5 F#5 G#5 B4 E5 G#5:2 F#5 D5 E5 F#5 A4 D5 F#5:2 F5:2 G#5:2 C#5:4 A5 F#5 G#5 A5 C#5 F#5 A5 B5 A5:2 D5:2 F#5 A5 D6:2 B5:3 G5:3 D5:2 C#5 F5 G#5 B5 G#5:4' },
        { wave: 'tri', vol: 0.385, pluck: true, notes: 'F#2:3 F#2:3 C#3:2 E2:3 E2:3 B2:2 D2:3 D2:3 A2:2 C#2:3 C#2:3 G#2:2 F#2:3 F#2:3 C#3:2 D2:3 D2:3 A2:2 G2:3 G2:3 D3:2 C#2:3 C#2:3 G#2:2' },
        { wave: 'tri', vol: 0.154, pluck: true, notes: 'F#3 F#3 C#4 F#3 F#3 C#4 F#4 C#4 E3 E3 B3 E3 E3 B3 E4 B3 D3 D3 A3 D3 D3 A3 D4 A3 C#3 C#3 G#3 C#3 C#3 G#3 C#4 G#3 F#3 F#3 C#4 F#3 F#3 C#4 F#4 C#4 D3 D3 A3 D3 D3 A3 D4 A3 G3 G3 D4 G3 G3 D4 G4 D4 C#3 C#3 G#3 C#3 C#3 G#3 C#4 G#3' },
        { wave: 'noise', vol: 0.096, pluck: true, notes: 'C5:3 C5:3 C7:2 C5 C8 C8 C5 C8 C8 C7 C7 C5:3 C5:3 C7:2 C5 C8 C8 C5 C8 C8 C7 C7 C5:3 C5:3 C7:2 C5 C8 C8 C5 C8 C8 C7 C7 C5:3 C5:3 C7:2 C5 C8 C8 C5 C8 C8 C7 C7' },
        { wave: 'reed', vol: 0.115, notes: 'F#4:8 E4:8 D4:8 F4:8 A4:8 F#4:8 G4:8 F4:8' },
      ],
      c: [
        { wave: 'reed', vol: 0.327, notes: 'F#4:6 G#4:2 A4:6 F#4:2 F#4:4 A4:4 G#4:6 -:2 B4:6 C#5:2 D5:4 A4:4 B4:4 D5:4 C#5:4 F5:3 -' },
        { wave: 'tri', vol: 0.385, pluck: true, notes: 'F#2:3 F#2:3 F#2:2 F#2:3 F#2:3 F#2:2 D2:3 D2:3 D2:2 C#2:3 C#2:3 C#2:2 B2:3 B2:3 B2:2 D2:3 D2:3 D2:2 G2:3 G2:3 G2:2 C#2:3 C#2:3 C#2:2' },
        { wave: 'fiddle', vol: 0.067, pluck: true, notes: 'F#5 C#5 A4 C#5 F#5 C#5 A4 C#5 F#5 C#5 A4 C#5 F#5 C#5 A4 C#5 D5 A4 F#4 A4 D5 A4 F#4 A4 C#5 G#4 F4 G#4 C#5 G#4 F4 G#4 B5 F#5 D5 F#5 B5 F#5 D5 F#5 D5 A4 F#4 A4 D5 A4 F#4 A4 G5 D5 B4 D5 G5 D5 B4 D5 C#5 G#4 F4 G#4 C#5 G#4 F4 G#4' },
        { wave: 'noise', vol: 0.125, pluck: true, notes: 'C4:3 C4:3 C4:2 C4:3 C4:3 C6 C6 C4:3 C4:3 C4:2 C4:3 C4:3 C6 C6 C4:3 C4:3 C4:2 C4:3 C4:3 C6 C6 C4:3 C4:3 C4:2 C4:3 C4:3 C6 C6' },
      ],
    } },
    // The port. Yo ho, haul away: the squeezebox calls and the crew answers, in E minor.
    port: { stepSec: 0.25, order: 'abc', parts: {
      a: [
        { wave: 'reed', vol: 0.222, notes: 'G5:3 E5 D5 E5 B4:2 -:8 B4 D5 G5:2 A5 G5 D5:2 -:8 G5:3 E5 C5 D5 E5:2 -:8 A5:2 G5 F#5 E5:2 C5:2 F#5:2 D#5:2 E5:3 -' },
        { wave: 'tri', vol: 0.261, pluck: true, notes: 'E2:4 B2:2 E2:2 E2:4 B2:2 E2:2 G2:4 D3:2 G2:2 D2:4 A2:2 D2:2 C2:4 G2:2 C2:2 G2:4 D3:2 G2:2 A2:4 E3:2 A2:2 B2:4 B2:2 E2:2' },
        { wave: 'tri', vol: 0.098, pluck: true, notes: '- G3 B3 G3 - G3 B3 G3 - G3 B3 G3 - G3 B3 G3 - B3 D4 B3 - B3 D4 B3 - F#3 A3 F#3 - F#3 A3 F#3 - E3 G3 E3 - E3 G3 E3 - B3 D4 B3 - B3 D4 B3 - C4 E4 C4 - C4 E4 C4 - D#4 F#4 D#4 - G3 B3 G3' },
        { wave: 'noise', vol: 0.098, pluck: true, notes: 'C4:2 C7:2 C4:2 C7:2 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7:2 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7:2 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7:2 C4:2 C7:2 C4:2 C7 C7' },
        { wave: 'crew', vol: 0.327, notes: '-:8 E4:2 D4:2 E4:3 - -:8 D4:2 B3:2 A3:3 - -:8 B3:2 C4:2 D4:3 - C4:2 C4:2 E4:2 E4:2 D#4:2 F#4:2 E4:3 -' },
        { wave: 'crew', vol: 0.196, notes: '-:8 B3:2 A3:2 B3:3 - -:8 A3:2 G3:2 F#3:3 - -:8 G3:2 A3:2 B3:3 - A3:2 A3:2 C4:2 A3:2 B3:2 B3:2 G3:3 -' },
      ],
      b: [
        { wave: 'crew', vol: 0.327, notes: 'E4:2 G4:4 E4:2 D4:2 D4 E4 D4:2 B3:2 A3:2 D4:3 E4 F#4:2 E4:6 -:2 E4:2 G4:4 E4:2 D4:2 B3 D4 G4:4 E4:2 C4:2 D#4:2 F#4:2 E4:6 -:2' },
        { wave: 'tri', vol: 0.261, pluck: true, notes: 'C2:4 C2:4 G2:4 G2:4 D2:4 D2:4 E2:4 E2:4 C2:4 C2:4 G2:4 G2:4 A2:4 B2:4 E2:4 E2:4' },
        { wave: 'tri', vol: 0.098, pluck: true, notes: '- E3 G3 E3 - E3 G3 E3 - B3 D4 B3 - B3 D4 B3 - F#3 A3 F#3 - F#3 A3 F#3 - G3 B3 G3 - G3 B3 G3 - E3 G3 E3 - E3 G3 E3 - B3 D4 B3 - B3 D4 B3 - C4 E4 C4 - D#4 F#4 D#4 - G3 B3 G3 - G3 B3 G3' },
        { wave: 'noise', vol: 0.098, pluck: true, notes: 'C4:2 C7:2 C4:2 C7:2 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7:2 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7:2 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7:2 C4:2 C7:2 C4:2 C7 C7' },
        { wave: 'crew', vol: 0.196, notes: 'C4:2 E4:4 C4:2 B3:2 B3 C4 B3:2 G3:2 F#3:2 A3:3 A3 D4:2 B3:6 -:2 C4:2 E4:4 C4:2 B3:2 G3 B3 D4:4 C4:2 A3:2 B3:2 D#4:2 B3:6 -:2' },
        { wave: 'reed', vol: 0.131, notes: 'E5:2 G5:4 E5:2 D5:2 D5 E5 D5:2 B4:2 A4:2 D5:3 E5 F#5:2 E5:3 G5 F#5 E5 D5 F#5 E5:2 G5:4 E5:2 D5:2 B4 D5 G5:4 E5:2 C5:2 D#5:2 F#5:2 E5:3 D5 B4 D5 E5:2' },
      ],
      c: [
        { wave: 'fiddle', vol: 0.196, notes: 'E5 F#5 G5 E5 B4 E5 G5:2 D5 E5 F#5 D5 A4 D5 F#5:2 C5 D5 E5 C5 A4 C5 E5:2 B4 D#5 F#5 A5 B5:3 -' },
        { wave: 'tri', vol: 0.261, pluck: true, notes: 'E2:2 E2:2 E2:2 E2:2 D2:2 D2:2 D2:2 D2:2 A2:2 A2:2 A2:2 A2:2 B2:2 B2:2 B2:2 B2:2' },
        { wave: 'tri', vol: 0.098, pluck: true, notes: '- G3 B3 G3 - G3 B3 G3 - F#3 A3 F#3 - F#3 A3 F#3 - C4 E4 C4 - C4 E4 C4 - D#4 F#4 D#4 - D#4 F#4 D#4' },
        { wave: 'noise', vol: 0.098, pluck: true, notes: 'C4:2 C7:2 C4 C4 C7:2 C4:2 C7:2 C4 C4 C7:2 C4:2 C7:2 C4 C4 C7:2 C4:2 C7:2 C4 C4 C7:2' },
        { wave: 'crew', vol: 0.294, notes: 'E4:2 -:2 E4:2 -:2 D4:2 -:2 D4:2 -:2 E4:2 -:2 E4:2 -:2 D#4:2 D#4:2 F#4:3 -' },
        { wave: 'crew', vol: 0.196, notes: 'B3:2 -:2 B3:2 -:2 A3:2 -:2 A3:2 -:2 C4:2 -:2 C4:2 -:2 B3:2 B3:2 B3:3 -' },
      ],
    } },
    // The port. Last round: a swaying waltz the whole tavern sings, in F.
    port2: { stepSec: 0.21, order: 'ab', parts: {
      a: [
        { wave: 'crew', vol: 0.338, notes: 'F4:4 C4:2 D4:4 A3:2 Bb3:2 C4:2 D4:2 C4:5 - F4:4 C4:2 E4:4 C#4:2 D4:2 E4:2 D4:2 C4:5 - D4:4 F4:2 C4:4 A3:2 D4:2 F4:2 G4:2 E4:4 C#4:2 F4:3 E4 D4:2 D4:2 B3:2 D4:2 C4:2 D4:2 E4:2 F4:5 -' },
        { wave: 'tri', vol: 0.338, pluck: true, notes: 'F2:2 -:4 A2:2 -:4 A#2:2 -:4 C3:2 -:4 F2:2 -:4 E3:2 -:4 G2:2 -:4 G2:2 -:4 A#2:2 -:4 C3:2 -:4 A#2:2 -:4 E3:2 -:4 D2:2 -:4 D3:2 -:4 C2:2 -:4 C3:2 -:4' },
        { wave: 'reed', vol: 0.088, pluck: true, notes: '-:2 A3:2 A3:2 -:2 F3:2 F3:2 -:2 D4:2 D4:2 -:2 A3:2 A3:2 -:2 A3:2 A3:2 -:2 C#4:2 C#4:2 -:2 B3:2 B3:2 -:2 E3:2 E3:2 -:2 D4:2 D4:2 -:2 A3:2 A3:2 -:2 D4:2 D4:2 -:2 C#4:2 C#4:2 -:2 F3:2 F3:2 -:2 B3:2 B3:2 -:2 E3:2 E3:2 -:2 A3:2 A3:2' },
        { wave: 'reed', vol: 0.088, pluck: true, notes: '-:2 C4:2 C4:2 -:2 A3:2 A3:2 -:2 F4:2 F4:2 -:2 C4:2 C4:2 -:2 C4:2 C4:2 -:2 E4:2 E4:2 -:2 D4:2 D4:2 -:2 G3:2 G3:2 -:2 F4:2 F4:2 -:2 C4:2 C4:2 -:2 F4:2 F4:2 -:2 E4:2 E4:2 -:2 A3:2 A3:2 -:2 D4:2 D4:2 -:2 G3:2 G3:2 -:2 C4:2 C4:2' },
        { wave: 'noise', vol: 0.034, pluck: true, notes: '-:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2 -:2 C8:2 C8:2' },
        { wave: 'crew', vol: 0.203, notes: 'A3:4 F3:2 F3:4 F3:2 F3:4 Bb3:2 A3:5 - A3:4 A3:2 C#4:4 A3:2 B3:4 B3:2 G3:5 - Bb3:4 D4:2 A3:4 F3:2 Bb3:2 D4:2 D4:2 C#4:4 A3:2 A3:4 F3:2 B3:2 G3:2 B3:2 G3:4 C4:2 A3:5 -' },
        { wave: 'fiddle', vol: 0.135, notes: '-:6 -:6 -:6 -:2 A5 G5 F5 C5 -:6 -:6 -:6 -:2 G5 A5 G5 E5 -:6 -:6 -:6 -:2 A5 G5 E5 C#5 -:6 -:6 -:6 -:2 F5 G5 A5 C6' },
        { wave: 'sine', vol: 0.054, pluck: true, notes: '-:18 -:2 F7 C7:3 -:18 -:2 G7 C7:3 -:18 -:6 -:18 -:2 F7 C7:3' },
      ],
      b: [
        { wave: 'fiddle', vol: 0.203, notes: 'D5:2 F5:2 Bb5:2 A5:3 G5 F5:2 E5:4 G5:2 F5:3 E5 C5:2 Bb5:3 A5 G5:2 A5:2 F5:2 C5:2 B4:2 D5:2 G5:2 G5:3 F5 E5:2 F5:2 A5:2 C6:2 A5:3 G5 E5:2 F5:2 E5:2 D5:2 F5:3 D5 Bb4:2 C5:2 F5:2 A5:2 Bb5:2 G5:2 E5:2 F5:4 C5:2 F5:4 -:2' },
        { wave: 'tri', vol: 0.338, pluck: true, notes: 'A#2:2 -:4 C3:2 -:4 C2:2 -:4 C3:2 -:4 A#2:2 -:4 C3:2 -:4 G2:2 -:4 G2:2 -:4 F2:2 -:4 E3:2 -:4 D2:2 -:4 F3:2 -:4 F2:2 -:4 G2:2 -:4 F2:2 -:4 C3:2 -:4' },
        { wave: 'reed', vol: 0.088, pluck: true, notes: '-:2 D4:2 D4:2 -:2 A3:2 A3:2 -:2 E3:2 E3:2 -:2 A3:2 A3:2 -:2 D4:2 D4:2 -:2 A3:2 A3:2 -:2 B3:2 B3:2 -:2 E3:2 E3:2 -:2 A3:2 A3:2 -:2 C#4:2 C#4:2 -:2 F3:2 F3:2 -:2 D4:2 D4:2 -:2 A3:2 A3:2 -:2 E3:2 E3:2 -:2 A3:2 A3:2 -:2 A3:2 A3:2' },
        { wave: 'reed', vol: 0.088, pluck: true, notes: '-:2 F4:2 F4:2 -:2 C4:2 C4:2 -:2 G3:2 G3:2 -:2 C4:2 C4:2 -:2 F4:2 F4:2 -:2 C4:2 C4:2 -:2 D4:2 D4:2 -:2 G3:2 G3:2 -:2 C4:2 C4:2 -:2 E4:2 E4:2 -:2 A3:2 A3:2 -:2 F4:2 F4:2 -:2 C4:2 C4:2 -:2 G3:2 G3:2 -:2 C4:2 C4:2 -:2 C4:2 C4:2' },
        { wave: 'noise', vol: 0.034, pluck: true, notes: '-:2 C8:2 C8:2 -:2 C8:2 C8 C8 -:2 C8:2 C8:2 -:2 C8:2 C8 C8 -:2 C8:2 C8:2 -:2 C8:2 C8 C8 -:2 C8:2 C8:2 -:2 C8:2 C8 C8 -:2 C8:2 C8:2 -:2 C8:2 C8 C8 -:2 C8:2 C8:2 -:2 C8:2 C8 C8 -:2 C8:2 C8:2 -:2 C8:2 C8 C8 -:2 C8:2 C8:2 -:2 C8:2 C8 C8' },
        { wave: 'crew', vol: 0.162, notes: 'D4:6 C4:6 C4:6 C4:5 - D4:6 C4:6 D4:6 E4:5 - F4:6 E4:6 D4:6 D4:5 - C4:4 F4:2 E4:3 F4 G4:2 F4:4 C4:2 F4:5 -' },
        { wave: 'crew', vol: 0.108, notes: 'Bb3:6 A3:6 G3:6 A3:5 - Bb3:6 A3:6 B3:6 C4:5 - A3:6 C#4:6 A3:6 Bb3:5 - A3:4 A3:2 G3:4 C4:2 A3:4 A3:2 A3:5 -' },
      ],
    } },
    port3: { stepSec: 0.17, order: 'abcb', parts: {
      a: [
        { wave: 'crew', vol: 0.347, notes: 'F#4:3 E4 D4:2 A3:2 B3 D4 D4:2 -:4 G4:3 F#4 E4:2 B3:2 C#4 E4 E4:2 -:4 F#4:2 D4:2 G4:2 E4:2 F#4:2 D4:2 B3:4 E4:2 G4:2 F#4 E4 C#4:2 D4:2 D4:2 D4:3 -' },
        { wave: 'tri', vol: 0.25, pluck: true, notes: 'D2:4 A2:4 D2:4 A2:4 G2:4 D3:4 A2:4 E3:4 D2:4 E3:4 D2:4 D3:4 E2:4 E3:4 D2:4 A2:4' },
        { wave: 'tri', vol: 0.104, pluck: true, notes: '-:2 F#3 A3 -:2 F#3 A3 -:2 F#3 A3 -:2 F#3 A3 -:2 B3 D4 -:2 B3 D4 -:2 C#4 E4 -:2 C#4 E4 -:2 F#3 A3 -:2 C#4 E4 -:2 F#3 A3 -:2 B3 D4 -:2 G3 B3 -:2 C#4 E4 -:2 F#3 A3 -:2 F#3 A3' },
        { wave: 'noise', vol: 0.083, pluck: true, notes: 'C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7' },
        { wave: 'crew', vol: 0.208, notes: 'D4:3 C#4 A3:2 F#3:2 F#3 A3 A3:2 -:4 B3:3 A3 G3:2 G3:2 A3 C#4 C#4:2 -:4 D4:2 A3:2 C#4:2 C#4:2 D4:2 A3:2 G3:4 B3:2 B3:2 A3 A3 A3:2 A3:2 A3:2 F#3:3 -' },
        { wave: 'reed', vol: 0.167, notes: '-:8 -:4 D5 E5 F#5 A5 -:8 -:4 E5 F#5 G5 E5 F#5:2 D5:2 G5:2 E5:2 F#5:2 D5:2 B4:4 E5:2 G5:2 F#5 E5 C#5:2 D5 F#5 A5 F#5 D5:3 -' },
      ],
      b: [
        { wave: 'crew', vol: 0.347, notes: 'G4:4 D4:2 E4:2 F#4:4 D4:4 G4:4 D4:2 B3:2 E4:6 -:2 G4:4 D4:2 E4:2 F#4:4 D4:2 A3:2 B3:2 E4:2 E4:2 C#4:2 D4:6 -:2' },
        { wave: 'tri', vol: 0.25, pluck: true, notes: 'G2:4 D3:4 D2:4 A2:4 G2:4 D3:4 A2:4 E3:4 G2:4 D3:4 D2:4 A2:4 E2:4 E3:4 D2:4 A2:4' },
        { wave: 'tri', vol: 0.09, pluck: true, notes: '-:2 B3 D4 -:2 B3 D4 -:2 F#3 A3 -:2 F#3 A3 -:2 B3 D4 -:2 B3 D4 -:2 C#4 E4 -:2 C#4 E4 -:2 B3 D4 -:2 B3 D4 -:2 F#3 A3 -:2 F#3 A3 -:2 G3 B3 -:2 C#4 E4 -:2 F#3 A3 -:2 F#3 A3' },
        { wave: 'noise', vol: 0.083, pluck: true, notes: 'C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7 C4:2 C7:2 C4:2 C7 C7' },
        { wave: 'crew', vol: 0.208, notes: 'B3:4 B3:2 B3:2 D4:4 A3:4 D4:4 B3:2 G3:2 C#4:6 -:2 B3:4 B3:2 B3:2 D4:4 A3:2 F#3:2 G3:2 B3:2 C#4:2 A3:2 F#3:6 -:2' },
        { wave: 'fiddle', vol: 0.125, notes: '-:2 G5 A5 B5:2 G5:2 A5 F#5 D5 F#5 A5:2 F#5:2 -:2 G5 A5 B5 A5 G5:2 E5 F#5 E5 C#5 A4:2 -:2 -:2 G5 A5 B5:2 G5:2 A5 F#5 D5 F#5 A5 G5 F#5 D5 E5 G5 B5 G5 A5 G5 E5 C#5 D5 F#5 A5 F#5 D5:2 -:2' },
      ],
      c: [
        { wave: 'reed', vol: 0.236, notes: 'B4 D5 F#5 D5 B5:2 F#5:2 A5:2 F#5 C#5 F#5:4 B5 A5 G5 D5 G5:2 D5:2 F#5:2 A5 F#5 D5:4 E5 G5 B5 G5 E5:2 B4:2 D5 F#5 B5 A5 F#5:2 D5:2 E5:2 G5:2 B5:2 G5:2 A5:2 A5:2 A5:3 -' },
        { wave: 'tri', vol: 0.25, pluck: true, notes: 'B2:4 F#3:4 F#2:4 C#3:4 G2:4 D3:4 D2:4 A2:4 E2:4 B2:4 B2:4 F#3:4 E2:4 B2:4 A2:4 E3:4' },
        { wave: 'tri', vol: 0.104, pluck: true, notes: '-:2 D4 F#4 -:2 D4 F#4 -:2 A3 C#4 -:2 A3 C#4 -:2 B3 D4 -:2 B3 D4 -:2 F#3 A3 -:2 F#3 A3 -:2 G3 B3 -:2 G3 B3 -:2 D4 F#4 -:2 D4 F#4 -:2 G3 B3 -:2 G3 B3 -:2 C#4 E4 -:2 C#4 E4' },
        { wave: 'noise', vol: 0.083, pluck: true, notes: 'C4:2 C7:2 C4 C8 C7:2 C4:2 C7:2 C4 C8 C7:2 C4:2 C7:2 C4 C8 C7:2 C4:2 C7:2 C4 C8 C7:2 C4:2 C7:2 C4 C8 C7:2 C4:2 C7:2 C4 C8 C7:2 C4:2 C7:2 C4 C8 C7:2 C4:2 C7:2 C4 C8 C7:2' },
        { wave: 'crew', vol: 0.312, notes: '-:8 -:4 C#4:2 F#4:2 -:8 -:4 F#4:2 D4:2 -:8 -:4 F#4:2 D4:2 -:8 E4:2 E4:2 E4:3 -' },
        { wave: 'crew', vol: 0.208, notes: '-:8 -:4 A3:2 C#4:2 -:8 -:4 D4:2 A3:2 -:8 -:4 D4:2 B3:2 -:8 C#4:2 C#4:2 C#4:3 -' },
      ],
    } },
    port4: { stepSec: 0.15, order: 'abc', parts: {
      a: [
        { wave: 'crew', vol: 0.341, notes: 'C4:2 C4 Eb4:2 F4 G4:5 - -:12 C4:2 C4 Eb4:2 F4 G4:5 - -:12 G4:2 F4 Eb4:2 F4 G4:5 - -:12 G4:3 Eb4:3 F4:3 C4:3 D4:3 Bb3:3 C4:5 -' },
        { wave: 'tri', vol: 0.164, pluck: true, notes: 'C2:6 G2:3 C2:3 F2:6 F3:3 A#2:3 C2:6 G2:3 C2:3 A#2:6 G2:3 C2:3 D#2:6 A#2:3 D#2:3 A#2:6 F3:3 A#2:3 D#2:6 C3:3 F2:3 G2:6 G2:3 C2:3' },
        { wave: 'reed', vol: 0.068, pluck: true, notes: '-:3 D#3:3 -:3 D#3:3 -:3 A3:3 -:3 D4:3 -:3 D#3:3 -:3 D#3:3 -:3 D4:3 -:3 D#3:3 -:3 G3:3 -:3 G3:3 -:3 D4:3 -:3 D4:3 -:3 G3:3 -:3 A3:3 -:3 A#3:3 -:3 D#3:3' },
        { wave: 'noise', vol: 0.068, pluck: true, notes: 'C4:3 C7:3 C4:2 C8 C7:2 C8 C4:3 C7:3 C4:2 C8 C7:2 C8 C4:3 C7:3 C4:2 C8 C7:2 C8 C4:3 C7:3 C4:2 C8 C7:2 C8 C4:3 C7:3 C4:2 C8 C7:2 C8 C4:3 C7:3 C4:2 C8 C7:2 C8 C4:3 C7:3 C4:2 C8 C7:2 C8 C4:3 C7:3 C4:2 C8 C7:2 C8' },
        { wave: 'crew', vol: 0.314, notes: '-:12 F4:2 F4 Eb4:2 C4 Bb3:5 - -:12 F4:2 D4 Bb3:2 D4 C4:5 - -:12 F4:2 Eb4 D4:2 Eb4 F4:5 - Eb4:3 Bb3:3 C4:3 A3:3 Bb3:3 G3:3 G3:5 -' },
        { wave: 'crew', vol: 0.164, notes: '-:12 A3:2 A3 C4:2 A3 F3:5 - -:12 D4:2 Bb3 F3:2 Bb3 G3:5 - -:12 D4:2 C4 Bb3:2 C4 D4:5 - -:12 -:12' },
        { wave: 'sine', vol: 0.061, pluck: true, notes: '-:9 G6:3 -:12 -:9 G6:3 -:12 -:9 G6:3 -:12 -:12 -:6 G6:3 C7:3' },
      ],
      b: [
        { wave: 'crew', vol: 0.341, notes: 'G4:5 F4 Eb4:3 C4:3 C4:2 D4 Eb4:2 D4 C4:5 - G4:5 F4 Eb4:3 Bb3:3 D4:2 Eb4 F4:2 Eb4 D4:5 - G4:5 F4 Eb4:3 C4:3 A3:2 C4 Eb4:2 C4 F4:5 - Eb4:3 G4:3 F4:3 D4:3 C4:3 C4:3 C4:5 -' },
        { wave: 'tri', vol: 0.164, pluck: true, notes: 'C2:6 G2:3 C2:3 F2:6 C3:3 F2:3 D#2:6 A#2:3 D#2:3 A#2:6 F3:3 A#2:3 C2:6 G2:3 C2:3 F2:6 C3:3 F2:3 D#2:6 F3:3 A#2:3 C2:6 G2:3 C2:3' },
        { wave: 'reed', vol: 0.082, pluck: true, notes: '-:3 D#3:3 -:3 D#3:3 -:3 A3:3 -:3 A3:3 -:3 G3:3 -:3 G3:3 -:3 D4:3 -:3 D4:3 -:3 D#3:3 -:3 D#3:3 -:3 A3:3 -:3 A3:3 -:3 G3:3 -:3 D4:3 -:3 D#3:3 -:3 D#3:3' },
        { wave: 'noise', vol: 0.068, pluck: true, notes: 'C4:3 C7:3 C4:2 C8 C7:2 C7 C4:3 C7:3 C4:2 C8 C7:2 C7 C4:3 C7:3 C4:2 C8 C7:2 C7 C4:3 C7:3 C4:2 C8 C7:2 C7 C4:3 C7:3 C4:2 C8 C7:2 C7 C4:3 C7:3 C4:2 C8 C7:2 C7 C4:3 C7:3 C4:2 C8 C7:2 C7 C4:3 C7:3 C4:2 C8 C7:2 C7' },
        { wave: 'crew', vol: 0.177, notes: 'Eb4:5 D4 C4:3 G3:3 A3:2 Bb3 C4:2 Bb3 A3:5 - Eb4:5 D4 Bb3:3 G3:3 Bb3:2 C4 D4:2 C4 Bb3:5 - Eb4:5 D4 C4:3 G3:3 F3:2 A3 C4:2 A3 A3:5 - Bb3:3 Eb4:3 D4:3 Bb3:3 G3:3 G3:3 G3:5 -' },
        { wave: 'sine', vol: 0.061, pluck: true, notes: '-:12 -:6 F6:3 C7:3 -:12 -:6 F6:3 Bb6:3 -:12 -:6 F6:3 C7:3 -:12 -:6 G6:3 C7:3' },
      ],
      c: [
        { wave: 'crew', vol: 0.341, notes: 'C4:3 -:3 Eb4:3 -:3 C4:3 -:3 Eb4:3 -:3 Bb3:3 -:3 Eb4:3 -:3 D4:3 D4:3 D4:5 -' },
        { wave: 'tri', vol: 0.164, pluck: true, notes: 'C2:3 C2:3 G2:3 C2:3 F2:3 F2:3 C3:3 F2:3 D#2:3 D#2:3 A#2:3 D#2:3 A#2:3 A#2:3 D3:3 G2:3' },
        { wave: 'reed', vol: 0.068, pluck: true, notes: '-:3 D#3:3 -:3 D#3:3 -:3 A3:3 -:3 A3:3 -:3 G3:3 -:3 G3:3 -:3 D4:3 -:3 A#3:3' },
        { wave: 'noise', vol: 0.082, pluck: true, notes: 'C4:3 C7:3 C4:3 C7:2 C7 C4:3 C7:3 C4:3 C7:2 C7 C4:3 C7:3 C4:3 C7:2 C7 C4:3 C7:3 C4:3 C7:2 C7' },
        { wave: 'crew', vol: 0.314, notes: '-:3 G4:3 -:3 G4:3 -:3 F4:3 -:3 F4:3 -:3 G4:3 -:3 G4:3 F4:3 F4:3 G4:5 -' },
        { wave: 'crew', vol: 0.177, notes: '-:3 Eb4:3 -:3 Eb4:3 -:3 C4:3 -:3 C4:3 -:3 Eb4:3 -:3 Bb3:3 -:12' },
      ],
    } },
    // War drums: slow and heavy, in D minor.
    boss2: { stepSec: 0.17, order: 'aab', parts: {
      a: [
        { wave: 'fiddle', vol: 0.256, notes: 'D4:3 D4 F4:2 D4:2 A4:4 G4 F4 E4:2 Eb4:3 Eb4 G4:2 Bb4:2 A4:6 -:2 Bb4:3 A4 G4:2 D4:2 F4:3 E4 D4:2 A3:2 C#4:2 E4:2 G4:2 E4:2 A4:4 D4:4' },
        { wave: 'tri', vol: 0.427, pluck: true, notes: 'D2:3 D2 D2:2 A2:2 D2:3 D2 D2:2 A2:2 D#2:3 D#2 D#2:2 A#2:2 D2:3 D2 D2:2 A2:2 G2:3 G2 G2:2 D3:2 D2:3 D2 D2:2 A2:2 A2:3 A2 A2:2 E3:2 D2:3 D2 D2:2 A2:2' },
        { wave: 'reed', vol: 0.085, notes: 'D3:8 D3:8 D#3:8 D3:8 G3:8 D3:8 A3:8 D3:8' },
        { wave: 'noise', vol: 0.228, pluck: true, notes: 'C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2' },
      ],
      b: [
        { wave: 'fiddle', vol: 0.256, notes: 'D5:3 C5 Bb4:2 F4:2 C5:3 Bb4 G4:2 E4:2 D5:4 A4:4 F4:2 A4:2 D5:4 G4:2 Bb4:2 D5:3 C5 Bb4:3 G4 Eb4:4 A4:2 C#5:2 E5:3 D5 C#5:6 -:2' },
        { wave: 'tri', vol: 0.427, pluck: true, notes: 'A#2:3 A#2 A#2:2 F3:2 C2:3 C2 C2:2 G2:2 D2:3 D2 D2:2 A2:2 D2:3 D2 D2:2 A2:2 G2:3 G2 G2:2 D3:2 D#2:3 D#2 D#2:2 A#2:2 A2:3 A2 A2:2 E3:2 A2:3 A2 A2:2 E3:2' },
        { wave: 'reed', vol: 0.085, notes: 'A#3:8 C3:8 D3:8 D3:8 G3:8 D#3:8 A3:8 A3:8' },
        { wave: 'noise', vol: 0.228, pluck: true, notes: 'C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2 C4:3 C4 C6:2 C4:2' },
      ],
    } },
    // Broadside!: a galloping fiddle and cannon drums, in D minor.
    boss3: { stepSec: 0.125, order: 'aab', parts: {
      a: [
        { wave: 'fiddle', vol: 0.261, notes: 'D5:2 A5 F5 E5 D5 C5:2 E5 G5:3 D5:2 A5 F5 G5 A5 Bb5 A5 G5 A5:3 Bb5:2 A5 G5 A5 Bb5 A5:2 F5 D5:3 G5 F5 E5 C#5 E5 G5 F5 E5 C#5 D5:3' },
        { wave: 'tri', vol: 0.461, pluck: true, notes: 'D2 D2 D2 A2 A2 D2 C2 C2 C2 G2 G2 C2 D2 D2 D2 A2 A2 D2 D2 D2 D2 A2 A2 D2 G2 G2 G2 D3 D3 G2 D2 D2 D2 A2 A2 D2 A2 A2 A2 E3 E3 A2 D2 D2 D2 A2 A2 D2' },
        { wave: 'reed', vol: 0.077, notes: 'D3:6 C3:6 D3:6 D3:6 G3:6 D3:6 A3:6 D3:6' },
        { wave: 'noise', vol: 0.215, pluck: true, notes: 'C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7' },
      ],
      b: [
        { wave: 'fiddle', vol: 0.261, notes: 'F5:2 A5 C6:3 Bb5:2 G5 D5:3 E5:2 G5 C6 B5 G5 A5:2 E5 C5:3 D6:2 C6 Bb5 A5 G5 A5 F5 D5 F5:3 E5 G5 Bb5 A5 G5 E5 C#5:3 A4:3' },
        { wave: 'tri', vol: 0.461, pluck: true, notes: 'F2 F2 F2 C3 C3 F2 G2 G2 G2 D3 D3 G2 C2 C2 C2 G2 G2 C2 A2 A2 A2 E3 E3 A2 G2 G2 G2 D3 D3 G2 D2 D2 D2 A2 A2 D2 A2 A2 E3 E3 E3 A2 A2 A2 A2 E3 E3 A2' },
        { wave: 'reed', vol: 0.077, notes: 'F3:6 G3:6 C3:6 A3:6 G3:6 D3:6 A3:6 A3:6' },
        { wave: 'noise', vol: 0.215, pluck: true, notes: 'C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7 C4:2 C7 C5 C7 C7' },
      ],
    } },
    // Hands to the guns: a heavy crew song with stamping boots, in E minor.
    boss4: { stepSec: 0.18, order: 'aab', parts: {
      a: [
        { wave: 'reed', vol: 0.27, notes: 'E4:2 E4 G4 B4:2 B4:2 A4 G4 F#4 G4 E4:4 E4:2 G4:2 B4:2 D5:2 E5:6 -:2 D5:2 D5 B4 G4:2 B4:2 A4 B4 A4 F#4 D4:4 G4:2 F#4:2 E4:2 D#4:2 E4:6 -:2' },
        { wave: 'tri', vol: 0.451, pluck: true, notes: 'E2:2 E2:2 B2:2 E2:2 E2:2 E2:2 B2:2 E2:2 E2:2 E2:2 B2:2 E2:2 E2:2 E2:2 B2:2 E2:2 G2:2 G2:2 D3:2 G2:2 D2:2 D2:2 A2:2 D2:2 B2:2 B2:2 F#3:2 B2:2 E2:2 E2:2 B2:2 E2:2' },
        { wave: 'fiddle', vol: 0.09, notes: 'E3:4 B3:4 E3:4 B3:4 E3:4 B3:4 E3:4 B3:4 G3:4 D4:4 D3:4 A3:4 B3:4 F#4:4 E3:4 B3:4' },
        { wave: 'noise', vol: 0.225, pluck: true, notes: 'C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8' },
      ],
      b: [
        { wave: 'reed', vol: 0.27, notes: 'E5:2 E5 F#5 G5:2 E5:2 D5:2 D5 E5 D5 B4:3 C5:2 C5 D5 E5:2 C5:2 B4:6 -:2 E5:2 E5 F#5 G5:2 B5:2 A5:2 F#5:2 D5:4 G5:2 F#5 E5 D#5:2 F#5:2 E5:6 -:2' },
        { wave: 'tri', vol: 0.451, pluck: true, notes: 'E2:2 E2:2 B2:2 E2:2 G2:2 G2:2 D3:2 G2:2 C2:2 C2:2 G2:2 C2:2 E2:2 E2:2 B2:2 E2:2 E2:2 E2:2 B2:2 E2:2 D2:2 D2:2 A2:2 D2:2 B2:2 B2:2 F#3:2 B2:2 E2:2 E2:2 B2:2 E2:2' },
        { wave: 'fiddle', vol: 0.09, notes: 'E3:4 B3:4 G3:4 D4:4 C3:4 G3:4 E3:4 B3:4 E3:4 B3:4 D3:4 A3:4 B3:4 F#4:4 E3:4 B3:4' },
        { wave: 'noise', vol: 0.225, pluck: true, notes: 'C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8 C3:2 C8 C8 C5:2 C8 C8' },
      ],
    } },
    // Ghost ship: dark and rolling, in C minor. The Ghost Admiral's own, and one of the bosses'.
    ghost: { stepSec: 0.13, order: 'aab', parts: {
      a: [
        { wave: 'fiddle', vol: 0.309, notes: 'C5:3 Eb5 D5:2 B4:2 C5:2 G4:2 Ab4:4 C5:3 Eb5 G5:2 F#5:2 G5:6 -:2 Ab5:3 G5 F5:2 C5:2 G5:3 F5 Eb5:2 C5:2 D5:2 F5:2 B4:2 D5:2 C5:6 -:2' },
        { wave: 'tri', vol: 0.499, pluck: true, notes: 'C2 C2 - C2 C2 - C2 C2 G#2 G#2 - G#2 G#2 - G#2 G#2 C2 C2 - C2 C2 - C2 C2 G2 G2 - G2 G2 - G2 G2 F2 F2 - F2 F2 - F2 F2 C2 C2 - C2 C2 - C2 C2 G2 G2 - G2 G2 - G2 G2 C2 C2 - C2 C2 - C2 C2' },
        { wave: 'square', vol: 0.054, pluck: true, notes: 'C4 D#4 G4 D#4 C5 G4 D#4 G4 G#4 C5 D#5 C5 G#5 D#5 C5 D#5 C4 D#4 G4 D#4 C5 G4 D#4 G4 G4 B4 D5 B4 G5 D5 B4 D5 F4 G#4 C5 G#4 F5 C5 G#4 C5 C4 D#4 G4 D#4 C5 G4 D#4 G4 G4 B4 D5 B4 G5 D5 B4 D5 C4 D#4 G4 D#4 C5 G4 D#4 G4' },
        { wave: 'noise', vol: 0.127, pluck: true, notes: 'C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8' },
      ],
      b: [
        { wave: 'fiddle', vol: 0.309, notes: 'Eb5:2 G5:2 Bb5:4 Ab5:2 F5:2 C5:4 D5:2 F5:2 Bb5:2 Ab5:2 G5:6 -:2 C6:3 B5 C6:2 G5:2 Ab5:3 G5 F5:2 C5:2 B4 D5 F5 G5 Ab5:2 F5:2 G5:4 B4:4' },
        { wave: 'tri', vol: 0.499, pluck: true, notes: 'D#2 D#2 - D#2 D#2 - D#2 D#2 F2 F2 - F2 F2 - F2 F2 A#2 A#2 - A#2 A#2 - A#2 A#2 D#2 D#2 - D#2 D#2 - D#2 D#2 C2 C2 - C2 C2 - C2 C2 F2 F2 - F2 F2 - F2 F2 G2 G2 - G2 D3 - G2 G2 G2 G2 - G2 G2 - G2 G2' },
        { wave: 'square', vol: 0.054, pluck: true, notes: 'D#4 G4 A#4 G4 D#5 A#4 G4 A#4 F4 G#4 C5 G#4 F5 C5 G#4 C5 A#4 D5 F5 D5 A#5 F5 D5 F5 D#4 G4 A#4 G4 D#5 A#4 G4 A#4 C4 D#4 G4 D#4 C5 G4 D#4 G4 F4 G#4 C5 G#4 F5 C5 G#4 C5 G4 B4 D5 B4 G5 D5 B4 D5 G4 B4 D5 B4 G5 D5 B4 D5' },
        { wave: 'noise', vol: 0.127, pluck: true, notes: 'C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8 C5 C8 C8 C5 C8 C8 C5 C8' },
      ],
    } },
    // Deep bells over a low hum, in A minor.
    cave2: { stepSec: 0.32, order: 'ab', parts: {
      a: [
        { wave: 'sine', vol: 0.488, pluck: true, notes: 'A4:2 E5:2 C5:4 -:2 C5:2 F5:4 D5:2 A4:2 F5:4 E5:2 G#4:2 B4:4' },
        { wave: 'flute', vol: 0.348, notes: 'A2:8 F2:2 F2:6 D2:8 E2:8' },
        { wave: 'sine', vol: 0.116, pluck: true, notes: '-:3 A6:2 -:1 E6:2 -:3 F6:2 -:1 C6:2 -:3 D6:2 -:1 A5:2 -:3 E6:2 -:1 B5:2' },
      ],
      b: [
        { wave: 'sine', vol: 0.488, pluck: true, notes: 'E5:2 A5:2 E5:4 D5:2 G5:2 B4:4 C5:2 F5:2 A4:4 G#4:2 B4:2 E5:4' },
        { wave: 'flute', vol: 0.348, notes: 'A2:8 G2:8 F2:8 E2:8' },
        { wave: 'sine', vol: 0.116, pluck: true, notes: '-:3 A6:2 -:1 E6:2 -:3 G6:2 -:1 D6:2 -:3 F6:2 -:1 C6:2 -:3 E6:2 -:1 B5:2' },
      ],
    } },
    // Tiptoe: sneaky plucked notes, in C minor.
    cave3: { stepSec: 0.21, order: 'aab', parts: {
      a: [
        { wave: 'square', vol: 0.318, pluck: true, notes: 'C4 - Eb4 - G4 - Eb4 - Ab4:2 G4 - Eb4 - C4 - C4 - Eb4 - Ab4 - F4 - D4 - F4 - B3:2 -:2' },
        { wave: 'tri', vol: 0.612, pluck: true, notes: 'C2:2 -:2 G2:2 -:2 C2:2 -:2 G2:2 -:2 G#2:2 -:2 D#3:2 -:2 G2:2 -:2 D3:2 -:2' },
        { wave: 'noise', vol: 0.073, pluck: true, notes: '- - C8 - - - C8 C8 - - C8 - - - C8 C8 - - C8 - - - C8 C8 - - C8 - - - C8 C8' },
      ],
      b: [
        { wave: 'square', vol: 0.318, pluck: true, notes: 'F4 - Ab4 - C5:2 Ab4 - G4 - Eb4 - C4 - Eb4 - B3 - D4 - F4 D4 B3 - C4:2 G3:2 C4:2 -:2' },
        { wave: 'tri', vol: 0.612, pluck: true, notes: 'F2:2 -:2 C3:2 -:2 C2:2 -:2 G2:2 -:2 G2:2 -:2 D3:2 -:2 C2:2 -:2 G2:2 -:2' },
        { wave: 'noise', vol: 0.073, pluck: true, notes: '- - C8 - - - C8 C8 - - C8 - - - C8 C8 - - C8 - - - C8 C8 - - C8 - - - C8 C8' },
      ],
    } },
  },
  loudest: 0.8, // SND-9: each tune and sound made peaks at most here, of 1
};
