// Keeping this phone's progress and the account's in step (ACCT rules). No screen and no network of its own: the calls
// come in as `cloud` (cloud.js), so Node tests all of it. The phone's save always comes first; play never waits.
import { loadSave, emptySave, readProgress, progressCode, useProgress, rawSave, setAside, readAccount, writeAccount } from './save.js';

// What a save holds, whatever the order it was written in: two that say the same are the same.
const sorted = v => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v);
export function mark(save) {
  const text = JSON.stringify(sorted(save));
  let a = 0x811c9dc5, b = 5381;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; }
  return `${(a >>> 0).toString(16)}.${(b >>> 0).toString(16)}.${text.length}`;
}

// ACCT-4: what to do. `there`: the account holds a save; `same`: it says what this phone's says; `moved` and `movedThere`:
// which of them changed since they last agreed (both, if they never did); `fresh`: nothing has been earned here yet.
export const decide = ({ there, same, moved, movedThere, fresh }) => (!there ? 'send' : same ? 'same' : fresh || !moved ? 'take' : movedThere ? 'ask' : 'send');

// `canTake()`: may the progress here be replaced now (on the title, no run)? `onSave(save)`: it was. `onChange()`: something to show.
export function createAccount({ data, storage, cloud, version, today, isOff, canTake, onSave, onChange, now = Date.now, wait = (f, ms) => setTimeout(f, ms) }) {
  let me = readAccount(storage), token = '', until = 0, busy = null, again = false, timer = null, state = !me ? 'out' : me.refresh ? 'waiting' : 'expired', other = null;
  const show = (s, o = null) => { state = s; other = o; onChange(); };
  const keep = more => { Object.assign(me, more); writeAccount(storage, me); };
  const on = () => !!(me && me.refresh);
  const forget = why => { me = why === 'expired' && me ? { ...me, refresh: '' } : null; token = ''; other = null; writeAccount(storage, me); show(why); }; // an expired one is remembered, so the title goes on saying so
  const stored = () => mark(rawSave(storage, data)); // as it was written, so that an update of the game alone changes nothing
  const enter = s => { me = { last: '', time: '', sent: '', ...(me && me.uid === s.uid ? me : {}), uid: s.uid, email: s.email, refresh: s.refresh }; token = s.token; until = s.until; writeAccount(storage, me); };
  const fresh = save => mark({ ...save, runsPaid: undefined }) === mark({ ...emptySave(data), runsPaid: undefined });

  async function ready(who) { // a token that still works, or an error
    if (token && now() < until) return {};
    const r = await cloud.renew(who.refresh, now());
    if (r.error || me !== who) return r.error ? r : { error: 'gone' };
    token = r.token; until = r.until; me.refresh = r.refresh || me.refresh; writeAccount(storage, me);
    return {};
  }
  // `choice`: 'here' or 'there', the player's answer to 'ask' for the save seen then (`other.time`).
  async function once(choice) {
    const who = me, seen = other;
    if (!on() || isOff()) return;
    const t = await ready(who); if (t.error) return t.error;
    let got = await cloud.getSave(who.uid, token);
    if (got.error) return got.error;
    if (me !== who || isOff()) return 'gone';
    let there = null;
    if (!got.none) {
      const r = readProgress(data, got.code);
      if (r.error === 'newer') return 'newer';
      there = r.save || null; // one that can't be read is worth nothing: it is written over
    }
    const save = loadSave(storage, data), here = mark(save), theirs = there ? mark(there) : '';
    const at = stored();
    let what = decide({ there: !!there, same: here === theirs, moved: at !== who.last, movedThere: got.time !== who.time && theirs !== who.sent, fresh: fresh(save) });
    if (what === 'ask' && choice && seen && seen.time === got.time) what = choice === 'here' ? 'send' : 'take';
    if (what === 'ask') { show('ask', { save: there, day: got.day, time: got.time }); return; }
    if (what === 'take') {
      if (!canTake()) return 'later';
      const r = useProgress(storage, data, got.code); // what was here is kept aside (CODE-4)
      if (r.error) return 'phoneFull';
      keep({ last: stored(), time: got.time, sent: '' }); show('took'); onSave(loadSave(storage, data)); return;
    }
    let time = got.time;
    if (what === 'send') {
      if (choice === 'here' && there) setAside(storage, data, there); // it can still be put back (SAFE-3)
      keep({ sent: here }); // so that one which arrives without an answer is known as ours
      const r = await cloud.putSave(who.uid, token, { code: progressCode(storage, data), day: today(), game: version }, got.none ? '' : got.time);
      if (me !== who) return 'gone';
      if (r.error === 'changed') { again = true; return; } // another phone was first: look again
      if (r.error) return r.error;
      time = r.time;
    }
    keep({ last: at, time, sent: '' }); show('ok');
    if (stored() !== at) again = true; // it moved on meanwhile
  }
  function sync(choice) {
    if (!on() || isOff()) return Promise.resolve();
    if (busy) { again = true; return busy; }
    busy = (async () => {
      for (let k = 0, pick = choice; k < 4; k++, pick = undefined) {
        again = false;
        const e = await once(pick);
        if (e === 'signedOut') { token = ''; if (k) forget('expired'); else { again = true; continue; } }
        else if (e && e !== 'gone') show(e);
        if (!again || !on()) break;
      }
    })().catch(() => { if (me) show('server'); }).finally(() => { busy = null; });
    return busy;
  }
  // Signed in or signed up: anything the last account left behind goes first.
  async function come(way, email, password) {
    if (busy) await busy;
    const s = await cloud[way](email, password, now());
    if (s.error) return s;
    other = null; enter(s); show('waiting'); await sync();
    return {};
  }
  return {
    view: () => ({ state, email: me ? me.email : '', other }),
    sync,
    // ACCT-3: something may have changed: send it soon, all of a moment's changes together.
    changed() {
      if (!on() || isOff() || timer || state === 'ask' || (state !== 'later' && stored() === me.last)) return;
      timer = wait(() => { timer = null; sync(); }, data.account.sendAfterSec * 1000);
    },
    choose: which => sync(which),
    signIn: (e, p) => come('signIn', e, p), signUp: (e, p) => come('signUp', e, p), reset: e => cloud.sendReset(e),
    signOut() { forget('out'); },
    // ACCT-6: the password again, then the save, then the account itself. The phone's progress stays.
    async remove(password) {
      if (!on()) return { error: 'signedOut' };
      if (busy) await busy;
      const who = me, s = await cloud.signIn(who.email, password, now()); if (s.error) return s;
      busy = (async () => { const d = await cloud.deleteSave(s.uid, s.token); return d.error ? d : cloud.deleteUser(s.token); })();
      const r = await busy.finally(() => { busy = null; });
      if (r.error) return r;
      forget('out'); return {};
    },
  };
}
