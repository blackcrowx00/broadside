// The run's end on the browser side: bank the doubloons first (RUN-8), then
// the words on the results screen (RUN-9). Pure apart from the storage passed in,
// so Node tests it.
import { results } from '../engine/sim.js';
import { bankDoubloons, loadSave } from './save.js';

// A run started with a test option (?god=1, ?auto=1, ?leg=2 or 3, ?target=)
// never banks doubloons into the family's save. ?seed and ?debug still bank.
export const isTestRun = o => !!(o.god || o.auto || (o.leg || 1) !== 1 || o.target > 0);

// `bank: false` (a test run) leaves the save as it is.
export function finishRun(sim, storage, data, { bank = true } = {}) {
  if (sim.mode !== 'over') throw new Error('the run is not over');
  const r = results(sim);
  const save = bank ? bankDoubloons(storage, data, r.doubloons) : loadSave(storage, data);
  return { results: r, save, banked: bank };
}

const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const round = v => Math.round(v).toLocaleString('en');

// The results screen's title and lines.
export function resultText(data, r, save, banked = true) {
  const title = r.ending === 'victory' ? 'Victory!' : r.ending === 'quit' ? 'Run over' : 'Ship sunk';
  const how = r.ending === 'victory' ? `${data.boss.name} sunk` : r.ending === 'quit' ? `Left on leg ${r.leg}` : `Sank on leg ${r.leg}`;
  return {
    title,
    line: `${how} · ${fmtTime(r.timeAtSeaSec)} at sea · level ${r.level} · ${round(r.foesSunk)} foes sunk`,
    gold: `Gold earned at sea ${round(r.goldAtSea)} · Tavern net ${r.tavernNet >= 0 ? '+' : '−'}${round(Math.abs(r.tavernNet))}`,
    doubloons: `+${r.doubloons} doubloons${r.win ? ` (×${data.meta.winMult} for the win)` : ''} · ${banked ? `${save ? save.doubloons : r.doubloons} banked` : 'test run, not banked'}`,
    seed: `Run seed ${r.seed}`,
    damage: r.damage.map(x => ({ name: x.name, total: round(x.total), perSec: x.perSec.toFixed(1) })),
  };
}
