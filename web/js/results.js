// The run's end on the browser side: bank the doubloons first (RUN-8), then
// the words on the results screen (RUN-9). Pure apart from the storage passed in,
// so Node tests it.
import { results } from '../engine/sim.js';
import { bankDoubloons } from './save.js';

export function finishRun(sim, storage, data) {
  if (sim.mode !== 'over') throw new Error('the run is not over');
  const r = results(sim);
  const save = bankDoubloons(storage, data, r.doubloons);
  return { results: r, save };
}

const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const round = v => Math.round(v).toLocaleString('en');

// The results screen's title and lines.
export function resultText(data, r, save) {
  const title = r.ending === 'victory' ? 'Victory!' : r.ending === 'quit' ? 'Run over' : 'Ship sunk';
  const how = r.ending === 'victory' ? `${data.boss.name} sunk` : r.ending === 'quit' ? `Left on leg ${r.leg}` : `Sank on leg ${r.leg}`;
  return {
    title,
    line: `${how} · ${fmtTime(r.timeAtSeaSec)} at sea · level ${r.level} · ${round(r.foesSunk)} foes sunk`,
    gold: `Gold earned at sea ${round(r.goldAtSea)} · Tavern net ${r.tavernNet >= 0 ? '+' : '−'}${round(Math.abs(r.tavernNet))}`,
    doubloons: `+${r.doubloons} doubloons${r.win ? ` (×${data.meta.winMult} for the win)` : ''} · ${save ? save.doubloons : r.doubloons} banked`,
    seed: `Run seed ${r.seed}`,
    damage: r.damage.map(x => ({ name: x.name, total: round(x.total), perSec: x.perSec.toFixed(1) })),
  };
}
