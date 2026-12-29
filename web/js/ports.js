// What the port's screen shows and fetches, kept apart from the drawing (port-ui.js) so that Node tests it.
import { portAt } from '../engine/ports.js';
import { runSec } from '../engine/rarity.js';
import { createRetry } from './retry.js';

// PORT-9: the port whose pictures to have ready now, or '': where the run is, or is about to be. `forced`: ?port= (a test run).
export const portAhead = (data, s, forced = '') => (s.mode === 'port' || (s.mode !== 'over' && (s.openSea ? s.market && s.market.state === 'here' : s.phase === 'storm')) ? forced || portAt(data, s.seed, s.leg) : '');

// PORT-10: the words on the port's card and on the walk. `paid`: what leaving the tavern paid (tavern-ui.js).
const clock = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
export function portLines(data, s, paid) {
  const p = s.ship;
  return {
    title: s.openSea ? data.openSea.market.name : `In port after leg ${s.leg}`,
    repaired: `${s.openSea ? 'The market\'s crew' : 'The dockhands'} patched the hull (+${Math.round(s.portRepaired || 0)}).`,
    has: `Hull ${Math.round(p.hull)}/${Math.round(p.maxHull)} · ${p.gold} gold`,
    next: s.openSea ? `${clock(Math.floor(runSec(s)))} at sea. Everything waits while you are here.` : `Next: leg ${s.leg + 1}${s.leg + 1 === data.run.legs ? `, where ${data.boss.name} waits` : ''}.`,
    paid,
  };
}

// Pictures fetched when they are first asked for, one set at a time: get(id) is the set, or null until all of it is in.
// One that fails is asked for again after `first` seconds, then twice as long each time (ISLE-9, PORT-9). `now`: seconds.
export function createPictures({ first, most, now, load }) {
  const sets = {}, missed = new Set(), tries = createRetry(first, most);
  return {
    get(id) {
      if (!sets[id]) {
        if (!tries.may(id, now())) return null;
        for (const old in sets) delete sets[old];
        const p = sets[id] = { pics: null };
        load(id).then(pics => { p.pics = pics; }, () => { missed.add(id); if (sets[id] === p) delete sets[id]; tries.failed(id, now()); });
      }
      return sets[id].pics;
    },
    failed: id => missed.has(id), // at least once
    get held() { return Object.keys(sets); },
  };
}
