// Which screen the game is on, and whether the simulation may tick.
// Pure, so Node tests MOVE-1, MOVE-2, MOVE-6, MOVE-7 and MOVE-10.
//
// Modes: title, play, paused (the pause menu), levelUp (the level-up picker),
// chest (a chest reveal), treasure (the Cursed Treasure's choice), port (the port: walking about, or its quick list, `list`), shop
// (the Shipwright), tavern (the tavern's menu), tide (High Tide), wheel (the
// Wheel), bones, kegs and wager (the other games), wheelPick (the Wheel's Free Upgrade cards), rotate (turn your phone), quitting (Quit run was tapped;
// main.js ends the run), over (the results screen), shipyard (the Shipyard,
// from the title or the results, and back to `yardFrom`), ships (the Ships screen,
// from the title or the Shipyard, and back to `shipsFrom`), fittings, hauls and captains (from the Ships screen), bottle (from the port), playtest (the Playtest screen, from the title),
// kept (a run is waiting, MID-3), voyage (the Voyage log, from the title), museum (the relics, from the island), combos (the old gunner's recipes, from the island), cat (its hats and bows, from the island), sail (three legs or the Open Sea, from the pier, OSEA-1), strength (how hard the Open Sea is to be, OSEA-20), caveStart (choose a gun for the cave), cave (walking in it), caveAsk (climb out?), caveDeal (the trader or a shrine),
// cavePaused and caveOver (how the trip went), full (how to play full screen), move (move progress) and update (keep the waiting run, or end it and update, SAFE-9), all from the title, and island (the start island, ISLE rules). A screen opened on the
// island goes back there, and so does a run or a trip that began there (`home`).
export function createFlow() {
  return { mode: 'title', before: null, menu: [], yardFrom: 'title', shipsFrom: 'title', moveFrom: 'title', home: 'title', list: false };
}

const GAMES = ['bones', 'kegs', 'wager'];
export const canTick = f => f.mode === 'play';

function set(f, mode) {
  f.mode = mode;
  f.menu = mode === 'paused' ? ['continue', 'quit'] : [];
}

export function flowEvent(f, ev) {
  const m = f.mode;
  switch (ev) {
    case 'start': if (m === 'title' || m === 'over' || m === 'island' || m === 'kept' || m === 'sail' || m === 'strength') { if (m === 'title' || m === 'island') f.home = m; set(f, 'play'); } break;
    case 'sail': if (m === 'title' || m === 'island' || m === 'kept') { if (m !== 'kept') f.home = m; set(f, 'sail'); } break; // OSEA-1: never during a run
    case 'sailBack': if (m === 'sail') set(f, f.home || 'title'); break;
    case 'strength': if (m === 'sail') set(f, 'strength'); break; // OSEA-20
    case 'strengthBack': if (m === 'strength') set(f, 'sail'); break;
    case 'kept': if (m === 'title' || m === 'island' || m === 'sail' || m === 'strength') { if (m === 'title' || m === 'island') f.home = m; set(f, 'kept'); } break; // MID-3
    case 'keptBack': if (m === 'kept') set(f, f.home); break;
    case 'island': if (m === 'title') set(f, 'island'); break; // ISLE-1: never during a run
    case 'home': if (m === 'over' || m === 'caveOver') set(f, f.home); break; // ISLE-5
    case 'pauseButton': if (m === 'play') set(f, 'paused'); else if (m === 'cave') set(f, 'cavePaused'); break; // MOVE-6
    case 'pauseKey': if (m === 'play') set(f, 'paused'); else if (m === 'paused') set(f, 'play'); else if (m === 'cave') set(f, 'cavePaused'); else if (m === 'cavePaused' || m === 'caveAsk' || m === 'caveDeal') set(f, 'cave'); break; // MOVE-7
    case 'continue': if (m === 'paused') set(f, 'play'); break;
    case 'quit': if (m === 'paused') set(f, 'quitting'); break; // MOVE-10, RUN-7
    case 'hidden': case 'blur': if (m === 'play') set(f, 'paused'); else if (m === 'cave') set(f, 'cavePaused'); break; // MOVE-2
    case 'portrait': // MOVE-1
      if (m !== 'rotate') { f.before = m; set(f, 'rotate'); }
      break;
    case 'landscape': // MOVE-1: never resumes by itself
      if (m === 'rotate') set(f, f.before === 'play' || f.before === 'paused' ? 'paused' : f.before === 'cave' ? 'cavePaused' : (f.before || 'title'));
      break;
    case 'levelUp': if (m === 'play') set(f, 'levelUp'); break; // LVL-1, MOVE-10: no ticks in the picker
    case 'picked': if (m === 'levelUp') set(f, 'play'); break;
    case 'chest': if (m === 'play') set(f, 'chest'); break; // CHEST-4, MOVE-10: no ticks in a reveal
    case 'chestClosed': if (m === 'chest') set(f, 'play'); break; // CHEST-3
    case 'treasure': if (m === 'play') set(f, 'treasure'); break; // TREA-3, MOVE-10
    case 'treasureDone': if (m === 'treasure') set(f, 'play'); break;
    case 'port': if (m === 'play') { f.list = false; set(f, 'port'); } break; // PORT-1, MOVE-10: no ticks in port
    case 'portList': if (m === 'port') f.list = true; break; // PORT-8: the quick list over the walk; it stays open under what is opened from it
    case 'portListBack': if (m === 'port') f.list = false; break;
    case 'shop': if (m === 'port') set(f, 'shop'); break; // the Shipwright
    case 'shopBack': if (m === 'shop') set(f, 'port'); break;
    case 'tavern': if (m === 'port') set(f, 'tavern'); break; // the tavern's menu
    case 'tavernCards': if (m === 'port') set(f, 'wheelPick'); break; // a Free Upgrade left waiting
    case 'tide': case 'wheel': case 'bones': case 'kegs': case 'wager': if (m === 'tavern') set(f, ev); break;
    case 'wheelCards': if (m === 'wheel' || m === 'tavern') set(f, 'wheelPick'); break; // WHL-3
    case 'wheelPicked': if (m === 'wheelPick') set(f, 'tavern'); break;
    case 'tavernBack': if (m === 'tide' || m === 'wheel' || GAMES.includes(m)) set(f, 'tavern'); break;
    case 'tavernLeave': if (m === 'tavern' || m === 'tide' || m === 'wheel' || m === 'wheelPick' || GAMES.includes(m)) set(f, 'port'); break; // TAV-10
    case 'castOff': if (m === 'port' || m === 'shop') set(f, 'play'); break; // PORT-3
    case 'runOver': if (m !== 'rotate') set(f, 'over'); else f.before = 'over'; break;
    case 'shipyard': if (m === 'title' || m === 'over' || m === 'island') { f.yardFrom = m; set(f, 'shipyard'); } break; // META-3: between runs only
    case 'shipyardBack': if (m === 'shipyard') set(f, f.yardFrom); break;
    case 'ships': if (m === 'title' || m === 'shipyard' || m === 'island') { f.shipsFrom = m; set(f, 'ships'); } break; // HULL-2: never during a run
    case 'shipsBack': if (m === 'ships') set(f, f.shipsFrom); break;
    case 'fittings': if (m === 'ships') set(f, 'fittings'); break; // FIT-3: so never during a run
    case 'hauls': if (m === 'ships') set(f, 'hauls'); break; // HAUL-1
    case 'storm': if (m === 'title') set(f, 'storm'); break; // DIAL-4: never during a run
    case 'stormBack': if (m === 'storm') set(f, 'title'); break;
    case 'captains': if (m === 'ships') set(f, 'captains'); break; // CAPN-2: never during a run
    case 'captainsBack': if (m === 'captains') set(f, 'ships'); break;
    case 'bottle': if (m === 'port') set(f, 'bottle'); break; // KEEP-1
    case 'bottleBack': if (m === 'bottle') set(f, 'port'); break;
    case 'haulsBack': if (m === 'hauls') set(f, 'ships'); break;
    case 'fittingsBack': if (m === 'fittings') set(f, 'ships'); break;
    case 'playtest': if (m === 'title') set(f, 'playtest'); break; // TEST-1: never during a run
    case 'playtestBack': if (m === 'playtest') set(f, 'title'); break;
    case 'voyage': if (m === 'title' || m === 'island') { f.home = m; set(f, 'voyage'); } break; // CPT-7
    case 'cat': if (m === 'island') set(f, 'cat'); break; // CAT-2
    case 'catBack': if (m === 'cat') set(f, 'island'); break;
    case 'combos': if (m === 'island') set(f, 'combos'); break; // ISLE-8
    case 'combosBack': if (m === 'combos') set(f, 'island'); break;
    case 'museum': if (m === 'island') set(f, 'museum'); break; // CAVE-36
    case 'museumBack': if (m === 'museum') set(f, 'island'); break;
    case 'log': if (m === 'voyage') set(f, 'log'); break; // LOG-1
    case 'logBack': if (m === 'log') set(f, 'voyage'); break;
    case 'voyageBack': if (m === 'voyage') set(f, f.home); break;
    case 'cave': if (m === 'title' || m === 'island') { f.home = m; set(f, 'caveStart'); } break; // CAVE-1: never during a run
    case 'caveBack': if (m === 'caveStart') set(f, f.home); break;
    case 'caveGo': if (m === 'caveStart' || m === 'caveOver') set(f, 'cave'); break;
    case 'caveAsk': if (m === 'cave') set(f, 'caveAsk'); break; // CAVE-12
    case 'caveDeal': if (m === 'cave') set(f, 'caveDeal'); break; // CAVE-31, CAVE-32
    case 'caveStay': if (m === 'caveAsk' || m === 'caveDeal' || m === 'cavePaused') set(f, 'cave'); break;
    case 'caveStop': if (m === 'cavePaused') set(f, f.home); break; // CAVE-23
    case 'caveEnd': if (m === 'cave' || m === 'caveAsk' || m === 'cavePaused') set(f, 'caveOver'); break;
    case 'full': if (m === 'title') set(f, 'full'); break; // FULL-3
    case 'fullBack': if (m === 'full') set(f, 'title'); break;
    case 'update': if (m === 'title') set(f, 'update'); break; // SAFE-9: a run is waiting; never during one
    case 'updateBack': if (m === 'update') set(f, 'title'); break;
    case 'account': if (m === 'title') set(f, 'account'); break; // ACCT-1
    case 'accountReturn': if (m === 'title') set(f, 'account'); else if (m === 'rotate' && (f.before || 'title') === 'title') f.before = 'account'; break; // ACCT-8: back from Google, maybe with the phone upright
    case 'accountBack': if (m === 'account') set(f, 'title'); break;
    case 'move': if (m === 'title' || m === 'full' || m === 'account') { f.moveFrom = m; set(f, 'move'); } break; // CODE-1: never during a run
    case 'backups': if (m === 'move') set(f, 'backups'); break; // SAFE-3
    case 'backupsBack': if (m === 'backups') set(f, 'move'); break;
    case 'moveBack': if (m === 'move') set(f, f.moveFrom); break;
    case 'news': if (m === 'over' || m === 'title') { f.newsFrom = m; set(f, 'news'); } break; // CAVE-20
    case 'newsBack': if (m === 'news') set(f, f.newsFrom); break;
    case 'newsGo': if (m === 'news') set(f, 'island'); break;
    case 'title': set(f, 'title'); break;
  }
  return f.mode;
}
