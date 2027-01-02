// Keeping this phone's progress and the account's in step (ACCT rules). No screen and no network of its own: the calls
// come in as `cloud` (cloud.js), so Node tests all of it. The phone's save always comes first; play never waits.
import { isNewer } from './hold.js';
import { mark, loadSave, emptySave, readProgress, progressCode, replaceSave, rawSave, putAside, readAccount, writeAccount, readLeft, writeLeft } from './save.js';
import { runPays, startNew } from './midrun.js';

export { mark };
// ACCT-4: what to do. `there`: the account holds a save; `same`: it says what this phone's says; `moved` and `movedThere`:
// which of them changed since they last agreed (both, if they never did); `fresh`: nothing has been earned here yet.
// ACCT-9: with no save in the account, `own` says that the progress here is this account's, and `run` that one is waiting here that would pay.
export const decide = ({ there, same, moved, movedThere, fresh, own, run }) => (!there ? (own || (fresh && !run) ? 'send' : 'whose') : same ? 'same' : fresh || !moved ? 'take' : movedThere ? 'ask' : 'send');

// `canTake()`: may the progress here be replaced now (anywhere but in a cave; a run at sea banks onto whatever save is there)? `onSave(save)`: it was.
// `onNew(save)`: somebody started new, and no run is waiting any more (ACCT-9). `onChange()`: something to show.
export function createAccount({ data, storage, cloud, version, today, isOff, canTake, onSave, onNew, onChange, now = Date.now, wait = (f, ms) => setTimeout(f, ms) }) {
  let me = readAccount(storage), token = '', until = 0, busy = null, again = false, timer = null, fails = 0, notBefore = 0, failedAt = '', state = known(), other = null;
  function known() { return !me ? 'out' : !me.refresh ? 'expired' : me.whose ? 'whose' : 'waiting'; } // where it stands before the cloud is asked. ACCT-9: an open question is open at once
  const show = (s, o = null) => { state = s; other = o; onChange(); };
  let wrote = JSON.stringify(readAccount(storage)); const write = () => { writeAccount(storage, me); wrote = JSON.stringify(readAccount(storage)); };
  // ACCT-3: has another window of the game changed who is signed in on this phone, or what they agreed on? A phone that couldn't write its
  // record hasn't: `wrote` is what was there to read. `gone`: whatever this call was for is no longer this window's to do.
  const moved = () => JSON.stringify(readAccount(storage)) !== wrote, gone = who => me !== who || isOff() || moved();
  const keep = more => { Object.assign(me, more); write(); };
  const on = () => !!(me && me.refresh);
  // ACCT-3: after an error nothing is tried again by itself for the same save. A new change, the internet coming back, the
  // game coming to the front or the player's own tap does, and while the cloud itself fails they wait longer each time.
  const failed = e => {
    failedAt = stored(); fails++;
    const A = data.account; notBefore = e === 'offline' ? 0 : now() + 1000 * (e === 'full' ? A.fullWaitSec : Math.min(A.retryMostSec, A.retrySec * 2 ** (fails - 1)));
    show(me && me.whose ? 'whose' : e); // ACCT-9: the question and its answers need no internet
  };
  const forget = why => { me = why === 'expired' && me ? { ...me, refresh: '' } : null; token = ''; other = null; write(); show(why); }; // an expired one is remembered, so the title goes on saying so
  const stored = () => mark(rawSave(storage, data)); // as it was written, so that an update of the game alone changes nothing
  const fresh = save => mark({ ...save, runsPaid: undefined, isle: undefined }) === mark({ ...emptySave(data), runsPaid: undefined, isle: undefined }); // 1.4.14 kept a look for the island there, which isn't progress

  const clean = () => fresh(loadSave(storage, data)) && !runPays(storage, data, version);
  // ACCT-9: is what was earned on this phone this account's own? It is once they have agreed, or the player has said so (`own`), and
  // if nothing was earned here when it came, or nothing since it left.
  const owns = a => !!(a.own || a.time || a.sent);
  const enter = s => {
    const kept = readAccount(storage), old = kept && kept.uid === s.uid ? kept : {}, left = readLeft(storage); // as the phone has it: "Put back" may have changed it (ACCT-6)
    const mine = left.uid === s.uid && left.at === stored(), none = clean(); // none: nothing has been earned here
    // `brought` (ACCT-4): what is here came from elsewhere than this account, as far as the phone knows.
    me = { last: '', time: '', sent: '', brought: !none && (!mine || !!left.brought), ...old, own: owns(old) || none || mine, uid: s.uid, email: s.email, refresh: s.refresh, google: !!s.google }; token = s.token; until = s.until; write();
    if (left.uid === s.uid) writeLeft(storage, {}); // the record has it now
    if (kept && kept.uid !== s.uid && (readAccount(storage) || s).uid !== s.uid) { writeAccount(storage, null); wrote = JSON.stringify(readAccount(storage)); } // no room: signed in until the game is closed, and then nobody is
  };

  async function ready(who) { // a token that still works, or an error
    if (token && now() < until) return {};
    const r = await cloud.renew(who.refresh, now());
    if (gone(who)) return { error: 'gone' }; // signed out meanwhile, here or in another window: whatever came back is nobody's
    if (r.error) return r;
    token = r.token; until = r.until; me.refresh = r.refresh || me.refresh; write();
    return {};
  }
  // Is there something new to do, that hasn't just failed?
  function worth() {
    if (!on() || isOff() || state === 'ask' || state === 'whose' || now() < notBefore) return false;
    const at = stored(); return state === 'later' ? canTake() : at !== me.last && at !== failedAt;
  }
  // `choice`: 'here' or 'there', the player's answer to 'ask' for the save seen then (`other.time`).
  async function once(choice) {
    const who = me, seen = other;
    if (!on() || gone(who)) return 'gone';
    const t = await ready(who); if (t.error) return t.error;
    const got = await cloud.getSave(who.uid, token);
    if (gone(who)) return 'gone';
    if (got.error) return got.error;
    if (got.none) { token = ''; const t2 = await ready(who); if (t2.error) return t2.error; } // a new account, or one deleted on another phone? An old token would go on working for a while (ACCT-6)
    let there = null;
    if (!got.none) {
      if (who.whose) keep({ whose: false }); // it holds something by now: no longer that question
      const r = readProgress(data, got.code);
      if (r.error === 'newer' || (r.error && isNewer(got.game, version))) return 'newer';
      there = r.save || null; // a damaged one is worth nothing: it is written over
    }
    const save = loadSave(storage, data), here = mark(save), theirs = there ? mark(there) : '';
    const at = stored();
    let what = decide({ there: !!there, same: here === theirs, moved: at !== who.last, movedThere: got.time !== who.time && theirs !== who.sent, fresh: fresh(save), own: owns(who), run: !there && runPays(storage, data, version) });
    if (what === 'whose') { keep({ whose: true }); show('whose'); return; }
    const picked = what === 'ask' && choice && seen && seen.time === got.time; if (picked) what = choice === 'here' ? 'send' : 'take';
    if (what === 'ask') { show('ask', { save: there, day: got.day, time: got.time }); return; }
    if (what === 'take') {
      if (!canTake()) return 'later';
      // What was here is put aside first (SAFE-3), and unasked it stays for good if it was brought here: whose it is isn't known.
      if (replaceSave(storage, data, there, { day: today(), ...(picked ? {} : fresh(save) ? { raw: null } : { good: !!who.brought }) }).error) return 'phoneFull';
      keep({ last: stored(), time: got.time, sent: '', brought: false }); show('took'); onSave(loadSave(storage, data)); return;
    }
    let time = got.time;
    if (what === 'send') {
      if (choice === 'here' && there && !putAside(storage, data, today(), JSON.stringify(there))) return 'phoneFull'; // it can still be put back (SAFE-3), or it isn't written over
      keep({ sent: here, whose: false, ...(picked ? { brought: true } : {}) }); // so that one which arrives without an answer is known as ours
      const r = await cloud.putSave(who.uid, token, { code: progressCode(storage, data), day: today(), game: version }, got.none ? '' : got.time);
      if (gone(who)) return 'gone';
      if (r.error === 'changed') { again = true; return; } // another phone was first: look again
      if (r.error) return r.error;
      time = r.time;
    }
    keep({ last: at, time, sent: '' }); show('ok');
    if (stored() !== at) again = true; // it moved on meanwhile
  }
  function sync(choice) {
    if (!busy && !isOff() && moved() && !adopt()) choice = undefined; // the question was for somebody else
    if (!on() || isOff()) return Promise.resolve();
    if (busy) {
      if (!choice) { again = true; return busy; }
      const uid = me.uid, time = other && other.time; // a pick counts for the question that was on the screen
      return busy.then(() => sync(me && me.uid === uid && (!other || other.time === time) ? choice : undefined));
    }
    busy = (async () => {
      for (let k = 0, pick = choice; k < 4; k++) {
        again = false;
        const e = await once(pick);
        if (!isOff() && moved()) { if (!adopt()) pick = undefined; if (on()) continue; break; } // and on as whoever it is now
        pick = undefined;
        if (e === 'signedOut') { token = ''; if (k) forget('expired'); else { again = true; continue; } }
        else if (e === 'later') show(e);
        else if (e && e !== 'gone') failed(e);
        else if (!e) { fails = 0; notBefore = 0; failedAt = ''; }
        if (!again || !on()) break;
      }
    })().catch(() => { if (on()) failed('server'); }).finally(() => { busy = null; });
    return busy;
  }
  // ACCT-8: signed in, out or into another account in another window of the game (Google may come back to one): so is this one.
  function reread() { if (!busy && !isOff() && moved()) adopt(); }
  // True if it is the same account at the same point, which changes nothing on the screen.
  function adopt() {
    const was = me, like = a => JSON.stringify([a && a.uid, !!(a && a.refresh), !!(a && a.whose)]);
    me = readAccount(storage); wrote = JSON.stringify(me); const same = like(me) === like(was);
    if (!same) { token = ''; fails = 0; notBefore = 0; failedAt = ''; }
    onSave(loadSave(storage, data)); if (!same) show(known()); return same;
  }
  // Signed in or signed up: anything the last account left behind goes first.
  async function come(way, email, password) {
    while (busy) await busy;
    const s = await cloud[way](email, password, now());
    if (s.error) return s;
    other = null; enter(s); fails = 0; notBefore = 0; failedAt = ''; state = 'waiting'; await sync();
    return {};
  }
  // ACCT-9: 'mine' or 'new', the answer to 'whose'. It counts at once and on this phone alone; the cloud hears of it as soon as it can.
  async function answer(which) {
    const asked = me && me.uid; while (busy) await busy;
    reread(); // it may have been answered in another window, or somebody else has signed in there: then the question was not for them
    if (!on() || isOff() || me.uid !== asked) return {};
    if (state !== 'whose') { await sync(); return {}; }
    if (which === 'new') {
      if (!canTake()) return { error: 'later' };
      const r = startNew(storage, data, version, today()); if (r.error) return { error: 'noRoom' };
      onNew(r.save);
    }
    keep({ own: true, whose: false, brought: which === 'mine' }); state = 'waiting'; await sync();
    return { started: which === 'new' };
  }
  return {
    view: () => ({ state, email: me ? me.email : '', google: !!(me && me.google), other }),
    sync,
    // Where it stands on the phone by now, whichever window did it.
    state() { reread(); return state; },
    look() { reread(); return now() < notBefore ? Promise.resolve() : sync(); }, // by itself: the game opened, came to the front, or got internet
    // ACCT-3: something may have changed: send it soon, all of a moment's changes together.
    changed() {
      if (!timer && !busy && worth()) timer = wait(() => { timer = null; if (worth()) sync(); }, data.account.sendAfterSec * 1000);
    },
    choose: which => (which === 'mine' || which === 'new' ? answer(which) : sync(which)),
    signIn: (e, p) => come('signIn', e, p), signUp: (e, p) => come('signUp', e, p), google: (cameBackTo, session) => come('googleFinish', cameBackTo, session), reset: e => cloud.sendReset(e),
    signOut() {
      const kept = isOff() ? null : readAccount(storage); if (kept && me && moved()) { if (kept.uid !== me.uid) { reread(); return; } me = kept; } // somebody else has signed in in another window: not them
      if (me && owns(me)) writeLeft(storage, { uid: me.uid, at: stored(), brought: !!me.brought }); forget('out');
    },
    // ACCT-6: the password again (or Google again: `google` is what came back, { url, session }), then the save, then the account itself. The phone's progress stays.
    async remove(password, google) {
      if (!on()) return { error: 'signedOut' };
      const shown = me.uid; while (busy) await busy;
      reread(); if (me && me.uid !== shown) return { error: 'other' }; // signed in in another window since: not theirs
      if (!on()) return { error: 'signedOut' };
      const who = me; // from here on nothing is sent: a save written now would be left behind
      const work = (async () => {
        const s = await (google ? cloud.googleFinish(google.url, google.session, now()) : cloud.signIn(who.email, password, now())); if (s.error) return s;
        if (s.uid !== who.uid) { if (s.isNew) await cloud.deleteUser(s.token); return { error: 'otherGoogle' }; } // choosing it had just made an empty account for it
        const d = await cloud.deleteSave(s.uid, s.token); return d.error ? d : cloud.deleteUser(s.token);
      })();
      busy = work.catch(() => {}); let r; try { r = await work; } finally { busy = null; }
      if (r.error) return r;
      if (moved() && !isOff()) adopt(); else forget('out'); // somebody else may have signed in in another window
      return {};
    },
  };
}
