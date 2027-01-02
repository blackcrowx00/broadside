// The save on the phone (META-6, META-7), with a version number, in localStorage:
//   { version: 3, doubloons, captainXp (once any is earned, CPT-1), ranks: { upgradeId: rank }, hulls: [hullId], hull: hullId,
//     bossWins: runs won (only once there is one, HULL-14), stormWon: the highest Storm level won at, storm: the one chosen (DIAL-2),
//     hullLevels: { hullId: [doubloons paid for each level] } (only once a level is bought, SHIP-6),
//     guns: [first, second] (only once one is chosen, META-11),
//     fittings: { paid: { partId: doubloons }, on: [partId] } (only once one is bought, FIT-8),
//     cave: { best, treasures, relics, day, trip } (only once a trip has begun, CAVE-22, CAVE-23),
//     sailed: { hullId: seconds } (once a run is banked, BDG-1),
//     skipper: captainId (once one is chosen, CAPN-2), deeds: { sunk, legs, whirls, gold, level, wins } (once a run is banked, CAPN-3),
//     log: the Captain's Log (once a run is banked, LOG-1; web/engine/logbook.js),
//     seaRuns: the Open Sea's best runs, each with its strength (once one is banked, OSEA-12), openRuns: those from before 1.4.43, which have none,
//     seaStrength: the strength last sailed there (OSEA-20),
//     bottle: { found: [itemId], paid: { itemId: doubloons }, on } (once a keepsake is stowed, KEEP-1),
//     cat: { own: [thingId], hat, bow } (only once something is bought, CAT-4),
//     isle: no longer read (1.4.14 kept a look for the start island there),
//     voyages: runs banked, for the next one's sea (SEA-1),
//     salvage: ['flag:id', 'pattern:id'] (only once one is hauled up, HAUL-2),
//     paint: { sail, trim, and `flag` and `pattern` when one is on (BDG-5) }, paid: { ranks: { upgradeId: [doubloons paid for each rank] }, hulls: { hullId: doubloons } } }
// Nothing else is kept between runs (META-2) except a cave trip, and the run in progress, which has a key of its own (save.runKey, MID-2; midrun.js).
// `runsPaid` holds the ids of the last runs paid, so that none is paid twice (MID-4).
// Versions 0 and 1 had no hulls, paint or `paid`. Keys this game doesn't know are
// kept, and so did the games before version 2: on a phone that still has one cached,
// a version 2 save keeps its hulls and paint through it (tests/unit/save.test.js). This is the only file that touches storage (a
// test checks). `storage` is passed in (localStorage in the browser, a stand-in
// in Node tests); a storage that throws (private browsing) never stops the game.

import { cleanRanks, cleanPaid, buyRank, cleanGuns, chooseGun } from '../engine/shipyard.js';
import { cleanHulls, pickedHull, buyHull, pickHull, buyLevel, cleanHullLevels } from '../engine/hulls.js';
import { cleanStorm, pickStorm } from '../engine/tempest.js';
import { cleanLog, addToLog, cleanOpenRuns, addOpenRun } from '../engine/logbook.js';
import { cleanDeeds, addDeeds, pickCaptain, cleanBottle, stow, buyKeepsake, toggleKeepsake } from '../engine/captains.js';
import { cleanCat, buyThing, wearThing } from '../engine/cat.js';
import { cleanFittings, buyFitting, toggleFitting } from '../engine/fittings.js';
import { cleanPaint, setPaint, setBadgeLook } from './looks.js';
import { addSailed, isBadgeLook, buySalvage, salvageAll } from './badges.js';
import { cleanCave, goldKept, doubloonsFor, betterDay } from '../engine/cavetrip.js';
import { cleanXp, topXp } from '../engine/captain.js';
import { toCode, fromCode } from './savecode.js';

const plain = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const blank = data => migrateSave({}, data);
export const emptySave = data => blank(data);

const count = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
const cleanCosts = o => Object.fromEntries(Object.entries(plain(o)).filter(([, v]) => Number.isSafeInteger(v) && v >= 0));
// Any older save becomes the current version. One from before the captain levels
// (save.freshFrom) starts again with its doubloons, paint and won runs (CPT-8); writeSave keeps
// the old one aside. Version 0 was a bare doubloon count or an object with no version.
const beforeLevels = (raw, data) => (raw.version | 0) < data.save.freshFrom;
export function migrateSave(raw, data) {
  if (typeof raw === 'number') raw = { doubloons: raw };
  if (!raw || typeof raw !== 'object') raw = {};
  if (beforeLevels(raw, data)) raw = { doubloons: raw.doubloons, paint: raw.paint, ...(count(raw.bossWins) ? { bossWins: count(raw.bossWins) } : {}) };
  const paid = plain(raw.paid);
  // A damaged save whose list of hulls is gone gets its bought ones back from what was paid for them.
  const hulls = cleanHulls(data, Array.isArray(raw.hulls) ? raw.hulls : Object.keys(cleanCosts(paid.hulls)));
  const { hullLevels, fittings, guns, cat, cave, deeds, bottle, log, openRuns, seaRuns, ...rest } = raw, picks = cleanGuns(data, cleanRanks(data, raw.ranks), guns), levels = cleanHullLevels(data, hullLevels), parts = cleanFittings(data, fittings);
  return {
    ...rest, ...(deeds ? { deeds: cleanDeeds(deeds) } : {}), ...(log ? { log: cleanLog(data, log) } : {}), ...(openRuns ? { openRuns: cleanOpenRuns(data, openRuns) } : {}), ...(seaRuns ? { seaRuns: cleanOpenRuns(data, seaRuns) } : {}), ...(bottle ? { bottle: cleanBottle(data, bottle) } : {}), ...(cave ? { cave: cleanCave(data, cave) } : {}), ...(cat ? { cat: cleanCat(data, cat) } : {}), ...(Object.keys(levels).length ? { hullLevels: levels } : {}), ...(Object.keys(parts.paid).length ? { fittings: parts } : {}), ...(picks.some(Boolean) ? { guns: picks } : {}), version: Math.max(data.save.version, raw.version | 0),
    doubloons: count(raw.doubloons), ranks: cleanRanks(data, raw.ranks),
    hulls, hull: pickedHull(data, { hulls, hull: raw.hull, captainXp: raw.captainXp }), paint: cleanPaint(data, raw.paint), // META-7
    paid: { ...paid, ranks: cleanPaid(data, raw), hulls: cleanCosts(paid.hulls) },
  };
}

// A save we can read: an object (not null or an array) or a bare doubloon count
// (version 0). Anything else is unreadable and is kept aside before it is replaced.
function parse(raw) {
  try {
    const v = JSON.parse(raw);
    return typeof v === 'number' || (v && typeof v === 'object' && !Array.isArray(v)) ? { ok: true, v } : { ok: false };
  } catch { return { ok: false }; }
}

// Where unreadable saves are kept: "<key>.unreadable" (oldest), then ".2", ".3" ...
export function unreadableKeys(data) {
  const n = Math.max(1, data.save.unreadableKeep | 0), base = `${data.save.key}.unreadable`;
  return Array.from({ length: n }, (_, i) => (i ? `${base}.${i + 1}` : base));
}
// Keep `raw` aside in the first free slot; when all are full, the oldest goes.
function keepAside(storage, data, raw) {
  const keys = unreadableKeys(data);
  const free = keys.findIndex(k => storage.getItem(k) == null);
  if (free >= 0) { storage.setItem(keys[free], raw); return; }
  for (let i = 0; i < keys.length - 1; i++) storage.setItem(keys[i], storage.getItem(keys[i + 1]));
  storage.setItem(keys[keys.length - 1], raw);
}

function readRaw(storage, data) {
  try { return storage ? storage.getItem(data.save.key) : null; } catch { return null; }
}

// CPT-8: is the phone's save from before the captain levels? The title says what happened to it.
export function isOldSave(storage, data) {
  const raw = readRaw(storage, data), p = raw == null ? { ok: false } : parse(raw);
  return p.ok && beforeLevels(typeof p.v === 'number' ? {} : p.v, data);
}

// The save as it is now; an empty one if there is none or it can't be read.
export function loadSave(storage, data) {
  const raw = readRaw(storage, data);
  if (raw == null) return blank(data);
  const p = parse(raw);
  return p.ok ? migrateSave(p.v, data) : blank(data);
}

// Write the save now and check it is really there. True if it is. A save that
// couldn't be read is kept aside first (keepAside), never wiped.
function writeSave(storage, data, save) {
  const text = JSON.stringify(save), raw = readRaw(storage, data);
  try {
    if (raw != null && !parse(raw).ok) keepAside(storage, data, raw);
    else if (isOldSave(storage, data) && storage.getItem(data.save.asideKey) == null) { // CPT-8: only over an old save that is really kept
      storage.setItem(data.save.asideKey, raw);
      if (storage.getItem(data.save.asideKey) !== raw) return false;
    }
    storage.setItem(data.save.key, text);
    return storage.getItem(data.save.key) === text;
  } catch { return false; } // storage is off (private browsing) or full
}

// RUN-8, META-1: add a finished run's doubloons and write the save.
// { save, saved }: `saved` is false if the phone couldn't keep it.
export function bankRun(storage, data, doubloons, { xp = 0, win = false, hull = null, sec = 0, run = null, day = '', id = '' } = {}) {
  if (!Number.isInteger(doubloons) || doubloons < 0) throw new Error('doubloons come only from a finished run');
  const save = loadSave(storage, data);
  if (isPaid(save, id)) return { save, saved: true, already: true }; // MID-4: paid before, from another window or its kept copy
  if (id) save.runsPaid = [...paidRuns(save), id].slice(-data.save.runsPaid); // in the same write as its pay: both or neither
  save.doubloons += doubloons;
  if (xp > 0) save.captainXp = cleanXp(cleanXp(save.captainXp) + xp); // CPT-1, with the doubloons in one write
  if (win) save.bossWins = count(save.bossWins) + 1; // HULL-14
  if (win && run && run.storm > cleanStorm(data, save.stormWon)) save.stormWon = run.storm; // DIAL-2
  if (hull) save.sailed = addSailed(save, hull, sec); // BDG-1
  if (run) save.voyages = count(save.voyages) + 1; // SEA-1
  if (run) { save.deeds = addDeeds(save.deeds, run); save.log = addToLog(data, save.log, run, day); if (run.openSea) bankVoyage(data, save, run, day); } // CAPN-3, LOG-1
  return { save, saved: writeSave(storage, data, save) };
}
// OSEA-12, OSEA-20: an Open Sea run's place among the best, and its strength as the one last sailed. A run that waited under an older game has none.
function bankVoyage(data, save, run, day) {
  if (!run.strength) { save.openRuns = addOpenRun(data, save.openRuns, run, day); return; }
  save.seaRuns = addOpenRun(data, save.seaRuns, run, day);
  save.seaStrength = run.strength;
}
const paidRuns = save => (Array.isArray(save.runsPaid) ? save.runsPaid.filter(x => x && typeof x === 'string') : []);
export const isPaid = (save, id) => !!id && paidRuns(save).includes(id);
export const bankDoubloons = (storage, data, doubloons) => bankRun(storage, data, doubloons).save;

// CAVE-22, CAVE-23: the trip as it stands at the start of a level, and how deep it has been.
const withRelics = (c, relics) => (relics.length ? { relics: [...new Set([...(c.relics || []), ...relics])] } : {}); // CAVE-36: kept, however the trip ends
export function keepTrip(storage, data, trip, relics = []) {
  const save = loadSave(storage, data), c = cleanCave(data, save.cave);
  save.cave = { ...c, best: Math.max(c.best, trip.deepest), ...withRelics(c, relics), trip };
  return { save, saved: writeSave(storage, data, save) };
}
// CAVE-36: a relic is written the moment it is picked up, and the kept trip remembers that its level's relic is gone.
export function keepRelic(storage, data, id) {
  const save = loadSave(storage, data), { trip, ...c } = cleanCave(data, save.cave);
  save.cave = { ...c, ...withRelics(c, [id]), ...(trip ? { trip: { ...trip, found: true } } : {}) };
  return { save, saved: writeSave(storage, data, save) };
}
// CAVE-21: a trip is over, however it went: its doubloons are banked and the kept trip goes, in one write.
export function endTrip(storage, data, { gold, treasure = false, deepest = 0, relics = [], day = '' }) {
  const save = loadSave(storage, data), { trip, ...c } = cleanCave(data, save.cave);
  save.doubloons += doubloonsFor(data, gold);
  const best = betterDay(c.day, day && deepest ? { day, deepest, gold } : null); // CAVE-38
  save.cave = { ...c, best: Math.max(c.best, deepest), treasures: c.treasures + (treasure ? 1 : 0), ...withRelics(c, relics), ...(best ? { day: best } : {}) };
  return { save, saved: writeSave(storage, data, save) };
}
// A kept trip given up for a new one.
export function dropTrip(storage, data) {
  const { trip } = cleanCave(data, loadSave(storage, data).cave);
  return trip ? endTrip(storage, data, { gold: goldKept(data, trip.gold, false), deepest: trip.deepest, day: trip.day }) : null;
}

// META-3, META-6: buy an upgrade's next rank, written at once. Returns the engine's answer plus `save`,
// the bank as the phone now holds it. If it can't be written, nothing has
// changed and the error is 'notSaved'.
export function buyInYard(storage, data, id) {
  const before = loadSave(storage, data);
  const r = buyRank(data, before, id);
  if (r.error) return { ...r, save: before };
  if (!writeSave(storage, data, r.bank)) return { error: 'notSaved', save: before };
  return { ...r, save: r.bank };
}

// HAUL rules: one Salvage Haul, or the look you name. { save, look } or { save, error }.
export function haul(storage, data, roll, want = '') {
  const before = loadSave(storage, data), r = buySalvage(data, before, roll, want);
  if (r.error) return { error: r.error, save: before };
  if (!writeSave(storage, data, r.bank)) return { error: 'notSaved', save: before };
  return { look: r.look, save: r.bank };
}
// HULL-1, HULL-2, LOOK-3, META-7: one change on the Ships screen, written at once
// like buyInYard: 'buy', 'pick' or 'level' a hull (SHIP-1), or paint the 'sail' or the 'trim'.
export function changeShips(storage, data, cmd, id) {
  const before = loadSave(storage, data);
  const r = cmd === 'buy' ? buyHull(data, before, id) : cmd === 'pick' ? pickHull(data, before, id) : cmd === 'level' ? buyLevel(data, before, id) : isBadgeLook(cmd) ? setBadgeLook(data, before, cmd, id) : setPaint(data, before, cmd, id);
  if (r.error) return { ...r, save: before };
  if (!writeSave(storage, data, r.bank)) return { error: 'notSaved', save: before };
  return { ...r, save: r.bank };
}

// META-11: choose a starting gun.
export function changeGun(storage, data, slot, id) {
  const before = loadSave(storage, data), r = chooseGun(data, before, slot, id);
  if (r.error) return { ...r, save: before };
  if (!writeSave(storage, data, r.bank)) return { error: 'notSaved', save: before };
  return { ...r, save: r.bank };
}

// FIT-1, FIT-2: one change on the Fittings screen: 'buy' a part, or 'fit' one (on, or off again).
export function changeFittings(storage, data, cmd, id) {
  const before = loadSave(storage, data), r = cmd === 'buy' ? buyFitting(data, before, id) : toggleFitting(data, before, id);
  if (r.error) return { ...r, save: before };
  if (!writeSave(storage, data, r.bank)) return { error: 'notSaved', save: before };
  return { ...r, save: r.bank };
}

// CAT-3: 'buy' something for the cat, or put it on or take it off ('wear').
export function changeCat(storage, data, cmd, id) {
  const before = loadSave(storage, data), r = (cmd === 'buy' ? buyThing : wearThing)(data, before, id);
  if (r.error) return { ...r, save: before };
  if (!writeSave(storage, data, r.bank)) return { error: 'notSaved', save: before };
  return { ...r, save: r.bank };
}

// CAPN-2, KEEP-1, KEEP-3, KEEP-4, DIAL-2: one change to the runs to come: 'pick' a captain, set the 'storm' level, or 'stow', 'buy' or 'take' a keepsake.
export function changeCaptains(storage, data, cmd, id) {
  const before = loadSave(storage, data), r = { storm: pickStorm, pick: pickCaptain, stow, buy: buyKeepsake, take: toggleKeepsake }[cmd](data, before, id);
  if (r.error) return { ...r, save: before };
  if (!writeSave(storage, data, r.bank)) return { error: 'notSaved', save: before };
  return { ...r, save: r.bank };
}

// CODE-1: this phone's progress as a code.
export const progressCode = (storage, data) => toCode(loadSave(storage, data));
// CODE-2: the save a pasted code holds, cleaned like any other, or why it can't be used. Writes nothing.
export function readProgress(data, text) {
  const r = fromCode(text, data);
  return r.error ? r : { save: migrateSave(r.raw, data) };
}
// CODE-3, CODE-4: put it in place of this phone's save, which is put aside first.
export function useProgress(storage, data, text, day = '') {
  const r = readProgress(data, text);
  return r.error ? r : bring(storage, data, r.save, day, JSON.stringify(r.save));
}
// CODE-4, SAFE-3: progress that a player brings here, by a code or "Put back". It may be somebody else's, so an account that the cloud
// has signed out here no longer counts as its owner: signing in asks (ACCT-6). One that is signed in gets it, and the record says that it
// was `brought`, counted up so that another window sees it too: what the account's next newer save takes the place of stays for good (ACCT-4).
// { save }, or { error } and nothing has changed.
function bring(storage, data, save, day, raw) {
  const was = readAccount(storage), now = was && (was.refresh ? { ...was, brought: (Number(was.brought) || 0) + 1 } : { email: was.email, refresh: '', uid: was.uid }), text = JSON.stringify(now);
  if (was) { writeAccount(storage, now); if (JSON.stringify(readAccount(storage)) !== text) return { error: 'notSaved' }; }
  const r = replaceSave(storage, data, save, { day, leaves: raw });
  if (r.error && was) writeAccount(storage, was);
  return r;
}
// `save` in place of the one here (`raw`, as it was written), which goes into the put-aside list first; the entry it came from
// (`leaves`) goes out of it last. So whatever fails, and wherever the game is closed, both are on the phone.
export function replaceSave(storage, data, save, { day = '', raw = readRaw(storage, data), good = false, leaves = null } = {}) {
  const k = data.save.putAsideKey, old = data.save.replacedKey;
  let was = null; try { was = storage.getItem(k); } catch { return { error: 'notSaved' }; }
  if ((raw == null || !parse(raw).ok || putAside(storage, data, day, raw, good)) && writeSave(storage, data, save)) { // one that can't be read is kept by writeSave
    if (leaves != null) try {
      const list = savesUnder(storage, k); if (list.some(b => b.raw === leaves && b.raw !== raw)) storage.setItem(k, JSON.stringify(list.filter(b => b.raw !== leaves)));
      if (storage.getItem(old) === leaves) storage.setItem(old, '');
    } catch { /* it is listed, though it is here */ }
    return { save };
  }
  try { if (storage.getItem(k) !== was) storage.setItem(k, was ?? ''); } catch { /* listed, though it is still here as well */ }
  return { error: 'notSaved' };
}

// SAFE-2: the first time a version of the game opens, the save goes into the backups as it is, before anything reads or
// changes it. The newest is first; if the phone is too full for all of them, the oldest go. True if one was made.
export function backUp(storage, data, version, day) {
  const raw = readRaw(storage, data), had = backupList(storage, data);
  if (raw == null || !parse(raw).ok || had.some(b => b.v === version)) return false;
  for (let list = [{ v: version, day, raw }, ...had].slice(0, data.save.backups); list.length; list.pop()) {
    try { const text = JSON.stringify(list); storage.setItem(data.save.backupsKey, text); return storage.getItem(data.save.backupsKey) === text; } catch { /* full: with one less */ }
  }
  return false;
}
function savesUnder(storage, key) {
  try {
    const list = JSON.parse(storage.getItem(key));
    return Array.isArray(list) ? list.filter(b => b && typeof b === 'object' && typeof b.raw === 'string' && parse(b.raw).ok) : [];
  } catch { return []; }
}
const backupList = (storage, data) => savesUnder(storage, data.save.backupsKey).filter(b => typeof b.v === 'string');
// SAFE-3: is a copy overtaken? Only if it can be proved, whoever's it is. First, the other save goes on from it, which the chains of run ids
// say (`runsPaid`): up to the copy's newest run they are the same, as far back as the other one remembers, and nobody has started new since.
// One run alone proves nothing, as it may have been paid into two people's progress (MID-4); the mark of a new start does. Second, it has all that the copy
// has: what it counts is as high, what it collects is there, and it is worth as much: its doubloons, and what was paid for the things it has.
// A choice (a flag, which ship) is nothing to lose, nor is a trip into a cave but for its gold. A key this game doesn't know is something to lose.
const NEW = 'new:'; // ACCT-9: the empty save of somebody new has the runs before it in its list (MID-4), and then this
const SAILED = ['voyages', 'deeds', 'log', 'openRuns', 'seaRuns', 'sailed', 'bossWins', 'stormWon']; // what only a run changes
function goesOn(data, save, was) {
  const ids = paidRuns(save), old = paidRuns(was), last = old[old.length - 1], k = old.length ? ids.lastIndexOf(last) : -1, n = k + 1;
  if (k < 0 || ids.slice(n).some(x => x.startsWith(NEW)) || n > old.length || ids.slice(0, n).some((x, i) => x !== old[old.length - n + i])) return false;
  if (n < old.length && ids.length < data.save.runsPaidLeast) return false; // it remembers all its runs, and the copy has others
  return n > 1 || last.startsWith(NEW) || (ids.length === 1 && old.length === 1 && SAILED.every(x => mark(save[x] ?? null) === mark(was[x] ?? null))); // one run in all, and none since
}
const CHOICES = new Set(['version', 'hull', 'guns', 'storm', 'seaStrength', 'skipper', 'isle', 'paint', 'runsPaid', 'fittings.on', 'bottle.on', 'cat.hat', 'cat.bow', 'cave.day', 'cave.trip']);
const atLeast = (x, was, at = '') => CHOICES.has(at) || (typeof was === 'number' ? (Number(x) || 0) >= was
  : Array.isArray(was) ? Array.isArray(x) && (was.every(v => typeof v === 'string') ? was.every(v => x.includes(v)) : x.length >= was.length)
    : was && typeof was === 'object' ? Object.keys(was).every(k => atLeast(plain(x)[k], was[k], at ? `${at}.${k}` : k)) : x === was);
const sum = v => (typeof v === 'number' ? v : v && typeof v === 'object' ? Object.values(v).reduce((n, x) => n + sum(x), 0) : 0);
const worth = (data, s) => s.doubloons + doubloonsFor(data, count(plain(plain(s.cave).trip).gold)) + sum([s.paid, s.hullLevels, plain(s.fittings).paid, plain(s.bottle).paid])
  + sum((plain(s.cat).own || []).map(id => plain(data.cat.things[id]).price)) + (Array.isArray(s.salvage) ? s.salvage.length : 0) * Math.min(data.badges.haulCost, data.badges.haulPick);
function holds(data, x, was) {
  const [a, b] = [x, was].map(v => { const s = migrateSave(v, data); return { ...s, doubloons: worth(data, s) }; });
  return atLeast(a, b);
}
// SAFE-3: the put-aside list: the saves (as they were written) that another took the place of, { day, raw }, the newest first. One more
// goes in, and in the same write those go out that it has overtaken: they live on in it. Nothing else ever takes one out but "Put back".
// `good`: it stays whatever comes (ACCT-4). False if there is no room; then the list is as it was.
export function putAside(storage, data, day, raw, good = false) {
  const k = data.save.putAsideKey, v = parse(raw).v, at = mark(v), list = [];
  for (const b of savesUnder(storage, k)) {
    const was = parse(b.raw).v;
    if (b.raw === raw || mark(was) === at) good = good || !!b.good;
    else if (b.good || !goesOn(data, v, was) || !holds(data, v, was)) list.push(b);
  }
  try { const text = JSON.stringify([{ day, raw, ...(good ? { good } : {}) }, ...list]); storage.setItem(k, text); return storage.getItem(k) === text; } catch { return false; }
}
// ACCT-9: an empty save in place of the one here, which is put aside as `raw`. { save }, or { error } and nothing has changed.
// The ids of the runs that are paid stay, so that one which is still open in another window isn't paid into the empty save (MID-4), and
// a mark of its own after them says that what comes now doesn't go on from them (SAFE-3).
export function beginAnew(storage, data, day, raw) {
  return replaceSave(storage, data, { ...blank(data), runsPaid: [...paidRuns(plain(parse(raw).v)), NEW + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)].slice(-data.save.runsPaid) }, { day, raw });
}
// A copy in memory of what the phone holds under these keys, to try something out on.
export function inMemory(storage, keys) {
  const m = new Map(); for (const k of keys) try { const v = storage.getItem(k); if (v != null) m.set(k, v); } catch { /* storage is off */ }
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); } };
}
// SAFE-3: what can be put back: { v, day, raw, save }: the put-aside list (`v` is ''), the one save that the games before 1.4.40 kept in a
// place of its own (`v` and `day` are ''; nothing is written there any more), and the backups.
export function earlierSaves(storage, data) {
  let old = null; try { old = storage.getItem(data.save.replacedKey); } catch { /* storage is off */ }
  const aside = savesUnder(storage, data.save.putAsideKey).map(b => ({ ...b, v: '' }));
  return [...aside, ...(old != null && parse(old).ok && !aside.some(b => b.raw === old) ? [{ v: '', day: '', raw: old }] : []), ...backupList(storage, data)].map(b => ({ ...b, day: typeof b.day === 'string' ? b.day : '', save: migrateSave(parse(b.raw).v, data) }));
}
// Put one back: a swap. What is here goes into the list, so this can be undone, and what is put back leaves it (a backup stays).
export const putBack = (storage, data, b, day = '') => bring(storage, data, b.save, day, b.raw);

// ACCT rules: the save as it is written here, and the account this phone is signed in to, { uid, email, refresh, google, last, time, sent, own, whose, brought }
// or null, under its own key: it is no part of the save, so it never moves with a code and is in no backup.
export function rawSave(storage, data) { const p = parse(readRaw(storage, data)); return p.ok ? p.v : null; }
export const saveText = readRaw; // the same, as text
// What a save holds, whatever the order it was written in: two that say the same are the same.
const sorted = v => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v);
export function mark(save) {
  const text = JSON.stringify(sorted(save));
  let a = 0x811c9dc5, b = 5381;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; }
  return `${(a >>> 0).toString(16)}.${(b >>> 0).toString(16)}.${text.length}`;
}
const ACCOUNT_KEY = 'broadside.account';
export function readAccount(storage) {
  try { const v = JSON.parse(storage.getItem(ACCOUNT_KEY)); return v && typeof v.email === 'string' && (!v.refresh || (typeof v.refresh === 'string' && typeof v.uid === 'string')) ? v : null; } catch { return null; }
}
export function writeAccount(storage, me) { try { storage.setItem(ACCOUNT_KEY, me ? JSON.stringify(me) : ''); } catch { /* storage is off or full: signed in until the game is closed */ } }
// ACCT-9: which account signed out here last, and the mark of the progress it left: { uid, at, brought }.
const LEFT_KEY = 'broadside.left';
export function readLeft(storage) { try { return JSON.parse(storage.getItem(LEFT_KEY)) || {}; } catch { return {}; } }
export function writeLeft(storage, left) { try { storage.setItem(LEFT_KEY, JSON.stringify(left)); } catch { /* storage is off or full: it may be asked once more */ } }
// ACCT-8: the trip to Google that is under way, { why, session, state, at } or null.
const TRIP_KEY = 'broadside.google';
export function readTrip(storage) { try { const v = JSON.parse(storage.getItem(TRIP_KEY)); return v && typeof v === 'object' ? v : null; } catch { return null; } }
export function writeTrip(storage, trip) { try { const text = trip ? JSON.stringify(trip) : ''; storage.setItem(TRIP_KEY, text); return storage.getItem(TRIP_KEY) === text; } catch { return false; } }

// MID-2: the run in progress, under its own key, so it never moves with the progress (CODE-1). An empty text is none.
export function readKept(storage, data) {
  let text = null;
  try { text = storage ? storage.getItem(data.save.runKey) : null; } catch { return null; }
  if (!text) return null;
  try { return JSON.parse(text); } catch { return false; } // damaged
}
export function writeKept(storage, data, kept) {
  try { const text = JSON.stringify(kept); storage.setItem(data.save.runKey, text); return storage.getItem(data.save.runKey) === text; } catch { return false; } // storage is off or full
}
// With an `id`, only that run goes: another one that is waiting stays.
export function dropKept(storage, data, id = '') { const k = id ? readKept(storage, data) : null; if (k && k.id && k.id !== id) return; try { if (storage.getItem(data.save.runKey)) storage.setItem(data.save.runKey, ''); } catch { /* storage is off */ } }

// TEST-4: the storage the game uses, which playtest mode can swap for a copy in memory. While the copy is
// in use nothing at all is written to the phone, and it is gone when the mode is off or the game is closed.
export function playtestStorage(real, data) {
  let copy = null;
  return {
    getItem: k => (copy ? copy.get(k) ?? null : real.getItem(k)),
    setItem: (k, v) => { if (copy) copy.set(k, String(v)); else real.setItem(k, v); },
    // A fresh copy of the real save, with playtest.doubloons in it if `rich` (TEST-3) and at the top level if `open` (TEST-7).
    useCopy(rich, open) {
      const s = loadSave(real, data);
      if (rich) s.doubloons = Math.max(s.doubloons, data.playtest.doubloons);
      if (rich || open) s.bossWins = Math.max(1, count(s.bossWins)); // HULL-14
      if (rich || open) s.salvage = salvageAll(data); // HAUL-2
      if (rich || open) s.sailed = Object.fromEntries(Object.keys(data.hulls).map(id => [id, data.badges.sailMinutes[id] * 60])); // BDG-3: every look can be tried
      if (open) s.cave = { ...cleanCave(data, s.cave), best: data.cave.levels }; // CAVE-22: start anywhere
      if (open) s.captainXp = Math.max(cleanXp(s.captainXp), topXp(data));
      copy = new Map([[data.save.key, JSON.stringify(s)]]);
    },
    useReal() { copy = null; },
  };
}

// The browser's storage, or null if it is switched off.
// SND-3: what is on, for this phone only: a key of its own, so it never moves with the progress (CODE-1) and playtest
// mode's copy (TEST-4) doesn't touch it. Both are on until switched off.
export function loadSoundPrefs(storage, data) {
  let v = null;
  try { v = JSON.parse(storage.getItem(data.sound.key)); } catch { /* none, or no storage */ }
  return { fx: plain(v).fx !== false, music: plain(v).music !== false };
}
export function saveSoundPrefs(storage, data, prefs) {
  try { storage.setItem(data.sound.key, JSON.stringify({ fx: !!prefs.fx, music: !!prefs.music })); } catch { /* storage is off or full */ }
}
export function browserStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

// CAVE-20: has this phone shown the card that says the caves are open? `mark` says that it does now, and the answer is whether that was kept. Storage that can't be read: yes, so it never comes.
const CARD_KEY = 'broadside.cavesCard';
export function cavesCard(storage, mark = false) {
  try { if (mark) storage.setItem(CARD_KEY, '1'); } catch { return false; } // full, or shut for writing
  try { return !!storage.getItem(CARD_KEY); } catch { return true; }
}
