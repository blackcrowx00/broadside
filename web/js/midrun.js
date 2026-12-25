// A run put away on the phone (MID rules): when one is kept, what is offered, and how it ends. Pure apart from the
// storage passed in; the run's own packing is web/engine/runsave.js, and save.js does the reading and writing.
import { results, running } from '../engine/sim.js';
import { packRun, unpackRun } from '../engine/runsave.js';
import { runXp } from '../engine/captain.js';
import { bankRun, readKept, writeKept, dropKept } from './save.js';

const obj = v => v && typeof v === 'object' && !Array.isArray(v);
// MID-2: write the run as it stands, with what it would bank if it ended here (MID-4). False if the phone couldn't.
export function keepRun(storage, data, sim, { version, day = '' }) {
  if (!running(sim)) return false;
  return writeKept(storage, data, { version, day, end: { ...results(sim), ending: 'quit' }, run: packRun(sim) });
}
// The kept run, or null: { end, day, fits }. One that can't be read is dropped. `fits`: the game hasn't been updated since (MID-5).
export function keptRun(storage, data, version) {
  const k = readKept(storage, data);
  if (k == null) return null;
  if (!obj(k) || !obj(k.end) || !obj(k.run) || !Array.isArray(k.run.list) || !Number.isSafeInteger(k.end.doubloons) || k.end.doubloons < 0) { dropKept(storage, data); return null; }
  return { end: k.end, day: typeof k.day === 'string' ? k.day : '', fits: k.version === version, run: k.run };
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
export function endKept(storage, data, version) {
  const k = keptRun(storage, data, version);
  if (!k) return null;
  dropKept(storage, data); // first, so that it can never be banked twice
  try { return { ...bankRun(storage, data, k.end.doubloons, { xp: runXp(data, k.end).xp, hull: k.end.hull, sec: k.end.timeAtSeaSec, run: k.end, day: k.day }), doubloons: k.end.doubloons }; } catch { return null; }
}
const time = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const keptWords = (data, e) => [`Leg ${e.leg}`, `level ${e.level}`, `${time(e.timeAtSeaSec)} at sea`, (data.hulls[e.hull] || {}).name, e.storm ? `Storm ${e.storm}` : ''].filter(Boolean).join(' · ');
export const endedWords = n => `The game was updated, so your run in progress was ended. It banked ${n} doubloons.`;
// Where a run taken up again opens (MID-3), as the flow's events after 'start': the pause menu at sea, or the port,
// with a game of the tavern that is still going, or its cards. The pickers and reveals open by themselves.
export function opensAt(s) {
  if (s.mode === 'sea') return ['pauseButton'];
  if (s.mode !== 'port') return [];
  const t = s.tavern || {}, game = t.bones ? 'bones' : t.kegs ? 'kegs' : t.high ? 'tide' : '';
  return t.picker ? ['port', 'tavernCards'] : game ? ['port', 'tavern', game] : ['port'];
}
