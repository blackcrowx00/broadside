// Which screen the game is on, and whether the simulation may tick.
// Pure, so Node tests MOVE-1, MOVE-2, MOVE-6, MOVE-7 and MOVE-10.
//
// Modes: title, play, paused (the pause menu), levelUp (the level-up picker),
// chest (a chest reveal), port (the port: Shipwright, Tavern, Cast Off), shop
// (the Shipwright), rotate (turn your phone), quitting (Quit run was tapped;
// main.js ends the run), over (the results screen).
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
    case 'start': if (m === 'title' || m === 'over') set(f, 'play'); break;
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
    case 'port': if (m === 'play') set(f, 'port'); break; // PORT-1, MOVE-10: no ticks in port
    case 'shop': if (m === 'port') set(f, 'shop'); break; // the Shipwright
    case 'shopBack': if (m === 'shop') set(f, 'port'); break;
    case 'castOff': if (m === 'port' || m === 'shop') set(f, 'play'); break; // PORT-3
    case 'runOver': if (m !== 'rotate') set(f, 'over'); else f.before = 'over'; break;
    case 'title': set(f, 'title'); break;
  }
  return f.mode;
}
