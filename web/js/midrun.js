// A run put away on the phone (MID rules): when one is kept, what is offered, and how it ends. Pure apart from the
// storage passed in; the run's own packing is web/engine/runsave.js, and save.js does the reading and writing.
import { results, running } from '../engine/sim.js';
import { packRun, unpackRun } from '../engine/runsave.js';
import { runXp } from '../engine/captain.js';
import { voyageName } from '../engine/opensea.js';
import { bankRun, loadSave, isPaid, readKept, writeKept, dropKept, inMemory, saveText, beginAnew } from './save.js';

const obj = v => v && typeof v === 'object' && !Array.isArray(v);
// MID-2: write the run as it stands, with what it would bank if it ended here (MID-4). `id` is the run's own,
// given when it set sail. False if the phone couldn't, or if the run is over or was paid already.
export function keepRun(storage, data, sim, { id, version, day = '' }) {
  if (!running(sim) || !id || isPaid(loadSave(storage, data), id)) return false;
  try { return writeKept(storage, data, { id, version, day, end: { ...results(sim), ending: 'quit' }, run: packRun(sim) }); } catch { return false; }
}
// The kept run, or null: { id, end, day, fits }. One that can't be read, or was paid already, is dropped. `fits`: the game hasn't been updated since (MID-5).
export function keptRun(storage, data, version) {
  const k = readKept(storage, data);
  if (k == null) return null;
  if (!obj(k) || typeof k.id !== 'string' || !k.id || isPaid(loadSave(storage, data), k.id) || !obj(k.end) || !obj(k.run) || !Array.isArray(k.run.list) || !Number.isSafeInteger(k.end.doubloons) || k.end.doubloons < 0) { dropKept(storage, data); return null; }
  return { id: k.id, end: k.end, day: typeof k.day === 'string' ? k.day : '', fits: k.version === version, run: k.run };
}
// MID-3: the run itself, or null (and dropped) if it is damaged.
export function takeUp(storage, data, version) {
  const k = keptRun(storage, data, version);
  if (!k || !k.fits) return null;
  try { const s = unpackRun(data, k.run); if (running(s)) return s; } catch { /* damaged */ }
  dropKept(storage, data);
  return null;
}
// MID-4: end the kept run as if it had been quit: banked once, then gone. { save, saved, doubloons } or null.
// If the phone can't keep the pay (`saved` false), the run goes on waiting.
export function endKept(storage, data, version) {
  const k = keptRun(storage, data, version);
  if (!k) return null;
  const pay = () => { const b = bankRun(storage, data, k.end.doubloons, { xp: runXp(data, k.end).xp, hull: k.end.hull, sec: k.end.timeAtSeaSec, run: k.end, day: k.day, id: k.id }); return { save: b.saved ? b.save : loadSave(storage, data), saved: b.saved, doubloons: k.end.doubloons }; };
  try {
    let b = pay(); // the save remembers that it paid this run, so it can never be banked twice
    if (b.saved) { dropKept(storage, data, k.id); return b; }
    const text = readKept(storage, data);
    dropKept(storage, data); b = pay(); // the room it took may be what the save needed
    if (!b.saved) writeKept(storage, data, text);
    return b;
  } catch { dropKept(storage, data); return null; }
}
// ACCT-9: would ending the kept run bring anything?
export function runPays(storage, data, version) { const k = keptRun(storage, data, version); return !!k && (k.end.doubloons > 0 || runXp(data, k.end).xp > 0); }
// ACCT-9: somebody new begins on this phone. A run that is waiting belongs to the progress here: it is ended and paid into that
// one first, on a copy in memory, and it goes only once both saves are on the phone. { save }, or { error } and nothing has changed.
export function startNew(storage, data, version, day) {
  const copy = inMemory(storage, [data.save.key, data.save.runKey]); endKept(copy, data, version);
  const r = beginAnew(storage, data, day, saveText(copy, data)); if (r.save) dropKept(storage, data);
  return r;
}
const time = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const keptWords = (data, e) => [e.openSea ? voyageName(data, e.strength) : `Leg ${e.leg}`, `level ${e.level}`, `${time(e.openSea ? e.lastedSec : e.timeAtSeaSec)} at sea`, (data.hulls[e.hull] || {}).name, e.storm ? `Storm ${e.storm}` : ''].filter(Boolean).join(' · ');
export const endedWords = (n, saved = true) => `The game was updated, so your run in progress ${saved ? `was ended. It banked ${n} doubloons.` : `can't go on. Its ${n} doubloons couldn't be banked: ${NO_ROOM} It is still waiting.`}`;
export const NO_ROOM = 'this phone\'s storage is full or blocked.';
// Where a run taken up again opens (MID-3), as the flow's events after 'start': the pause menu at sea, or the port,
// with a game of the tavern that is still going, or its cards. The pickers and reveals open by themselves.
export function opensAt(s) {
  if (s.mode === 'sea') return ['pauseButton'];
  if (s.mode !== 'port') return [];
  const t = s.tavern || {}, game = t.bones ? 'bones' : t.kegs ? 'kegs' : t.high ? 'tide' : '';
  return t.picker ? ['port', 'tavernCards'] : game ? ['port', 'tavern', game] : ['port'];
}
