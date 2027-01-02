// The run's end on the browser side: bank the doubloons first (RUN-8), then
// the words on the results screen (RUN-9). Pure apart from the storage passed in,
// so Node tests it.
import { results, allRecipes } from '../engine/sim.js';
import { runXp } from '../engine/captain.js';
import { newCaptains } from '../engine/captains.js';
import { captainWords } from './captains.js';
import { stormOpen } from '../engine/tempest.js';
import { strengthName, voyageName } from '../engine/opensea.js';
import { bankRun, loadSave, dropKept } from './save.js';
import { badgeWords } from './badges.js';
import { fittedNames } from './fittings.js';

// A run started with a test option (?god=1, ?auto=1, ?leg=2 or 3, ?target=, ?weapon=, ?hull=, ?boss=, ?whirl=, ?whirlboss=, ?bounty=, ?wild=, ?fit=, ?captain=, ?keep=, ?storm=)
// or in playtest mode never banks doubloons into the family's save. ?seed and ?debug still bank.
export const isTestRun = o => !!(o.playtest || o.openSea || o.god || o.auto || (o.leg || 1) !== 1 || o.target > 0 || o.weapons || o.hull || o.bossAge != null || o.whirl != null || o.whirlBoss || o.bounty != null || o.wild != null || o.fittings || o.captain || o.keepsake || o.storm || o.port);

// ?weapon=chainShot:8 (or a list, swivelGun:3,mortar): start with these weapons at these
// levels instead of the Deck Cannons. An evolution's name (?weapon=stormParrot) starts with
// it already evolved. Unknown names, repeats (an evolution and its base weapon count as one)
// and any past the slots are left out.
export function startWeapons(text, data, slots = data.slots.weapons) {
  const out = [];
  for (const part of String(text || '').split(',')) {
    const [id, level] = part.trim().split(':');
    if (out.length >= slots) break;
    const r = allRecipes(data).find(x => x.becomes === id), has = out.flatMap(w => [w.from || w.id, w.also]);
    if (has.includes(r ? r.weapon : id) || (r && r.with && has.includes(r.with))) continue;
    if (r) { out.push({ id, from: r.weapon, ...(r.with ? { also: r.with } : {}) }); continue; }
    if (!Object.hasOwn(data.weapons, id) || !data.weapons[id].kind) continue;
    out.push({ id, level: Math.min(data.weapons.maxLevel, Math.max(1, Math.floor(Number(level)) || 1)) });
  }
  return out;
}

// `bank: false` (a test run) leaves the save as it is. `saved` is false if the
// phone couldn't keep the doubloons; `save` is always what the phone holds.
export function finishRun(sim, storage, data, { bank = true, day = '', id = '' } = {}) {
  if (sim.mode !== 'over') throw new Error('the run is not over');
  const r = results(sim);
  const before = loadSave(storage, data);
  const pay = () => bankRun(storage, data, r.doubloons, { xp: runXp(data, r).xp, win: r.win, hull: r.hull, sec: r.timeAtSeaSec, run: r, day, id });
  let b = bank ? pay() : { saved: true };
  if (bank) { dropKept(storage, data, id); if (!b.saved) b = pay(); } // MID-4: it is over; the room it took may be what the save needed
  if (b.already) return { results: { ...r, already: true }, save: b.save, banked: false, saved: true, badge: '' };
  return { results: r, save: bank && b.saved ? b.save : loadSave(storage, data), banked: bank, saved: b.saved, badge: bank && b.saved ? [badgeWords(data, before, b.save, r.hull), captainWords(data, newCaptains(data, before, b.save)), stormOpen(data, b.save) > stormOpen(data, before) ? `Storm level ${stormOpen(data, b.save)} is open!` : ''].filter(Boolean).join(' · ') : '' }; // CAPN-3
}

const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const round = v => Math.round(v).toLocaleString('en');

// The results screen's title and lines.
export function resultText(data, r, save, banked = true, saved = true) {
  const title = r.ending === 'victory' ? 'Victory!' : r.ending === 'quit' ? 'Run over' : 'Ship sunk';
  const how = r.ending === 'victory' ? `${data.boss.name} sunk${r.openSea && strengthName(data, r.strength) ? ` · ${voyageName(data, r.strength)}` : ''}` : r.openSea ? `${r.ending === 'quit' ? 'Left' : 'Sank'} after ${fmtTime(r.lastedSec)} of the ${voyageName(data, r.strength)}` : r.ending === 'quit' ? `Left on leg ${r.leg}` : `Sank on leg ${r.leg}`;
  return {
    title,
    line: `${how}${r.openSea && !r.win ? '' : ` · ${fmtTime(r.openSea ? r.lastedSec : r.timeAtSeaSec)} at sea`} · level ${r.level} · ${round(r.foesSunk)} foes sunk`,
    gold: `Gold earned at sea ${round(r.goldAtSea)} · Tavern net ${r.tavernNet >= 0 ? '+' : '−'}${round(Math.abs(r.tavernNet))}`,
    doubloons: `+${r.doubloons} doubloons${r.win ? ` (×${data.meta.winMult} for the win)` : ''}${r.bounty ? `, ${r.bounty} for the bounty` : ''} · ${r.already ? 'banked before' : !banked ? 'test run, not banked' : saved ? `${save ? save.doubloons : r.doubloons} banked` : 'not saved: this phone\'s storage is full or blocked'}`,
    seed: `Run seed ${r.seed}${data.hulls[r.hull] ? ` · ${data.hulls[r.hull].name}${r.hullLevel ? ` level ${r.hullLevel}` : ''}` : ''}${r.captain && r.captain !== Object.keys(data.captains.list)[0] ? ` · ${data.captains.list[r.captain].name}` : ''}${r.storm ? ` · Storm level ${r.storm}` : ''}${r.keepsake ? ` · keepsake: ${(data.weapons[r.keepsake] || data.crew[r.keepsake]).name}` : ''}${r.fittings.length ? ` · ${fittedNames(data, r.fittings)}` : ''}${r.guns.some(Boolean) ? ` · chosen: ${r.guns.filter(Boolean).map(id => data.weapons[id].name).join(' and ')}` : ''}`, // HULL-6, SHIP-7, FIT-3
    damage: r.damage.map(x => ({ name: x.name, total: round(x.total), perSec: x.perSec.toFixed(1) })),
  };
}
