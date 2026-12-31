// What the owner's page calls A (art/tools/picks.js): the sounds and tunes of 1.4.34, from before the picks of 2026-12-30. The game's own
// (web/data/sound.js) have moved on since; these stay, so that a letter always means the same and new versions are as loud as the old.
export const A = {
  fx: {
    tap: [{ wave: 'tri', from: 700, to: 520, sec: 0.05, vol: 0.3 }],
    shot: [{ wave: 'noise', from: 5200, to: 700, sec: 0.16, vol: 0.4 }, { wave: 'sine', from: 210, to: 70, sec: 0.14, vol: 0.5 }],
    foeShot: [{ wave: 'noise', from: 2600, to: 400, sec: 0.18, vol: 0.3 }, { wave: 'sine', from: 160, to: 60, sec: 0.16, vol: 0.35 }],
    hit: [{ wave: 'noise', from: 3600, to: 1600, sec: 0.05, vol: 0.22 }, { wave: 'tri', from: 330, to: 200, sec: 0.06, vol: 0.22 }],
    sink: [{ wave: 'sine', from: 420, to: 130, sec: 0.2, vol: 0.32 }, { wave: 'noise', from: 1800, to: 500, sec: 0.18, vol: 0.18 }],
    splash: [{ wave: 'noise', from: 4200, to: 900, sec: 0.16, vol: 0.12 }],
    lob: [{ wave: 'sine', from: 190, to: 520, sec: 0.16, vol: 0.28 }],
    boom: [{ wave: 'noise', from: 2400, to: 160, sec: 0.4, vol: 0.55 }, { wave: 'sine', from: 170, to: 45, sec: 0.34, vol: 0.6 }],
    zap: [{ wave: 'reed', from: 1500, to: 240, sec: 0.12, vol: 0.22 }, { wave: 'noise', from: 9000, to: 3000, sec: 0.1, vol: 0.2 }],
    whip: [{ wave: 'noise', from: 1500, to: 8000, sec: 0.1, vol: 0.28 }],
    gem: [{ wave: 'tri', from: 990, to: 1320, sec: 0.07, vol: 0.2 }],
    coin: [{ wave: 'tri', from: 1319, sec: 0.06, vol: 0.26 }, { wave: 'tri', from: 1760, sec: 0.16, vol: 0.26, at: 0.06 }],
    heal: [{ wave: 'sine', from: 523, sec: 0.12, vol: 0.35 }, { wave: 'sine', from: 659, sec: 0.12, vol: 0.35, at: 0.08 }, { wave: 'sine', from: 784, sec: 0.22, vol: 0.35, at: 0.16 }],
    hurt: [{ wave: 'noise', from: 1500, to: 300, sec: 0.2, vol: 0.5 }, { wave: 'reed', from: 260, to: 110, sec: 0.2, vol: 0.45 }],
    crack: [{ wave: 'noise', from: 6500, to: 1200, sec: 0.1, vol: 0.4 }, { wave: 'tri', from: 300, to: 140, sec: 0.09, vol: 0.35 }],
    level: [{ wave: 'reed', from: 587, sec: 0.12, vol: 0.4 }, { wave: 'reed', from: 740, sec: 0.12, vol: 0.4, at: 0.1 }, { wave: 'reed', from: 880, sec: 0.12, vol: 0.4, at: 0.2 }, { wave: 'reed', from: 1175, sec: 0.34, vol: 0.4, at: 0.3 }],
    chest: [{ wave: 'noise', from: 900, to: 2600, sec: 0.16, vol: 0.2 }, { wave: 'tri', from: 659, sec: 0.14, vol: 0.4, at: 0.12 }, { wave: 'tri', from: 831, sec: 0.14, vol: 0.4, at: 0.22 }, { wave: 'tri', from: 988, sec: 0.14, vol: 0.4, at: 0.32 }, { wave: 'tri', from: 1319, sec: 0.4, vol: 0.4, at: 0.42 }],
    buy: [{ wave: 'tri', from: 880, sec: 0.07, vol: 0.3 }, { wave: 'tri', from: 660, sec: 0.07, vol: 0.3, at: 0.07 }, { wave: 'tri', from: 1175, sec: 0.2, vol: 0.3, at: 0.14 }],
    horn: [{ wave: 'reed', from: 147, sec: 0.5, vol: 0.5 }, { wave: 'reed', from: 220, sec: 0.5, vol: 0.35 }, { wave: 'reed', from: 156, sec: 0.8, vol: 0.5, at: 0.5 }, { wave: 'reed', from: 233, sec: 0.8, vol: 0.35, at: 0.5 }],
    thunder: [{ wave: 'noise', from: 1500, to: 90, sec: 1.3, vol: 0.7 }, { wave: 'sine', from: 90, to: 45, sec: 1.1, vol: 0.5 }],
    wave: [{ wave: 'noise', from: 500, to: 3200, sec: 0.6, vol: 0.32 }, { wave: 'noise', from: 3200, to: 400, sec: 0.7, vol: 0.32, at: 0.55 }],
    win: [{ wave: 'reed', from: 587, sec: 0.18, vol: 0.4 }, { wave: 'reed', from: 587, sec: 0.1, vol: 0.4, at: 0.2 }, { wave: 'reed', from: 740, sec: 0.18, vol: 0.4, at: 0.32 }, { wave: 'reed', from: 880, sec: 0.18, vol: 0.4, at: 0.52 }, { wave: 'reed', from: 1175, sec: 0.8, vol: 0.4, at: 0.72 }, { wave: 'reed', from: 740, sec: 0.8, vol: 0.3, at: 0.72 }, { wave: 'reed', from: 294, sec: 0.8, vol: 0.3, at: 0.72 }],
    lose: [{ wave: 'reed', from: 440, sec: 0.25, vol: 0.4 }, { wave: 'reed', from: 415, sec: 0.25, vol: 0.4, at: 0.27 }, { wave: 'reed', from: 392, sec: 0.25, vol: 0.4, at: 0.54 }, { wave: 'reed', from: 294, to: 270, sec: 0.8, vol: 0.4, at: 0.81 }],
    swing: [{ wave: 'noise', from: 1200, to: 4200, sec: 0.1, vol: 0.16 }],
    clang: [{ wave: 'tri', from: 1480, to: 1380, sec: 0.12, vol: 0.25 }, { wave: 'tri', from: 2210, to: 2090, sec: 0.08, vol: 0.18 }],
    warn: [{ wave: 'reed', from: 330, to: 440, sec: 0.14, vol: 0.25 }],
    rumble: [{ wave: 'noise', from: 500, to: 180, sec: 0.35, vol: 0.45 }, { wave: 'sine', from: 95, to: 70, sec: 0.35, vol: 0.35 }],
    stairs: [{ wave: 'tri', from: 392, sec: 0.09, vol: 0.35 }, { wave: 'tri', from: 330, sec: 0.09, vol: 0.35, at: 0.12 }, { wave: 'tri', from: 262, sec: 0.16, vol: 0.35, at: 0.24 }],
    find: [{ wave: 'sine', from: 784, sec: 0.12, vol: 0.35 }, { wave: 'sine', from: 1047, sec: 0.12, vol: 0.35, at: 0.1 }, { wave: 'sine', from: 1568, sec: 0.4, vol: 0.35, at: 0.2 }],
    nope: [{ wave: 'reed', from: 196, sec: 0.1, vol: 0.32 }, { wave: 'reed', from: 165, sec: 0.18, vol: 0.32, at: 0.12 }],
    chatter: [{ wave: 'reed', from: 900, to: 1300, sec: 0.07, vol: 0.25 }, { wave: 'reed', from: 1000, to: 1400, sec: 0.07, vol: 0.25, at: 0.1 }, { wave: 'reed', from: 1100, to: 700, sec: 0.12, vol: 0.25, at: 0.2 }],
    // S32 to S34 came in 1.4.37, when the caves got sounds of their own. Nobody picked them: this is what the game plays.
    ouch: [{ wave: 'sine', from: 120, to: 58, sec: 0.14, vol: 0.144 }, { wave: 'tri', from: 330, to: 190, sec: 0.1, vol: 0.258 }, { wave: 'noise', from: 430, to: 300, sec: 0.08, vol: 0.574, q: 2.5, grow: 0.003 }, { wave: 'noise', from: 1800, to: 600, sec: 0.025, vol: 0.115 }, { wave: 'crew', from: 205, to: 138, sec: 0.18, vol: 0.316, at: 0.05, grow: 0.018, slide: 0.05 }, { wave: 'noise', from: 1300, to: 850, sec: 0.2, vol: 0.069, at: 0.07, q: 1, grow: 0.05 }],
    whet: [{ wave: 'noise', from: 2600, to: 4800, sec: 0.2, vol: 0.134, q: 2.5, grow: 0.05, pluck: false }, { wave: 'noise', from: 6800, to: 8400, sec: 0.19, vol: 0.049, at: 0.01, q: 2, grow: 0.06, pluck: false }, { wave: 'noise', from: 3000, to: 6000, sec: 0.23, vol: 0.167, at: 0.27, q: 2.5, grow: 0.05, pluck: false }, { wave: 'noise', from: 7200, to: 8800, sec: 0.21, vol: 0.062, at: 0.28, q: 2, grow: 0.06, pluck: false }, { wave: 'sine', from: 3120, sec: 0.42, vol: 0.022, at: 0.34, grow: 0.06 }, { wave: 'sine', from: 5180, sec: 0.28, vol: 0.011, at: 0.34, grow: 0.06 }, { wave: 'sine', from: 8060, sec: 0.14, vol: 0.006, at: 0.34, grow: 0.04 }],
    stone: [{ wave: 'noise', from: 6500, to: 3000, sec: 0.008, vol: 0.073 }, { wave: 'noise', from: 2300, to: 1700, sec: 0.022, vol: 0.145, q: 3 }, { wave: 'noise', from: 3900, to: 3200, sec: 0.007, vol: 0.087, at: 0.02, q: 5, many: 5, over: 0.07, seed: 5, spread: 0.4 }],
  },
  tunes: {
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
  },
};
