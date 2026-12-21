// Which screen the game is on, and whether the simulation may tick.
// Pure, so Node tests MOVE-1, MOVE-2, MOVE-6, MOVE-7 and MOVE-10.
//
// Modes: title, play, paused (the pause menu), levelUp (the level-up picker),
// chest (a chest reveal), rotate (turn your phone), quitting (Quit run was tapped; main.js ends the
// run), over, legEnd.
export function createFlow() {
  return { mode: 'title', before: null, menu: [] };
}

export const canTick = f => f.mode === 'play';

function set(f, mode) {
  f.mode = mode;
  f.menu = mode === 'paused' ? ['continue', 'quit'] : [];
}

export function flowEvent(f, ev) {
  const m = f.mode;
  switch (ev) {
    case 'start': if (m === 'title' || m === 'over' || m === 'legEnd') set(f, 'play'); break;
    case 'pauseButton': if (m === 'play') set(f, 'paused'); break; // MOVE-6
    case 'pauseKey': if (m === 'play') set(f, 'paused'); else if (m === 'paused') set(f, 'play'); break; // MOVE-7
    case 'continue': if (m === 'paused') set(f, 'play'); break;
    case 'quit': if (m === 'paused') set(f, 'quitting'); break; // MOVE-10, RUN-7
    case 'hidden': case 'blur': if (m === 'play') set(f, 'paused'); break; // MOVE-2
    case 'portrait': // MOVE-1
      if (m !== 'rotate') { f.before = m; set(f, 'rotate'); }
      break;
    case 'landscape': // MOVE-1: never resumes by itself
      if (m === 'rotate') set(f, f.before === 'play' || f.before === 'paused' ? 'paused' : (f.before || 'title'));
      break;
    case 'levelUp': if (m === 'play') set(f, 'levelUp'); break; // LVL-1, MOVE-10: no ticks in the picker
    case 'picked': if (m === 'levelUp') set(f, 'play'); break;
    case 'chest': if (m === 'play') set(f, 'chest'); break; // CHEST-4, MOVE-10: no ticks in a reveal
    case 'chestClosed': if (m === 'chest') set(f, 'play'); break; // CHEST-3
    case 'runOver': if (m !== 'rotate') set(f, 'over'); else f.before = 'over'; break;
    case 'legEnd': if (m !== 'rotate') set(f, 'legEnd'); else f.before = 'legEnd'; break;
    case 'title': set(f, 'title'); break;
  }
  return f.mode;
}
