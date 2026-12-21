// The save on the phone (META-6): doubloons and Shipyard ranks, with a version
// number, in localStorage. Nothing else is kept between runs (META-2) and there
// is no mid-run save (RUN-10). This is the only file that touches storage (a
// test checks). `storage` is passed in (localStorage in the browser, a stand-in
// in Node tests); a storage that throws (private browsing) never stops the game.

const blank = data => ({ version: data.save.version, doubloons: 0, ranks: {} });
export const emptySave = data => blank(data);

const count = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
function cleanRanks(r) {
  const out = {};
  if (r && typeof r === 'object') for (const k of Object.keys(r)) { const n = count(r[k]); if (n) out[k] = n; }
  return out;
}

// Any older save becomes the current version, keeping its doubloons and ranks
// (never wiped). Version 0 was a bare doubloon count or an object with no version.
export function migrateSave(raw, data) {
  if (typeof raw === 'number') raw = { doubloons: raw };
  if (!raw || typeof raw !== 'object') return blank(data);
  const out = { ...raw, version: Math.max(data.save.version, raw.version | 0), doubloons: count(raw.doubloons), ranks: cleanRanks(raw.ranks) };
  return out;
}

function readRaw(storage, data) {
  try { return storage ? storage.getItem(data.save.key) : null; } catch { return null; }
}

// The save as it is now; an empty one if there is none or it can't be read.
export function loadSave(storage, data) {
  const raw = readRaw(storage, data);
  if (raw == null) return blank(data);
  try { return migrateSave(JSON.parse(raw), data); } catch { return blank(data); }
}

// RUN-8, META-1: add a finished run's doubloons and write the save. A save that
// couldn't be read is kept aside under "<key>.unreadable" first, never wiped.
export function bankDoubloons(storage, data, doubloons) {
  if (!Number.isInteger(doubloons) || doubloons < 0) throw new Error('doubloons come only from a finished run');
  const raw = readRaw(storage, data);
  let unreadable = false;
  if (raw != null) { try { JSON.parse(raw); } catch { unreadable = true; } }
  const save = loadSave(storage, data);
  save.doubloons += doubloons;
  try {
    if (unreadable && storage.getItem(`${data.save.key}.unreadable`) == null) storage.setItem(`${data.save.key}.unreadable`, raw);
    storage.setItem(data.save.key, JSON.stringify(save));
  } catch { /* storage is off (private browsing): the run still shows its results */ }
  return save;
}

// The browser's storage, or null if it is switched off.
export function browserStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}
